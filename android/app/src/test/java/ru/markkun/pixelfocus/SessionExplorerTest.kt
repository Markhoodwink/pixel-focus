package ru.markkun.pixelfocus

import java.time.LocalDate
import java.time.ZoneOffset
import org.junit.Assert.assertEquals
import org.junit.Test
import ru.markkun.pixelfocus.data.FocusSession
import ru.markkun.pixelfocus.data.SessionExplorer
import ru.markkun.pixelfocus.data.SessionExplorerFilter
import ru.markkun.pixelfocus.data.SessionPeriodFilter
import ru.markkun.pixelfocus.data.SessionTimeBucket

class SessionExplorerTest {
    private fun makeSession(
        id: String,
        modeId: String,
        protocol: String,
        elapsedSec: Int,
        day: Int,
        startHour: Int,
        endDay: Int = day,
        status: String = "completed",
        note: String? = null,
    ): FocusSession {
        val startIso = LocalDate.of(2026, 12, day).atTime(startHour, 0).toInstant(ZoneOffset.UTC).toString()
        val endIso = LocalDate.of(2026, 12, endDay).atTime(startHour, 25).toInstant(ZoneOffset.UTC).toString()
        return FocusSession(
            id = id,
            modeId = modeId,
            modeName = modeId,
            modeIcon = "flask",
            timerKind = "timer",
            targetDurationSec = elapsedSec,
            elapsedSec = elapsedSec,
            status = status,
            startedAt = startIso,
            endedAt = endIso,
            resistedDistractions = 0,
            snoozedDistractions = 0,
            hadBrokenDistraction = status == "broken",
            note = note,
            protocol = protocol,
        )
    }

    @Test
    fun `filters sessions by mode, period, protocol, clean, note and time bucket`() {
        val today = LocalDate.of(2026, 12, 19)
        val sessions = listOf(
            makeSession("s1", "m-phys", "pomodoro_25_5", 1500, 19, 7, note = "Оптика"),
            makeSession("s2", "m-phys", "deep_50_10", 3000, 19, 14, status = "broken"),
            makeSession("s3", "m-code", "pomodoro_25_5", 1800, 15, 19, note = "PR"),
            makeSession("s4", "m-phys", "pomodoro_25_5", 1200, 1, 23, endDay = 2),
        )

        val all = SessionExplorer.computeStats(sessions, SessionExplorerFilter(), today, ZoneOffset.UTC)
        assertEquals(4, all.count)
        assertEquals(7500, all.totalDurationSec)
        assertEquals(75, all.cleanRatePct)
        assertEquals(1, all.byTimeBucket[SessionTimeBucket.MORNING]?.count)
        assertEquals(1, all.byTimeBucket[SessionTimeBucket.AFTERNOON]?.count)
        assertEquals(1, all.byTimeBucket[SessionTimeBucket.EVENING]?.count)
        assertEquals(1, all.byTimeBucket[SessionTimeBucket.NIGHT]?.count)

        val filtered = SessionExplorer.computeStats(
            sessions = sessions,
            filter = SessionExplorerFilter(
                modeId = "m-phys",
                timeBucket = SessionTimeBucket.MORNING,
                period = SessionPeriodFilter.DAYS_7,
                protocol = "pomodoro_25_5",
                onlyClean = true,
                onlyWithNote = true,
            ),
            today = today,
            zoneId = ZoneOffset.UTC,
        )
        assertEquals(1, filtered.count)
        assertEquals(1500, filtered.totalDurationSec)
        assertEquals(100, filtered.cleanRatePct)
    }
}
