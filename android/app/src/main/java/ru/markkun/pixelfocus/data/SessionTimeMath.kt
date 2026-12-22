package ru.markkun.pixelfocus.data

import java.time.Instant

object SessionTimeMath {
    fun computeActiveElapsedSec(session: ActiveSession, nowMs: Long = System.currentTimeMillis()): Int {
        if (session.status != "running" || session.lastResumedAt.isNullOrBlank()) {
            return maxOf(0, session.accumulatedElapsedSec)
        }
        val resumedMs = runCatching { Instant.parse(session.lastResumedAt).toEpochMilli() }.getOrNull()
            ?: return maxOf(0, session.accumulatedElapsedSec)
        val deltaSec = maxOf(0L, (nowMs - resumedMs) / 1000L).toInt()
        return maxOf(0, maxOf(0, session.accumulatedElapsedSec) + deltaSec)
    }

    fun computeRemainingSec(session: ActiveSession, nowMs: Long = System.currentTimeMillis()): Int? {
        if (session.timerKind != "timer" || session.targetDurationSec == null) {
            return null
        }
        val elapsed = computeActiveElapsedSec(session, nowMs)
        return maxOf(0, session.targetDurationSec - elapsed)
    }

    fun computePhaseElapsedSec(session: ActiveSession, nowMs: Long = System.currentTimeMillis()): Int {
        val phase = StudyCycles.resolveSessionPhase(session)
        if (phase == "focus") {
            return computeActiveElapsedSec(session, nowMs)
        }
        val baseAcc = maxOf(0, session.phaseAccumulatedSec ?: 0)
        if (phase != "break") {
            return maxOf(0, session.phaseAccumulatedSec ?: session.accumulatedElapsedSec)
        }
        val startedIso = session.phaseStartedAt ?: session.lastResumedAt
        if (session.status != "running" || startedIso.isNullOrBlank()) {
            return baseAcc
        }
        val startedMs = runCatching { Instant.parse(startedIso).toEpochMilli() }.getOrNull()
            ?: return baseAcc
        val deltaSec = maxOf(0L, (nowMs - startedMs) / 1000L).toInt()
        return baseAcc + deltaSec
    }

    fun computePhaseRemainingSec(session: ActiveSession, nowMs: Long = System.currentTimeMillis()): Int? {
        val phase = StudyCycles.resolveSessionPhase(session)
        val protocol = StudyCycles.resolveSessionProtocol(session)
        if (phase == "focus") {
            if (protocol == "flowmodoro" || protocol == "stopwatch" || session.timerKind == "stopwatch") {
                return null
            }
            val target = session.phaseTargetSec ?: session.targetDurationSec ?: return null
            return maxOf(0, target - computeActiveElapsedSec(session, nowMs))
        }
        if (phase == "break") {
            val target = session.phaseTargetSec ?: 300
            return maxOf(0, target - computePhaseElapsedSec(session, nowMs))
        }
        if (phase == "awaiting_break") {
            return session.phaseTargetSec ?: 300
        }
        return 0
    }
}
