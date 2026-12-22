package ru.markkun.pixelfocus

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import ru.markkun.pixelfocus.service.DistractionShieldTracker
import ru.markkun.pixelfocus.service.ForegroundUsageEvent
import ru.markkun.pixelfocus.service.ShieldDecision

class DistractionShieldTrackerTest {

    private val selfPkg = "ru.markkun.pixelfocus"
    private val telegramPkg = "org.telegram.messenger"
    private val launcherPkg = "com.miui.home"
    private val allowedPkg = "com.android.chrome"
    private val blocked = setOf(telegramPkg, "com.vkontakte.android")
    private val launchers = setOf(launcherPkg)

    @Test
    fun `stays shown without flicker on null polls and transient system or own-overlay ticks`() {
        val tracker = DistractionShieldTracker(selfPkg)

        // Initial detection of Telegram -> new overlay episode
        val first = tracker.evaluatePoll(
            polledPackage = telegramPkg,
            nowMs = 1_000L,
            shieldEnabled = true,
            blockedPackages = blocked,
            launcherPackages = launchers,
        )
        assertEquals(ShieldDecision.ShowOrUpdate(telegramPkg, isNewEpisode = true), first)
        assertTrue(tracker.isOverlayShowing())

        // Subsequent polls with null (UsageEvents empty while staying in Telegram) and transient system/overlay packages
        val noisyPolls = listOf(
            null,
            "com.android.systemui",
            "android",
            "com.miui.securitycenter",
            selfPkg, // own overlay window taking focus while MainActivity is NOT resumed
            null,
            null,
        )
        noisyPolls.forEachIndexed { idx, pkg ->
            val decision = tracker.evaluatePoll(
                polledPackage = pkg,
                nowMs = 1_500L + idx * 500L,
                shieldEnabled = true,
                blockedPackages = blocked,
                launcherPackages = launchers,
                isSelfActivityResumed = false,
            )
            assertEquals(
                "Noisy poll #$idx ($pkg) must keep overlay shown in-place without dismissing",
                ShieldDecision.ShowOrUpdate(telegramPkg, isNewEpisode = false),
                decision,
            )
            assertTrue(tracker.isOverlayShowing())
            assertEquals(telegramPkg, tracker.lastRealForegroundPackage)
        }
    }

    @Test
    fun `selectLatestForegroundPackage skips transient system and own overlay events`() {
        val tracker = DistractionShieldTracker(selfPkg)

        // Bring overlay up first so selfPkg is treated as transient overlay noise
        tracker.evaluatePoll(
            polledPackage = telegramPkg,
            nowMs = 1_000L,
            shieldEnabled = true,
            blockedPackages = blocked,
            launcherPackages = launchers,
        )

        val selected = tracker.selectLatestForegroundPackage(
            events = listOf(
                ForegroundUsageEvent(telegramPkg, timestampMs = 1_000L, isResumed = true),
                ForegroundUsageEvent("com.android.systemui", timestampMs = 1_200L, isResumed = true),
                ForegroundUsageEvent(selfPkg, timestampMs = 1_300L, isResumed = true),
                ForegroundUsageEvent("com.miui.securitycenter", timestampMs = 1_400L, isResumed = true),
            ),
            isSelfActivityResumed = false,
        )
        assertEquals(telegramPkg, selected)
    }

    @Test
    fun `polling dismissal requires 2 consecutive non-blocked readings to prevent single-tick flicker`() {
        val tracker = DistractionShieldTracker(selfPkg)

        tracker.evaluatePoll(
            polledPackage = telegramPkg,
            nowMs = 1_000L,
            shieldEnabled = true,
            blockedPackages = blocked,
            launcherPackages = launchers,
        )

        // Single transient reading of another app -> KeepCurrent (no flash off!)
        val tick1 = tracker.evaluatePoll(
            polledPackage = allowedPkg,
            nowMs = 1_500L,
            shieldEnabled = true,
            blockedPackages = blocked,
            launcherPackages = launchers,
        )
        assertEquals(ShieldDecision.KeepCurrent, tick1)
        assertTrue(tracker.isOverlayShowing())

        // Next tick returns to Telegram -> counter resets, still shown with isNewEpisode = false
        val tick2 = tracker.evaluatePoll(
            polledPackage = telegramPkg,
            nowMs = 2_000L,
            shieldEnabled = true,
            blockedPackages = blocked,
            launcherPackages = launchers,
        )
        assertEquals(ShieldDecision.ShowOrUpdate(telegramPkg, isNewEpisode = false), tick2)
        assertTrue(tracker.isOverlayShowing())

        // Real switch to launcher: 1st tick keeps, 2nd consecutive tick dismisses
        val leave1 = tracker.evaluatePoll(
            polledPackage = launcherPkg,
            nowMs = 2_500L,
            shieldEnabled = true,
            blockedPackages = blocked,
            launcherPackages = launchers,
        )
        assertEquals(ShieldDecision.KeepCurrent, leave1)
        assertTrue(tracker.isOverlayShowing())

        val leave2 = tracker.evaluatePoll(
            polledPackage = null, // still on launcher
            nowMs = 3_000L,
            shieldEnabled = true,
            blockedPackages = blocked,
            launcherPackages = launchers,
        )
        assertEquals(ShieldDecision.Dismiss, leave2)
        assertFalse(tracker.isOverlayShowing())
    }

