package ru.markkun.pixelfocus.domain

import android.app.usage.UsageEvents
import android.app.usage.UsageStatsManager
import android.content.Context
import androidx.compose.runtime.Immutable
import java.time.Instant
import java.time.LocalDate
import java.time.ZoneId
import kotlin.math.roundToInt
import ru.markkun.pixelfocus.data.Formatters
import ru.markkun.pixelfocus.data.MobileScreenTimeAppItem
import ru.markkun.pixelfocus.data.MobileScreenTimeDayTotal
import ru.markkun.pixelfocus.data.MobileScreenTimeSnapshot
import ru.markkun.pixelfocus.service.PermissionHelper

data class ScreenTimeRawEvent(
    val packageName: String,
    val eventType: Int,
    val timestampMs: Long,
)

@Immutable
data class ScreenTimeReport(
    val hasPermission: Boolean,
    val dateKey: String,
    val updatedAt: String,
    val todayTotalSec: Int = 0,
    val todayDistractingSec: Int = 0,
    val yesterdayTotalSec: Int = 0,
    val sevenDayAvgSec: Int = 0,
    val dailyTotals: List<MobileScreenTimeDayTotal> = emptyList(),
    val topApps: List<MobileScreenTimeAppItem> = emptyList(),
    val summaryInsight: String = "",
) {
    fun toSyncSnapshot(): MobileScreenTimeSnapshot = MobileScreenTimeSnapshot(
        updatedAt = updatedAt,
        dateKey = dateKey,
        todayTotalSec = todayTotalSec,
        todayDistractingSec = todayDistractingSec,
        yesterdayTotalSec = yesterdayTotalSec,
        dailyTotals = dailyTotals.takeLast(7),
        topApps = topApps.take(5),
    )
}

object ScreenTimeTracker {
    const val EVENT_ACTIVITY_RESUMED = UsageEvents.Event.ACTIVITY_RESUMED // 1
    const val EVENT_ACTIVITY_PAUSED = UsageEvents.Event.ACTIVITY_PAUSED // 2
    const val EVENT_SCREEN_NON_INTERACTIVE = UsageEvents.Event.SCREEN_NON_INTERACTIVE // 16
    const val EVENT_KEYGUARD_SHOWN = UsageEvents.Event.KEYGUARD_SHOWN // 17
    const val EVENT_ACTIVITY_STOPPED = UsageEvents.Event.ACTIVITY_STOPPED // 23
    const val EVENT_DEVICE_SHUTDOWN = UsageEvents.Event.DEVICE_SHUTDOWN // 26

    private const val MAX_SINGLE_INTERVAL_MS = 4L * 60L * 60L * 1000L

    private val SYSTEM_EXCLUDED = setOf(
        "android",
        "com.android.systemui",
        "com.android.settings.intelligence",
    )

    private val DISTRACTING_KEYWORDS = listOf(
        "tiktok",
        "musically",
        "ss.android.ugc.trill",
        "instagram",
        "youtube",
        "com.vk.",
        "vkontakte",
        "telegram",
        "reddit",
        "twitch",
        "discord",
        "snapchat",
        "twitter",
        "x.android",
        "reels",
    )

    private val KNOWN_APP_NAMES = mapOf(
        "com.zhiliaoapp.musically" to "TikTok",
        "com.ss.android.ugc.trill" to "TikTok",
        "com.google.android.youtube" to "YouTube",
        "org.telegram.messenger" to "Telegram",
        "org.telegram.messenger.web" to "Telegram",
        "com.instagram.android" to "Instagram",
        "com.vkontakte.android" to "ВКонтакте",
        "tv.twitch.android.app" to "Twitch",
        "com.reddit.frontpage" to "Reddit",
        "com.discord" to "Discord",
        "com.android.chrome" to "Chrome",
        "org.mozilla.firefox" to "Firefox",
    )

    fun isDistractingPackage(packageName: String, blockedPackages: Set<String>): Boolean {
        if (blockedPackages.contains(packageName)) return true
        val lower = packageName.lowercase()
        return DISTRACTING_KEYWORDS.any { lower.contains(it) }
    }

    fun resolveKnownAppName(packageName: String): String? = KNOWN_APP_NAMES[packageName]

