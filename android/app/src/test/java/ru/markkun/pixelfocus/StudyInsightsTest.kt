package ru.markkun.pixelfocus

import java.time.Instant
import java.time.LocalDate
import java.time.ZoneOffset
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertTrue
import org.junit.Test
import ru.markkun.pixelfocus.data.ActiveSession
import ru.markkun.pixelfocus.data.FocusMode
import ru.markkun.pixelfocus.data.FocusSession
import ru.markkun.pixelfocus.data.StudyInsights

class StudyInsightsTest {
    private val today = LocalDate.of(2026, 12, 17)
    private val zone = ZoneOffset.UTC
    private val nowMs = Instant.parse("2026-12-17T16:00:00Z").toEpochMilli()

    private fun makeMode(id: String, name: String, createdAt: String = "2026-11-01T10:00:00Z") =
        FocusMode(
            id = id,
            name = name,
            icon = "book",
            defaultTimerKind = "timer",
            defaultDurationMinutes = 25,
            order = 0,
            createdAt = createdAt,
            updatedAt = createdAt,
        )

    private fun makeSession(
        id: String,
        modeId: String,
        modeName: String,
        startIso: String,
        durationMin: Int,
        status: String = "completed",
        hadBroken: Boolean = false,
        protocol: String? = null,
        focusQuality: Int? = null,
    ): FocusSession {
        val start = Instant.parse(startIso)
        val end = start.plusSeconds(durationMin * 60L)
        return FocusSession(
            id = id,
            modeId = modeId,
            modeName = modeName,
            modeIcon = "book",
            timerKind = "timer",
            targetDurationSec = durationMin * 60,
            elapsedSec = durationMin * 60,
            status = status,
            startedAt = start.toString(),
            endedAt = end.toString(),
            resistedDistractions = 0,
            snoozedDistractions = 0,
            hadBrokenDistraction = hadBroken,
            protocol = protocol,
            focusQuality = focusQuality,
        )
    }

    @Test
    fun `returns empty insights on empty history`() {
        val res = StudyInsights.computeStudyInsights(
            sessions = emptyList(),
            distractionEvents = emptyList(),
            modes = emptyList(),
            dailyGoalMinutes = 120,
            dailyFatigueMinutes = 360,
            today = today,
            zoneId = zone,
            nowMs = nowMs,
        )
        assertTrue(res.isEmpty())
    }

    @Test
    fun `flags overwork_daily when today reaches dailyFatigueMinutes`() {
        val s1 = makeSession("o1", "m1", "Физика", "2026-12-17T08:00:00Z", 200)
        val s2 = makeSession("o2", "m1", "Физика", "2026-12-17T12:30:00Z", 175)
        val res = StudyInsights.computeStudyInsights(
            sessions = listOf(s1, s2),
            distractionEvents = emptyList(),
            modes = listOf(makeMode("m1", "Физика")),
            dailyGoalMinutes = 120,
            dailyFatigueMinutes = 360,
            today = today,
            zoneId = zone,
            nowMs = nowMs,
        )
        val overwork = res.find { it.category == "overwork_daily" }
        assertNotNull(overwork)
        assertEquals("warning", overwork?.severity)
        assertEquals("6 ч 15 мин", overwork?.metricBadge)
        assertTrue(overwork?.message?.contains("6 ч 15 мин") == true)
    }

    @Test
    fun `flags continuous_overload for marathon or active at least 120m`() {
        val s1 = makeSession("c1", "m1", "Матан", "2026-12-17T13:10:00Z", 80)
        val s2 = makeSession("c2", "m1", "Матан", "2026-12-17T14:32:00Z", 80)
        val res = StudyInsights.computeStudyInsights(
            sessions = listOf(s1, s2),
            distractionEvents = emptyList(),
            modes = listOf(makeMode("m1", "Матан")),
            dailyGoalMinutes = 120,
            today = today,
            zoneId = zone,
            nowMs = nowMs,
        )
        assertTrue(res.any { it.category == "continuous_overload" })

        val activeLong = ActiveSession(
            id = "act-1",
            modeId = "m1",
            modeName = "Матан",
            modeIcon = "book",
            timerKind = "stopwatch",
            status = "running",
            startedAt = Instant.ofEpochMilli(nowMs - 125L * 60_000L).toString(),
            lastResumedAt = Instant.ofEpochMilli(nowMs - 125L * 60_000L).toString(),
            accumulatedElapsedSec = 0,
            resistedDistractions = 0,
            snoozedDistractions = 0,
            phase = "focus",
        )
        val activeRes = StudyInsights.computeStudyInsights(
            sessions = emptyList(),
            distractionEvents = emptyList(),
            modes = listOf(makeMode("m1", "Матан")),
            dailyGoalMinutes = 120,
            activeSession = activeLong,
            today = today,
            zoneId = zone,
            nowMs = nowMs,
        )
        assertTrue(activeRes.any { it.category == "continuous_overload" })
    }

