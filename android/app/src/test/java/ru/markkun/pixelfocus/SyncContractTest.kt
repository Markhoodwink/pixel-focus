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
        // Legacy v0.2.x JSON without v0.5.0/v0.6.0/v0.9.0 settings fields decodes with safe defaults
        assertEquals(120, decoded.settings.dailyGoalMinutes)
        assertEquals(360, decoded.settings.dailyFatigueMinutes)
        assertTrue(decoded.settings.customBreakIdeas.isEmpty())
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
    fun `hydrates legacy v05x PublicSyncState with mascot and interfaceStyle without data loss`() {
        val legacyV05Json = """
            {
              "activeSession": null,
              "modes": [
                {
                  "id": "mode-1",
                  "name": "Физика",
                  "icon": "flask",
                  "defaultTimerKind": "timer",
                  "defaultDurationMinutes": 45,
                  "order": 0,
                  "createdAt": "2026-12-15T09:00:00.000Z",
                  "updatedAt": "2026-12-15T09:00:00.000Z"
                }
              ],
              "sessions": [
                {
                  "id": "sess-1",
                  "modeId": "mode-1",
                  "modeName": "Физика",
                  "modeIcon": "flask",
                  "timerKind": "timer",
                  "targetDurationSec": 2700,
                  "elapsedSec": 2700,
                  "status": "completed",
                  "startedAt": "2026-12-15T09:00:00.000Z",
                  "endedAt": "2026-12-15T09:45:00.000Z",
                  "resistedDistractions": 2,
                  "snoozedDistractions": 0,
                  "hadBrokenDistraction": false,
                  "note": "Конспект готов"
                }
              ],
              "distractionEvents": [],
              "settings": {
                "themeId": "tropical-forest",
                "colorScheme": "dark",
                "interfaceStyle": "pixel",
                "antiDistractionEnabled": true,
                "snoozeMinutes": 5,
                "minimizeOnReturn": true,
                "dailyGoalMinutes": 150,
                "ambientSound": "rain",
                "ambientVolume": 0.5,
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

        val decoded = AppJson.decodeFromString<PublicSyncState>(legacyV05Json)
        assertEquals(1, decoded.modes.size)
        assertEquals("Физика", decoded.modes.first().name)
        assertEquals(1, decoded.sessions.size)
        assertEquals("Конспект готов", decoded.sessions.first().note)
        assertEquals("tropical-forest", decoded.settings.themeId)
        assertEquals(150, decoded.settings.dailyGoalMinutes)
        assertEquals("rain", decoded.settings.ambientSound)
        assertTrue(decoded.customSounds.isEmpty())
    }

    @Test
    fun `decodes PublicSyncState with customSounds and custom ambientSound`() {
        val raw = """
            {
              "activeSession": null,
              "modes": [],
              "sessions": [],
              "distractionEvents": [],
              "customSounds": [
                {
                  "id": "cafe-1",
                  "name": "Кафе",
                  "fileName": "cafe.mp3",
                  "mimeType": "audio/mpeg",
                  "sizeBytes": 512000,
                  "createdAt": "2026-12-16T10:00:00.000Z"
                }
              ],
              "settings": {
                "themeId": "new-year",
                "colorScheme": "dark",
                "ambientSound": "custom:cafe-1",
                "updatedAt": "2026-12-16T10:00:00.000Z"
              },
              "updatedAt": "2026-12-16T10:00:00.000Z"
            }
        """.trimIndent()
        val decoded = AppJson.decodeFromString<PublicSyncState>(raw)
        assertEquals(1, decoded.customSounds.size)
        assertEquals("Кафе", decoded.customSounds[0].name)
        assertEquals("custom:cafe-1", decoded.settings.ambientSound)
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

    @Test
    fun `decodes v080 PublicSyncState with study protocols, cycles, and focusQuality`() {
        val raw = """
            {
              "activeSession": {
                "id": "act-1",
                "modeId": "m1",
                "modeName": "Физика",
                "modeIcon": "flask",
                "timerKind": "timer",
                "targetDurationSec": 2400,
                "status": "running",
                "startedAt": "2026-12-17T10:00:00Z",
                "lastResumedAt": "2026-12-17T10:00:00Z",
                "accumulatedElapsedSec": 0,
                "resistedDistractions": 0,
                "snoozedDistractions": 0,
                "protocol": "custom_cycle",
                "customCycle": {
                  "focusMin": 40,
                  "shortBreakMin": 8,
                  "longBreakMin": 20,
                  "roundsBeforeLongBreak": 3
                },
                "phase": "focus",
                "roundIndex": 1,
                "totalRounds": 3,
                "phaseTargetSec": 2400,
                "phaseStartedAt": "2026-12-17T10:00:00Z",
                "phaseAccumulatedSec": 0,
                "cycleGoal": "Термодинамика",
                "completedFocusRounds": 0
              },
              "modes": [
                {
                  "id": "m1",
                  "name": "Физика",
                  "icon": "flask",
                  "defaultTimerKind": "timer",
                  "defaultDurationMinutes": 40,
                  "defaultProtocol": "custom_cycle",
                  "customCycle": {
                    "focusMin": 40,
                    "shortBreakMin": 8,
                    "longBreakMin": 20,
                    "roundsBeforeLongBreak": 3
                  },
                  "order": 0,
                  "createdAt": "2026-12-17T09:00:00Z",
                  "updatedAt": "2026-12-17T09:00:00Z"
                }
              ],
              "sessions": [
                {
                  "id": "s1",
                  "modeId": "m1",
                  "modeName": "Физика",
                  "modeIcon": "flask",
                  "timerKind": "timer",
                  "targetDurationSec": 2400,
                  "elapsedSec": 2400,
                  "status": "completed",
                  "startedAt": "2026-12-17T08:00:00Z",
                  "endedAt": "2026-12-17T08:40:00Z",
                  "resistedDistractions": 1,
                  "snoozedDistractions": 0,
                  "hadBrokenDistraction": false,
                  "protocol": "custom_cycle",
                  "cycleGoal": "Задачи",
                  "focusQuality": 3
                }
              ],
              "distractionEvents": [],
              "customSounds": [],
              "settings": {
                "themeId": "midnight-aurora",
                "colorScheme": "dark",
                "updatedAt": "2026-12-17T10:00:00Z"
              },
              "updatedAt": "2026-12-17T10:00:00Z"
            }
        """.trimIndent()

        val decoded = AppJson.decodeFromString<PublicSyncState>(raw)
        assertEquals("custom_cycle", decoded.activeSession?.protocol)
        assertEquals("Термодинамика", decoded.activeSession?.cycleGoal)
        assertEquals(40, decoded.modes.first().customCycle?.focusMin)
        assertEquals(3, decoded.sessions.first().focusQuality)
        assertEquals(360, decoded.settings.dailyFatigueMinutes)
        assertTrue(decoded.settings.customBreakIdeas.isEmpty())
    }
}
