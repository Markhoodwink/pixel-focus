package ru.markkun.pixelfocus.data

import androidx.compose.runtime.Immutable
import java.time.DayOfWeek
import java.time.Instant
import java.time.LocalDate
import java.time.ZoneId
import java.time.temporal.ChronoUnit
import kotlin.math.roundToInt

const val MIN_HONEST_SAMPLE_SIZE = 5
const val ACTIVITY_STREAK_MIN_SEC = 30 * 60

@Immutable
data class WorkTypeTotals(
    val activeSec: Int,
    val reviewSec: Int,
    val passiveSec: Int,
    val activePercent: Int,
    val reviewPercent: Int,
    val passivePercent: Int,
)

@Immutable
data class PhysicsHonestMetrics(
    val totalPhysicsSec: Int,
    val physicsReviewSec: Int,
    val physicsReviewSharePercent: Int?,
    val variantOrPhysicsCount: Int,
    val criteriaCheckedCount: Int,
    val criteriaCheckedPercent: Int?,
)

@Immutable
data class CompletedDaysMetrics(
    val totalCompletedDays: Int,
    val daysMetGoal: Int,
    val goalCompletionPercent: Int?,
    val weekdayDaysCount: Int,
    val weekdayTotalSec: Int,
    val weekdayAvgMin: Int?,
    val weekendDaysCount: Int,
    val weekendTotalSec: Int,
    val weekendAvgMin: Int?,
)

@Immutable
data class DualStreaks(
    val activityStreakDays: Int,
    val bestActivityStreakDays: Int,
    val goalStreakDays: Int,
    val bestGoalStreakDays: Int,
)

@Immutable
data class ReviewQualityMetrics(
    val nonDraftCount: Int,
    val nonDraftPercent: Int?,
    val qualityRatedCount: Int,
    val qualityRatedPercent: Int?,
)

@Immutable
data class HonestTimeOfDayBucket(
    val id: String,
    val label: String,
    val totalSec: Int,
    val totalMinutes: Int,
    val sessionCount: Int,
    val cleanSessionCount: Int,
    val avgCleanSessionMin: Int?,
    val qualitySampleCount: Int,
    val avgFocusQuality: Double?,
    val realDistractionsCount: Int,
    val realDistractionsPerHour: Double?,
    val hasEnoughData: Boolean,
)

@Immutable
data class HonestBreakContextBucket(
    val id: String,
    val label: String,
    val sessionCount: Int,
    val avgFocusQuality: Double?,
    val qualitySampleCount: Int,
    val avgFatigue: Double?,
    val fatigueSampleCount: Int,
    val avgSessionMin: Int?,
    val realDistractionsCount: Int,
    val realDistractionsPerHour: Double?,
)

@Immutable
data class HonestDistractionAppRow(
    val target: String,
    val resistedCount: Int,
    val snoozedCount: Int,
    val brokenCount: Int,
    val totalCount: Int,
    val perWorkHour: Double?,
)

@Immutable
data class HonestDistractionSummary(
    val byApp: List<HonestDistractionAppRow>,
    val totalRealCount: Int,
    val excludedMusicCount: Int,
    val realPerWorkHour: Double?,
)

@Immutable
data class HonestAnalyticsResult(
    val todayKey: String,
    val fromDateKey: String?,
    val toDateKey: String?,
    val weekdayGoalMin: Int,
    val weekendGoalMin: Int,
    val totalSec: Int,
    val totalMinutes: Int,
    val sessionsCount: Int,
    val workType: WorkTypeTotals,
    val physics: PhysicsHonestMetrics,
    val completedDays: CompletedDaysMetrics,
    val streaks: DualStreaks,
    val reviewQuality: ReviewQualityMetrics,
    val timeOfDayBuckets: List<HonestTimeOfDayBucket>,
    val peakTimeBucketId: String?,
    val breakContextBuckets: List<HonestBreakContextBucket>,
    val distractions: HonestDistractionSummary,
)

object HonestAnalytics {
    val TIME_BUCKET_META: List<Pair<String, String>> = listOf(
        "morning" to "Утро 05–11",
        "afternoon" to "День 12–17",
        "evening" to "Вечер 18–22",
        "night" to "Ночь 23–04",
    )

    val BREAK_CONTEXT_META: List<Pair<String, String>> = listOf(
        "light_move" to "Свет + движение",
        "bed_dark" to "Кровать + темнота",
        "phone" to "Телефон",
        "none" to "Нет",
        "unspecified" to "Не указано",
    )

