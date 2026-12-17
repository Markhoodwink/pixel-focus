package ru.markkun.pixelfocus

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import ru.markkun.pixelfocus.data.AndroidUpdateStatus
import ru.markkun.pixelfocus.data.AppUpdateChecker
import ru.markkun.pixelfocus.data.GitHubLatestReleaseDto
import ru.markkun.pixelfocus.data.GitHubReleaseAssetDto

class AppUpdateCheckerTest {
    @Test
    fun `compareSemver compares major minor patch and v prefix accurately`() {
        assertTrue(AppUpdateChecker.isNewerVersion("v1.0.0", "0.9.0"))
        assertTrue(AppUpdateChecker.isNewerVersion("1.10.0", "1.2.0"))
        assertTrue(AppUpdateChecker.isNewerVersion("1.0.1", "1.0.0"))
        assertFalse(AppUpdateChecker.isNewerVersion("1.0.0", "1.0.0"))
        assertFalse(AppUpdateChecker.isNewerVersion("v0.9.0", "1.0.0"))
        assertTrue(AppUpdateChecker.isNewerVersion("1.0.0", "1.0.0-rc1"))
    }

    @Test
    fun `resolveApkDownloadUrl selects apk asset over html url and falls back cleanly`() {
        val withApk = GitHubLatestReleaseDto(
            tagName = "v1.1.0",
            htmlUrl = "https://github.com/Markhoodwink/pixel-focus/releases/tag/v1.1.0",
            assets = listOf(
                GitHubReleaseAssetDto(
                    name = "PixelFocus-Setup-1.1.0.exe",
                    browserDownloadUrl = "https://example.com/PixelFocus-Setup-1.1.0.exe",
                ),
                GitHubReleaseAssetDto(
                    name = "PixelFocus-v1.1.0-android.apk",
                    browserDownloadUrl = "https://example.com/PixelFocus-v1.1.0-android.apk",
                ),
            ),
        )
        assertEquals(
            "https://example.com/PixelFocus-v1.1.0-android.apk",
            AppUpdateChecker.resolveApkDownloadUrl(withApk),
        )

        val withoutApk = withApk.copy(assets = listOf(withApk.assets.first()))
        assertEquals(
            "https://github.com/Markhoodwink/pixel-focus/releases/tag/v1.1.0",
            AppUpdateChecker.resolveApkDownloadUrl(withoutApk),
        )
    }

    @Test
    fun `parseReleaseAndCompare returns Available or UpToDate from GitHub JSON`() {
        val json = """
            {
              "tag_name": "v1.2.0",
              "html_url": "https://github.com/Markhoodwink/pixel-focus/releases/tag/v1.2.0",
              "assets": [
                {
                  "name": "PixelFocus-v1.2.0-android.apk",
                  "browser_download_url": "https://github.com/Markhoodwink/pixel-focus/releases/download/v1.2.0/PixelFocus-v1.2.0-android.apk"
                }
              ]
            }
        """.trimIndent()

        val available = AppUpdateChecker.parseReleaseAndCompare(json, "1.0.0")
        assertEquals(
            AndroidUpdateStatus.Available(
                currentVersion = "1.0.0",
                latestVersion = "1.2.0",
                downloadUrl = "https://github.com/Markhoodwink/pixel-focus/releases/download/v1.2.0/PixelFocus-v1.2.0-android.apk",
            ),
            available,
        )

        val upToDate = AppUpdateChecker.parseReleaseAndCompare(json, "1.2.0")
        assertEquals(AndroidUpdateStatus.UpToDate("1.2.0"), upToDate)
    }
}
