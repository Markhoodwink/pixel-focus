import {
  CustomSoundTrack,
  DistractionAction,
  LocalDesktopConfig,
  PublicSyncState,
  SyncConnectionStatus,
  SyncMutation,
} from '@pixel-focus/shared';
import type { WindowBounds } from './distractionMatcher.js';
import type { WatcherStatusInfo } from './windowsWatcher.js';

export const IPC_CHANNELS = {
  GET_SNAPSHOT: 'pf:get-snapshot',
  DISPATCH_MUTATION: 'pf:dispatch-mutation',
  UPDATE_LOCAL_CONFIG: 'pf:update-local-config',
  SYNC_NOW: 'pf:sync-now',
  WINDOW_ACTION: 'pf:window-action',
  RESOLVE_DISTRACTION: 'pf:resolve-distraction',
  SNAPSHOT_UPDATED: 'pf:snapshot-updated',
  DISTRACTION_ALERT: 'pf:distraction-alert',
  SOUND_IMPORT: 'pf:sound-import',
  SOUND_READ: 'pf:sound-read',
  SOUND_DELETE: 'pf:sound-delete',
  SOUND_RENAME: 'pf:sound-rename',
  EXPORT_SAVE_FILE: 'pf:export-save-file',
  UPDATER_STATE: 'updater:state',
  UPDATER_GET_STATE: 'updater:getState',
  UPDATER_CHECK: 'updater:check',
  UPDATER_INSTALL: 'updater:install',
  UPDATER_OPEN_RELEASE: 'updater:openRelease',
  WINDOW_MINIMIZE: 'window:minimize',
  WINDOW_TOGGLE_MAXIMIZE: 'window:toggleMaximize',
  WINDOW_CLOSE: 'window:close',
  WINDOW_GET_MAXIMIZED: 'window:getMaximized',
  WINDOW_MAXIMIZED_CHANGED: 'window:maximizedChanged',
  UI_OPEN_DAILY_WRAPUP: 'ui:openDailyWrapUp',
} as const;

export type AppUpdateStatus =
  | 'idle'
  | 'checking'
  | 'available'
  | 'downloading'
  | 'downloaded'
  | 'up-to-date'
  | 'error'
  | 'dev';

export interface AppUpdateState {
  status: AppUpdateStatus;
  currentVersion: string;
  latestVersion?: string;
  progressPercent?: number;
  errorMessage?: string;
  checkedAt?: string;
  releaseUrl?: string;
}

export interface DistractionAlert {
  sessionId: string;
  modeName: string;
  ruleId: string;
  ruleLabel: string;
  processName: string;
  windowTitle: string;
  hwnd: number;
  bounds?: WindowBounds | null;
  isMaximized?: boolean;
  isBrowserTab?: boolean;
  isMessenger?: boolean;
  canSnooze?: boolean;
  messengerSnoozesUsed?: number;
  messengerSnoozeLimit?: number;
  canMarkAsMusic?: boolean;
  snoozeMinutes: number;
  isPreview?: boolean;
}

export type DistractionResolveMode = 'minimize' | 'close-tab';

export interface AppSnapshot {
  state: PublicSyncState;
  localConfig: LocalDesktopConfig;
  syncStatus: SyncConnectionStatus;
  syncError: string | null;
  pendingCount: number;
  clientId: string;
  activeAlert: DistractionAlert | null;
  watcherStatus: WatcherStatusInfo;
  isPackaged?: boolean;
}

export type WindowAction =
  | 'open-main'
  | 'hide-popover'
  | 'toggle-popover-pin'
  | 'hide-overlay'
  | 'test-overlay';

export interface CustomSoundBytesResult {
  bytes: Uint8Array;
  mimeType: string;
}

export interface SaveExportFileInput {
  defaultFileName: string;
  content: string;
  format: 'md' | 'json';
}

export interface SaveExportFileResult {
  saved: boolean;
  filePath?: string;
}

export interface PixelFocusBridge {
  getSnapshot: () => Promise<AppSnapshot>;
  dispatchMutation: (mutation: SyncMutation) => Promise<AppSnapshot>;
  updateLocalConfig: (patch: Partial<LocalDesktopConfig>) => Promise<AppSnapshot>;
  syncNow: () => Promise<AppSnapshot>;
  windowAction: (action: WindowAction) => Promise<void>;
  resolveDistraction: (
    action: DistractionAction,
    mode?: DistractionResolveMode,
  ) => Promise<void>;
  importCustomSound: () => Promise<{ sound: CustomSoundTrack | null; snapshot: AppSnapshot; error?: string }>;
  readCustomSound: (soundId: string) => Promise<CustomSoundBytesResult | null>;
  deleteCustomSound: (soundId: string) => Promise<AppSnapshot>;
  renameCustomSound: (soundId: string, name: string) => Promise<AppSnapshot>;
  saveExportFile: (input: SaveExportFileInput) => Promise<SaveExportFileResult>;
  onSnapshotUpdated: (listener: (snapshot: AppSnapshot) => void) => () => void;
  onDistractionAlert: (listener: (alert: DistractionAlert | null) => void) => () => void;
  getUpdateState: () => Promise<AppUpdateState>;
  checkForUpdates: () => Promise<AppUpdateState>;
  installUpdate: () => Promise<void>;
  openReleaseUrl: (url?: string) => Promise<void>;
  onUpdateStateChanged: (listener: (state: AppUpdateState) => void) => () => void;
  minimizeWindow: () => Promise<void>;
  toggleMaximizeWindow: () => Promise<boolean>;
  closeWindow: () => Promise<void>;
  getWindowMaximized: () => Promise<boolean>;
  onWindowMaximizedChanged: (listener: (maximized: boolean) => void) => () => void;
  onOpenDailyWrapUp: (listener: (dateKey?: string) => void) => () => void;
}
