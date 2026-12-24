import { describe, expect, it } from 'vitest';
import {
  canSaveDailyWrapUp,
  computeDayTimerAnchor,
  computeHonestAnalytics,
  computeOffTimerPeriodSummary,
  createInitialSyncState,
  getDailyWrapUpStatus,
  getMorningFirstStepCue,
  shouldFireDailyWrapUpReminder,
} from '../index.js';
import { applyMutation } from '../reducer.js';
import type { DailyWrapUp } from '../dailyWrapUp.js';
import type { ActiveSession, FocusMode, FocusSession } from '../types.js';

const MODES: FocusMode[] = [
  {
    id: 'm-phys',
    name: 'физика — задачи',
    icon: 'flask',
    defaultTimerKind: 'timer',
    defaultDurationMinutes: 50,
    workType: 'active',
    physicsSubkind: 'problems',
    order: 0,
    createdAt: '2026-12-01T08:00:00.000Z',
    updatedAt: '2026-12-01T08:00:00.000Z',
  },
  {
    id: 'm-rev',
    name: 'физика — разбор/ошибки',
    icon: 'pencil',
    defaultTimerKind: 'timer',
    defaultDurationMinutes: 30,
    workType: 'review',
    physicsSubkind: 'review',
    order: 1,
    createdAt: '2026-12-01T08:00:00.000Z',
    updatedAt: '2026-12-01T08:00:00.000Z',
  },
];

