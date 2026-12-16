import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { WebSocket } from 'ws';
import { APP_VERSION, SyncMutation, WsServerMessage } from '@pixel-focus/shared';
import { createSyncServer, SyncServerHandle } from '../app.js';

function makeTempStorePath(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pixelfocus-server-test-'));
  return path.join(dir, 'data/runtime/store.json');
}

function waitForMessage(
  ws: WebSocket,
  predicate: (msg: WsServerMessage) => boolean,
): Promise<WsServerMessage> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error('Timed out waiting for WebSocket message'));
    }, 4000);

    const onMessage = (raw: Buffer | string) => {
      const parsed = JSON.parse(raw.toString()) as WsServerMessage;
      if (predicate(parsed)) {
        clearTimeout(timer);
        ws.off('message', onMessage);
        resolve(parsed);
      }
    };

    ws.on('message', onMessage);
    ws.once('error', (err) => {
      clearTimeout(timer);
      reject(err);
    });
  });
}

describe('PixelFocus sync server integration', () => {
  const handles: SyncServerHandle[] = [];
  const cleanupDirs: string[] = [];

  afterEach(async () => {
    while (handles.length > 0) {
      const handle = handles.pop();
      if (handle) {
        await handle.close();
      }
    }
    while (cleanupDirs.length > 0) {
      const dir = cleanupDirs.pop();
      if (dir) {
        fs.rmSync(dir, { recursive: true, force: true });
      }
    }
  });

  it('serves health, enforces bearer auth, ingests idempotent events, broadcasts WS, and persists atomically', async () => {
    const storeFile = makeTempStorePath();
    cleanupDirs.push(path.resolve(path.dirname(storeFile), '../..'));

    const server = createSyncServer({
      port: 0,
      host: '127.0.0.1',
      syncToken: 'secret-token-123',
      nodeEnv: 'production',
      dataFile: storeFile,
    });
    handles.push(server);

    const bound = await server.listen();
    const baseUrl = `http://127.0.0.1:${bound.port}`;

    // 1. Health endpoint is public
    const healthRes = await fetch(`${baseUrl}/api/health`);
    expect(healthRes.status).toBe(200);
    const health = (await healthRes.json()) as {
      ok: boolean;
      version: string;
      connectedClients: number;
    };
    expect(health.ok).toBe(true);
    expect(APP_VERSION).toBe('0.5.2');
    expect(health.version).toBe(APP_VERSION);

    // 2. Protected state endpoint rejects missing or wrong token
    const unauthRes = await fetch(`${baseUrl}/api/state`);
    expect(unauthRes.status).toBe(401);

    const wrongRes = await fetch(`${baseUrl}/api/state`, {
      headers: { Authorization: 'Bearer wrong' },
    });
    expect(wrongRes.status).toBe(401);

    // 3. Connect WS with first-message auth + ping/pong
    const ws = new WebSocket(`ws://127.0.0.1:${bound.port}/ws`);
    await new Promise<void>((resolve) => ws.once('open', () => resolve()));
    const authOkPromise = waitForMessage(ws, (m) => m.type === 'auth:ok');
    ws.send(JSON.stringify({ type: 'auth', token: 'secret-token-123' }));
    await authOkPromise;

    const pongPromise = waitForMessage(ws, (m) => m.type === 'pong');
    ws.send(JSON.stringify({ type: 'ping', ts: 42 }));
    const pongMsg = await pongPromise;
    expect(pongMsg).toEqual({ type: 'pong', ts: 42 });

    // 4. Push mode + session start mutations and verify WS broadcast
    const patchPromise = waitForMessage(ws, (m) => m.type === 'state:patch');
    const sessionPromise = waitForMessage(ws, (m) => m.type === 'session:updated');

    const mutations: SyncMutation[] = [
      {
        id: 'm-create-1',
        timestamp: '2026-12-14T12:00:00.000Z',
        clientId: 'pc-1',
        type: 'mode:create',
        payload: {
          mode: {
            id: 'mode-1',
            name: 'Физика',
            icon: 'flask',
            defaultTimerKind: 'timer',
            defaultDurationMinutes: 40,
            order: 0,
            createdAt: '2026-12-14T12:00:00.000Z',
            updatedAt: '2026-12-14T12:00:00.000Z',
          },
        },
      },
      {
        id: 'm-start-1',
        timestamp: '2026-12-14T12:01:00.000Z',
        clientId: 'pc-1',
        type: 'session:start',
        payload: {
          session: {
            id: 'sess-1',
            modeId: 'mode-1',
            modeName: 'Физика',
            modeIcon: 'flask',
            timerKind: 'timer',
            targetDurationSec: 2400,
            status: 'running',
            startedAt: '2026-12-14T12:01:00.000Z',
            lastResumedAt: '2026-12-14T12:01:00.000Z',
            accumulatedElapsedSec: 0,
            resistedDistractions: 0,
            snoozedDistractions: 0,
          },
        },
      },
    ];

    const syncRes = await fetch(`${baseUrl}/api/sync/events`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer secret-token-123',
      },
      body: JSON.stringify({ mutations }),
    });
    expect(syncRes.status).toBe(200);
    const syncData = (await syncRes.json()) as {
      ok: boolean;
      appliedIds: string[];
      state: { modes: Array<{ id: string }>; activeSession: { id: string } | null };
    };
    expect(syncData.appliedIds).toEqual(['m-create-1', 'm-start-1']);
    expect(syncData.state.modes).toHaveLength(1);
    expect(syncData.state.activeSession?.id).toBe('sess-1');

    const patchMsg = await patchPromise;
    expect(patchMsg.type).toBe('state:patch');
    const sessionMsg = await sessionPromise;
    expect(sessionMsg.type).toBe('session:updated');

    // 5. Idempotent replay applies 0 mutations
    const replayRes = await fetch(`${baseUrl}/api/sync/events`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer secret-token-123',
      },
      body: JSON.stringify({ mutations }),
    });
    const replayData = (await replayRes.json()) as { appliedIds: string[] };
    expect(replayData.appliedIds).toEqual([]);

    ws.close();
    await server.close();
    handles.pop();

    // 6. Verify atomic store persistence (no leftover .tmp files and data survives restart)
    const dirFiles = fs.readdirSync(path.dirname(storeFile));
    expect(dirFiles.some((f) => f.endsWith('.tmp'))).toBe(false);
    expect(dirFiles).toContain('store.json');

    const restarted = createSyncServer({
      port: 0,
      host: '127.0.0.1',
      syncToken: 'secret-token-123',
      nodeEnv: 'production',
      dataFile: storeFile,
    });
    handles.push(restarted);
    const bound2 = await restarted.listen();
    const stateRes2 = await fetch(`http://127.0.0.1:${bound2.port}/api/state`, {
      headers: { Authorization: 'Bearer secret-token-123' },
    });
    const persisted = (await stateRes2.json()) as {
      modes: Array<{ id: string; name: string }>;
      activeSession: { id: string } | null;
    };
    expect(persisted.modes[0]?.name).toBe('Физика');
    expect(persisted.activeSession?.id).toBe('sess-1');
  });

  it('allows unauthenticated local dev mode only when SYNC_TOKEN is unset and NODE_ENV !== production', async () => {
    const storeFile = makeTempStorePath();
    cleanupDirs.push(path.resolve(path.dirname(storeFile), '../..'));

    const server = createSyncServer({
      port: 0,
      host: '127.0.0.1',
      syncToken: '',
      nodeEnv: 'development',
      dataFile: storeFile,
    });
    handles.push(server);
    const bound = await server.listen();

    const stateRes = await fetch(`http://127.0.0.1:${bound.port}/api/state`);
    expect(stateRes.status).toBe(200);

    const ws = new WebSocket(`ws://127.0.0.1:${bound.port}/ws`);
    const authOk = await waitForMessage(ws, (m) => m.type === 'auth:ok');
    expect(authOk.type).toBe('auth:ok');
    ws.close();
  });

  it('hydrates legacy v0.2.2 store.json without mascot and syncs mascot mutations persistently', async () => {
    const storeFile = makeTempStorePath();
    cleanupDirs.push(path.resolve(path.dirname(storeFile), '../..'));
    fs.mkdirSync(path.dirname(storeFile), { recursive: true });
    fs.writeFileSync(
      storeFile,
      JSON.stringify(
        {
          activeSession: null,
          modes: [],
          sessions: [],
          distractionEvents: [],
          settings: {
            themeId: 'new-year',
            colorScheme: 'light',
            antiDistractionEnabled: true,
            snoozeMinutes: 5,
            minimizeOnReturn: true,
            distractionRules: [],
            updatedAt: '2026-12-14T10:00:00.000Z',
          },
          updatedAt: '2026-12-14T10:00:00.000Z',
          appliedMutationIds: [],
        },
        null,
        2,
      ),
      'utf8',
    );

    const server = createSyncServer({
      port: 0,
      host: '127.0.0.1',
      syncToken: '',
      nodeEnv: 'development',
      dataFile: storeFile,
    });
    handles.push(server);
    const bound = await server.listen();
    const baseUrl = `http://127.0.0.1:${bound.port}`;

    const initialRes = await fetch(`${baseUrl}/api/state`);
    const initialState = (await initialRes.json()) as {
      mascot: { name: string; flameColor: string; treats: number };
      settings: {
        interfaceStyle: string;
        dailyGoalMinutes: number;
        ambientSound: string;
        ambientVolume: number;
      };
    };
    expect(initialState.mascot.name).toBe('Искорка');
    expect(initialState.mascot.flameColor).toBe('classic');
    expect(initialState.mascot.treats).toBe(0);
    expect(initialState.settings.interfaceStyle).toBe('glass');
    expect(initialState.settings.dailyGoalMinutes).toBe(120);
    expect(initialState.settings.ambientSound).toBe('off');
    expect(initialState.settings.ambientVolume).toBe(0.35);

    const mutations: SyncMutation[] = [
      {
        id: 'ms-1',
        timestamp: '2026-12-15T10:00:00.000Z',
        clientId: 'pc-1',
        type: 'session:start',
        payload: {
          session: {
            id: 'sess-ms-1',
            modeId: 'm1',
            modeName: 'Код',
            modeIcon: 'code',
            timerKind: 'timer',
            targetDurationSec: 900,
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
        id: 'ms-2',
        timestamp: '2026-12-15T10:15:00.000Z',
        clientId: 'pc-1',
        type: 'session:finish',
        payload: {
          sessionId: 'sess-ms-1',
          endedAt: '2026-12-15T10:15:00.000Z',
          elapsedSec: 900,
          status: 'completed',
        },
      },
      {
        id: 'ms-3',
        timestamp: '2026-12-15T10:16:00.000Z',
        clientId: 'pc-1',
        type: 'mascot:rename',
        payload: { name: 'Феникс' },
      },
      {
        id: 'ms-4',
        timestamp: '2026-12-15T10:17:00.000Z',
        clientId: 'pc-1',
        type: 'mascot:customize',
        payload: { accessory: 'scarf' },
      },
      {
        id: 'ms-5',
        timestamp: '2026-12-15T10:18:00.000Z',
        clientId: 'pc-1',
        type: 'mascot:feed',
        payload: { fedAt: '2026-12-15T10:18:00.000Z' },
      },
      {
        id: 'ms-6',
        timestamp: '2026-12-15T10:19:00.000Z',
        clientId: 'pc-1',
        type: 'settings:update',
        payload: {
          themeId: 'midnight-aurora',
          dailyGoalMinutes: 180,
          ambientSound: 'fireplace',
          ambientVolume: 0.5,
          updatedAt: '2026-12-15T10:19:00.000Z',
        },
      },
    ];

    const syncRes = await fetch(`${baseUrl}/api/sync/events`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mutations }),
    });
    expect(syncRes.status).toBe(200);
    const syncData = (await syncRes.json()) as {
      state: {
        settings: {
          themeId: string;
          dailyGoalMinutes: number;
          ambientSound: string;
          ambientVolume: number;
        };
        mascot: {
          name: string;
          accessory: string;
          treats: number;
          totalFeeds: number;
        };
      };
    };
    expect(syncData.state.mascot.name).toBe('Феникс');
    expect(syncData.state.mascot.accessory).toBe('scarf');
    expect(syncData.state.mascot.treats).toBe(0);
    expect(syncData.state.mascot.totalFeeds).toBe(1);
    expect(syncData.state.settings.themeId).toBe('midnight-aurora');
    expect(syncData.state.settings.dailyGoalMinutes).toBe(180);
    expect(syncData.state.settings.ambientSound).toBe('fireplace');
    expect(syncData.state.settings.ambientVolume).toBe(0.5);
  });
});
