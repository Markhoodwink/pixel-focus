package ru.markkun.pixelfocus.data

import androidx.compose.runtime.Immutable
import java.time.DayOfWeek
import java.time.Instant
import java.time.LocalDate
import java.time.ZoneId

@Immutable
data class AchievementBadge(
    val id: String,
    val category: String,
    val title: String,
    val description: String,
    val icon: String,
    val unlocked: Boolean,
    val progressCurrent: Int,
    val progressTarget: Int,
)

object Achievements {
    fun computeAchievements(
        sessions: List<FocusSession>,
        stats: FocusStatsSummary,
        dailyGoalMinutes: Int = DEFAULT_DAILY_GOAL_MINUTES,
        zoneId: ZoneId = ZoneId.systemDefault(),
    ): List<AchievementBadge> {
        val goalMinutes = normalizeDailyGoalMinutes(dailyGoalMinutes)
        val doubleGoalTarget = goalMinutes * 2
        val countable = sessions.filter { StatsCalculator.isCountableSession(it) }

        var maxCleanMinutes = 0
        var maxSessionMinutes = 0
        var hasNightOwl = false
        var earlyMorningCount = 0
        var notedSessionsCount = 0
        val daySeconds = mutableMapOf<LocalDate, Int>()
        val dayCleanCount = mutableMapOf<LocalDate, Int>()
        val weekendDaySeconds = mutableMapOf<LocalDate, Int>()
        val distinctProtocols = mutableSetOf<String>()
        val distinctModes = mutableSetOf<String>()

        for (session in countable) {
            val mins = session.elapsedSec / 60
            if (mins > maxSessionMinutes) {
                maxSessionMinutes = mins
            }
            val isClean = !session.hadBrokenDistraction && session.status != "broken"
            if (isClean && mins > maxCleanMinutes) {
                maxCleanMinutes = mins
            }

            if (normalizeSessionNote(session.note) != null) {
                notedSessionsCount += 1
            }

            val protocol = session.protocol?.takeIf { it.isNotBlank() }
                ?: if (session.timerKind == "stopwatch") "stopwatch" else "pomodoro_25_5"
            distinctProtocols.add(protocol)

            if (session.modeId.isNotBlank()) {
                distinctModes.add(session.modeId)
            }

            // Early bird & lark_5 strictly evaluate session START time (startedAt)
            val startZoned = runCatching { Instant.parse(session.startedAt).atZone(zoneId) }.getOrNull()
            if (startZoned != null) {
                val startHour = startZoned.hour
                if (startHour in 5..8) {
                    earlyMorningCount += 1
                }
                if (startHour >= 23 || startHour < 5) {
                    hasNightOwl = true
                }
            }

            val endRaw = session.endedAt.ifBlank { session.startedAt }
            val endZoned = runCatching { Instant.parse(endRaw).atZone(zoneId) }.getOrNull()
            if (endZoned != null) {
                if (session.endedAt.isNotBlank() && endZoned.hour < 5) {
                    hasNightOwl = true
                }
                val date = endZoned.toLocalDate()
                daySeconds[date] = (daySeconds[date] ?: 0) + session.elapsedSec
                if (isClean) {
                    dayCleanCount[date] = (dayCleanCount[date] ?: 0) + 1
                }
                if (endZoned.dayOfWeek == DayOfWeek.SATURDAY || endZoned.dayOfWeek == DayOfWeek.SUNDAY) {
                    weekendDaySeconds[date] = (weekendDaySeconds[date] ?: 0) + session.elapsedSec
                }
            }
        }

        // Longest consecutive clean session streak chronologically
        val sortedCountable = countable.sortedBy { s ->
            runCatching { Instant.parse(s.startedAt.ifBlank { s.endedAt }).toEpochMilli() }.getOrDefault(0L)
        }
        var bestCleanStreak = 0
        var currentCleanRun = 0
        for (session in sortedCountable) {
            val isClean = !session.hadBrokenDistraction && session.status != "broken"
            if (isClean) {
                currentCleanRun += 1
                if (currentCleanRun > bestCleanStreak) {
                    bestCleanStreak = currentCleanRun
                }
            } else {
                currentCleanRun = 0
            }
        }

        val maxCleanInOneDay = dayCleanCount.values.maxOrNull() ?: 0
        val bestWeekendDayMinutes = (weekendDaySeconds.values.maxOrNull() ?: 0) / 60

        var bestDayMinutes = stats.todaySec / 60
        for (sec in daySeconds.values) {
            val mins = sec / 60
            if (mins > bestDayMinutes) {
                bestDayMinutes = mins
            }
        }

        val totalSessions = stats.totalCompletedSessions
        val resisted = stats.discipline.resistedCount
        val bestStreak = stats.bestStreakDays
        val totalMinutes = stats.allTimeSec / 60
        val distinctProtocolsCount = distinctProtocols.size
        val distinctModesCount = distinctModes.size

        return listOf(
            AchievementBadge(
                id = "first_spark",
                category = "focus",
                title = "Первый фокус",
                description = "Заверши первую сессию фокуса от 1 минуты",
                icon = "target",
                unlocked = totalSessions >= 1,
                progressCurrent = minOf(1, totalSessions),
                progressTarget = 1,
            ),
            AchievementBadge(
                id = "clean_hour",
                category = "discipline",
                title = "Чистый поток",
                description = "Проведи сессию от 45 минут без единого срыва",
                icon = "lightning",
                unlocked = maxCleanMinutes >= 45,
                progressCurrent = minOf(45, maxCleanMinutes),
                progressTarget = 45,
            ),
            AchievementBadge(
                id = "marathon",
                category = "focus",
                title = "Марафонец",
                description = "Заверши одну сессию длительностью от 90 минут",
                icon = "clock",
                unlocked = maxSessionMinutes >= 90,
                progressCurrent = minOf(90, maxSessionMinutes),
                progressTarget = 90,
            ),
            AchievementBadge(
                id = "iron_will",
                category = "discipline",
                title = "Стальная воля",
                description = "Отбей 10 отвлечений в Telegram, YouTube или играх",
                icon = "gamepad-off",
                unlocked = resisted >= 10,
                progressCurrent = minOf(10, resisted),
                progressTarget = 10,
            ),
            AchievementBadge(
                id = "shield_master",
                category = "discipline",
                title = "Непробиваемый",
                description = "Отбей 50 отвлечений за всё время",
                icon = "target",
                unlocked = resisted >= 50,
                progressCurrent = minOf(50, resisted),
                progressTarget = 50,
            ),
            AchievementBadge(
                id = "streak_3",
                category = "consistency",
                title = "Серия 3 дня",
                description = "Удерживай серию фокуса 3 дня подряд",
                icon = "flame",
                unlocked = bestStreak >= 3,
                progressCurrent = minOf(3, bestStreak),
                progressTarget = 3,
            ),
            AchievementBadge(
                id = "streak_7",
                category = "consistency",
                title = "Неделя фокуса",
                description = "Удерживай серию фокуса 7 дней подряд",
                icon = "star",
                unlocked = bestStreak >= 7,
                progressCurrent = minOf(7, bestStreak),
                progressTarget = 7,
            ),
            AchievementBadge(
                id = "five_sessions",
                category = "consistency",
                title = "В ритме",
                description = "Заверши 5 фокус-сессий длительностью от 1 минуты",
                icon = "book",
                unlocked = totalSessions >= 5,
                progressCurrent = minOf(5, totalSessions),
                progressTarget = 5,
            ),
            AchievementBadge(
                id = "daily_goal_hit",
                category = "consistency",
                title = "Цель дня",
                description = "Выполни дневную норму фокуса",
                icon = "target",
                unlocked = bestDayMinutes >= goalMinutes,
                progressCurrent = minOf(goalMinutes, bestDayMinutes),
                progressTarget = goalMinutes,
            ),
            AchievementBadge(
                id = "night_owl",
                category = "rhythm",
                title = "Ночная сова",
                description = "Начни сессию фокуса между 23:00 и 04:59",
                icon = "star",
                unlocked = hasNightOwl,
                progressCurrent = if (hasNightOwl) 1 else 0,
                progressTarget = 1,
            ),
            AchievementBadge(
                id = "early_bird",
                category = "rhythm",
                title = "Ранний старт",
                description = "Начни сессию фокуса между 05:00 и 08:59",
                icon = "clock",
                unlocked = earlyMorningCount >= 1,
                progressCurrent = if (earlyMorningCount >= 1) 1 else 0,
                progressTarget = 1,
            ),
            AchievementBadge(
                id = "ten_hours",
                category = "focus",
                title = "Мастер фокуса",
                description = "Накопи 10 часов чистого фокуса (600 мин)",
                icon = "chess-knight",
                unlocked = totalMinutes >= 600,
                progressCurrent = minOf(600, totalMinutes),
                progressTarget = 600,
            ),
            AchievementBadge(
                id = "five_hours",
                category = "focus",
                title = "Первые 5 часов",
                description = "Накопи 5 часов фокуса (300 мин)",
                icon = "clock",
                unlocked = totalMinutes >= 300,
                progressCurrent = minOf(300, totalMinutes),
                progressTarget = 300,
            ),
            AchievementBadge(
                id = "grandmaster",
                category = "focus",
                title = "Грандмастер",
                description = "Накопи 25 часов чистого фокуса (1500 мин)",
                icon = "chess-knight",
                unlocked = totalMinutes >= 1500,
                progressCurrent = minOf(1500, totalMinutes),
                progressTarget = 1500,
            ),
            AchievementBadge(
                id = "fifty_hours",
                category = "focus",
                title = "Полтинник",
                description = "Накопи 50 часов фокуса (3000 мин)",
                icon = "star",
                unlocked = totalMinutes >= 3000,
                progressCurrent = minOf(3000, totalMinutes),
                progressTarget = 3000,
            ),
            AchievementBadge(
                id = "hundred_hours",
                category = "focus",
                title = "Сотня часов",
                description = "Накопи 100 часов фокуса (6000 мин)",
                icon = "flame",
                unlocked = totalMinutes >= 6000,
                progressCurrent = minOf(6000, totalMinutes),
                progressTarget = 6000,
            ),
            AchievementBadge(
                id = "ultramarathon",
                category = "focus",
                title = "Ультрамарафонец",
                description = "Проведи одну сессию от 120 минут",
                icon = "lightning",
                unlocked = maxSessionMinutes >= 120,
                progressCurrent = minOf(120, maxSessionMinutes),
                progressTarget = 120,
            ),
            AchievementBadge(
                id = "streak_14",
                category = "consistency",
                title = "Две недели в строю",
                description = "Удерживай серию фокуса 14 дней подряд",
                icon = "flame",
                unlocked = bestStreak >= 14,
                progressCurrent = minOf(14, bestStreak),
                progressTarget = 14,
            ),
            AchievementBadge(
                id = "streak_30",
                category = "consistency",
                title = "Месяц железа",
                description = "Удерживай серию фокуса 30 дней подряд",
                icon = "chess-knight",
                unlocked = bestStreak >= 30,
                progressCurrent = minOf(30, bestStreak),
                progressTarget = 30,
            ),
            AchievementBadge(
                id = "sessions_25",
                category = "consistency",
                title = "Двадцать пять",
                description = "Заверши 25 сессий фокуса",
                icon = "book",
                unlocked = totalSessions >= 25,
                progressCurrent = minOf(25, totalSessions),
                progressTarget = 25,
            ),
            AchievementBadge(
                id = "sessions_100",
                category = "consistency",
                title = "Сотый раунд",
                description = "Заверши 100 сессий фокуса",
                icon = "star",
                unlocked = totalSessions >= 100,
                progressCurrent = minOf(100, totalSessions),
                progressTarget = 100,
            ),
            AchievementBadge(
                id = "fortress",
                category = "discipline",
                title = "Крепость",
                description = "Отбей 150 отвлечений за всё время",
                icon = "gamepad-off",
                unlocked = resisted >= 150,
                progressCurrent = minOf(150, resisted),
                progressTarget = 150,
            ),
            AchievementBadge(
                id = "clean_streak_10",
                category = "discipline",
                title = "Серия чистоты",
                description = "Проведи 10 чистых сессий подряд без срывов",
                icon = "lightning",
                unlocked = bestCleanStreak >= 10,
                progressCurrent = minOf(10, bestCleanStreak),
                progressTarget = 10,
            ),
            AchievementBadge(
                id = "hat_trick",
                category = "discipline",
                title = "Хет-трик",
                description = "Заверши 3 чистые сессии за один день",
                icon = "target",
                unlocked = maxCleanInOneDay >= 3,
                progressCurrent = minOf(3, maxCleanInOneDay),
                progressTarget = 3,
            ),
            AchievementBadge(
                id = "double_goal",
                category = "consistency",
                title = "Двойная норма",
                description = "Набери 200% дневной цели за один день",
                icon = "flame",
                unlocked = bestDayMinutes >= doubleGoalTarget,
                progressCurrent = minOf(doubleGoalTarget, bestDayMinutes),
                progressTarget = doubleGoalTarget,
            ),
            AchievementBadge(
                id = "lark_5",
                category = "rhythm",
                title = "Жаворонок",
                description = "Начни 5 сессий утром между 05:00 и 08:59",
                icon = "clock",
                unlocked = earlyMorningCount >= 5,
                progressCurrent = minOf(5, earlyMorningCount),
                progressTarget = 5,
            ),
            AchievementBadge(
                id = "chronicler",
                category = "rhythm",
                title = "Летописец",
                description = "Добавь заметку к 10 сессиям фокуса",
                icon = "pencil",
                unlocked = notedSessionsCount >= 10,
                progressCurrent = minOf(10, notedSessionsCount),
                progressTarget = 10,
            ),
            AchievementBadge(
                id = "weekend_warrior",
                category = "rhythm",
                title = "Выходной в деле",
                description = "Проведи от 30 минут фокуса в субботу или воскресенье",
                icon = "star",
                unlocked = bestWeekendDayMinutes >= 30,
                progressCurrent = minOf(30, bestWeekendDayMinutes),
                progressTarget = 30,
            ),
            AchievementBadge(
                id = "rhythm_explorer",
                category = "rhythm",
                title = "Мастер ритмов",
                description = "Проведи сессии минимум в 3 разных протоколах",
                icon = "flask",
                unlocked = distinctProtocolsCount >= 3,
                progressCurrent = minOf(3, distinctProtocolsCount),
                progressTarget = 3,
            ),
            AchievementBadge(
                id = "versatile",
                category = "rhythm",
                title = "Многостаночник",
                description = "Проведи сессии минимум в 3 разных режимах",
                icon = "code",
                unlocked = distinctModesCount >= 3,
                progressCurrent = minOf(3, distinctModesCount),
                progressTarget = 3,
            ),
        )
    }
}
