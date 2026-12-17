package ru.markkun.pixelfocus

import java.time.LocalDate
import java.time.ZoneOffset
import kotlinx.serialization.json.jsonArray
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import ru.markkun.pixelfocus.data.AppJson
import ru.markkun.pixelfocus.data.DistractionEvent
import ru.markkun.pixelfocus.data.ExportPeriod
import ru.markkun.pixelfocus.data.FocusMode
import ru.markkun.pixelfocus.data.FocusSession
import ru.markkun.pixelfocus.data.StatsExporter

class StatsExporterTest {
    private val modes = listOf(
        FocusMode(
            id = "m1",
            name = "Матан",
            icon = "flask",
            defaultTimerKind = "timer",
            defaultDurationMinutes = 45,
            order = 0,
            createdAt = "2026-11-01T10:00:00Z",
            updatedAt = "2026-11-01T10:00:00Z",
        ),
        FocusMode(
            id = "m2",
            name = "Код",
            icon = "code",
            defaultTimerKind = "timer",
            defaultDurationMinutes = 60,
            order = 1,
            createdAt = "2026-11-01T10:00:00Z",
            updatedAt = "2026-11-01T10:00:00Z",
        ),
    )

    private val sessions = listOf(
        FocusSession(
            id = "s1",
            modeId = "m1",
            modeName = "Матан",
            modeIcon = "flask",
            timerKind = "timer",
            targetDurationSec = 3600,
            elapsedSec = 3600,
            status = "completed",
            startedAt = "2026-12-16T09:15:00Z",
            endedAt = "2026-12-16T10:15:00Z",
            resistedDistractions = 1,
            snoozedDistractions = 0,
            hadBrokenDistraction = false,
            note = "Интегралы | Ряды",
        ),
        FocusSession(
            id = "s2",
            modeId = "m2",
            modeName = "Код",
            modeIcon = "code",
            timerKind = "timer",
            targetDurationSec = 1800,
            elapsedSec = 1800,
            status = "broken",
            startedAt = "2026-12-12T20:15:00Z",
            endedAt = "2026-12-12T20:45:00Z",
            resistedDistractions = 0,
            snoozedDistractions = 1,
            hadBrokenDistraction = true,
        ),
        FocusSession(
            id = "s-old-20d",
            modeId = "m2",
            modeName = "Код",
            modeIcon = "code",
            timerKind = "timer",
            targetDurationSec = 2700,
            elapsedSec = 2700,
            status = "completed",
            startedAt = "2026-11-25T14:15:00Z",
            endedAt = "2026-11-25T15:00:00Z",
            resistedDistractions = 0,
            snoozedDistractions = 0,
            hadBrokenDistraction = false,
        ),
    )

    private val events = listOf(
        DistractionEvent("e1", "s1", "r1", "Telegram", "tg", "Telegram", "resisted", "2026-12-16T09:30:00Z"),
        DistractionEvent("e2", "s2", "r2", "YouTube", "yt", "YouTube", "broken", "2026-12-12T20:40:00Z"),
    )

    @Test
    fun `builds Russian AI markdown report filtered by period`() {
        val today = LocalDate.of(2026, 12, 16)
        val md7 = StatsExporter.buildAiMarkdownReport(
            sessions = sessions,
            distractionEvents = events,
            modes = modes,
            dailyGoalMinutes = 60,
            period = ExportPeriod.DAYS_7,
            today = today,
            zoneId = ZoneOffset.UTC,
            nowIso = "2026-12-16T18:00:00Z",
        )

        assertTrue(md7.contains("Проанализируй мою статистику учёбы и фокуса из PixelFocus за период «7 дней»"))
        assertTrue(md7.contains("## Выводы алгоритма"))
        assertTrue(md7.contains("## Разбивка по предметам / режимам"))
        assertTrue(md7.contains("## Продуктивность по времени суток"))
        assertTrue(md7.contains("## Активность по дням недели"))
        assertTrue(md7.contains("## Главные источники отвлечений"))
        assertTrue(md7.contains("## Журнал сессий"))
        assertTrue(md7.contains("Интегралы \\| Ряды"))
        assertTrue(md7.contains("90 мин"))

        val md30 = StatsExporter.buildAiMarkdownReport(
            sessions = sessions,
            distractionEvents = events,
            modes = modes,
            dailyGoalMinutes = 60,
            period = ExportPeriod.DAYS_30,
            today = today,
            zoneId = ZoneOffset.UTC,
            nowIso = "2026-12-16T18:00:00Z",
        )
        assertTrue(md30.contains("135 мин"))
    }

