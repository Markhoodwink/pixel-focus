import http from 'node:http';
import express from 'express';
import {
  APP_VERSION,
  SyncMutation,
  toPublicSyncState,
} from '@pixel-focus/shared';
import { createAuthMiddleware } from './auth.js';
import { ServerConfig } from './config.js';
import { registerSoundRoutes, removeSoundFilesForId } from './soundRoutes.js';
import { JsonFileStore } from './store.js';
import { WsBroadcastHub } from './wsHub.js';

export interface SyncServerHandle {
  app: express.Express;
  httpServer: http.Server;
  store: JsonFileStore;
  wsHub: WsBroadcastHub;
  listen: () => Promise<{ port: number; host: string }>;
  close: () => Promise<void>;
}

const SESSION_MUTATION_TYPES = new Set([
  'session:start',
  'session:startStandaloneBreak',
  'session:pause',
  'session:resume',
  'session:finish',
  'session:cancel',
  'session:focusComplete',
  'session:extendFocus',
  'session:finishFocusToBreak',
  'session:startBreak',
  'session:skipBreak',
  'session:breakComplete',
  'session:extendBreak',
  'session:startNextRound',
]);

export const REGISTERED_WRAPUP_MUTATION_TYPES = new Set([
  'dailyWrapUp:upsert',
]);

function isValidMutation(item: unknown): item is SyncMutation {
  if (!item || typeof item !== 'object') {
    return false;
  }
  const record = item as Record<string, unknown>;
  return (
    typeof record.id === 'string' &&
    record.id.length > 0 &&
    typeof record.timestamp === 'string' &&
    typeof record.clientId === 'string' &&
    typeof record.type === 'string' &&
    typeof record.payload === 'object' &&
    record.payload !== null
  );
}

export function createSyncServer(config: ServerConfig): SyncServerHandle {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  const store = new JsonFileStore(config.dataFile);
  const httpServer = http.createServer(app);
  const authConfig = { syncToken: config.syncToken, nodeEnv: config.nodeEnv };
  const wsHub = new WsBroadcastHub(httpServer, authConfig);
  const authMiddleware = createAuthMiddleware(authConfig);
  const startedAtMs = Date.now();
  const soundRoutes = registerSoundRoutes(app, {
    store,
    wsHub,
    authConfig,
    dataFile: config.dataFile,
  });

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      version: APP_VERSION,
      uptimeSec: Math.floor((Date.now() - startedAtMs) / 1000),
      connectedClients: wsHub.getConnectedClientCount(),
    });
  });

  app.get('/api/state', authMiddleware, (_req, res) => {
    res.json(toPublicSyncState(store.getState()));
  });

  app.post('/api/sync/events', authMiddleware, async (req, res) => {
    const body = req.body as { mutations?: unknown };
    if (!body || !Array.isArray(body.mutations)) {
      res.status(400).json({
        ok: false,
        error: 'Поле mutations должно быть массивом событий синхронизации.',
      });
      return;
    }

    const invalid = body.mutations.find((m) => !isValidMutation(m));
    if (invalid !== undefined) {
      res.status(400).json({
        ok: false,
        error: 'Обнаружено некорректное событие синхронизации в массиве mutations.',
      });
      return;
    }

    const mutations = body.mutations as SyncMutation[];
    const { state, appliedIds } = await store.applyAndPersist(mutations);
    const publicState = toPublicSyncState(state);

    for (const m of mutations) {
      if (m.type === 'sound:delete' && appliedIds.includes(m.id)) {
        await removeSoundFilesForId(soundRoutes.soundsDir, m.payload.id);
      }
    }

    if (appliedIds.length > 0) {
      wsHub.broadcastStatePatch(publicState, appliedIds);
      const hasSessionUpdate = mutations.some(
        (m) => appliedIds.includes(m.id) && SESSION_MUTATION_TYPES.has(m.type),
      );
      if (hasSessionUpdate) {
        wsHub.broadcastSessionUpdated(publicState.activeSession, publicState.updatedAt);
      }
    }

    res.json({
      ok: true,
      appliedIds,
      state: publicState,
    });
  });

  const listen = (): Promise<{ port: number; host: string }> =>
    new Promise((resolve, reject) => {
      httpServer.once('error', reject);
      httpServer.listen(config.port, config.host, () => {
        httpServer.off('error', reject);
        const addr = httpServer.address();
        const boundPort =
          typeof addr === 'object' && addr !== null ? addr.port : config.port;
        resolve({ port: boundPort, host: config.host });
      });
    });

  const close = async (): Promise<void> => {
    soundRoutes.dispose();
    await wsHub.close();
    await new Promise<void>((resolve, reject) => {
      if (!httpServer.listening) {
        resolve();
        return;
      }
      httpServer.close((err) => {
        if (err) reject(err);
        else resolve();
      });
    });
  };

  return {
    app,
    httpServer,
    store,
    wsHub,
    listen,
    close,
  };
}
