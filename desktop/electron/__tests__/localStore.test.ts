import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { createInitialSyncState, SyncMutation, toPublicSyncState } from '@pixel-focus/shared';
import { LocalDesktopStore } from '../localStore.js';

describe('LocalDesktopStore', () => {
  const dirs: string[] = [];

  afterEach(() => {
    while (dirs.length > 0) {
      const d = dirs.pop();
      if (d) fs.rmSync(d, { recursive: true, force: true });
    }
  });

  it('persists offline mutations, survives reload, and reconciles remote state without losing unsynced edits', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pixelfocus-localstore-'));
    dirs.push(dir);
    const file = path.join(dir, 'pixelfocus-store.json');

    const store1 = new LocalDesktopStore(file);
    expect(store1.getState().modes).toEqual([]);

    const m1: SyncMutation = {
      id: 'mut-local-1',
      timestamp: '2026-12-14T14:00:00.000Z',
      clientId: store1.getClientId(),
      type: 'mode:create',
      payload: {
        mode: {
          id: 'mode-1',
          name: 'Калкулус',
          icon: 'pencil',
          defaultTimerKind: 'timer',
          defaultDurationMinutes: 45,
          order: 0,
          createdAt: '2026-12-14T14:00:00.000Z',
          updatedAt: '2026-12-14T14:00:00.000Z',
        },
      },
    };
    store1.enqueueAndApplyMutation(m1);
    expect(store1.getPendingMutations()).toHaveLength(1);

    // Reload from disk
    const store2 = new LocalDesktopStore(file);
    expect(store2.getState().modes).toHaveLength(1);
    expect(store2.getPendingMutations()).toHaveLength(1);

    // Remote state does not have mut-local-1 yet -> replaying pending keeps local mode
    const emptyRemote = toPublicSyncState(createInitialSyncState('2026-12-14T13:59:00.000Z'));
    store2.reconcileRemoteState(emptyRemote, []);
    expect(store2.getState().modes).toHaveLength(1);
    expect(store2.getPendingMutations()).toHaveLength(1);

    // Once server acknowledges mut-local-1, pending queue clears
    store2.reconcileRemoteState(store2.getState(), ['mut-local-1']);
    expect(store2.getPendingMutations()).toHaveLength(0);
  });

  it('preserves desktop distractionRules when Android syncs theme or colorScheme changes', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pixelfocus-localstore-rules-'));
    dirs.push(dir);
    const file = path.join(dir, 'pixelfocus-store.json');

    const store = new LocalDesktopStore(file);
    const initialRules = store.getState().settings.distractionRules;
    expect(initialRules.length).toBeGreaterThan(0);

    // Android updates colorScheme without sending distractionRules
    store.enqueueAndApplyMutation({
      id: 'android-theme-update',
      timestamp: '2026-12-14T15:00:00.000Z',
      clientId: 'android-pixel',
      type: 'settings:update',
      payload: {
        colorScheme: 'dark',
        themeId: 'tropical-forest',
        updatedAt: '2026-12-14T15:00:00.000Z',
      },
    });

    expect(store.getState().settings.colorScheme).toBe('dark');
    expect(store.getState().settings.themeId).toBe('tropical-forest');
    expect(store.getState().settings.distractionRules).toEqual(initialRules);

    // Even if a malformed remote payload omits distractionRules, local desktop rules are preserved
    const malformedRemote = {
      ...store.getState(),
      settings: {
        ...store.getState().settings,
        colorScheme: 'light' as const,
        distractionRules: undefined as unknown as typeof initialRules,
      },
    };
    store.reconcileRemoteState(malformedRemote, ['android-theme-update']);
    expect(store.getState().settings.colorScheme).toBe('light');
    expect(store.getState().settings.distractionRules).toEqual(initialRules);
  });

  it('hydrates legacy v0.5.x local file with mascot & interfaceStyle cleanly and preserves modes/sessions', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pixelfocus-localstore-legacy-'));
    dirs.push(dir);
    const file = path.join(dir, 'pixelfocus-store.json');

    fs.writeFileSync(
      file,
      JSON.stringify({
        clientId: 'win-legacy',
        pendingMutations: [
          {
            id: 'legacy-mascot-mut',
            timestamp: '2026-12-15T10:00:00.000Z',
            clientId: 'win-legacy',
            type: 'mascot:rename',
            payload: { name: 'Светляк' },
          },
          {
            id: 'valid-settings-mut',
            timestamp: '2026-12-15T10:01:00.000Z',
            clientId: 'win-legacy',
            type: 'settings:update',
            payload: { dailyGoalMinutes: 150, updatedAt: '2026-12-15T10:01:00.000Z' },
          },
        ],
        localConfig: {
          serverUrl: 'https://focus.mark-kun.ru',
          syncToken: '',
          autostart: false,
          popoverPinned: false,
        },
        state: {
          activeSession: null,
          modes: [
            {
              id: 'm-legacy',
              name: 'Физика',
              icon: 'flask',
              defaultTimerKind: 'timer',
              defaultDurationMinutes: 45,
              order: 0,
              createdAt: '2026-12-14T10:00:00.000Z',
              updatedAt: '2026-12-14T10:00:00.000Z',
            },
          ],
          sessions: [
            {
              id: 's-legacy',
              modeId: 'm-legacy',
              modeName: 'Физика',
              modeIcon: 'flask',
              timerKind: 'timer',
              targetDurationSec: 2700,
              elapsedSec: 2700,
              status: 'completed',
              startedAt: '2026-12-14T10:00:00.000Z',
              endedAt: '2026-12-14T10:45:00.000Z',
              resistedDistractions: 0,
              snoozedDistractions: 0,
              hadBrokenDistraction: false,
              note: 'Оптика',
            },
          ],
          distractionEvents: [],
          settings: {
            themeId: 'new-year',
            colorScheme: 'light',
            interfaceStyle: 'pixel',
            dailyGoalMinutes: 120,
            ambientSound: 'off',
            ambientVolume: 0.35,
            antiDistractionEnabled: true,
            snoozeMinutes: 5,
            minimizeOnReturn: true,
            distractionRules: [],
            updatedAt: '2026-12-14T10:00:00.000Z',
          },
          mascot: {
            name: 'Искорка',
            flameColor: 'classic',
            accessory: 'none',
            treats: 3,
            totalFeeds: 1,
            lastFedAt: null,
            totalXp: 50,
          },
          updatedAt: '2026-12-14T10:00:00.000Z',
          appliedMutationIds: [],
        },
      }),
      'utf8',
    );

    const store = new LocalDesktopStore(file);
    const state = store.getState() as unknown as Record<string, unknown>;
    expect('mascot' in state).toBe(false);
    expect('interfaceStyle' in (store.getState().settings as unknown as Record<string, unknown>)).toBe(false);
    expect(store.getState().modes).toHaveLength(1);
    expect(store.getState().modes[0].name).toBe('Физика');
    expect(store.getState().sessions).toHaveLength(1);
    expect(store.getState().sessions[0].note).toBe('Оптика');
    // Legacy mascot:* mutation filtered out, valid pending mutation kept
    expect(store.getPendingMutations().map((m) => m.id)).toEqual(['valid-settings-mut']);

    // Reconcile triggers save and strips mascot from file
    store.reconcileRemoteState(store.getState(), ['valid-settings-mut']);
    const persisted = JSON.parse(fs.readFileSync(file, 'utf8')) as {
      state: Record<string, unknown> & { settings: Record<string, unknown> };
    };
    expect('mascot' in persisted.state).toBe(false);
    expect('interfaceStyle' in persisted.state.settings).toBe(false);
    expect(persisted.state.modes).toHaveLength(1);
  });
});
