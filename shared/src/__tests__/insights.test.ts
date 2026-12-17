import { describe, expect, it } from 'vitest';
import {
  ActiveSession,
  computeStudyInsights,
  FocusMode,
  FocusSession,
} from '../index.js';

function makeMode(id: string, name: string, createdAt = '2026-11-01T10:00:00.000Z'): FocusMode {
  return {
    id,
    name,
    icon: 'book',
    defaultTimerKind: 'timer',
    defaultDurationMinutes: 25,
    order: 0,
    createdAt,
    updatedAt: createdAt,
  };
}

function makeSession(
  id: string,
  modeId: string,
  modeName: string,
  startDate: Date,
  durationMin: number,
  opts: Partial<FocusSession> = {},
): FocusSession {
  const endDate = new Date(startDate.getTime() + durationMin * 60_000);
  return {
    id,
    modeId,
    modeName,
    modeIcon: 'book',
    timerKind: 'timer',
    targetDurationSec: durationMin * 60,
    elapsedSec: durationMin * 60,
    status: 'completed',
    startedAt: startDate.toISOString(),
    endedAt: endDate.toISOString(),
    resistedDistractions: 0,
    snoozedDistractions: 0,
    hadBrokenDistraction: false,
    ...opts,
  };
}

describe('computeStudyInsights algorithmic coach', () => {
  const now = new Date(2026, 11, 17, 16, 0, 0);

  it('returns empty insights when there is no history', () => {
    const res = computeStudyInsights({
      sessions: [],
      distractionEvents: [],
      modes: [],
      dailyGoalMinutes: 120,
      dailyFatigueMinutes: 360,
      now,
    });
    expect(res).toEqual([]);
  });

  it('flags overwork_daily when today reaches dailyFatigueMinutes (default 6h = 360m)', () => {
    const s1 = makeSession('o1', 'm1', 'Физика', new Date(2026, 11, 17, 8, 0), 200);
    const s2 = makeSession('o2', 'm1', 'Физика', new Date(2026, 11, 17, 12, 30), 175);
    const insights = computeStudyInsights({
      sessions: [s1, s2],
      distractionEvents: [],
      modes: [makeMode('m1', 'Физика')],
      dailyGoalMinutes: 120,
      dailyFatigueMinutes: 360,
      now,
    });

    const overwork = insights.find((i) => i.category === 'overwork_daily');
    expect(overwork).toBeDefined();
    expect(overwork?.severity).toBe('warning');
    expect(overwork?.priority).toBe(100);
    expect(overwork?.message).toContain('6 ч 15 мин');
    expect(overwork?.metricBadge).toBe('6 ч 15 мин');
  });

  it('flags continuous_overload for >150m marathon with <5m gap and for active >=120m focus', () => {
    const b1Start = new Date(now.getTime() - 170 * 60_000);
    const b2Start = new Date(now.getTime() - 88 * 60_000);
    const s1 = makeSession('c1', 'm1', 'Матан', b1Start, 80);
    const s2 = makeSession('c2', 'm1', 'Матан', b2Start, 80);

    const insights = computeStudyInsights({
      sessions: [s1, s2],
      distractionEvents: [],
      modes: [makeMode('m1', 'Матан')],
      dailyGoalMinutes: 120,
      now,
    });
    const overload = insights.find((i) => i.category === 'continuous_overload');
    expect(overload).toBeDefined();
    expect(overload?.severity).toBe('warning');
    expect(overload?.message).toContain('15–20 минут');

    const activeLong: ActiveSession = {
      id: 'act-long',
      modeId: 'm1',
      modeName: 'Матан',
      modeIcon: 'book',
      timerKind: 'stopwatch',
      targetDurationSec: null,
      status: 'running',
      startedAt: new Date(now.getTime() - 125 * 60_000).toISOString(),
      lastResumedAt: new Date(now.getTime() - 125 * 60_000).toISOString(),
      accumulatedElapsedSec: 0,
      resistedDistractions: 0,
      snoozedDistractions: 0,
      phase: 'focus',
    };
    const activeInsights = computeStudyInsights({
      sessions: [],
      distractionEvents: [],
      modes: [makeMode('m1', 'Матан')],
      dailyGoalMinutes: 120,
      activeSession: activeLong,
      now,
    });
    expect(activeInsights.some((i) => i.category === 'continuous_overload')).toBe(true);
  });

  it('flags weekly_slump when last 7 days drop >= 35% vs rolling prior baseline', () => {
    const sessions: FocusSession[] = [
      // Week -2 (days 8..13 ago): 400 min
      makeSession('w2-1', 'm1', 'Код', new Date(2026, 11, 8, 10, 0), 200),
      makeSession('w2-2', 'm1', 'Код', new Date(2026, 11, 9, 10, 0), 200),
      // Week -3 (days 15..20 ago): 400 min
      makeSession('w3-1', 'm1', 'Код', new Date(2026, 11, 1, 10, 0), 200),
      makeSession('w3-2', 'm1', 'Код', new Date(2026, 11, 2, 10, 0), 200),
      // Current week: only 80 min
      makeSession('cur-1', 'm1', 'Код', new Date(2026, 11, 16, 10, 0), 80),
    ];

    const insights = computeStudyInsights({
      sessions,
      distractionEvents: [],
      modes: [makeMode('m1', 'Код')],
      dailyGoalMinutes: 120,
      now,
    });

    const slump = insights.find((i) => i.category === 'weekly_slump');
    expect(slump).toBeDefined();
    expect(slump?.severity).toBe('nudge');
    expect(slump?.message).toContain('1 ч 20 мин');
    expect(slump?.message).toContain('6 ч 40 мин');
    expect(slump?.metricBadge).toBe('−80%');
  });

  it('flags inactivity_gap when >= 3 historical sessions exist and last >= 2 days have 0 min', () => {
    const sessions: FocusSession[] = [
      makeSession('g1', 'm1', 'Код', new Date(2026, 11, 12, 11, 0), 30),
      makeSession('g2', 'm1', 'Код', new Date(2026, 11, 13, 11, 0), 30),
      makeSession('g3', 'm1', 'Код', new Date(2026, 11, 14, 11, 0), 30),
    ];
    const insights = computeStudyInsights({
      sessions,
      distractionEvents: [],
      modes: [makeMode('m1', 'Код')],
      dailyGoalMinutes: 120,
      now,
    });
    const gap = insights.find((i) => i.category === 'inactivity_gap');
    expect(gap).toBeDefined();
    expect(gap?.severity).toBe('nudge');
    expect(gap?.metricBadge).toBe('3 дн.');
    expect(gap?.message).toContain('Уже 3 дня без единой фокус-сессии');
  });

  it('flags late_night_fatigue when >= 3 night sessions (23:00-04:59) perform worse than daytime', () => {
    const sessions: FocusSession[] = [
      makeSession('d1', 'm1', 'Код', new Date(2026, 11, 10, 10, 0), 45, { focusQuality: 3 }),
      makeSession('d2', 'm1', 'Код', new Date(2026, 11, 11, 14, 0), 45, { focusQuality: 3 }),
      makeSession('n1', 'm1', 'Код', new Date(2026, 11, 12, 23, 30), 30, {
        status: 'broken',
        hadBrokenDistraction: true,
        focusQuality: 1,
      }),
      makeSession('n2', 'm1', 'Код', new Date(2026, 11, 14, 1, 15), 30, {
        status: 'broken',
        hadBrokenDistraction: true,
        focusQuality: 1,
      }),
      makeSession('n3', 'm1', 'Код', new Date(2026, 11, 16, 2, 0), 30, {
        status: 'completed',
        focusQuality: 2,
      }),
    ];

    const insights = computeStudyInsights({
      sessions,
      distractionEvents: [],
      modes: [makeMode('m1', 'Код')],
      dailyGoalMinutes: 120,
      now,
    });
    const night = insights.find((i) => i.category === 'late_night_fatigue');
    expect(night).toBeDefined();
    expect(night?.severity).toBe('nudge');
    expect(night?.metricBadge).toBe('23:00–05:00');
  });

  it('flags subject_imbalance when one mode >= 80% of week and another mode unused >= 4 days', () => {
    const modes = [makeMode('m-phys', 'физика'), makeMode('m-rus', 'русский')];
    const sessions: FocusSession[] = [
      makeSession('p1', 'm-phys', 'физика', new Date(2026, 11, 15, 10, 0), 120),
      makeSession('p2', 'm-phys', 'физика', new Date(2026, 11, 16, 10, 0), 120),
      makeSession('r1', 'm-rus', 'русский', new Date(2026, 11, 12, 10, 0), 30),
    ];

    const insights = computeStudyInsights({
      sessions,
      distractionEvents: [],
      modes,
      dailyGoalMinutes: 120,
      now,
    });
    const imbalance = insights.find((i) => i.category === 'subject_imbalance');
    expect(imbalance).toBeDefined();
    expect(imbalance?.severity).toBe('info');
    expect(imbalance?.message).toContain('физика');
    expect(imbalance?.message).toContain('русский');
    expect(imbalance?.message).toContain('5 дней');
  });

  it('identifies best_protocol_peak and positive_momentum accurately', () => {
    const sessions: FocusSession[] = [
      // Prior week baseline: 120 min total
      makeSession('pw1', 'm1', 'Матан', new Date(2026, 11, 8, 9, 0), 60, {
        protocol: 'pomodoro_25_5',
        focusQuality: 2,
      }),
      makeSession('pw2', 'm1', 'Матан', new Date(2026, 11, 9, 9, 0), 60, {
        protocol: 'pomodoro_25_5',
        focusQuality: 2,
      }),
      // Current week: 3 days meeting 60m goal + 200m total (>120 * 1.2) using deep_50_10 in morning
      makeSession('cw1', 'm1', 'Матан', new Date(2026, 11, 15, 9, 0), 60, {
        protocol: 'deep_50_10',
        focusQuality: 3,
      }),
      makeSession('cw2', 'm1', 'Матан', new Date(2026, 11, 16, 9, 30), 70, {
        protocol: 'deep_50_10',
        focusQuality: 3,
      }),
      makeSession('cw3', 'm1', 'Матан', new Date(2026, 11, 17, 10, 0), 70, {
        protocol: 'deep_50_10',
        focusQuality: 3,
      }),
      makeSession('cw4', 'm1', 'Матан', new Date(2026, 11, 16, 19, 0), 30, {
        protocol: 'pomodoro_25_5',
        status: 'broken',
        hadBrokenDistraction: true,
        focusQuality: 1,
      }),
    ];

    const insights = computeStudyInsights({
      sessions,
      distractionEvents: [],
      modes: [makeMode('m1', 'Матан')],
      dailyGoalMinutes: 60,
      now,
    });

    const bestProto = insights.find((i) => i.category === 'best_protocol_peak');
    expect(bestProto).toBeDefined();
    expect(bestProto?.metricBadge).toBe('50/10');
    expect(bestProto?.message).toContain('утро');

    const momentum = insights.find((i) => i.category === 'positive_momentum');
    expect(momentum).toBeDefined();
    expect(momentum?.severity).toBe('positive');
  });
});