    fun isWeekendDate(date: LocalDate): Boolean =
        date.dayOfWeek == DayOfWeek.SATURDAY || date.dayOfWeek == DayOfWeek.SUNDAY

    fun getGoalMinutesForDate(date: LocalDate, settings: SyncedSettings): Int {
        val weekday = normalizeWeekdayGoalMin(settings.weekdayGoalMin, settings.dailyGoalMinutes)
        val weekend = normalizeWeekendGoalMin(settings.weekendGoalMin)
        return if (isWeekendDate(date)) weekend else weekday
    }

    fun resolveTimeBucketId(hour: Int): String = when (hour) {
        in 5..11 -> "morning"
        in 12..17 -> "afternoon"
        in 18..22 -> "evening"
        else -> "night"
    }

    private fun round1(value: Double): Double = (value * 10.0).roundToInt() / 10.0

    private fun parseInstant(iso: String?): Instant? =
        if (iso.isNullOrBlank()) null else runCatching { Instant.parse(iso) }.getOrNull()

    private fun computeBestStreak(
        dayTotals: Map<LocalDate, Int>,
        predicate: (LocalDate, Int) -> Boolean,
    ): Int {
        val keys = dayTotals.entries.filter { predicate(it.key, it.value) }.map { it.key }.sorted()
        if (keys.isEmpty()) return 0
        var best = 0
        var running = 0
        var prev: LocalDate? = null
        for (cur in keys) {
            running = if (prev != null && ChronoUnit.DAYS.between(prev, cur) == 1L) running + 1 else 1
            if (running > best) best = running
            prev = cur
        }
        return best
    }

    private fun computeCurrentStreak(
        dayTotals: Map<LocalDate, Int>,
        today: LocalDate,
        predicate: (LocalDate, Int) -> Boolean,
    ): Int {
        val todayMet = predicate(today, dayTotals[today] ?: 0)
        val yesterday = today.minusDays(1)
        val yesterdayMet = predicate(yesterday, dayTotals[yesterday] ?: 0)
        var cursor: LocalDate? = when {
            todayMet -> today
            yesterdayMet -> yesterday
            else -> null
        }
        var streak = 0
        while (cursor != null) {
            if (!predicate(cursor, dayTotals[cursor] ?: 0)) break
            streak += 1
            cursor = cursor.minusDays(1)
        }
        return streak
    }

