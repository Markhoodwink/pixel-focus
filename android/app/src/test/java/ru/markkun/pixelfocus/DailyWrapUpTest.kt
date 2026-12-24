package ru.markkun.pixelfocus

import java.time.LocalDate
import java.time.LocalDateTime
import java.time.ZoneOffset
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertTrue
import org.junit.Test
import ru.markkun.pixelfocus.data.ActiveSession
import ru.markkun.pixelfocus.data.AppJson
import ru.markkun.pixelfocus.data.AuditExport
import ru.markkun.pixelfocus.data.AuditExportPeriod
import ru.markkun.pixelfocus.data.DailyWrapUp
import ru.markkun.pixelfocus.data.DailyWrapUpHelpers
import ru.markkun.pixelfocus.data.DailyWrapUpInput
import ru.markkun.pixelfocus.data.DailyWrapUpMutationFactory
import ru.markkun.pixelfocus.data.FocusMode
import ru.markkun.pixelfocus.data.FocusSession
import ru.markkun.pixelfocus.data.OffTimerLogEntry
import ru.markkun.pixelfocus.data.PublicSyncState
import ru.markkun.pixelfocus.data.StateReducer
import ru.markkun.pixelfocus.data.SyncedSettings
import ru.markkun.pixelfocus.data.createInitialSyncState

class DailyWrapUpTest {
    private val modes = listOf(
        FocusMode(
            id = "m-phys",
            name = "физика — задачи",
            icon = "flask",
            defaultTimerKind = "timer",
            defaultDurationMinutes = 50,
            workType = "active",
            physicsSubkind = "problems",
            order = 0,
            createdAt = "2026-12-01T00:00:00Z",
            updatedAt = "2026-12-01T00:00:00Z",
        ),
    )

    @Test
    fun `decodes legacy JSON without dailyWrapUps or reminder settings safely`() {
        val raw = """
            {
              "activeSession": null,
              "modes": [],
              "sessions": [],
              "distractionEvents": [],
              "settings": {
                "themeId": "new-year",
                "colorScheme": "light",
                "updatedAt": "2026-12-20T10:00:00Z"
              },
              "updatedAt": "2026-12-20T10:00:00Z"
            }
        """.trimIndent()

        val decoded = AppJson.decodeFromString<PublicSyncState>(raw)
        assertTrue(decoded.settings.dailyWrapUpEnabled)
        assertEquals("21:30", decoded.settings.dailyWrapUpTime)
        assertTrue(decoded.dailyWrapUps.isEmpty())
    }

    @Test
    fun `applies dailyWrapUp upsert with clamping and strips empty artifacts`() {
        val base = createInitialSyncState("2026-12-24T10:00:00Z").copy(modes = modes)
        val mut = DailyWrapUpMutationFactory.upsert(
            id = "m-1",
            timestamp = "2026-12-24T21:35:00Z",
            clientId = "android-1",
            input = DailyWrapUpInput(
                dateKey = "2026-12-24",
                dayOutcome = "partial",
                energyEvening = 2,
                blockers = listOf("none", "phone", "phone"),
                offTimerEntries = listOf(
                    OffTimerLogEntry("o1", "m-phys", "физика — задачи", "active", 1, "  2 задачи  "),
                    OffTimerLogEntry("o2", "m-phys", "физика — задачи", "active", 30, "   "),
                    OffTimerLogEntry("o3", "m-phys", "физика — задачи", "review", 300, "разбор В2"),
                ),
                mainResult = "  Сделал половину плана  ",
                nextDayFirstStep = "  Начать с №3  ",
            ),
        )
        val (next, applied) = StateReducer.applyMutation(base, mut)
        assertTrue(applied)
        val saved = next.dailyWrapUps["2026-12-24"]
        assertNotNull(saved)
        assertEquals(listOf("phone"), saved?.blockers)
        assertEquals(2, saved?.offTimerEntries?.size)
        assertEquals(5, saved?.offTimerEntries?.get(0)?.durationMin)
        assertEquals("2 задачи", saved?.offTimerEntries?.get(0)?.artifact)
        assertEquals(240, saved?.offTimerEntries?.get(1)?.durationMin)
        assertEquals("Сделал половину плана", saved?.mainResult)
        assertEquals("Начать с №3", saved?.nextDayFirstStep)
    }

