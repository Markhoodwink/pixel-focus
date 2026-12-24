import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {
  applyMutation,
  applyMutations,
  createDefaultLocalConfig,
  createInitialSyncState,
  LocalDesktopConfig,
  normalizeCustomSounds,
  normalizeDailyWrapUps,
  normalizeMobileScreenTime,
  normalizeResolveQueue,
  normalizeSyncedSettings,
  PublicSyncState,
  SyncMutation,
  SyncState,
  toPublicSyncState,
} from '@pixel-focus/shared';

interface PersistedDesktopFile {
  clientId: string;
  state: SyncState;
  pendingMutations: SyncMutation[];
  localConfig: LocalDesktopConfig;
}

const VALID_MUTATION_TYPES = new Set<string>([
  'mode:create',
  'mode:update',
  'mode:reorder',
  'mode:delete',
  'session:start',
  'session:startStandaloneBreak',
  'session:pause',
  'session:resume',
  'session:finish',
  'session:focusComplete',
  'session:extendFocus',
  'session:finishFocusToBreak',
  'session:startBreak',
  'session:skipBreak',
  'session:breakComplete',
  'session:extendBreak',
  'session:startNextRound',
  'session:updateNote',
  'session:updateReview',
  'resolveQueue:add',
  'resolveQueue:attempt',
  'resolveQueue:delete',
  'session:cancel',
  'distraction:log',
  'settings:update',
  'sound:add',
  'sound:rename',
  'sound:delete',
  'screenTime:sync',
  'export:markTimestamp',
  'dailyWrapUp:upsert',
]);

export class LocalDesktopStore {
  private readonly filePath: string;
  private data: PersistedDesktopFile;

  constructor(filePath: string) {
    this.filePath = path.resolve(filePath);
    this.data = this.load();
  }

  private load(): PersistedDesktopFile {
    const fallbackState = createInitialSyncState();
    const fallbackConfig = createDefaultLocalConfig();
    const defaultData: PersistedDesktopFile = {
      clientId: `win-${crypto.randomUUID()}`,
      state: fallbackState,
      pendingMutations: [],
      localConfig: fallbackConfig,
    };

    if (!fs.existsSync(this.filePath)) {
      return defaultData;
    }

    try {
      const raw = fs.readFileSync(this.filePath, 'utf8');
      const parsed = JSON.parse(raw) as Partial<PersistedDesktopFile>;
      const parsedState = parsed.state;
      const parsedScreenTime = parsedState ? normalizeMobileScreenTime(parsedState.mobileScreenTime) : null;
      return {
        clientId:
          typeof parsed.clientId === 'string' && parsed.clientId
            ? parsed.clientId
            : defaultData.clientId,
        state: parsedState
          ? {
              activeSession: parsedState.activeSession ?? null,
              modes: Array.isArray(parsedState.modes) ? parsedState.modes : [],
              sessions: Array.isArray(parsedState.sessions) ? parsedState.sessions : [],
              distractionEvents: Array.isArray(parsedState.distractionEvents)
                ? parsedState.distractionEvents
                : [],
              customSounds: normalizeCustomSounds(parsedState.customSounds),
              settings: normalizeSyncedSettings(
                parsedState.settings,
                fallbackState.settings.updatedAt,
              ),
              ...(parsedScreenTime ? { mobileScreenTime: parsedScreenTime } : {}),
              resolveQueue: normalizeResolveQueue(parsedState.resolveQueue),
              dailyWrapUps: normalizeDailyWrapUps(
                parsedState.dailyWrapUps,
                Array.isArray(parsedState.modes) ? parsedState.modes : [],
              ),
              lastAuditExportAt:
                typeof parsedState.lastAuditExportAt === 'string'
                  ? parsedState.lastAuditExportAt
                  : null,
              lastNotebookExportAt:
                typeof parsedState.lastNotebookExportAt === 'string'
                  ? parsedState.lastNotebookExportAt
                  : null,
              updatedAt:
                typeof parsedState.updatedAt === 'string'
                  ? parsedState.updatedAt
                  : fallbackState.updatedAt,
              appliedMutationIds: Array.isArray(parsedState.appliedMutationIds)
                ? parsedState.appliedMutationIds
                : [],
            }
          : fallbackState,
        pendingMutations: Array.isArray(parsed.pendingMutations)
          ? parsed.pendingMutations.filter(
              (m) => m && typeof m.type === 'string' && VALID_MUTATION_TYPES.has(m.type),
            )
          : [],
        localConfig: parsed.localConfig
          ? { ...fallbackConfig, ...parsed.localConfig }
          : fallbackConfig,
      };
    } catch (error) {
      console.error('[PixelFocus LocalStore] Ошибка чтения локального файла, сброс:', error);
      return defaultData;
    }
  }

