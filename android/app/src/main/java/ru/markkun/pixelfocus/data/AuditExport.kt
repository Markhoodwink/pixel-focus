package ru.markkun.pixelfocus.data

import java.time.Instant
import java.time.LocalDate
import java.time.ZoneId
import java.time.format.DateTimeFormatter
import java.time.temporal.ChronoUnit
import java.util.Locale
import kotlin.math.roundToInt

enum class AuditExportPeriod(val id: String, val labelRu: String) {
    TODAY("today", "Сегодня"),
    DAYS_7("7d", "7 дней"),
    SINCE_LAST("since_last_export", "С последнего экспорта"),
}

data class NotebookExportEntry(
    val key: String,
    val dateKey: String,
    val olympiadOrTopic: String,
    val problemNumber: String,
    val statusLabel: String,
    val errorTagsLabel: String,
    val check30sLabel: String,
    val note: String,
    val timestampMs: Long,
)

data class NotebookExportResult(
    val text: String,
    val count: Int,
    val entries: List<NotebookExportEntry>,
)

object AuditExport {
    private val timeFmt = DateTimeFormatter.ofPattern("HH:mm")

    private fun parseInstant(iso: String?): Instant? =
        if (iso.isNullOrBlank()) null else runCatching { Instant.parse(iso) }.getOrNull()

    private fun escapeCell(value: String): String =
        value.replace("|", "\\|").replace("\r\n", " ").replace("\n", " ").trim()

    private fun formatHm(totalSec: Int): String {
        val mins = maxOf(0, (totalSec / 60.0).roundToInt())
        val h = mins / 60
        val m = mins % 60
        return when {
            h == 0 -> "$m мин"
            m == 0 -> "$h ч"
            else -> "$h ч $m мин"
        }
    }

    private fun deltaMin(cur: Int?, prev: Int?, unit: String = "мин"): String {
        if (cur == null || prev == null) return "—"
        val d = cur - prev
        return if (d == 0) "0 $unit" else "${if (d > 0) "+" else ""}$d $unit"
    }

    private fun deltaPct(cur: Int?, prev: Int?): String {
        if (cur == null || prev == null) return "—"
        val d = cur - prev
        return if (d == 0) "0 п.п." else "${if (d > 0) "+" else ""}$d п.п."
    }

    private fun formatWorkTypeShort(wt: String): String = when (wt) {
        "review" -> "разб"
        "passive" -> "пасс"
        else -> "акт"
    }

    private fun formatCheckFormat(cf: String?): String =
        OlympiadConstants.CHECK_FORMAT_OPTIONS.find { it.id == cf }?.label ?: "—"

    private fun formatFatigue(level: Int?): String =
        OlympiadConstants.FATIGUE_AFTER_OPTIONS.find { it.first == level }?.second ?: "—"

    private fun formatBreakContext(ctx: String?): String =
        OlympiadConstants.BREAK_CONTEXT_OPTIONS.find { it.id == ctx }?.label ?: "—"

    private data class PeriodWindow(
        val label: String,
        val from: LocalDate,
        val to: LocalDate,
        val prevFrom: LocalDate,
        val prevTo: LocalDate,
    )

    private fun resolveWindow(
        period: AuditExportPeriod,
        lastAuditExportAt: String?,
        today: LocalDate,
        zoneId: ZoneId,
    ): PeriodWindow {
        if (period == AuditExportPeriod.TODAY) {
            val prev = today.minusDays(1)
            return PeriodWindow("Сегодня", today, today, prev, prev)
        }
        if (period == AuditExportPeriod.SINCE_LAST) {
            val lastDate = parseInstant(lastAuditExportAt)?.atZone(zoneId)?.toLocalDate()
            if (lastDate != null) {
                val clamped = if (lastDate.isAfter(today)) today else lastDate
                val span = maxOf(1L, ChronoUnit.DAYS.between(clamped, today) + 1L)
                val prevTo = clamped.minusDays(1)
                val prevFrom = prevTo.minusDays(span - 1L)
                return PeriodWindow("С последнего экспорта ($clamped)", clamped, today, prevFrom, prevTo)
            }
        }
        val from = today.minusDays(6)
        val prevTo = from.minusDays(1)
        val prevFrom = prevTo.minusDays(6)
        val label = if (period == AuditExportPeriod.SINCE_LAST) {
            "7 дней (экспорт ранее не выполнялся)"
        } else {
            "7 дней"
        }
        return PeriodWindow(label, from, today, prevFrom, prevTo)
    }

