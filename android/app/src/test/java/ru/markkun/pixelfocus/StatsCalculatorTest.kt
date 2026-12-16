package ru.markkun.pixelfocus

import java.time.LocalDate
import java.time.ZoneOffset
import org.junit.Assert.assertEquals
import org.junit.Test
import ru.markkun.pixelfocus.data.DistractionEvent
import ru.markkun.pixelfocus.data.FocusMode
import ru.markkun.pixelfocus.data.FocusSession
import ru.markkun.pixelfocus.data.StatsCalculator

class StatsCalculatorTest {
    @Test
    fun `computes KPI totals, streaks, heatmap, and discipline parity`() {
        val mode = FocusMode(
            id = "m1",
            name = "Матан",
            icon = "book",
            defaultTimerKind = "timer",
            defaultDurationMinutes = 30,
            order = 0,
            createdAt = "2026-12-10T08:00:00Z",
            updatedAt = "2026-12-10T08:00:00Z",
        )
        val sessions = listOf(
            FocusSession(
                id = "s1",
                modeId = "m1",
                modeName = "Матан",
                modeIcon = "book",
                timerKind = "timer",
                targetDurationSec = 1800,
                elapsedSec = 1800,
                status = "completed",
                startedAt = "2026-12-14T09:00:00Z",
                endedAt = "2026-12-14T09:30:00Z",
                resistedDistractions = 1,
                snoozedDistractions = 0,
                hadBrokenDistraction = false,
            ),
            FocusSession(
                id = "s2",
                modeId = "m1",
                modeName = "Матан",
                modeIcon = "book",
                timerKind = "timer",
                targetDurationSec = 1800,
                elapsedSec = 900,
                status = "broken",
                startedAt = "2026-12-13T12:00:00Z",
                endedAt = "2026-12-13T12:15:00Z",
                resistedDistractions = 0,
                snoozedDistractions = 1,
                hadBrokenDistraction = true,
            ),
            // Менее 60 секунд и отменённые не учитываются в итогах времени
            FocusSession(
                id = "s3",
                modeId = "m1",
                modeName = "Матан",
                modeIcon = "book",
                timerKind = "stopwatch",
                targetDurationSec = null,
                elapsedSec = 45,
                status = "completed_early",
                startedAt = "2026-12-14T11:00:00Z",
                endedAt = "2026-12-14T11:00:45Z",
                resistedDistractions = 0,
                snoozedDistractions = 0,
                hadBrokenDistraction = false,
            ),
        )
        val events = listOf(
            DistractionEvent("e1", "s1", "r1", "Telegram", "tg", "Telegram", "resisted", "2026-12-14T09:10:00Z"),
            DistractionEvent("e2", "s2", "r2", "YouTube", "chrome", "YouTube", "snoozed", "2026-12-13T12:05:00Z"),
            DistractionEvent("e3", "s2", "r2", "YouTube", "chrome", "YouTube", "broken", "2026-12-13T12:15:00Z"),
        )

        val summary = StatsCalculator.computeFocusStats(
            sessions = sessions,
            distractionEvents = events,
            modes = listOf(mode),
            today = LocalDate.of(2026, 12, 14),
            zoneId = ZoneOffset.UTC,
        )

        assertEquals(1800, summary.todaySec)
        assertEquals(2700, summary.last7DaysSec)
        assertEquals(2700, summary.allTimeSec)
        assertEquals(2, summary.totalCompletedSessions)
        assertEquals(2, summary.currentStreakDays)
        assertEquals(2, summary.bestStreakDays)
        assertEquals(84, summary.heatmapDays.size)
        assertEquals(14, summary.dailyBars.size)
        assertEquals(1, summary.discipline.resistedCount)
        assertEquals(1, summary.discipline.snoozedCount)
        assertEquals(1, summary.discipline.brokenCount)
        assertEquals(67, summary.discipline.cleanPercent)

        val goalHalf = StatsCalculator.computeDailyGoalProgress(3600, 120)
        assertEquals(50, goalHalf.todayGoalPercent)
        assertEquals(false, goalHalf.todayGoalCompleted)

        val goalFull = StatsCalculator.computeDailyGoalProgress(7500, 120)
        assertEquals(100, goalFull.todayGoalPercent)
        assertEquals(true, goalFull.todayGoalCompleted)

        val recent = StatsCalculator.getRecentSessions(sessions, listOf(mode), 10)
        assertEquals(2, recent.size)
        assertEquals("s1", recent[0].id)
        assertEquals("s2", recent[1].id)
    }
}
