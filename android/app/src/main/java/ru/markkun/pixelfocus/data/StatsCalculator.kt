package ru.markkun.pixelfocus.data

import androidx.compose.runtime.Immutable
import java.time.DayOfWeek
import java.time.Instant
import java.time.LocalDate
import java.time.ZoneId
import java.time.temporal.ChronoUnit
import kotlin.math.roundToInt

@Immutable
data class HeatmapDay(
    val dateKey: String,
    val totalSec: Int,
    val level: Int,
)

@Immutable
data class DailyBarPoint(
    val dateKey: String,
    val label: String,
    val totalSec: Int,
)

@Immutable
data class ModeBreakdownItem(
    val modeId: String,
    val modeName: String,
    val modeIcon: String,
    val totalSec: Int,
    val sessionCount: Int,
    val percent: Int,
)

@Immutable
data class DisciplineStats(
    val cleanSessionsCount: Int,
    val totalFinishedCount: Int,
    val cleanPercent: Int,
    val resistedCount: Int,
    val snoozedCount: Int,
    val brokenCount: Int,
)

@Immutable
data class FocusStatsSummary(
    val todaySec: Int,
    val last7DaysSec: Int,
    val last30DaysSec: Int,
    val allTimeSec: Int,
    val totalCompletedSessions: Int,
    val currentStreakDays: Int,
    val bestStreakDays: Int,
    val heatmapDays: List<HeatmapDay>,
    val dailyBars: List<DailyBarPoint>,
    val modeBreakdown: List<ModeBreakdownItem>,
    val discipline: DisciplineStats,
)

@Immutable
data class DailyGoalProgress(
    val goalMinutes: Int,
    val todayMinutes: Int,
    val todayGoalPercent: Int,
    val todayGoalCompleted: Boolean,
)

@Immutable
data class RecentSessionItem(
    val id: String,
    val modeId: String,
    val modeName: String,
    val modeIcon: String,
    val elapsedSec: Int,
    val status: String,
    val isClean: Boolean,
    val endedAt: String,
    val note: String? = null,
    val protocol: String? = null,
    val cycleGoal: String? = null,
    val focusQuality: Int? = null,
    val workType: String? = null,
    val isDraft: Boolean = false,
    val topic: String? = null,
    val olympiadMeta: OlympiadMeta? = null,
    val checkFormat: String? = null,
    val fatigueAfter: Int? = null,
    val breakContext: String? = null,
    val nextStep: String? = null,
    val problemsCount: Int = 0,
)

object StatsCalculator {
    private fun weekdayRu(dayOfWeek: DayOfWeek): String = when (dayOfWeek) {
        DayOfWeek.SUNDAY -> "Вс"
        DayOfWeek.MONDAY -> "Пн"
        DayOfWeek.TUESDAY -> "Вт"
        DayOfWeek.WEDNESDAY -> "Ср"
        DayOfWeek.THURSDAY -> "Чт"
        DayOfWeek.FRIDAY -> "Пт"
        DayOfWeek.SATURDAY -> "Сб"
    }

    fun isCountableSession(session: FocusSession): Boolean {
        if (session.status == "cancelled") return false
        return session.elapsedSec >= 60
    }

    private fun computeHeatmapLevel(totalSec: Int, maxSec: Int): Int {
        if (totalSec <= 0 || maxSec <= 0) return 0
        val ratio = totalSec.toDouble() / maxSec.toDouble()
        return when {
            ratio <= 0.25 -> 1
            ratio <= 0.5 -> 2
            ratio <= 0.75 -> 3
            else -> 4
        }
    }

