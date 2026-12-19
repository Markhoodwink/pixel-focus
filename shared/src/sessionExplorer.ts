import { normalizeSessionNote } from './defaults.js';
import { isCountableSession, toLocalDateKey } from './stats.js';
import { FocusSession, StudyProtocolId } from './types.js';

export type SessionTimeBucket = 'all' | 'morning' | 'afternoon' | 'evening' | 'night';
export type ConcreteTimeBucket = Exclude<SessionTimeBucket, 'all'>;
export type SessionPeriodFilter = 'all' | 'today' | '7d' | '30d';

export interface SessionExplorerFilter {
  modeId: string; // 'all' or modeId
  timeBucket: SessionTimeBucket;
  period: SessionPeriodFilter;
  protocol: 'all' | StudyProtocolId;
  onlyClean: boolean;
  onlyWithNote: boolean;
}

export const DEFAULT_SESSION_EXPLORER_FILTER: SessionExplorerFilter = {
  modeId: 'all',
  timeBucket: 'all',
  period: 'all',
  protocol: 'all',
  onlyClean: false,
  onlyWithNote: false,
};

export interface TimeBucketStat {
  count: number;
  totalDurationSec: number;
}

export interface SessionExplorerStats {
  count: number;
  totalDurationSec: number;
  avgDurationSec: number;
  cleanCount: number;
  cleanRatePct: number;
  byTimeBucket: Record<ConcreteTimeBucket, TimeBucketStat>;
}

function addLocalDays(date: Date, deltaDays: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + deltaDays);
}

export function getSessionTimeBucket(startedAtIso: string): ConcreteTimeBucket | null {
  const date = new Date(startedAtIso);
  if (Number.isNaN(date.getTime())) {
    return null;
  }
  const hour = date.getHours();
  if (hour >= 5 && hour <= 11) return 'morning';
  if (hour >= 12 && hour <= 17) return 'afternoon';
  if (hour >= 18 && hour <= 22) return 'evening';
  return 'night';
}

export function resolveEffectiveSessionProtocol(session: FocusSession): StudyProtocolId {
  if (session.protocol) {
    return session.protocol;
  }
  return session.timerKind === 'stopwatch' ? 'stopwatch' : 'pomodoro_25_5';
}

export function isExplorerFilterActive(filter: SessionExplorerFilter): boolean {
  return (
    filter.modeId !== 'all' ||
    filter.timeBucket !== 'all' ||
    filter.period !== 'all' ||
    filter.protocol !== 'all' ||
    filter.onlyClean ||
    filter.onlyWithNote
  );
}

export function computeSessionExplorerStats(
  sessions: FocusSession[],
  filter: SessionExplorerFilter,
  now = new Date(),
): SessionExplorerStats {
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const todayKey = toLocalDateKey(todayStart);
  const min7Key = toLocalDateKey(addLocalDays(todayStart, -6));
  const min30Key = toLocalDateKey(addLocalDays(todayStart, -29));

  const byTimeBucket: Record<ConcreteTimeBucket, TimeBucketStat> = {
    morning: { count: 0, totalDurationSec: 0 },
    afternoon: { count: 0, totalDurationSec: 0 },
    evening: { count: 0, totalDurationSec: 0 },
    night: { count: 0, totalDurationSec: 0 },
  };

  let count = 0;
  let totalDurationSec = 0;
  let cleanCount = 0;

  for (const session of sessions) {
    if (!isCountableSession(session)) {
      continue;
    }

    if (filter.modeId !== 'all' && session.modeId !== filter.modeId) {
      continue;
    }

    const isClean = !session.hadBrokenDistraction && session.status !== 'broken';
    if (filter.onlyClean && !isClean) {
      continue;
    }

    if (filter.onlyWithNote && !normalizeSessionNote(session.note)) {
      continue;
    }

    if (filter.protocol !== 'all' && resolveEffectiveSessionProtocol(session) !== filter.protocol) {
      continue;
    }

    if (filter.period !== 'all') {
      const endDate = new Date(session.endedAt || session.startedAt);
      if (Number.isNaN(endDate.getTime())) {
        continue;
      }
      const dateKey = toLocalDateKey(endDate);
      if (filter.period === 'today' && dateKey !== todayKey) continue;
      if (filter.period === '7d' && (dateKey < min7Key || dateKey > todayKey)) continue;
      if (filter.period === '30d' && (dateKey < min30Key || dateKey > todayKey)) continue;
    }

    const bucket = getSessionTimeBucket(session.startedAt || session.endedAt);
    if (bucket) {
      byTimeBucket[bucket].count += 1;
      byTimeBucket[bucket].totalDurationSec += session.elapsedSec;
    }

    if (filter.timeBucket !== 'all' && bucket !== filter.timeBucket) {
      continue;
    }

    count += 1;
    totalDurationSec += session.elapsedSec;
    if (isClean) {
      cleanCount += 1;
    }
  }

  return {
    count,
    totalDurationSec,
    avgDurationSec: count > 0 ? Math.round(totalDurationSec / count) : 0,
    cleanCount,
    cleanRatePct: count > 0 ? Math.round((cleanCount / count) * 100) : 0,
    byTimeBucket,
  };
}
