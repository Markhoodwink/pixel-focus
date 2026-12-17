package ru.markkun.pixelfocus.data

import java.time.DayOfWeek
import java.time.Instant
import java.time.LocalDate
import java.time.ZoneId
import java.time.format.DateTimeFormatter
import java.util.Locale
import kotlin.math.roundToInt
import kotlinx.serialization.Serializable
import kotlinx.serialization.encodeToString
import kotlinx.serialization.json.Json

enum class ExportPeriod(val id: String, val labelRu: String) {
    DAYS_7("7d", "7 дней"),
    DAYS_30("30d", "30 дней"),
    ALL("all", "Всё время"),
}

@Serializable
data class ExportDateRange(
    val from: String? = null,
    val to: String,
)

@Serializable
data class ExportSummary(
    val totalSec: Int,
    val totalMinutes: Int,
    val totalHoursFormatted: String,
    val sessionsCount: Int,
    val averageSessionMinutes: Int,
    val longestSessionMinutes: Int,
    val dailyGoalMinutes: Int,
    val activeDaysCount: Int,
    val daysMetGoal: Int,
    val goalCompletionRatePercent: Int,
    val currentStreakDays: Int,
    val bestStreakDays: Int,
    val cleanSessionsCount: Int,
    val totalFinishedCount: Int,
    val cleanPercent: Int,
    val resistedCount: Int,
    val snoozedCount: Int,
    val brokenCount: Int,
)

@Serializable
data class ExportModeItem(
    val modeId: String,
    val modeName: String,
    val totalSec: Int,
    val totalMinutes: Int,
    val percent: Int,
    val sessionCount: Int,
    val avgSessionMinutes: Int,
    val cleanPercent: Int,
)

@Serializable
data class ExportProtocolItem(
    val protocol: String,
    val label: String,
    val totalSec: Int,
    val totalMinutes: Int,
    val sessionCount: Int,
    val cleanPercent: Int,
    val ratedCount: Int,
    val avgFocusQuality: Double? = null,
)

@Serializable
data class ExportTimeOfDayBucket(
    val id: String,
    val label: String,
    val totalSec: Int,
    val totalMinutes: Int,
    val sessionCount: Int,
    val distractionsCount: Int,
)

@Serializable
data class ExportDayOfWeekItem(
    val dayIndex: Int,
    val label: String,
    val totalSec: Int,
    val totalMinutes: Int,
    val sessionCount: Int,
)

@Serializable
data class ExportDistractionTarget(
    val target: String,
    val resistedCount: Int,
    val snoozedCount: Int,
    val brokenCount: Int,
    val totalCount: Int,
)

@Serializable
data class ExportJournalSession(
    val id: String,
    val date: String,
    val time: String,
    val modeName: String,
    val durationSec: Int,
    val durationMinutes: Int,
    val status: String,
    val resistedDistractions: Int,
    val snoozedDistractions: Int,
    val note: String? = null,
    val protocol: String? = null,
    val protocolLabel: String? = null,
    val cycleGoal: String? = null,
    val focusQuality: Int? = null,
    val focusQualityLabel: String? = null,
)

@Serializable
data class AnalyticsExportSnapshot(
    val exportedAt: String,
    val period: String,
    val periodLabel: String,
    val dateRange: ExportDateRange,
    val summary: ExportSummary,
    val byMode: List<ExportModeItem>,
    val byProtocol: List<ExportProtocolItem>,
    val byTimeOfDay: List<ExportTimeOfDayBucket>,
    val byDayOfWeek: List<ExportDayOfWeekItem>,
    val topDistractions: List<ExportDistractionTarget>,
    val insights: List<StudyInsight> = emptyList(),
    val sessions: List<ExportJournalSession>,
    val distractionEvents: List<DistractionEvent>,
)

object StatsExporter {
    private val exportJson = Json {
        prettyPrint = true
        encodeDefaults = true
        explicitNulls = false
    }

    private val timeFmt = DateTimeFormatter.ofPattern("HH:mm")

    private val weekdaysMonFirst = listOf(
        DayOfWeek.MONDAY to "Пн",
        DayOfWeek.TUESDAY to "Вт",
        DayOfWeek.WEDNESDAY to "Ср",
        DayOfWeek.THURSDAY to "Чт",
        DayOfWeek.FRIDAY to "Пт",
        DayOfWeek.SATURDAY to "Сб",
        DayOfWeek.SUNDAY to "Вс",
    )

