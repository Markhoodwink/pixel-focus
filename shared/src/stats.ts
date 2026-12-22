import {
  isRealDistractionEvent,
  normalizeCycleGoal,
  normalizeDailyGoalMinutes,
  normalizeFocusQuality,
  normalizeSessionNote,
} from './defaults.js';
import type {
  BreakContext,
  CheckFormat,
  FatigueLevel,
  OlympiadMeta,
  WorkType,
} from './olympiad.js';
import {
  CompletedSessionStatus,
  DistractionEvent,
  FocusIconId,
  FocusMode,
  FocusQuality,
  FocusSession,
  StudyProtocolId,
} from './types.js';

export interface HeatmapDay {
  dateKey: string;
  totalSec: number;
  level: 0 | 1 | 2 | 3 | 4;
}

export interface DailyBarPoint {
  dateKey: string;
  label: string;
  totalSec: number;
}

export interface ModeBreakdownItem {
  modeId: string;
  modeName: string;
  modeIcon: FocusIconId;
  totalSec: number;
  sessionCount: number;
  percent: number;
}

export interface DisciplineStats {
  cleanSessionsCount: number;
  totalFinishedCount: number;
  cleanPercent: number;
  resistedCount: number;
  snoozedCount: number;
  brokenCount: number;
}

export interface FocusStatsSummary {
  todaySec: number;
  last7DaysSec: number;
  last30DaysSec: number;
  allTimeSec: number;
  totalCompletedSessions: number;
  currentStreakDays: number;
  bestStreakDays: number;
  heatmapDays: HeatmapDay[];
  dailyBars: DailyBarPoint[];
  modeBreakdown: ModeBreakdownItem[];
  discipline: DisciplineStats;
}

export interface DailyGoalProgress {
  goalMinutes: number;
  todayMinutes: number;
  todayGoalPercent: number;
  todayGoalCompleted: boolean;
}

export interface RecentSessionItem {
  id: string;
  modeId: string;
  modeName: string;
  modeIcon: FocusIconId;
  elapsedSec: number;
  status: CompletedSessionStatus;
  isClean: boolean;
  endedAt: string;
  note?: string;
  protocol?: StudyProtocolId;
  cycleGoal?: string;
  focusQuality?: FocusQuality;
  workType?: WorkType;
  isDraft?: boolean;
  topic?: string;
  olympiadMeta?: OlympiadMeta | null;
  checkFormat?: CheckFormat | null;
  fatigueAfter?: FatigueLevel | null;
  breakContext?: BreakContext | null;
  nextStep?: string;
  problemsCount?: number;
}

const WEEKDAYS_RU = ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'] as const;

export function toLocalDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function addLocalDays(date: Date, deltaDays: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + deltaDays);
}

export function isCountableSession(session: FocusSession): boolean {
  if (session.status === 'cancelled') {
    return false;
  }
  return session.elapsedSec >= 60;
}

function computeHeatmapLevel(totalSec: number, maxSec: number): 0 | 1 | 2 | 3 | 4 {
  if (totalSec <= 0 || maxSec <= 0) {
    return 0;
  }
  const ratio = totalSec / maxSec;
  if (ratio <= 0.25) return 1;
  if (ratio <= 0.5) return 2;
  if (ratio <= 0.75) return 3;
  return 4;
}

function computeStreaks(dayTotals: Map<string, number>, today: Date): {
  currentStreakDays: number;
  bestStreakDays: number;
} {
  const activeKeys = Array.from(dayTotals.entries())
    .filter(([, sec]) => sec > 0)
    .map(([key]) => key)
    .sort();

  if (activeKeys.length === 0) {
    return { currentStreakDays: 0, bestStreakDays: 0 };
  }

  let bestStreakDays = 0;
  let running = 0;
  let prevDate: Date | null = null;

  for (const key of activeKeys) {
    const [y, m, d] = key.split('-').map(Number);
    const current = new Date(y, m - 1, d);
    if (prevDate) {
      const diffDays = Math.round(
        (current.getTime() - prevDate.getTime()) / (24 * 60 * 60 * 1000),
      );
      running = diffDays === 1 ? running + 1 : 1;
    } else {
      running = 1;
    }
    if (running > bestStreakDays) {
      bestStreakDays = running;
    }
    prevDate = current;
  }

  const todayKey = toLocalDateKey(today);
  const yesterdayKey = toLocalDateKey(addLocalDays(today, -1));
  let cursor =
    (dayTotals.get(todayKey) ?? 0) > 0
      ? new Date(today.getFullYear(), today.getMonth(), today.getDate())
      : (dayTotals.get(yesterdayKey) ?? 0) > 0
        ? addLocalDays(today, -1)
        : null;

  let currentStreakDays = 0;
  while (cursor) {
    const key = toLocalDateKey(cursor);
    if ((dayTotals.get(key) ?? 0) <= 0) {
      break;
    }
    currentStreakDays += 1;
    cursor = addLocalDays(cursor, -1);
  }

  return { currentStreakDays, bestStreakDays };
}

