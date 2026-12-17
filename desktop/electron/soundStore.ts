import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { BrowserWindow, dialog } from 'electron';
import {
  CustomSoundTrack,
  isValidCustomSoundId,
  MAX_CUSTOM_SOUND_BYTES,
  normalizeCustomSoundName,
  SOUND_UPLOAD_CHUNK_SIZE,
} from '@pixel-focus/shared';

const ALLOWED_EXTENSIONS = new Set(['.mp3', '.ogg', '.wav', '.m4a']);
const MIME_BY_EXT: Record<string, string> = {
  '.mp3': 'audio/mpeg',
  '.ogg': 'audio/ogg',
  '.wav': 'audio/wav',
  '.m4a': 'audio/mp4',
};

export interface SoundBytesPayload {
  bytes: Uint8Array;
  mimeType: string;
}

export class DesktopSoundStore {
  private readonly soundsDir: string;
  private readonly pendingFile: string;
  private pendingUploads: Set<string>;
  private syncing = false;

  constructor(userDataDir: string) {
    this.soundsDir = path.join(path.resolve(userDataDir), 'sounds');
    this.pendingFile = path.join(this.soundsDir, 'pending-uploads.json');
    fs.mkdirSync(this.soundsDir, { recursive: true });
    this.pendingUploads = this.loadPendingUploads();
  }

  private loadPendingUploads(): Set<string> {
    if (!fs.existsSync(this.pendingFile)) {
      return new Set();
    }
    try {
      const raw = JSON.parse(fs.readFileSync(this.pendingFile, 'utf8'));
      if (Array.isArray(raw)) {
        return new Set(raw.filter((id): id is string => isValidCustomSoundId(id)));
      }
    } catch {
      // ignore corrupted pending list
    }
    return new Set();
  }

  private savePendingUploads(): void {
    fs.mkdirSync(this.soundsDir, { recursive: true });
    fs.writeFileSync(
      this.pendingFile,
      JSON.stringify(Array.from(this.pendingUploads), null, 2),
      'utf8',
    );
  }

  private findLocalFile(soundId: string, fileName?: string): string | null {
    if (!isValidCustomSoundId(soundId)) return null;
    const preferredExt = fileName ? path.extname(fileName).toLowerCase() : '';
    const candidates = ALLOWED_EXTENSIONS.has(preferredExt)
      ? [preferredExt, ...Array.from(ALLOWED_EXTENSIONS).filter((e) => e !== preferredExt)]
      : Array.from(ALLOWED_EXTENSIONS);

    for (const ext of candidates) {
      const full = path.join(this.soundsDir, `${soundId}${ext}`);
      if (fs.existsSync(full)) {
        return full;
      }
    }
    return null;
  }

  async pickAndImportSound(parentWindow?: BrowserWindow | null): Promise<CustomSoundTrack | null> {
    const options: Electron.OpenDialogOptions = {
      title: 'Добавить фоновый звук',
      properties: ['openFile'],
      filters: [
        { name: 'Аудиофайлы', extensions: ['mp3', 'ogg', 'wav', 'm4a'] },
      ],
    };
    const result = parentWindow && !parentWindow.isDestroyed()
      ? await dialog.showOpenDialog(parentWindow, options)
      : await dialog.showOpenDialog(options);

    if (result.canceled || result.filePaths.length === 0) {
      return null;
    }

    return this.importSoundFromFile(result.filePaths[0]);
  }

