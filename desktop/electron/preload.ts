import { contextBridge, ipcRenderer } from 'electron';
import { DistractionAction, LocalDesktopConfig, SyncMutation } from '@pixel-focus/shared';
import {
  AppSnapshot,
  AppUpdateState,
  DistractionAlert,
  DistractionResolveMode,
  IPC_CHANNELS,
  PixelFocusBridge,
  SaveExportFileInput,
  WindowAction,
} from './ipcChannels.js';

const bridge: PixelFocusBridge = {
  getSnapshot: () => ipcRenderer.invoke(IPC_CHANNELS.GET_SNAPSHOT),
  dispatchMutation: (mutation: SyncMutation) =>
    ipcRenderer.invoke(IPC_CHANNELS.DISPATCH_MUTATION, mutation),
  updateLocalConfig: (patch: Partial<LocalDesktopConfig>) =>
    ipcRenderer.invoke(IPC_CHANNELS.UPDATE_LOCAL_CONFIG, patch),
  syncNow: () => ipcRenderer.invoke(IPC_CHANNELS.SYNC_NOW),
  windowAction: (action: WindowAction) =>
    ipcRenderer.invoke(IPC_CHANNELS.WINDOW_ACTION, action),
  resolveDistraction: (action: DistractionAction, mode?: DistractionResolveMode) =>
    ipcRenderer.invoke(IPC_CHANNELS.RESOLVE_DISTRACTION, action, mode),
  importCustomSound: () => ipcRenderer.invoke(IPC_CHANNELS.SOUND_IMPORT),
  readCustomSound: (soundId: string) => ipcRenderer.invoke(IPC_CHANNELS.SOUND_READ, soundId),
  deleteCustomSound: (soundId: string) => ipcRenderer.invoke(IPC_CHANNELS.SOUND_DELETE, soundId),
  renameCustomSound: (soundId: string, name: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.SOUND_RENAME, soundId, name),
  saveExportFile: (input: SaveExportFileInput) =>
    ipcRenderer.invoke(IPC_CHANNELS.EXPORT_SAVE_FILE, input),
  onSnapshotUpdated: (listener: (snapshot: AppSnapshot) => void) => {
    const handler = (_event: Electron.IpcRendererEvent, snapshot: AppSnapshot) => {
      listener(snapshot);
    };
    ipcRenderer.on(IPC_CHANNELS.SNAPSHOT_UPDATED, handler);
    return () => ipcRenderer.removeListener(IPC_CHANNELS.SNAPSHOT_UPDATED, handler);
  },
  onDistractionAlert: (listener: (alert: DistractionAlert | null) => void) => {
    const handler = (
      _event: Electron.IpcRendererEvent,
      alert: DistractionAlert | null,
    ) => {
      listener(alert);
    };
    ipcRenderer.on(IPC_CHANNELS.DISTRACTION_ALERT, handler);
    return () => ipcRenderer.removeListener(IPC_CHANNELS.DISTRACTION_ALERT, handler);
  },
  getUpdateState: () => ipcRenderer.invoke(IPC_CHANNELS.UPDATER_GET_STATE),
  checkForUpdates: () => ipcRenderer.invoke(IPC_CHANNELS.UPDATER_CHECK),
  installUpdate: () => ipcRenderer.invoke(IPC_CHANNELS.UPDATER_INSTALL),
  openReleaseUrl: (url?: string) => ipcRenderer.invoke(IPC_CHANNELS.UPDATER_OPEN_RELEASE, url),
  onUpdateStateChanged: (listener: (state: AppUpdateState) => void) => {
    const handler = (_event: Electron.IpcRendererEvent, state: AppUpdateState) => {
      listener(state);
    };
    ipcRenderer.on(IPC_CHANNELS.UPDATER_STATE, handler);
    return () => ipcRenderer.removeListener(IPC_CHANNELS.UPDATER_STATE, handler);
  },
  minimizeWindow: () => ipcRenderer.invoke(IPC_CHANNELS.WINDOW_MINIMIZE),
  toggleMaximizeWindow: () => ipcRenderer.invoke(IPC_CHANNELS.WINDOW_TOGGLE_MAXIMIZE),
  closeWindow: () => ipcRenderer.invoke(IPC_CHANNELS.WINDOW_CLOSE),
  getWindowMaximized: () => ipcRenderer.invoke(IPC_CHANNELS.WINDOW_GET_MAXIMIZED),
  onWindowMaximizedChanged: (listener: (maximized: boolean) => void) => {
    const handler = (_event: Electron.IpcRendererEvent, maximized: boolean) => {
      listener(maximized);
    };
    ipcRenderer.on(IPC_CHANNELS.WINDOW_MAXIMIZED_CHANGED, handler);
    return () => ipcRenderer.removeListener(IPC_CHANNELS.WINDOW_MAXIMIZED_CHANGED, handler);
  },
  onOpenDailyWrapUp: (listener: (dateKey?: string) => void) => {
    const handler = (_event: Electron.IpcRendererEvent, dateKey?: string) => {
      listener(dateKey);
    };
    ipcRenderer.on(IPC_CHANNELS.UI_OPEN_DAILY_WRAPUP, handler);
    return () => ipcRenderer.removeListener(IPC_CHANNELS.UI_OPEN_DAILY_WRAPUP, handler);
  },
};

contextBridge.exposeInMainWorld('pixelFocus', bridge);
