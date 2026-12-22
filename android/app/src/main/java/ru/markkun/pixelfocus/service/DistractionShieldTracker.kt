package ru.markkun.pixelfocus.service

data class ForegroundUsageEvent(
    val packageName: String,
    val timestampMs: Long,
    val isResumed: Boolean,
    val className: String? = null,
)

sealed class ShieldDecision {
    data class ShowOrUpdate(
        val packageName: String,
        val isNewEpisode: Boolean,
    ) : ShieldDecision()

    data object Dismiss : ShieldDecision()

    data object KeepCurrent : ShieldDecision()
}

/**
 * Pure state machine for Android anti-distraction overlay stability.
 *
 * Prevents flickering by:
 * 1. Retaining [lastRealForegroundPackage] when UsageStatsManager returns null/empty.
 * 2. Ignoring transient system/OEM shell packages and own overlay focus noise.
 * 3. Requiring consecutive non-blocked poll ticks (hysteresis) before dismissing via polling,
 *    while still dismissing immediately on explicit user actions or session/shield end.
 * 4. Guarding explicit action callbacks against duplicate logging per overlay episode.
 */
class DistractionShieldTracker(
    private val selfPackageName: String,
    private val dismissConfirmationPolls: Int = DEFAULT_DISMISS_CONFIRMATION_POLLS,
) {
    var lastRealForegroundPackage: String? = null
        private set

    var activeOverlayPackage: String? = null
        private set

    private var consecutiveNonBlockedPolls: Int = 0
    private val snoozedUntilByPackage = mutableMapOf<String, Long>()
    private val messengerSnoozesByBlock = mutableMapOf<String, Int>()
    private var lastBlockKey: String? = null

    fun isOverlayShowing(): Boolean = activeOverlayPackage != null

    fun syncBlockKey(blockKey: String?) {
        if (blockKey != lastBlockKey) {
            messengerSnoozesByBlock.clear()
            lastBlockKey = blockKey
        }
    }

    fun getMessengerSnoozesUsed(blockKey: String?): Int =
        if (blockKey == null) 0 else messengerSnoozesByBlock[blockKey] ?: 0

    fun canSnoozePackage(
        packageName: String,
        blockKey: String?,
        messengerSnoozeLimitPerBlock: Int,
    ): Boolean {
        if (!isMessengerPackage(packageName)) return true
        syncBlockKey(blockKey)
        val limit = messengerSnoozeLimitPerBlock.coerceAtLeast(0)
        return getMessengerSnoozesUsed(blockKey) < limit
    }

    fun isTransientPackage(
        packageName: String,
        isSelfActivityResumed: Boolean,
    ): Boolean {
        if (packageName in TRANSIENT_SYSTEM_PACKAGES) return true
        if (packageName == selfPackageName && activeOverlayPackage != null && !isSelfActivityResumed) {
            return true
        }
        return false
    }

    fun selectLatestForegroundPackage(
        events: List<ForegroundUsageEvent>,
        isSelfActivityResumed: Boolean = false,
    ): String? {
        var latestPkg: String? = null
        var latestTs = Long.MIN_VALUE
        for (event in events) {
            if (!event.isResumed) continue
            val pkg = event.packageName
            if (pkg.isBlank()) continue
            if (isTransientPackage(pkg, isSelfActivityResumed)) continue
            if (event.timestampMs >= latestTs) {
                latestTs = event.timestampMs
                latestPkg = pkg
            }
        }
        return latestPkg
    }

    fun evaluatePoll(
        polledPackage: String?,
        nowMs: Long,
        shieldEnabled: Boolean,
        blockedPackages: Set<String>,
        launcherPackages: Set<String>,
        isSelfActivityResumed: Boolean = false,
        sessionElapsedSec: Int = Int.MAX_VALUE,
        shieldStartGraceSec: Int = 0,
        musicWhitelistPatterns: List<String> = emptyList(),
        appLabelResolver: ((String) -> String)? = null,
    ): ShieldDecision {
        if (!shieldEnabled || blockedPackages.isEmpty()) {
            val wasShowing = activeOverlayPackage != null
            activeOverlayPackage = null
            consecutiveNonBlockedPolls = 0
            return if (wasShowing) ShieldDecision.Dismiss else ShieldDecision.KeepCurrent
        }

        if (shieldStartGraceSec > 0 && sessionElapsedSec < shieldStartGraceSec) {
            val wasShowing = activeOverlayPackage != null
            activeOverlayPackage = null
            consecutiveNonBlockedPolls = 0
            return if (wasShowing) ShieldDecision.Dismiss else ShieldDecision.KeepCurrent
        }

        if (isSelfActivityResumed) {
            lastRealForegroundPackage = selfPackageName
        } else if (polledPackage != null && !isTransientPackage(polledPackage, isSelfActivityResumed = false)) {
            lastRealForegroundPackage = polledPackage
        }

        val effectivePkg = lastRealForegroundPackage ?: return ShieldDecision.KeepCurrent

        val isLauncherOrSelf = effectivePkg == selfPackageName || launcherPackages.contains(effectivePkg)
        val labelForWhitelist = if (musicWhitelistPatterns.isNotEmpty() && appLabelResolver != null) {
            appLabelResolver(effectivePkg)
        } else {
            effectivePkg
        }
        val isWhitelistedMusic = musicWhitelistPatterns.isNotEmpty() &&
            (matchesMusicWhitelist(effectivePkg, musicWhitelistPatterns) ||
                matchesMusicWhitelist(labelForWhitelist, musicWhitelistPatterns))
        val isBlocked = !isLauncherOrSelf && !isWhitelistedMusic && blockedPackages.contains(effectivePkg)
        val isSnoozed = (snoozedUntilByPackage[effectivePkg] ?: 0L) > nowMs

        if (isBlocked && !isSnoozed) {
            consecutiveNonBlockedPolls = 0
            val isNewEpisode = activeOverlayPackage != effectivePkg
            activeOverlayPackage = effectivePkg
            return ShieldDecision.ShowOrUpdate(
                packageName = effectivePkg,
                isNewEpisode = isNewEpisode,
            )
        }

        if (activeOverlayPackage == null) {
            consecutiveNonBlockedPolls = 0
            return ShieldDecision.KeepCurrent
        }

        // Immediate dismiss when snoozed or when the user explicitly returned to PixelFocus UI.
        if ((isSnoozed && effectivePkg == activeOverlayPackage) || isSelfActivityResumed) {
            activeOverlayPackage = null
            consecutiveNonBlockedPolls = 0
            return ShieldDecision.Dismiss
        }

        // Hysteresis for polling-detected app switches so a single noisy poll never flashes the overlay.
        consecutiveNonBlockedPolls += 1
        if (consecutiveNonBlockedPolls >= dismissConfirmationPolls) {
            activeOverlayPackage = null
            consecutiveNonBlockedPolls = 0
            return ShieldDecision.Dismiss
        }

        return ShieldDecision.KeepCurrent
    }

    /**
     * Handles an explicit overlay button tap ("resisted", "snoozed", "broken").
     * Returns true if this action was accepted for the active overlay episode,
     * or false if the overlay was already dismissed (prevents double-counting).
     */
    fun onExplicitAction(
        packageName: String,
        action: String,
        nowMs: Long,
        snoozeMinutes: Int,
        sessionBlockKey: String? = null,
        messengerSnoozeLimitPerBlock: Int = 1,
    ): Boolean {
        if (activeOverlayPackage == null) {
            return false
        }
        if (action == "snoozed" && !canSnoozePackage(packageName, sessionBlockKey, messengerSnoozeLimitPerBlock)) {
            return false
        }
        activeOverlayPackage = null
        consecutiveNonBlockedPolls = 0

        when (action) {
            "resisted" -> {
                snoozedUntilByPackage[packageName] = nowMs + RESISTED_GRACE_MS
                if (lastRealForegroundPackage == packageName) {
                    lastRealForegroundPackage = null
                }
            }

            "snoozed" -> {
                if (isMessengerPackage(packageName) && sessionBlockKey != null) {
                    syncBlockKey(sessionBlockKey)
                    messengerSnoozesByBlock[sessionBlockKey] =
                        (messengerSnoozesByBlock[sessionBlockKey] ?: 0) + 1
                }
                snoozedUntilByPackage[packageName] = nowMs + maxOf(1, snoozeMinutes) * 60_000L
            }

            "false_positive_music" -> {
                snoozedUntilByPackage[packageName] = nowMs + RESISTED_GRACE_MS
                if (lastRealForegroundPackage == packageName) {
                    lastRealForegroundPackage = null
                }
            }

            "pause_session", "broken" -> {
                lastRealForegroundPackage = null
            }
        }
        return true
    }

    fun onForceDismiss() {
        activeOverlayPackage = null
        consecutiveNonBlockedPolls = 0
    }

    companion object {
        const val DEFAULT_DISMISS_CONFIRMATION_POLLS = 2
        const val RESISTED_GRACE_MS = 4000L

        val MESSENGER_PACKAGES: Set<String> = setOf(
            "org.telegram.messenger",
            "org.telegram.messenger.web",
            "org.thunderdog.challegram",
            "com.radolyn.ayugram",
            "com.whatsapp",
            "com.whatsapp.w4b",
            "com.discord",
            "com.vk.im",
            "com.viber.voip",
            "org.thoughtcrime.securesms",
        )

        fun isMessengerPackage(packageName: String): Boolean {
            val lower = packageName.lowercase()
            return lower in MESSENGER_PACKAGES ||
                lower.contains("telegram") ||
                lower.contains("whatsapp") ||
                lower.contains("discord") ||
                lower.contains("vk.im")
        }

        fun isYouTubeOrBrowserPackage(packageName: String): Boolean {
            val lower = packageName.lowercase()
            return lower.contains("youtube") ||
                lower.contains("chrome") ||
                lower.contains("firefox") ||
                lower.contains("browser") ||
                lower.contains("edge") ||
                lower.contains("opera") ||
                lower.contains("brave") ||
                lower.contains("vivaldi") ||
                lower.contains("music")
        }

        private fun matchesMusicWhitelist(text: String, patterns: List<String>): Boolean {
            val hay = text.trim().lowercase()
            if (hay.isEmpty()) return false
            return patterns.any { raw ->
                val needle = raw.trim().lowercase()
                needle.isNotEmpty() && hay.contains(needle)
            }
        }

        val TRANSIENT_SYSTEM_PACKAGES: Set<String> = setOf(
            "com.android.systemui",
            "android",
            "com.miui.securitycenter",
            "com.miui.systemAdSolution",
            "com.xiaomi.misettings",
            "com.google.android.permissioncontroller",
            "com.android.permissioncontroller",
            "com.samsung.android.lool",
            "com.samsung.android.app.aodservice",
        )
    }
}
