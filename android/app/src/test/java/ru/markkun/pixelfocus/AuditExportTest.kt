package ru.markkun.pixelfocus

import java.time.LocalDate
import java.time.ZoneOffset
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import ru.markkun.pixelfocus.data.AuditExport
import ru.markkun.pixelfocus.data.AuditExportPeriod
import ru.markkun.pixelfocus.data.DistractionEvent
import ru.markkun.pixelfocus.data.FocusMode
import ru.markkun.pixelfocus.data.FocusSession
import ru.markkun.pixelfocus.data.OlympiadMeta
import ru.markkun.pixelfocus.data.SessionProblemEntry
import ru.markkun.pixelfocus.data.SyncedSettings

class AuditExportTest {
    private val modes = listOf(
        FocusMode("m-var", "физика — вариант", "target", "timer", 90, workType = "active", physicsSubkind = "variant", perProblemEnabled = true, order = 0, createdAt = "2026-12-01T00:00:00Z", updatedAt = "2026-12-01T00:00:00Z"),
    )

    @Test
    fun `generates factual 6-section markdown audit with zero algorithmic praise`() {
        val s1 = FocusSession(
            id = "s1",
            modeId = "m-var",
            modeName = "физика — вариант",
            modeIcon = "target",
            timerKind = "timer",
            targetDurationSec = 5400,
            elapsedSec = 5400,
            status = "completed",
            startedAt = "2026-12-21T10:00:00Z",
            endedAt = "2026-12-21T11:30:00Z",
            resistedDistractions = 1,
            snoozedDistractions = 0,
            hadBrokenDistraction = false,
            workType = "active",
            olympiadMeta = OlympiadMeta("Физтех", "2025 закл", "В2"),
            checkFormat = "criteria",
            focusQuality = 3,
            problems = listOf(
                SessionProblemEntry("p1", "4", "unsolved", 2.0, 10.0, listOf("sign_transfer"), false, true, 7, "Знак в импульсе"),
            ),
        )
        val events = listOf(
            DistractionEvent("fp", "s1", "yt", "YouTube", "com.google.android.youtube", "Lofi", "false_positive_music", "2026-12-21T10:05:00Z", "false_positive_music"),
        )
        val md = AuditExport.buildAuditMarkdownExport(
            sessions = listOf(s1),
            distractionEvents = events,
            modes = modes,
            resolveQueue = emptyList(),
            settings = SyncedSettings(weekdayGoalMin = 120, weekendGoalMin = 240),
            period = AuditExportPeriod.DAYS_7,
            today = LocalDate.of(2026, 12, 22),
            zoneId = ZoneOffset.UTC,
            nowIso = "2026-12-22T18:00:00Z",
        )
        assertTrue(md.contains("## 1. Сводка периода и динамика"))
        assertTrue(md.contains("## 2. Продуктивность по времени суток"))
        assertTrue(md.contains("## 3. Отвлечения (без белого списка музыки)"))
        assertTrue(md.contains("## 4. Варианты и задачи за период"))
        assertTrue(md.contains("## 5. Срез ошибок и очередь перерешивания"))
        assertTrue(md.contains("## 6. Сырой журнал сессий"))
        assertTrue(md.contains("false_positive_music): 1."))
        assertFalse(md.contains("Выводы алгоритма"))
        assertFalse(md.contains("так держать"))
    }

    @Test
    fun `notebook export includes only items after lastNotebookExportAt`() {
        val oldSess = FocusSession(
            id = "s-old", modeId = "m-var", modeName = "физика", modeIcon = "target", timerKind = "timer",
            elapsedSec = 3600, status = "completed", startedAt = "2026-12-10T09:00:00Z", endedAt = "2026-12-10T10:00:00Z",
            resistedDistractions = 0, snoozedDistractions = 0, hadBrokenDistraction = false,
            olympiadMeta = OlympiadMeta("Росатом", "2024"),
            problems = listOf(SessionProblemEntry("p-old", "1", "unsolved", note = "Старая")),
        )
        val newSess = FocusSession(
            id = "s-new", modeId = "m-var", modeName = "физика", modeIcon = "target", timerKind = "timer",
            elapsedSec = 3600, status = "completed", startedAt = "2026-12-22T09:00:00Z", endedAt = "2026-12-22T10:00:00Z",
            resistedDistractions = 0, snoozedDistractions = 0, hadBrokenDistraction = false,
            olympiadMeta = OlympiadMeta("Физтех", "2025"),
            problems = listOf(SessionProblemEntry("p-new", "3", "self_fixed", errorTags = listOf("arithmetic_x2"), check30sPassed = true, note = "Двойка")),
        )
        val res = AuditExport.buildNotebookExport(
            sessions = listOf(oldSess, newSess),
            resolveQueue = emptyList(),
            lastNotebookExportAt = "2026-12-15T00:00:00Z",
            zoneId = ZoneOffset.UTC,
        )
        assertEquals(1, res.count)
        assertTrue(res.text.contains("2026-12-22 | Физтех 2025 | №3 | Сам испр. | Ошибки: Арифметика / ×2 | Чек 30с: да | Заметка: Двойка"))
        assertFalse(res.text.contains("Старая"))
    }
}