  async importSoundFromFile(
    sourcePath: string,
    customName?: string,
  ): Promise<CustomSoundTrack> {
    const ext = path.extname(sourcePath).toLowerCase();
    if (!ALLOWED_EXTENSIONS.has(ext)) {
      throw new Error('Поддерживаются только аудиофайлы .mp3, .ogg, .wav и .m4a.');
    }

    const stat = await fs.promises.stat(sourcePath);
    if (!stat.isFile() || stat.size <= 0 || stat.size > MAX_CUSTOM_SOUND_BYTES) {
      throw new Error('Размер аудиофайла должен быть не больше 60 МБ.');
    }

    const id = crypto.randomUUID();
    const fileName = path.basename(sourcePath).slice(0, 140) || `${id}${ext}`;
    const baseName = fileName.replace(/\.[^.]+$/, '') || 'Свой звук';
    const name = normalizeCustomSoundName(customName, baseName);
    const mimeType = MIME_BY_EXT[ext] ?? 'audio/mpeg';

    await fs.promises.mkdir(this.soundsDir, { recursive: true });
    const destPath = path.join(this.soundsDir, `${id}${ext}`);
    await fs.promises.copyFile(sourcePath, destPath);

    this.pendingUploads.add(id);
    this.savePendingUploads();

    return {
      id,
      name,
      fileName,
      mimeType,
      sizeBytes: stat.size,
      createdAt: new Date().toISOString(),
    };
  }

  async readSoundBytes(
    track: CustomSoundTrack,
    serverUrl: string,
    syncToken: string,
  ): Promise<SoundBytesPayload | null> {
    let localPath = this.findLocalFile(track.id, track.fileName);
    if (!localPath) {
      const downloaded = await this.downloadSound(track, serverUrl, syncToken);
      if (downloaded) {
        localPath = this.findLocalFile(track.id, track.fileName);
      }
    }
    if (!localPath) {
      return null;
    }

    const buf = await fs.promises.readFile(localPath);
    const ext = path.extname(localPath).toLowerCase();
    return {
      bytes: new Uint8Array(buf.buffer, buf.byteOffset, buf.byteLength),
      mimeType: track.mimeType || MIME_BY_EXT[ext] || 'audio/mpeg',
    };
  }

  async deleteSound(
    soundId: string,
    serverUrl: string,
    syncToken: string,
  ): Promise<void> {
    if (!isValidCustomSoundId(soundId)) return;
    this.pendingUploads.delete(soundId);
    this.savePendingUploads();

    for (const ext of ALLOWED_EXTENSIONS) {
      const full = path.join(this.soundsDir, `${soundId}${ext}`);
      await fs.promises.unlink(full).catch(() => undefined);
    }

    const baseUrl = this.normalizeBaseUrl(serverUrl);
    if (!baseUrl) return;
    const headers: Record<string, string> = {};
    if (syncToken.trim()) {
      headers.Authorization = `Bearer ${syncToken.trim()}`;
    }
    try {
      await fetch(`${baseUrl}/api/sounds/${encodeURIComponent(soundId)}`, {
        method: 'DELETE',
        headers,
      });
    } catch {
      // Offline; sync mutation sound:delete will clean server later
    }
  }

  async syncSoundsWithServer(
    customSounds: CustomSoundTrack[],
    serverUrl: string,
    syncToken: string,
  ): Promise<void> {
    if (this.syncing) return;
    const baseUrl = this.normalizeBaseUrl(serverUrl);
    if (!baseUrl) return;

    this.syncing = true;
    try {
      for (const track of customSounds) {
        if (this.pendingUploads.has(track.id)) {
          const localPath = this.findLocalFile(track.id, track.fileName);
          if (localPath) {
            const uploaded = await this.uploadSoundInChunks(
              track,
              localPath,
              baseUrl,
              syncToken,
            );
            if (uploaded) {
              this.pendingUploads.delete(track.id);
              this.savePendingUploads();
            }
          }
        } else if (!this.findLocalFile(track.id, track.fileName)) {
          await this.downloadSound(track, baseUrl, syncToken);
        }
      }
    } finally {
      this.syncing = false;
    }
  }

