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
