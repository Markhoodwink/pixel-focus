package ru.markkun.pixelfocus

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import ru.markkun.pixelfocus.data.ActiveSession
import ru.markkun.pixelfocus.data.CustomSoundTrack
import ru.markkun.pixelfocus.data.DistractionEvent
import ru.markkun.pixelfocus.data.FocusMode
import ru.markkun.pixelfocus.data.StateReducer
import ru.markkun.pixelfocus.data.SyncMutation
import ru.markkun.pixelfocus.data.SyncMutationFactory
import ru.markkun.pixelfocus.data.createInitialSyncState

class StateReducerTest {
    @Test
    fun `applies mode and session lifecycle idempotently`() {
        val initial = createInitialSyncState("2026-12-14T10:00:00Z")
        val mode = FocusMode(
            id = "mode-1",
            name = "Алгоритмы",
            icon = "code",
            defaultTimerKind = "timer",
            defaultDurationMinutes = 25,
            order = 0,
            createdAt = "2026-12-14T10:00:00Z",
            updatedAt = "2026-12-14T10:00:00Z",
        )
        val mCreate = SyncMutationFactory.modeCreate("mut-1", "2026-12-14T10:00:01Z", "android-1", mode)
        val (s1, applied1) = StateReducer.applyMutation(initial, mCreate)
        assertTrue(applied1)
        assertEquals(1, s1.modes.size)

        // Идемпотентный повтор
        val (s1Dup, appliedDup) = StateReducer.applyMutation(s1, mCreate)
        assertFalse(appliedDup)
        assertEquals(1, s1Dup.modes.size)

        val session = ActiveSession(
            id = "sess-1",
            modeId = "mode-1",
            modeName = "Алгоритмы",
            modeIcon = "code",
            timerKind = "timer",
            targetDurationSec = 1500,
            status = "running",
            startedAt = "2026-12-14T10:01:00Z",
            lastResumedAt = "2026-12-14T10:01:00Z",
            accumulatedElapsedSec = 0,
            resistedDistractions = 0,
            snoozedDistractions = 0,
        )
        val mStart = SyncMutationFactory.sessionStart("mut-2", "2026-12-14T10:01:00Z", "android-1", session)
        val (s2, _) = StateReducer.applyMutation(s1, mStart)
        assertNotNull(s2.activeSession)

        val evt = DistractionEvent(
            id = "evt-1",
            sessionId = "sess-1",
            ruleId = "android-tg",
            ruleLabel = "Telegram",
            processName = "org.telegram.messenger",
            windowTitle = "Telegram",
            action = "resisted",
            occurredAt = "2026-12-14T10:02:00Z",
        )
        val mEvt = SyncMutationFactory.distractionLog("mut-3", "2026-12-14T10:02:00Z", "android-1", evt)
        val (s3, _) = StateReducer.applyMutation(s2, mEvt)
        assertEquals(1, s3.activeSession?.resistedDistractions)

        val mFinish = SyncMutationFactory.sessionFinish(
            id = "mut-4",
            timestamp = "2026-12-14T10:26:00Z",
            clientId = "android-1",
            sessionId = "sess-1",
            endedAt = "2026-12-14T10:26:00Z",
            elapsedSec = 1500,
            status = "completed",
        )
        val (s4, _) = StateReducer.applyMutation(s3, mFinish)
        assertNull(s4.activeSession)
        assertEquals(1, s4.sessions.size)
        assertEquals("completed", s4.sessions[0].status)
        assertEquals(1, s4.sessions[0].resistedDistractions)
    }

    @Test
    fun `computes active elapsed and remaining seconds accurately`() {
        val session = ActiveSession(
            id = "s",
            modeId = "m",
            modeName = "Тест",
            modeIcon = "book",
            timerKind = "timer",
            targetDurationSec = 600,
            status = "running",
            startedAt = "2026-12-14T10:00:00Z",
            lastResumedAt = "2026-12-14T10:00:00Z",
            accumulatedElapsedSec = 60,
            resistedDistractions = 0,
            snoozedDistractions = 0,
        )
        val nowMs = java.time.Instant.parse("2026-12-14T10:01:30Z").toEpochMilli()
        assertEquals(150, StateReducer.computeActiveElapsedSec(session, nowMs))
        assertEquals(450, StateReducer.computeRemainingSec(session, nowMs))
    }