    @Test
    fun `flags weekly_slump and inactivity_gap`() {
        val slumpSessions = listOf(
            makeSession("w2-1", "m1", "Код", "2026-12-08T10:00:00Z", 200),
            makeSession("w2-2", "m1", "Код", "2026-12-09T10:00:00Z", 200),
            makeSession("w3-1", "m1", "Код", "2026-12-01T10:00:00Z", 200),
            makeSession("w3-2", "m1", "Код", "2026-12-02T10:00:00Z", 200),
            makeSession("cur-1", "m1", "Код", "2026-12-16T10:00:00Z", 80),
        )
        val slumpRes = StudyInsights.computeStudyInsights(
            sessions = slumpSessions,
            distractionEvents = emptyList(),
            modes = listOf(makeMode("m1", "Код")),
            dailyGoalMinutes = 120,
            today = today,
            zoneId = zone,
            nowMs = nowMs,
        )
        val slump = slumpRes.find { it.category == "weekly_slump" }
        assertNotNull(slump)
        assertEquals("−80%", slump?.metricBadge)

        val gapSessions = listOf(
            makeSession("g1", "m1", "Код", "2026-12-12T10:00:00Z", 30),
            makeSession("g2", "m1", "Код", "2026-12-13T10:00:00Z", 30),
            makeSession("g3", "m1", "Код", "2026-12-14T10:00:00Z", 30),
        )
        val gapRes = StudyInsights.computeStudyInsights(
            sessions = gapSessions,
            distractionEvents = emptyList(),
            modes = listOf(makeMode("m1", "Код")),
            dailyGoalMinutes = 120,
            today = today,
            zoneId = zone,
            nowMs = nowMs,
        )
        val gap = gapRes.find { it.category == "inactivity_gap" }
        assertNotNull(gap)
        assertEquals("3 дн.", gap?.metricBadge)
    }

    @Test
    fun `flags late_night_fatigue, subject_imbalance, best_protocol_peak and positive_momentum`() {
        val modes = listOf(makeMode("m-phys", "физика"), makeMode("m-rus", "русский"))
        val sessions = listOf(
            // Prior week baseline: 120 min
            makeSession("pw1", "m-phys", "физика", "2026-12-08T10:00:00Z", 60, protocol = "pomodoro_25_5", focusQuality = 2),
            makeSession("pw2", "m-phys", "физика", "2026-12-09T10:00:00Z", 60, protocol = "pomodoro_25_5", focusQuality = 2),
            // Current week daytime (deep_50_10, high quality)
            makeSession("cw1", "m-phys", "физика", "2026-12-15T09:00:00Z", 100, protocol = "deep_50_10", focusQuality = 3),
            makeSession("cw2", "m-phys", "физика", "2026-12-16T09:30:00Z", 100, protocol = "deep_50_10", focusQuality = 3),
            makeSession("cw3", "m-phys", "физика", "2026-12-17T10:00:00Z", 100, protocol = "deep_50_10", focusQuality = 3),
            // Neglected mode 5 days ago
            makeSession("rus1", "m-rus", "русский", "2026-12-12T12:00:00Z", 30, protocol = "pomodoro_25_5", focusQuality = 2),
            // Night broken sessions
            makeSession("n1", "m-phys", "физика", "2026-12-13T23:30:00Z", 20, status = "broken", hadBroken = true, protocol = "pomodoro_25_5", focusQuality = 1),
            makeSession("n2", "m-phys", "физика", "2026-12-15T01:15:00Z", 20, status = "broken", hadBroken = true, protocol = "pomodoro_25_5", focusQuality = 1),
            makeSession("n3", "m-phys", "физика", "2026-12-16T02:00:00Z", 20, status = "completed", hadBroken = false, protocol = "pomodoro_25_5", focusQuality = 2),
        )

        val res = StudyInsights.computeStudyInsights(
            sessions = sessions,
            distractionEvents = emptyList(),
            modes = modes,
            dailyGoalMinutes = 60,
            today = today,
            zoneId = zone,
            nowMs = nowMs,
        )

        assertTrue(res.any { it.category == "late_night_fatigue" })
        val imb = res.find { it.category == "subject_imbalance" }
        assertNotNull(imb)
        assertTrue(imb?.message?.contains("физика") == true)
        assertTrue(imb?.message?.contains("русский") == true)

        val bestProto = res.find { it.category == "best_protocol_peak" }
        assertNotNull(bestProto)
        assertEquals("50/10", bestProto?.metricBadge)

        assertTrue(res.any { it.category == "positive_momentum" })
    }
}
