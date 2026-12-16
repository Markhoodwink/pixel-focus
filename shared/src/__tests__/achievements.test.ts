import { describe, expect, it } from 'vitest';
import {
  computeAchievements,
  computeDailyGoalProgress,
  computeFocusStats,
  createDefaultMascotState,
  DistractionEvent,
  FocusMode,
  FocusSession,
  getRecentSessions,
} from '../index.js';

function makeSession(overrides: Partial<FocusSession> & { id: string }): FocusSession {
  return {
    modeId: 'm1',
    modeName: 'Физика',
    modeIcon: 'flask',
    timerKind: 'timer',
    targetDurationSec: 2700,
    elapsedSec: 2700,
    status: 'completed',
    startedAt: '2026-12-16T10:00:00.000Z',
    endedAt: '2026-12-16T10:45:00.000Z',
    resistedDistractions: 0,
    snoozedDistractions: 0,
    hadBrokenDistraction: false,
    ...overrides,
  };
}

describe('achievements, daily goal & session journal', () => {
  it('computes all 12 achievements accurately across locked and unlocked states', () => {
    const emptyStats = computeFocusStats([], [], [], new Date(2026, 11, 16, 12, 0, 0));
    const locked = computeAchievements({
      sessions: [],
      distractionEvents: [],
      stats: emptyStats,
      mascot: createDefaultMascotState(),
      dailyGoalMinutes: 120,
    });
    expect(locked).toHaveLength(12);
    expect(locked.every((b) => !b.unlocked)).toBe(true);

    const localIso = (day: number, hour: number) =>
      new Date(2026, 11, day, hour, 15, 0).toISOString();

    const sessions: FocusSession[] = [];
    for (let d = 10; d <= 16; d += 1) {
      sessions.push(
        makeSession({
          id: `s-day-${d}`,
          elapsedSec: d === 16 ? 5400 : 3600,
          startedAt: localIso(d, d === 16 ? 23 : d === 15 ? 6 : 12),
          endedAt: localIso(d, d === 16 ? 23 : d === 15 ? 6 : 12),
          note: d === 16 ? 'Решил 8 задач по физике' : undefined,
        }),
      );
    }
    // Add extra session to cross 600 min (10+ hours)
    sessions.push(
      makeSession({
        id: 's-extra-1',
        elapsedSec: 10800,
        startedAt: localIso(16, 14),
        endedAt: localIso(16, 14),
      }),
    );

    const events: DistractionEvent[] = Array.from({ length: 50 }, (_, idx) => ({
      id: `ev-${idx}`,
      sessionId: 's-day-16',
      ruleId: 'rule-telegram',
      ruleLabel: 'Telegram',
      processName: 'Telegram.exe',
      windowTitle: 'Telegram',
      action: 'resisted',
      occurredAt: localIso(16, 14),
    }));

    const mascot = {
      ...createDefaultMascotState(),
      totalFeeds: 5,
    };

    const now = new Date(2026, 11, 16, 23, 30, 0);
    const stats = computeFocusStats(sessions, events, [], now);
    const unlocked = computeAchievements({
      sessions,
      distractionEvents: events,
      stats,
      mascot,
      dailyGoalMinutes: 120,
    });

    expect(unlocked).toHaveLength(12);
    expect(unlocked.every((b) => b.unlocked)).toBe(true);
  });

  it('computes daily goal progress and recent session journal items', () => {
    const partial = computeDailyGoalProgress(3600, 120);
    expect(partial).toEqual({
      goalMinutes: 120,
      todayMinutes: 60,
      todayGoalPercent: 50,
      todayGoalCompleted: false,
    });

    const completed = computeDailyGoalProgress(7500, 120);
    expect(completed).toEqual({
      goalMinutes: 120,
      todayMinutes: 125,
      todayGoalPercent: 100,
      todayGoalCompleted: true,
    });

    const modes: FocusMode[] = [
      {
        id: 'm1',
        name: 'Квантовая физика',
        icon: 'flask',
        defaultTimerKind: 'timer',
        defaultDurationMinutes: 45,
        order: 0,
        createdAt: '2026-12-01T10:00:00.000Z',
        updatedAt: '2026-12-01T10:00:00.000Z',
      },
    ];

    const sessions: FocusSession[] = [
      makeSession({
        id: 's-old',
        endedAt: '2026-12-15T10:00:00.000Z',
        note: 'Старая заметка',
      }),
      makeSession({
        id: 's-cancel',
        status: 'cancelled',
        elapsedSec: 300,
        endedAt: '2026-12-16T11:00:00.000Z',
      }),
      makeSession({
        id: 's-new',
        endedAt: '2026-12-16T12:00:00.000Z',
        note: '  Новая заметка  ',
      }),
    ];

    const recent = getRecentSessions(sessions, modes, 10);
    expect(recent).toHaveLength(2);
    expect(recent[0].id).toBe('s-new');
    expect(recent[0].modeName).toBe('Квантовая физика');
    expect(recent[0].note).toBe('Новая заметка');
    expect(recent[1].id).toBe('s-old');
  });
});