    @Test
    fun `ignores unknown legacy mascot mutations safely without altering state`() {
        val state = createInitialSyncState("2026-12-15T10:00:00Z")

        val legacyRename = SyncMutation(
            id = "legacy-ren-1",
            timestamp = "2026-12-15T12:10:00Z",
            clientId = "a1",
            type = "mascot:rename",
            payload = kotlinx.serialization.json.buildJsonObject {
                put("name", kotlinx.serialization.json.JsonPrimitive("Уголёк"))
            },
        )
        val legacyFeed = SyncMutation(
            id = "legacy-feed-1",
            timestamp = "2026-12-15T12:12:00Z",
            clientId = "a1",
            type = "mascot:feed",
            payload = kotlinx.serialization.json.buildJsonObject {
                put("fedAt", kotlinx.serialization.json.JsonPrimitive("2026-12-15T12:12:00Z"))
            },
        )

        val (nextState, appliedIds) = StateReducer.applyMutations(state, listOf(legacyRename, legacyFeed))
        assertTrue(appliedIds.isEmpty())
        assertEquals(state.updatedAt, nextState.updatedAt)
        assertEquals(state.sessions.size, nextState.sessions.size)
    }

    @Test
    fun `clamps daily goal & ambient settings and saves trimmed session notes`() {
        var state = createInitialSyncState("2026-12-16T10:00:00Z")
        assertEquals(120, state.settings.dailyGoalMinutes)
        assertEquals("off", state.settings.ambientSound)
        assertEquals(0.35, state.settings.ambientVolume, 0.001)

        state = StateReducer.applyMutation(
            state,
            SyncMutationFactory.settingsUpdate(
                id = "set-v060",
                timestamp = "2026-12-16T10:01:00Z",
                clientId = "a1",
                updatedAt = "2026-12-16T10:01:00Z",
                themeId = "midnight-aurora",
                dailyGoalMinutes = 999,
                ambientSound = "rain",
                ambientVolume = 1.6,
            ),
        ).first

        assertEquals("midnight-aurora", state.settings.themeId)
        assertEquals(720, state.settings.dailyGoalMinutes)
        assertEquals("rain", state.settings.ambientSound)
        assertEquals(1.0, state.settings.ambientVolume, 0.001)

        val sess = ActiveSession(
            id = "sess-note",
            modeId = "m1",
            modeName = "Физика",
            modeIcon = "flask",
            timerKind = "timer",
            targetDurationSec = 1500,
            status = "running",
            startedAt = "2026-12-16T10:02:00Z",
            lastResumedAt = "2026-12-16T10:02:00Z",
            accumulatedElapsedSec = 0,
            resistedDistractions = 0,
            snoozedDistractions = 0,
        )
        state = StateReducer.applyMutations(
            state,
            listOf(
                SyncMutationFactory.sessionStart("sn-1", "2026-12-16T10:02:00Z", "a1", sess),
                SyncMutationFactory.sessionFinish(
                    id = "sn-2",
                    timestamp = "2026-12-16T10:27:00Z",
                    clientId = "a1",
                    sessionId = "sess-note",
                    endedAt = "2026-12-16T10:27:00Z",
                    elapsedSec = 1500,
                    status = "completed",
                    note = "  Решил 8 задач по физике  ",
                ),
            ),
        ).first

        assertEquals("Решил 8 задач по физике", state.sessions[0].note)
    }

    @Test
    fun `adds, renames, and deletes custom sounds and resets active custom ambient sound`() {
        var state = createInitialSyncState("2026-12-16T12:00:00Z")
        val track = CustomSoundTrack(
            id = "forest-rain-1",
            name = "Ночной дождь",
            fileName = "rain.mp3",
            mimeType = "audio/mpeg",
            sizeBytes = 250_000L,
            createdAt = "2026-12-16T12:01:00Z",
        )

        state = StateReducer.applyMutations(
            state,
            listOf(
                SyncMutationFactory.soundAdd("sa-1", "2026-12-16T12:01:00Z", "a1", track),
                SyncMutationFactory.settingsUpdate(
                    id = "sa-2",
                    timestamp = "2026-12-16T12:02:00Z",
                    clientId = "a1",
                    updatedAt = "2026-12-16T12:02:00Z",
                    ambientSound = "custom:forest-rain-1",
                ),
            ),
        ).first

        assertEquals(1, state.customSounds.size)
        assertEquals("custom:forest-rain-1", state.settings.ambientSound)

        state = StateReducer.applyMutation(
            state,
            SyncMutationFactory.soundRename("sa-3", "2026-12-16T12:03:00Z", "a1", "forest-rain-1", "Гроза"),
        ).first
        assertEquals("Гроза", state.customSounds[0].name)

        state = StateReducer.applyMutation(
            state,
            SyncMutationFactory.soundDelete("sa-4", "2026-12-16T12:04:00Z", "a1", "forest-rain-1"),
        ).first
        assertTrue(state.customSounds.isEmpty())
        assertEquals("off", state.settings.ambientSound)
    }

