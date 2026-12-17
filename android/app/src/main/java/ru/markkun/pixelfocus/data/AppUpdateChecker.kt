package ru.markkun.pixelfocus.data

import androidx.compose.runtime.Immutable
import java.util.concurrent.TimeUnit
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable
import okhttp3.OkHttpClient
import okhttp3.Request

@Immutable
sealed interface AndroidUpdateStatus {
    data object Idle : AndroidUpdateStatus
    data object Checking : AndroidUpdateStatus
    data class UpToDate(val currentVersion: String) : AndroidUpdateStatus
    data class Available(
        val currentVersion: String,
        val latestVersion: String,
        val downloadUrl: String,
    ) : AndroidUpdateStatus
    data class Error(val message: String) : AndroidUpdateStatus
}

@Serializable
data class GitHubReleaseAssetDto(
    val name: String = "",
    @SerialName("browser_download_url")
    val browserDownloadUrl: String = "",
)

@Serializable
data class GitHubLatestReleaseDto(
    @SerialName("tag_name")
    val tagName: String = "",
    @SerialName("html_url")
    val htmlUrl: String = "",
    val assets: List<GitHubReleaseAssetDto> = emptyList(),
)

object AppUpdateChecker {
    private const val LATEST_RELEASE_API_URL =
        "https://api.github.com/repos/Markhoodwink/pixel-focus/releases/latest"
    private const val FALLBACK_RELEASES_URL =
        "https://github.com/Markhoodwink/pixel-focus/releases/latest"

    private val httpClient: OkHttpClient by lazy {
        OkHttpClient.Builder()
            .connectTimeout(10, TimeUnit.SECONDS)
            .readTimeout(15, TimeUnit.SECONDS)
            .build()
    }

    fun normalizeVersionTag(raw: String): String {
        return raw.trim().removePrefix("v").removePrefix("V").trim()
    }

    private fun parseCoreSemver(raw: String): Triple<Int, Int, Int>? {
        val cleaned = normalizeVersionTag(raw)
            .substringBefore('+')
            .substringBefore('-')
            .trim()
        if (cleaned.isEmpty()) return null
        val parts = cleaned.split('.')
        val major = parts.getOrNull(0)?.toIntOrNull() ?: return null
        val minor = parts.getOrNull(1)?.toIntOrNull() ?: 0
        val patch = parts.getOrNull(2)?.toIntOrNull() ?: 0
        return Triple(major, minor, patch)
    }

    /**
     * Compares two semver strings: returns > 0 when [candidate] is newer than [current].
     */
    fun compareSemver(candidate: String, current: String): Int {
        val cand = parseCoreSemver(candidate) ?: return 0
        val curr = parseCoreSemver(current) ?: return 0
        if (cand.first != curr.first) return cand.first.compareTo(curr.first)
        if (cand.second != curr.second) return cand.second.compareTo(curr.second)
        if (cand.third != curr.third) return cand.third.compareTo(curr.third)
        val candHasPrerelease = normalizeVersionTag(candidate).substringBefore('+').contains('-')
        val currHasPrerelease = normalizeVersionTag(current).substringBefore('+').contains('-')
        return when {
            !candHasPrerelease && currHasPrerelease -> 1
            candHasPrerelease && !currHasPrerelease -> -1
            else -> 0
        }
    }

    fun isNewerVersion(latestTag: String, currentVersion: String): Boolean {
        return compareSemver(latestTag, currentVersion) > 0
    }

    fun resolveApkDownloadUrl(release: GitHubLatestReleaseDto): String {
        val apkAsset = release.assets.firstOrNull { asset ->
            asset.name.trim().endsWith(".apk", ignoreCase = true) &&
                asset.browserDownloadUrl.isNotBlank()
        }
        return when {
            apkAsset != null -> apkAsset.browserDownloadUrl
            release.htmlUrl.isNotBlank() -> release.htmlUrl
            else -> FALLBACK_RELEASES_URL
        }
    }

    fun parseReleaseAndCompare(
        jsonBody: String,
        currentVersion: String,
    ): AndroidUpdateStatus {
        val release = AppJson.decodeFromString<GitHubLatestReleaseDto>(jsonBody)
        val latestVersion = normalizeVersionTag(release.tagName)
        if (latestVersion.isBlank()) {
            return AndroidUpdateStatus.Error("Не удалось определить версию последнего релиза.")
        }
        val normalizedCurrent = normalizeVersionTag(currentVersion)
        return if (isNewerVersion(latestVersion, normalizedCurrent)) {
            AndroidUpdateStatus.Available(
                currentVersion = normalizedCurrent,
                latestVersion = latestVersion,
                downloadUrl = resolveApkDownloadUrl(release),
            )
        } else {
            AndroidUpdateStatus.UpToDate(currentVersion = normalizedCurrent)
        }
    }

    suspend fun checkLatestRelease(currentVersion: String): AndroidUpdateStatus =
        withContext(Dispatchers.IO) {
            runCatching {
                val request = Request.Builder()
                    .url(LATEST_RELEASE_API_URL)
                    .header("Accept", "application/vnd.github+json")
                    .header("User-Agent", "PixelFocus-Android/${normalizeVersionTag(currentVersion)}")
                    .get()
                    .build()

                httpClient.newCall(request).execute().use { response ->
                    when (response.code) {
                        404 -> return@withContext AndroidUpdateStatus.Error(
                            "Релизы ещё не опубликованы на GitHub.",
                        )
                        403, 429 -> return@withContext AndroidUpdateStatus.Error(
                            "Превышен лимит запросов к GitHub, попробуйте позже.",
                        )
                    }
                    if (!response.isSuccessful) {
                        return@withContext AndroidUpdateStatus.Error(
                            "Ошибка проверки обновлений (HTTP ${response.code}).",
                        )
                    }
                    val body = response.body?.string()
                    if (body.isNullOrBlank()) {
                        return@withContext AndroidUpdateStatus.Error("Пустой ответ сервера GitHub.")
                    }
                    parseReleaseAndCompare(body, currentVersion)
                }
            }.getOrElse {
                AndroidUpdateStatus.Error("Нет подключения к сети или GitHub недоступен.")
            }
        }
}
