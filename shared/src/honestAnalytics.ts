import {
  isRealDistractionEvent,
  normalizeFocusQuality,
  normalizeWeekdayGoalMin,
  normalizeWeekendGoalMin,
} from './defaults.js';
import {
  inferWorkType,
  isPhysicsMode,
  isVariantPhysicsMode,
  type BreakContext,
  type WorkType,
} from './olympiad.js';
import { isCountableSession, toLocalDateKey } from './stats.js';
import type {
  DistractionEvent,
  FocusMode,
  FocusSession,
} from './types.js';

export const MIN_HONEST_SAMPLE_SIZE = 5;
export const ACTIVITY_STREAK_MIN_SEC = 30 * 60;

export type TimeBucketId = 'morning' | 'afternoon' | 'evening' | 'night';
export type BreakContextBucketId = BreakContext | 'unspecified';

export interface HonestGoalSettings {
  dailyGoalMinutes?: number;
  weekdayGoalMin?: number;
  weekendGoalMin?: number;
}

export interface HonestAnalyticsInput {
  sessions: FocusSession[];
  distractionEvents: DistractionEvent[];
  modes: FocusMode[];
  settings: HonestGoalSettings;
  fromDateKey?: string | null;
  toDateKey?: string | null;
  now?: Date;
}

export interface WorkTypeTotals {
  activeSec: number;
  reviewSec: number;
  passiveSec: number;
  activePercent: number;
  reviewPercent: number;
  passivePercent: number;
}

export interface PhysicsHonestMetrics {
  totalPhysicsSec: number;
  physicsReviewSec: number;
  physicsReviewSharePercent: number | null;
  variantOrPhysicsCount: number;
  criteriaCheckedCount: number;
  criteriaCheckedPercent: number | null;
}

export interface CompletedDaysMetrics {
  totalCompletedDays: number;
  daysMetGoal: number;
  goalCompletionPercent: number | null;
  weekdayDaysCount: number;
  weekdayTotalSec: number;
  weekdayAvgMin: number | null;
  weekendDaysCount: number;
  weekendTotalSec: number;
  weekendAvgMin: number | null;
}

export interface DualStreaks {
  activityStreakDays: number;
  bestActivityStreakDays: number;
  goalStreakDays: number;
  bestGoalStreakDays: number;
}

export interface ReviewQualityMetrics {
  nonDraftCount: number;
  nonDraftPercent: number | null;
  qualityRatedCount: number;
  qualityRatedPercent: number | null;
}

export interface HonestTimeOfDayBucket {
  id: TimeBucketId;
  label: string;
  totalSec: number;
  totalMinutes: number;
  sessionCount: number;
  cleanSessionCount: number;
  avgCleanSessionMin: number | null;
  qualitySampleCount: number;
  avgFocusQuality: number | null;
  realDistractionsCount: number;
  realDistractionsPerHour: number | null;
  hasEnoughData: boolean;
}

export interface HonestBreakContextBucket {
  id: BreakContextBucketId;
  label: string;
  sessionCount: number;
  avgFocusQuality: number | null;
  qualitySampleCount: number;
  avgFatigue: number | null;
  fatigueSampleCount: number;
  avgSessionMin: number | null;
  realDistractionsCount: number;
  realDistractionsPerHour: number | null;
}

export interface HonestDistractionAppRow {
  target: string;
  resistedCount: number;
  snoozedCount: number;
  brokenCount: number;
  totalCount: number;
  perWorkHour: number | null;
}

export interface HonestDistractionSummary {
  byApp: HonestDistractionAppRow[];
  totalRealCount: number;
  excludedMusicCount: number;
  realPerWorkHour: number | null;
}

export interface HonestAnalyticsResult {
  todayKey: string;
  fromDateKey: string | null;
  toDateKey: string | null;
  weekdayGoalMin: number;
  weekendGoalMin: number;
  totalSec: number;
  totalMinutes: number;
  sessionsCount: number;
  workType: WorkTypeTotals;
  physics: PhysicsHonestMetrics;
  completedDays: CompletedDaysMetrics;
  streaks: DualStreaks;
  reviewQuality: ReviewQualityMetrics;
  timeOfDayBuckets: HonestTimeOfDayBucket[];
  peakTimeBucketId: TimeBucketId | null;
  breakContextBuckets: HonestBreakContextBucket[];
  distractions: HonestDistractionSummary;
}

