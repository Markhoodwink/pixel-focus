import fs from 'node:fs';
import path from 'node:path';
import {
  applyMutations,
  createInitialSyncState,
  normalizeCustomSounds,
  normalizeDailyWrapUps,
  normalizeMobileScreenTime,
  normalizeResolveQueue,
  normalizeSyncedSettings,
  SyncMutation,
  SyncState,
} from '@pixel-focus/shared';

export class JsonFileStore {
  private readonly filePath: string;
  private state: SyncState;
  private writeChain: Promise<void> = Promise.resolve();

  constructor(filePath: string) {
    this.filePath = path.resolve(filePath);
    this.state = this.loadFromDisk();
  }

  private loadFromDisk(): SyncState {
    if (!fs.existsSync(this.filePath)) {
      return createInitialSyncState();
    }

    try {
      const raw = fs.readFileSync(this.filePath, 'utf8');
      const parsed = JSON.parse(raw) as Partial<SyncState>;
      const fallback = createInitialSyncState();

      const mobileScreenTime = normalizeMobileScreenTime(parsed.mobileScreenTime);
      const parsedModes = Array.isArray(parsed.modes) ? parsed.modes : [];
      return {
        activeSession: parsed.activeSession ?? null,
        modes: parsedModes,
        sessions: Array.isArray(parsed.sessions) ? parsed.sessions : [],
        distractionEvents: Array.isArray(parsed.distractionEvents)
          ? parsed.distractionEvents
          : [],
        customSounds: normalizeCustomSounds(parsed.customSounds),
        settings: normalizeSyncedSettings(parsed.settings, fallback.settings.updatedAt),
        ...(mobileScreenTime ? { mobileScreenTime } : {}),
        resolveQueue: normalizeResolveQueue(parsed.resolveQueue),
        dailyWrapUps: normalizeDailyWrapUps(parsed.dailyWrapUps, parsedModes),
        lastAuditExportAt:
          typeof parsed.lastAuditExportAt === 'string' ? parsed.lastAuditExportAt : null,
        lastNotebookExportAt:
          typeof parsed.lastNotebookExportAt === 'string' ? parsed.lastNotebookExportAt : null,
        updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : fallback.updatedAt,
        appliedMutationIds: Array.isArray(parsed.appliedMutationIds)
          ? parsed.appliedMutationIds
          : [],
      };
    } catch (error) {
      console.error('[PixelFocus Store] Ошибка чтения store.json, создано чистое состояние:', error);
      return createInitialSyncState();
    }
  }

  getState(): SyncState {
    return this.state;
  }

  async applyAndPersist(
    mutations: SyncMutation[],
  ): Promise<{ state: SyncState; appliedIds: string[] }> {
    const result = applyMutations(this.state, mutations);
    if (result.appliedIds.length === 0) {
      return result;
    }

    this.state = result.state;
    await this.enqueueSave(result.state);
    return result;
  }

  private enqueueSave(snapshot: SyncState): Promise<void> {
    this.writeChain = this.writeChain.then(() => this.writeAtomic(snapshot));
    return this.writeChain;
  }

  private async writeAtomic(snapshot: SyncState): Promise<void> {
    const dir = path.dirname(this.filePath);
    fs.mkdirSync(dir, { recursive: true });
    const tmpPath = `${this.filePath}.${process.pid}.${Date.now()}.tmp`;
    const serialized = JSON.stringify(snapshot, null, 2);
    await fs.promises.writeFile(tmpPath, serialized, 'utf8');
    await fs.promises.rename(tmpPath, this.filePath);
  }
}
