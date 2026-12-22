package ru.markkun.pixelfocus

import java.time.LocalDate
import java.time.LocalTime
import java.time.ZoneOffset
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import ru.markkun.pixelfocus.data.DistractionEvent
import ru.markkun.pixelfocus.data.FocusMode
import ru.markkun.pixelfocus.data.FocusSession
import ru.markkun.pixelfocus.data.HonestAnalytics
import ru.markkun.pixelfocus.data.SyncedSettings

class HonestAnalyticsTest {
    private val zone = ZoneOffset.UTC
    private val modes = listOf(
        FocusMode("m-var", "физика — вариант", "target", "timer", 90, workType = "active", physicsSubkind = "variant", perProblemEnabled = true, order = 0, createdAt = "2026-12-01T00:00:00Z", updatedAt = "2026-12-01T00:00:00Z"),
        FocusMode("m-rev", "физика — разбор/ошибки", "pencil", "timer", 50, workType = "review", physicsSubkind = "review", perProblemEnabled = false, order = 1, createdAt = "2026-12-01T00:00:00Z", updatedAt = "2026-12-01T00:00:00Z"),
        FocusMode("m-web", "физика — веб/теория", "book", "timer", 50, workType = "passive", physicsSubkind = "lecture", perProblemEnabled = false, order = 2, createdAt = "2026-12-01T00:00:00Z", updatedAt = "2026-12-01T00:00:00Z"),
    )

    private fun makeSession(id: String, modeId: String, date: LocalDate, hour: Int, minutes: Int, quality: Int? = null): FocusSession {
        val start = date.atTime(LocalTime.of(hour, 0)).atZone(zone).toInstant()
        val end = start.plusSeconds(minutes * 60L)
        val mode = modes.first { it.id == modeId }
        return FocusSession(
            id = id,
            modeId = modeId,
            modeName = mode.name,
            modeIcon = mode.icon,
            timerKind = "timer",
            targetDurationSec = minutes * 60,
            elapsedSec = minutes * 60,
            status = "completed",
            startedAt = start.toString(),
            endedAt = end.toString(),
            resistedDistractions = 0,
            snoozedDistractions = 0,
            hadBrokenDistraction = false,
            focusQuality = quality,
            workType = mode.workType,
        )
    }

    @Test
    fun `excludes unfinished today and splits weekday weekend averages and dual streaks`() {
        val today = LocalDate.of(2026, 12, 22) // Tue
        val sessions = listOf(
            makeSession("fri", "m-var", LocalDate.of(2026, 12, 18), 16, 120),
            makeSession("sat", "m-var", LocalDate.of(2026, 12, 19), 10, 180),
            makeSession("sun", "m-var", LocalDate.of(2026, 12, 20), 10, 240),
            makeSession("mon", "m-rev", LocalDate.of(2026, 12, 21), 15, 60),
            makeSession("tue", "m-var", today, 9, 15),
        )
        val res = HonestAnalytics.compute(
            sessions = sessions,
            distractionEvents = emptyList(),
            modes = modes,
            settings = SyncedSettings(dailyGoalMinutes = 120, weekdayGoalMin = 120, weekendGoalMin = 240),
            fromDate = LocalDate.of(2026, 12, 18),
            toDate = today,
            today = today,
            zoneId = zone,
        )
        assertEquals(4, res.completedDays.totalCompletedDays)
        assertEquals(2, res.completedDays.daysMetGoal)
        assertEquals(50, res.completedDays.goalCompletionPercent)
        assertEquals(90, res.completedDays.weekdayAvgMin)
        assertEquals(210, res.completedDays.weekendAvgMin)
        assertEquals(4, res.streaks.activityStreakDays)
        assertEquals(0, res.streaks.goalStreakDays)
    }

    @Test
    fun `requires n greater or equal 5 for peak bucket and excludes false_positive_music`() {
        val today = LocalDate.of(2026, 12, 22)
        val evening = (0 until 4).map { i -> makeSession("e-$i", "m-var", LocalDate.of(2026, 12, 18 + i), 19, 90, quality = 3) }
        val morning = (0 until 5).map { i -> makeSession("m-$i", "m-var", LocalDate.of(2026, 12, 17 + i), 8, 60, quality = 3) }
        val events = listOf(
            DistractionEvent("fp", "m-0", "yt", "YouTube", "com.google.android.youtube", "Lofi", "false_positive_music", "2026-12-17T08:10:00Z", "false_positive_music"),
            DistractionEvent("tg", "m-1", "tg", "Telegram", "org.telegram.messenger", "Telegram", "resisted", "2026-12-18T08:20:00Z", "real"),
        )
        val res = HonestAnalytics.compute(
            sessions = evening + morning,
            distractionEvents = events,
            modes = modes,
            settings = SyncedSettings(weekdayGoalMin = 120, weekendGoalMin = 240),
            today = today,
            zoneId = zone,
        )
        assertEquals("morning", res.peakTimeBucketId)
        val morn = res.timeOfDayBuckets.first { it.id == "morning" }
        val eve = res.timeOfDayBuckets.first { it.id == "evening" }
        assertTrue(morn.hasEnoughData)
        assertFalse(eve.hasEnoughData)
        assertEquals(1, res.distractions.excludedMusicCount)
        assertEquals(1, res.distractions.totalRealCount)
    }
}