export function computeFocusStats(
  sessions: FocusSession[],
  distractionEvents: DistractionEvent[],
  modes: FocusMode[],
  now = new Date(),
): FocusStatsSummary {
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const todayKey = toLocalDateKey(todayStart);
  const min7Key = toLocalDateKey(addLocalDays(todayStart, -6));
  const min30Key = toLocalDateKey(addLocalDays(todayStart, -29));

  const dayTotals = new Map<string, number>();
  const modeTotals = new Map<
    string,
    { modeId: string; modeName: string; modeIcon: FocusIconId; totalSec: number; count: number }
  >();
  const modeById = new Map(modes.map((m) => [m.id, m]));

  let todaySec = 0;
  let last7DaysSec = 0;
  let last30DaysSec = 0;
  let allTimeSec = 0;
  let totalCompletedSessions = 0;
  let cleanSessionsCount = 0;
  let totalFinishedCount = 0;

  for (const session of sessions) {
    if (session.status !== 'cancelled') {
      totalFinishedCount += 1;
      if (!session.hadBrokenDistraction && session.status !== 'broken') {
        cleanSessionsCount += 1;
      }
    }

    if (!isCountableSession(session)) {
      continue;
    }

    const endDate = new Date(session.endedAt || session.startedAt);
    const dateKey = Number.isNaN(endDate.getTime()) ? todayKey : toLocalDateKey(endDate);
    const sec = session.elapsedSec;

    allTimeSec += sec;
    totalCompletedSessions += 1;
    dayTotals.set(dateKey, (dayTotals.get(dateKey) ?? 0) + sec);

    if (dateKey === todayKey) todaySec += sec;
    if (dateKey >= min7Key && dateKey <= todayKey) last7DaysSec += sec;
    if (dateKey >= min30Key && dateKey <= todayKey) last30DaysSec += sec;

    const currentMode = modeById.get(session.modeId);
    const existing = modeTotals.get(session.modeId);
    if (existing) {
      existing.totalSec += sec;
      existing.count += 1;
    } else {
      modeTotals.set(session.modeId, {
        modeId: session.modeId,
        modeName: currentMode?.name ?? session.modeName,
        modeIcon: currentMode?.icon ?? session.modeIcon,
        totalSec: sec,
        count: 1,
      });
    }
  }

  const heatmapRaw: Array<{ dateKey: string; totalSec: number }> = [];
  let maxHeatmapSec = 0;
  for (let offset = 83; offset >= 0; offset -= 1) {
    const key = toLocalDateKey(addLocalDays(todayStart, -offset));
    const sec = dayTotals.get(key) ?? 0;
    if (sec > maxHeatmapSec) maxHeatmapSec = sec;
    heatmapRaw.push({ dateKey: key, totalSec: sec });
  }

  const heatmapDays: HeatmapDay[] = heatmapRaw.map((entry) => ({
    dateKey: entry.dateKey,
    totalSec: entry.totalSec,
    level: computeHeatmapLevel(entry.totalSec, maxHeatmapSec),
  }));

  const dailyBars: DailyBarPoint[] = [];
  for (let offset = 13; offset >= 0; offset -= 1) {
    const d = addLocalDays(todayStart, -offset);
    const key = toLocalDateKey(d);
    dailyBars.push({
      dateKey: key,
      label: WEEKDAYS_RU[d.getDay()],
      totalSec: dayTotals.get(key) ?? 0,
    });
  }

  const modeBreakdown: ModeBreakdownItem[] = Array.from(modeTotals.values())
    .sort((a, b) => b.totalSec - a.totalSec)
    .map((item) => ({
      modeId: item.modeId,
      modeName: item.modeName,
      modeIcon: item.modeIcon,
      totalSec: item.totalSec,
      sessionCount: item.count,
      percent: allTimeSec > 0 ? Math.round((item.totalSec / allTimeSec) * 100) : 0,
    }));

  const { currentStreakDays, bestStreakDays } = computeStreaks(dayTotals, todayStart);

  let resistedCount = 0;
  let snoozedCount = 0;
  let brokenCount = 0;
  for (const evt of distractionEvents) {
    if (!isRealDistractionEvent(evt)) continue;
    if (evt.action === 'resisted') resistedCount += 1;
    else if (evt.action === 'snoozed') snoozedCount += 1;
    else if (evt.action === 'broken') brokenCount += 1;
  }

  const cleanPercent =
    totalFinishedCount > 0
      ? Math.round((cleanSessionsCount / totalFinishedCount) * 100)
      : 100;

  return {
    todaySec,
    last7DaysSec,
    last30DaysSec,
    allTimeSec,
    totalCompletedSessions,
    currentStreakDays,
    bestStreakDays,
    heatmapDays,
    dailyBars,
    modeBreakdown,
    discipline: {
      cleanSessionsCount,
      totalFinishedCount,
      cleanPercent,
      resistedCount,
      snoozedCount,
      brokenCount,
    },
  };
}

