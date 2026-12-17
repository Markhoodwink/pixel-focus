package ru.markkun.pixelfocus

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import ru.markkun.pixelfocus.data.ActiveSession
import ru.markkun.pixelfocus.data.CustomCycleConfig
import ru.markkun.pixelfocus.data.FocusMode
import ru.markkun.pixelfocus.data.FocusSession
import ru.markkun.pixelfocus.data.StudyCycles

class StudyCyclesTest {
    @Test
    fun `computes flowmodoro break minutes clamped between 2 and 45`() {
        assertEquals(2, StudyCycles.computeFlowmodoroBreakMinutes(0))
        assertEquals(2, StudyCycles.computeFlowmodoroBreakMinutes(300))
        assertEquals(5, StudyCycles.computeFlowmodoroBreakMinutes(1500))
        assertEquals(20, StudyCycles.computeFlowmodoroBreakMinutes(6000))
        assertEquals(45, StudyCycles.computeFlowmodoroBreakMinutes(18000))
    }

    @Test
    fun `computes short and long break durations by round index`() {
        val b1 = StudyCycles.computeBreakDurationSec("pomodoro_25_5", 1, 1500)
        assertEquals(300, b1.durationSec)
        assertFalse(b1.isLongBreak)

        val b4 = StudyCycles.computeBreakDurationSec("pomodoro_25_5", 4, 1500)
        assertEquals(900, b4.durationSec)
        assertTrue(b4.isLongBreak)

        val custom = CustomCycleConfig(focusMin = 40, shortBreakMin = 7, longBreakMin = 21, roundsBeforeLongBreak = 2)
        val c2 = StudyCycles.computeBreakDurationSec("custom_cycle", 2, 2400, custom)
        assertEquals(21 * 60, c2.durationSec)
        assertTrue(c2.isLongBreak)
    }

    @Test
    fun `isFocusShieldActive is true only when running and in focus phase`() {
        assertFalse(StudyCycles.isFocusShieldActive(null))

        val base = ActiveSession(
            id = "s1",
            modeId = "m1",
            modeName = "Код",
            modeIcon = "code",
            timerKind = "timer",
            targetDurationSec = 1500,
            status = "running",
            startedAt = "2026-12-17T10:00:00Z",
            lastResumedAt = "2026-12-17T10:00:00Z",
            accumulatedElapsedSec = 0,
            resistedDistractions = 0,
            snoozedDistractions = 0,
            phase = "focus",
        )
        assertTrue(StudyCycles.isFocusShieldActive(base))
        assertFalse(StudyCycles.isFocusShieldActive(base.copy(status = "paused")))
        assertFalse(StudyCycles.isFocusShieldActive(base.copy(phase = "awaiting_break")))
        assertFalse(StudyCycles.isFocusShieldActive(base.copy(phase = "break")))
        assertFalse(StudyCycles.isFocusShieldActive(base.copy(phase = "awaiting_next_focus")))
        // Legacy ActiveSession with phase = null defaults to focus
        assertTrue(StudyCycles.isFocusShieldActive(base.copy(phase = null)))
    }

    @Test
    fun `resolves protocol from explicit and legacy FocusMode and FocusSession`() {
        val legacy25 = FocusMode("m1", "Учёба", "book", "timer", 25, order = 0, createdAt = "2026-12-17T00:00:00Z", updatedAt = "2026-12-17T00:00:00Z")
        assertEquals("pomodoro_25_5", StudyCycles.resolveProtocolFromMode(legacy25).protocol)

        val legacy50 = legacy25.copy(defaultDurationMinutes = 50)
        assertEquals("deep_50_10", StudyCycles.resolveProtocolFromMode(legacy50).protocol)

        val legacy35 = legacy25.copy(defaultDurationMinutes = 35)
        val res35 = StudyCycles.resolveProtocolFromMode(legacy35)
        assertEquals("custom_cycle", res35.protocol)
        assertEquals(35, res35.durationMinutes)

        val legacyStop = legacy25.copy(defaultTimerKind = "stopwatch")
        assertEquals("stopwatch", StudyCycles.resolveProtocolFromMode(legacyStop).protocol)

        val explicit = legacy25.copy(defaultProtocol = "flowmodoro")
        assertEquals("flowmodoro", StudyCycles.resolveProtocolFromMode(explicit).protocol)
        assertNull(StudyCycles.resolveCycleConfig("flowmodoro"))

        val legacySession = FocusSession(
            id = "fs1",
            modeId = "m1",
            modeName = "Учёба",
            modeIcon = "book",
            timerKind = "timer",
            targetDurationSec = 5400,
            elapsedSec = 5400,
            status = "completed",
            startedAt = "2026-12-17T08:00:00Z",
            endedAt = "2026-12-17T09:30:00Z",
            resistedDistractions = 0,
            snoozedDistractions = 0,
            hadBrokenDistraction = false,
        )
        assertEquals("ultradian_90_20", StudyCycles.inferLegacySessionProtocol(legacySession))
        assertEquals("90/20", StudyCycles.formatProtocolShortLabel("ultradian_90_20"))
        assertEquals("Глубокий поток", StudyCycles.formatFocusQualityLabel(3))
    }
}
