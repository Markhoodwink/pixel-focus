import { normalizeDailyGoalMinutes, normalizeSessionNote } from './defaults.js';
import { FocusStatsSummary, isCountableSession, toLocalDateKey } from './stats.js';
import {
  DistractionEvent,
  FocusIconId,
  FocusSession,
} from './types.js';

export type AchievementCategory = 'focus' | 'consistency' | 'discipline' | 'rhythm';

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
  | 'ten_hours'
  | 'five_hours'
  | 'grandmaster'
  | 'fifty_hours'
  | 'hundred_hours'
  | 'ultramarathon'
  | 'streak_14'
  | 'streak_30'
  | 'sessions_25'
  | 'sessions_100'
  | 'fortress'
  | 'clean_streak_10'
  | 'hat_trick'
  | 'double_goal'
  | 'lark_5'
  | 'chronicler'
  | 'weekend_warrior'
  | 'rhythm_explorer'
  | 'versatile';

export interface AchievementBadge {
  id: AchievementId;
  category: AchievementCategory;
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
  const doubleGoalTarget = goalMinutes * 2;
  const countable = sessions.filter(isCountableSession);

  let maxCleanMinutes = 0;
  let maxSessionMinutes = 0;
  let hasNightOwl = false;
  let earlyMorningCount = 0;
  let notedSessionsCount = 0;
  const daySeconds = new Map<string, number>();
  const dayCleanCount = new Map<string, number>();
  const weekendDaySeconds = new Map<string, number>();
  const distinctProtocols = new Set<string>();
  const distinctModes = new Set<string>();

  for (const session of countable) {
    const mins = Math.floor(session.elapsedSec / 60);
    if (mins > maxSessionMinutes) {
      maxSessionMinutes = mins;
    }
    const isClean = !session.hadBrokenDistraction && session.status !== 'broken';
    if (isClean && mins > maxCleanMinutes) {
      maxCleanMinutes = mins;
    }

    if (normalizeSessionNote(session.note)) {
      notedSessionsCount += 1;
    }

    const protocol = session.protocol ?? (session.timerKind === 'stopwatch' ? 'stopwatch' : 'pomodoro_25_5');
    distinctProtocols.add(protocol);

    if (session.modeId && session.modeId.trim().length > 0) {
      distinctModes.add(session.modeId);
    }

    // Early bird & lark_5 strictly use session START time (startedAt)
    const startDate = new Date(session.startedAt);
    if (!Number.isNaN(startDate.getTime())) {
      const startHour = startDate.getHours();
      if (startHour >= 5 && startHour < 9) {
        earlyMorningCount += 1;
      }
      if (startHour >= 23 || startHour < 5) {
        hasNightOwl = true;
      }
    }

    const endDate = new Date(session.endedAt || session.startedAt);
    if (!Number.isNaN(endDate.getTime())) {
      if (session.endedAt && endDate.getHours() < 5) {
        hasNightOwl = true;
      }
      const key = toLocalDateKey(endDate);
      daySeconds.set(key, (daySeconds.get(key) ?? 0) + session.elapsedSec);
      if (isClean) {
        dayCleanCount.set(key, (dayCleanCount.get(key) ?? 0) + 1);
      }
      const dow = endDate.getDay();
      if (dow === 0 || dow === 6) {
        weekendDaySeconds.set(key, (weekendDaySeconds.get(key) ?? 0) + session.elapsedSec);
      }
    }
  }

  // Compute longest consecutive clean session streak chronologically
  const sortedCountable = countable.slice().sort((a, b) => {
    const aMs = Date.parse(a.startedAt || a.endedAt) || 0;
    const bMs = Date.parse(b.startedAt || b.endedAt) || 0;
    return aMs - bMs;
  });
  let bestCleanStreak = 0;
  let currentCleanRun = 0;
  for (const session of sortedCountable) {
    const isClean = !session.hadBrokenDistraction && session.status !== 'broken';
    if (isClean) {
      currentCleanRun += 1;
      if (currentCleanRun > bestCleanStreak) {
        bestCleanStreak = currentCleanRun;
      }
    } else {
      currentCleanRun = 0;
    }
  }

  let maxCleanInOneDay = 0;
  for (const count of dayCleanCount.values()) {
    if (count > maxCleanInOneDay) {
      maxCleanInOneDay = count;
    }
  }

