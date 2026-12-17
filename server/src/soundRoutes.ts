import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { Express, Request, Response } from 'express';
import {
  CustomSoundTrack,
  isValidCustomSoundId,
  MAX_CUSTOM_SOUND_BYTES,
  normalizeCustomSoundName,
  SOUND_UPLOAD_CHUNK_SIZE,
  toPublicSyncState,
} from '@pixel-focus/shared';
import { AuthConfig, extractBearerToken, isAuthorizedToken } from './auth.js';
import { JsonFileStore } from './store.js';
import { WsBroadcastHub } from './wsHub.js';

const MAX_CHUNK_BYTES = 512 * 1024;
const STALE_UPLOAD_TTL_MS = 15 * 60 * 1000;

const ALLOWED_EXTENSIONS = new Set(['.mp3', '.ogg', '.wav', '.m4a']);
const MIME_BY_EXT: Record<string, string> = {
  '.mp3': 'audio/mpeg',
  '.ogg': 'audio/ogg',
  '.wav': 'audio/wav',
  '.m4a': 'audio/mp4',
};

interface PendingUploadSession {
  uploadId: string;
  soundId: string;
  name: string;
  fileName: string;
  ext: string;
  mimeType: string;
  expectedSizeBytes: number;
  receivedBytes: number;
  nextIndex: number;
  tempPath: string;
  createdAtMs: number;
  writeChain: Promise<void>;
}

export interface SoundRoutesDeps {
  store: JsonFileStore;
  wsHub: WsBroadcastHub;
  authConfig: AuthConfig;
  dataFile: string;
}

export interface SoundRoutesHandle {
  soundsDir: string;
  dispose: () => void;
}

function getSoundsDirectory(dataFile: string): string {
  return path.join(path.dirname(path.resolve(dataFile)), 'sounds');
}

function resolveSafeExt(fileName: string): string | null {
  const ext = path.extname(fileName.trim()).toLowerCase();
  return ALLOWED_EXTENSIONS.has(ext) ? ext : null;
}

function resolveSafeMime(ext: string, candidate?: unknown): string {
  if (typeof candidate === 'string') {
    const clean = candidate.split(';')[0].trim().toLowerCase();
    if (clean.startsWith('audio/') && clean.length <= 64) {
      return clean;
    }
  }
  return MIME_BY_EXT[ext] ?? 'audio/mpeg';
}

export async function removeSoundFilesForId(soundsDir: string, soundId: string): Promise<void> {
  if (!isValidCustomSoundId(soundId)) return;
  for (const ext of ALLOWED_EXTENSIONS) {
    const candidate = path.join(soundsDir, `${soundId}${ext}`);
    try {
      await fs.promises.unlink(candidate);
    } catch {
      // ignore missing file
    }
  }
}

function findExistingSoundFile(soundsDir: string, track: CustomSoundTrack): string | null {
  if (!isValidCustomSoundId(track.id)) return null;
  const preferredExt = resolveSafeExt(track.fileName);
  const candidates = preferredExt
    ? [preferredExt, ...Array.from(ALLOWED_EXTENSIONS).filter((e) => e !== preferredExt)]
    : Array.from(ALLOWED_EXTENSIONS);

  for (const ext of candidates) {
    const full = path.join(soundsDir, `${track.id}${ext}`);
    if (fs.existsSync(full)) {
      return full;
    }
  }
  return null;
}

