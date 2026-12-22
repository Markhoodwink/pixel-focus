import { describe, expect, it } from 'vitest';
import { computeHonestAnalytics } from '../honestAnalytics.js';
import type { DistractionEvent, FocusMode, FocusSession } from '../types.js';

const MODES: FocusMode[] = [
  {
    id: 'm-var',
    name: 'физика — вариант',
    icon: 'target',
    defaultTimerKind: 'timer',
    defaultDurationMinutes: 90,
    workType: 'active',
    physicsSubkind: 'variant',
    perProblemEnabled: true,
    order: 0,
    createdAt: '2026-12-01T08:00:00.000Z',
    updatedAt: '2026-12-01T08:00:00.000Z',
  },
  {
    id: 'm-rev',
    name: 'физика — разбор/ошибки',
    icon: 'pencil',
    defaultTimerKind: 'timer',
    defaultDurationMinutes: 50,
    workType: 'review',
    physicsSubkind: 'review',
    perProblemEnabled: false,
    order: 1,
    createdAt: '2026-12-01T08:00:00.000Z',
    updatedAt: '2026-12-01T08:00:00.000Z',
  },
  {
    id: 'm-web',
    name: 'физика — веб/теория',
    icon: 'book',
    defaultTimerKind: 'timer',
    defaultDurationMinutes: 50,
    workType: 'passive',
    physicsSubkind: 'lecture',
    perProblemEnabled: false,
    order: 2,
    createdAt: '2026-12-01T08:00:00.000Z',
    updatedAt: '2026-12-01T08:00:00.000Z',
  },
];

function makeSession(
  id: string,
  modeId: string,
  localStart: Date,
  minutes: number,
  overrides: Partial<FocusSession> = {},
): FocusSession {
  const mode = MODES.find((m) => m.id === modeId)!;
  const end = new Date(localStart.getTime() + minutes * 60_000);
  return {
    id,
    modeId,
    modeName: mode.name,
    modeIcon: mode.icon,
    timerKind: 'timer',
    targetDurationSec: minutes * 60,
    elapsedSec: minutes * 60,
    status: 'completed',
    startedAt: localStart.toISOString(),
    endedAt: end.toISOString(),
    resistedDistractions: 0,
    snoozedDistractions: 0,
    hadBrokenDistraction: false,
    workType: mode.workType,
    ...overrides,
  };
}