    @Test
    fun `builds valid structured JSON export`() {
        val raw = StatsExporter.buildAnalyticsJsonExport(
            sessions = sessions,
            distractionEvents = events,
            modes = modes,
            dailyGoalMinutes = 60,
            period = ExportPeriod.DAYS_7,
            today = LocalDate.of(2026, 12, 16),
            zoneId = ZoneOffset.UTC,
            nowIso = "2026-12-16T18:00:00Z",
        )
        val obj = AppJson.parseToJsonElement(raw).jsonObject
        assertEquals("7d", obj["period"]?.jsonPrimitive?.content)
        val summary = obj["summary"]!!.jsonObject
        assertEquals("90", summary["totalMinutes"]?.jsonPrimitive?.content)
        assertEquals("2", summary["sessionsCount"]?.jsonPrimitive?.content)
        assertEquals(4, obj["byTimeOfDay"]!!.jsonArray.size)
        assertEquals(7, obj["byDayOfWeek"]!!.jsonArray.size)
        assertEquals(2, obj["topDistractions"]!!.jsonArray.size)
        assertTrue(obj["insights"] != null)
        assertEquals(2, obj["sessions"]!!.jsonArray.size)
    }

    @Test
    fun `includes byProtocol and avgFocusQuality in markdown and json export`() {
        val ratedSessions = listOf(
            FocusSession(
                id = "p1",
                modeId = "m1",
                modeName = "Матан",
                modeIcon = "flask",
                timerKind = "timer",
                targetDurationSec = 1500,
                elapsedSec = 1500,
                status = "completed",
                startedAt = "2026-12-16T09:00:00Z",
                endedAt = "2026-12-16T09:25:00Z",
                resistedDistractions = 0,
                snoozedDistractions = 0,
                hadBrokenDistraction = false,
                protocol = "pomodoro_25_5",
                cycleGoal = "Пределы",
                focusQuality = 3,
                note = "Отлично",
            ),
            FocusSession(
                id = "p2",
                modeId = "m1",
                modeName = "Матан",
                modeIcon = "flask",
                timerKind = "timer",
                targetDurationSec = 1500,
                elapsedSec = 1500,
                status = "completed",
                startedAt = "2026-12-16T10:00:00Z",
                endedAt = "2026-12-16T10:25:00Z",
                resistedDistractions = 0,
                snoozedDistractions = 0,
                hadBrokenDistraction = false,
                protocol = "pomodoro_25_5",
                focusQuality = 2,
            ),
        )

        val snap = StatsExporter.buildAnalyticsSnapshot(
            sessions = ratedSessions,
            distractionEvents = emptyList(),
            modes = modes,
            dailyGoalMinutes = 60,
            period = ExportPeriod.DAYS_7,
            today = LocalDate.of(2026, 12, 16),
            zoneId = ZoneOffset.UTC,
            nowIso = "2026-12-16T18:00:00Z",
        )
        assertEquals(1, snap.byProtocol.size)
        assertEquals("pomodoro_25_5", snap.byProtocol[0].protocol)
        assertEquals(2, snap.byProtocol[0].ratedCount)
        assertEquals(2.5, snap.byProtocol[0].avgFocusQuality ?: 0.0, 0.001)

        val md = StatsExporter.buildAiMarkdownReport(
            sessions = ratedSessions,
            distractionEvents = emptyList(),
            modes = modes,
            dailyGoalMinutes = 60,
            period = ExportPeriod.DAYS_7,
            today = LocalDate.of(2026, 12, 16),
            zoneId = ZoneOffset.UTC,
            nowIso = "2026-12-16T18:00:00Z",
        )
        assertTrue(md.contains("## Эффективность по протоколам"))
        assertTrue(md.contains("| 25/5 | 50 мин | 2 | 100% | 2.5 (2) |"))
        assertTrue(md.contains("Глубокий поток"))
        assertTrue(md.contains("Цель: Пределы · Отлично"))
    }
}