  private async uploadSoundInChunks(
    track: CustomSoundTrack,
    localPath: string,
    baseUrl: string,
    syncToken: string,
  ): Promise<boolean> {
    let fileHandle: fs.promises.FileHandle | null = null;
    try {
      const stat = await fs.promises.stat(localPath);
      const totalBytes = stat.size;
      if (totalBytes <= 0 || totalBytes > MAX_CUSTOM_SOUND_BYTES) {
        return false;
      }

      const authHeaders: Record<string, string> = {};
      if (syncToken.trim()) {
        authHeaders.Authorization = `Bearer ${syncToken.trim()}`;
      }

      const initRes = await fetch(`${baseUrl}/api/sounds/upload/init`, {
        method: 'POST',
        headers: {
          ...authHeaders,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          id: track.id,
          name: track.name,
          fileName: track.fileName,
          mimeType: track.mimeType,
          sizeBytes: totalBytes,
        }),
      });
      if (!initRes.ok) {
        return false;
      }

      const initData = (await initRes.json()) as {
        uploadId?: string;
        chunkSize?: number;
      };
      if (!initData.uploadId) {
        return false;
      }

      const chunkSize = Math.min(
        SOUND_UPLOAD_CHUNK_SIZE,
        Math.max(64 * 1024, initData.chunkSize ?? SOUND_UPLOAD_CHUNK_SIZE),
      );
      fileHandle = await fs.promises.open(localPath, 'r');
      const chunkBuffer = Buffer.allocUnsafe(chunkSize);
      let index = 0;
      for (let offset = 0; offset < totalBytes; offset += chunkSize) {
        const toRead = Math.min(chunkSize, totalBytes - offset);
        const { bytesRead } = await fileHandle.read(chunkBuffer, 0, toRead, offset);
        if (bytesRead <= 0) {
          return false;
        }
        const slice = chunkBuffer.subarray(0, bytesRead);
        const chunkRes = await fetch(
          `${baseUrl}/api/sounds/upload/${encodeURIComponent(initData.uploadId)}/chunk?index=${index}`,
          {
            method: 'POST',
            headers: {
              ...authHeaders,
              'Content-Type': 'application/octet-stream',
            },
            body: new Uint8Array(slice),
          },
        );
        if (!chunkRes.ok) {
          return false;
        }
        index += 1;
      }

      const completeRes = await fetch(
        `${baseUrl}/api/sounds/upload/${encodeURIComponent(initData.uploadId)}/complete`,
        {
          method: 'POST',
          headers: authHeaders,
        },
      );
      return completeRes.ok;
    } catch {
      return false;
    } finally {
      await fileHandle?.close().catch(() => undefined);
    }
  }

  private async downloadSound(
    track: CustomSoundTrack,
    serverUrl: string,
    syncToken: string,
  ): Promise<boolean> {
    const baseUrl = this.normalizeBaseUrl(serverUrl);
    if (!baseUrl || !isValidCustomSoundId(track.id)) return false;

    const extCandidate = path.extname(track.fileName).toLowerCase();
    const ext = ALLOWED_EXTENSIONS.has(extCandidate) ? extCandidate : '.mp3';
    const destPath = path.join(this.soundsDir, `${track.id}${ext}`);
    const tmpPath = `${destPath}.${process.pid}.tmp`;

    try {
      const headers: Record<string, string> = {};
      if (syncToken.trim()) {
        headers.Authorization = `Bearer ${syncToken.trim()}`;
      }
      const res = await fetch(`${baseUrl}/api/sounds/${encodeURIComponent(track.id)}/file`, {
        headers,
      });
      if (!res.ok) {
        return false;
      }
      const arr = await res.arrayBuffer();
      if (arr.byteLength <= 0 || arr.byteLength > MAX_CUSTOM_SOUND_BYTES) {
        return false;
      }
      await fs.promises.mkdir(this.soundsDir, { recursive: true });
      await fs.promises.writeFile(tmpPath, Buffer.from(arr));
      await fs.promises.rename(tmpPath, destPath);
      return true;
    } catch {
      await fs.promises.unlink(tmpPath).catch(() => undefined);
      return false;
    }
  }

  private normalizeBaseUrl(rawUrl: string): string | null {
    const trimmed = rawUrl.trim().replace(/\/+$/, '');
    if (!trimmed) return null;
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        return null;
      }
      return parsed.toString().replace(/\/+$/, '');
    } catch {
      return null;
    }
  }
}
