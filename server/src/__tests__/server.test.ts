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
    expect(APP_VERSION).toBe('1.7.0');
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

    // Verify study cycle phase transition broadcasts session:updated over WebSocket
    const cycleSessionPromise = waitForMessage(ws, (m) => m.type === 'session:updated');
    const cycleRes = await fetch(`${baseUrl}/api/sync/events`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer secret-token-123',
      },
      body: JSON.stringify({
        mutations: [
          {
            id: 'm-focus-complete-1',
            timestamp: '2026-12-14T12:41:00.000Z',
            clientId: 'pc-1',
            type: 'session:focusComplete',
            payload: {
              sessionId: 'sess-1',
              endedAt: '2026-12-14T12:41:00.000Z',
              elapsedSec: 2400,
            },
          },
        ],
      }),
    });
    expect(cycleRes.status).toBe(200);
    const cycleWsMsg = await cycleSessionPromise;
    expect(cycleWsMsg.type).toBe('session:updated');
    if (cycleWsMsg.type === 'session:updated') {
      expect(cycleWsMsg.activeSession?.phase).toBe('awaiting_break');
    }

    // Verify extending focus and finishing early to break broadcasts session:updated with break phase
    await fetch(`${baseUrl}/api/sync/events`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer secret-token-123',
      },
      body: JSON.stringify({
        mutations: [
          {
            id: 'm-extend-focus-1',
            timestamp: '2026-12-14T12:41:10.000Z',
            clientId: 'pc-1',
            type: 'session:extendFocus',
            payload: {
              sessionId: 'sess-1',
              extraSec: 300,
              extendedAt: '2026-12-14T12:41:10.000Z',
            },
          },
        ],
      }),
    });

    const breakWsPromise = waitForMessage(ws, (m) => m.type === 'session:updated');
    const finishToBreakRes = await fetch(`${baseUrl}/api/sync/events`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer secret-token-123',
      },
      body: JSON.stringify({
        mutations: [
          {
            id: 'm-finish-to-break-1',
            timestamp: '2026-12-14T12:43:10.000Z',
            clientId: 'pc-1',
            type: 'session:finishFocusToBreak',
            payload: {
              sessionId: 'sess-1',
              endedAt: '2026-12-14T12:43:10.000Z',
              elapsedSec: 2520,
            },
          },
        ],
      }),
    });
    expect(finishToBreakRes.status).toBe(200);
    const breakWsMsg = await breakWsPromise;
    expect(breakWsMsg.type).toBe('session:updated');
    if (breakWsMsg.type === 'session:updated') {
      expect(breakWsMsg.activeSession?.phase).toBe('break');
      expect(breakWsMsg.activeSession?.status).toBe('running');
    }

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

    // 7. Verify screenTime:sync mutation persists mobileScreenTime and returns via GET /api/state
    const stSyncRes = await fetch(`http://127.0.0.1:${bound2.port}/api/sync/events`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer secret-token-123',
      },
      body: JSON.stringify({
        mutations: [
          {
            id: 'm-screentime-1',
            timestamp: '2026-12-19T14:00:00.000Z',
            clientId: 'android-1',
            type: 'screenTime:sync',
            payload: {
              snapshot: {
                updatedAt: '2026-12-19T14:00:00.000Z',
                dateKey: '2026-12-19',
                todayTotalSec: 5400,
                todayDistractingSec: 1200,
                yesterdayTotalSec: 6000,
                dailyTotals: [{ dateKey: '2026-12-19', totalSec: 5400, distractingSec: 1200 }],
                topApps: [
                  {
                    packageName: 'com.zhiliaoapp.musically',
                    appName: 'TikTok',
                    durationSec: 1200,
                    launchCount: 7,
                    isDistracting: true,
                  },
                ],
              },
            },
          },
        ],
      }),
    });
    expect(stSyncRes.status).toBe(200);
    const stStateRes = await fetch(`http://127.0.0.1:${bound2.port}/api/state`, {
      headers: { Authorization: 'Bearer secret-token-123' },
    });
    const stState = (await stStateRes.json()) as {
      mobileScreenTime?: { todayTotalSec: number; topApps: Array<{ appName: string }> };
    };
    expect(stState.mobileScreenTime?.todayTotalSec).toBe(5400);
    expect(stState.mobileScreenTime?.topApps[0]?.appName).toBe('TikTok');

    // 8. Verify session:updateReview and resolveQueue:attempt persist across requests
    const revRes = await fetch(`http://127.0.0.1:${bound2.port}/api/sync/events`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer secret-token-123',
      },
      body: JSON.stringify({
        mutations: [
          {
            id: 'm-review-srv-1',
            timestamp: '2026-12-22T12:00:00.000Z',
            clientId: 'pc-1',
            type: 'session:updateReview',
            payload: {
              sessionId: 'sess-1',
              topic: 'Электростатика',
              focusQuality: 3,
              problems: [
                {
                  id: 'srv-p1',
                  number: '4',
                  status: 'unsolved',
                  errorTags: ['unknown_model'],
                  check30sPassed: false,
                  addToResolveQueue: true,
                  resolveDelayDays: 7,
                },
              ],
              isDraft: false,
            },
          },
        ],
      }),
    });
    expect(revRes.status).toBe(200);
    const revJson = (await revRes.json()) as {
      state: { resolveQueue: Array<{ id: string; problemNumber: string; status: string }> };
    };
    expect(revJson.state.resolveQueue).toHaveLength(1);
    expect(revJson.state.resolveQueue[0]?.problemNumber).toBe('4');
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

  it('hydrates legacy v0.5.x store.json with mascot & interfaceStyle cleanly without losing user data', async () => {
    const storeFile = makeTempStorePath();
    cleanupDirs.push(path.resolve(path.dirname(storeFile), '../..'));
    fs.mkdirSync(path.dirname(storeFile), { recursive: true });
    fs.writeFileSync(
      storeFile,
      JSON.stringify(
        {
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
              resistedDistractions: 1,
              snoozedDistractions: 0,
              hadBrokenDistraction: false,
              note: 'Задачи по оптике',
            },
          ],
          distractionEvents: [
            {
              id: 'ev-legacy',
              sessionId: 's-legacy',
              ruleId: 'rule-telegram',
              ruleLabel: 'Telegram',
              processName: 'Telegram.exe',
              windowTitle: 'Telegram',
              action: 'resisted',
              occurredAt: '2026-12-14T10:15:00.000Z',
            },
          ],
          settings: {
            themeId: 'new-year',
            colorScheme: 'light',
            interfaceStyle: 'pixel',
            dailyGoalMinutes: 150,
            ambientSound: 'rain',
            ambientVolume: 0.4,
            antiDistractionEnabled: true,
            snoozeMinutes: 5,
            minimizeOnReturn: true,
            distractionRules: [],
            updatedAt: '2026-12-14T10:00:00.000Z',
          },
          mascot: {
            name: 'Искорка',
            flameColor: 'neon',
            accessory: 'crown',
            treats: 4,
            totalFeeds: 2,
            lastFedAt: '2026-12-14T10:46:00.000Z',
            totalXp: 120,
          },
          updatedAt: '2026-12-14T10:46:00.000Z',
          appliedMutationIds: ['old-mut-1'],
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
    const initialState = (await initialRes.json()) as Record<string, unknown> & {
      modes: Array<{ id: string; name: string }>;
      sessions: Array<{ id: string; note?: string }>;
      distractionEvents: Array<{ id: string }>;
      settings: Record<string, unknown>;
    };
    expect('mascot' in initialState).toBe(false);
    expect('interfaceStyle' in initialState.settings).toBe(false);
    expect(initialState.modes).toHaveLength(1);
    expect(initialState.modes[0]?.name).toBe('Физика');
    expect(initialState.sessions).toHaveLength(1);
    expect(initialState.sessions[0]?.note).toBe('Задачи по оптике');
    expect(initialState.distractionEvents).toHaveLength(1);
    expect(initialState.settings.dailyGoalMinutes).toBe(150);
    expect(initialState.settings.dailyFatigueMinutes).toBe(360);
    expect(initialState.settings.customBreakIdeas).toEqual([]);
    expect(initialState.settings.ambientSound).toBe('rain');
    expect(initialState.settings.ambientVolume).toBe(0.4);

    // Legacy client sending mascot:feed alongside valid settings:update does not crash
    const mutations = [
      {
        id: 'ms-legacy-feed',
        timestamp: '2026-12-15T10:18:00.000Z',
        clientId: 'pc-old',
        type: 'mascot:feed',
        payload: { fedAt: '2026-12-15T10:18:00.000Z' },
      },
      {
        id: 'ms-settings-1',
        timestamp: '2026-12-15T10:19:00.000Z',
        clientId: 'pc-1',
        type: 'settings:update',
        payload: {
          themeId: 'midnight-aurora',
          dailyGoalMinutes: 180,
          dailyFatigueMinutes: 420,
          customBreakIdeas: ['Выйти на балкон на 2 минуты'],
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
      appliedIds: string[];
      state: Record<string, unknown> & {
        settings: Record<string, unknown>;
      };
    };
    expect(syncData.appliedIds).toEqual(['ms-settings-1']);
    expect('mascot' in syncData.state).toBe(false);
    expect(syncData.state.settings.themeId).toBe('midnight-aurora');
    expect(syncData.state.settings.dailyGoalMinutes).toBe(180);
    expect(syncData.state.settings.dailyFatigueMinutes).toBe(420);
    expect(syncData.state.settings.customBreakIdeas).toEqual(['Выйти на балкон на 2 минуты']);
    expect(syncData.state.settings.ambientSound).toBe('fireplace');
    expect(syncData.state.settings.ambientVolume).toBe(0.5);

    const persistedRaw = JSON.parse(fs.readFileSync(storeFile, 'utf8')) as Record<string, unknown> & {
      settings: Record<string, unknown>;
    };
    expect('mascot' in persistedRaw).toBe(false);
    expect('interfaceStyle' in persistedRaw.settings).toBe(false);
  });

  it('supports nginx-safe chunked audio upload, Range streaming download, WS broadcast, and deletion', async () => {
    const storeFile = makeTempStorePath();
    cleanupDirs.push(path.resolve(path.dirname(storeFile), '../..'));

    const server = createSyncServer({
      port: 0,
      host: '127.0.0.1',
      syncToken: 'sound-secret',
      nodeEnv: 'production',
      dataFile: storeFile,
    });
    handles.push(server);
    const bound = await server.listen();
    const baseUrl = `http://127.0.0.1:${bound.port}`;

    // Reject unsupported extension or oversized file
    const badExtRes = await fetch(`${baseUrl}/api/sounds/upload/init`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer sound-secret',
      },
      body: JSON.stringify({
        name: 'Bad',
        fileName: 'malware.exe',
        mimeType: 'application/octet-stream',
        sizeBytes: 1024,
      }),
    });
    expect(badExtRes.status).toBe(400);

    const tooBigRes = await fetch(`${baseUrl}/api/sounds/upload/init`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer sound-secret',
      },
      body: JSON.stringify({
        name: 'Huge',
        fileName: 'huge.mp3',
        mimeType: 'audio/mpeg',
        sizeBytes: 65 * 1024 * 1024,
      }),
    });
    expect(tooBigRes.status).toBe(400);

    // Connect WS to verify state:patch broadcast on complete
    const ws = new WebSocket(`ws://127.0.0.1:${bound.port}/ws?token=sound-secret`);
    await waitForMessage(ws, (m) => m.type === 'auth:ok');

    // Create ~500 KB synthetic audio buffer spanning 2 chunks (<= 384 KB each)
    const audioPayload = Buffer.alloc(500_000);
    for (let i = 0; i < audioPayload.length; i += 1) {
      audioPayload[i] = (i * 31) & 0xff;
    }

    const initRes = await fetch(`${baseUrl}/api/sounds/upload/init`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer sound-secret',
      },
      body: JSON.stringify({
        id: 'cafe-rain-1',
        name: 'Уютное кафе',
        fileName: 'cafe.mp3',
        mimeType: 'audio/mpeg',
        sizeBytes: audioPayload.length,
      }),
    });
    expect(initRes.status).toBe(200);
    const initJson = (await initRes.json()) as {
      uploadId: string;
      soundId: string;
      chunkSize: number;
    };
    expect(initJson.soundId).toBe('cafe-rain-1');
    expect(initJson.chunkSize).toBe(384_000);

    // Upload chunk 0 as raw octet-stream and chunk 1 as base64 JSON
    const chunk0 = audioPayload.subarray(0, initJson.chunkSize);
    const chunk1 = audioPayload.subarray(initJson.chunkSize);

    const c0Res = await fetch(`${baseUrl}/api/sounds/upload/${initJson.uploadId}/chunk?index=0`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/octet-stream',
        Authorization: 'Bearer sound-secret',
      },
      body: new Uint8Array(chunk0),
    });
    expect(c0Res.status).toBe(200);

    const c1Res = await fetch(`${baseUrl}/api/sounds/upload/${initJson.uploadId}/chunk?index=1`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer sound-secret',
      },
      body: JSON.stringify({ data: chunk1.toString('base64') }),
    });
    expect(c1Res.status).toBe(200);

    const patchPromise = waitForMessage(ws, (m) => m.type === 'state:patch');
    const completeRes = await fetch(`${baseUrl}/api/sounds/upload/${initJson.uploadId}/complete`, {
      method: 'POST',
      headers: { Authorization: 'Bearer sound-secret' },
    });
    expect(completeRes.status).toBe(200);
    const completeJson = (await completeRes.json()) as {
      sound: { id: string; name: string; sizeBytes: number };
      state: { customSounds: Array<{ id: string }> };
    };
    expect(completeJson.sound.name).toBe('Уютное кафе');
    expect(completeJson.sound.sizeBytes).toBe(audioPayload.length);
    expect(completeJson.state.customSounds.map((s) => s.id)).toEqual(['cafe-rain-1']);

    const patchMsg = await patchPromise;
    expect(patchMsg.type).toBe('state:patch');

    // Download via ?token= query param and verify exact bytes
    const unauthDownload = await fetch(`${baseUrl}/api/sounds/cafe-rain-1/file`);
    expect(unauthDownload.status).toBe(401);

    const fullDownload = await fetch(`${baseUrl}/api/sounds/cafe-rain-1/file?token=sound-secret`);
    expect(fullDownload.status).toBe(200);
    expect(fullDownload.headers.get('accept-ranges')).toBe('bytes');
    const downloadedBuf = Buffer.from(await fullDownload.arrayBuffer());
    expect(downloadedBuf.equals(audioPayload)).toBe(true);

    // Byte-range streaming check
    const rangeRes = await fetch(`${baseUrl}/api/sounds/cafe-rain-1/file`, {
      headers: {
        Authorization: 'Bearer sound-secret',
        Range: 'bytes=100-199',
      },
    });
    expect(rangeRes.status).toBe(206);
    expect(rangeRes.headers.get('content-range')).toBe(`bytes 100-199/${audioPayload.length}`);
    const sliceBuf = Buffer.from(await rangeRes.arrayBuffer());
    expect(sliceBuf.equals(audioPayload.subarray(100, 200))).toBe(true);

    // Delete sound removes file and metadata
    const delRes = await fetch(`${baseUrl}/api/sounds/cafe-rain-1`, {
      method: 'DELETE',
      headers: { Authorization: 'Bearer sound-secret' },
    });
    expect(delRes.status).toBe(200);
    const delJson = (await delRes.json()) as { state: { customSounds: unknown[] } };
    expect(delJson.state.customSounds).toEqual([]);

    const afterDelRes = await fetch(`${baseUrl}/api/sounds/cafe-rain-1/file?token=sound-secret`);
    expect(afterDelRes.status).toBe(404);

    ws.close();
  });

  it('persists dailyWrapUp:upsert across reload and broadcasts via state:patch', async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pf-wrapup-'));
    cleanupDirs.push(tmpDir);
    const storeFile = path.join(tmpDir, 'store.json');

    const server = createSyncServer({
      port: 0,
      host: '127.0.0.1',
      syncToken: 'wrapup-secret',
      nodeEnv: 'production',
      dataFile: storeFile,
    });
    handles.push(server);

    const bound = await server.listen();
    const baseUrl = `http://127.0.0.1:${bound.port}`;

    const ws = new WebSocket(`ws://127.0.0.1:${bound.port}/ws`);
    await new Promise<void>((resolve) => ws.once('open', () => resolve()));
    const authOk = waitForMessage(ws, (m) => m.type === 'auth:ok');
    ws.send(JSON.stringify({ type: 'auth', token: 'wrapup-secret' }));
    await authOk;

    const patchPromise = waitForMessage(ws, (m) => m.type === 'state:patch');
    const res = await fetch(`${baseUrl}/api/sync/events`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer wrapup-secret',
      },
      body: JSON.stringify({
        mutations: [
          {
            id: 'wrap-m1',
            timestamp: '2026-12-24T21:35:00.000Z',
            clientId: 'pc-1',
            type: 'dailyWrapUp:upsert',
            payload: {
              dateKey: '2026-12-24',
              dayOutcome: 'done',
              energyEvening: 2,
              blockers: ['none'],
              offTimerEntries: [
                {
                  id: 'off-1',
                  modeId: 'm1',
                  modeName: 'физика — задачи',
                  workType: 'active',
                  durationMin: 25,
                  artifact: '3 задачи на кинематику',
                },
              ],
              mainResult: 'Закрыл все задачи дня',
              nextDayFirstStep: 'Начать с №2',
            },
          },
        ],
      }),
    });
    expect(res.status).toBe(200);
    const json = (await res.json()) as {
      appliedIds: string[];
      state: { dailyWrapUps: Record<string, { mainResult: string; offTimerEntries: Array<{ durationMin: number }> }> };
    };
    expect(json.appliedIds).toEqual(['wrap-m1']);
    expect(json.state.dailyWrapUps['2026-12-24'].mainResult).toBe('Закрыл все задачи дня');
    expect(json.state.dailyWrapUps['2026-12-24'].offTimerEntries[0].durationMin).toBe(25);

    const patch = await patchPromise;
    expect(patch.type).toBe('state:patch');
    ws.close();

    // Verify reload from disk keeps dailyWrapUps intact
    const server2 = createSyncServer({
      port: 0,
      host: '127.0.0.1',
      syncToken: 'wrapup-secret',
      nodeEnv: 'production',
      dataFile: storeFile,
    });
    handles.push(server2);
    expect(server2.store.getState().dailyWrapUps?.['2026-12-24']?.nextDayFirstStep).toBe('Начать с №2');
  });
});