    @Test
    fun `handles manual study cycle phase transitions and +5 min extend without duplicate session`() {
        var state = createInitialSyncState("2026-12-17T10:00:00Z")
        val mode = FocusMode(
            id = "m-cycle",
            name = "Физика",
            icon = "flask",
            defaultTimerKind = "timer",
            defaultDurationMinutes = 25,
            defaultProtocol = "pomodoro_25_5",
            order = 0,
            createdAt = "2026-12-17T10:00:00Z",
            updatedAt = "2026-12-17T10:00:00Z",
        )
        state = StateReducer.applyMutation(
            state,
            SyncMutationFactory.modeCreate("mc-1", "2026-12-17T10:00:01Z", "a1", mode),
        ).first

        val active = ActiveSession(
            id = "cycle-1",
            modeId = "m-cycle",
            modeName = "Физика",
            modeIcon = "flask",
            timerKind = "timer",
            targetDurationSec = 1500,
            status = "running",
            startedAt = "2026-12-17T10:01:00Z",
            lastResumedAt = "2026-12-17T10:01:00Z",
            accumulatedElapsedSec = 0,
            resistedDistractions = 0,
            snoozedDistractions = 0,
            protocol = "pomodoro_25_5",
            phase = "focus",
            roundIndex = 1,
            totalRounds = 4,
            phaseTargetSec = 1500,
            phaseStartedAt = "2026-12-17T10:01:00Z",
            phaseAccumulatedSec = 0,
            cycleGoal = "Глава 4",
            completedFocusRounds = 0,
        )
        state = StateReducer.applyMutation(
            state,
            SyncMutationFactory.sessionStart("cs-1", "2026-12-17T10:01:00Z", "a1", active),
        ).first

        // Focus hits 00:00 -> awaiting_break (never auto-starts break)
        state = StateReducer.applyMutation(
            state,
            SyncMutationFactory.sessionFocusComplete(
                id = "cs-2",
                timestamp = "2026-12-17T10:26:00Z",
                clientId = "a1",
                sessionId = "cycle-1",
                endedAt = "2026-12-17T10:26:00Z",
                elapsedSec = 1500,
                startBreakImmediately = false,
                breakDurationSec = 300,
            ),
        ).first
        assertEquals("awaiting_break", state.activeSession?.phase)
        assertEquals("paused", state.activeSession?.status)
        assertEquals(1, state.activeSession?.completedFocusRounds)
        assertEquals(1, state.sessions.size)
        assertEquals(1500, state.sessions[0].elapsedSec)

        // Extend focus +5 min from awaiting_break -> back to focus without duplicate session
        state = StateReducer.applyMutation(
            state,
            SyncMutationFactory.sessionExtendFocus(
                id = "cs-3",
                timestamp = "2026-12-17T10:26:10Z",
                clientId = "a1",
                sessionId = "cycle-1",
                extraSec = 300,
                extendedAt = "2026-12-17T10:26:10Z",
            ),
        ).first
        assertEquals("focus", state.activeSession?.phase)
        assertEquals("running", state.activeSession?.status)
        assertEquals(1800, state.activeSession?.targetDurationSec)

        // Complete extended focus -> upserts existing record cycle-1 instead of creating duplicate
        state = StateReducer.applyMutation(
            state,
            SyncMutationFactory.sessionFocusComplete(
                id = "cs-4",
                timestamp = "2026-12-17T10:31:10Z",
                clientId = "a1",
                sessionId = "cycle-1",
                endedAt = "2026-12-17T10:31:10Z",
                elapsedSec = 1800,
                startBreakImmediately = false,
                breakDurationSec = 300,
            ),
        ).first
        assertEquals(1, state.sessions.size)
        assertEquals("cycle-1", state.sessions[0].id)
        assertEquals(1800, state.sessions[0].elapsedSec)
        assertEquals(1, state.activeSession?.completedFocusRounds)

        // Start break manually, pause/resume break, extend break, complete break
        state = StateReducer.applyMutation(
            state,
            SyncMutationFactory.sessionStartBreak("cs-5", "2026-12-17T10:31:15Z", "a1", "cycle-1", "2026-12-17T10:31:15Z", 300),
        ).first
        assertEquals("break", state.activeSession?.phase)
        assertEquals("running", state.activeSession?.status)

        state = StateReducer.applyMutation(
            state,
            SyncMutationFactory.sessionPause("cs-6", "2026-12-17T10:32:15Z", "a1", "cycle-1", 60, "2026-12-17T10:32:15Z"),
        ).first
        assertEquals("paused", state.activeSession?.status)
        assertEquals(60, state.activeSession?.phaseAccumulatedSec)
        assertEquals(1800, state.activeSession?.accumulatedElapsedSec)

        state = StateReducer.applyMutation(
            state,
            SyncMutationFactory.sessionResume("cs-7", "2026-12-17T10:32:30Z", "a1", "cycle-1", "2026-12-17T10:32:30Z"),
        ).first
        assertEquals("running", state.activeSession?.status)

        state = StateReducer.applyMutation(
            state,
            SyncMutationFactory.sessionBreakComplete("cs-8", "2026-12-17T10:36:30Z", "a1", "cycle-1", "2026-12-17T10:36:30Z"),
        ).first
        assertEquals("awaiting_next_focus", state.activeSession?.phase)
        assertEquals("paused", state.activeSession?.status)

        // Start round 2 and finish early with note and focusQuality
        state = StateReducer.applyMutation(
            state,
            SyncMutationFactory.sessionStartNextRound("cs-9", "2026-12-17T10:37:00Z", "a1", "cycle-1", "2026-12-17T10:37:00Z", "Задачи"),
        ).first
        assertEquals("focus", state.activeSession?.phase)
        assertEquals(2, state.activeSession?.roundIndex)
        assertEquals("Задачи", state.activeSession?.cycleGoal)

        state = StateReducer.applyMutation(
            state,
            SyncMutationFactory.sessionFinish(
                id = "cs-10",
                timestamp = "2026-12-17T10:47:00Z",
                clientId = "a1",
                sessionId = "cycle-1",
                endedAt = "2026-12-17T10:47:00Z",
                elapsedSec = 600,
                status = "completed_early",
                note = "Успел половину",
                focusQuality = 3,
            ),
        ).first
        assertNull(state.activeSession)
        assertEquals(2, state.sessions.size)
        assertEquals("cycle-1-r2", state.sessions[0].id)
        assertEquals(3, state.sessions[0].focusQuality)
        assertEquals("Задачи", state.sessions[0].cycleGoal)
        assertEquals("Успел половину", state.sessions[0].note)
    }

