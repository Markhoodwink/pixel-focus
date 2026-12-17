import { describe, expect, it } from 'vitest';
import {
  applyMutation,
  applyMutations,
  computeBreakDurationSec,
  computeFlowmodoroBreakMinutes,
  computePhaseRemainingSec,
  createInitialSyncState,
  FocusMode,
  isFocusShieldActive,
  resolveProtocolFromMode,
  SyncMutation,
} from '../index.js';

describe('smart study cycle engine', () => {
  it('computes Flowmodoro (÷5) earned break with safe [2..45] minute clamping', () => {
    expect(computeFlowmodoroBreakMinutes(120)).toBe(2);
    expect(computeFlowmodoroBreakMinutes(600)).toBe(2);
    expect(computeFlowmodoroBreakMinutes(3000)).toBe(10); // 50 min / 5 = 10 min
    expect(computeFlowmodoroBreakMinutes(3600)).toBe(12); // 60 min / 5 = 12 min
    expect(computeFlowmodoroBreakMinutes(18000)).toBe(45); // 300 min / 5 = 60 -> clamped to 45
  });

  it('chooses short vs long break according to roundsBeforeLongBreak', () => {
    expect(computeBreakDurationSec('deep_50_10', 1, 3000)).toEqual({
      durationSec: 600,
      isLongBreak: false,
    });
    expect(computeBreakDurationSec('deep_50_10', 2, 3000)).toEqual({
      durationSec: 600,
      isLongBreak: false,
    });
    expect(computeBreakDurationSec('deep_50_10', 3, 3000)).toEqual({
      durationSec: 1200,
      isLongBreak: true,
    });
    expect(
      computeBreakDurationSec('custom_cycle', 2, 2400, {
        focusMin: 40,
        shortBreakMin: 8,
        longBreakMin: 22,
        roundsBeforeLongBreak: 2,
      }),
    ).toEqual({
      durationSec: 1320,
      isLongBreak: true,
    });
  });

  it('enforces strictly manual phase transitions, +5 min extend without duplicates, and break-time shield release', () => {
    let state = createInitialSyncState('2026-12-17T10:00:00.000Z');
    const mutations: SyncMutation[] = [
      {
        id: 'c-start',
        timestamp: '2026-12-17T10:00:00.000Z',
        clientId: 'pc-1',
        type: 'session:start',
        payload: {
          session: {
            id: 'cyc-1',
            modeId: 'm-math',
            modeName: 'Матан',
            modeIcon: 'flask',
            timerKind: 'timer',
            targetDurationSec: 3000,
            status: 'running',
            startedAt: '2026-12-17T10:00:00.000Z',
            lastResumedAt: '2026-12-17T10:00:00.000Z',
            accumulatedElapsedSec: 0,
            resistedDistractions: 0,
            snoozedDistractions: 0,
            protocol: 'deep_50_10',
            phase: 'focus',
            roundIndex: 1,
            totalRounds: 3,
            phaseTargetSec: 3000,
            phaseStartedAt: '2026-12-17T10:00:00.000Z',
            phaseAccumulatedSec: 0,
            cycleGoal: 'Разобрать 2 билета',
            completedFocusRounds: 0,
          },
        },
      },
    ];

    state = applyMutations(state, mutations).state;
    expect(isFocusShieldActive(state.activeSession)).toBe(true);

    // 1. Focus round reaches 00:00 -> moves to awaiting_break (never auto-starts break!) and saves round 1
    state = applyMutation(state, {
      id: 'c-fcomp-1',
      timestamp: '2026-12-17T10:50:00.000Z',
      clientId: 'pc-1',
      type: 'session:focusComplete',
      payload: {
        sessionId: 'cyc-1',
        endedAt: '2026-12-17T10:50:00.000Z',
        elapsedSec: 3000,
      },
    }).state;

    expect(state.activeSession?.phase).toBe('awaiting_break');
    expect(state.activeSession?.status).toBe('paused');
    expect(state.activeSession?.phaseTargetSec).toBe(600);
    expect(state.activeSession?.completedFocusRounds).toBe(1);
    expect(isFocusShieldActive(state.activeSession)).toBe(false);
    expect(state.sessions).toHaveLength(1);
    expect(state.sessions[0].id).toBe('cyc-1');
    expect(state.sessions[0].cycleGoal).toBe('Разобрать 2 билета');

    // 2. User clicks "Дожать +5 мин" -> returns to running focus, shield re-engages
    state = applyMutation(state, {
      id: 'c-ext-f',
      timestamp: '2026-12-17T10:50:10.000Z',
      clientId: 'pc-1',
      type: 'session:extendFocus',
      payload: {
        sessionId: 'cyc-1',
        extraSec: 300,
        extendedAt: '2026-12-17T10:50:10.000Z',
      },
    }).state;

    expect(state.activeSession?.phase).toBe('focus');
    expect(state.activeSession?.status).toBe('running');
    expect(state.activeSession?.targetDurationSec).toBe(3300);
    expect(isFocusShieldActive(state.activeSession)).toBe(true);

    // Completing round 1 after extend updates the SAME session record (no duplicate!)
    state = applyMutation(state, {
      id: 'c-fcomp-1b',
      timestamp: '2026-12-17T10:55:10.000Z',
      clientId: 'pc-1',
      type: 'session:focusComplete',
      payload: {
        sessionId: 'cyc-1',
        endedAt: '2026-12-17T10:55:10.000Z',
        elapsedSec: 3300,
      },
    }).state;

    expect(state.sessions).toHaveLength(1);
    expect(state.sessions[0].elapsedSec).toBe(3300);
    expect(state.activeSession?.completedFocusRounds).toBe(1);

    // 3. User clicks "Начать перерыв" -> phase becomes break, shield remains OFF
    state = applyMutation(state, {
      id: 'c-brk-start',
      timestamp: '2026-12-17T10:55:20.000Z',
      clientId: 'pc-1',
      type: 'session:startBreak',
      payload: {
        sessionId: 'cyc-1',
        startedAt: '2026-12-17T10:55:20.000Z',
      },
    }).state;

    expect(state.activeSession?.phase).toBe('break');
    expect(state.activeSession?.status).toBe('running');
    expect(isFocusShieldActive(state.activeSession)).toBe(false);
    expect(
      computePhaseRemainingSec(state.activeSession!, Date.parse('2026-12-17T10:58:20.000Z')),
    ).toBe(420);

    // 4. Break finishes -> awaiting_next_focus (never auto-starts round 2!)
    state = applyMutation(state, {
      id: 'c-brk-done',
      timestamp: '2026-12-17T11:05:20.000Z',
      clientId: 'pc-1',
      type: 'session:breakComplete',
      payload: {
        sessionId: 'cyc-1',
        endedAt: '2026-12-17T11:05:20.000Z',
      },
    }).state;

    expect(state.activeSession?.phase).toBe('awaiting_next_focus');
    expect(state.activeSession?.status).toBe('paused');
    expect(isFocusShieldActive(state.activeSession)).toBe(false);

    // 5. User extends break +5m -> resumes break cleanly
    state = applyMutation(state, {
      id: 'c-brk-ext',
      timestamp: '2026-12-17T11:06:00.000Z',
      clientId: 'pc-1',
      type: 'session:extendBreak',
      payload: {
        sessionId: 'cyc-1',
        extraSec: 300,
        extendedAt: '2026-12-17T11:06:00.000Z',
      },
    }).state;
    expect(state.activeSession?.phase).toBe('break');
    expect(state.activeSession?.status).toBe('running');
    expect(state.activeSession?.phaseTargetSec).toBe(900);

    // 6. User clicks "Начать раунд 2" -> roundIndex=2, focus running, shield ON
    state = applyMutation(state, {
      id: 'c-r2',
      timestamp: '2026-12-17T11:11:00.000Z',
      clientId: 'pc-1',
      type: 'session:startNextRound',
      payload: {
        sessionId: 'cyc-1',
        startedAt: '2026-12-17T11:11:00.000Z',
      },
    }).state;

    expect(state.activeSession?.roundIndex).toBe(2);
    expect(state.activeSession?.phase).toBe('focus');
    expect(state.activeSession?.status).toBe('running');
    expect(isFocusShieldActive(state.activeSession)).toBe(true);

    // Complete round 2 -> saved as cyc-1-r2, then finish entire cycle with rating/note while in awaiting_break
    state = applyMutation(state, {
      id: 'c-fcomp-2',
      timestamp: '2026-12-17T12:01:00.000Z',
      clientId: 'pc-1',
      type: 'session:focusComplete',
      payload: {
        sessionId: 'cyc-1',
        endedAt: '2026-12-17T12:01:00.000Z',
        elapsedSec: 3000,
      },
    }).state;

    expect(state.sessions).toHaveLength(2);
    expect(state.sessions[0].id).toBe('cyc-1-r2');

    state = applyMutation(state, {
      id: 'c-finish-all',
      timestamp: '2026-12-17T12:01:15.000Z',
      clientId: 'pc-1',
      type: 'session:finish',
      payload: {
        sessionId: 'cyc-1',
        endedAt: '2026-12-17T12:01:15.000Z',
        elapsedSec: 3000,
        status: 'completed',
        note: 'Оба билета готовы',
        focusQuality: 3,
      },
    }).state;

    expect(state.activeSession).toBeNull();
    expect(state.sessions).toHaveLength(2);
    expect(state.sessions[0].note).toBe('Оба билета готовы');
    expect(state.sessions[0].focusQuality).toBe(3);
  });

  it('hydrates legacy modes without defaultProtocol cleanly', () => {
    const legacyMode: FocusMode = {
      id: 'm-leg',
      name: 'Физика',
      icon: 'flask',
      defaultTimerKind: 'timer',
      defaultDurationMinutes: 50,
      order: 0,
      createdAt: '2026-12-01T10:00:00.000Z',
      updatedAt: '2026-12-01T10:00:00.000Z',
    };
    const resolved = resolveProtocolFromMode(legacyMode);
    expect(resolved.protocol).toBe('deep_50_10');
    expect(resolved.durationMinutes).toBe(50);

    const legacyCustom: FocusMode = {
      ...legacyMode,
      defaultDurationMinutes: 42,
    };
    const resolvedCustom = resolveProtocolFromMode(legacyCustom);
    expect(resolvedCustom.protocol).toBe('custom_cycle');
    expect(resolvedCustom.customCycle.focusMin).toBe(42);
  });
});
