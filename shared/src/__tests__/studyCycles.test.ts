import { describe, expect, it } from 'vitest';
import {
  applyMutation,
  applyMutations,
  computeBreakDurationSec,
  computeFlowmodoroBreakMinutes,
  computePhaseRemainingSec,
  createInitialSyncState,
  FocusMode,
  isFocusOvertime,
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

  it('supports +5 min overtime from awaiting_break, early finish to break with exact elapsed time (1620s, zero duplicates), and resets on next round', () => {
    let state = createInitialSyncState('2026-12-17T13:00:00.000Z');
    state = applyMutation(state, {
      id: 'ov-start',
      timestamp: '2026-12-17T13:00:00.000Z',
      clientId: 'pc-1',
      type: 'session:start',
      payload: {
        session: {
          id: 'ov-1',
          modeId: 'm-pomo',
          modeName: 'Физика',
          modeIcon: 'flask',
          timerKind: 'timer',
          targetDurationSec: 1500,
          status: 'running',
          startedAt: '2026-12-17T13:00:00.000Z',
          lastResumedAt: '2026-12-17T13:00:00.000Z',
          accumulatedElapsedSec: 0,
          resistedDistractions: 0,
          snoozedDistractions: 0,
          protocol: 'pomodoro_25_5',
          phase: 'focus',
          roundIndex: 1,
          totalRounds: 4,
          phaseTargetSec: 1500,
          phaseStartedAt: '2026-12-17T13:00:00.000Z',
          phaseAccumulatedSec: 0,
          completedFocusRounds: 0,
          overtimeAddedSec: 0,
          lastSavedRoundSessionId: null,
        },
      },
    }).state;

    // 25/5 completes -> awaiting_break, 1500s saved, lastSavedRoundSessionId = 'ov-1'
    state = applyMutation(state, {
      id: 'ov-fc-1',
      timestamp: '2026-12-17T13:25:00.000Z',
      clientId: 'pc-1',
      type: 'session:focusComplete',
      payload: {
        sessionId: 'ov-1',
        endedAt: '2026-12-17T13:25:00.000Z',
        elapsedSec: 1500,
      },
    }).state;

    expect(state.activeSession?.phase).toBe('awaiting_break');
    expect(state.activeSession?.lastSavedRoundSessionId).toBe('ov-1');
    expect(state.sessions).toHaveLength(1);
    expect(state.sessions[0].elapsedSec).toBe(1500);

    // User clicks "Дожать +5 мин" -> overtimeAddedSec = 300, phase = focus
    state = applyMutation(state, {
      id: 'ov-ext-1',
      timestamp: '2026-12-17T13:25:05.000Z',
      clientId: 'pc-1',
      type: 'session:extendFocus',
      payload: {
        sessionId: 'ov-1',
        extraSec: 300,
        extendedAt: '2026-12-17T13:25:05.000Z',
      },
    }).state;

    expect(state.activeSession?.phase).toBe('focus');
    expect(state.activeSession?.status).toBe('running');
    expect(state.activeSession?.overtimeAddedSec).toBe(300);
    expect(state.activeSession?.targetDurationSec).toBe(1800);
    expect(isFocusOvertime(state.activeSession)).toBe(true);
    expect(isFocusShieldActive(state.activeSession)).toBe(true);

    // 2 minutes pass (1620s total) -> user clicks "На перерыв"
    state = applyMutation(state, {
      id: 'ov-ftb-1',
      timestamp: '2026-12-17T13:27:05.000Z',
      clientId: 'pc-1',
      type: 'session:finishFocusToBreak',
      payload: {
        sessionId: 'ov-1',
        endedAt: '2026-12-17T13:27:05.000Z',
        elapsedSec: 1620,
      },
    }).state;

    expect(state.sessions).toHaveLength(1);
    expect(state.sessions[0].id).toBe('ov-1');
    expect(state.sessions[0].elapsedSec).toBe(1620);
    expect(state.sessions[0].status).toBe('completed');
    expect(state.activeSession?.phase).toBe('break');
    expect(state.activeSession?.status).toBe('running');
    expect(state.activeSession?.phaseTargetSec).toBe(300);
    expect(isFocusShieldActive(state.activeSession)).toBe(false);

    // Complete break and start round 2 -> overtimeAddedSec resets to 0 and lastSavedRoundSessionId resets to null
    state = applyMutation(state, {
      id: 'ov-brk-done',
      timestamp: '2026-12-17T13:32:05.000Z',
      clientId: 'pc-1',
      type: 'session:breakComplete',
      payload: { sessionId: 'ov-1', endedAt: '2026-12-17T13:32:05.000Z' },
    }).state;

    state = applyMutation(state, {
      id: 'ov-next-round',
      timestamp: '2026-12-17T13:32:10.000Z',
      clientId: 'pc-1',
      type: 'session:startNextRound',
      payload: { sessionId: 'ov-1', startedAt: '2026-12-17T13:32:10.000Z' },
    }).state;

    expect(state.activeSession?.roundIndex).toBe(2);
    expect(state.activeSession?.overtimeAddedSec).toBe(0);
    expect(state.activeSession?.lastSavedRoundSessionId).toBeNull();
    expect(isFocusOvertime(state.activeSession)).toBe(false);
  });

  it('handles full overtime completion, mid-focus extend with early finish to break, and cycle finish during overtime without duplicates', () => {
    // 1. Mid-focus +5 min extend + early finish to break
    let state = createInitialSyncState('2026-12-17T14:00:00.000Z');
    state = applyMutation(state, {
      id: 'mf-start',
      timestamp: '2026-12-17T14:00:00.000Z',
      clientId: 'pc-1',
      type: 'session:start',
      payload: {
        session: {
          id: 'mf-1',
          modeId: 'm-1',
          modeName: 'Код',
          modeIcon: 'code',
          timerKind: 'timer',
          targetDurationSec: 1500,
          status: 'running',
          startedAt: '2026-12-17T14:00:00.000Z',
          lastResumedAt: '2026-12-17T14:00:00.000Z',
          accumulatedElapsedSec: 0,
          resistedDistractions: 0,
          snoozedDistractions: 0,
          protocol: 'pomodoro_25_5',
          phase: 'focus',
          roundIndex: 1,
          totalRounds: 4,
          phaseTargetSec: 1500,
          phaseStartedAt: '2026-12-17T14:00:00.000Z',
          phaseAccumulatedSec: 0,
          completedFocusRounds: 0,
        },
      },
    }).state;

    state = applyMutation(state, {
      id: 'mf-ext',
      timestamp: '2026-12-17T14:10:00.000Z',
      clientId: 'pc-1',
      type: 'session:extendFocus',
      payload: { sessionId: 'mf-1', extraSec: 300, extendedAt: '2026-12-17T14:10:00.000Z' },
    }).state;

    expect(state.activeSession?.targetDurationSec).toBe(1800);
    expect(state.activeSession?.overtimeAddedSec).toBe(300);

    state = applyMutation(state, {
      id: 'mf-ftb',
      timestamp: '2026-12-17T14:22:00.000Z',
      clientId: 'pc-1',
      type: 'session:finishFocusToBreak',
      payload: { sessionId: 'mf-1', endedAt: '2026-12-17T14:22:00.000Z', elapsedSec: 1320 },
    }).state;

    expect(state.sessions).toHaveLength(1);
    expect(state.sessions[0].elapsedSec).toBe(1320);
    expect(state.sessions[0].status).toBe('completed_early');
    expect(state.activeSession?.phase).toBe('break');
    expect(state.activeSession?.status).toBe('running');

    // 2. Full +5 min overtime runs to 00:00 -> updates same single session to 1800s and waits at awaiting_break
    let s2 = createInitialSyncState('2026-12-17T15:00:00.000Z');
    s2 = applyMutations(s2, [
      {
        id: 'fo-start',
        timestamp: '2026-12-17T15:00:00.000Z',
        clientId: 'pc-1',
        type: 'session:start',
        payload: {
          session: {
            id: 'fo-1',
            modeId: 'm-1',
            modeName: 'Код',
            modeIcon: 'code',
            timerKind: 'timer',
            targetDurationSec: 1500,
            status: 'running',
            startedAt: '2026-12-17T15:00:00.000Z',
            lastResumedAt: '2026-12-17T15:00:00.000Z',
            accumulatedElapsedSec: 0,
            resistedDistractions: 0,
            snoozedDistractions: 0,
            protocol: 'pomodoro_25_5',
            phase: 'focus',
            roundIndex: 1,
            totalRounds: 4,
            phaseTargetSec: 1500,
            phaseStartedAt: '2026-12-17T15:00:00.000Z',
            phaseAccumulatedSec: 0,
            completedFocusRounds: 0,
          },
        },
      },
      {
        id: 'fo-fc-1',
        timestamp: '2026-12-17T15:25:00.000Z',
        clientId: 'pc-1',
        type: 'session:focusComplete',
        payload: { sessionId: 'fo-1', endedAt: '2026-12-17T15:25:00.000Z', elapsedSec: 1500 },
      },
      {
        id: 'fo-ext',
        timestamp: '2026-12-17T15:25:05.000Z',
        clientId: 'pc-1',
        type: 'session:extendFocus',
        payload: { sessionId: 'fo-1', extraSec: 300, extendedAt: '2026-12-17T15:25:05.000Z' },
      },
      {
        id: 'fo-fc-2',
        timestamp: '2026-12-17T15:30:05.000Z',
        clientId: 'pc-1',
        type: 'session:focusComplete',
        payload: { sessionId: 'fo-1', endedAt: '2026-12-17T15:30:05.000Z', elapsedSec: 1800 },
      },
    ]).state;

    expect(s2.sessions).toHaveLength(1);
    expect(s2.sessions[0].elapsedSec).toBe(1800);
    expect(s2.activeSession?.phase).toBe('awaiting_break');
    expect(s2.activeSession?.status).toBe('paused');

    // 3. Finishing whole cycle during overtime updates lastSavedRoundSessionId cleanly with exact overtime seconds
    let s3 = applyMutation(s2, {
      id: 'fo-ext-2',
      timestamp: '2026-12-17T15:30:10.000Z',
      clientId: 'pc-1',
      type: 'session:extendFocus',
      payload: { sessionId: 'fo-1', extraSec: 300, extendedAt: '2026-12-17T15:30:10.000Z' },
    }).state;
    s3 = applyMutation(s3, {
      id: 'fo-finish-cycle',
      timestamp: '2026-12-17T15:32:10.000Z',
      clientId: 'pc-1',
      type: 'session:finish',
      payload: {
        sessionId: 'fo-1',
        endedAt: '2026-12-17T15:32:10.000Z',
        elapsedSec: 1920,
        status: 'completed_early',
        focusQuality: 3,
      },
    }).state;

    expect(s3.activeSession).toBeNull();
    expect(s3.sessions).toHaveLength(1);
    expect(s3.sessions[0].elapsedSec).toBe(1920);
    expect(s3.sessions[0].status).toBe('completed');
    expect(s3.sessions[0].focusQuality).toBe(3);
  });

  it('supports standalone break timer with safe [60..7200] clamping, pause/resume, and zero focus sessions written on finish/complete/skip', () => {
    let state = createInitialSyncState('2026-12-19T10:00:00.000Z');

    // Start valid 10-min standalone break
    state = applyMutation(state, {
      id: 'sb-1',
      timestamp: '2026-12-19T10:00:00.000Z',
      clientId: 'pc-1',
      type: 'session:startStandaloneBreak',
      payload: { durationSec: 600, modeId: null },
    }).state;

    expect(state.activeSession?.isStandaloneBreak).toBe(true);
    expect(state.activeSession?.phase).toBe('break');
    expect(state.activeSession?.status).toBe('running');
    expect(state.activeSession?.phaseTargetSec).toBe(600);
    expect(state.activeSession?.roundIndex).toBe(0);
    expect(state.activeSession?.totalRounds).toBe(0);
    expect(isFocusShieldActive(state.activeSession)).toBe(false);

    // Pause & resume
    const breakId = state.activeSession!.id;
    state = applyMutation(state, {
      id: 'sb-pause',
      timestamp: '2026-12-19T10:02:00.000Z',
      clientId: 'pc-1',
      type: 'session:pause',
      payload: { sessionId: breakId, elapsedSec: 120, pausedAt: '2026-12-19T10:02:00.000Z' },
    }).state;
    expect(state.activeSession?.status).toBe('paused');
    expect(state.activeSession?.phaseAccumulatedSec).toBe(120);

    state = applyMutation(state, {
      id: 'sb-resume',
      timestamp: '2026-12-19T10:03:00.000Z',
      clientId: 'pc-1',
      type: 'session:resume',
      payload: { sessionId: breakId, resumedAt: '2026-12-19T10:03:00.000Z' },
    }).state;
    expect(state.activeSession?.status).toBe('running');

    // Natural breakComplete returns to idle with 0 sessions written
    state = applyMutation(state, {
      id: 'sb-complete',
      timestamp: '2026-12-19T10:11:00.000Z',
      clientId: 'pc-1',
      type: 'session:breakComplete',
      payload: { sessionId: breakId, endedAt: '2026-12-19T10:11:00.000Z' },
    }).state;
    expect(state.activeSession).toBeNull();
    expect(state.sessions).toHaveLength(0);

    // Clamp below min (10s -> 60s) and end early with session:finish -> 0 sessions
    state = applyMutation(state, {
      id: 'sb-low',
      timestamp: '2026-12-19T10:20:00.000Z',
      clientId: 'pc-1',
      type: 'session:startStandaloneBreak',
      payload: { sessionId: 'sb-low-id', durationSec: 10 },
    }).state;
    expect(state.activeSession?.phaseTargetSec).toBe(60);

    state = applyMutation(state, {
      id: 'sb-low-finish',
      timestamp: '2026-12-19T10:20:30.000Z',
      clientId: 'pc-1',
      type: 'session:finish',
      payload: {
        sessionId: 'sb-low-id',
        endedAt: '2026-12-19T10:20:30.000Z',
        elapsedSec: 30,
        status: 'completed',
      },
    }).state;
    expect(state.activeSession).toBeNull();
    expect(state.sessions).toHaveLength(0);

    // Clamp above max (99999s -> 7200s) and stop with session:skipBreak -> 0 sessions
    state = applyMutation(state, {
      id: 'sb-high',
      timestamp: '2026-12-19T10:30:00.000Z',
      clientId: 'pc-1',
      type: 'session:startStandaloneBreak',
      payload: { sessionId: 'sb-high-id', durationSec: 99999 },
    }).state;
    expect(state.activeSession?.phaseTargetSec).toBe(7200);

    state = applyMutation(state, {
      id: 'sb-high-skip',
      timestamp: '2026-12-19T10:35:00.000Z',
      clientId: 'pc-1',
      type: 'session:skipBreak',
      payload: { sessionId: 'sb-high-id', endedAt: '2026-12-19T10:35:00.000Z' },
    }).state;
    expect(state.activeSession).toBeNull();
    expect(state.sessions).toHaveLength(0);
  });

  it('updates note on an existing completed session via session:updateNote without duplicating records', () => {
    let state = createInitialSyncState('2026-12-19T11:00:00.000Z');
    state = applyMutations(state, [
      {
        id: 'n-start',
        timestamp: '2026-12-19T11:00:00.000Z',
        clientId: 'pc-1',
        type: 'session:start',
        payload: {
          session: {
            id: 'note-s1',
            modeId: 'm-1',
            modeName: 'Матан',
            modeIcon: 'book',
            timerKind: 'timer',
            targetDurationSec: 1500,
            status: 'running',
            startedAt: '2026-12-19T11:00:00.000Z',
            lastResumedAt: '2026-12-19T11:00:00.000Z',
            accumulatedElapsedSec: 0,
            resistedDistractions: 0,
            snoozedDistractions: 0,
          },
        },
      },
      {
        id: 'n-fin',
        timestamp: '2026-12-19T11:25:00.000Z',
        clientId: 'pc-1',
        type: 'session:finish',
        payload: {
          sessionId: 'note-s1',
          endedAt: '2026-12-19T11:25:00.000Z',
          elapsedSec: 1500,
          status: 'completed',
        },
      },
      {
        id: 'n-upd',
        timestamp: '2026-12-19T11:25:10.000Z',
        clientId: 'pc-1',
        type: 'session:updateNote',
        payload: {
          sessionId: 'note-s1',
          note: '  Закрыл два листа задач  ',
        },
      },
    ]).state;

    expect(state.sessions).toHaveLength(1);
    expect(state.sessions[0].note).toBe('Закрыл два листа задач');
  });
});