    @Test
    fun `clamps dailyFatigueMinutes and normalizes customBreakIdeas while preserving omitted fields`() {
        var state = createInitialSyncState("2026-12-17T10:00:00Z")
        assertEquals(360, state.settings.dailyFatigueMinutes)
        assertTrue(state.settings.customBreakIdeas.isEmpty())

        val longIdea = "  ${"Б".repeat(100)}  "
        state = StateReducer.applyMutation(
            state,
            SyncMutationFactory.settingsUpdate(
                id = "fat-1",
                timestamp = "2026-12-17T10:05:00Z",
                clientId = "a1",
                updatedAt = "2026-12-17T10:05:00Z",
                dailyFatigueMinutes = 90,
                customBreakIdeas = listOf(
                    "  Выпить тёплого чая  ",
                    "выпить тёплого чая",
                    "   ",
                    longIdea,
                    "1",
                    "2",
                    "3",
                    "4",
                    "5",
                    "6",
                    "7",
                    "8",
                    "9",
                ),
            ),
        ).first

        assertEquals(180, state.settings.dailyFatigueMinutes)
        assertEquals(10, state.settings.customBreakIdeas.size)
        assertEquals("Выпить тёплого чая", state.settings.customBreakIdeas[0])
        assertEquals("Б".repeat(80), state.settings.customBreakIdeas[1])

        state = StateReducer.applyMutation(
            state,
            SyncMutationFactory.settingsUpdate(
                id = "fat-2",
                timestamp = "2026-12-17T10:06:00Z",
                clientId = "pc-1",
                updatedAt = "2026-12-17T10:06:00Z",
                dailyFatigueMinutes = 999,
            ),
        ).first

        assertEquals(720, state.settings.dailyFatigueMinutes)
        assertEquals(10, state.settings.customBreakIdeas.size)
    }
}
