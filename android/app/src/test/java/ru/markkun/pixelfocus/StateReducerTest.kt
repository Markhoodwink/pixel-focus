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
import ru.markkun.pixelfocus.data.StudyCycles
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

    @Test
    fun `handles overtime extension with early finish to break, exact elapsed time, zero duplicates, and next round reset`() {
        var state = createInitialSyncState("2026-12-17T13:00:00Z")
        val session = ActiveSession(
            id = "ov-1",
            modeId = "m1",
            modeName = "Физика",
            modeIcon = "flask",
            timerKind = "timer",
            targetDurationSec = 1500,
            status = "running",
            startedAt = "2026-12-17T13:00:00Z",
            lastResumedAt = "2026-12-17T13:00:00Z",
            accumulatedElapsedSec = 0,
            resistedDistractions = 0,
            snoozedDistractions = 0,
            protocol = "pomodoro_25_5",
            phase = "focus",
            roundIndex = 1,
            totalRounds = 4,
            phaseTargetSec = 1500,
            phaseStartedAt = "2026-12-17T13:00:00Z",
            phaseAccumulatedSec = 0,
            completedFocusRounds = 0,
            overtimeAddedSec = 0,
            lastSavedRoundSessionId = null,
        )
        state = StateReducer.applyMutation(
            state,
            SyncMutationFactory.sessionStart("ov-s1", "2026-12-17T13:00:00Z", "a1", session),
        ).first

        // 1. 25/5 completes -> awaiting_break, 1500s saved
        state = StateReducer.applyMutation(
            state,
            SyncMutationFactory.sessionFocusComplete(
                id = "ov-fc1",
                timestamp = "2026-12-17T13:25:00Z",
                clientId = "a1",
                sessionId = "ov-1",
                endedAt = "2026-12-17T13:25:00Z",
                elapsedSec = 1500,
                startBreakImmediately = false,
                breakDurationSec = 300,
            ),
        ).first
        assertEquals("awaiting_break", state.activeSession?.phase)
        assertEquals("ov-1", state.activeSession?.lastSavedRoundSessionId)
        assertEquals(1, state.sessions.size)
        assertEquals(1500, state.sessions[0].elapsedSec)

        // 2. Extend +5 min -> overtimeAddedSec = 300, phase = focus
        state = StateReducer.applyMutation(
            state,
            SyncMutationFactory.sessionExtendFocus(
                id = "ov-ext1",
                timestamp = "2026-12-17T13:25:05Z",
                clientId = "a1",
                sessionId = "ov-1",
                extraSec = 300,
                extendedAt = "2026-12-17T13:25:05Z",
            ),
        ).first
        assertEquals("focus", state.activeSession?.phase)
        assertEquals("running", state.activeSession?.status)
        assertEquals(300, state.activeSession?.overtimeAddedSec)
        assertTrue(StudyCycles.isFocusOvertime(state.activeSession))

        // 3. 2 min pass (1620s total) -> finishFocusToBreak -> 1 session with 1620s, break running (300s)
        state = StateReducer.applyMutation(
            state,
            SyncMutationFactory.sessionFinishFocusToBreak(
                id = "ov-ftb1",
                timestamp = "2026-12-17T13:27:05Z",
                clientId = "a1",
                sessionId = "ov-1",
                endedAt = "2026-12-17T13:27:05Z",
                elapsedSec = 1620,
                breakDurationSec = 300,
            ),
        ).first
        assertEquals(1, state.sessions.size)
        assertEquals("ov-1", state.sessions[0].id)
        assertEquals(1620, state.sessions[0].elapsedSec)
        assertEquals("completed", state.sessions[0].status)
        assertEquals("break", state.activeSession?.phase)
        assertEquals("running", state.activeSession?.status)
        assertEquals(300, state.activeSession?.phaseTargetSec)
        assertFalse(StudyCycles.isFocusShieldActive(state.activeSession))

        // 4. Break completes -> startNextRound resets overtimeAddedSec and lastSavedRoundSessionId
        state = StateReducer.applyMutation(
            state,
            SyncMutationFactory.sessionBreakComplete("ov-bc1", "2026-12-17T13:32:05Z", "a1", "ov-1", "2026-12-17T13:32:05Z"),
        ).first
        state = StateReducer.applyMutation(
            state,
            SyncMutationFactory.sessionStartNextRound("ov-nr1", "2026-12-17T13:32:10Z", "a1", "ov-1", "2026-12-17T13:32:10Z"),
        ).first
        assertEquals(2, state.activeSession?.roundIndex)
        assertEquals(0, state.activeSession?.overtimeAddedSec)
        assertNull(state.activeSession?.lastSavedRoundSessionId)
        assertFalse(StudyCycles.isFocusOvertime(state.activeSession))
    }

    @Test
    fun `handles mid-focus extend with early finish to break and full overtime completion without duplicates`() {
        // Mid-focus extend + early finish to break
        var mid = createInitialSyncState("2026-12-17T14:00:00Z")
        val sMid = ActiveSession(
            id = "mf-1",
            modeId = "m1",
            modeName = "Код",
            modeIcon = "code",
            timerKind = "timer",
            targetDurationSec = 1500,
            status = "running",
            startedAt = "2026-12-17T14:00:00Z",
            lastResumedAt = "2026-12-17T14:00:00Z",
            accumulatedElapsedSec = 0,
            resistedDistractions = 0,
            snoozedDistractions = 0,
            protocol = "pomodoro_25_5",
            phase = "focus",
            roundIndex = 1,
            totalRounds = 4,
            phaseTargetSec = 1500,
        )
        mid = StateReducer.applyMutations(
            mid,
            listOf(
                SyncMutationFactory.sessionStart("mf-s", "2026-12-17T14:00:00Z", "a1", sMid),
                SyncMutationFactory.sessionExtendFocus("mf-e", "2026-12-17T14:10:00Z", "a1", "mf-1", 300, "2026-12-17T14:10:00Z"),
                SyncMutationFactory.sessionFinishFocusToBreak("mf-f", "2026-12-17T14:22:00Z", "a1", "mf-1", "2026-12-17T14:22:00Z", 1320, 300),
            ),
        ).first
        assertEquals(1, mid.sessions.size)
        assertEquals(1320, mid.sessions[0].elapsedSec)
        assertEquals("completed_early", mid.sessions[0].status)
        assertEquals("break", mid.activeSession?.phase)
        assertEquals("running", mid.activeSession?.status)

        // Full overtime runs out to 00:00 -> updates same session to 1800s, then session:finish updates to 1920s
        var full = createInitialSyncState("2026-12-17T15:00:00Z")
        full = StateReducer.applyMutations(
            full,
            listOf(
                SyncMutationFactory.sessionStart("fo-s", "2026-12-17T15:00:00Z", "a1", sMid.copy(id = "fo-1", startedAt = "2026-12-17T15:00:00Z", lastResumedAt = "2026-12-17T15:00:00Z")),
                SyncMutationFactory.sessionFocusComplete("fo-fc1", "2026-12-17T15:25:00Z", "a1", "fo-1", "2026-12-17T15:25:00Z", 1500, false, 300),
                SyncMutationFactory.sessionExtendFocus("fo-e1", "2026-12-17T15:25:05Z", "a1", "fo-1", 300, "2026-12-17T15:25:05Z"),
                SyncMutationFactory.sessionFocusComplete("fo-fc2", "2026-12-17T15:30:05Z", "a1", "fo-1", "2026-12-17T15:30:05Z", 1800, false, 300),
            ),
        ).first
        assertEquals(1, full.sessions.size)
        assertEquals(1800, full.sessions[0].elapsedSec)
        assertEquals("awaiting_break", full.activeSession?.phase)

        full = StateReducer.applyMutations(
            full,
            listOf(
                SyncMutationFactory.sessionExtendFocus("fo-e2", "2026-12-17T15:30:10Z", "a1", "fo-1", 300, "2026-12-17T15:30:10Z"),
                SyncMutationFactory.sessionFinish("fo-fin", "2026-12-17T15:32:10Z", "a1", "fo-1", "2026-12-17T15:32:10Z", 1920, "completed_early", focusQuality = 3),
            ),
        ).first
        assertNull(full.activeSession)
        assertEquals(1, full.sessions.size)
        assertEquals(1920, full.sessions[0].elapsedSec)
        assertEquals("completed", full.sessions[0].status)
        assertEquals(3, full.sessions[0].focusQuality)
    }

    @Test
    fun `handles standalone break timer clamping, pause resume, zero focus sessions on end, and session updateNote`() {
        var state = createInitialSyncState("2026-12-19T10:00:00Z")

        // Valid 10-min standalone break
        state = StateReducer.applyMutation(
            state,
            SyncMutationFactory.sessionStartStandaloneBreak(
                id = "sb-1",
                timestamp = "2026-12-19T10:00:00Z",
                clientId = "a1",
                durationSec = 600,
                sessionId = "sb-sess-1",
            ),
        ).first
        assertEquals(true, state.activeSession?.isStandaloneBreak)
        assertEquals("break", state.activeSession?.phase)
        assertEquals("running", state.activeSession?.status)
        assertEquals(600, state.activeSession?.phaseTargetSec)
        assertEquals(0, state.activeSession?.roundIndex)
        assertEquals(0, state.activeSession?.totalRounds)
        assertFalse(StudyCycles.isFocusShieldActive(state.activeSession))

        // Pause & resume
        state = StateReducer.applyMutation(
            state,
            SyncMutationFactory.sessionPause("sb-p", "2026-12-19T10:02:00Z", "a1", "sb-sess-1", 120, "2026-12-19T10:02:00Z"),
        ).first
        assertEquals("paused", state.activeSession?.status)
        assertEquals(120, state.activeSession?.phaseAccumulatedSec)

        state = StateReducer.applyMutation(
            state,
            SyncMutationFactory.sessionResume("sb-r", "2026-12-19T10:03:00Z", "a1", "sb-sess-1", "2026-12-19T10:03:00Z"),
        ).first
        assertEquals("running", state.activeSession?.status)

        // Natural breakComplete -> idle with 0 sessions
        state = StateReducer.applyMutation(
            state,
            SyncMutationFactory.sessionBreakComplete("sb-done", "2026-12-19T10:11:00Z", "a1", "sb-sess-1", "2026-12-19T10:11:00Z"),
        ).first
        assertNull(state.activeSession)
        assertEquals(0, state.sessions.size)

        // Clamp min (15s -> 60s) and early finish -> 0 sessions
        state = StateReducer.applyMutation(
            state,
            SyncMutationFactory.sessionStartStandaloneBreak("sb-min", "2026-12-19T10:20:00Z", "a1", 15, sessionId = "sb-min-id"),
        ).first
        assertEquals(60, state.activeSession?.phaseTargetSec)
        state = StateReducer.applyMutation(
            state,
            SyncMutationFactory.sessionFinish("sb-min-fin", "2026-12-19T10:20:20Z", "a1", "sb-min-id", "2026-12-19T10:20:20Z", 20, "completed"),
        ).first
        assertNull(state.activeSession)
        assertEquals(0, state.sessions.size)

        // Clamp max (99999s -> 7200s) and skipBreak -> 0 sessions
        state = StateReducer.applyMutation(
            state,
            SyncMutationFactory.sessionStartStandaloneBreak("sb-max", "2026-12-19T10:30:00Z", "a1", 99999, sessionId = "sb-max-id"),
        ).first
        assertEquals(7200, state.activeSession?.phaseTargetSec)
        state = StateReducer.applyMutation(
            state,
            SyncMutationFactory.sessionSkipBreak("sb-max-skip", "2026-12-19T10:35:00Z", "a1", "sb-max-id"),
        ).first
        assertNull(state.activeSession)
        assertEquals(0, state.sessions.size)

        // session:updateNote updates completed session in place
        val focusSess = ActiveSession(
            id = "note-1",
            modeId = "m1",
            modeName = "Матан",
            modeIcon = "book",
            timerKind = "timer",
            targetDurationSec = 1500,
            status = "running",
            startedAt = "2026-12-19T11:00:00Z",
            lastResumedAt = "2026-12-19T11:00:00Z",
            accumulatedElapsedSec = 0,
            resistedDistractions = 0,
            snoozedDistractions = 0,
        )
        state = StateReducer.applyMutations(
            state,
            listOf(
                SyncMutationFactory.sessionStart("un-1", "2026-12-19T11:00:00Z", "a1", focusSess),
                SyncMutationFactory.sessionFinish("un-2", "2026-12-19T11:25:00Z", "a1", "note-1", "2026-12-19T11:25:00Z", 1500, "completed"),
                SyncMutationFactory.sessionUpdateNote("un-3", "2026-12-19T11:25:10Z", "a1", "note-1", "  Разобрал ряды  "),
            ),
        ).first
        assertEquals(1, state.sessions.size)
        assertEquals("Разобрал ряды", state.sessions[0].note)
    }
}
