import { describe, expect, it } from 'vitest';
import {
  computeSessionExplorerStats,
  DEFAULT_SESSION_EXPLORER_FILTER,
  FocusSession,
  getSessionTimeBucket,
} from '../index.js';

function localIso(day: number, hour: number, minute = 0): string {
  return new Date(2026, 11, day, hour, minute, 0).toISOString();
}

function makeSession(overrides: Partial<FocusSession> & { id: string }): FocusSession {
  return {
    modeId: 'm-phys',
    modeName: 'Физика',
    modeIcon: 'flask',
    timerKind: 'timer',
    targetDurationSec: 1500,
    elapsedSec: 1500,
    status: 'completed',
    startedAt: localIso(19, 9, 0),
    endedAt: localIso(19, 9, 25),
    resistedDistractions: 0,
    snoozedDistractions: 0,
    hadBrokenDistraction: false,
    protocol: 'pomodoro_25_5',
    ...overrides,
  };
}

describe('sessionExplorer', () => {
  it('classifies local startedAt hours into time buckets', () => {
    expect(getSessionTimeBucket(localIso(19, 5, 0))).toBe('morning');
    expect(getSessionTimeBucket(localIso(19, 11, 59))).toBe('morning');
    expect(getSessionTimeBucket(localIso(19, 12, 0))).toBe('afternoon');
    expect(getSessionTimeBucket(localIso(19, 17, 59))).toBe('afternoon');
    expect(getSessionTimeBucket(localIso(19, 18, 0))).toBe('evening');
    expect(getSessionTimeBucket(localIso(19, 22, 59))).toBe('evening');
    expect(getSessionTimeBucket(localIso(19, 23, 0))).toBe('night');
    expect(getSessionTimeBucket(localIso(19, 4, 59))).toBe('night');
  });

  it('filters sessions by mode, period, protocol, clean, note and time bucket', () => {
    const now = new Date(2026, 11, 19, 20, 0, 0);
    const sessions: FocusSession[] = [
      makeSession({
        id: 's1',
        modeId: 'm-phys',
        protocol: 'pomodoro_25_5',
        elapsedSec: 1500,
        startedAt: localIso(19, 7, 30),
        endedAt: localIso(19, 7, 55),
        note: 'Оптика',
      }),
      makeSession({
        id: 's2',
        modeId: 'm-phys',
        protocol: 'deep_50_10',
        elapsedSec: 3000,
        startedAt: localIso(19, 14, 0),
        endedAt: localIso(19, 14, 50),
        status: 'broken',
        hadBrokenDistraction: true,
      }),
      makeSession({
        id: 's3',
        modeId: 'm-code',
        protocol: 'pomodoro_25_5',
        elapsedSec: 1800,
        startedAt: localIso(15, 19, 0),
        endedAt: localIso(15, 19, 30),
        note: 'Рефакторинг',
      }),
      makeSession({
        id: 's4',
        modeId: 'm-phys',
        protocol: 'pomodoro_25_5',
        elapsedSec: 1200,
        startedAt: localIso(1, 23, 30),
        endedAt: localIso(2, 0, 0),
      }),
      makeSession({
        id: 's-short',
        elapsedSec: 30,
        startedAt: localIso(19, 8, 0),
        endedAt: localIso(19, 8, 0),
      }),
    ];

    const all = computeSessionExplorerStats(sessions, DEFAULT_SESSION_EXPLORER_FILTER, now);
    expect(all.count).toBe(4);
    expect(all.totalDurationSec).toBe(7500);
    expect(all.avgDurationSec).toBe(1875);
    expect(all.cleanCount).toBe(3);
    expect(all.cleanRatePct).toBe(75);
    expect(all.byTimeBucket.morning.count).toBe(1);
    expect(all.byTimeBucket.afternoon.count).toBe(1);
    expect(all.byTimeBucket.evening.count).toBe(1);
    expect(all.byTimeBucket.night.count).toBe(1);

    const physMorning = computeSessionExplorerStats(
      sessions,
      {
        ...DEFAULT_SESSION_EXPLORER_FILTER,
        modeId: 'm-phys',
        timeBucket: 'morning',
        onlyClean: true,
        onlyWithNote: true,
      },
      now,
    );
    expect(physMorning.count).toBe(1);
    expect(physMorning.totalDurationSec).toBe(1500);
    // byTimeBucket keeps full distribution before applying timeBucket filter
    expect(physMorning.byTimeBucket.morning.count).toBe(1);
    expect(physMorning.byTimeBucket.evening.count).toBe(0);

    const last7d = computeSessionExplorerStats(
      sessions,
      { ...DEFAULT_SESSION_EXPLORER_FILTER, period: '7d', protocol: 'pomodoro_25_5' },
      now,
    );
    expect(last7d.count).toBe(2);
    expect(last7d.cleanRatePct).toBe(100);
  });
});
