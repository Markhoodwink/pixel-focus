package ru.markkun.pixelfocus

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import ru.markkun.pixelfocus.data.ActiveSession
import ru.markkun.pixelfocus.data.AppJson
import ru.markkun.pixelfocus.data.FocusMode
import ru.markkun.pixelfocus.data.OlympiadHelpers
import ru.markkun.pixelfocus.data.OlympiadMeta
import ru.markkun.pixelfocus.data.OlympiadMutationFactory
import ru.markkun.pixelfocus.data.PublicSyncState
import ru.markkun.pixelfocus.data.SessionProblemEntry
import ru.markkun.pixelfocus.data.SessionReviewInput
import ru.markkun.pixelfocus.data.StateReducer
import ru.markkun.pixelfocus.data.SyncMutationFactory
import ru.markkun.pixelfocus.data.createInitialSyncState

class OlympiadReducerTest {
    @Test
    fun `infers workType from explicit field, subkind, and Russian names`() {
        assertEquals("passive", OlympiadHelpers.inferWorkType("passive", null, "Любой"))
        assertEquals("review", OlympiadHelpers.inferWorkType(null, "review", "физика"))
        assertEquals("review", OlympiadHelpers.inferWorkType(null, null, "Разбор ошибок"))
        assertEquals("passive", OlympiadHelpers.inferWorkType(null, null, "Веб по физике"))
        assertEquals("active", OlympiadHelpers.inferWorkType(null, null, "Математика"))
    }

    @Test
    fun `session updateReview clears draft, enqueues problems without duplicates, and handles retries`() {
        var state = createInitialSyncState("2026-12-22T10:00:00Z")
        val mode = FocusMode(
            id = "m-var",
            name = "физика — вариант",
            icon = "target",
            defaultTimerKind = "timer",
            defaultDurationMinutes = 90,
            workType = "active",
            physicsSubkind = "variant",
            perProblemEnabled = true,
            order = 0,
            createdAt = "2026-12-22T10:00:00Z",
            updatedAt = "2026-12-22T10:00:00Z",
        )
        state = StateReducer.applyMutation(
            state,
            SyncMutationFactory.modeCreate("c1", "2026-12-22T10:00:00Z", "a", mode),
        ).first
        state = StateReducer.applyMutation(
            state,
            SyncMutationFactory.sessionStart(
                "c2",
                "2026-12-22T10:01:00Z",
                "a",
                ActiveSession(
                    id = "s-var-1",
                    modeId = mode.id,
                    modeName = mode.name,
                    modeIcon = mode.icon,
                    timerKind = "timer",
                    targetDurationSec = 5400,
                    status = "running",
                    startedAt = "2026-12-22T10:01:00Z",
                    lastResumedAt = "2026-12-22T10:01:00Z",
                    accumulatedElapsedSec = 0,
                    resistedDistractions = 0,
                    snoozedDistractions = 0,
                    workType = "active",
                ),
            ),
        ).first
        state = StateReducer.applyMutation(
            state,
            SyncMutationFactory.sessionFinish("c3", "2026-12-22T11:31:00Z", "a", "s-var-1", "2026-12-22T11:31:00Z", 5400, "completed"),
        ).first

        assertEquals(true, state.sessions.first().isDraft)

        val review = SessionReviewInput(
            olympiadMeta = OlympiadMeta("Физтех", "2025 закл", "В2"),
            checkFormat = "criteria",
            focusQuality = 3,
            fatigueAfter = 2,
            breakContext = "light_move",
            nextStep = "Повторить динамику",
            problems = listOf(
                SessionProblemEntry("p1", "1", "solved_clean", check30sPassed = true, addToResolveQueue = false),
                SessionProblemEntry("p2", "2", "unsolved", score = 2.0, maxScore = 10.0, errorTags = listOf("sign_transfer"), addToResolveQueue = true, resolveDelayDays = 7),
            ),
            isDraft = false,
        )

        state = StateReducer.applyMutation(
            state,
            OlympiadMutationFactory.sessionUpdateReview("c4", "2026-12-22T11:32:00Z", "a", "s-var-1", review),
        ).first
        assertEquals(false, state.sessions.first().isDraft)
        assertEquals(1, state.resolveQueue.size)

        // Duplicate save keeps size = 1
        state = StateReducer.applyMutation(
            state,
            OlympiadMutationFactory.sessionUpdateReview("c5", "2026-12-22T11:33:00Z", "a", "s-var-1", review),
        ).first
        assertEquals(1, state.resolveQueue.size)
        val itemId = state.resolveQueue.first().id

        // Failed attempt stays pending and shifts dueAt +7 days
        state = StateReducer.applyMutation(
            state,
            OlympiadMutationFactory.resolveQueueAttempt("c6", "2026-12-29T12:00:00Z", "a", itemId, "failed", 7),
        ).first
        assertEquals("pending", state.resolveQueue.first().status)
        assertTrue(state.resolveQueue.first().dueAt.startsWith("2027-01-05"))

        // Solved self marks resolved
        state = StateReducer.applyMutation(
            state,
            OlympiadMutationFactory.resolveQueueAttempt("c7", "2027-01-05T12:00:00Z", "a", itemId, "solved_self", 7),
        ).first
        assertEquals("resolved", state.resolveQueue.first().status)
        assertEquals(2, state.resolveQueue.first().attempts.size)
    }

    @Test
    fun `decodes legacy PublicSyncState JSON without resolveQueue or workType`() {
        val raw = """
            {
              "activeSession": null,
              "modes": [
                {
                  "id": "m1",
                  "name": "Физика",
                  "icon": "flask",
                  "defaultTimerKind": "timer",
                  "defaultDurationMinutes": 45,
                  "order": 0,
                  "createdAt": "2026-12-15T09:00:00Z",
                  "updatedAt": "2026-12-15T09:00:00Z"
                }
              ],
              "sessions": [],
              "distractionEvents": [],
              "updatedAt": "2026-12-15T09:00:00Z"
            }
        """.trimIndent()
        val decoded = AppJson.decodeFromString<PublicSyncState>(raw)
        assertTrue(decoded.resolveQueue.isEmpty())
        assertFalse(decoded.modes.first().workType == "passive")
        assertEquals("active", OlympiadHelpers.inferWorkType(decoded.modes.first()))
    }
}