    fun compute(
        sessions: List<FocusSession>,
        distractionEvents: List<DistractionEvent>,
        modes: List<FocusMode>,
        settings: SyncedSettings,
        fromDate: LocalDate? = null,
        toDate: LocalDate? = null,
        today: LocalDate = LocalDate.now(),
        zoneId: ZoneId = ZoneId.systemDefault(),
    ): HonestAnalyticsResult {
        val weekdayGoalMin = normalizeWeekdayGoalMin(settings.weekdayGoalMin, settings.dailyGoalMinutes)
        val weekendGoalMin = normalizeWeekendGoalMin(settings.weekendGoalMin)
        val normalizedSettings = settings.copy(
            dailyGoalMinutes = weekdayGoalMin,
            weekdayGoalMin = weekdayGoalMin,
            weekendGoalMin = weekendGoalMin,
        )
        val modeById = modes.associateBy { it.id }

        val allDayTotals = mutableMapOf<LocalDate, Int>()
        var earliestDate: LocalDate? = null
        for (s in sessions) {
            if (!StatsCalculator.isCountableSession(s)) continue
            val d = parseInstant(s.endedAt.ifBlank { s.startedAt })?.atZone(zoneId)?.toLocalDate() ?: today
            allDayTotals[d] = (allDayTotals[d] ?: 0) + maxOf(0, s.elapsedSec)
            if (earliestDate == null || d.isBefore(earliestDate)) earliestDate = d
        }

        val meetsActivity: (LocalDate, Int) -> Boolean = { _, sec -> sec >= ACTIVITY_STREAK_MIN_SEC }
        val meetsGoal: (LocalDate, Int) -> Boolean = { d, sec -> sec >= getGoalMinutesForDate(d, normalizedSettings) * 60 }

        val streaks = DualStreaks(
            activityStreakDays = computeCurrentStreak(allDayTotals, today, meetsActivity),
            bestActivityStreakDays = computeBestStreak(allDayTotals, meetsActivity),
            goalStreakDays = computeCurrentStreak(allDayTotals, today, meetsGoal),
            bestGoalStreakDays = computeBestStreak(allDayTotals, meetsGoal),
        )

        fun inRange(d: LocalDate): Boolean {
            if (fromDate != null && d.isBefore(fromDate)) return false
            if (toDate != null && d.isAfter(toDate)) return false
            return true
        }

        val periodSessions = sessions.filter { s ->
            if (!StatsCalculator.isCountableSession(s)) return@filter false
            val d = parseInstant(s.endedAt.ifBlank { s.startedAt })?.atZone(zoneId)?.toLocalDate() ?: today
            inRange(d)
        }

        data class TimeAcc(
            val id: String,
            val label: String,
            var totalSec: Int = 0,
            var sessionCount: Int = 0,
            var cleanSessionCount: Int = 0,
            var cleanSecSum: Int = 0,
            var qualitySum: Int = 0,
            var qualityCount: Int = 0,
            var realDistractionsCount: Int = 0,
        )
        val timeAcc = linkedMapOf<String, TimeAcc>().apply {
            TIME_BUCKET_META.forEach { (id, label) -> put(id, TimeAcc(id, label)) }
        }

        data class BreakAcc(
            val id: String,
            val label: String,
            var totalSec: Int = 0,
            var sessionCount: Int = 0,
            var qualitySum: Int = 0,
            var qualityCount: Int = 0,
            var fatigueSum: Int = 0,
            var fatigueCount: Int = 0,
            var realDistractionsCount: Int = 0,
        )
        val breakAcc = linkedMapOf<String, BreakAcc>().apply {
            BREAK_CONTEXT_META.forEach { (id, label) -> put(id, BreakAcc(id, label)) }
        }

        val periodDayTotals = mutableMapOf<LocalDate, Int>()
        val sessionBreakMap = mutableMapOf<String, String>()
        var totalSec = 0
        var activeSec = 0
        var reviewSec = 0
        var passiveSec = 0
        var totalPhysicsSec = 0
        var physicsReviewSec = 0
        var variantOrPhysicsCount = 0
        var criteriaCheckedCount = 0
        var nonDraftCount = 0
        var qualityRatedCount = 0

        for (s in periodSessions) {
            val startZdt = (parseInstant(s.startedAt) ?: parseInstant(s.endedAt))?.atZone(zoneId)
                ?: today.atStartOfDay(zoneId)
            val endDate = parseInstant(s.endedAt.ifBlank { s.startedAt })?.atZone(zoneId)?.toLocalDate() ?: today
            val sec = maxOf(0, s.elapsedSec)
            val isClean = !s.hadBrokenDistraction && s.status != "broken"
            val mode = modeById[s.modeId]
            val wt = OlympiadHelpers.normalizeWorkType(s.workType)
                ?: OlympiadHelpers.inferWorkType(mode?.workType, mode?.physicsSubkind, mode?.name ?: s.modeName)
            val physics = OlympiadHelpers.isPhysicsMode(mode?.name ?: s.modeName, mode?.physicsSubkind)
            val variantLike = OlympiadHelpers.isVariantPhysicsMode(mode?.name ?: s.modeName, mode?.physicsSubkind) ||
                s.olympiadMeta != null
            val q = normalizeFocusQuality(s.focusQuality)

            totalSec += sec
            periodDayTotals[endDate] = (periodDayTotals[endDate] ?: 0) + sec
            when (wt) {
                "active" -> activeSec += sec
                "review" -> reviewSec += sec
                else -> passiveSec += sec
            }
            if (physics) {
                totalPhysicsSec += sec
                if (wt == "review") physicsReviewSec += sec
            }
            if (variantLike || (physics && !s.problems.isNullOrEmpty())) {
                variantOrPhysicsCount += 1
                if (s.checkFormat == "criteria") criteriaCheckedCount += 1
            }
            if (s.isDraft != true) nonDraftCount += 1
            if (q != null) qualityRatedCount += 1

            timeAcc[resolveTimeBucketId(startZdt.hour)]?.let { tb ->
                tb.totalSec += sec
                tb.sessionCount += 1
                if (isClean) {
                    tb.cleanSessionCount += 1
                    tb.cleanSecSum += sec
                }
                if (q != null) {
                    tb.qualitySum += q
                    tb.qualityCount += 1
                }
            }

            val bKey = s.breakContext?.takeIf { it in breakAcc.keys } ?: "unspecified"
            sessionBreakMap[s.id] = bKey
            breakAcc[bKey]?.let { bb ->
                bb.totalSec += sec
                bb.sessionCount += 1
                if (q != null) {
                    bb.qualitySum += q
                    bb.qualityCount += 1
                }
                val fat = s.fatigueAfter
                if (fat != null && fat in 1..3) {
                    bb.fatigueSum += fat
                    bb.fatigueCount += 1
                }
            }
        }

        data class AppAcc(
            val target: String,
            var resisted: Int = 0,
            var snoozed: Int = 0,
            var broken: Int = 0,
        )
        val appAcc = mutableMapOf<String, AppAcc>()
        var totalRealCount = 0
        var excludedMusicCount = 0

        for (evt in distractionEvents) {
            val zdt = parseInstant(evt.occurredAt)?.atZone(zoneId) ?: continue
            if (!inRange(zdt.toLocalDate())) continue
            if (!isRealDistractionEvent(evt)) {
                excludedMusicCount += 1
                continue
            }
            totalRealCount += 1
            timeAcc[resolveTimeBucketId(zdt.hour)]?.let { it.realDistractionsCount += 1 }
            sessionBreakMap[evt.sessionId]?.let { bKey ->
                breakAcc[bKey]?.let { it.realDistractionsCount += 1 }
            }
            val target = evt.ruleLabel.ifBlank { evt.processName }.ifBlank { "Другое" }.trim()
            val rec = appAcc.getOrPut(target) { AppAcc(target) }
            when (evt.action) {
                "resisted" -> rec.resisted += 1
                "snoozed" -> rec.snoozed += 1
                "broken" -> rec.broken += 1
            }
        }

        // Completed days only: STRICTLY excludes unfinished today
        val yesterday = today.minusDays(1)
        val effTo = if (toDate != null && toDate.isBefore(today)) toDate else yesterday
        val effFrom = fromDate ?: earliestDate
        var totalCompletedDays = 0
        var daysMetGoal = 0
        var weekdayDaysCount = 0
        var weekdayTotalSec = 0
        var weekendDaysCount = 0
        var weekendTotalSec = 0

        if (effFrom != null && !effFrom.isAfter(effTo)) {
            var cursor: LocalDate = effFrom
            while (!cursor.isAfter(effTo)) {
                val sec = periodDayTotals[cursor] ?: 0
                totalCompletedDays += 1
                if (sec >= getGoalMinutesForDate(cursor, normalizedSettings) * 60) {
                    daysMetGoal += 1
                }
                if (isWeekendDate(cursor)) {
                    weekendDaysCount += 1
                    weekendTotalSec += sec
                } else {
                    weekdayDaysCount += 1
                    weekdayTotalSec += sec
                }
                cursor = cursor.plusDays(1)
            }
        }

        val completedDays = CompletedDaysMetrics(
            totalCompletedDays = totalCompletedDays,
            daysMetGoal = daysMetGoal,
            goalCompletionPercent = if (totalCompletedDays > 0) {
                ((daysMetGoal.toDouble() / totalCompletedDays.toDouble()) * 100.0).roundToInt()
            } else null,
            weekdayDaysCount = weekdayDaysCount,
            weekdayTotalSec = weekdayTotalSec,
            weekdayAvgMin = if (weekdayDaysCount > 0) {
                (weekdayTotalSec / 60.0 / weekdayDaysCount).roundToInt()
            } else null,
            weekendDaysCount = weekendDaysCount,
            weekendTotalSec = weekendTotalSec,
            weekendAvgMin = if (weekendDaysCount > 0) {
                (weekendTotalSec / 60.0 / weekendDaysCount).roundToInt()
            } else null,
        )

        val workType = WorkTypeTotals(
            activeSec = activeSec,
            reviewSec = reviewSec,
            passiveSec = passiveSec,
            activePercent = if (totalSec > 0) ((activeSec.toDouble() / totalSec) * 100.0).roundToInt() else 0,
            reviewPercent = if (totalSec > 0) ((reviewSec.toDouble() / totalSec) * 100.0).roundToInt() else 0,
            passivePercent = if (totalSec > 0) ((passiveSec.toDouble() / totalSec) * 100.0).roundToInt() else 0,
        )

        val physics = PhysicsHonestMetrics(
            totalPhysicsSec = totalPhysicsSec,
            physicsReviewSec = physicsReviewSec,
            physicsReviewSharePercent = if (totalPhysicsSec > 0) {
                ((physicsReviewSec.toDouble() / totalPhysicsSec) * 100.0).roundToInt()
            } else null,
            variantOrPhysicsCount = variantOrPhysicsCount,
            criteriaCheckedCount = criteriaCheckedCount,
            criteriaCheckedPercent = if (variantOrPhysicsCount > 0) {
                ((criteriaCheckedCount.toDouble() / variantOrPhysicsCount) * 100.0).roundToInt()
            } else null,
        )

        val sessionsCount = periodSessions.size
        val reviewQuality = ReviewQualityMetrics(
            nonDraftCount = nonDraftCount,
            nonDraftPercent = if (sessionsCount > 0) {
                ((nonDraftCount.toDouble() / sessionsCount) * 100.0).roundToInt()
            } else null,
            qualityRatedCount = qualityRatedCount,
            qualityRatedPercent = if (sessionsCount > 0) {
                ((qualityRatedCount.toDouble() / sessionsCount) * 100.0).roundToInt()
            } else null,
        )

        val timeBuckets = timeAcc.values.map { acc ->
            val hours = acc.totalSec / 3600.0
            HonestTimeOfDayBucket(
                id = acc.id,
                label = acc.label,
                totalSec = acc.totalSec,
                totalMinutes = (acc.totalSec / 60.0).roundToInt(),
                sessionCount = acc.sessionCount,
                cleanSessionCount = acc.cleanSessionCount,
                avgCleanSessionMin = if (acc.cleanSessionCount > 0) {
                    (acc.cleanSecSum / 60.0 / acc.cleanSessionCount).roundToInt()
                } else null,
                qualitySampleCount = acc.qualityCount,
                avgFocusQuality = if (acc.qualityCount > 0) {
                    round1(acc.qualitySum.toDouble() / acc.qualityCount)
                } else null,
                realDistractionsCount = acc.realDistractionsCount,
                realDistractionsPerHour = if (hours > 0.0) round1(acc.realDistractionsCount / hours) else null,
                hasEnoughData = acc.sessionCount >= MIN_HONEST_SAMPLE_SIZE,
            )
        }

        var peakTimeBucketId: String? = null
        var bestScore = Double.NEGATIVE_INFINITY
        for (b in timeBuckets) {
            if (!b.hasEnoughData) continue
            val dph = b.realDistractionsPerHour ?: 0.0
            val avgClean = b.avgCleanSessionMin ?: 0
            val avgQ = b.avgFocusQuality ?: 2.0
            val score = (1.0 / (1.0 + dph)) * 0.4 +
                minOf(1.0, avgClean / 90.0) * 0.3 +
                ((avgQ - 1.0) / 2.0) * 0.3
            if (score > bestScore) {
                bestScore = score
                peakTimeBucketId = b.id
            }
        }

        val breakBuckets = breakAcc.values.map { acc ->
            val hours = acc.totalSec / 3600.0
            HonestBreakContextBucket(
                id = acc.id,
                label = acc.label,
                sessionCount = acc.sessionCount,
                avgFocusQuality = if (acc.qualityCount > 0) {
                    round1(acc.qualitySum.toDouble() / acc.qualityCount)
                } else null,
                qualitySampleCount = acc.qualityCount,
                avgFatigue = if (acc.fatigueCount > 0) {
                    round1(acc.fatigueSum.toDouble() / acc.fatigueCount)
                } else null,
                fatigueSampleCount = acc.fatigueCount,
                avgSessionMin = if (acc.sessionCount > 0) {
                    (acc.totalSec / 60.0 / acc.sessionCount).roundToInt()
                } else null,
                realDistractionsCount = acc.realDistractionsCount,
                realDistractionsPerHour = if (hours > 0.0) round1(acc.realDistractionsCount / hours) else null,
            )
        }

        val totalHours = totalSec / 3600.0
        val byApp = appAcc.values.map { r ->
            val total = r.resisted + r.snoozed + r.broken
            HonestDistractionAppRow(
                target = r.target,
                resistedCount = r.resisted,
                snoozedCount = r.snoozed,
                brokenCount = r.broken,
                totalCount = total,
                perWorkHour = if (totalHours > 0.0) round1(total / totalHours) else null,
            )
        }.sortedByDescending { it.totalCount }

        return HonestAnalyticsResult(
            todayKey = today.toString(),
            fromDateKey = fromDate?.toString(),
            toDateKey = toDate?.toString(),
            weekdayGoalMin = weekdayGoalMin,
            weekendGoalMin = weekendGoalMin,
            totalSec = totalSec,
            totalMinutes = (totalSec / 60.0).roundToInt(),
            sessionsCount = sessionsCount,
            workType = workType,
            physics = physics,
            completedDays = completedDays,
            streaks = streaks,
            reviewQuality = reviewQuality,
            timeOfDayBuckets = timeBuckets,
            peakTimeBucketId = peakTimeBucketId,
            breakContextBuckets = breakBuckets,
            distractions = HonestDistractionSummary(
                byApp = byApp,
                totalRealCount = totalRealCount,
                excludedMusicCount = excludedMusicCount,
                realPerWorkHour = if (totalHours > 0.0) round1(totalRealCount / totalHours) else null,
            ),
        )
    }
}