    private fun escapeMdCell(value: String): String =
        value.replace("|", "\\|").replace("\r\n", " ").replace("\n", " ").trim()

    private fun parseInstant(iso: String): Instant? =
        runCatching { Instant.parse(iso) }.getOrNull()

    private fun resolveTimeBucketId(hour: Int): String = when (hour) {
        in 6..11 -> "morning"
        in 12..17 -> "afternoon"
        in 18..22 -> "evening"
        else -> "night"
    }

    fun buildAnalyticsSnapshot(
        sessions: List<FocusSession>,
        distractionEvents: List<DistractionEvent>,
        modes: List<FocusMode>,
        dailyGoalMinutes: Int,
        period: ExportPeriod,
        dailyFatigueMinutes: Int = DEFAULT_DAILY_FATIGUE_MINUTES,
        today: LocalDate = LocalDate.now(),
        zoneId: ZoneId = ZoneId.systemDefault(),
        nowIso: String = Instant.now().toString(),
    ): AnalyticsExportSnapshot {
        val minDate: LocalDate? = when (period) {
            ExportPeriod.DAYS_7 -> today.minusDays(6)
            ExportPeriod.DAYS_30 -> today.minusDays(29)
            ExportPeriod.ALL -> null
        }
        val goalMinutes = normalizeDailyGoalMinutes(dailyGoalMinutes)
        val modeById = modes.associateBy { it.id }

        fun inRange(d: LocalDate): Boolean =
            minDate == null || (!d.isBefore(minDate) && !d.isAfter(today))

        val filteredSessions = sessions.filter { session ->
            if (session.status == "cancelled") return@filter false
            val raw = session.endedAt.ifBlank { session.startedAt }
            val d = parseInstant(raw)?.atZone(zoneId)?.toLocalDate() ?: today
            inRange(d)
        }
        val countableSessions = filteredSessions.filter { StatsCalculator.isCountableSession(it) }

        val filteredEvents = distractionEvents.filter { evt ->
            val d = parseInstant(evt.occurredAt)?.atZone(zoneId)?.toLocalDate() ?: today
            inRange(d)
        }

        var totalSec = 0
        var longestSec = 0
        var cleanCount = 0
        var finishedCount = 0
        val dayTotals = mutableMapOf<LocalDate, Int>()

        data class ModeAcc(
            val modeId: String,
            val modeName: String,
            var totalSec: Int = 0,
            var count: Int = 0,
            var cleanCount: Int = 0,
        )
        val modeMap = mutableMapOf<String, ModeAcc>()

        data class ProtocolAcc(
            val protocol: String,
            var totalSec: Int = 0,
            var count: Int = 0,
            var cleanCount: Int = 0,
            var qualitySum: Int = 0,
            var ratedCount: Int = 0,
        )
        val protocolMap = mutableMapOf<String, ProtocolAcc>()

        data class BucketAcc(
            val id: String,
            val label: String,
            var totalSec: Int = 0,
            var sessionCount: Int = 0,
            var distractionsCount: Int = 0,
        )
        val buckets = linkedMapOf(
            "morning" to BucketAcc("morning", "Утро (06:00–11:59)"),
            "afternoon" to BucketAcc("afternoon", "День (12:00–17:59)"),
            "evening" to BucketAcc("evening", "Вечер (18:00–22:59)"),
            "night" to BucketAcc("night", "Ночь (23:00–05:59)"),
        )

        val weekdayMap = weekdaysMonFirst.associate { (dow, _) -> dow to intArrayOf(0, 0) }

        for (s in filteredSessions) {
            finishedCount += 1
            if (!s.hadBrokenDistraction && s.status != "broken") {
                cleanCount += 1
            }
        }

        val journal = mutableListOf<ExportJournalSession>()

        for (s in countableSessions) {
            val startZoned = (parseInstant(s.startedAt) ?: parseInstant(s.endedAt))?.atZone(zoneId)
                ?: today.atStartOfDay(zoneId)
            val endZoned = parseInstant(s.endedAt.ifBlank { s.startedAt })?.atZone(zoneId)
                ?: startZoned
            val endDate = endZoned.toLocalDate()
            val sec = maxOf(0, s.elapsedSec)
            val isClean = !s.hadBrokenDistraction && s.status != "broken"

            totalSec += sec
            if (sec > longestSec) longestSec = sec
            dayTotals[endDate] = (dayTotals[endDate] ?: 0) + sec

            val modeName = modeById[s.modeId]?.name ?: s.modeName
            val acc = modeMap.getOrPut(s.modeId) { ModeAcc(s.modeId, modeName) }
            acc.totalSec += sec
            acc.count += 1
            if (isClean) acc.cleanCount += 1

            val bId = resolveTimeBucketId(startZoned.hour)
            buckets[bId]?.let {
                it.totalSec += sec
                it.sessionCount += 1
            }

            weekdayMap[endDate.dayOfWeek]?.let { arr ->
                arr[0] += sec
                arr[1] += 1
            }

            val note = normalizeSessionNote(s.note)
            val protocol = StudyCycles.inferLegacySessionProtocol(s)
            val protocolLabel = StudyCycles.formatProtocolShortLabel(protocol)
            val cycleGoal = normalizeCycleGoal(s.cycleGoal)
            val focusQuality = normalizeFocusQuality(s.focusQuality)
            val focusQualityLabel = focusQuality?.let { StudyCycles.formatFocusQualityLabel(it) }

            val pAcc = protocolMap.getOrPut(protocol) { ProtocolAcc(protocol) }
            pAcc.totalSec += sec
            pAcc.count += 1
            if (isClean) pAcc.cleanCount += 1
            if (focusQuality != null) {
                pAcc.qualitySum += focusQuality
                pAcc.ratedCount += 1
            }

            journal.add(
                ExportJournalSession(
                    id = s.id,
                    date = endDate.toString(),
                    time = startZoned.format(timeFmt),
                    modeName = modeName,
                    durationSec = sec,
                    durationMinutes = (sec / 60.0).roundToInt(),
                    status = if (isClean) "clean" else "broken",
                    resistedDistractions = s.resistedDistractions,
                    snoozedDistractions = s.snoozedDistractions,
                    note = note,
                    protocol = protocol,
                    protocolLabel = protocolLabel,
                    cycleGoal = cycleGoal,
                    focusQuality = focusQuality,
                    focusQualityLabel = focusQualityLabel,
                ),
            )
        }

        journal.sortByDescending { "${it.date} ${it.time}" }

        var resistedCount = 0
        var snoozedCount = 0
        var brokenCount = 0
        data class TargetAcc(
            val target: String,
            var resisted: Int = 0,
            var snoozed: Int = 0,
            var broken: Int = 0,
        )
        val targetMap = mutableMapOf<String, TargetAcc>()

        for (evt in filteredEvents) {
            when (evt.action) {
                "resisted" -> resistedCount += 1
                "snoozed" -> snoozedCount += 1
                "broken" -> brokenCount += 1
            }
            parseInstant(evt.occurredAt)?.atZone(zoneId)?.let { zdt ->
                buckets[resolveTimeBucketId(zdt.hour)]?.let { it.distractionsCount += 1 }
            }
            val targetName = evt.ruleLabel.ifBlank { evt.processName }.ifBlank { "Другое" }.trim()
            val tAcc = targetMap.getOrPut(targetName) { TargetAcc(targetName) }
            when (evt.action) {
                "resisted" -> tAcc.resisted += 1
                "snoozed" -> tAcc.snoozed += 1
                "broken" -> tAcc.broken += 1
            }
        }

        val allStats = StatsCalculator.computeFocusStats(
            sessions = sessions,
            distractionEvents = distractionEvents,
            modes = modes,
            today = today,
            zoneId = zoneId,
        )

        val goalSec = goalMinutes * 60
        val daysMetGoal = dayTotals.values.count { it >= goalSec }
        val activeDays = dayTotals.size
        val divisor = when (period) {
            ExportPeriod.DAYS_7 -> 7
            ExportPeriod.DAYS_30 -> 30
            ExportPeriod.ALL -> maxOf(1, activeDays)
        }
        val goalRate = if (activeDays > 0) ((daysMetGoal.toDouble() / divisor) * 100.0).roundToInt() else 0

        val byMode = modeMap.values
            .sortedByDescending { it.totalSec }
            .map { m ->
                ExportModeItem(
                    modeId = m.modeId,
                    modeName = m.modeName,
                    totalSec = m.totalSec,
                    totalMinutes = (m.totalSec / 60.0).roundToInt(),
                    percent = if (totalSec > 0) ((m.totalSec.toDouble() / totalSec) * 100.0).roundToInt() else 0,
                    sessionCount = m.count,
                    avgSessionMinutes = if (m.count > 0) ((m.totalSec / 60.0) / m.count).roundToInt() else 0,
                    cleanPercent = if (m.count > 0) ((m.cleanCount.toDouble() / m.count) * 100.0).roundToInt() else 100,
                )
            }

        val byProtocol = protocolMap.values
            .sortedByDescending { it.totalSec }
            .map { p ->
                ExportProtocolItem(
                    protocol = p.protocol,
                    label = StudyCycles.formatProtocolShortLabel(p.protocol),
                    totalSec = p.totalSec,
                    totalMinutes = (p.totalSec / 60.0).roundToInt(),
                    sessionCount = p.count,
                    cleanPercent = if (p.count > 0) ((p.cleanCount.toDouble() / p.count) * 100.0).roundToInt() else 100,
                    ratedCount = p.ratedCount,
                    avgFocusQuality = if (p.ratedCount > 0) {
                        ((p.qualitySum.toDouble() / p.ratedCount.toDouble()) * 10.0).roundToInt() / 10.0
                    } else {
                        null
                    },
                )
            }

        val byTimeOfDay = buckets.values.map { b ->
            ExportTimeOfDayBucket(
                id = b.id,
                label = b.label,
                totalSec = b.totalSec,
                totalMinutes = (b.totalSec / 60.0).roundToInt(),
                sessionCount = b.sessionCount,
                distractionsCount = b.distractionsCount,
            )
        }

        val byDayOfWeek = weekdaysMonFirst.mapIndexed { idx, (dow, label) ->
            val arr = weekdayMap[dow] ?: intArrayOf(0, 0)
            ExportDayOfWeekItem(
                dayIndex = idx + 1,
                label = label,
                totalSec = arr[0],
                totalMinutes = (arr[0] / 60.0).roundToInt(),
                sessionCount = arr[1],
            )
        }

        val topDistractions = targetMap.values
            .map { t ->
                ExportDistractionTarget(
                    target = t.target,
                    resistedCount = t.resisted,
                    snoozedCount = t.snoozed,
                    brokenCount = t.broken,
                    totalCount = t.resisted + t.snoozed + t.broken,
                )
            }
            .sortedByDescending { it.totalCount }

        val sessionsCount = countableSessions.size
        val cleanPct = if (finishedCount > 0) ((cleanCount.toDouble() / finishedCount) * 100.0).roundToInt() else 100

        val nowEpochMs = parseInstant(nowIso)?.toEpochMilli() ?: System.currentTimeMillis()
        val insights = StudyInsights.computeStudyInsights(
            sessions = sessions,
            distractionEvents = distractionEvents,
            modes = modes,
            dailyGoalMinutes = goalMinutes,
            dailyFatigueMinutes = dailyFatigueMinutes,
            today = today,
            zoneId = zoneId,
            nowMs = nowEpochMs,
        )

        return AnalyticsExportSnapshot(
            exportedAt = nowIso,
            period = period.id,
            periodLabel = period.labelRu,
            dateRange = ExportDateRange(from = minDate?.toString(), to = today.toString()),
            summary = ExportSummary(
                totalSec = totalSec,
                totalMinutes = (totalSec / 60.0).roundToInt(),
                totalHoursFormatted = Formatters.formatDurationRu(totalSec),
                sessionsCount = sessionsCount,
                averageSessionMinutes = if (sessionsCount > 0) ((totalSec / 60.0) / sessionsCount).roundToInt() else 0,
                longestSessionMinutes = (longestSec / 60.0).roundToInt(),
                dailyGoalMinutes = goalMinutes,
                activeDaysCount = activeDays,
                daysMetGoal = daysMetGoal,
                goalCompletionRatePercent = goalRate,
                currentStreakDays = allStats.currentStreakDays,
                bestStreakDays = allStats.bestStreakDays,
                cleanSessionsCount = cleanCount,
                totalFinishedCount = finishedCount,
                cleanPercent = cleanPct,
                resistedCount = resistedCount,
                snoozedCount = snoozedCount,
                brokenCount = brokenCount,
            ),
            byMode = byMode,
            byProtocol = byProtocol,
            byTimeOfDay = byTimeOfDay,
            byDayOfWeek = byDayOfWeek,
            topDistractions = topDistractions,
            insights = insights,
            sessions = journal,
            distractionEvents = filteredEvents,
        )
    }

