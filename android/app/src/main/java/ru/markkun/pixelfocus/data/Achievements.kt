package ru.markkun.pixelfocus.data

import androidx.compose.runtime.Immutable
import java.time.Instant
import java.time.LocalDate
import java.time.ZoneId

@Immutable
data class AchievementBadge(
    val id: String,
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
        val countable = sessions.filter { StatsCalculator.isCountableSession(it) }

        var maxCleanMinutes = 0
        var maxSessionMinutes = 0
        var hasNightOwl = false
        var hasEarlyBird = false
        val daySeconds = mutableMapOf<LocalDate, Int>()

        for (session in countable) {
            val mins = session.elapsedSec / 60
            if (mins > maxSessionMinutes) {
                maxSessionMinutes = mins
            }
            val isClean = !session.hadBrokenDistraction && session.status != "broken"
            if (isClean && mins > maxCleanMinutes) {
                maxCleanMinutes = mins
            }

            val rawIso = session.endedAt.ifBlank { session.startedAt }
            val zoned = runCatching { Instant.parse(rawIso).atZone(zoneId) }.getOrNull()
            if (zoned != null) {
                val hour = zoned.hour
                if (hour >= 23 || hour < 5) {
                    hasNightOwl = true
                }
                if (hour in 5..8) {
                    hasEarlyBird = true
                }
                val date = zoned.toLocalDate()
                daySeconds[date] = (daySeconds[date] ?: 0) + session.elapsedSec
            }
        }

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

        return listOf(
            AchievementBadge(
                id = "first_spark",
                title = "Первый фокус",
                description = "Завершите первую сессию фокуса от 1 минуты",
                icon = "target",
                unlocked = totalSessions >= 1,
                progressCurrent = minOf(1, totalSessions),
                progressTarget = 1,
            ),
            AchievementBadge(
                id = "clean_hour",
                title = "Чистый поток",
                description = "Проведите сессию от 45 минут без единого срыва",
                icon = "lightning",
                unlocked = maxCleanMinutes >= 45,
                progressCurrent = minOf(45, maxCleanMinutes),
                progressTarget = 45,
            ),
            AchievementBadge(
                id = "marathon",
                title = "Марафонец",
                description = "Завершите одну сессию длительностью от 90 минут",
                icon = "clock",
                unlocked = maxSessionMinutes >= 90,
                progressCurrent = minOf(90, maxSessionMinutes),
                progressTarget = 90,
            ),
            AchievementBadge(
                id = "iron_will",
                title = "Стальная воля",
                description = "Отбейте 10 отвлечений в Telegram, YouTube или играх",
                icon = "gamepad-off",
                unlocked = resisted >= 10,
                progressCurrent = minOf(10, resisted),
                progressTarget = 10,
            ),
            AchievementBadge(
                id = "shield_master",
                title = "Непробиваемый",
                description = "Отбейте 50 отвлечений за всё время",
                icon = "target",
                unlocked = resisted >= 50,
                progressCurrent = minOf(50, resisted),
                progressTarget = 50,
            ),
            AchievementBadge(
                id = "streak_3",
                title = "Серия 3 дня",
                description = "Удерживайте серию фокуса 3 дня подряд",
                icon = "flame",
                unlocked = bestStreak >= 3,
                progressCurrent = minOf(3, bestStreak),
                progressTarget = 3,
            ),
            AchievementBadge(
                id = "streak_7",
                title = "Неделя фокуса",
                description = "Удерживайте серию фокуса 7 дней подряд",
                icon = "star",
                unlocked = bestStreak >= 7,
                progressCurrent = minOf(7, bestStreak),
                progressTarget = 7,
            ),
            AchievementBadge(
                id = "five_sessions",
                title = "В ритме",
                description = "Завершите 5 фокус-сессий длительностью от 1 минуты",
                icon = "book",
                unlocked = totalSessions >= 5,
                progressCurrent = minOf(5, totalSessions),
                progressTarget = 5,
            ),
            AchievementBadge(
                id = "daily_goal_hit",
                title = "Цель дня",
                description = "Выполните дневную норму фокуса",
                icon = "target",
                unlocked = bestDayMinutes >= goalMinutes,
                progressCurrent = minOf(goalMinutes, bestDayMinutes),
                progressTarget = goalMinutes,
            ),
            AchievementBadge(
                id = "night_owl",
                title = "Ночная сова",
                description = "Завершите сессию между 23:00 и 04:59",
                icon = "star",
                unlocked = hasNightOwl,
                progressCurrent = if (hasNightOwl) 1 else 0,
                progressTarget = 1,
            ),
            AchievementBadge(
                id = "early_bird",
                title = "Ранний старт",
                description = "Завершите сессию между 05:00 и 08:59",
                icon = "clock",
                unlocked = hasEarlyBird,
                progressCurrent = if (hasEarlyBird) 1 else 0,
                progressTarget = 1,
            ),
            AchievementBadge(
                id = "ten_hours",
                title = "Мастер фокуса",
                description = "Накопите 10 часов чистого фокуса (600 мин)",
                icon = "chess-knight",
                unlocked = totalMinutes >= 600,
                progressCurrent = minOf(600, totalMinutes),
                progressTarget = 600,
            ),
        )
    }
}