describe('honestAnalytics', () => {
  it('excludes unfinished today from goal completion % and splits weekday/weekend goals and averages', () => {
    // Tuesday 2026-12-22 10:00 local time (unfinished today with only 15 min)
    const now = new Date(2026, 11, 22, 10, 0, 0);
    const sessions: FocusSession[] = [
      // Fri 2026-12-18 (weekday, goal 120m): 120m -> MET
      makeSession('fri', 'm-var', new Date(2026, 11, 18, 16, 0), 120),
      // Sat 2026-12-19 (weekend, goal 240m): 180m -> NOT met
      makeSession('sat', 'm-var', new Date(2026, 11, 19, 10, 0), 180),
      // Sun 2026-12-20 (weekend, goal 240m): 240m -> MET
      makeSession('sun', 'm-var', new Date(2026, 11, 20, 10, 0), 240),
      // Mon 2026-12-21 (weekday, goal 120m): 60m -> NOT met, but >=30m activity
      makeSession('mon', 'm-rev', new Date(2026, 11, 21, 15, 0), 60),
      // Tue 2026-12-22 (TODAY, unfinished): 15m -> MUST NOT affect goal completion % or averages
      makeSession('tue-today', 'm-var', new Date(2026, 11, 22, 9, 0), 15),
    ];

    const res = computeHonestAnalytics({
      sessions,
      distractionEvents: [],
      modes: MODES,
      settings: { dailyGoalMinutes: 120, weekdayGoalMin: 120, weekendGoalMin: 240 },
      fromDateKey: '2026-12-18',
      toDateKey: '2026-12-22',
      now,
    });

    // Only 4 completed days: Fri, Sat, Sun, Mon (today excluded!)
    expect(res.completedDays.totalCompletedDays).toBe(4);
    expect(res.completedDays.daysMetGoal).toBe(2);
    expect(res.completedDays.goalCompletionPercent).toBe(50);

    // Weekday avg: (120 + 60) / 2 = 90
    expect(res.completedDays.weekdayDaysCount).toBe(2);
    expect(res.completedDays.weekdayAvgMin).toBe(90);

    // Weekend avg: (180 + 240) / 2 = 210
    expect(res.completedDays.weekendDaysCount).toBe(2);
    expect(res.completedDays.weekendAvgMin).toBe(210);

    // Dual streaks: Fri(120), Sat(180), Sun(240), Mon(60) all >= 30m -> activityStreak = 4
    // Goal streak: Mon failed (60 < 120) and today is 15m -> goalStreak = 0
    expect(res.streaks.activityStreakDays).toBe(4);
    expect(res.streaks.goalStreakDays).toBe(0);
  });

  it('computes dual streaks cleanly when today already meets goal', () => {
    const now = new Date(2026, 11, 22, 18, 0, 0); // Tue
    const sessions: FocusSession[] = [
      makeSession('sun', 'm-var', new Date(2026, 11, 20, 10, 0), 240), // Sun weekend 240m met
      makeSession('mon', 'm-var', new Date(2026, 11, 21, 10, 0), 120), // Mon weekday 120m met
      makeSession('tue', 'm-var', new Date(2026, 11, 22, 10, 0), 120), // Tue weekday 120m met
    ];
    const res = computeHonestAnalytics({
      sessions,
      distractionEvents: [],
      modes: MODES,
      settings: { weekdayGoalMin: 120, weekendGoalMin: 240 },
      now,
    });
    expect(res.streaks.goalStreakDays).toBe(3);
    expect(res.streaks.activityStreakDays).toBe(3);
  });

  it('splits work types and computes physics error-review share %', () => {
    const now = new Date(2026, 11, 22, 18, 0, 0);
    const sessions: FocusSession[] = [
      makeSession('a', 'm-var', new Date(2026, 11, 21, 10, 0), 60),
      makeSession('r', 'm-rev', new Date(2026, 11, 21, 12, 0), 30),
      makeSession('p', 'm-web', new Date(2026, 11, 21, 14, 0), 30),
    ];
    const res = computeHonestAnalytics({
      sessions,
      distractionEvents: [],
      modes: MODES,
      settings: { weekdayGoalMin: 120, weekendGoalMin: 240 },
      now,
    });
    expect(res.workType.activeSec).toBe(3600);
    expect(res.workType.reviewSec).toBe(1800);
    expect(res.workType.passiveSec).toBe(1800);
    expect(res.workType.activePercent).toBe(50);
    expect(res.workType.reviewPercent).toBe(25);
    expect(res.workType.passivePercent).toBe(25);
    // All 3 are physics -> 30/120 = 25%
    expect(res.physics.physicsReviewSharePercent).toBe(25);
  });

  it('requires n >= 5 for peak hours ranking and excludes false_positive_music from distractions/hour', () => {
    const now = new Date(2026, 11, 22, 20, 0, 0);
    const sessions: FocusSession[] = [
      // 4 evening sessions (n < 5 -> ineligible even though long)
      ...Array.from({ length: 4 }, (_, i) =>
        makeSession(`eve-${i}`, 'm-var', new Date(2026, 11, 18 + i, 19, 0), 90, { focusQuality: 3 }),
      ),
      // 5 morning sessions (n = 5 -> eligible!)
      ...Array.from({ length: 5 }, (_, i) =>
        makeSession(`morn-${i}`, 'm-var', new Date(2026, 11, 17 + i, 8, 0), 60, { focusQuality: 3 }),
      ),
    ];

    const events: DistractionEvent[] = [
      // Music false positive during morning -> MUST be excluded!
      {
        id: 'fp-1',
        sessionId: 'morn-0',
        ruleId: 'rule-youtube',
        ruleLabel: 'YouTube',
        processName: 'firefox.exe',
        windowTitle: 'Lofi Study Radio - YouTube',
        action: 'false_positive_music',
        classification: 'false_positive_music',
        occurredAt: new Date(2026, 11, 17, 8, 10).toISOString(),
      },
      // Real distraction during morning
      {
        id: 'real-1',
        sessionId: 'morn-1',
        ruleId: 'rule-telegram',
        ruleLabel: 'Telegram',
        processName: 'Telegram.exe',
        windowTitle: 'Telegram',
        action: 'resisted',
        classification: 'real',
        occurredAt: new Date(2026, 11, 18, 8, 20).toISOString(),
      },
    ];

    const res = computeHonestAnalytics({
      sessions,
      distractionEvents: events,
      modes: MODES,
      settings: { weekdayGoalMin: 120, weekendGoalMin: 240 },
      now,
    });

    expect(res.peakTimeBucketId).toBe('morning');
    const morning = res.timeOfDayBuckets.find((b) => b.id === 'morning')!;
    const evening = res.timeOfDayBuckets.find((b) => b.id === 'evening')!;
    expect(morning.hasEnoughData).toBe(true);
    expect(morning.realDistractionsCount).toBe(1);
    expect(morning.realDistractionsPerHour).toBe(0.2); // 1 / 5h
    expect(evening.hasEnoughData).toBe(false);
    expect(res.distractions.excludedMusicCount).toBe(1);
    expect(res.distractions.totalRealCount).toBe(1);
  });
});