    fun buildAuditMarkdownExport(
        sessions: List<FocusSession>,
        distractionEvents: List<DistractionEvent>,
        modes: List<FocusMode>,
        resolveQueue: List<ResolveQueueItem>,
        settings: SyncedSettings,
        period: AuditExportPeriod,
        lastAuditExportAt: String? = null,
        dailyWrapUps: Map<String, DailyWrapUp> = emptyMap(),
        today: LocalDate = LocalDate.now(),
        zoneId: ZoneId = ZoneId.systemDefault(),
        nowIso: String = Instant.now().toString(),
    ): String {
        val win = resolveWindow(period, lastAuditExportAt, today, zoneId)
        val cur = HonestAnalytics.compute(sessions, distractionEvents, modes, settings, win.from, win.to, today, zoneId)
        val prev = HonestAnalytics.compute(sessions, distractionEvents, modes, settings, win.prevFrom, win.prevTo, today, zoneId)
        val curOff = DailyWrapUpHelpers.computeOffTimerPeriodSummary(dailyWrapUps, win.from, win.to)
        val prevOff = DailyWrapUpHelpers.computeOffTimerPeriodSummary(dailyWrapUps, win.prevFrom, win.prevTo)
        val curCombinedMin = cur.totalMinutes + curOff.offTimerTotalMin
        val prevCombinedMin = prev.totalMinutes + prevOff.offTimerTotalMin
        val modeById = modes.associateBy { it.id }

        val periodSessions = sessions.filter { s ->
            if (!StatsCalculator.isCountableSession(s)) return@filter false
            val d = parseInstant(s.endedAt.ifBlank { s.startedAt })?.atZone(zoneId)?.toLocalDate() ?: today
            !d.isBefore(win.from) && !d.isAfter(win.to)
        }.sortedByDescending { parseInstant(it.endedAt.ifBlank { it.startedAt })?.toEpochMilli() ?: 0L }

        val lines = mutableListOf(
            "# ИИ-аудит PixelFocus: ${win.label}",
            "Период: ${win.from} — ${win.to} · Сравнение с: ${win.prevFrom} — ${win.prevTo}",
            "Сформировано: $nowIso",
            "",
            "## 1. Сводка периода и динамика (Δ к прошлому периоду)",
            "| Показатель | Текущий период | Прошлый период | Δ |",
            "| --- | ---: | ---: | ---: |",
            "| Всего времени | ${formatHm(cur.totalSec)} (${cur.totalMinutes} мин) | ${formatHm(prev.totalSec)} (${prev.totalMinutes} мин) | ${deltaMin(cur.totalMinutes, prev.totalMinutes)} |",
            "| Активно | ${formatHm(cur.workType.activeSec)} (${cur.workType.activePercent}%) | ${formatHm(prev.workType.activeSec)} (${prev.workType.activePercent}%) | ${deltaPct(cur.workType.activePercent, prev.workType.activePercent)} |",
            "| Разбор / ошибки | ${formatHm(cur.workType.reviewSec)} (${cur.workType.reviewPercent}%) | ${formatHm(prev.workType.reviewSec)} (${prev.workType.reviewPercent}%) | ${deltaPct(cur.workType.reviewPercent, prev.workType.reviewPercent)} |",
            "| Пассивно / вебы | ${formatHm(cur.workType.passiveSec)} (${cur.workType.passivePercent}%) | ${formatHm(prev.workType.passiveSec)} (${prev.workType.passivePercent}%) | ${deltaPct(cur.workType.passivePercent, prev.workType.passivePercent)} |",
            "| Доля разбора от всей физики | ${cur.physics.physicsReviewSharePercent?.let { "$it%" } ?: "—"} | ${prev.physics.physicsReviewSharePercent?.let { "$it%" } ?: "—"} | ${deltaPct(cur.physics.physicsReviewSharePercent, prev.physics.physicsReviewSharePercent)} |",
            "| Будни (среднее/дн, цель ${cur.weekdayGoalMin} мин) | ${cur.completedDays.weekdayAvgMin?.let { "$it мин (n=${cur.completedDays.weekdayDaysCount})" } ?: "—"} | ${prev.completedDays.weekdayAvgMin?.let { "$it мин (n=${prev.completedDays.weekdayDaysCount})" } ?: "—"} | ${deltaMin(cur.completedDays.weekdayAvgMin, prev.completedDays.weekdayAvgMin)} |",
            "| Выходные (среднее/дн, цель ${cur.weekendGoalMin} мин) | ${cur.completedDays.weekendAvgMin?.let { "$it мин (n=${cur.completedDays.weekendDaysCount})" } ?: "—"} | ${prev.completedDays.weekendAvgMin?.let { "$it мин (n=${prev.completedDays.weekendDaysCount})" } ?: "—"} | ${deltaMin(cur.completedDays.weekendAvgMin, prev.completedDays.weekendAvgMin)} |",
            "| Выполнение цели (только завершённые дни) | ${cur.completedDays.goalCompletionPercent?.let { "$it% (${cur.completedDays.daysMetGoal}/${cur.completedDays.totalCompletedDays})" } ?: "— (день не завершён)"} | ${prev.completedDays.goalCompletionPercent?.let { "$it% (${prev.completedDays.daysMetGoal}/${prev.completedDays.totalCompletedDays})" } ?: "—"} | ${deltaPct(cur.completedDays.goalCompletionPercent, prev.completedDays.goalCompletionPercent)} |",
            "| Серия активности (≥30 мин) / Цель дня | ${cur.streaks.activityStreakDays} дн / ${cur.streaks.goalStreakDays} дн | — | — |",
            "| Заполненные заметки/ревью (не черновики) | ${cur.reviewQuality.nonDraftPercent?.let { "$it% (${cur.reviewQuality.nonDraftCount}/${cur.sessionsCount})" } ?: "—"} | ${prev.reviewQuality.nonDraftPercent?.let { "$it% (${prev.reviewQuality.nonDraftCount}/${prev.sessionsCount})" } ?: "—"} | ${deltaPct(cur.reviewQuality.nonDraftPercent, prev.reviewQuality.nonDraftPercent)} |",
            "| Сессии с оценкой качества | ${cur.reviewQuality.qualityRatedPercent?.let { "$it% (${cur.reviewQuality.qualityRatedCount}/${cur.sessionsCount})" } ?: "—"} | ${prev.reviewQuality.qualityRatedPercent?.let { "$it% (${prev.reviewQuality.qualityRatedCount}/${prev.sessionsCount})" } ?: "—"} | ${deltaPct(cur.reviewQuality.qualityRatedPercent, prev.reviewQuality.qualityRatedPercent)} |",
            "| Варианты/физика по критериям | ${cur.physics.criteriaCheckedPercent?.let { "$it% (${cur.physics.criteriaCheckedCount}/${cur.physics.variantOrPhysicsCount})" } ?: "—"} | ${prev.physics.criteriaCheckedPercent?.let { "$it% (${prev.physics.criteriaCheckedCount}/${prev.physics.variantOrPhysicsCount})" } ?: "—"} | ${deltaPct(cur.physics.criteriaCheckedPercent, prev.physics.criteriaCheckedPercent)} |",
            "| Время вне таймера (по памяти) | ${formatHm(curOff.offTimerTotalMin * 60)} (акт ${curOff.offTimerActiveMin}м / разб ${curOff.offTimerReviewMin}м / пасс ${curOff.offTimerPassiveMin}м) | ${formatHm(prevOff.offTimerTotalMin * 60)} (${prevOff.offTimerTotalMin} мин) | ${deltaMin(curOff.offTimerTotalMin, prevOff.offTimerTotalMin)} |",
            "| Фактический итог (таймер + вне таймера) | ${formatHm(curCombinedMin * 60)} ($curCombinedMin мин) | ${formatHm(prevCombinedMin * 60)} ($prevCombinedMin мин) | ${deltaMin(curCombinedMin, prevCombinedMin)} |",
            "| % дней с заполненными итогами дня | ${curOff.filledDaysPercent?.let { "$it% (${curOff.filledDaysCount}/${curOff.totalDaysInRange})" } ?: "—"} | ${prevOff.filledDaysPercent?.let { "$it% (${prevOff.filledDaysCount}/${prevOff.totalDaysInRange})" } ?: "—"} | ${deltaPct(curOff.filledDaysPercent, prevOff.filledDaysPercent)} |",
            "",
            "## 2. Продуктивность по времени суток и типам перерывов",
            "| Время суток | Мин | Сессий (n) | Ср. чистая длина | Ср. качество (n) | Реальных отвл./ч |",
            "| --- | ---: | ---: | ---: | ---: | ---: |",
        )

        for (b in cur.timeOfDayBuckets) {
            val cleanLen = b.avgCleanSessionMin?.let { "$it мин" } ?: "—"
            val qual = b.avgFocusQuality?.let { String.format(Locale.US, "%.1f (n=%d)", it, b.qualitySampleCount) } ?: "—"
            val dph = b.realDistractionsPerHour?.let { String.format(Locale.US, "%.1f", it) } ?: "—"
            lines.add("| ${b.label} | ${b.totalMinutes} | ${b.sessionCount} | $cleanLen | $qual | $dph |")
        }

        val peakBucket = cur.peakTimeBucketId?.let { id -> cur.timeOfDayBuckets.find { it.id == id } }
        lines.add(
            if (peakBucket != null) {
                "Окно с лучшим сочетанием (n≥$MIN_HONEST_SAMPLE_SIZE): ${peakBucket.label} (n=${peakBucket.sessionCount})."
            } else {
                "Окно с лучшим сочетанием: мало данных (нет интервалов с n≥$MIN_HONEST_SAMPLE_SIZE)."
            },
        )
        lines.add("")
        lines.add("| Тип перерыва | Сессий (n) | Ср. качество (n) | Ср. усталость (n) | Ср. длина | Реальных отвл./ч |")
        lines.add("| --- | ---: | ---: | ---: | ---: | ---: |")
        for (b in cur.breakContextBuckets) {
            val qual = b.avgFocusQuality?.let { String.format(Locale.US, "%.1f (n=%d)", it, b.qualitySampleCount) } ?: "—"
            val fat = b.avgFatigue?.let { String.format(Locale.US, "%.1f (n=%d)", it, b.fatigueSampleCount) } ?: "—"
            val avgLen = b.avgSessionMin?.let { "$it мин" } ?: "—"
            val dph = b.realDistractionsPerHour?.let { String.format(Locale.US, "%.1f", it) } ?: "—"
            lines.add("| ${b.label} | ${b.sessionCount} | $qual | $fat | $avgLen | $dph |")
        }

        lines.add("")
        lines.add("## 3. Отвлечения (без белого списка музыки)")
        if (cur.distractions.byApp.isEmpty()) {
            lines.add("_Реальных срабатываний щита за период не зафиксировано._")
        } else {
            lines.add("| Приложение | Отбито | Отложено | Сорвано | На час работы |")
            lines.add("| --- | ---: | ---: | ---: | ---: |")
            for (r in cur.distractions.byApp) {
                val perHr = r.perWorkHour?.let { String.format(Locale.US, "%.1f", it) } ?: "—"
                lines.add("| ${escapeCell(r.target)} | ${r.resistedCount} | ${r.snoozedCount} | ${r.brokenCount} | $perHr |")
            }
        }
        lines.add("Исключено событий фоновой музыки (false_positive_music): ${cur.distractions.excludedMusicCount}.")

        lines.add("")
        lines.add("## 4. Варианты и задачи за период")
        val problemRows = mutableListOf<String>()
        val errorCounts = mutableMapOf<String, Int>()
        var totalErrorTags = 0

        for (s in periodSessions) {
            val dateKey = parseInstant(s.endedAt.ifBlank { s.startedAt })?.atZone(zoneId)?.toLocalDate()?.toString() ?: today.toString()
            val label = OlympiadHelpers.formatOlympiadLabel(s.olympiadMeta).ifEmpty { s.topic ?: s.modeName }
            val durMin = (s.elapsedSec / 60.0).roundToInt()
            val checkLabel = formatCheckFormat(s.checkFormat)
            val probs = s.problems
            if (!probs.isNullOrEmpty()) {
                for (p in probs) {
                    val scoreText = if (p.score != null) {
                        "${p.score}${p.maxScore?.let { "/$it" } ?: ""}"
                    } else "—"
                    val tagsText = if (p.errorTags.isNotEmpty()) {
                        p.errorTags.joinToString(", ") { OlympiadHelpers.formatErrorTagLabel(it) }
                    } else "—"
                    for (t in p.errorTags) {
                        errorCounts[t] = (errorCounts[t] ?: 0) + 1
                        totalErrorTags += 1
                    }
                    problemRows.add("| $dateKey | ${escapeCell(label)} | $durMin мин | ${escapeCell(checkLabel)} | №${escapeCell(p.number)} | ${escapeCell(OlympiadHelpers.formatProblemStatusShortLabel(p.status))} | $scoreText | ${escapeCell(tagsText)} | ${if (p.check30sPassed) "да" else "нет"} |")
                }
            } else if (s.olympiadMeta != null || s.checkFormat != null) {
                problemRows.add("| $dateKey | ${escapeCell(label)} | $durMin мин | ${escapeCell(checkLabel)} | — | — | — | — | — |")
            }
        }
        if (problemRows.isEmpty()) {
            lines.add("_Записей по вариантам и задачам за период нет._")
        } else {
            lines.add("| Дата | Олимпиада / Год / Вариант (или тема) | Время | Проверка | № задачи | Статус | Балл/макс | Чипсы ошибок | Чек 30с |")
            lines.add("| --- | --- | ---: | --- | --- | --- | ---: | --- | --- |")
            lines.addAll(problemRows)
        }

        lines.add("")
        lines.add("## 5. Срез ошибок и очередь перерешивания")
        if (totalErrorTags == 0) {
            lines.add("_Теги ошибок за период не отмечены._")
        } else {
            lines.add("| Тип ошибки | Шт | Доля |")
            lines.add("| --- | ---: | ---: |")
            for ((tag, count) in errorCounts.entries.sortedByDescending { it.value }) {
                val pct = ((count.toDouble() / totalErrorTags) * 100.0).roundToInt()
                lines.add("| ${escapeCell(OlympiadHelpers.formatErrorTagLabel(tag))} | $count | $pct% |")
            }
        }

        val nowMs = parseInstant(nowIso)?.toEpochMilli() ?: System.currentTimeMillis()
        val pendingItems = resolveQueue.filter { it.status == "pending" }
        var overdueCount = 0
        var over14Count = 0
        var solvedSelfInPeriod = 0
        var failedInPeriod = 0
        for (item in pendingItems) {
            val st = OlympiadHelpers.getResolveOverdueState(item, nowMs)
            if (st.isOverdue) overdueCount += 1
            if (st.isOver14Days) over14Count += 1
        }
        for (item in resolveQueue) {
            for (att in item.attempts) {
                val d = parseInstant(att.attemptedAt)?.atZone(zoneId)?.toLocalDate() ?: continue
                if (!d.isBefore(win.from) && !d.isAfter(win.to)) {
                    if (att.result == "solved_self") solvedSelfInPeriod += 1 else failedInPeriod += 1
                }
            }
        }
        lines.add("")
        lines.add("Очередь перерешивания: всего ${resolveQueue.size} (в работе: ${pendingItems.size}, просрочено: $overdueCount, >14 дн: $over14Count).")
        lines.add("Повторные попытки за период: перерешал сам — $solvedSelfInPeriod, снова не вышло — $failedInPeriod.")

        lines.add("")
        lines.add("## 6. Сырой журнал сессий")
        if (periodSessions.isEmpty()) {
            lines.add("_Журнал сессий за период пуст._")
        } else {
            lines.add("| Дата и старт | Режим | Тип | Мин | Протокол | Качество | Усталость | Перерыв | Статус | Тема / Заметка / Следующий шаг |")
            lines.add("| --- | --- | --- | ---: | --- | ---: | ---: | --- | --- | --- |")
            for (s in periodSessions) {
                val startZdt = (parseInstant(s.startedAt) ?: parseInstant(s.endedAt))?.atZone(zoneId)
                    ?: today.atStartOfDay(zoneId)
                val dateTime = "${startZdt.toLocalDate()} ${startZdt.format(timeFmt)}"
                val mode = modeById[s.modeId]
                val wt = formatWorkTypeShort(
                    OlympiadHelpers.normalizeWorkType(s.workType)
                        ?: OlympiadHelpers.inferWorkType(mode?.workType, mode?.physicsSubkind, mode?.name ?: s.modeName),
                )
                val mins = (s.elapsedSec / 60.0).roundToInt()
                val proto = StudyCycles.formatProtocolShortLabel(StudyCycles.inferLegacySessionProtocol(s))
                val qual = s.focusQuality?.let { "$it/3" } ?: "—"
                val fat = formatFatigue(s.fatigueAfter)
                val brk = formatBreakContext(s.breakContext)
                val status = when {
                    s.hadBrokenDistraction || s.status == "broken" -> "срыв"
                    s.isDraft == true -> "черновик"
                    else -> "чисто"
                }
                val parts = mutableListOf<String>()
                s.topic?.takeIf { it.isNotBlank() }?.let { parts.add("Тема: ${escapeCell(it)}") }
                s.note?.takeIf { it.isNotBlank() }?.let { parts.add(escapeCell(it)) }
                s.nextStep?.takeIf { it.isNotBlank() }?.let { parts.add("Дальше: ${escapeCell(it)}") }
                val details = if (parts.isNotEmpty()) parts.joinToString(" · ") else "—"
                lines.add("| $dateTime | ${escapeCell(mode?.name ?: s.modeName)} | $wt | $mins | ${escapeCell(proto)} | $qual | ${escapeCell(fat)} | ${escapeCell(brk)} | $status | $details |")
            }
        }

        lines.add("")
        lines.add("## 7. Итоги дня и подходы вне таймера")
        val timerByDay = mutableMapOf<String, Int>()
        for (s in periodSessions) {
            val dKey = parseInstant(s.endedAt.ifBlank { s.startedAt })?.atZone(zoneId)?.toLocalDate()?.toString() ?: today.toString()
            timerByDay[dKey] = (timerByDay[dKey] ?: 0) + maxOf(0, s.elapsedSec)
        }
        if (curOff.wrapUps.isEmpty()) {
            lines.add("_Итоги дня за период не заполнены._")
        } else {
            lines.add("| Дата | По таймеру | Вне таймера (по памяти) | Итог | Энергия | Затыки | Главный факт дня | Первый шаг на завтра |")
            lines.add("| --- | ---: | ---: | --- | --- | --- | --- | --- |")
            for (w in curOff.wrapUps) {
                val tSec = timerByDay[w.dateKey] ?: 0
                val offMin = w.offTimerEntries.sumOf { it.durationMin }
                val blockersText = w.blockers.joinToString(", ") { DailyWrapUpHelpers.formatBlockerLabel(it) }
                lines.add("| ${w.dateKey} | ${formatHm(tSec)} | ${if (offMin > 0) "$offMin мин" else "0 мин"} | ${escapeCell(DailyWrapUpHelpers.formatOutcomeShortLabel(w.dayOutcome))} | ${escapeCell(DailyWrapUpHelpers.formatEnergyLabel(w.energyEvening))} | ${escapeCell(blockersText)} | ${escapeCell(w.mainResult.ifEmpty { "—" })} | ${escapeCell(w.nextDayFirstStep ?: "—")} |")
            }
        }
        if (curOff.offTimerRows.isNotEmpty()) {
            lines.add("")
            lines.add("### Подходы вне таймера (по памяти)")
            lines.add("| Дата | Режим | Тип | Мин (память) | Конкретный результат |")
            lines.add("| --- | --- | --- | ---: | --- |")
            for ((dateKey, entry) in curOff.offTimerRows) {
                lines.add("| $dateKey | ${escapeCell(entry.modeName)} | ${formatWorkTypeShort(entry.workType)} | ${entry.durationMin} | ${escapeCell(entry.artifact)} |")
            }
        }

        return lines.joinToString("\n")
    }