export function registerSoundRoutes(
  app: Express,
  deps: SoundRoutesDeps,
): SoundRoutesHandle {
  const { store, wsHub, authConfig, dataFile } = deps;
  const soundsDir = getSoundsDirectory(dataFile);
  const tmpDir = path.join(soundsDir, '.tmp');
  fs.mkdirSync(tmpDir, { recursive: true });

  const uploads = new Map<string, PendingUploadSession>();

  const requireAuth = (req: Request, res: Response): boolean => {
    const headerToken = extractBearerToken(req.headers.authorization);
    const queryToken = typeof req.query.token === 'string' ? req.query.token.trim() : undefined;
    const token = headerToken ?? queryToken;
    if (!isAuthorizedToken(token, authConfig)) {
      res.status(401).json({
        ok: false,
        error: 'Требуется действующий токен синхронизации (Bearer SYNC_TOKEN).',
      });
      return false;
    }
    return true;
  };

  const cleanupStaleUploads = (): void => {
    const now = Date.now();
    for (const [uploadId, session] of uploads.entries()) {
      if (now - session.createdAtMs > STALE_UPLOAD_TTL_MS) {
        uploads.delete(uploadId);
        void fs.promises.unlink(session.tempPath).catch(() => undefined);
      }
    }
  };

  const cleanupTimer = setInterval(cleanupStaleUploads, 5 * 60 * 1000);
  cleanupTimer.unref();

  app.post('/api/sounds/upload/init', async (req, res) => {
    if (!requireAuth(req, res)) return;

    const body = (req.body ?? {}) as Record<string, unknown>;
    const rawFileName = typeof body.fileName === 'string' ? body.fileName.trim() : '';
    const ext = resolveSafeExt(rawFileName);
    if (!ext) {
      res.status(400).json({
        ok: false,
        error: 'Поддерживаются только аудиофайлы .mp3, .ogg, .wav и .m4a.',
      });
      return;
    }

    const sizeBytes =
      typeof body.sizeBytes === 'number' && Number.isFinite(body.sizeBytes)
        ? Math.floor(body.sizeBytes)
        : 0;
    if (sizeBytes <= 0 || sizeBytes > MAX_CUSTOM_SOUND_BYTES) {
      res.status(400).json({
        ok: false,
        error: 'Размер аудиофайла должен быть от 1 байта до 60 МБ.',
      });
      return;
    }

    const requestedId = typeof body.id === 'string' ? body.id.trim() : '';
    const soundId = isValidCustomSoundId(requestedId) ? requestedId : crypto.randomUUID();
    const uploadId = crypto.randomUUID();
    const cleanFileName = path.basename(rawFileName).slice(0, 140) || `${soundId}${ext}`;
    const baseName = cleanFileName.replace(/\.[^.]+$/, '') || 'Свой звук';
    const name = normalizeCustomSoundName(body.name, baseName);
    const mimeType = resolveSafeMime(ext, body.mimeType);

    await fs.promises.mkdir(tmpDir, { recursive: true });
    const tempPath = path.join(tmpDir, `${uploadId}.part`);
    await fs.promises.writeFile(tempPath, Buffer.alloc(0));

    uploads.set(uploadId, {
      uploadId,
      soundId,
      name,
      fileName: cleanFileName,
      ext,
      mimeType,
      expectedSizeBytes: sizeBytes,
      receivedBytes: 0,
      nextIndex: 0,
      tempPath,
      createdAtMs: Date.now(),
      writeChain: Promise.resolve(),
    });

    res.json({
      ok: true,
      uploadId,
      soundId,
      chunkSize: SOUND_UPLOAD_CHUNK_SIZE,
    });
  });

  app.post(
    '/api/sounds/upload/:uploadId/chunk',
    express.raw({ type: 'application/octet-stream', limit: '512kb' }),
    async (req, res) => {
      if (!requireAuth(req, res)) return;

      const uploadId = req.params.uploadId;
      const session = uploads.get(uploadId);
      if (!session) {
        res.status(404).json({
          ok: false,
          error: 'Сессия загрузки звука не найдена или устарела.',
        });
        return;
      }

      const indexRaw = typeof req.query.index === 'string' ? req.query.index : '';
      const index = Number.parseInt(indexRaw, 10);
      if (Number.isNaN(index) || index !== session.nextIndex) {
        res.status(409).json({
          ok: false,
          error: `Ожидался фрагмент #${session.nextIndex}, получен #${indexRaw || '?'}.`,
        });
        return;
      }

      let chunkBuf: Buffer | null = null;
      if (Buffer.isBuffer(req.body)) {
        chunkBuf = req.body;
      } else if (
        req.body &&
        typeof req.body === 'object' &&
        typeof (req.body as { data?: unknown }).data === 'string'
      ) {
        chunkBuf = Buffer.from((req.body as { data: string }).data, 'base64');
      }

      if (!chunkBuf || chunkBuf.length === 0) {
        res.status(400).json({
          ok: false,
          error: 'Фрагмент аудио пуст или имеет неподдерживаемый формат.',
        });
        return;
      }

      if (chunkBuf.length > MAX_CHUNK_BYTES) {
        res.status(413).json({
          ok: false,
          error: 'Размер одного фрагмента превышает лимит 512 КБ.',
        });
        return;
      }

      if (session.receivedBytes + chunkBuf.length > MAX_CUSTOM_SOUND_BYTES) {
        uploads.delete(uploadId);
        void fs.promises.unlink(session.tempPath).catch(() => undefined);
        res.status(413).json({
          ok: false,
          error: 'Превышен максимальный размер аудиофайла 60 МБ.',
        });
        return;
      }

      const bufToAppend = chunkBuf;
      session.writeChain = session.writeChain.then(() =>
        fs.promises.appendFile(session.tempPath, bufToAppend),
      );
      await session.writeChain;

      session.receivedBytes += bufToAppend.length;
      session.nextIndex += 1;

      res.json({
        ok: true,
        index,
        receivedBytes: session.receivedBytes,
      });
    },
  );

  app.post('/api/sounds/upload/:uploadId/complete', async (req, res) => {
    if (!requireAuth(req, res)) return;

    const uploadId = req.params.uploadId;
    const session = uploads.get(uploadId);
    if (!session) {
      res.status(404).json({
        ok: false,
        error: 'Сессия загрузки звука не найдена.',
      });
      return;
    }

    await session.writeChain;
    uploads.delete(uploadId);

    if (session.receivedBytes <= 0 || session.receivedBytes !== session.expectedSizeBytes) {
      await fs.promises.unlink(session.tempPath).catch(() => undefined);
      res.status(400).json({
        ok: false,
        error: `Размер полученных данных (${session.receivedBytes}) не совпадает с ожидаемым (${session.expectedSizeBytes}).`,
      });
      return;
    }

    await fs.promises.mkdir(soundsDir, { recursive: true });
    await removeSoundFilesForId(soundsDir, session.soundId);
    const finalPath = path.join(soundsDir, `${session.soundId}${session.ext}`);
    await fs.promises.rename(session.tempPath, finalPath);

    const nowIso = new Date().toISOString();
    const sound: CustomSoundTrack = {
      id: session.soundId,
      name: session.name,
      fileName: session.fileName,
      mimeType: session.mimeType,
      sizeBytes: session.receivedBytes,
      createdAt: nowIso,
    };

    const { state, appliedIds } = await store.applyAndPersist([
      {
        id: crypto.randomUUID(),
        timestamp: nowIso,
        clientId: 'server-sound-upload',
        type: 'sound:add',
        payload: { sound },
      },
    ]);
    const publicState = toPublicSyncState(state);
    if (appliedIds.length > 0) {
      wsHub.broadcastStatePatch(publicState, appliedIds);
    }

    res.json({
      ok: true,
      sound,
      state: publicState,
    });
  });

  app.get('/api/sounds/:soundId/file', async (req, res) => {
    if (!requireAuth(req, res)) return;

    const soundId = req.params.soundId;
    if (!isValidCustomSoundId(soundId)) {
      res.status(400).json({ ok: false, error: 'Некорректный идентификатор звука.' });
      return;
    }

    const state = store.getState();
    const track = state.customSounds.find((s) => s.id === soundId);
    if (!track) {
      res.status(404).json({ ok: false, error: 'Пользовательский звук не найден.' });
      return;
    }

    const filePath = findExistingSoundFile(soundsDir, track);
    if (!filePath) {
      res.status(404).json({ ok: false, error: 'Аудиофайл отсутствует на сервере.' });
      return;
    }

    const stat = await fs.promises.stat(filePath);
    const totalSize = stat.size;
    const ext = path.extname(filePath).toLowerCase();
    const contentType = track.mimeType || MIME_BY_EXT[ext] || 'audio/mpeg';
    const rangeHeader = req.headers.range;

    res.setHeader('Accept-Ranges', 'bytes');
    res.setHeader('Content-Type', contentType);
    res.setHeader('Cache-Control', 'private, max-age=86400');

    if (rangeHeader) {
      const match = /^bytes=(\d*)-(\d*)$/i.exec(rangeHeader.trim());
      if (!match) {
        res.status(416).setHeader('Content-Range', `bytes */${totalSize}`).end();
        return;
      }
      const start = match[1] ? Number.parseInt(match[1], 10) : 0;
      const end = match[2] ? Math.min(totalSize - 1, Number.parseInt(match[2], 10)) : totalSize - 1;
      if (Number.isNaN(start) || Number.isNaN(end) || start > end || start >= totalSize) {
        res.status(416).setHeader('Content-Range', `bytes */${totalSize}`).end();
        return;
      }
      res.status(206);
      res.setHeader('Content-Range', `bytes ${start}-${end}/${totalSize}`);
      res.setHeader('Content-Length', String(end - start + 1));
      fs.createReadStream(filePath, { start, end }).pipe(res);
      return;
    }

    res.status(200);
    res.setHeader('Content-Length', String(totalSize));
    fs.createReadStream(filePath).pipe(res);
  });

  app.delete('/api/sounds/:soundId', async (req, res) => {
    if (!requireAuth(req, res)) return;

    const soundId = req.params.soundId;
    if (!isValidCustomSoundId(soundId)) {
      res.status(400).json({ ok: false, error: 'Некорректный идентификатор звука.' });
      return;
    }

    await removeSoundFilesForId(soundsDir, soundId);

    const nowIso = new Date().toISOString();
    const { state, appliedIds } = await store.applyAndPersist([
      {
        id: crypto.randomUUID(),
        timestamp: nowIso,
        clientId: 'server-sound-delete',
        type: 'sound:delete',
        payload: { id: soundId },
      },
    ]);
    const publicState = toPublicSyncState(state);
    if (appliedIds.length > 0) {
      wsHub.broadcastStatePatch(publicState, appliedIds);
    }

    res.json({
      ok: true,
      state: publicState,
    });
  });

  return {
    soundsDir,
    dispose: () => {
      clearInterval(cleanupTimer);
      for (const session of uploads.values()) {
        void fs.promises.unlink(session.tempPath).catch(() => undefined);
      }
      uploads.clear();
    },
  };
}
