package ru.markkun.pixelfocus.service

import android.Manifest
import android.app.AppOpsManager
import android.content.Context
import android.content.Intent
import android.content.pm.ApplicationInfo
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.os.Process
import android.provider.Settings
import androidx.compose.runtime.Immutable
import androidx.core.content.ContextCompat

@Immutable
data class InstalledAppInfo(
    val packageName: String,
    val label: String,
    val isCommonDistractor: Boolean,
)

object PermissionHelper {
    private val COMMON_DISTRACTOR_KEYWORDS = listOf(
        "telegram",
        "youtube",
        "vkontakte",
        "com.vk.",
        "tiktok",
        "musically",
        "discord",
        "twitch",
        "instagram",
        "reddit",
        "twitter",
        "x.android",
        "snapchat",
        "netflix",
    )

    fun hasUsageStatsPermission(context: Context): Boolean {
        val appOps = context.getSystemService(Context.APP_OPS_SERVICE) as? AppOpsManager ?: return false
        val mode = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            appOps.unsafeCheckOpNoThrow(
                AppOpsManager.OPSTR_GET_USAGE_STATS,
                Process.myUid(),
                context.packageName,
            )
        } else {
            @Suppress("DEPRECATION")
            appOps.checkOpNoThrow(
                AppOpsManager.OPSTR_GET_USAGE_STATS,
                Process.myUid(),
                context.packageName,
            )
        }
        return mode == AppOpsManager.MODE_ALLOWED
    }

    fun hasOverlayPermission(context: Context): Boolean = Settings.canDrawOverlays(context)

    fun hasNotificationPermission(context: Context): Boolean {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU) return true
        return ContextCompat.checkSelfPermission(
            context,
            Manifest.permission.POST_NOTIFICATIONS,
        ) == PackageManager.PERMISSION_GRANTED
    }

    fun openUsageAccessSettings(context: Context) {
        val intent = Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS).apply {
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        }
        runCatching { context.startActivity(intent) }
    }

    fun openOverlaySettings(context: Context) {
        val intent = Intent(
            Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
            Uri.parse("package:${context.packageName}"),
        ).apply {
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        }
        runCatching { context.startActivity(intent) }
    }

    fun openAppNotificationSettings(context: Context) {
        val intent = Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).apply {
            putExtra(Settings.EXTRA_APP_PACKAGE, context.packageName)
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        }
        runCatching { context.startActivity(intent) }
    }

    fun getDefaultLauncherPackages(context: Context): Set<String> {
        val intent = Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME)
        val resolved = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            context.packageManager.queryIntentActivities(
                intent,
                PackageManager.ResolveInfoFlags.of(PackageManager.MATCH_DEFAULT_ONLY.toLong()),
            )
        } else {
            @Suppress("DEPRECATION")
            context.packageManager.queryIntentActivities(intent, PackageManager.MATCH_DEFAULT_ONLY)
        }
        return resolved.mapNotNull { it.activityInfo?.packageName }.toSet()
    }

    fun loadLaunchableApps(context: Context): List<InstalledAppInfo> {
        val pm = context.packageManager
        val mainIntent = Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER)
        val activities = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            pm.queryIntentActivities(
                mainIntent,
                PackageManager.ResolveInfoFlags.of(0L),
            )
        } else {
            @Suppress("DEPRECATION")
            pm.queryIntentActivities(mainIntent, 0)
        }

        val selfPkg = context.packageName
        val launchers = getDefaultLauncherPackages(context)
        val byPkg = linkedMapOf<String, InstalledAppInfo>()

        for (ri in activities) {
            val pkg = ri.activityInfo?.packageName ?: continue
            if (pkg == selfPkg || launchers.contains(pkg)) continue
            if (byPkg.containsKey(pkg)) continue
            val label = ri.loadLabel(pm).toString().ifBlank { pkg }
            val lowerPkg = pkg.lowercase()
            val lowerLabel = label.lowercase()
            val isCommon = COMMON_DISTRACTOR_KEYWORDS.any { kw ->
                lowerPkg.contains(kw) || lowerLabel.contains(kw)
            }
            byPkg[pkg] = InstalledAppInfo(
                packageName = pkg,
                label = label,
                isCommonDistractor = isCommon,
            )
        }

        return byPkg.values.sortedWith(
            compareByDescending<InstalledAppInfo> { it.isCommonDistractor }
                .thenBy { it.label.lowercase() },
        )
    }

    fun resolveAppLabel(context: Context, packageName: String): String {
        val pm = context.packageManager
        return runCatching {
            val appInfo: ApplicationInfo = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                pm.getApplicationInfo(packageName, PackageManager.ApplicationInfoFlags.of(0L))
            } else {
                @Suppress("DEPRECATION")
                pm.getApplicationInfo(packageName, 0)
            }
            pm.getApplicationLabel(appInfo).toString().ifBlank { packageName }
        }.getOrDefault(packageName)
    }
}
