import { describe, expect, it } from 'vitest';
import { computeFocusStats, DistractionEvent, FocusMode, FocusSession } from '../index.js';

describe('computeFocusStats', () => {
  const modes: FocusMode[] = [
    {
      id: 'm1',
      name: 'Код',
      icon: 'code',
      defaultTimerKind: 'timer',
      defaultDurationMinutes: 45,
      order: 0,
      createdAt: '2026-12-01T10:00:00.000Z',
      updatedAt: '2026-12-01T10:00:00.000Z',
    },
    {
      id: 'm2',
      name: 'Чтение',
      icon: 'book',
      defaultTimerKind: 'stopwatch',
      defaultDurationMinutes: 30,
      order: 1,
      createdAt: '2026-12-01T10:00:00.000Z',
      updatedAt: '2026-12-01T10:00:00.000Z',
    },
  ];

  it('aggregates today/7d/30d/allTime, streaks, heatmap, and discipline score', () => {
    const now = new Date(2026, 11, 14, 15, 0, 0);
    const isoAt = (day: number, hour = 12) =>
      new Date(2026, 11, day, hour, 0, 0).toISOString();

    const sessions: FocusSession[] = [
      {
        id: 's-today',
        modeId: 'm1',
        modeName: 'Код',
        modeIcon: 'code',
        timerKind: 'timer',
        targetDurationSec: 1800,
        elapsedSec: 1800,
        status: 'completed',
        startedAt: isoAt(14, 10),
        endedAt: isoAt(14, 10),
        resistedDistractions: 2,
        snoozedDistractions: 0,
        hadBrokenDistraction: false,
      },
      {
        id: 's-yesterday',
        modeId: 'm2',
        modeName: 'Чтение',
        modeIcon: 'book',
        timerKind: 'stopwatch',
        targetDurationSec: null,
        elapsedSec: 900,
        status: 'completed_early',
        startedAt: isoAt(13, 14),
        endedAt: isoAt(13, 14),
        resistedDistractions: 0,
        snoozedDistractions: 1,
        hadBrokenDistraction: false,
      },
      {
        id: 's-broken',
        modeId: 'm1',
        modeName: 'Код',
        modeIcon: 'code',
        timerKind: 'timer',
        targetDurationSec: 1800,
        elapsedSec: 600,
        status: 'broken',
        startedAt: isoAt(10, 11),
        endedAt: isoAt(10, 11),
        resistedDistractions: 0,
        snoozedDistractions: 0,
        hadBrokenDistraction: true,
      },
      {
        id: 's-short-ignored',
        modeId: 'm1',
        modeName: 'Код',
        modeIcon: 'code',
        timerKind: 'timer',
        targetDurationSec: 1500,
        elapsedSec: 30,
        status: 'cancelled',
        startedAt: isoAt(14, 9),
        endedAt: isoAt(14, 9),
        resistedDistractions: 0,
        snoozedDistractions: 0,
        hadBrokenDistraction: false,
      },
    ];

    const events: DistractionEvent[] = [
      {
        id: 'e1',
        sessionId: 's-today',
        ruleId: 'r1',
        ruleLabel: 'Telegram',
        processName: 'Telegram.exe',
        windowTitle: 'Telegram',
        action: 'resisted',
        occurredAt: isoAt(14, 10),
      },
      {
        id: 'e2',
        sessionId: 's-today',
        ruleId: 'r1',
        ruleLabel: 'Telegram',
        processName: 'Telegram.exe',
        windowTitle: 'Telegram',
        action: 'resisted',
        occurredAt: isoAt(14, 10),
      },
      {
        id: 'e3',
        sessionId: 's-yesterday',
        ruleId: 'r2',
        ruleLabel: 'YouTube',
        processName: 'chrome.exe',
        windowTitle: 'YouTube',
        action: 'snoozed',
        occurredAt: isoAt(13, 14),
      },
      {
        id: 'e4',
        sessionId: 's-broken',
        ruleId: 'r3',
        ruleLabel: 'Steam',
        processName: 'steam.exe',
        windowTitle: 'Steam',
        action: 'broken',
        occurredAt: isoAt(10, 11),
      },
    ];

    const stats = computeFocusStats(sessions, events, modes, now);
    expect(stats.todaySec).toBe(1800);
    expect(stats.last7DaysSec).toBe(3300);
    expect(stats.last30DaysSec).toBe(3300);
    expect(stats.allTimeSec).toBe(3300);
    expect(stats.totalCompletedSessions).toBe(3);
    expect(stats.currentStreakDays).toBe(2);
    expect(stats.bestStreakDays).toBe(2);
    expect(stats.heatmapDays).toHaveLength(84);
    expect(stats.dailyBars).toHaveLength(14);
    expect(stats.modeBreakdown[0].modeId).toBe('m1');
    expect(stats.modeBreakdown[0].totalSec).toBe(2400);
    expect(stats.discipline).toEqual({
      cleanSessionsCount: 2,
      totalFinishedCount: 3,
      cleanPercent: 67,
      resistedCount: 2,
      snoozedCount: 1,
      brokenCount: 1,
    });
  });
});
