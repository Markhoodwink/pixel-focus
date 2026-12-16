import { normalizeDailyGoalMinutes } from './defaults.js';
import { FocusStatsSummary, isCountableSession, toLocalDateKey } from './stats.js';
import {
  DistractionEvent,
  FocusIconId,
  FocusSession,
} from './types.js';

export type AchievementId =
  | 'first_spark'
  | 'clean_hour'
  | 'marathon'
  | 'iron_will'
  | 'shield_master'
  | 'streak_3'
  | 'streak_7'
  | 'five_sessions'
  | 'daily_goal_hit'
  | 'night_owl'
  | 'early_bird'
  | 'ten_hours';

export interface AchievementBadge {
  id: AchievementId;
  title: string;
  description: string;
  icon: FocusIconId;
  unlocked: boolean;
  progressCurrent: number;
  progressTarget: number;
}

export interface ComputeAchievementsParams {
  sessions: FocusSession[];
  distractionEvents: DistractionEvent[];
  stats: FocusStatsSummary;
  dailyGoalMinutes?: number;
}

export function computeAchievements(
  params: ComputeAchievementsParams,
): AchievementBadge[] {
  const { sessions, stats } = params;
  const goalMinutes = normalizeDailyGoalMinutes(params.dailyGoalMinutes);
  const countable = sessions.filter(isCountableSession);

  let maxCleanMinutes = 0;
  let maxSessionMinutes = 0;
  let hasNightOwl = false;
  let hasEarlyBird = false;
  const daySeconds = new Map<string, number>();

  for (const session of countable) {
    const mins = Math.floor(session.elapsedSec / 60);
    if (mins > maxSessionMinutes) {
      maxSessionMinutes = mins;
    }
    const isClean = !session.hadBrokenDistraction && session.status !== 'broken';
    if (isClean && mins > maxCleanMinutes) {
      maxCleanMinutes = mins;
    }

    const endDate = new Date(session.endedAt || session.startedAt);
    if (!Number.isNaN(endDate.getTime())) {
      const hour = endDate.getHours();
      if (hour >= 23 || hour < 5) {
        hasNightOwl = true;
      }
      if (hour >= 5 && hour < 9) {
        hasEarlyBird = true;
      }
      const key = toLocalDateKey(endDate);
      daySeconds.set(key, (daySeconds.get(key) ?? 0) + session.elapsedSec);
    }
  }

  let bestDayMinutes = Math.floor(stats.todaySec / 60);
  for (const sec of daySeconds.values()) {
    const mins = Math.floor(sec / 60);
    if (mins > bestDayMinutes) {
      bestDayMinutes = mins;
    }
  }

  const totalSessions = stats.totalCompletedSessions;
  const resisted = stats.discipline.resistedCount;
  const bestStreak = stats.bestStreakDays;
  const totalMinutes = Math.floor(stats.allTimeSec / 60);

  return [
    {
      id: 'first_spark',
      title: 'Первый фокус',
      description: 'Завершите первую сессию фокуса от 1 минуты',
      icon: 'target',
      unlocked: totalSessions >= 1,
      progressCurrent: Math.min(1, totalSessions),
      progressTarget: 1,
    },
    {
      id: 'clean_hour',
      title: 'Чистый поток',
      description: 'Проведите сессию от 45 минут без единого срыва',
      icon: 'lightning',
      unlocked: maxCleanMinutes >= 45,
      progressCurrent: Math.min(45, maxCleanMinutes),
      progressTarget: 45,
    },
    {
      id: 'marathon',
      title: 'Марафонец',
      description: 'Завершите одну сессию длительностью от 90 минут',
      icon: 'clock',
      unlocked: maxSessionMinutes >= 90,
      progressCurrent: Math.min(90, maxSessionMinutes),
      progressTarget: 90,
    },
    {
      id: 'iron_will',
      title: 'Стальная воля',
      description: 'Отбейте 10 отвлечений в Telegram, YouTube или играх',
      icon: 'gamepad-off',
      unlocked: resisted >= 10,
      progressCurrent: Math.min(10, resisted),
      progressTarget: 10,
    },
    {
      id: 'shield_master',
      title: 'Непробиваемый',
      description: 'Отбейте 50 отвлечений за всё время',
      icon: 'target',
      unlocked: resisted >= 50,
      progressCurrent: Math.min(50, resisted),
      progressTarget: 50,
    },
    {
      id: 'streak_3',
      title: 'Серия 3 дня',
      description: 'Удерживайте серию фокуса 3 дня подряд',
      icon: 'flame',
      unlocked: bestStreak >= 3,
      progressCurrent: Math.min(3, bestStreak),
      progressTarget: 3,
    },
    {
      id: 'streak_7',
      title: 'Неделя фокуса',
      description: 'Удерживайте серию фокуса 7 дней подряд',
      icon: 'star',
      unlocked: bestStreak >= 7,
      progressCurrent: Math.min(7, bestStreak),
      progressTarget: 7,
    },
    {
      id: 'five_sessions',
      title: 'В ритме',
      description: 'Завершите 5 фокус-сессий длительностью от 1 минуты',
      icon: 'book',
      unlocked: totalSessions >= 5,
      progressCurrent: Math.min(5, totalSessions),
      progressTarget: 5,
    },
    {
      id: 'daily_goal_hit',
      title: 'Цель дня',
      description: 'Выполните дневную норму фокуса',
      icon: 'target',
      unlocked: bestDayMinutes >= goalMinutes,
      progressCurrent: Math.min(goalMinutes, bestDayMinutes),
      progressTarget: goalMinutes,
    },
    {
      id: 'night_owl',
      title: 'Ночная сова',
      description: 'Завершите сессию между 23:00 и 04:59',
      icon: 'star',
      unlocked: hasNightOwl,
      progressCurrent: hasNightOwl ? 1 : 0,
      progressTarget: 1,
    },
    {
      id: 'early_bird',
      title: 'Ранний старт',
      description: 'Завершите сессию между 05:00 и 08:59',
      icon: 'clock',
      unlocked: hasEarlyBird,
      progressCurrent: hasEarlyBird ? 1 : 0,
      progressTarget: 1,
    },
    {
      id: 'ten_hours',
      title: 'Мастер фокуса',
      description: 'Накопите 10 часов чистого фокуса (600 мин)',
      icon: 'chess-knight',
      unlocked: totalMinutes >= 600,
      progressCurrent: Math.min(600, totalMinutes),
      progressTarget: 600,
    },
  ];
}