    fun buildNotebookExport(
        sessions: List<FocusSession>,
        resolveQueue: List<ResolveQueueItem>,
        lastNotebookExportAt: String? = null,
        zoneId: ZoneId = ZoneId.systemDefault(),
    ): NotebookExportResult {
        val cutoffMs = parseInstant(lastNotebookExportAt)?.toEpochMilli()
        val entries = mutableListOf<NotebookExportEntry>()
        val seenKeys = mutableSetOf<String>()

        for (s in sessions) {
            val probs = s.problems ?: continue
            if (probs.isEmpty()) continue
            val inst = parseInstant(s.endedAt.ifBlank { s.startedAt }) ?: continue
            val ts = inst.toEpochMilli()
            if (cutoffMs != null && ts <= cutoffMs) continue

            val dateKey = inst.atZone(zoneId).toLocalDate().toString()
            val label = OlympiadHelpers.formatOlympiadLabel(s.olympiadMeta).ifEmpty { s.topic ?: s.modeName }
            for (p in probs) {
                val key = "sess:${s.id}:${p.number.trim().lowercase()}"
                if (!seenKeys.add(key)) continue
                val tags = if (p.errorTags.isNotEmpty()) {
                    p.errorTags.joinToString(", ") { OlympiadHelpers.formatErrorTagLabel(it) }
                } else "—"
                entries.add(
                    NotebookExportEntry(
                        key = key,
                        dateKey = dateKey,
                        olympiadOrTopic = label,
                        problemNumber = p.number,
                        statusLabel = OlympiadHelpers.formatProblemStatusShortLabel(p.status),
                        errorTagsLabel = tags,
                        check30sLabel = if (p.check30sPassed) "да" else "нет",
                        note = p.note?.trim()?.ifEmpty { null } ?: s.note?.trim()?.ifEmpty { null } ?: "—",
                        timestampMs = ts,
                    ),
                )
            }
        }

        for (item in resolveQueue) {
            val inst = parseInstant(item.updatedAt.ifBlank { item.createdAt }) ?: continue
            val ts = inst.toEpochMilli()
            if (cutoffMs != null && ts <= cutoffMs) continue

            val hasAttemptAfterCutoff = item.attempts.any { a ->
                val aMs = parseInstant(a.attemptedAt)?.toEpochMilli() ?: return@any false
                cutoffMs == null || aMs > cutoffMs
            }
            val sourceKey = "sess:${item.sourceSessionId}:${item.problemNumber.trim().lowercase()}"
            if (sourceKey in seenKeys && !hasAttemptAfterCutoff) continue

            val lastAtt = item.attempts.lastOrNull()
            val statusLabel = if (lastAtt != null) {
                if (lastAtt.result == "solved_self") "Перерешал сам" else "Повтор: не вышло"
            } else {
                OlympiadHelpers.formatProblemStatusShortLabel(item.originalStatus)
            }
            val tags = if (item.errorTags.isNotEmpty()) {
                item.errorTags.joinToString(", ") { OlympiadHelpers.formatErrorTagLabel(it) }
            } else "—"
            val note = lastAtt?.note?.trim()?.ifEmpty { null } ?: item.note?.trim()?.ifEmpty { null } ?: "—"
            val key = "rq:${item.id}:${item.attempts.size}"
            if (!seenKeys.add(key)) continue
            entries.add(
                NotebookExportEntry(
                    key = key,
                    dateKey = inst.atZone(zoneId).toLocalDate().toString(),
                    olympiadOrTopic = item.olympiadLabel,
                    problemNumber = item.problemNumber,
                    statusLabel = statusLabel,
                    errorTagsLabel = tags,
                    check30sLabel = "нет",
                    note = note,
                    timestampMs = ts,
                ),
            )
        }

        entries.sortBy { it.timestampMs }
        val text = entries.joinToString("\n") { e ->
            "${e.dateKey} | ${e.olympiadOrTopic} | №${e.problemNumber} | ${e.statusLabel} | Ошибки: ${e.errorTagsLabel} | Чек 30с: ${e.check30sLabel} | Заметка: ${e.note}"
        }
        return NotebookExportResult(text = text, count = entries.size, entries = entries)
    }
}
