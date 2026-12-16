import { contextBridge, ipcRenderer } from 'electron';
import { DistractionAction, LocalDesktopConfig, SyncMutation } from '@pixel-focus/shared';
import {
  AppSnapshot,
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
};

contextBridge.exposeInMainWorld('pixelFocus', bridge);