  private saveSync(): void {
    const dir = path.dirname(this.filePath);
    fs.mkdirSync(dir, { recursive: true });
    const tmpPath = `${this.filePath}.${process.pid}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(this.data, null, 2), 'utf8');
    fs.renameSync(tmpPath, this.filePath);
  }

  getClientId(): string {
    return this.data.clientId;
  }

  getState(): PublicSyncState {
    return toPublicSyncState(this.data.state);
  }

  getLocalConfig(): LocalDesktopConfig {
    return { ...this.data.localConfig };
  }

  getPendingMutations(): SyncMutation[] {
    return [...this.data.pendingMutations];
  }

  enqueueAndApplyMutation(mutation: SyncMutation): void {
    const result = applyMutation(this.data.state, mutation);
    this.data.state = result.state;
    if (result.applied && !this.data.pendingMutations.some((m) => m.id === mutation.id)) {
      this.data.pendingMutations.push(mutation);
    }
    this.saveSync();
  }

  markMutationsSynced(syncedIds: string[]): void {
    if (syncedIds.length === 0) {
      return;
    }
    const idSet = new Set(syncedIds);
    this.data.pendingMutations = this.data.pendingMutations.filter(
      (m) => !idSet.has(m.id),
    );
    this.saveSync();
  }

  reconcileRemoteState(remoteState: PublicSyncState, acknowledgedIds: string[] = []): void {
    const ackSet = new Set(acknowledgedIds);
    const remainingPending = this.data.pendingMutations.filter(
      (m) => !ackSet.has(m.id),
    );

    const pendingIdSet = new Set(remainingPending.map((m) => m.id));
    const currentRules = this.data.state.settings.distractionRules;
    const remoteSettings = remoteState.settings
      ? normalizeSyncedSettings(
          {
            ...this.data.state.settings,
            ...remoteState.settings,
            distractionRules: Array.isArray(remoteState.settings.distractionRules)
              ? remoteState.settings.distractionRules.map((rule) => ({ ...rule }))
              : currentRules,
          },
          this.data.state.settings.updatedAt,
        )
      : this.data.state.settings;

    const remoteScreenTime = normalizeMobileScreenTime(remoteState.mobileScreenTime);
    const baseSyncState: SyncState = {
      activeSession: remoteState.activeSession ?? null,
      modes: Array.isArray(remoteState.modes) ? remoteState.modes : [],
      sessions: Array.isArray(remoteState.sessions) ? remoteState.sessions : [],
      distractionEvents: Array.isArray(remoteState.distractionEvents)
        ? remoteState.distractionEvents
        : [],
      customSounds: normalizeCustomSounds(remoteState.customSounds),
      settings: remoteSettings,
      ...(remoteScreenTime ? { mobileScreenTime: remoteScreenTime } : {}),
      resolveQueue: normalizeResolveQueue(remoteState.resolveQueue),
      dailyWrapUps: normalizeDailyWrapUps(
        remoteState.dailyWrapUps,
        Array.isArray(remoteState.modes) ? remoteState.modes : [],
      ),
      lastAuditExportAt:
        typeof remoteState.lastAuditExportAt === 'string'
          ? remoteState.lastAuditExportAt
          : this.data.state.lastAuditExportAt ?? null,
      lastNotebookExportAt:
        typeof remoteState.lastNotebookExportAt === 'string'
          ? remoteState.lastNotebookExportAt
          : this.data.state.lastNotebookExportAt ?? null,
      updatedAt:
        typeof remoteState.updatedAt === 'string'
          ? remoteState.updatedAt
          : this.data.state.updatedAt,
      appliedMutationIds: this.data.state.appliedMutationIds.filter(
        (id) => !pendingIdSet.has(id),
      ),
    };

    const replayed = applyMutations(baseSyncState, remainingPending);
    this.data.state = replayed.state;
    this.data.pendingMutations = remainingPending;
    this.saveSync();
  }

  updateLocalConfig(patch: Partial<LocalDesktopConfig>): LocalDesktopConfig {
    this.data.localConfig = {
      ...this.data.localConfig,
      ...patch,
    };
    this.saveSync();
    return this.getLocalConfig();
  }
}
