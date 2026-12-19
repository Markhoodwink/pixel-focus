package ru.markkun.pixelfocus.data

import androidx.compose.runtime.Immutable
import java.time.Instant
import java.time.LocalDate
import java.time.ZoneId
import kotlin.math.roundToInt

enum class SessionTimeBucket(val id: String, val labelRu: String) {
    ALL("all", "Любое"),
    MORNING("morning", "Утро"),
    AFTERNOON("afternoon", "День"),
    EVENING("evening", "Вечер"),
    NIGHT("night", "Ночь"),
}

enum class SessionPeriodFilter(val id: String, val labelRu: String) {
    ALL("all", "Всё время"),
    TODAY("today", "Сегодня"),
    DAYS_7("7d", "7 дн."),
    DAYS_30("30d", "30 дн."),
}

@Immutable
data class SessionExplorerFilter(
    val modeId: String = "all",
    val timeBucket: SessionTimeBucket = SessionTimeBucket.ALL,
    val period: SessionPeriodFilter = SessionPeriodFilter.ALL,
    val protocol: String = "all",
    val onlyClean: Boolean = false,
    val onlyWithNote: Boolean = false,
) {
    val isActive: Boolean
        get() = modeId != "all" ||
            timeBucket != SessionTimeBucket.ALL ||
            period != SessionPeriodFilter.ALL ||
            protocol != "all" ||
            onlyClean ||
            onlyWithNote
}

@Immutable
data class TimeBucketStat(
    val count: Int = 0,
    val totalDurationSec: Int = 0,
)

@Immutable
data class SessionExplorerStats(
    val count: Int = 0,
    val totalDurationSec: Int = 0,
    val avgDurationSec: Int = 0,
    val cleanCount: Int = 0,
    val cleanRatePct: Int = 0,
    val byTimeBucket: Map<SessionTimeBucket, TimeBucketStat> = emptyMap(),
)

object SessionExplorer {
    fun getSessionTimeBucket(
        startedAtIso: String,
        zoneId: ZoneId = ZoneId.systemDefault(),
    ): SessionTimeBucket? {
        val zoned = runCatching { Instant.parse(startedAtIso).atZone(zoneId) }.getOrNull() ?: return null
        return when (zoned.hour) {
            in 5..11 -> SessionTimeBucket.MORNING
            in 12..17 -> SessionTimeBucket.AFTERNOON
            in 18..22 -> SessionTimeBucket.EVENING
            else -> SessionTimeBucket.NIGHT
        }
    }

    fun resolveEffectiveProtocol(session: FocusSession): String {
        val raw = session.protocol?.takeIf { it.isNotBlank() }
        if (raw != null) return raw
        return if (session.timerKind == "stopwatch") "stopwatch" else "pomodoro_25_5"
    }

    fun computeStats(
        sessions: List<FocusSession>,
        filter: SessionExplorerFilter,
        today: LocalDate = LocalDate.now(),
        zoneId: ZoneId = ZoneId.systemDefault(),
    ): SessionExplorerStats {
        val min7 = today.minusDays(6)
        val min30 = today.minusDays(29)

        val buckets = mutableMapOf(
            SessionTimeBucket.MORNING to Pair(0, 0),
            SessionTimeBucket.AFTERNOON to Pair(0, 0),
            SessionTimeBucket.EVENING to Pair(0, 0),
            SessionTimeBucket.NIGHT to Pair(0, 0),
        )

        var count = 0
        var totalDurationSec = 0
        var cleanCount = 0

        for (session in sessions) {
            if (!StatsCalculator.isCountableSession(session)) continue
            if (filter.modeId != "all" && session.modeId != filter.modeId) continue

            val isClean = !session.hadBrokenDistraction && session.status != "broken"
            if (filter.onlyClean && !isClean) continue
            if (filter.onlyWithNote && normalizeSessionNote(session.note) == null) continue
            if (filter.protocol != "all" && resolveEffectiveProtocol(session) != filter.protocol) continue

            if (filter.period != SessionPeriodFilter.ALL) {
                val endRaw = session.endedAt.ifBlank { session.startedAt }
                val date = runCatching { Instant.parse(endRaw).atZone(zoneId).toLocalDate() }.getOrNull()
                    ?: continue
                when (filter.period) {
                    SessionPeriodFilter.TODAY -> if (date != today) continue
                    SessionPeriodFilter.DAYS_7 -> if (date.isBefore(min7) || date.isAfter(today)) continue
                    SessionPeriodFilter.DAYS_30 -> if (date.isBefore(min30) || date.isAfter(today)) continue
                    SessionPeriodFilter.ALL -> Unit
                }
            }

            val bucket = getSessionTimeBucket(session.startedAt.ifBlank { session.endedAt }, zoneId)
            if (bucket != null) {
                val prev = buckets[bucket] ?: (0 to 0)
                buckets[bucket] = (prev.first + 1) to (prev.second + session.elapsedSec)
            }

            if (filter.timeBucket != SessionTimeBucket.ALL && bucket != filter.timeBucket) continue

            count += 1
            totalDurationSec += session.elapsedSec
            if (isClean) cleanCount += 1
        }

        val byBucket = buckets.mapValues { TimeBucketStat(it.value.first, it.value.second) }
        return SessionExplorerStats(
            count = count,
            totalDurationSec = totalDurationSec,
            avgDurationSec = if (count > 0) (totalDurationSec.toDouble() / count).roundToInt() else 0,
            cleanCount = cleanCount,
            cleanRatePct = if (count > 0) ((cleanCount.toDouble() / count) * 100.0).roundToInt() else 0,
            byTimeBucket = byBucket,
        )
    }
}
