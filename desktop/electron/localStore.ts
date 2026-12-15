import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {
  applyMutation,
  applyMutations,
  createDefaultLocalConfig,
  createInitialSyncState,
  LocalDesktopConfig,
  normalizeInterfaceStyle,
  normalizeMascotState,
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
      return {
        clientId:
          typeof parsed.clientId === 'string' && parsed.clientId
            ? parsed.clientId
            : defaultData.clientId,
        state: parsed.state
          ? {
              ...fallbackState,
              ...parsed.state,
              modes: Array.isArray(parsed.state.modes) ? parsed.state.modes : [],
              sessions: Array.isArray(parsed.state.sessions) ? parsed.state.sessions : [],
              distractionEvents: Array.isArray(parsed.state.distractionEvents)
                ? parsed.state.distractionEvents
                : [],
              appliedMutationIds: Array.isArray(parsed.state.appliedMutationIds)
                ? parsed.state.appliedMutationIds
                : [],
              settings: parsed.state.settings
                ? {
                    ...fallbackState.settings,
                    ...parsed.state.settings,
                    interfaceStyle: normalizeInterfaceStyle(
                      parsed.state.settings.interfaceStyle,
                    ),
                    distractionRules: Array.isArray(
                      parsed.state.settings.distractionRules,
                    )
                      ? parsed.state.settings.distractionRules
                      : fallbackState.settings.distractionRules,
                  }
                : fallbackState.settings,
              mascot: normalizeMascotState(parsed.state.mascot),
            }
          : fallbackState,
        pendingMutations: Array.isArray(parsed.pendingMutations)
          ? parsed.pendingMutations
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
      ? {
          ...this.data.state.settings,
          ...remoteState.settings,
          interfaceStyle:
            remoteState.settings.interfaceStyle !== undefined
              ? normalizeInterfaceStyle(remoteState.settings.interfaceStyle)
              : normalizeInterfaceStyle(this.data.state.settings.interfaceStyle),
          distractionRules: Array.isArray(remoteState.settings.distractionRules)
            ? remoteState.settings.distractionRules.map((rule) => ({ ...rule }))
            : currentRules,
        }
      : this.data.state.settings;

    const baseSyncState: SyncState = {
      ...remoteState,
      settings: remoteSettings,
      mascot: remoteState.mascot
        ? normalizeMascotState(remoteState.mascot)
        : this.data.state.mascot,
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