    private fun computeStreaks(dayTotals: Map<LocalDate, Int>, today: LocalDate): Pair<Int, Int> {
        val activeDates = dayTotals.entries
            .filter { it.value > 0 }
            .map { it.key }
            .sorted()

        if (activeDates.isEmpty()) return 0 to 0

        var bestStreak = 0
        var running = 0
        var prevDate: LocalDate? = null
        for (current in activeDates) {
            running = if (prevDate != null && ChronoUnit.DAYS.between(prevDate, current) == 1L) {
                running + 1
            } else {
                1
            }
            if (running > bestStreak) bestStreak = running
            prevDate = current
        }

        val yesterday = today.minusDays(1)
        var cursor: LocalDate? = when {
            (dayTotals[today] ?: 0) > 0 -> today
            (dayTotals[yesterday] ?: 0) > 0 -> yesterday
            else -> null
        }

        var currentStreak = 0
        while (cursor != null) {
            if ((dayTotals[cursor] ?: 0) <= 0) break
            currentStreak += 1
            cursor = cursor.minusDays(1)
        }

        return currentStreak to bestStreak
    }

    fun computeFocusStats(
        sessions: List<FocusSession>,
        distractionEvents: List<DistractionEvent>,
        modes: List<FocusMode>,
        today: LocalDate = LocalDate.now(),
        zoneId: ZoneId = ZoneId.systemDefault(),
    ): FocusStatsSummary {
        val min7Date = today.minusDays(6)
        val min30Date = today.minusDays(29)

        val dayTotals = mutableMapOf<LocalDate, Int>()
        data class ModeAcc(
            val modeId: String,
            val modeName: String,
            val modeIcon: String,
            var totalSec: Int,
            var count: Int,
        )
        val modeTotals = mutableMapOf<String, ModeAcc>()
        val modeById = modes.associateBy { it.id }

        var todaySec = 0
        var last7DaysSec = 0
        var last30DaysSec = 0
        var allTimeSec = 0
        var totalCompletedSessions = 0
        var cleanSessionsCount = 0
        var totalFinishedCount = 0

        for (session in sessions) {
            if (session.status != "cancelled") {
                totalFinishedCount += 1
                if (!session.hadBrokenDistraction && session.status != "broken") {
                    cleanSessionsCount += 1
                }
            }

            if (!isCountableSession(session)) continue

            val rawIso = session.endedAt.ifBlank { session.startedAt }
            val localDate = runCatching {
                Instant.parse(rawIso).atZone(zoneId).toLocalDate()
            }.getOrDefault(today)
            val sec = session.elapsedSec

            allTimeSec += sec
            totalCompletedSessions += 1
            dayTotals[localDate] = (dayTotals[localDate] ?: 0) + sec

            if (localDate == today) todaySec += sec
            if (!localDate.isBefore(min7Date) && !localDate.isAfter(today)) last7DaysSec += sec
            if (!localDate.isBefore(min30Date) && !localDate.isAfter(today)) last30DaysSec += sec

            val currentMode = modeById[session.modeId]
            val existing = modeTotals[session.modeId]
            if (existing != null) {
                existing.totalSec += sec
                existing.count += 1
            } else {
                modeTotals[session.modeId] = ModeAcc(
                    modeId = session.modeId,
                    modeName = currentMode?.name ?: session.modeName,
                    modeIcon = currentMode?.icon ?: session.modeIcon,
                    totalSec = sec,
                    count = 1,
                )
            }
        }

        val heatmapRaw = mutableListOf<Pair<LocalDate, Int>>()
        var maxHeatmapSec = 0
        for (offset in 83 downTo 0) {
            val d = today.minusDays(offset.toLong())
            val sec = dayTotals[d] ?: 0
            if (sec > maxHeatmapSec) maxHeatmapSec = sec
            heatmapRaw.add(d to sec)
        }
        val heatmapDays = heatmapRaw.map { (d, sec) ->
            HeatmapDay(
                dateKey = d.toString(),
                totalSec = sec,
                level = computeHeatmapLevel(sec, maxHeatmapSec),
            )
        }

        val dailyBars = (13 downTo 0).map { offset ->
            val d = today.minusDays(offset.toLong())
            DailyBarPoint(
                dateKey = d.toString(),
                label = weekdayRu(d.dayOfWeek),
                totalSec = dayTotals[d] ?: 0,
            )
        }

        val modeBreakdown = modeTotals.values
            .sortedByDescending { it.totalSec }
            .map { acc ->
                val pct = if (allTimeSec > 0) {
                    ((acc.totalSec.toDouble() / allTimeSec.toDouble()) * 100.0).roundToInt()
                } else {
                    0
                }
                ModeBreakdownItem(
                    modeId = acc.modeId,
                    modeName = acc.modeName,
                    modeIcon = acc.modeIcon,
                    totalSec = acc.totalSec,
                    sessionCount = acc.count,
                    percent = pct,
                )
            }

        val (currentStreak, bestStreak) = computeStreaks(dayTotals, today)

        var resistedCount = 0
        var snoozedCount = 0
        var brokenCount = 0
        for (evt in distractionEvents) {
            if (!isRealDistractionEvent(evt)) continue
            when (evt.action) {
                "resisted" -> resistedCount += 1
                "snoozed" -> snoozedCount += 1
                "broken" -> brokenCount += 1
            }
        }

        val cleanPercent = if (totalFinishedCount > 0) {
            ((cleanSessionsCount.toDouble() / totalFinishedCount.toDouble()) * 100.0).roundToInt()
        } else {
            100
        }

        return FocusStatsSummary(
            todaySec = todaySec,
            last7DaysSec = last7DaysSec,
            last30DaysSec = last30DaysSec,
            allTimeSec = allTimeSec,
            totalCompletedSessions = totalCompletedSessions,
            currentStreakDays = currentStreak,
            bestStreakDays = bestStreak,
            heatmapDays = heatmapDays,
            dailyBars = dailyBars,
            modeBreakdown = modeBreakdown,
            discipline = DisciplineStats(
                cleanSessionsCount = cleanSessionsCount,
                totalFinishedCount = totalFinishedCount,
                cleanPercent = cleanPercent,
                resistedCount = resistedCount,
                snoozedCount = snoozedCount,
                brokenCount = brokenCount,
            ),
        )
    }

