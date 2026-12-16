package ru.markkun.pixelfocus

import java.time.Instant
import java.time.LocalDate
import java.time.ZoneOffset
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import ru.markkun.pixelfocus.data.Achievements
import ru.markkun.pixelfocus.data.DistractionEvent
import ru.markkun.pixelfocus.data.FocusSession
import ru.markkun.pixelfocus.data.StatsCalculator

class AchievementsTest {
    private fun session(
        id: String,
        elapsedSec: Int,
        day: Int,
        hour: Int,
        note: String? = null,
    ): FocusSession {
        val iso = LocalDate.of(2026, 12, day).atTime(hour, 15).toInstant(ZoneOffset.UTC).toString()
        return FocusSession(
            id = id,
            modeId = "m1",
            modeName = "Физика",
            modeIcon = "flask",
            timerKind = "timer",
            targetDurationSec = elapsedSec,
            elapsedSec = elapsedSec,
            status = "completed",
            startedAt = iso,
            endedAt = iso,
            resistedDistractions = 0,
            snoozedDistractions = 0,
            hadBrokenDistraction = false,
            note = note,
        )
    }

    @Test
    fun `computes all 12 achievements across locked and unlocked states`() {
        val emptyStats = StatsCalculator.computeFocusStats(emptyList(), emptyList(), emptyList(), LocalDate.of(2026, 12, 16), ZoneOffset.UTC)
        val locked = Achievements.computeAchievements(
            sessions = emptyList(),
            stats = emptyStats,
            dailyGoalMinutes = 120,
            zoneId = ZoneOffset.UTC,
        )
        assertEquals(12, locked.size)
        assertTrue(locked.none { it.unlocked })
        assertTrue(locked.any { it.id == "five_sessions" && it.progressTarget == 5 })

        val sessions = (10..16).map { day ->
            session(
                id = "s-$day",
                elapsedSec = if (day == 16) 5400 else 3600,
                day = day,
                hour = when (day) {
                    16 -> 23
                    15 -> 6
                    else -> 12
                },
                note = if (day == 16) "Решил 8 задач" else null,
            )
        } + listOf(session(id = "s-extra", elapsedSec = 10800, day = 16, hour = 14))

        val events = (0 until 50).map { idx ->
            DistractionEvent(
                id = "e-$idx",
                sessionId = "s-16",
                ruleId = "r1",
                ruleLabel = "Telegram",
                processName = "org.telegram.messenger",
                windowTitle = "Telegram",
                action = "resisted",
                occurredAt = Instant.parse("2026-12-16T14:00:00Z").toString(),
            )
        }

        val stats = StatsCalculator.computeFocusStats(
            sessions = sessions,
            distractionEvents = events,
            modes = emptyList(),
            today = LocalDate.of(2026, 12, 16),
            zoneId = ZoneOffset.UTC,
        )
        val unlocked = Achievements.computeAchievements(
            sessions = sessions,
            stats = stats,
            dailyGoalMinutes = 120,
            zoneId = ZoneOffset.UTC,
        )
        assertEquals(12, unlocked.size)
        assertTrue(unlocked.all { it.unlocked })
        val fiveSessions = unlocked.first { it.id == "five_sessions" }
        assertTrue(fiveSessions.progressCurrent >= 5)
    }
}