    @Test
    fun `explicit user actions dismiss immediately and never double-count`() {
        val tracker = DistractionShieldTracker(selfPkg)

        // Show overlay on Telegram
        tracker.evaluatePoll(
            polledPackage = telegramPkg,
            nowMs = 10_000L,
            shieldEnabled = true,
            blockedPackages = blocked,
            launcherPackages = launchers,
        )
        assertTrue(tracker.isOverlayShowing())

        // Tap "Вернуться к делу" -> accepted once, dismissed immediately
        assertTrue(tracker.onExplicitAction(telegramPkg, "resisted", nowMs = 10_500L, snoozeMinutes = 5))
        assertFalse(tracker.isOverlayShowing())

        // Duplicate tap on same overlay episode -> rejected (no double-counting)
        assertFalse(tracker.onExplicitAction(telegramPkg, "resisted", nowMs = 10_550L, snoozeMinutes = 5))

        // During grace period (4s), Telegram does NOT immediately re-trigger overlay
        val duringGrace = tracker.evaluatePoll(
            polledPackage = telegramPkg,
            nowMs = 12_000L,
            shieldEnabled = true,
            blockedPackages = blocked,
            launcherPackages = launchers,
        )
        assertEquals(ShieldDecision.KeepCurrent, duringGrace)
        assertFalse(tracker.isOverlayShowing())

        // After grace period, re-entering Telegram creates a single new episode
        val reenter1 = tracker.evaluatePoll(
            polledPackage = telegramPkg,
            nowMs = 15_000L,
            shieldEnabled = true,
            blockedPackages = blocked,
            launcherPackages = launchers,
        )
        assertEquals(ShieldDecision.ShowOrUpdate(telegramPkg, isNewEpisode = true), reenter1)

        val reenter2 = tracker.evaluatePoll(
            polledPackage = null,
            nowMs = 15_500L,
            shieldEnabled = true,
            blockedPackages = blocked,
            launcherPackages = launchers,
        )
        assertEquals(ShieldDecision.ShowOrUpdate(telegramPkg, isNewEpisode = false), reenter2)

        // Snooze dismisses immediately and suppresses overlay for snoozeMinutes
        assertTrue(tracker.onExplicitAction(telegramPkg, "snoozed", nowMs = 16_000L, snoozeMinutes = 5))
        assertFalse(tracker.isOverlayShowing())

        val duringSnooze = tracker.evaluatePoll(
            polledPackage = telegramPkg,
            nowMs = 16_000L + 60_000L,
            shieldEnabled = true,
            blockedPackages = blocked,
            launcherPackages = launchers,
        )
        assertEquals(ShieldDecision.KeepCurrent, duringSnooze)
        assertFalse(tracker.isOverlayShowing())

        // After snooze expires, overlay shows again; "broken" dismisses immediately
        val afterSnooze = tracker.evaluatePoll(
            polledPackage = telegramPkg,
            nowMs = 16_000L + 5 * 60_000L + 1_000L,
            shieldEnabled = true,
            blockedPackages = blocked,
            launcherPackages = launchers,
        )
        assertEquals(ShieldDecision.ShowOrUpdate(telegramPkg, isNewEpisode = true), afterSnooze)
        assertTrue(tracker.onExplicitAction(telegramPkg, "broken", nowMs = 16_000L + 5 * 60_000L + 2_000L, snoozeMinutes = 5))
        assertFalse(tracker.isOverlayShowing())
    }