    fun buildAiMarkdownReport(
        sessions: List<FocusSession>,
        distractionEvents: List<DistractionEvent>,
        modes: List<FocusMode>,
        dailyGoalMinutes: Int,
        period: ExportPeriod,
        dailyFatigueMinutes: Int = DEFAULT_DAILY_FATIGUE_MINUTES,
        today: LocalDate = LocalDate.now(),
        zoneId: ZoneId = ZoneId.systemDefault(),
        nowIso: String = Instant.now().toString(),
    ): String {
        val snap = buildAnalyticsSnapshot(
            sessions = sessions,
            distractionEvents = distractionEvents,
            modes = modes,
            dailyGoalMinutes = dailyGoalMinutes,
            period = period,
            dailyFatigueMinutes = dailyFatigueMinutes,
            today = today,
            zoneId = zoneId,
            nowIso = nowIso,
        )
        val s = snap.summary
        val rangeText = if (snap.dateRange.from != null) {
            "${snap.dateRange.from} — ${snap.dateRange.to}"
        } else {
            "до ${snap.dateRange.to}"
        }

        val lines = mutableListOf(
            "> **Запрос для ИИ:** Проанализируй мою статистику учёбы и фокуса из PixelFocus за период «${snap.periodLabel}» ($rangeText), выяви пиковые часы продуктивности, эффективность учебных протоколов и качество концентрации, главные источники отвлечений, динамику по предметам и дай 5 конкретных рекомендаций, как улучшить фокус.",
            "",
            "# Отчёт PixelFocus (${snap.periodLabel})",
            "",
            "## Общие показатели",
            "- **Всего в фокусе:** ${s.totalHoursFormatted} (${s.totalMinutes} мин)",
            "- **Засчитанных сессий (≥ 1 мин):** ${s.sessionsCount}",
            "- **Средняя / самая длинная сессия:** ${s.averageSessionMinutes} мин / ${s.longestSessionMinutes} мин",
            "- **Дневная цель (${s.dailyGoalMinutes} мин):** выполнена в ${s.daysMetGoal} дн. (активных дней: ${s.activeDaysCount}, выполнение: ${s.goalCompletionRatePercent}%)",
            "- **Серия дней (текущая / рекорд):** ${s.currentStreakDays} / ${s.bestStreakDays}",
            "- **Чистые сессии:** ${s.cleanPercent}% (${s.cleanSessionsCount} из ${s.totalFinishedCount})",
            "- **Анти-отвлечения:** отбито ${s.resistedCount}, отложено ${s.snoozedCount}, сорвано ${s.brokenCount}",
            "",
            "## Выводы алгоритма",
        )

        if (snap.insights.isEmpty()) {
            lines.add("_Пока недостаточно данных или все показатели в балансе._")
        } else {
            for (insight in snap.insights) {
                val badge = insight.metricBadge?.let { " ($it)" } ?: ""
                lines.add("- **${escapeMdCell(insight.title)}$badge:** ${escapeMdCell(insight.message)}")
            }
        }

        lines.add("")
        lines.add("## Разбивка по предметам / режимам")

        if (snap.byMode.isEmpty()) {
            lines.add("_Нет завершённых сессий за выбранный период._")
        } else {
            lines.add("| Режим | Время | Доля | Сессий | Средняя | Чистых |")
            lines.add("| --- | ---: | ---: | ---: | ---: | ---: |")
            for (m in snap.byMode) {
                lines.add("| ${escapeMdCell(m.modeName)} | ${Formatters.formatDurationRu(m.totalSec)} | ${m.percent}% | ${m.sessionCount} | ${m.avgSessionMinutes} мин | ${m.cleanPercent}% |")
            }
        }

        lines.add("")
        lines.add("## Эффективность по протоколам")
        if (snap.byProtocol.isEmpty()) {
            lines.add("_Нет данных по протоколам за выбранный период._")
        } else {
            lines.add("| Протокол | Время | Сессий | Чистых | Ср. качество (1–3) |")
            lines.add("| --- | ---: | ---: | ---: | ---: |")
            for (p in snap.byProtocol) {
                val qualText = if (p.avgFocusQuality != null) {
                    String.format(Locale.US, "%.1f (%d)", p.avgFocusQuality, p.ratedCount)
                } else {
                    "—"
                }
                lines.add("| ${escapeMdCell(p.label)} | ${Formatters.formatDurationRu(p.totalSec)} | ${p.sessionCount} | ${p.cleanPercent}% | $qualText |")
            }
        }

        lines.add("")
        lines.add("## Продуктивность по времени суток")
        lines.add("| Время суток | Минуты | Сессий | Отвлечений |")
        lines.add("| --- | ---: | ---: | ---: |")
        for (b in snap.byTimeOfDay) {
            lines.add("| ${b.label} | ${b.totalMinutes} мин | ${b.sessionCount} | ${b.distractionsCount} |")
        }

        lines.add("")
        lines.add("## Активность по дням недели")
        lines.add("| День | Минуты | Сессий |")
        lines.add("| --- | ---: | ---: |")
        for (d in snap.byDayOfWeek) {
            lines.add("| ${d.label} | ${d.totalMinutes} мин | ${d.sessionCount} |")
        }

        lines.add("")
        lines.add("## Главные источники отвлечений")
        if (snap.topDistractions.isEmpty()) {
            lines.add("_Срабатываний щита анти-отвлечения за выбранный период не зафиксировано._")
        } else {
            lines.add("| Приложение / сайт | Отбито | Отложено | Сорвано | Всего |")
            lines.add("| --- | ---: | ---: | ---: | ---: |")
            for (d in snap.topDistractions) {
                lines.add("| ${escapeMdCell(d.target)} | ${d.resistedCount} | ${d.snoozedCount} | ${d.brokenCount} | ${d.totalCount} |")
            }
        }

        lines.add("")
        lines.add("## Журнал сессий")
        if (snap.sessions.isEmpty()) {
            lines.add("_Журнал за выбранный период пуст._")
        } else {
            lines.add("| Дата | Время | Режим | Протокол | Длительность | Статус | Качество | Цель / Заметка |")
            lines.add("| --- | --- | --- | --- | ---: | --- | --- | --- |")
            for (sess in snap.sessions) {
                val statusRu = if (sess.status == "clean") "Чисто" else "Срыв"
                val protoText = sess.protocolLabel?.let { escapeMdCell(it) } ?: "—"
                val qualText = sess.focusQualityLabel?.let { escapeMdCell(it) } ?: "—"
                val parts = mutableListOf<String>()
                sess.cycleGoal?.let { parts.add("Цель: ${escapeMdCell(it)}") }
                sess.note?.let { parts.add(escapeMdCell(it)) }
                val detailText = if (parts.isNotEmpty()) parts.joinToString(" · ") else "—"
                lines.add("| ${sess.date} | ${sess.time} | ${escapeMdCell(sess.modeName)} | $protoText | ${sess.durationMinutes} мин | $statusRu | $qualText | $detailText |")
            }
        }

        return lines.joinToString("\n")
    }

    fun buildAnalyticsJsonExport(
        sessions: List<FocusSession>,
        distractionEvents: List<DistractionEvent>,
        modes: List<FocusMode>,
        dailyGoalMinutes: Int,
        period: ExportPeriod,
        dailyFatigueMinutes: Int = DEFAULT_DAILY_FATIGUE_MINUTES,
        today: LocalDate = LocalDate.now(),
        zoneId: ZoneId = ZoneId.systemDefault(),
        nowIso: String = Instant.now().toString(),
    ): String {
        val snap = buildAnalyticsSnapshot(
            sessions = sessions,
            distractionEvents = distractionEvents,
            modes = modes,
            dailyGoalMinutes = dailyGoalMinutes,
            period = period,
            dailyFatigueMinutes = dailyFatigueMinutes,
            today = today,
            zoneId = zoneId,
            nowIso = nowIso,
        )
        return exportJson.encodeToString(snap)
    }
}
