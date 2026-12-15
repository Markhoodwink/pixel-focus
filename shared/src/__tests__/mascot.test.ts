import { describe, expect, it } from 'vitest';
import {
  applyMutation,
  applyMutations,
  computeMascotHeatTier,
  computeMascotProgress,
  computeMascotStage,
  computeMascotUnlocks,
  createInitialSyncState,
  DistractionEvent,
  FocusSession,
  getTimeOfDayCategory,
  MASCOT_ACCESSORIES,
  MASCOT_FLAME_COLORS,
  MASCOT_STAGES,
  normalizeMascotState,
  pickDistractionDialogue,
  pickMascotDialogue,
  SyncMutation,
} from '../index.js';

function makeSession(
  id: string,
  elapsedSec: number,
  endedAt: string,
  status: FocusSession['status'] = 'completed',
): FocusSession {
  return {
    id,
    modeId: 'm1',
    modeName: 'Матан',
    modeIcon: 'book',
    timerKind: 'timer',
    targetDurationSec: elapsedSec,
    elapsedSec,
    status,
    startedAt: endedAt,
    endedAt,
    resistedDistractions: 0,
    snoozedDistractions: 0,
    hadBrokenDistraction: status === 'broken',
  };
}

function makeResistedEvent(id: string, occurredAt: string): DistractionEvent {
  return {
    id,
    sessionId: 's1',
    ruleId: 'r-tg',
    ruleLabel: 'Telegram',
    processName: 'Telegram.exe',
    windowTitle: 'Telegram',
    action: 'resisted',
    occurredAt,
  };
}

