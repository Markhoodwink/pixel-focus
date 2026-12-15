package ru.markkun.pixelfocus

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import ru.markkun.pixelfocus.data.DistractionEvent
import ru.markkun.pixelfocus.data.FocusSession
import ru.markkun.pixelfocus.data.MascotDialogueCategory
import ru.markkun.pixelfocus.data.MascotDialogues
import ru.markkun.pixelfocus.data.MascotProgression
import ru.markkun.pixelfocus.data.createInitialSyncState
import ru.markkun.pixelfocus.data.toPublicSyncState

class MascotProgressionTest {
    private fun makeSession(
        id: String,
        elapsedSec: Int,
        endedAt: String,
        status: String = "completed",
    ): FocusSession = FocusSession(
        id = id,
        modeId = "m1",
        modeName = "Матан",
        modeIcon = "book",
        timerKind = "timer",
        targetDurationSec = elapsedSec,
        elapsedSec = elapsedSec,
        status = status,
        startedAt = endedAt,
        endedAt = endedAt,
        resistedDistractions = 0,
        snoozedDistractions = 0,
        hadBrokenDistraction = status == "broken",
    )

    private fun makeResistedEvent(id: String, occurredAt: String): DistractionEvent = DistractionEvent(
        id = id,
        sessionId = "s1",
        ruleId = "r-tg",
        ruleLabel = "Telegram",
        processName = "org.telegram.messenger",
        windowTitle = "Telegram",
        action = "resisted",
        occurredAt = occurredAt,
    )

    @Test
    fun `computes all 6 evolution stages monotonically and never regresses`() {
        assertEquals(6, MascotProgression.MASCOT_STAGES.size)
        assertEquals("spark", MascotProgression.computeMascotStage(0).stage.id)
        assertEquals("spark", MascotProgression.computeMascotStage(3599).stage.id)
        assertEquals("ember", MascotProgression.computeMascotStage(3600).stage.id)
        assertEquals("torch", MascotProgression.computeMascotStage(5 * 3600).stage.id)
        assertEquals("campfire", MascotProgression.computeMascotStage(15 * 3600).stage.id)
        assertEquals("keeper", MascotProgression.computeMascotStage(40 * 3600).stage.id)
        assertEquals("solar_spirit", MascotProgression.computeMascotStage(100 * 3600).stage.id)

        val oldState = createInitialSyncState("2026-12-15T10:00:00Z").copy(
            sessions = listOf(makeSession("old-1", 15 * 3600, "2026-11-01T10:00:00Z")),
        ).toPublicSyncState()
        val progress = MascotProgression.computeMascotProgress(oldState)
        assertEquals("campfire", progress.stage.id)
        assertTrue(progress.unlocks.colors["emerald"] == true)
        assertTrue(progress.unlocks.accessories["headphones"] == true)
    }

    @Test
    fun `computes 3 in-session heat tiers cleanly`() {
        assertEquals("warmup", MascotProgression.computeMascotHeatTier(0).id)
        assertEquals("warmup", MascotProgression.computeMascotHeatTier(899).id)
        assertEquals("steady", MascotProgression.computeMascotHeatTier(900).id)
        assertEquals("steady", MascotProgression.computeMascotHeatTier(2699).id)
        assertEquals("hyperfocus", MascotProgression.computeMascotHeatTier(2700).id)
        assertEquals("Гиперфокус", MascotProgression.computeMascotHeatTier(5400).label)
    }

    @Test
    fun `unlocks all 5 flame colors and 6 accessories accurately`() {
        assertEquals(5, MascotProgression.MASCOT_FLAME_COLORS.size)
        assertEquals(6, MascotProgression.MASCOT_ACCESSORIES.size)

        val emptyUnlocks = MascotProgression.computeMascotUnlocks(emptyList(), emptyList())
        assertTrue(emptyUnlocks.colors["classic"] == true)
        assertFalse(emptyUnlocks.colors["ice"] == true)
        assertTrue(emptyUnlocks.accessories["none"] == true)
        assertFalse(emptyUnlocks.accessories["scarf"] == true)

        val sessions = listOf(
            makeSession("s1", 900, "2026-12-01T10:00:00Z"),
            makeSession("s2", 2700, "2026-12-02T10:00:00Z"),
            makeSession("s3", 3600, "2026-12-03T10:00:00Z"),
            makeSession("s4", 4 * 3600, "2026-12-04T10:00:00Z"),
            makeSession("s5", 1800, "2026-12-05T10:00:00Z"),
            makeSession("s6", 1800, "2026-12-06T10:00:00Z"),
            makeSession("s7", 1800, "2026-12-07T10:00:00Z"),
        )
        val events = List(15) { idx -> makeResistedEvent("e-$idx", "2026-12-01T10:00:00Z") }

        val fullUnlocks = MascotProgression.computeMascotUnlocks(sessions, events)
        assertTrue(fullUnlocks.colors.values.all { it })
        assertTrue(fullUnlocks.accessories.values.all { it })
    }

    @Test
    fun `selects sarcastic Russian dialogues and time-of-day categories`() {
        assertEquals(MascotDialogueCategory.NIGHT_TIME, MascotDialogues.getTimeOfDayCategory(23))
        assertEquals(MascotDialogueCategory.MORNING, MascotDialogues.getTimeOfDayCategory(7))
        assertEquals(MascotDialogueCategory.IDLE, MascotDialogues.getTimeOfDayCategory(14))

        assertTrue(MascotDialogues.pickMascotDialogue(MascotDialogueCategory.POKE_SPAM, 0).contains("кликер", ignoreCase = true))
        assertTrue(MascotDialogues.pickDistractionDialogue("Telegram", "org.telegram.messenger", "Telegram", 0).contains("телег", ignoreCase = true))
        assertTrue(MascotDialogues.pickDistractionDialogue("YouTube", "com.google.android.youtube", "YouTube", 0).contains("5 минут", ignoreCase = true))
        assertTrue(MascotDialogues.pickDistractionDialogue("ВКонтакте", "com.vkontakte.android", "VK", 0).contains("ВКонтакте", ignoreCase = true))
        assertTrue(MascotDialogues.pickDistractionDialogue("Discord", "com.discord", "Discord", 0).contains("таймера", ignoreCase = true))
        assertTrue(MascotDialogues.pickDistractionDialogue("Reddit", "com.reddit.frontpage", "Reddit", 2).contains("Reddit"))
    }
}