    @Test
    fun `returning to PixelFocus MainActivity or disabling shield dismisses immediately`() {
        val tracker = DistractionShieldTracker(selfPkg)

        tracker.evaluatePoll(
            polledPackage = telegramPkg,
            nowMs = 1_000L,
            shieldEnabled = true,
            blockedPackages = blocked,
            launcherPackages = launchers,
        )
        assertTrue(tracker.isOverlayShowing())

        // MainActivity resumed -> immediate dismiss
        val backToApp = tracker.evaluatePoll(
            polledPackage = selfPkg,
            nowMs = 1_500L,
            shieldEnabled = true,
            blockedPackages = blocked,
            launcherPackages = launchers,
            isSelfActivityResumed = true,
        )
        assertEquals(ShieldDecision.Dismiss, backToApp)
        assertFalse(tracker.isOverlayShowing())

        // Re-enter Telegram, then shield turns off (e.g., break phase or session paused)
        tracker.evaluatePoll(
            polledPackage = telegramPkg,
            nowMs = 2_000L,
            shieldEnabled = true,
            blockedPackages = blocked,
            launcherPackages = launchers,
            isSelfActivityResumed = false,
        )
        assertTrue(tracker.isOverlayShowing())

        val shieldOff = tracker.evaluatePoll(
            polledPackage = telegramPkg,
            nowMs = 2_500L,
            shieldEnabled = false,
            blockedPackages = blocked,
            launcherPackages = launchers,
        )
        assertEquals(ShieldDecision.Dismiss, shieldOff)
        assertFalse(tracker.isOverlayShowing())
    }

    @Test
    fun `enforces 60s start grace buffer, music whitelist, and messenger snooze cap per block`() {
        val tracker = DistractionShieldTracker(selfPkg)
        val blockKey = "sess-1:r1"

        // During 60s start grace window -> suppressed
        val graceDecision = tracker.evaluatePoll(
            polledPackage = telegramPkg,
            nowMs = 10_000L,
            shieldEnabled = true,
            blockedPackages = blocked,
            launcherPackages = launchers,
            sessionElapsedSec = 25,
            shieldStartGraceSec = 60,
        )
        assertEquals(ShieldDecision.KeepCurrent, graceDecision)
        assertFalse(tracker.isOverlayShowing())

        // After 60s grace window -> Telegram allowed 1 snooze per block
        assertTrue(tracker.canSnoozePackage(telegramPkg, blockKey, messengerSnoozeLimitPerBlock = 1))
        val afterGrace = tracker.evaluatePoll(
            polledPackage = telegramPkg,
            nowMs = 70_000L,
            shieldEnabled = true,
            blockedPackages = blocked,
            launcherPackages = launchers,
            sessionElapsedSec = 70,
            shieldStartGraceSec = 60,
        )
        assertEquals(ShieldDecision.ShowOrUpdate(telegramPkg, isNewEpisode = true), afterGrace)

        assertTrue(
            tracker.onExplicitAction(
                packageName = telegramPkg,
                action = "snoozed",
                nowMs = 71_000L,
                snoozeMinutes = 5,
                sessionBlockKey = blockKey,
                messengerSnoozeLimitPerBlock = 1,
            ),
        )
        // Limit reached for this block
        assertFalse(tracker.canSnoozePackage(telegramPkg, blockKey, messengerSnoozeLimitPerBlock = 1))

        // After snooze expires, second snooze attempt is REJECTED
        tracker.evaluatePoll(
            polledPackage = telegramPkg,
            nowMs = 71_000L + 6 * 60_000L,
            shieldEnabled = true,
            blockedPackages = blocked,
            launcherPackages = launchers,
            sessionElapsedSec = 430,
            shieldStartGraceSec = 60,
        )
        assertFalse(
            tracker.onExplicitAction(
                packageName = telegramPkg,
                action = "snoozed",
                nowMs = 72_000L + 6 * 60_000L,
                snoozeMinutes = 5,
                sessionBlockKey = blockKey,
                messengerSnoozeLimitPerBlock = 1,
            ),
        )
        assertTrue(tracker.isOverlayShowing())

        // Whitelisted music package/label is skipped
        val ytPkg = "com.google.android.youtube"
        val musicDecision = tracker.evaluatePoll(
            polledPackage = ytPkg,
            nowMs = 500_000L,
            shieldEnabled = true,
            blockedPackages = setOf(ytPkg),
            launcherPackages = launchers,
            sessionElapsedSec = 500,
            shieldStartGraceSec = 60,
            musicWhitelistPatterns = listOf("YouTube Music", "Lofi"),
            appLabelResolver = { "YouTube Music" },
        )
        assertEquals(ShieldDecision.KeepCurrent, musicDecision)
    }
}