export const TIME_BUCKET_META: ReadonlyArray<{ id: TimeBucketId; label: string }> = [
  { id: 'morning', label: 'Утро 05–11' },
  { id: 'afternoon', label: 'День 12–17' },
  { id: 'evening', label: 'Вечер 18–22' },
  { id: 'night', label: 'Ночь 23–04' },
];

export const BREAK_CONTEXT_META: ReadonlyArray<{ id: BreakContextBucketId; label: string }> = [
  { id: 'light_move', label: 'Свет + движение' },
  { id: 'bed_dark', label: 'Кровать + темнота' },
  { id: 'phone', label: 'Телефон' },
  { id: 'none', label: 'Нет' },
  { id: 'unspecified', label: 'Не указано' },
];

export function isWeekendDate(date: Date): boolean {
  const day = date.getDay();
  return day === 0 || day === 6;
}

export function getGoalMinutesForDate(date: Date, settings: HonestGoalSettings): number {
  const weekdayGoal = normalizeWeekdayGoalMin(settings.weekdayGoalMin, settings.dailyGoalMinutes);
  const weekendGoal = normalizeWeekendGoalMin(settings.weekendGoalMin);
  return isWeekendDate(date) ? weekendGoal : weekdayGoal;
}

export function parseLocalDateKey(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

function addLocalDays(date: Date, deltaDays: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + deltaDays);
}

function parseIsoTimestamp(iso?: string | null): Date | null {
  if (!iso) return null;
  const ms = Date.parse(iso);
  return Number.isNaN(ms) ? null : new Date(ms);
}

export function resolveHonestTimeBucketId(hour: number): TimeBucketId {
  if (hour >= 5 && hour <= 11) return 'morning';
  if (hour >= 12 && hour <= 17) return 'afternoon';
  if (hour >= 18 && hour <= 22) return 'evening';
  return 'night';
}

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

function computeBestStreak(dayTotals: Map<string, number>, predicate: (date: Date, sec: number) => boolean): number {
  const matchingKeys = Array.from(dayTotals.entries())
    .filter(([key, sec]) => predicate(parseLocalDateKey(key), sec))
    .map(([key]) => key)
    .sort();
  if (matchingKeys.length === 0) return 0;

  let best = 0;
  let running = 0;
  let prev: Date | null = null;
  for (const key of matchingKeys) {
    const cur = parseLocalDateKey(key);
    if (prev) {
      const diffDays = Math.round(
        (Date.UTC(cur.getFullYear(), cur.getMonth(), cur.getDate()) -
          Date.UTC(prev.getFullYear(), prev.getMonth(), prev.getDate())) /
          86_400_000,
      );
      running = diffDays === 1 ? running + 1 : 1;
    } else {
      running = 1;
    }
    if (running > best) best = running;
    prev = cur;
  }
  return best;
}

function computeCurrentStreak(
  dayTotals: Map<string, number>,
  todayStart: Date,
  predicate: (date: Date, sec: number) => boolean,
): number {
  const todayKey = toLocalDateKey(todayStart);
  const todaySec = dayTotals.get(todayKey) ?? 0;
  const todayMet = predicate(todayStart, todaySec);
  const yesterday = addLocalDays(todayStart, -1);
  const yesterdayKey = toLocalDateKey(yesterday);
  const yesterdayMet = predicate(yesterday, dayTotals.get(yesterdayKey) ?? 0);

  let cursor: Date | null = todayMet ? todayStart : yesterdayMet ? yesterday : null;
  let streak = 0;
  while (cursor) {
    const key = toLocalDateKey(cursor);
    if (!predicate(cursor, dayTotals.get(key) ?? 0)) {
      break;
    }
    streak += 1;
    cursor = addLocalDays(cursor, -1);
  }
  return streak;
}