describe('dailyWrapUp', () => {
  it('saves wrap-up via dailyWrapUp:upsert, clamps off-timer minutes, strips empty artifacts, and keeps timer stats pure', () => {
    const base = createInitialSyncState('2026-12-24T10:00:00.000Z');
    const timerSession: FocusSession = {
      id: 's-1',
      modeId: 'm-phys',
      modeName: 'физика — задачи',
      modeIcon: 'flask',
      timerKind: 'timer',
      targetDurationSec: 3000,
      elapsedSec: 3000, // 50 min pure timer
      status: 'completed',
      startedAt: new Date(2026, 11, 24, 15, 0).toISOString(),
      endedAt: new Date(2026, 11, 24, 15, 50).toISOString(),
      resistedDistractions: 0,
      snoozedDistractions: 0,
      hadBrokenDistraction: false,
      workType: 'active',
      isDraft: true,
    };
    const stateWithData = { ...base, modes: MODES, sessions: [timerSession] };

    const firstRes = applyMutation(stateWithData, {
      id: 'mut-1',
      timestamp: '2026-12-24T21:35:00.000Z',
      clientId: 'pc-1',
      type: 'dailyWrapUp:upsert',
      payload: {
        dateKey: '2026-12-24',
        dayOutcome: 'partial',
        energyEvening: 2,
        blockers: ['none', 'phone', 'phone'],
        offTimerEntries: [
          {
            id: 'e-valid-low',
            modeId: 'm-phys',
            modeName: 'физика — задачи',
            workType: 'active',
            durationMin: 2, // should clamp to 5
            artifact: '  3 задачи ЗФТШ  ',
          },
          {
            id: 'e-empty',
            modeId: 'm-phys',
            modeName: 'физика — задачи',
            workType: 'active',
            durationMin: 30,
            artifact: '   ', // should be stripped
          },
          {
            id: 'e-valid-high',
            modeId: 'm-rev',
            modeName: 'физика — разбор/ошибки',
            workType: 'review',
            durationMin: 400, // should clamp to 240
            artifact: 'разобрал ошибки В2',
          },
        ],
        mainResult: '  Решил вариант и 3 задачи  ',
        nextDayFirstStep: '  Начать с №4  ',
      },
    });

    expect(firstRes.applied).toBe(true);
    const saved = firstRes.state.dailyWrapUps?.['2026-12-24'];
    expect(saved).toBeDefined();
    expect(saved?.blockers).toEqual(['phone']);
    expect(saved?.offTimerEntries).toHaveLength(2);
    expect(saved?.offTimerEntries[0].durationMin).toBe(5);
    expect(saved?.offTimerEntries[0].artifact).toBe('3 задачи ЗФТШ');
    expect(saved?.offTimerEntries[1].durationMin).toBe(240);
    expect(saved?.mainResult).toBe('Решил вариант и 3 задачи');
    expect(saved?.nextDayFirstStep).toBe('Начать с №4');

    // Update preserves createdAt
    const secondRes = applyMutation(firstRes.state, {
      id: 'mut-2',
      timestamp: '2026-12-24T22:00:00.000Z',
      clientId: 'android-1',
      type: 'dailyWrapUp:upsert',
      payload: {
        dateKey: '2026-12-24',
        dayOutcome: 'done',
        energyEvening: 3,
        blockers: ['none'],
        offTimerEntries: [
          {
            id: 'e-1',
            modeId: 'm-phys',
            modeName: 'физика — задачи',
            workType: 'active',
            durationMin: 30,
            artifact: '2 задачи на динамику',
          },
        ],
        mainResult: 'Закрыл весь план',
      },
    });
    expect(secondRes.state.dailyWrapUps?.['2026-12-24'].createdAt).toBe('2026-12-24T21:35:00.000Z');
    expect(secondRes.state.dailyWrapUps?.['2026-12-24'].updatedAt).toBe('2026-12-24T22:00:00.000Z');

    // Pure timer stats remain UNTOUCHED by off-timer memory minutes
    const honest = computeHonestAnalytics({
      sessions: secondRes.state.sessions,
      distractionEvents: [],
      modes: MODES,
      settings: secondRes.state.settings,
      fromDateKey: '2026-12-24',
      toDateKey: '2026-12-24',
      now: new Date(2026, 11, 24, 22, 10),
    });
    expect(honest.totalMinutes).toBe(50);

    const offSummary = computeOffTimerPeriodSummary({
      dailyWrapUps: secondRes.state.dailyWrapUps,
      fromDateKey: '2026-12-24',
      toDateKey: '2026-12-24',
    });
    expect(offSummary.offTimerTotalMin).toBe(30);
    expect(offSummary.offTimerActiveMin).toBe(30);
    expect(offSummary.filledDaysPercent).toBe(100);

    const anchor = computeDayTimerAnchor(secondRes.state.sessions, MODES, '2026-12-24');
    expect(anchor.totalTimerSec).toBe(3000);
    expect(anchor.draftSessions).toHaveLength(1);
  });

  it('rejects vague UI save states via canSaveDailyWrapUp', () => {
    expect(
      canSaveDailyWrapUp({ dayOutcome: 'done', energyEvening: 2, mainResult: '  ' }),
    ).toBe(false);
    expect(
      canSaveDailyWrapUp({ dayOutcome: 'missed', energyEvening: 1, mainResult: '' }),
    ).toBe(true);
    expect(
      canSaveDailyWrapUp({
        dayOutcome: 'done',
        energyEvening: 3,
        mainResult: 'Готово',
        offTimerEntries: [{ artifact: '   ' }],
      }),
    ).toBe(false);
  });

  it('triggers smart reminder once after 21:30, skips if filled or disabled, and defers during active focus', () => {
    const settings = { dailyWrapUpEnabled: true, dailyWrapUpTime: '21:30' };
    const before = new Date(2026, 11, 24, 21, 29);
    const atTime = new Date(2026, 11, 24, 21, 30);
    const after = new Date(2026, 11, 24, 22, 5);

    expect(
      shouldFireDailyWrapUpReminder({ settings, dailyWrapUps: {}, activeSession: null, now: before }),
    ).toBe(false);

    expect(
      shouldFireDailyWrapUpReminder({ settings, dailyWrapUps: {}, activeSession: null, now: atTime }),
    ).toBe(true);

    // Already notified today
    expect(
      shouldFireDailyWrapUpReminder({
        settings,
        dailyWrapUps: {},
        activeSession: null,
        now: after,
        lastNotifiedDateKey: '2026-12-24',
      }),
    ).toBe(false);

    // Disabled
    expect(
      shouldFireDailyWrapUpReminder({
        settings: { dailyWrapUpEnabled: false, dailyWrapUpTime: '21:30' },
        dailyWrapUps: {},
        activeSession: null,
        now: after,
      }),
    ).toBe(false);

    // Already saved today (e.g., synced from Android)
    expect(
      shouldFireDailyWrapUpReminder({
        settings,
        dailyWrapUps: {
          '2026-12-24': {
            dateKey: '2026-12-24',
            createdAt: '2026-12-24T21:10:00Z',
            updatedAt: '2026-12-24T21:10:00Z',
            dayOutcome: 'done',
            energyEvening: 2,
            blockers: ['none'],
            offTimerEntries: [],
            mainResult: 'Факт',
          },
        },
        activeSession: null,
        now: after,
      }),
    ).toBe(false);

    // Running focus session -> defer
    const runningFocus: ActiveSession = {
      id: 'act-1',
      modeId: 'm-phys',
      modeName: 'Физика',
      modeIcon: 'flask',
      timerKind: 'timer',
      targetDurationSec: 1500,
      status: 'running',
      startedAt: '2026-12-24T21:15:00Z',
      lastResumedAt: '2026-12-24T21:15:00Z',
      accumulatedElapsedSec: 0,
      resistedDistractions: 0,
      snoozedDistractions: 0,
      phase: 'focus',
    };
    expect(
      shouldFireDailyWrapUpReminder({
        settings,
        dailyWrapUps: {},
        activeSession: runningFocus,
        now: after,
      }),
    ).toBe(false);

    // Paused focus or break -> allowed
    expect(
      shouldFireDailyWrapUpReminder({
        settings,
        dailyWrapUps: {},
        activeSession: { ...runningFocus, status: 'paused' },
        now: after,
      }),
    ).toBe(true);
    expect(
      shouldFireDailyWrapUpReminder({
        settings,
        dailyWrapUps: {},
        activeSession: { ...runningFocus, phase: 'break' },
        now: after,
      }),
    ).toBe(true);
  });

  it('returns yesterday morning cue and pending dot status', () => {
    const wrapUps: Record<string, DailyWrapUp> = {
      '2026-12-23': {
        dateKey: '2026-12-23',
        createdAt: '2026-12-23T21:30:00Z',
        updatedAt: '2026-12-23T21:30:00Z',
        dayOutcome: 'done',
        energyEvening: 2,
        blockers: ['none'],
        offTimerEntries: [],
        mainResult: 'Вариант готов',
        nextDayFirstStep: 'Перерешать №5 из В2',
      },
    };
    const morning = new Date(2026, 11, 24, 9, 0);
    const cue = getMorningFirstStepCue(wrapUps, morning);
    expect(cue).toEqual({
      sourceDateKey: '2026-12-23',
      todayKey: '2026-12-24',
      text: 'Перерешать №5 из В2',
    });

    const lateEvening = getDailyWrapUpStatus(
      wrapUps,
      new Date(2026, 11, 24, 21, 10),
    );
    expect(lateEvening.isSavedToday).toBe(false);
    expect(lateEvening.showPendingDot).toBe(true);
  });
});