describe('mascot progression, unlocks, mutations & dialogues', () => {
  it('computes all 6 evolution stages monotonically and never regresses on missed days', () => {
    expect(MASCOT_STAGES).toHaveLength(6);
    expect(computeMascotStage(0).stage.id).toBe('spark');
    expect(computeMascotStage(3599).stage.id).toBe('spark');
    expect(computeMascotStage(3600).stage.id).toBe('ember');
    expect(computeMascotStage(5 * 3600).stage.id).toBe('torch');
    expect(computeMascotStage(15 * 3600).stage.id).toBe('campfire');
    expect(computeMascotStage(40 * 3600).stage.id).toBe('keeper');
    expect(computeMascotStage(100 * 3600).stage.id).toBe('solar_spirit');

    // Even if last session was 20 days ago (streak = 0), stage and unlocks remain intact
    const oldState = createInitialSyncState('2026-12-15T10:00:00.000Z');
    oldState.sessions = [
      makeSession('old-1', 15 * 3600, '2026-11-01T10:00:00.000Z'),
    ];
    const progress = computeMascotProgress(oldState, Date.parse('2026-12-15T10:00:00.000Z'));
    expect(progress.stage.id).toBe('campfire');
    expect(progress.unlocks.colors.emerald).toBe(true);
    expect(progress.unlocks.accessories.headphones).toBe(true);
  });

  it('computes 3 in-session heat tiers cleanly', () => {
    expect(computeMascotHeatTier(0).id).toBe('warmup');
    expect(computeMascotHeatTier(899).id).toBe('warmup');
    expect(computeMascotHeatTier(900).id).toBe('steady');
    expect(computeMascotHeatTier(2699).id).toBe('steady');
    expect(computeMascotHeatTier(2700).id).toBe('hyperfocus');
    expect(computeMascotHeatTier(5400).label).toBe('Гиперфокус');
  });

  it('unlocks all 5 flame colors and 6 accessories according to study achievements', () => {
    expect(MASCOT_FLAME_COLORS).toHaveLength(5);
    expect(MASCOT_ACCESSORIES).toHaveLength(6);

    const emptyUnlocks = computeMascotUnlocks([], []);
    expect(emptyUnlocks.colors).toEqual({
      classic: true,
      ice: false,
      emerald: false,
      neon: false,
      solar: false,
    });
    expect(emptyUnlocks.accessories).toEqual({
      none: true,
      scarf: false,
      glasses: false,
      headphones: false,
      helmet: false,
      crown: false,
    });

    const sessions: FocusSession[] = [
      makeSession('s1', 900, '2026-12-01T10:00:00.000Z'),
      makeSession('s2', 2700, '2026-12-02T10:00:00.000Z'),
      makeSession('s3', 3600, '2026-12-03T10:00:00.000Z'),
      makeSession('s4', 4 * 3600, '2026-12-04T10:00:00.000Z'),
      makeSession('s5', 1800, '2026-12-05T10:00:00.000Z'),
      makeSession('s6', 1800, '2026-12-06T10:00:00.000Z'),
      makeSession('s7', 1800, '2026-12-07T10:00:00.000Z'),
    ];
    const events: DistractionEvent[] = Array.from({ length: 15 }, (_, idx) =>
      makeResistedEvent(`e-${idx}`, '2026-12-01T10:00:00.000Z'),
    );

    const fullUnlocks = computeMascotUnlocks(sessions, events);
    expect(fullUnlocks.colors).toEqual({
      classic: true,
      ice: true,
      emerald: true,
      neon: true,
      solar: true,
    });
    expect(fullUnlocks.accessories).toEqual({
      none: true,
      scarf: true,
      glasses: true,
      headphones: true,
      helmet: true,
      crown: true,
    });
  });

  it('awards starter/session/streak treats and handles mascot:rename, mascot:customize, mascot:feed idempotently', () => {
    let state = createInitialSyncState('2026-12-15T10:00:00.000Z');

    // First clean session >= 1 min awards 1 starter treat
    state = applyMutations(state, [
      {
        id: 'm1',
        timestamp: '2026-12-15T10:00:00.000Z',
        clientId: 'c1',
        type: 'session:start',
        payload: {
          session: {
            id: 'sess-1',
            modeId: 'mode-1',
            modeName: 'Физика',
            modeIcon: 'flask',
            timerKind: 'timer',
            targetDurationSec: 300,
            status: 'running',
            startedAt: '2026-12-15T10:00:00.000Z',
            lastResumedAt: '2026-12-15T10:00:00.000Z',
            accumulatedElapsedSec: 0,
            resistedDistractions: 0,
            snoozedDistractions: 0,
          },
        },
      },
      {
        id: 'm2',
        timestamp: '2026-12-15T10:02:00.000Z',
        clientId: 'c1',
        type: 'session:finish',
        payload: {
          sessionId: 'sess-1',
          endedAt: '2026-12-15T10:02:00.000Z',
          elapsedSec: 120,
          status: 'completed_early',
        },
      },
    ]).state;
    expect(state.mascot.treats).toBe(1);
    expect(state.mascot.totalXp).toBe(14);

    // Clean 45m session awards +2 treats
    state = applyMutations(state, [
      {
        id: 'm3',
        timestamp: '2026-12-15T11:00:00.000Z',
        clientId: 'c1',
        type: 'session:start',
        payload: {
          session: {
            id: 'sess-2',
            modeId: 'mode-1',
            modeName: 'Физика',
            modeIcon: 'flask',
            timerKind: 'timer',
            targetDurationSec: 2700,
            status: 'running',
            startedAt: '2026-12-15T11:00:00.000Z',
            lastResumedAt: '2026-12-15T11:00:00.000Z',
            accumulatedElapsedSec: 0,
            resistedDistractions: 0,
            snoozedDistractions: 0,
          },
        },
      },
      {
        id: 'm4',
        timestamp: '2026-12-15T11:45:00.000Z',
        clientId: 'c1',
        type: 'session:finish',
        payload: {
          sessionId: 'sess-2',
          endedAt: '2026-12-15T11:45:00.000Z',
          elapsedSec: 2700,
          status: 'completed',
        },
      },
    ]).state;
    expect(state.mascot.treats).toBe(3);

    // 5 consecutive resisted distractions award +1 treat
    const resistBatch: SyncMutation[] = Array.from({ length: 5 }, (_, i) => ({
      id: `res-${i}`,
      timestamp: `2026-12-15T12:0${i}:00.000Z`,
      clientId: 'c1',
      type: 'distraction:log',
      payload: {
        event: makeResistedEvent(`evt-${i}`, `2026-12-15T12:0${i}:00.000Z`),
      },
    }));
    state = applyMutations(state, resistBatch).state;
    expect(state.mascot.treats).toBe(4);

    // Rename & customize (glasses unlocked via 45m session, solar NOT unlocked yet)
    const customBatch: SyncMutation[] = [
      {
        id: 'ren-1',
        timestamp: '2026-12-15T12:10:00.000Z',
        clientId: 'c1',
        type: 'mascot:rename',
        payload: { name: '  Уголёк  ' },
      },
      {
        id: 'cust-1',
        timestamp: '2026-12-15T12:11:00.000Z',
        clientId: 'c1',
        type: 'mascot:customize',
        payload: { accessory: 'glasses', flameColor: 'solar' },
      },
      {
        id: 'feed-1',
        timestamp: '2026-12-15T12:12:00.000Z',
        clientId: 'c1',
        type: 'mascot:feed',
        payload: { fedAt: '2026-12-15T12:12:00.000Z' },
      },
    ];
    state = applyMutations(state, customBatch).state;
    expect(state.mascot.name).toBe('Уголёк');
    expect(state.mascot.accessory).toBe('glasses');
    expect(state.mascot.flameColor).toBe('classic');
    expect(state.mascot.treats).toBe(3);
    expect(state.mascot.totalFeeds).toBe(1);
    expect(state.mascot.lastFedAt).toBe('2026-12-15T12:12:00.000Z');

    // Replaying feed-1 must be a no-op
    const replay = applyMutation(state, customBatch[2]);
    expect(replay.applied).toBe(false);
    expect(replay.state.mascot.treats).toBe(3);

    // Feeding with 0 treats must not go negative
    state.mascot = { ...state.mascot, treats: 0 };
    const zeroFeed = applyMutation(state, {
      id: 'feed-zero',
      timestamp: '2026-12-15T12:13:00.000Z',
      clientId: 'c1',
      type: 'mascot:feed',
      payload: { fedAt: '2026-12-15T12:13:00.000Z' },
    });
    expect(zeroFeed.state.mascot.treats).toBe(0);
    expect(zeroFeed.state.mascot.totalFeeds).toBe(1);
  });

  it('normalizes legacy/corrupted mascot payloads safely and selects sarcastic Russian dialogues', () => {
    const normalized = normalizeMascotState({
      name: '   ',
      flameColor: 'unknown' as never,
      treats: -5,
    });
    expect(normalized.name).toBe('Искорка');
    expect(normalized.flameColor).toBe('classic');
    expect(normalized.treats).toBe(0);

    expect(getTimeOfDayCategory(new Date(2026, 11, 15, 23, 30))).toBe('night_time');
    expect(getTimeOfDayCategory(new Date(2026, 11, 15, 7, 15))).toBe('morning');
    expect(getTimeOfDayCategory(new Date(2026, 11, 15, 14, 0))).toBe('idle');

    expect(pickMascotDialogue('poke_spam', 0)).toMatch(/кликер/i);
    expect(pickDistractionDialogue('Telegram', 'Telegram.exe', 'Telegram', 0)).toMatch(/телег/i);
    expect(pickDistractionDialogue('YouTube', 'firefox.exe', 'YouTube — Mozilla Firefox', 0)).toMatch(
      /5 минут/i,
    );
    expect(pickDistractionDialogue('ВКонтакте', 'chrome.exe', 'Новости — ВКонтакте', 0)).toMatch(
      /ВКонтакте/i,
    );
    expect(pickDistractionDialogue('Reddit', 'firefox.exe', 'Reddit', 2)).toContain('Reddit');
  });
});