export function computeDailyGoalProgress(
  todaySec: number,
  dailyGoalMinutes?: number,
): DailyGoalProgress {
  const goalMinutes = normalizeDailyGoalMinutes(dailyGoalMinutes);
  const safeTodaySec = Math.max(0, Math.floor(todaySec));
  const todayMinutes = Math.floor(safeTodaySec / 60);
  const goalSec = goalMinutes * 60;
  const todayGoalPercent = Math.min(100, Math.round((safeTodaySec / goalSec) * 100));
  return {
    goalMinutes,
    todayMinutes,
    todayGoalPercent,
    todayGoalCompleted: safeTodaySec >= goalSec,
  };
}

export function getRecentSessions(
  sessions: FocusSession[],
  modes: FocusMode[],
  limit = 20,
): RecentSessionItem[] {
  const modeById = new Map(modes.map((m) => [m.id, m]));
  return sessions
    .filter((s) => s.status !== 'cancelled' && s.elapsedSec >= 60)
    .slice()
    .sort((a, b) => {
      const aTime = Date.parse(a.endedAt || a.startedAt) || 0;
      const bTime = Date.parse(b.endedAt || b.startedAt) || 0;
      return bTime - aTime;
    })
    .slice(0, Math.max(1, limit))
    .map((session) => {
      const currentMode = modeById.get(session.modeId);
      const note = normalizeSessionNote(session.note);
      const cycleGoal = normalizeCycleGoal(session.cycleGoal);
      const focusQuality = normalizeFocusQuality(session.focusQuality);
      return {
        id: session.id,
        modeId: session.modeId,
        modeName: currentMode?.name ?? session.modeName,
        modeIcon: currentMode?.icon ?? session.modeIcon,
        elapsedSec: session.elapsedSec,
        status: session.status,
        isClean: !session.hadBrokenDistraction && session.status !== 'broken',
        endedAt: session.endedAt || session.startedAt,
        ...(note ? { note } : {}),
        ...(session.protocol ? { protocol: session.protocol } : {}),
        ...(cycleGoal ? { cycleGoal } : {}),
        ...(focusQuality ? { focusQuality } : {}),
        ...(session.workType ? { workType: session.workType } : {}),
        ...(session.isDraft === true ? { isDraft: true } : {}),
        ...(session.topic ? { topic: session.topic } : {}),
        ...(session.olympiadMeta ? { olympiadMeta: session.olympiadMeta } : {}),
        ...(session.checkFormat ? { checkFormat: session.checkFormat } : {}),
        ...(session.fatigueAfter ? { fatigueAfter: session.fatigueAfter } : {}),
        ...(session.breakContext ? { breakContext: session.breakContext } : {}),
        ...(session.nextStep ? { nextStep: session.nextStep } : {}),
        ...(session.problems && session.problems.length > 0
          ? { problemsCount: session.problems.length }
          : {}),
      };
    });
}
