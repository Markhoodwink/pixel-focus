package ru.markkun.pixelfocus

import java.time.Instant
import java.time.LocalDate
import java.time.ZoneOffset
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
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
        startHour: Int,
        startMinute: Int = 15,
        endDay: Int = day,
        endHour: Int = startHour,
        endMinute: Int = startMinute,
        modeId: String = "m1",
        protocol: String? = "pomodoro_25_5",
        note: String? = null,
    ): FocusSession {
        val startIso = LocalDate.of(2026, 12, day).atTime(startHour, startMinute).toInstant(ZoneOffset.UTC).toString()
        val endIso = LocalDate.of(2026, 12, endDay).atTime(endHour, endMinute).toInstant(ZoneOffset.UTC).toString()
        return FocusSession(
            id = id,
            modeId = modeId,
            modeName = "Физика",
            modeIcon = "flask",
            timerKind = "timer",
            targetDurationSec = elapsedSec,
            elapsedSec = elapsedSec,
            status = "completed",
            startedAt = startIso,
            endedAt = endIso,
            resistedDistractions = 0,
            snoozedDistractions = 0,
            hadBrokenDistraction = false,
            note = note,
            protocol = protocol,
        )
    }

    @Test
    fun `computes all 30 achievements across locked and unlocked states`() {
        val emptyStats = StatsCalculator.computeFocusStats(emptyList(), emptyList(), emptyList(), LocalDate.of(2026, 12, 16), ZoneOffset.UTC)
        val locked = Achievements.computeAchievements(
            sessions = emptyList(),
            stats = emptyStats,
            dailyGoalMinutes = 120,
            zoneId = ZoneOffset.UTC,
        )
        assertEquals(30, locked.size)
        assertTrue(locked.none { it.unlocked })
        assertTrue(locked.none { it.description.contains("Завершите") || it.description.contains("Удерживайте") })
        assertTrue(locked.any { it.id == "early_bird" && it.description == "Начни сессию фокуса между 05:00 и 08:59" })

        val sessions = (10..16).map { day ->
            session(
                id = "s-$day",
                elapsedSec = if (day == 16) 7200 else 3600,
                day = day,
                startHour = when (day) {
                    16 -> 23
                    15 -> 6
                    else -> 12
                },
                modeId = when {
                    day % 3 == 0 -> "m3"
                    day % 2 == 0 -> "m2"
                    else -> "m1"
                },
                protocol = when {
                    day % 3 == 0 -> "deep_50_10"
                    day % 2 == 0 -> "ultradian_90_20"
                    else -> "pomodoro_25_5"
                },
                note = "Заметка $day",
            )
        } + (0 until 4).map { idx ->
            session(
                id = "s-lark-$idx",
                elapsedSec = 3600,
                day = 16,
                startHour = 7,
                startMinute = idx,
                note = "Утро $idx",
            )
        } + listOf(session(id = "s-extra", elapsedSec = 14400, day = 16, startHour = 14))

        val events = (0 until 150).map { idx ->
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
        ).associateBy { it.id }

        assertEquals(30, unlocked.size)
        listOf(
            "first_spark", "clean_hour", "marathon", "ultramarathon", "iron_will",
            "shield_master", "fortress", "streak_3", "streak_7", "five_sessions",
            "daily_goal_hit", "double_goal", "night_owl", "early_bird", "lark_5",
            "ten_hours", "five_hours", "clean_streak_10", "hat_trick", "chronicler",
            "weekend_warrior", "rhythm_explorer", "versatile",
        ).forEach { id ->
            assertTrue("Expected $id to be unlocked", unlocked[id]?.unlocked == true)
        }
        assertFalse(unlocked["hundred_hours"]?.unlocked == true)
    }

    @Test
    fun `early_bird evaluates strictly by startedAt hour`() {
        val beforeFive = listOf(
            session(id = "b5", elapsedSec = 3600, day = 16, startHour = 4, startMinute = 30, endHour = 5, endMinute = 30),
        )
        val s1 = StatsCalculator.computeFocusStats(beforeFive, emptyList(), emptyList(), LocalDate.of(2026, 12, 16), ZoneOffset.UTC)
        val a1 = Achievements.computeAchievements(beforeFive, s1, 120, ZoneOffset.UTC).associateBy { it.id }
        assertFalse(a1["early_bird"]?.unlocked == true)
        assertEquals(0, a1["lark_5"]?.progressCurrent)
        assertTrue(a1["night_owl"]?.unlocked == true)

        val startedMorning = listOf(
            session(id = "m845", elapsedSec = 2700, day = 16, startHour = 8, startMinute = 45, endHour = 9, endMinute = 30),
        )
        val s2 = StatsCalculator.computeFocusStats(startedMorning, emptyList(), emptyList(), LocalDate.of(2026, 12, 16), ZoneOffset.UTC)
        val a2 = Achievements.computeAchievements(startedMorning, s2, 120, ZoneOffset.UTC).associateBy { it.id }
        assertTrue(a2["early_bird"]?.unlocked == true)
        assertEquals(1, a2["lark_5"]?.progressCurrent)
        assertFalse(a2["night_owl"]?.unlocked == true)
    }
}
