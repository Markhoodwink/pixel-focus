import { describe, expect, it } from 'vitest';
import {
  computeAchievements,
  computeDailyGoalProgress,
  computeFocusStats,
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
  it('computes all 30 achievements accurately across locked and unlocked states', () => {
    const emptyStats = computeFocusStats([], [], [], new Date(2026, 11, 16, 12, 0, 0));
    const locked = computeAchievements({
      sessions: [],
      distractionEvents: [],
      stats: emptyStats,
      dailyGoalMinutes: 120,
    });
    expect(locked).toHaveLength(30);
    expect(locked.every((b) => !b.unlocked)).toBe(true);
    expect(locked.every((b) => !b.description.includes('Завершите') && !b.description.includes('Удерживайте'))).toBe(true);
    expect(locked.some((b) => b.id === 'five_sessions' && b.title === 'В ритме')).toBe(true);
    expect(locked.some((b) => b.id === 'early_bird' && b.description === 'Начни сессию фокуса между 05:00 и 08:59')).toBe(true);

    const localIso = (day: number, hour: number, minute = 15) =>
      new Date(2026, 11, day, hour, minute, 0).toISOString();

    const sessions: FocusSession[] = [];
    // 7 consecutive days (10..16), day 12 is Saturday, day 13 is Sunday
    for (let d = 10; d <= 16; d += 1) {
      sessions.push(
        makeSession({
          id: `s-day-${d}`,
          modeId: d % 3 === 0 ? 'm3' : d % 2 === 0 ? 'm2' : 'm1',
          protocol: d % 3 === 0 ? 'deep_50_10' : d % 2 === 0 ? 'ultradian_90_20' : 'pomodoro_25_5',
          elapsedSec: d === 16 ? 7200 : 3600,
          startedAt: localIso(d, d === 16 ? 23 : d === 15 ? 6 : 12),
          endedAt: localIso(d, d === 16 ? 23 : d === 15 ? 7 : 13),
          note: `Заметка дня ${d}`,
        }),
      );
    }
    // 4 more early-morning sessions to hit lark_5 (total 5) and noted >= 10 and clean streak >= 10
    for (let i = 0; i < 4; i += 1) {
      sessions.push(
        makeSession({
          id: `s-lark-${i}`,
          elapsedSec: 3600,
          startedAt: localIso(16, 7, i),
          endedAt: localIso(16, 8, i),
          note: `Утренняя заметка ${i}`,
        }),
      );
    }
    // Extra session to cross 600 min & double daily goal (240 min)
    sessions.push(
      makeSession({
        id: 's-extra-1',
        elapsedSec: 14400,
        startedAt: localIso(16, 14),
        endedAt: localIso(16, 18),
      }),
    );

    const events: DistractionEvent[] = Array.from({ length: 150 }, (_, idx) => ({
      id: `ev-${idx}`,
      sessionId: 's-day-16',
      ruleId: 'rule-telegram',
      ruleLabel: 'Telegram',
      processName: 'Telegram.exe',
      windowTitle: 'Telegram',
      action: 'resisted',
      occurredAt: localIso(16, 14),
    }));

    const now = new Date(2026, 11, 16, 23, 30, 0);
    const stats = computeFocusStats(sessions, events, [], now);
    const unlocked = computeAchievements({
      sessions,
      distractionEvents: events,
      stats,
      dailyGoalMinutes: 120,
    });

    expect(unlocked).toHaveLength(30);
    const byId = new Map(unlocked.map((b) => [b.id, b]));
    expect(byId.get('first_spark')?.unlocked).toBe(true);
    expect(byId.get('clean_hour')?.unlocked).toBe(true);
    expect(byId.get('marathon')?.unlocked).toBe(true);
    expect(byId.get('ultramarathon')?.unlocked).toBe(true);
    expect(byId.get('iron_will')?.unlocked).toBe(true);
    expect(byId.get('shield_master')?.unlocked).toBe(true);
    expect(byId.get('fortress')?.unlocked).toBe(true);
    expect(byId.get('streak_3')?.unlocked).toBe(true);
    expect(byId.get('streak_7')?.unlocked).toBe(true);
    expect(byId.get('five_sessions')?.unlocked).toBe(true);
    expect(byId.get('daily_goal_hit')?.unlocked).toBe(true);
    expect(byId.get('double_goal')?.unlocked).toBe(true);
    expect(byId.get('night_owl')?.unlocked).toBe(true);
    expect(byId.get('early_bird')?.unlocked).toBe(true);
    expect(byId.get('lark_5')?.unlocked).toBe(true);
    expect(byId.get('ten_hours')?.unlocked).toBe(true);
    expect(byId.get('five_hours')?.unlocked).toBe(true);
    expect(byId.get('clean_streak_10')?.unlocked).toBe(true);
    expect(byId.get('hat_trick')?.unlocked).toBe(true);
    expect(byId.get('chronicler')?.unlocked).toBe(true);
    expect(byId.get('weekend_warrior')?.unlocked).toBe(true);
    expect(byId.get('rhythm_explorer')?.unlocked).toBe(true);
    expect(byId.get('versatile')?.unlocked).toBe(true);
    // Long-term milestones remain in progress
    expect(byId.get('grandmaster')?.unlocked).toBe(false);
    expect(byId.get('fifty_hours')?.unlocked).toBe(false);
    expect(byId.get('hundred_hours')?.unlocked).toBe(false);
    expect(byId.get('streak_14')?.unlocked).toBe(false);
    expect(byId.get('streak_30')?.unlocked).toBe(false);
    expect(byId.get('sessions_25')?.unlocked).toBe(false);
    expect(byId.get('sessions_100')?.unlocked).toBe(false);
  });

  it('evaluates early_bird strictly by startedAt local hour (05:00-08:59)', () => {
    const localIso = (day: number, hour: number, minute: number) =>
      new Date(2026, 11, day, hour, minute, 0).toISOString();

    // Started at 04:30, ended at 05:30 -> MUST NOT unlock early_bird, SHOULD unlock night_owl
    const beforeFive = [
      makeSession({
        id: 'before-5',
        elapsedSec: 3600,
        startedAt: localIso(16, 4, 30),
        endedAt: localIso(16, 5, 30),
      }),
    ];
    const s1 = computeFocusStats(beforeFive, [], [], new Date(2026, 11, 16, 12, 0, 0));
    const a1 = computeAchievements({ sessions: beforeFive, distractionEvents: [], stats: s1 });
    expect(a1.find((b) => b.id === 'early_bird')?.unlocked).toBe(false);
    expect(a1.find((b) => b.id === 'lark_5')?.progressCurrent).toBe(0);
    expect(a1.find((b) => b.id === 'night_owl')?.unlocked).toBe(true);

    // Started at 08:45, ended at 09:30 -> MUST unlock early_bird
    const startedMorning = [
      makeSession({
        id: 'start-845',
        elapsedSec: 2700,
        startedAt: localIso(16, 8, 45),
        endedAt: localIso(16, 9, 30),
      }),
    ];
    const s2 = computeFocusStats(startedMorning, [], [], new Date(2026, 11, 16, 12, 0, 0));
    const a2 = computeAchievements({ sessions: startedMorning, distractionEvents: [], stats: s2 });
    expect(a2.find((b) => b.id === 'early_bird')?.unlocked).toBe(true);
    expect(a2.find((b) => b.id === 'lark_5')?.progressCurrent).toBe(1);
    expect(a2.find((b) => b.id === 'night_owl')?.unlocked).toBe(false);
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
