package ru.markkun.pixelfocus.data

import androidx.compose.runtime.Immutable
import kotlinx.serialization.Serializable
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.encodeToJsonElement
import kotlinx.serialization.json.put

private val DATE_KEY_REGEX = Regex("^\\d{4}-\\d{2}-\\d{2}$")
private const val MAX_DAY_SEC = 86_400
private const val MAX_DAILY_TOTALS = 7
private const val MAX_TOP_APPS = 8
private const val MAX_APP_NAME_LEN = 80
private const val MAX_PKG_NAME_LEN = 160

@Immutable
@Serializable
data class MobileScreenTimeAppItem(
    val packageName: String,
    val appName: String,
    val durationSec: Int,
    val launchCount: Int,
    val isDistracting: Boolean,
)

@Immutable
@Serializable
data class MobileScreenTimeDayTotal(
    val dateKey: String,
    val totalSec: Int,
    val distractingSec: Int,
)

@Immutable
@Serializable
data class MobileScreenTimeSnapshot(
    val updatedAt: String,
    val dateKey: String,
    val todayTotalSec: Int,
    val todayDistractingSec: Int,
    val yesterdayTotalSec: Int,
    val dailyTotals: List<MobileScreenTimeDayTotal> = emptyList(),
    val topApps: List<MobileScreenTimeAppItem> = emptyList(),
)

fun normalizeMobileScreenTime(snapshot: MobileScreenTimeSnapshot?): MobileScreenTimeSnapshot? {
    if (snapshot == null) return null
    val updatedAt = snapshot.updatedAt.trim()
    val dateKey = snapshot.dateKey.trim()
    if (updatedAt.isEmpty() || !DATE_KEY_REGEX.matches(dateKey)) return null

    val todayTotalSec = snapshot.todayTotalSec.coerceIn(0, MAX_DAY_SEC)
    val todayDistractingSec = snapshot.todayDistractingSec.coerceIn(0, todayTotalSec)
    val yesterdayTotalSec = snapshot.yesterdayTotalSec.coerceIn(0, MAX_DAY_SEC)

    val dailyTotals = snapshot.dailyTotals
        .filter { DATE_KEY_REGEX.matches(it.dateKey.trim()) }
        .take(MAX_DAILY_TOTALS)
        .map {
            MobileScreenTimeDayTotal(
                dateKey = it.dateKey.trim(),
                totalSec = it.totalSec.coerceIn(0, MAX_DAY_SEC),
                distractingSec = it.distractingSec.coerceIn(0, MAX_DAY_SEC),
            )
        }

    val topApps = snapshot.topApps
        .mapNotNull { item ->
            val pkg = item.packageName.trim().take(MAX_PKG_NAME_LEN)
            if (pkg.isEmpty()) return@mapNotNull null
            val name = item.appName.trim().ifEmpty { pkg }.take(MAX_APP_NAME_LEN)
            MobileScreenTimeAppItem(
                packageName = pkg,
                appName = name,
                durationSec = item.durationSec.coerceIn(0, MAX_DAY_SEC),
                launchCount = item.launchCount.coerceIn(0, 100_000),
                isDistracting = item.isDistracting,
            )
        }
        .take(MAX_TOP_APPS)

    return MobileScreenTimeSnapshot(
        updatedAt = updatedAt,
        dateKey = dateKey,
        todayTotalSec = todayTotalSec,
        todayDistractingSec = todayDistractingSec,
        yesterdayTotalSec = yesterdayTotalSec,
        dailyTotals = dailyTotals,
        topApps = topApps,
    )
}

object MobileScreenTimeMutationFactory {
    fun sync(
        id: String,
        timestamp: String,
        clientId: String,
        snapshot: MobileScreenTimeSnapshot,
    ): SyncMutation = SyncMutation(
        id = id,
        timestamp = timestamp,
        clientId = clientId,
        type = "screenTime:sync",
        payload = buildJsonObject {
            put("snapshot", AppJson.encodeToJsonElement(snapshot))
        },
    )
}