    fun computeDailyGoalProgress(todaySec: Int, dailyGoalMinutes: Int): DailyGoalProgress {
        val goalMinutes = normalizeDailyGoalMinutes(dailyGoalMinutes)
        val safeTodaySec = maxOf(0, todaySec)
        val todayMinutes = safeTodaySec / 60
        val goalSec = goalMinutes * 60
        val percent = ((safeTodaySec.toDouble() / goalSec.toDouble()) * 100.0)
            .roundToInt()
            .coerceIn(0, 100)
        return DailyGoalProgress(
            goalMinutes = goalMinutes,
            todayMinutes = todayMinutes,
            todayGoalPercent = percent,
            todayGoalCompleted = safeTodaySec >= goalSec,
        )
    }

    fun getRecentSessions(
        sessions: List<FocusSession>,
        modes: List<FocusMode>,
        limit: Int = 20,
    ): List<RecentSessionItem> {
        val modeById = modes.associateBy { it.id }
        return sessions
            .filter { it.status != "cancelled" && it.elapsedSec >= 60 }
            .sortedByDescending { session ->
                val raw = session.endedAt.ifBlank { session.startedAt }
                runCatching { Instant.parse(raw).toEpochMilli() }.getOrDefault(0L)
            }
            .take(maxOf(1, limit))
            .map { session ->
                val currentMode = modeById[session.modeId]
                RecentSessionItem(
                    id = session.id,
                    modeId = session.modeId,
                    modeName = currentMode?.name ?: session.modeName,
                    modeIcon = currentMode?.icon ?: session.modeIcon,
                    elapsedSec = session.elapsedSec,
                    status = session.status,
                    isClean = !session.hadBrokenDistraction && session.status != "broken",
                    endedAt = session.endedAt.ifBlank { session.startedAt },
                    note = normalizeSessionNote(session.note),
                    protocol = session.protocol,
                    cycleGoal = normalizeCycleGoal(session.cycleGoal),
                    focusQuality = normalizeFocusQuality(session.focusQuality),
                    workType = session.workType,
                    isDraft = session.isDraft == true,
                    topic = session.topic,
                    olympiadMeta = session.olympiadMeta,
                    checkFormat = session.checkFormat,
                    fatigueAfter = session.fatigueAfter,
                    breakContext = session.breakContext,
                    nextStep = session.nextStep,
                    problemsCount = session.problems?.size ?: 0,
                )
            }
    }
}
