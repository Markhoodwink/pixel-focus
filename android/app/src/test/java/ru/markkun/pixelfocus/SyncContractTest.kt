package ru.markkun.pixelfocus

import kotlinx.serialization.encodeToString
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import ru.markkun.pixelfocus.data.AppJson
import ru.markkun.pixelfocus.data.PublicSyncState
import ru.markkun.pixelfocus.data.SyncClient
import ru.markkun.pixelfocus.data.SyncMutationFactory

class SyncContractTest {
    @Test
    fun `decodes server PublicSyncState JSON and encodes partial settings update`() {
        val rawServerJson = """
            {
              "activeSession": null,
              "modes": [],
              "sessions": [],
              "distractionEvents": [],
              "settings": {
                "themeId": "new-year",
                "colorScheme": "light",
                "antiDistractionEnabled": true,
                "snoozeMinutes": 5,
                "minimizeOnReturn": true,
                "distractionRules": [
                  {
                    "id": "rule-telegram",
                    "label": "Telegram",
                    "pattern": "telegram",
                    "matchTarget": "process",
                    "enabled": true
                  }
                ],
                "updatedAt": "2026-12-14T10:00:00.000Z"
              },
              "updatedAt": "2026-12-14T10:00:00.000Z"
            }
        """.trimIndent()

        val decoded = AppJson.decodeFromString<PublicSyncState>(rawServerJson)
        assertNull(decoded.activeSession)
        assertEquals("new-year", decoded.settings.themeId)
        assertEquals(1, decoded.settings.distractionRules.size)
        // Legacy v0.2.x JSON without mascot/v0.5.0 settings fields decodes with safe defaults
        assertEquals("Искорка", decoded.mascot.name)
        assertEquals("classic", decoded.mascot.flameColor)
        assertEquals("none", decoded.mascot.accessory)
        assertEquals(0, decoded.mascot.treats)
        assertEquals("glass", decoded.settings.interfaceStyle)
        assertEquals(120, decoded.settings.dailyGoalMinutes)
        assertEquals("off", decoded.settings.ambientSound)
        assertEquals(0.35, decoded.settings.ambientVolume, 0.001)

        val partialSettings = SyncMutationFactory.settingsUpdate(
            id = "m-1",
            timestamp = "2026-12-14T10:05:00.000Z",
            clientId = "android-1",
            updatedAt = "2026-12-14T10:05:00.000Z",
            colorScheme = "dark",
        )
        val encoded = AppJson.encodeToString(partialSettings)
        assertTrue(encoded.contains("\"colorScheme\":\"dark\""))
        assertTrue(!encoded.contains("distractionRules"))
    }

    @Test
    fun `decodes mascot PublicSyncState and encodes mascot mutations matching shared contract`() {
        val mascotJson = """
            {
              "activeSession": null,
              "modes": [],
              "sessions": [],
              "distractionEvents": [],
              "settings": {
                "themeId": "tropical-forest",
                "colorScheme": "dark",
                "antiDistractionEnabled": true,
                "snoozeMinutes": 5,
                "minimizeOnReturn": true,
                "distractionRules": [],
                "updatedAt": "2026-12-15T10:00:00.000Z"
              },
              "mascot": {
                "name": "Феникс",
                "flameColor": "neon",
                "accessory": "crown",
                "treats": 3,
                "totalFeeds": 2,
                "lastFedAt": "2026-12-15T09:50:00.000Z",
                "totalXp": 140
              },
              "updatedAt": "2026-12-15T10:00:00.000Z"
            }
        """.trimIndent()

        val decoded = AppJson.decodeFromString<PublicSyncState>(mascotJson)
        assertEquals("Феникс", decoded.mascot.name)
        assertEquals("neon", decoded.mascot.flameColor)
        assertEquals("crown", decoded.mascot.accessory)
        assertEquals(3, decoded.mascot.treats)
        assertEquals(2, decoded.mascot.totalFeeds)
        assertEquals("2026-12-15T09:50:00.000Z", decoded.mascot.lastFedAt)
        assertEquals(140, decoded.mascot.totalXp)

        val renameJson = AppJson.encodeToString(
            SyncMutationFactory.mascotRename("m-r", "2026-12-15T10:01:00.000Z", "android-1", "Уголёк"),
        )
        assertTrue(renameJson.contains("\"type\":\"mascot:rename\""))
        assertTrue(renameJson.contains("\"name\":\"Уголёк\""))

        val customizeJson = AppJson.encodeToString(
            SyncMutationFactory.mascotCustomize("m-c", "2026-12-15T10:02:00.000Z", "android-1", flameColor = "ice"),
        )
        assertTrue(customizeJson.contains("\"type\":\"mascot:customize\""))
        assertTrue(customizeJson.contains("\"flameColor\":\"ice\""))
        assertTrue(!customizeJson.contains("accessory"))

        val feedJson = AppJson.encodeToString(
            SyncMutationFactory.mascotFeed("m-f", "2026-12-15T10:03:00.000Z", "android-1", "2026-12-15T10:03:00.000Z"),
        )
        assertTrue(feedJson.contains("\"type\":\"mascot:feed\""))
        assertTrue(feedJson.contains("\"fedAt\":\"2026-12-15T10:03:00.000Z\""))
    }

    @Test
    fun `builds WebSocket URL from HTTPS and HTTP server URLs`() {
        assertEquals(
            "wss://focus.mark-kun.ru/ws?token=abc",
            SyncClient.buildWsUrl("https://focus.mark-kun.ru/", "abc"),
        )
        assertEquals(
            "ws://192.168.1.10:3000/ws",
            SyncClient.buildWsUrl("http://192.168.1.10:3000", ""),
        )
    }
}