  let bestWeekendDayMinutes = 0;
  for (const sec of weekendDaySeconds.values()) {
    const mins = Math.floor(sec / 60);
    if (mins > bestWeekendDayMinutes) {
      bestWeekendDayMinutes = mins;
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
  const distinctProtocolsCount = distinctProtocols.size;
  const distinctModesCount = distinctModes.size;

  return [
    // Existing 12 (IDs preserved, copy on «ты»)
    {
      id: 'first_spark',
      category: 'focus',
      title: 'Первый фокус',
      description: 'Заверши первую сессию фокуса от 1 минуты',
      icon: 'target',
      unlocked: totalSessions >= 1,
      progressCurrent: Math.min(1, totalSessions),
      progressTarget: 1,
    },
    {
      id: 'clean_hour',
      category: 'discipline',
      title: 'Чистый поток',
      description: 'Проведи сессию от 45 минут без единого срыва',
      icon: 'lightning',
      unlocked: maxCleanMinutes >= 45,
      progressCurrent: Math.min(45, maxCleanMinutes),
      progressTarget: 45,
    },
    {
      id: 'marathon',
      category: 'focus',
      title: 'Марафонец',
      description: 'Заверши одну сессию длительностью от 90 минут',
      icon: 'clock',
      unlocked: maxSessionMinutes >= 90,
      progressCurrent: Math.min(90, maxSessionMinutes),
      progressTarget: 90,
    },
    {
      id: 'iron_will',
      category: 'discipline',
      title: 'Стальная воля',
      description: 'Отбей 10 отвлечений в Telegram, YouTube или играх',
      icon: 'gamepad-off',
      unlocked: resisted >= 10,
      progressCurrent: Math.min(10, resisted),
      progressTarget: 10,
    },
    {
      id: 'shield_master',
      category: 'discipline',
      title: 'Непробиваемый',
      description: 'Отбей 50 отвлечений за всё время',
      icon: 'target',
      unlocked: resisted >= 50,
      progressCurrent: Math.min(50, resisted),
      progressTarget: 50,
    },
    {
      id: 'streak_3',
      category: 'consistency',
      title: 'Серия 3 дня',
      description: 'Удерживай серию фокуса 3 дня подряд',
      icon: 'flame',
      unlocked: bestStreak >= 3,
      progressCurrent: Math.min(3, bestStreak),
      progressTarget: 3,
    },
    {
      id: 'streak_7',
      category: 'consistency',
      title: 'Неделя фокуса',
      description: 'Удерживай серию фокуса 7 дней подряд',
      icon: 'star',
      unlocked: bestStreak >= 7,
      progressCurrent: Math.min(7, bestStreak),
      progressTarget: 7,
    },
    {
      id: 'five_sessions',
      category: 'consistency',
      title: 'В ритме',
      description: 'Заверши 5 фокус-сессий длительностью от 1 минуты',
      icon: 'book',
      unlocked: totalSessions >= 5,
      progressCurrent: Math.min(5, totalSessions),
      progressTarget: 5,
    },
    {
      id: 'daily_goal_hit',
      category: 'consistency',
      title: 'Цель дня',
      description: 'Выполни дневную норму фокуса',
      icon: 'target',
      unlocked: bestDayMinutes >= goalMinutes,
      progressCurrent: Math.min(goalMinutes, bestDayMinutes),
      progressTarget: goalMinutes,
    },
    {
      id: 'night_owl',
      category: 'rhythm',
      title: 'Ночная сова',
      description: 'Начни сессию фокуса между 23:00 и 04:59',
      icon: 'star',
      unlocked: hasNightOwl,
      progressCurrent: hasNightOwl ? 1 : 0,
      progressTarget: 1,
    },
    {
      id: 'early_bird',
      category: 'rhythm',
      title: 'Ранний старт',
      description: 'Начни сессию фокуса между 05:00 и 08:59',
      icon: 'clock',
      unlocked: earlyMorningCount >= 1,
      progressCurrent: earlyMorningCount >= 1 ? 1 : 0,
      progressTarget: 1,
    },
    {
      id: 'ten_hours',
      category: 'focus',
      title: 'Мастер фокуса',
      description: 'Накопи 10 часов чистого фокуса (600 мин)',
      icon: 'chess-knight',
      unlocked: totalMinutes >= 600,
      progressCurrent: Math.min(600, totalMinutes),
      progressTarget: 600,
    },
    // New 18 milestones (total 30)
    {
      id: 'five_hours',
      category: 'focus',
      title: 'Первые 5 часов',
      description: 'Накопи 5 часов фокуса (300 мин)',
      icon: 'clock',
      unlocked: totalMinutes >= 300,
      progressCurrent: Math.min(300, totalMinutes),
      progressTarget: 300,
    },
    {
      id: 'grandmaster',
      category: 'focus',
      title: 'Грандмастер',
      description: 'Накопи 25 часов чистого фокуса (1500 мин)',
      icon: 'chess-knight',
      unlocked: totalMinutes >= 1500,
      progressCurrent: Math.min(1500, totalMinutes),
      progressTarget: 1500,
    },
    {
      id: 'fifty_hours',
      category: 'focus',
      title: 'Полтинник',
      description: 'Накопи 50 часов фокуса (3000 мин)',
      icon: 'star',
      unlocked: totalMinutes >= 3000,
      progressCurrent: Math.min(3000, totalMinutes),
      progressTarget: 3000,
    },
    {
      id: 'hundred_hours',
      category: 'focus',
      title: 'Сотня часов',
      description: 'Накопи 100 часов фокуса (6000 мин)',
      icon: 'flame',
      unlocked: totalMinutes >= 6000,
      progressCurrent: Math.min(6000, totalMinutes),
      progressTarget: 6000,
    },
    {
      id: 'ultramarathon',
      category: 'focus',
      title: 'Ультрамарафонец',
      description: 'Проведи одну сессию от 120 минут',
      icon: 'lightning',
      unlocked: maxSessionMinutes >= 120,
      progressCurrent: Math.min(120, maxSessionMinutes),
      progressTarget: 120,
    },
    {
      id: 'streak_14',
      category: 'consistency',
      title: 'Две недели в строю',
      description: 'Удерживай серию фокуса 14 дней подряд',
      icon: 'flame',
      unlocked: bestStreak >= 14,
      progressCurrent: Math.min(14, bestStreak),
      progressTarget: 14,
    },
    {
      id: 'streak_30',
      category: 'consistency',
      title: 'Месяц железа',
      description: 'Удерживай серию фокуса 30 дней подряд',
      icon: 'chess-knight',
      unlocked: bestStreak >= 30,
      progressCurrent: Math.min(30, bestStreak),
      progressTarget: 30,
    },
    {
      id: 'sessions_25',
      category: 'consistency',
      title: 'Двадцать пять',
      description: 'Заверши 25 сессий фокуса',
      icon: 'book',
      unlocked: totalSessions >= 25,
      progressCurrent: Math.min(25, totalSessions),
      progressTarget: 25,
    },
    {
      id: 'sessions_100',
      category: 'consistency',
      title: 'Сотый раунд',
      description: 'Заверши 100 сессий фокуса',
      icon: 'star',
      unlocked: totalSessions >= 100,
      progressCurrent: Math.min(100, totalSessions),
      progressTarget: 100,
    },
    {
      id: 'fortress',
      category: 'discipline',
      title: 'Крепость',
      description: 'Отбей 150 отвлечений за всё время',
      icon: 'gamepad-off',
      unlocked: resisted >= 150,
      progressCurrent: Math.min(150, resisted),
      progressTarget: 150,
    },
    {
      id: 'clean_streak_10',
      category: 'discipline',
      title: 'Серия чистоты',
      description: 'Проведи 10 чистых сессий подряд без срывов',
      icon: 'lightning',
      unlocked: bestCleanStreak >= 10,
      progressCurrent: Math.min(10, bestCleanStreak),
      progressTarget: 10,
    },
    {
      id: 'hat_trick',
      category: 'discipline',
      title: 'Хет-трик',
      description: 'Заверши 3 чистые сессии за один день',
      icon: 'target',
      unlocked: maxCleanInOneDay >= 3,
      progressCurrent: Math.min(3, maxCleanInOneDay),
      progressTarget: 3,
    },
    {
      id: 'double_goal',
      category: 'consistency',
      title: 'Двойная норма',
      description: 'Набери 200% дневной цели за один день',
      icon: 'flame',
      unlocked: bestDayMinutes >= doubleGoalTarget,
      progressCurrent: Math.min(doubleGoalTarget, bestDayMinutes),
      progressTarget: doubleGoalTarget,
    },
    {
      id: 'lark_5',
      category: 'rhythm',
      title: 'Жаворонок',
      description: 'Начни 5 сессий утром между 05:00 и 08:59',
      icon: 'clock',
      unlocked: earlyMorningCount >= 5,
      progressCurrent: Math.min(5, earlyMorningCount),
      progressTarget: 5,
    },
    {
      id: 'chronicler',
      category: 'rhythm',
      title: 'Летописец',
      description: 'Добавь заметку к 10 сессиям фокуса',
      icon: 'pencil',
      unlocked: notedSessionsCount >= 10,
      progressCurrent: Math.min(10, notedSessionsCount),
      progressTarget: 10,
    },
    {
      id: 'weekend_warrior',
      category: 'rhythm',
      title: 'Выходной в деле',
      description: 'Проведи от 30 минут фокуса в субботу или воскресенье',
      icon: 'star',
      unlocked: bestWeekendDayMinutes >= 30,
      progressCurrent: Math.min(30, bestWeekendDayMinutes),
      progressTarget: 30,
    },
    {
      id: 'rhythm_explorer',
      category: 'rhythm',
      title: 'Мастер ритмов',
      description: 'Проведи сессии минимум в 3 разных протоколах',
      icon: 'flask',
      unlocked: distinctProtocolsCount >= 3,
      progressCurrent: Math.min(3, distinctProtocolsCount),
      progressTarget: 3,
    },
    {
      id: 'versatile',
      category: 'rhythm',
      title: 'Многостаночник',
      description: 'Проведи сессии минимум в 3 разных режимах',
      icon: 'code',
      unlocked: distinctModesCount >= 3,
      progressCurrent: Math.min(3, distinctModesCount),
      progressTarget: 3,
    },
  ];
}
