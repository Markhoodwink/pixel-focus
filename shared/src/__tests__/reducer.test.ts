import { describe, expect, it } from 'vitest';
import {
  applyMutation,
  applyMutations,
  computeActiveElapsedSec,
  computeRemainingSec,
  createInitialSyncState,
  FocusMode,
  SyncMutation,
} from '../index.js';

describe('shared reducer & session helpers', () => {
  it('starts with zero hardcoded modes and light new-year defaults', () => {
    const state = createInitialSyncState('2026-12-14T10:00:00.000Z');
    expect(state.modes).toEqual([]);
    expect(state.activeSession).toBeNull();
    expect(state.settings.themeId).toBe('new-year');
    expect(state.settings.colorScheme).toBe('light');
  });

  it('safely no-ops unknown legacy mascot mutations without throwing', () => {
    const initial = createInitialSyncState('2026-12-15T10:00:00.000Z');
    const legacyRename = {
      id: 'legacy-1',
      timestamp: '2026-12-15T10:01:00.000Z',
      clientId: 'c-old',
      type: 'mascot:rename',
      payload: { name: 'Искорка' },
    } as unknown as SyncMutation;

    const legacyFeed = {
      id: 'legacy-2',
      timestamp: '2026-12-15T10:02:00.000Z',
      clientId: 'c-old',
      type: 'mascot:feed',
      payload: { fedAt: '2026-12-15T10:02:00.000Z' },
    } as unknown as SyncMutation;

    const res1 = applyMutation(initial, legacyRename);
    expect(res1.applied).toBe(false);
    expect(res1.state).toEqual(initial);

    const resBatch = applyMutations(initial, [legacyRename, legacyFeed]);
    expect(resBatch.appliedIds).toEqual([]);
    expect(resBatch.state).toEqual(initial);
  });

  it('creates, updates, reorders, and deletes modes idempotently', () => {
    let state = createInitialSyncState('2026-12-14T10:00:00.000Z');
    const mode1: FocusMode = {
      id: 'm1',
      name: 'Алгоритмы',
      icon: 'code',
      defaultTimerKind: 'timer',
      defaultDurationMinutes: 45,
      order: 0,
      createdAt: '2026-12-14T10:01:00.000Z',
      updatedAt: '2026-12-14T10:01:00.000Z',
    };
    const mode2: FocusMode = {
      id: 'm2',
      name: 'Английский',
      icon: 'book',
      defaultTimerKind: 'stopwatch',
      defaultDurationMinutes: 25,
      order: 1,
      createdAt: '2026-12-14T10:02:00.000Z',
      updatedAt: '2026-12-14T10:02:00.000Z',
    };

    const batch: SyncMutation[] = [
      { id: 'mut-1', timestamp: '2026-12-14T10:01:00.000Z', clientId: 'c1', type: 'mode:create', payload: { mode: mode1 } },
      { id: 'mut-2', timestamp: '2026-12-14T10:02:00.000Z', clientId: 'c1', type: 'mode:create', payload: { mode: mode2 } },
      {
        id: 'mut-3',
        timestamp: '2026-12-14T10:03:00.000Z',
        clientId: 'c1',
        type: 'mode:update',
        payload: {
          id: 'm1',
          name: 'Структуры данных',
          icon: 'lightning',
          defaultTimerKind: 'timer',
          defaultDurationMinutes: 50,
        },
      },
      {
        id: 'mut-4',
        timestamp: '2026-12-14T10:04:00.000Z',
        clientId: 'c1',
        type: 'mode:reorder',
        payload: { orderedIds: ['m2', 'm1'] },
      },
    ];

    const res1 = applyMutations(state, batch);
    state = res1.state;
    expect(res1.appliedIds).toHaveLength(4);
    expect(state.modes.map((m) => m.id)).toEqual(['m2', 'm1']);
    expect(state.modes[1].name).toBe('Структуры данных');

    // Replaying the same mutation IDs must be a no-op
    const resReplay = applyMutations(state, batch);
    expect(resReplay.appliedIds).toEqual([]);
    expect(resReplay.state).toEqual(state);

    const resDelete = applyMutation(state, {
      id: 'mut-5',
      timestamp: '2026-12-14T10:05:00.000Z',
      clientId: 'c1',
      type: 'mode:delete',
      payload: { id: 'm2' },
    });
    expect(resDelete.state.modes.map((m) => m.id)).toEqual(['m1']);
    expect(resDelete.state.modes[0].order).toBe(0);
  });

  it('tracks active session lifecycle, elapsed/remaining time, and distractions', () => {
    let state = createInitialSyncState('2026-12-14T10:00:00.000Z');
    state = applyMutations(state, [
      {
        id: 's1',
        timestamp: '2026-12-14T10:00:00.000Z',
        clientId: 'c1',
        type: 'session:start',
        payload: {
          session: {
            id: 'sess-1',
            modeId: 'm1',
            modeName: 'Математика',
            modeIcon: 'flask',
            timerKind: 'timer',
            targetDurationSec: 1500,
            status: 'running',
            startedAt: '2026-12-14T10:00:00.000Z',
            lastResumedAt: '2026-12-14T10:00:00.000Z',
            accumulatedElapsedSec: 0,
            resistedDistractions: 0,
            snoozedDistractions: 0,
          },
        },
      },
    ]).state;

    expect(
      computeActiveElapsedSec(state.activeSession!, Date.parse('2026-12-14T10:05:00.000Z')),
    ).toBe(300);
    expect(
      computeRemainingSec(state.activeSession!, Date.parse('2026-12-14T10:05:00.000Z')),
    ).toBe(1200);

    state = applyMutations(state, [
      {
        id: 's2',
        timestamp: '2026-12-14T10:05:00.000Z',
        clientId: 'c1',
        type: 'distraction:log',
        payload: {
          event: {
            id: 'evt-1',
            sessionId: 'sess-1',
            ruleId: 'rule-telegram',
            ruleLabel: 'Telegram',
            processName: 'Telegram.exe',
            windowTitle: 'Telegram',
            action: 'resisted',
            occurredAt: '2026-12-14T10:05:00.000Z',
          },
        },
      },
      {
        id: 's3',
        timestamp: '2026-12-14T10:06:00.000Z',
        clientId: 'c1',
        type: 'session:pause',
        payload: {
          sessionId: 'sess-1',
          elapsedSec: 360,
          pausedAt: '2026-12-14T10:06:00.000Z',
        },
      },
    ]).state;

    expect(state.activeSession?.status).toBe('paused');
    expect(state.activeSession?.resistedDistractions).toBe(1);
    expect(computeActiveElapsedSec(state.activeSession!)).toBe(360);

    state = applyMutations(state, [
      {
        id: 's4',
        timestamp: '2026-12-14T10:15:00.000Z',
        clientId: 'c1',
        type: 'session:finish',
        payload: {
          sessionId: 'sess-1',
          endedAt: '2026-12-14T10:15:00.000Z',
          elapsedSec: 900,
          status: 'completed_early',
        },
      },
    ]).state;

    expect(state.activeSession).toBeNull();
    expect(state.sessions).toHaveLength(1);
    expect(state.sessions[0].status).toBe('completed_early');
    expect(state.sessions[0].resistedDistractions).toBe(1);
  });

  it('stores trimmed session notes and clamps daily goal & ambient settings', () => {
    let state = createInitialSyncState('2026-12-16T10:00:00.000Z');
    expect(state.settings.dailyGoalMinutes).toBe(120);
    expect(state.settings.ambientSound).toBe('off');
    expect(state.settings.ambientVolume).toBe(0.35);

    state = applyMutation(state, {
      id: 'set-1',
      timestamp: '2026-12-16T10:01:00.000Z',
      clientId: 'c1',
      type: 'settings:update',
      payload: {
        themeId: 'midnight-aurora',
        dailyGoalMinutes: 999,
        ambientSound: 'rain',
        ambientVolume: 1.8,
        updatedAt: '2026-12-16T10:01:00.000Z',
      },
    }).state;

    expect(state.settings.themeId).toBe('midnight-aurora');
    expect(state.settings.dailyGoalMinutes).toBe(720);
    expect(state.settings.ambientSound).toBe('rain');
    expect(state.settings.ambientVolume).toBe(1);

    const longNote = `  ${'А'.repeat(240)}  `;
    state = applyMutations(state, [
      {
        id: 'note-start',
        timestamp: '2026-12-16T10:02:00.000Z',
        clientId: 'c1',
        type: 'session:start',
        payload: {
          session: {
            id: 'sess-note',
            modeId: 'm1',
            modeName: 'Физика',
            modeIcon: 'flask',
            timerKind: 'timer',
            targetDurationSec: 1500,
            status: 'running',
            startedAt: '2026-12-16T10:02:00.000Z',
            lastResumedAt: '2026-12-16T10:02:00.000Z',
            accumulatedElapsedSec: 0,
            resistedDistractions: 0,
            snoozedDistractions: 0,
          },
        },
      },
      {
        id: 'note-finish',
        timestamp: '2026-12-16T10:27:00.000Z',
        clientId: 'c1',
        type: 'session:finish',
        payload: {
          sessionId: 'sess-note',
          endedAt: '2026-12-16T10:27:00.000Z',
          elapsedSec: 1500,
          status: 'completed',
          note: longNote,
        },
      },
    ]).state;

    expect(state.sessions[0].note).toBe('А'.repeat(200));
  });

  it('adds, renames, and deletes custom ambient sounds and resets active custom sound on delete', () => {
    let state = createInitialSyncState('2026-12-16T12:00:00.000Z');
    expect(state.customSounds).toEqual([]);

    state = applyMutations(state, [
      {
        id: 'snd-mut-1',
        timestamp: '2026-12-16T12:01:00.000Z',
        clientId: 'pc-1',
        type: 'sound:add',
        payload: {
          sound: {
            id: 'rain-lofi',
            name: 'Ночной дождь',
            fileName: 'rain-lofi.mp3',
            mimeType: 'audio/mpeg',
            sizeBytes: 120_000,
            createdAt: '2026-12-16T12:01:00.000Z',
          },
        },
      },
      {
        id: 'snd-mut-2',
        timestamp: '2026-12-16T12:02:00.000Z',
        clientId: 'pc-1',
        type: 'settings:update',
        payload: {
          ambientSound: 'custom:rain-lofi',
          updatedAt: '2026-12-16T12:02:00.000Z',
        },
      },
    ]).state;

    expect(state.customSounds).toHaveLength(1);
    expect(state.settings.ambientSound).toBe('custom:rain-lofi');

    state = applyMutation(state, {
      id: 'snd-mut-3',
      timestamp: '2026-12-16T12:03:00.000Z',
      clientId: 'pc-1',
      type: 'sound:rename',
      payload: { id: 'rain-lofi', name: 'Гроза за окном' },
    }).state;
    expect(state.customSounds[0].name).toBe('Гроза за окном');

    state = applyMutation(state, {
      id: 'snd-mut-4',
      timestamp: '2026-12-16T12:04:00.000Z',
      clientId: 'pc-1',
      type: 'sound:delete',
      payload: { id: 'rain-lofi' },
    }).state;
    expect(state.customSounds).toEqual([]);
    expect(state.settings.ambientSound).toBe('off');
  });

  it('normalizes dailyFatigueMinutes and customBreakIdeas with backward-compatible defaults', () => {
    let state = createInitialSyncState('2026-12-17T10:00:00.000Z');
    expect(state.settings.dailyFatigueMinutes).toBe(360);
    expect(state.settings.customBreakIdeas).toEqual([]);

    const longIdea = `  ${'Б'.repeat(100)}  `;
    state = applyMutation(state, {
      id: 'rec-set-1',
      timestamp: '2026-12-17T10:05:00.000Z',
      clientId: 'pc-1',
      type: 'settings:update',
      payload: {
        dailyFatigueMinutes: 90,
        customBreakIdeas: [
          '  Выпить тёплого чая  ',
          'выпить тёплого чая',
          '   ',
          longIdea,
          '1',
          '2',
          '3',
          '4',
          '5',
          '6',
          '7',
          '8',
          '9',
        ],
        updatedAt: '2026-12-17T10:05:00.000Z',
      },
    }).state;

    expect(state.settings.dailyFatigueMinutes).toBe(180);
    expect(state.settings.customBreakIdeas).toHaveLength(10);
    expect(state.settings.customBreakIdeas[0]).toBe('Выпить тёплого чая');
    expect(state.settings.customBreakIdeas[1]).toBe('Б'.repeat(80));

    // Partial update preserves existing customBreakIdeas and clamps upper fatigue bound
    state = applyMutation(state, {
      id: 'rec-set-2',
      timestamp: '2026-12-17T10:06:00.000Z',
      clientId: 'android-1',
      type: 'settings:update',
      payload: {
        dailyFatigueMinutes: 999,
        updatedAt: '2026-12-17T10:06:00.000Z',
      },
    }).state;

    expect(state.settings.dailyFatigueMinutes).toBe(720);
    expect(state.settings.customBreakIdeas).toHaveLength(10);
  });

  it('stores newer mobileScreenTime snapshots via screenTime:sync without touching sessions', () => {
    let state = createInitialSyncState('2026-12-19T10:00:00.000Z');
    const newerSnap = {
      updatedAt: '2026-12-19T15:00:00.000Z',
      dateKey: '2026-12-19',
      todayTotalSec: 7200,
      todayDistractingSec: 1800,
      yesterdayTotalSec: 9000,
      dailyTotals: [
        { dateKey: '2026-12-18', totalSec: 9000, distractingSec: 2400 },
        { dateKey: '2026-12-19', totalSec: 7200, distractingSec: 1800 },
      ],
      topApps: [
        {
          packageName: 'com.zhiliaoapp.musically',
          appName: 'TikTok',
          durationSec: 1800,
          launchCount: 12,
          isDistracting: true,
        },
      ],
    };

    const res1 = applyMutation(state, {
      id: 'st-1',
      timestamp: '2026-12-19T15:00:00.000Z',
      clientId: 'android-1',
      type: 'screenTime:sync',
      payload: { snapshot: newerSnap },
    });
    expect(res1.applied).toBe(true);
    state = res1.state;
    expect(state.sessions).toHaveLength(0);
    expect(state.mobileScreenTime?.todayTotalSec).toBe(7200);
    expect(state.mobileScreenTime?.topApps[0]?.appName).toBe('TikTok');

    // Older snapshot should be ignored
    const res2 = applyMutation(state, {
      id: 'st-2',
      timestamp: '2026-12-19T15:01:00.000Z',
      clientId: 'android-1',
      type: 'screenTime:sync',
      payload: {
        snapshot: {
          ...newerSnap,
          updatedAt: '2026-12-19T14:00:00.000Z',
          todayTotalSec: 120,
        },
      },
    });
    expect(res2.applied).toBe(true);
    expect(res2.state.mobileScreenTime?.todayTotalSec).toBe(7200);
  });
});