    @Test
    fun `evaluates reminder eligibility correctly`() {
        val settings = SyncedSettings(dailyWrapUpEnabled = true, dailyWrapUpTime = "21:30")
        assertFalse(
            DailyWrapUpHelpers.shouldFireDailyWrapUpReminder(
                settings = settings,
                dailyWrapUps = emptyMap(),
                activeSession = null,
                now = LocalDateTime.of(2026, 12, 24, 21, 29),
            ),
        )
        assertTrue(
            DailyWrapUpHelpers.shouldFireDailyWrapUpReminder(
                settings = settings,
                dailyWrapUps = emptyMap(),
                activeSession = null,
                now = LocalDateTime.of(2026, 12, 24, 21, 30),
            ),
        )
        assertFalse(
            DailyWrapUpHelpers.shouldFireDailyWrapUpReminder(
                settings = settings,
                dailyWrapUps = mapOf(
                    "2026-12-24" to DailyWrapUp(
                        dateKey = "2026-12-24",
                        createdAt = "2026-12-24T21:00:00Z",
                        updatedAt = "2026-12-24T21:00:00Z",
                        dayOutcome = "done",
                        energyEvening = 3,
                        mainResult = "Ок",
                    ),
                ),
                activeSession = null,
                now = LocalDateTime.of(2026, 12, 24, 22, 0),
            ),
        )
        val runningFocus = ActiveSession(
            id = "a1",
            modeId = "m-phys",
            modeName = "физика — задачи",
            modeIcon = "flask",
            timerKind = "timer",
            targetDurationSec = 1500,
            status = "running",
            startedAt = "2026-12-24T21:10:00Z",
            lastResumedAt = "2026-12-24T21:10:00Z",
            accumulatedElapsedSec = 0,
            resistedDistractions = 0,
            snoozedDistractions = 0,
            phase = "focus",
        )
        assertFalse(
            DailyWrapUpHelpers.shouldFireDailyWrapUpReminder(
                settings = settings,
                dailyWrapUps = emptyMap(),
                activeSession = runningFocus,
                now = LocalDateTime.of(2026, 12, 24, 22, 0),
            ),
        )
    }

    @Test
    fun `includes wrap-up and off-timer tables in markdown audit export`() {
        val sess = FocusSession(
            id = "s1",
            modeId = "m-phys",
            modeName = "физика — задачи",
            modeIcon = "flask",
            timerKind = "timer",
            elapsedSec = 3600,
            status = "completed",
            startedAt = "2026-12-24T15:00:00Z",
            endedAt = "2026-12-24T16:00:00Z",
            resistedDistractions = 0,
            snoozedDistractions = 0,
            hadBrokenDistraction = false,
            workType = "active",
        )
        val wrapUps = mapOf(
            "2026-12-24" to DailyWrapUp(
                dateKey = "2026-12-24",
                createdAt = "2026-12-24T21:35:00Z",
                updatedAt = "2026-12-24T21:35:00Z",
                dayOutcome = "done",
                energyEvening = 2,
                blockers = listOf("fatigue"),
                offTimerEntries = listOf(
                    OffTimerLogEntry("o1", "m-phys", "физика — задачи", "active", 30, "2 задачи ЗФТШ"),
                ),
                mainResult = "Закрыл 5 задач",
                nextDayFirstStep = "Вариант В3",
            ),
        )
        val md = AuditExport.buildAuditMarkdownExport(
            sessions = listOf(sess),
            distractionEvents = emptyList(),
            modes = modes,
            resolveQueue = emptyList(),
            settings = SyncedSettings(),
            period = AuditExportPeriod.TODAY,
            dailyWrapUps = wrapUps,
            today = LocalDate.of(2026, 12, 24),
            zoneId = ZoneOffset.UTC,
            nowIso = "2026-12-24T22:00:00Z",
        )
        assertTrue(md.contains("## 7. Итоги дня и подходы вне таймера"))
        assertTrue(md.contains("Время вне таймера (по памяти)"))
        assertTrue(md.contains("1 ч 30 мин (90 мин)"))
        assertTrue(md.contains("2 задачи ЗФТШ"))
    }
}