    fun computeFromEvents(
        events: List<ScreenTimeRawEvent>,
        nowMs: Long,
        zoneId: ZoneId = ZoneId.systemDefault(),
        excludedPackages: Set<String> = emptySet(),
        blockedPackages: Set<String> = emptySet(),
        appNameResolver: (String) -> String = { resolveKnownAppName(it) ?: it },
        todayFocusSec: Int = 0,
    ): ScreenTimeReport {
        val today = Instant.ofEpochMilli(nowMs).atZone(zoneId).toLocalDate()
        val windowStartDate = today.minusDays(6)
        val windowStartMs = windowStartDate.atStartOfDay(zoneId).toInstant().toEpochMilli()
        val excluded = SYSTEM_EXCLUDED + excludedPackages

        val sorted = events
            .filter { it.timestampMs in windowStartMs..nowMs }
            .sortedBy { it.timestampMs }

        val dailyTotalMs = mutableMapOf<LocalDate, Long>()
        val dailyDistractingMs = mutableMapOf<LocalDate, Long>()
        for (i in 6 downTo 0) {
            val d = today.minusDays(i.toLong())
            dailyTotalMs[d] = 0L
            dailyDistractingMs[d] = 0L
        }

        val todayAppMs = mutableMapOf<String, Long>()
        val todayAppLaunches = mutableMapOf<String, Int>()

        var currentPkg: String? = null
        var currentStartMs = 0L

        fun commitInterval(pkg: String?, startMs: Long, endMs: Long) {
            if (pkg.isNullOrBlank() || excluded.contains(pkg)) return
            val clampedEnd = minOf(endMs, startMs + MAX_SINGLE_INTERVAL_MS, nowMs)
            if (clampedEnd <= startMs) return
            val isDistracting = isDistractingPackage(pkg, blockedPackages)

            var cursorMs = maxOf(startMs, windowStartMs)
            while (cursorMs < clampedEnd) {
                val date = Instant.ofEpochMilli(cursorMs).atZone(zoneId).toLocalDate()
                val nextMidnightMs = date.plusDays(1).atStartOfDay(zoneId).toInstant().toEpochMilli()
                val sliceEnd = minOf(clampedEnd, nextMidnightMs)
                val delta = sliceEnd - cursorMs
                if (delta > 0L && dailyTotalMs.containsKey(date)) {
                    dailyTotalMs[date] = (dailyTotalMs[date] ?: 0L) + delta
                    if (isDistracting) {
                        dailyDistractingMs[date] = (dailyDistractingMs[date] ?: 0L) + delta
                    }
                    if (date == today) {
                        todayAppMs[pkg] = (todayAppMs[pkg] ?: 0L) + delta
                    }
                }
                cursorMs = sliceEnd
            }
        }

        for (evt in sorted) {
            when (evt.eventType) {
                EVENT_ACTIVITY_RESUMED -> {
                    val pkg = evt.packageName
                    if (currentPkg != null && currentPkg != pkg) {
                        commitInterval(currentPkg, currentStartMs, evt.timestampMs)
                    }
                    if (currentPkg != pkg) {
                        currentPkg = pkg
                        currentStartMs = evt.timestampMs
                        val evtDate = Instant.ofEpochMilli(evt.timestampMs).atZone(zoneId).toLocalDate()
                        if (evtDate == today && !excluded.contains(pkg)) {
                            todayAppLaunches[pkg] = (todayAppLaunches[pkg] ?: 0) + 1
                        }
                    }
                }

                EVENT_ACTIVITY_PAUSED, EVENT_ACTIVITY_STOPPED -> {
                    if (currentPkg == evt.packageName) {
                        commitInterval(currentPkg, currentStartMs, evt.timestampMs)
                        currentPkg = null
                        currentStartMs = 0L
                    }
                }

                EVENT_SCREEN_NON_INTERACTIVE, EVENT_KEYGUARD_SHOWN, EVENT_DEVICE_SHUTDOWN -> {
                    if (currentPkg != null) {
                        commitInterval(currentPkg, currentStartMs, evt.timestampMs)
                        currentPkg = null
                        currentStartMs = 0L
                    }
                }
            }
        }

        // Flush any still-active foreground session up to nowMs (clamped)
        if (currentPkg != null) {
            commitInterval(currentPkg, currentStartMs, nowMs)
        }

        val dailyTotals = (6 downTo 0).map { offset ->
            val d = today.minusDays(offset.toLong())
            MobileScreenTimeDayTotal(
                dateKey = d.toString(),
                totalSec = ((dailyTotalMs[d] ?: 0L) / 1000L).toInt().coerceIn(0, 86_400),
                distractingSec = ((dailyDistractingMs[d] ?: 0L) / 1000L).toInt().coerceIn(0, 86_400),
            )
        }

        val todayTotalSec = dailyTotals.lastOrNull()?.totalSec ?: 0
        val todayDistractingSec = (dailyTotals.lastOrNull()?.distractingSec ?: 0).coerceAtMost(todayTotalSec)
        val yesterdayTotalSec = dailyTotals.getOrNull(dailyTotals.size - 2)?.totalSec ?: 0
        val nonZeroDays = dailyTotals.filter { it.totalSec > 0 }
        val sevenDayAvgSec = if (nonZeroDays.isNotEmpty()) {
            (nonZeroDays.sumOf { it.totalSec }.toDouble() / nonZeroDays.size).roundToInt()
        } else {
            0
        }

        val topApps = todayAppMs.entries
            .map { (pkg, ms) ->
                MobileScreenTimeAppItem(
                    packageName = pkg,
                    appName = appNameResolver(pkg).ifBlank { pkg }.take(80),
                    durationSec = (ms / 1000L).toInt().coerceIn(0, 86_400),
                    launchCount = todayAppLaunches[pkg] ?: 1,
                    isDistracting = isDistractingPackage(pkg, blockedPackages),
                )
            }
            .filter { it.durationSec >= 10 }
            .sortedByDescending { it.durationSec }
            .take(8)

        val insight = buildSummaryInsight(
            todayTotalSec = todayTotalSec,
            todayDistractingSec = todayDistractingSec,
            yesterdayTotalSec = yesterdayTotalSec,
            topApps = topApps,
            todayFocusSec = todayFocusSec,
        )

        return ScreenTimeReport(
            hasPermission = true,
            dateKey = today.toString(),
            updatedAt = Instant.ofEpochMilli(nowMs).toString(),
            todayTotalSec = todayTotalSec,
            todayDistractingSec = todayDistractingSec,
            yesterdayTotalSec = yesterdayTotalSec,
            sevenDayAvgSec = sevenDayAvgSec,
            dailyTotals = dailyTotals,
            topApps = topApps,
            summaryInsight = insight,
        )
    }