function resolveSessionWorkType(session: FocusSession, modeById: Map<string, FocusMode>): WorkType {
  if (session.workType === 'active' || session.workType === 'review' || session.workType === 'passive') {
    return session.workType;
  }
  const mode = modeById.get(session.modeId);
  return inferWorkType(mode ?? { name: session.modeName });
}

export function computeHonestAnalytics(input: HonestAnalyticsInput): HonestAnalyticsResult {
  const now = input.now ?? new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const todayKey = toLocalDateKey(todayStart);
  const fromDateKey = input.fromDateKey ?? null;
  const toDateKey = input.toDateKey ?? null;

  const weekdayGoalMin = normalizeWeekdayGoalMin(
    input.settings.weekdayGoalMin,
    input.settings.dailyGoalMinutes,
  );
  const weekendGoalMin = normalizeWeekendGoalMin(input.settings.weekendGoalMin);
  const normalizedGoals: HonestGoalSettings = {
    dailyGoalMinutes: weekdayGoalMin,
    weekdayGoalMin,
    weekendGoalMin,
  };

  const modeById = new Map(input.modes.map((m) => [m.id, m]));

  // All-time daily totals for streaks
  const allDayTotals = new Map<string, number>();
  let earliestDateKey: string | null = null;
  for (const s of input.sessions) {
    if (!isCountableSession(s)) continue;
    const endDate = parseIsoTimestamp(s.endedAt || s.startedAt) ?? todayStart;
    const key = toLocalDateKey(endDate);
    allDayTotals.set(key, (allDayTotals.get(key) ?? 0) + Math.max(0, Math.floor(s.elapsedSec)));
    if (!earliestDateKey || key < earliestDateKey) {
      earliestDateKey = key;
    }
  }

  const meetsActivity = (_d: Date, sec: number) => sec >= ACTIVITY_STREAK_MIN_SEC;
  const meetsGoal = (d: Date, sec: number) => sec >= getGoalMinutesForDate(d, normalizedGoals) * 60;

  const streaks: DualStreaks = {
    activityStreakDays: computeCurrentStreak(allDayTotals, todayStart, meetsActivity),
    bestActivityStreakDays: computeBestStreak(allDayTotals, meetsActivity),
    goalStreakDays: computeCurrentStreak(allDayTotals, todayStart, meetsGoal),
    bestGoalStreakDays: computeBestStreak(allDayTotals, meetsGoal),
  };

  const inRange = (dateKey: string): boolean => {
    if (fromDateKey && dateKey < fromDateKey) return false;
    if (toDateKey && dateKey > toDateKey) return false;
    return true;
  };

  const periodSessions = input.sessions.filter((s) => {
    if (!isCountableSession(s)) return false;
    const d = parseIsoTimestamp(s.endedAt || s.startedAt) ?? todayStart;
    return inRange(toLocalDateKey(d));
  });

  const periodDayTotals = new Map<string, number>();
  let totalSec = 0;
  let activeSec = 0;
  let reviewSec = 0;
  let passiveSec = 0;
  let totalPhysicsSec = 0;
  let physicsReviewSec = 0;
  let variantOrPhysicsCount = 0;
  let criteriaCheckedCount = 0;
  let nonDraftCount = 0;
  let qualityRatedCount = 0;

  interface TimeAcc {
    id: TimeBucketId;
    label: string;
    totalSec: number;
    sessionCount: number;
    cleanSessionCount: number;
    cleanSecSum: number;
    qualitySum: number;
    qualityCount: number;
    realDistractionsCount: number;
  }

  const timeAcc = new Map<TimeBucketId, TimeAcc>();
  for (const meta of TIME_BUCKET_META) {
    timeAcc.set(meta.id, {
      id: meta.id,
      label: meta.label,
      totalSec: 0,
      sessionCount: 0,
      cleanSessionCount: 0,
      cleanSecSum: 0,
      qualitySum: 0,
      qualityCount: 0,
      realDistractionsCount: 0,
    });
  }

  interface BreakAcc {
    id: BreakContextBucketId;
    label: string;
    totalSec: number;
    sessionCount: number;
    qualitySum: number;
    qualityCount: number;
    fatigueSum: number;
    fatigueCount: number;
    realDistractionsCount: number;
  }

  const breakAcc = new Map<BreakContextBucketId, BreakAcc>();
  for (const meta of BREAK_CONTEXT_META) {
    breakAcc.set(meta.id, {
      id: meta.id,
      label: meta.label,
      totalSec: 0,
      sessionCount: 0,
      qualitySum: 0,
      qualityCount: 0,
      fatigueSum: 0,
      fatigueCount: 0,
      realDistractionsCount: 0,
    });
  }

  const sessionBreakMap = new Map<string, BreakContextBucketId>();

  for (const s of periodSessions) {
    const startDate = parseIsoTimestamp(s.startedAt) ?? parseIsoTimestamp(s.endedAt) ?? todayStart;
    const endDate = parseIsoTimestamp(s.endedAt || s.startedAt) ?? todayStart;
    const dateKey = toLocalDateKey(endDate);
    const sec = Math.max(0, Math.floor(s.elapsedSec));
    const isClean = !s.hadBrokenDistraction && s.status !== 'broken';
    const wt = resolveSessionWorkType(s, modeById);
    const mode = modeById.get(s.modeId);
    const physics = isPhysicsMode(mode ?? { name: s.modeName });
    const variantLike = isVariantPhysicsMode(mode ?? { name: s.modeName }) || Boolean(s.olympiadMeta);
    const quality = normalizeFocusQuality(s.focusQuality);

    totalSec += sec;
    periodDayTotals.set(dateKey, (periodDayTotals.get(dateKey) ?? 0) + sec);

    if (wt === 'active') activeSec += sec;
    else if (wt === 'review') reviewSec += sec;
    else passiveSec += sec;

    if (physics) {
      totalPhysicsSec += sec;
      if (wt === 'review') {
        physicsReviewSec += sec;
      }
    }
    if (variantLike || (physics && s.problems && s.problems.length > 0)) {
      variantOrPhysicsCount += 1;
      if (s.checkFormat === 'criteria') {
        criteriaCheckedCount += 1;
      }
    }

    if (s.isDraft !== true) {
      nonDraftCount += 1;
    }
    if (quality !== undefined) {
      qualityRatedCount += 1;
    }

    const tBucket = timeAcc.get(resolveHonestTimeBucketId(startDate.getHours()))!;
    tBucket.totalSec += sec;
    tBucket.sessionCount += 1;
    if (isClean) {
      tBucket.cleanSessionCount += 1;
      tBucket.cleanSecSum += sec;
    }
    if (quality !== undefined) {
      tBucket.qualitySum += quality;
      tBucket.qualityCount += 1;
    }

    const breakKey: BreakContextBucketId = s.breakContext ?? 'unspecified';
    sessionBreakMap.set(s.id, breakKey);
    const bBucket = breakAcc.get(breakKey)!;
    bBucket.totalSec += sec;
    bBucket.sessionCount += 1;
    if (quality !== undefined) {
      bBucket.qualitySum += quality;
      bBucket.qualityCount += 1;
    }
    if (s.fatigueAfter === 1 || s.fatigueAfter === 2 || s.fatigueAfter === 3) {
      bBucket.fatigueSum += s.fatigueAfter;
      bBucket.fatigueCount += 1;
    }
  }

  // Distractions in range (strictly excluding false_positive_music from real counts)
  let totalRealCount = 0;
  let excludedMusicCount = 0;
  const appAcc = new Map<
    string,
    { target: string; resistedCount: number; snoozedCount: number; brokenCount: number }
  >();

  for (const evt of input.distractionEvents) {
    const evtDate = parseIsoTimestamp(evt.occurredAt);
    if (!evtDate) continue;
    const key = toLocalDateKey(evtDate);
    if (!inRange(key)) continue;

    if (!isRealDistractionEvent(evt)) {
      excludedMusicCount += 1;
      continue;
    }

    totalRealCount += 1;
    const tBucket = timeAcc.get(resolveHonestTimeBucketId(evtDate.getHours()))!;
    tBucket.realDistractionsCount += 1;

    const bKey = sessionBreakMap.get(evt.sessionId);
    if (bKey) {
      const bBucket = breakAcc.get(bKey)!;
      bBucket.realDistractionsCount += 1;
    }

    const target = (evt.ruleLabel || evt.processName || 'Другое').trim();
    const rec = appAcc.get(target) ?? {
      target,
      resistedCount: 0,
      snoozedCount: 0,
      brokenCount: 0,
    };
    if (evt.action === 'resisted') rec.resistedCount += 1;
    else if (evt.action === 'snoozed') rec.snoozedCount += 1;
    else if (evt.action === 'broken') rec.brokenCount += 1;
    appAcc.set(target, rec);
  }

  // Completed-days-only metrics (STRICTLY excludes unfinished today!)
  const yesterdayStart = addLocalDays(todayStart, -1);
  const yesterdayKey = toLocalDateKey(yesterdayStart);
  const effectiveToKey = toDateKey && toDateKey < todayKey ? toDateKey : yesterdayKey;
  const effectiveFromKey = fromDateKey ?? earliestDateKey;

  let totalCompletedDays = 0;
  let daysMetGoal = 0;
  let weekdayDaysCount = 0;
  let weekdayTotalSec = 0;
  let weekendDaysCount = 0;
  let weekendTotalSec = 0;

  if (effectiveFromKey && effectiveFromKey <= effectiveToKey) {
    let cursor = parseLocalDateKey(effectiveFromKey);
    const endDate = parseLocalDateKey(effectiveToKey);
    while (cursor <= endDate) {
      const key = toLocalDateKey(cursor);
      const daySec = periodDayTotals.get(key) ?? 0;
      totalCompletedDays += 1;
      if (daySec >= getGoalMinutesForDate(cursor, normalizedGoals) * 60) {
        daysMetGoal += 1;
      }
      if (isWeekendDate(cursor)) {
        weekendDaysCount += 1;
        weekendTotalSec += daySec;
      } else {
        weekdayDaysCount += 1;
        weekdayTotalSec += daySec;
      }
      cursor = addLocalDays(cursor, 1);
    }
  }

  const completedDays: CompletedDaysMetrics = {
    totalCompletedDays,
    daysMetGoal,
    goalCompletionPercent:
      totalCompletedDays > 0 ? Math.round((daysMetGoal / totalCompletedDays) * 100) : null,
    weekdayDaysCount,
    weekdayTotalSec,
    weekdayAvgMin:
      weekdayDaysCount > 0 ? Math.round(weekdayTotalSec / 60 / weekdayDaysCount) : null,
    weekendDaysCount,
    weekendTotalSec,
    weekendAvgMin:
      weekendDaysCount > 0 ? Math.round(weekendTotalSec / 60 / weekendDaysCount) : null,
  };

  const workType: WorkTypeTotals = {
    activeSec,
    reviewSec,
    passiveSec,
    activePercent: totalSec > 0 ? Math.round((activeSec / totalSec) * 100) : 0,
    reviewPercent: totalSec > 0 ? Math.round((reviewSec / totalSec) * 100) : 0,
    passivePercent: totalSec > 0 ? Math.round((passiveSec / totalSec) * 100) : 0,
  };

  const physics: PhysicsHonestMetrics = {
    totalPhysicsSec,
    physicsReviewSec,
    physicsReviewSharePercent:
      totalPhysicsSec > 0 ? Math.round((physicsReviewSec / totalPhysicsSec) * 100) : null,
    variantOrPhysicsCount,
    criteriaCheckedCount,
    criteriaCheckedPercent:
      variantOrPhysicsCount > 0
        ? Math.round((criteriaCheckedCount / variantOrPhysicsCount) * 100)
        : null,
  };

  const sessionsCount = periodSessions.length;
  const reviewQuality: ReviewQualityMetrics = {
    nonDraftCount,
    nonDraftPercent: sessionsCount > 0 ? Math.round((nonDraftCount / sessionsCount) * 100) : null,
    qualityRatedCount,
    qualityRatedPercent:
      sessionsCount > 0 ? Math.round((qualityRatedCount / sessionsCount) * 100) : null,
  };

  const timeOfDayBuckets: HonestTimeOfDayBucket[] = TIME_BUCKET_META.map((meta) => {
    const acc = timeAcc.get(meta.id)!;
    const hours = acc.totalSec / 3600;
    return {
      id: acc.id,
      label: acc.label,
      totalSec: acc.totalSec,
      totalMinutes: Math.round(acc.totalSec / 60),
      sessionCount: acc.sessionCount,
      cleanSessionCount: acc.cleanSessionCount,
      avgCleanSessionMin:
        acc.cleanSessionCount > 0
          ? Math.round(acc.cleanSecSum / 60 / acc.cleanSessionCount)
          : null,
      qualitySampleCount: acc.qualityCount,
      avgFocusQuality: acc.qualityCount > 0 ? round1(acc.qualitySum / acc.qualityCount) : null,
      realDistractionsCount: acc.realDistractionsCount,
      realDistractionsPerHour: hours > 0 ? round1(acc.realDistractionsCount / hours) : null,
      hasEnoughData: acc.sessionCount >= MIN_HONEST_SAMPLE_SIZE,
    };
  });

  // Rank peak bucket STRICTLY among buckets with n >= 5 sessions
  let peakTimeBucketId: TimeBucketId | null = null;
  let bestScore = -Infinity;
  for (const b of timeOfDayBuckets) {
    if (!b.hasEnoughData) continue;
    const dph = b.realDistractionsPerHour ?? 0;
    const avgClean = b.avgCleanSessionMin ?? 0;
    const avgQ = b.avgFocusQuality ?? 2;
    const score =
      (1 / (1 + dph)) * 0.4 +
      Math.min(1, avgClean / 90) * 0.3 +
      ((avgQ - 1) / 2) * 0.3;
    if (score > bestScore) {
      bestScore = score;
      peakTimeBucketId = b.id;
    }
  }

  const breakContextBuckets: HonestBreakContextBucket[] = BREAK_CONTEXT_META.map((meta) => {
    const acc = breakAcc.get(meta.id)!;
    const hours = acc.totalSec / 3600;
    return {
      id: acc.id,
      label: acc.label,
      sessionCount: acc.sessionCount,
      avgFocusQuality: acc.qualityCount > 0 ? round1(acc.qualitySum / acc.qualityCount) : null,
      qualitySampleCount: acc.qualityCount,
      avgFatigue: acc.fatigueCount > 0 ? round1(acc.fatigueSum / acc.fatigueCount) : null,
      fatigueSampleCount: acc.fatigueCount,
      avgSessionMin: acc.sessionCount > 0 ? Math.round(acc.totalSec / 60 / acc.sessionCount) : null,
      realDistractionsCount: acc.realDistractionsCount,
      realDistractionsPerHour: hours > 0 ? round1(acc.realDistractionsCount / hours) : null,
    };
  });

  const totalHours = totalSec / 3600;
  const byApp: HonestDistractionAppRow[] = Array.from(appAcc.values())
    .map((r) => {
      const totalCount = r.resistedCount + r.snoozedCount + r.brokenCount;
      return {
        ...r,
        totalCount,
        perWorkHour: totalHours > 0 ? round1(totalCount / totalHours) : null,
      };
    })
    .sort((a, b) => b.totalCount - a.totalCount);

  return {
    todayKey,
    fromDateKey,
    toDateKey,
    weekdayGoalMin,
    weekendGoalMin,
    totalSec,
    totalMinutes: Math.round(totalSec / 60),
    sessionsCount,
    workType,
    physics,
    completedDays,
    streaks,
    reviewQuality,
    timeOfDayBuckets,
    peakTimeBucketId,
    breakContextBuckets,
    distractions: {
      byApp,
      totalRealCount,
      excludedMusicCount,
      realPerWorkHour: totalHours > 0 ? round1(totalRealCount / totalHours) : null,
    },
  };
}
