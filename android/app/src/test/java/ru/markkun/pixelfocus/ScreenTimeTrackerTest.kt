package ru.markkun.pixelfocus

import java.time.LocalDate
import java.time.ZoneOffset
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import ru.markkun.pixelfocus.data.MobileScreenTimeMutationFactory
import ru.markkun.pixelfocus.data.StateReducer
import ru.markkun.pixelfocus.data.createInitialSyncState
import ru.markkun.pixelfocus.domain.ScreenTimeRawEvent
import ru.markkun.pixelfocus.domain.ScreenTimeTracker

class ScreenTimeTrackerTest {
    @Test
    fun `pairs resumed and paused events, handles midnight split, excludes launchers, classifies distracting apps`() {
        val zone = ZoneOffset.UTC
        val day18Late = LocalDate.of(2026, 12, 18).atTime(23, 50).toInstant(zone).toEpochMilli()
        val day19Early = LocalDate.of(2026, 12, 19).atTime(0, 20).toInstant(zone).toEpochMilli()
        val day19Noon = LocalDate.of(2026, 12, 19).atTime(12, 0).toInstant(zone).toEpochMilli()
        val day19NoonPlus10 = day19Noon + 10 * 60 * 1000L
        val day19Launcher = day19Noon + 15 * 60 * 1000L
        val day19LauncherEnd = day19Noon + 25 * 60 * 1000L
        val nowMs = LocalDate.of(2026, 12, 19).atTime(15, 0).toInstant(zone).toEpochMilli()

        val events = listOf(
            // TikTok across midnight: 10 min on Dec 18 + 20 min on Dec 19
            ScreenTimeRawEvent("com.zhiliaoapp.musically", ScreenTimeTracker.EVENT_ACTIVITY_RESUMED, day18Late),
            ScreenTimeRawEvent("com.zhiliaoapp.musically", ScreenTimeTracker.EVENT_ACTIVITY_PAUSED, day19Early),
            // Study app 10 min closed by screen off
            ScreenTimeRawEvent("com.example.reader", ScreenTimeTracker.EVENT_ACTIVITY_RESUMED, day19Noon),
            ScreenTimeRawEvent("", ScreenTimeTracker.EVENT_SCREEN_NON_INTERACTIVE, day19NoonPlus10),
            // Launcher should be excluded
            ScreenTimeRawEvent("com.miui.home", ScreenTimeTracker.EVENT_ACTIVITY_RESUMED, day19Launcher),
            ScreenTimeRawEvent("com.miui.home", ScreenTimeTracker.EVENT_ACTIVITY_STOPPED, day19LauncherEnd),
        )

        val report = ScreenTimeTracker.computeFromEvents(
            events = events,
            nowMs = nowMs,
            zoneId = zone,
            excludedPackages = setOf("com.miui.home"),
            blockedPackages = emptySet(),
            todayFocusSec = 3600,
        )

        assertTrue(report.hasPermission)
        assertEquals("2026-12-19", report.dateKey)
        assertEquals(600, report.yesterdayTotalSec) // 10 min Dec 18
        assertEquals(1800, report.todayTotalSec) // 20 min TikTok + 10 min reader
        assertEquals(1200, report.todayDistractingSec) // 20 min TikTok
        assertEquals(2, report.topApps.size)
        assertEquals("TikTok", report.topApps[0].appName)
        assertTrue(report.topApps[0].isDistracting)
        assertEquals(1200, report.topApps[0].durationSec)
        assertTrue(report.summaryInsight.contains("TikTok"))

        // Verify screenTime:sync reducer stores snapshot without touching sessions
        val initial = createInitialSyncState("2026-12-19T14:00:00Z")
        val mut = MobileScreenTimeMutationFactory.sync(
            id = "st-mut-1",
            timestamp = "2026-12-19T15:00:00Z",
            clientId = "android-test",
            snapshot = report.toSyncSnapshot(),
        )
        val (updated, applied) = StateReducer.applyMutation(initial, mut)
        assertTrue(applied)
        assertEquals(0, updated.sessions.size)
        assertEquals(1800, updated.mobileScreenTime?.todayTotalSec)
        assertEquals("TikTok", updated.mobileScreenTime?.topApps?.firstOrNull()?.appName)
    }
}