    private fun buildSummaryInsight(
        todayTotalSec: Int,
        todayDistractingSec: Int,
        yesterdayTotalSec: Int,
        topApps: List<MobileScreenTimeAppItem>,
        todayFocusSec: Int,
    ): String {
        if (todayTotalSec < 60) {
            return "За сегодня пока меньше минуты активного экрана — хороший старт."
        }
        val deltaText = if (yesterdayTotalSec >= 60) {
            val pct = (((todayTotalSec - yesterdayTotalSec).toDouble() / yesterdayTotalSec) * 100.0).roundToInt()
            val sign = if (pct > 0) "+" else ""
            " ($sign$pct% ко вчера)"
        } else {
            ""
        }
        val firstPart = "За сегодня ${Formatters.formatDurationRu(todayTotalSec)} за экраном$deltaText."
        val topApp = topApps.firstOrNull()
        val secondPart = if (topApp != null) {
            " Больше всего забрал ${topApp.appName} — ${Formatters.formatDurationRu(topApp.durationSec)}."
        } else {
            ""
        }
        val thirdPart = if (todayFocusSec >= 60 || todayDistractingSec >= 60) {
            " Соотношение: ${Formatters.formatDurationRu(todayFocusSec)} фокуса против ${Formatters.formatDurationRu(todayDistractingSec)} в отвлекающих."
        } else {
            ""
        }
        return firstPart + secondPart + thirdPart
    }

    fun collectReport(
        context: Context,
        blockedPackages: Set<String>,
        todayFocusSec: Int,
    ): ScreenTimeReport {
        val nowMs = System.currentTimeMillis()
        val zoneId = ZoneId.systemDefault()
        val today = Instant.ofEpochMilli(nowMs).atZone(zoneId).toLocalDate()

        if (!PermissionHelper.hasUsageStatsPermission(context)) {
            return ScreenTimeReport(
                hasPermission = false,
                dateKey = today.toString(),
                updatedAt = Instant.ofEpochMilli(nowMs).toString(),
            )
        }

        return runCatching {
            val usm = context.getSystemService(Context.USAGE_STATS_SERVICE) as UsageStatsManager
            val startMs = today.minusDays(6).atStartOfDay(zoneId).toInstant().toEpochMilli()
            val usageEvents = usm.queryEvents(startMs, nowMs)
            val rawEvents = mutableListOf<ScreenTimeRawEvent>()
            val event = UsageEvents.Event()
            while (usageEvents.hasNextEvent()) {
                usageEvents.getNextEvent(event)
                val type = event.eventType
                if (type == EVENT_ACTIVITY_RESUMED ||
                    type == EVENT_ACTIVITY_PAUSED ||
                    type == EVENT_ACTIVITY_STOPPED ||
                    type == EVENT_SCREEN_NON_INTERACTIVE ||
                    type == EVENT_KEYGUARD_SHOWN ||
                    type == EVENT_DEVICE_SHUTDOWN
                ) {
                    val pkg = event.packageName ?: ""
                    rawEvents.add(ScreenTimeRawEvent(pkg, type, event.timeStamp))
                }
            }

            val launchers = PermissionHelper.getDefaultLauncherPackages(context)
            val excluded = launchers + context.packageName
            val labelCache = mutableMapOf<String, String>()
            computeFromEvents(
                events = rawEvents,
                nowMs = nowMs,
                zoneId = zoneId,
                excludedPackages = excluded,
                blockedPackages = blockedPackages,
                appNameResolver = { pkg ->
                    labelCache.getOrPut(pkg) {
                        resolveKnownAppName(pkg) ?: PermissionHelper.resolveAppLabel(context, pkg)
                    }
                },
                todayFocusSec = todayFocusSec,
            )
        }.getOrElse {
            ScreenTimeReport(
                hasPermission = true,
                dateKey = today.toString(),
                updatedAt = Instant.ofEpochMilli(nowMs).toString(),
                summaryInsight = "Не удалось прочитать статистику экрана. Попробуй обновить позже.",
            )
        }
    }
}
