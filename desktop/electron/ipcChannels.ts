import {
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
} as const;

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
  onSnapshotUpdated: (listener: (snapshot: AppSnapshot) => void) => () => void;
  onDistractionAlert: (listener: (alert: DistractionAlert | null) => void) => () => void;
}
