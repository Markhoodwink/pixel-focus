import crypto from 'node:crypto';
import path from 'node:path';
import { app, ipcMain, Menu, Tray } from 'electron';
import {
  computeActiveElapsedSec,
  computeRemainingSec,
  DistractionAction,
  LocalDesktopConfig,
  SyncMutation,
} from '@pixel-focus/shared';
import { DistractionController } from './distractionController.js';
import {
  AppSnapshot,
  DistractionResolveMode,
  IPC_CHANNELS,
  WindowAction,
} from './ipcChannels.js';
import { LocalDesktopStore } from './localStore.js';
import { DesktopSyncClient } from './syncClient.js';
import { formatTrayTooltip, getTrayIcon, TrayVisualState } from './trayIcon.js';
import { WindowManager } from './windowManager.js';
import { WindowsForegroundWatcher } from './windowsWatcher.js';

let store: LocalDesktopStore;
let syncClient: DesktopSyncClient;
let windowManager: WindowManager;
let watcher: WindowsForegroundWatcher;
let distractionController: DistractionController;
let tray: Tray | null = null;
let tickInterval: NodeJS.Timeout | null = null;

let lastTrayKey: string | null = null;
let lastTrayMenuKey = '';

function buildSnapshot(): AppSnapshot {
  const syncInfo = syncClient.getStatus();
  return {
    state: store.getState(),
    localConfig: store.getLocalConfig(),
    syncStatus: syncInfo.status,
    syncError: syncInfo.error,
    pendingCount: store.getPendingMutations().length,
    clientId: store.getClientId(),
    activeAlert: distractionController.getActiveAlert(),
    watcherStatus: watcher.getStatus(),
    isPackaged: app.isPackaged,
  };
}

function broadcastSnapshotOnly(): void {
  windowManager.broadcast(IPC_CHANNELS.SNAPSHOT_UPDATED, buildSnapshot());
}

function broadcastSnapshot(): void {
  syncRuntimeEffects();
  broadcastSnapshotOnly();
}

function applyAutostartSetting(enabled: boolean): void {
  if (process.platform !== 'win32' && process.platform !== 'darwin') {
    return;
  }
  if (!app.isPackaged) {
    console.info(
      `[PixelFocus] Режим разработки: автозапуск с Windows (${enabled ? 'вкл' : 'выкл'}) активируется только в собранном .exe.`,
    );
    return;
  }
  try {
    app.setLoginItemSettings({
      openAtLogin: enabled,
      openAsHidden: true,
    });
  } catch (error) {
    console.warn('[PixelFocus] Не удалось применить настройку автозапуска:', error);
  }
}

function rebuildTrayMenu(): void {
  if (!tray) return;
  const active = store.getState().activeSession;
  const { autostart } = store.getLocalConfig();
  const statusLabel = !active
    ? 'Режим покоя (0% нагрузки)'
    : active.status === 'running'
      ? `Фокус: ${active.modeName}`
      : `Пауза: ${active.modeName}`;

  const menuKey = `${statusLabel}|${autostart}|${app.isPackaged}`;
  if (menuKey === lastTrayMenuKey) {
    return;
  }
  lastTrayMenuKey = menuKey;

  const autostartLabel = app.isPackaged
    ? 'Автозапуск с Windows'
    : 'Автозапуск с Windows (активируется в .exe)';

  const menu = Menu.buildFromTemplate([
    {
      label: statusLabel,
      enabled: false,
    },
    { type: 'separator' },
    {
      label: 'Открыть мини-окно',
      click: () => {
        if (tray) windowManager.showPopover(tray);
      },
    },
    {
      label: 'Открыть полное окно',
      click: () => {
        windowManager.showMainWindow();
      },
    },
    { type: 'separator' },
    {
      label: autostartLabel,
      type: 'checkbox',
      checked: autostart,
      click: (item) => {
        const updated = store.updateLocalConfig({ autostart: item.checked });
        applyAutostartSetting(updated.autostart);
        broadcastSnapshot();
      },
    },
    { type: 'separator' },
    {
      label: 'Выход',
      click: () => {
        windowManager.setQuitting(true);
        app.quit();
      },
    },
  ]);
  tray.setContextMenu(menu);
}

function updateTrayPresentation(): void {
  if (!tray) return;
  const state = store.getState();
  const active = state.activeSession;
  const flameColor = state.mascot.flameColor;
  const nextState: TrayVisualState = !active
    ? 'idle'
    : active.status === 'running'
      ? 'running'
      : 'paused';

  const trayKey = `${nextState}:${flameColor}`;
  if (trayKey !== lastTrayKey) {
    tray.setImage(getTrayIcon(nextState, flameColor));
    lastTrayKey = trayKey;
  }
  tray.setToolTip(formatTrayTooltip(active));
}

function syncTickInterval(): void {
  const isRunning = store.getState().activeSession?.status === 'running';
  if (isRunning && !tickInterval) {
    tickInterval = setInterval(() => {
      checkCountdownAutoComplete();
      updateTrayPresentation();
    }, 1000);
  } else if (!isRunning && tickInterval) {
    clearInterval(tickInterval);
    tickInterval = null;
  }
}

function syncRuntimeEffects(): void {
  const state = store.getState();
  windowManager.setColorScheme(state.settings.colorScheme);
  distractionController.syncRuntimeState(state);
  syncTickInterval();
  updateTrayPresentation();
  rebuildTrayMenu();
}

function dispatchLocalAndSync(mutation: SyncMutation): void {
  store.enqueueAndApplyMutation(mutation);
  broadcastSnapshot();
  void syncClient.syncNow();
}

function checkCountdownAutoComplete(): void {
  const active = store.getState().activeSession;
  if (!active || active.status !== 'running' || active.timerKind !== 'timer') {
    return;
  }
  const remaining = computeRemainingSec(active);
  if (remaining !== null && remaining <= 0) {
    const nowIso = new Date().toISOString();
    dispatchLocalAndSync({
      id: crypto.randomUUID(),
      timestamp: nowIso,
      clientId: store.getClientId(),
      type: 'session:finish',
      payload: {
        sessionId: active.id,
        endedAt: nowIso,
        elapsedSec: active.targetDurationSec ?? computeActiveElapsedSec(active),
        status: 'completed',
      },
    });
  }
}

function registerIpc(): void {
  ipcMain.handle(IPC_CHANNELS.GET_SNAPSHOT, () => buildSnapshot());

  ipcMain.handle(IPC_CHANNELS.DISPATCH_MUTATION, (_event, mutation: SyncMutation) => {
    dispatchLocalAndSync(mutation);
    return buildSnapshot();
  });

  ipcMain.handle(
    IPC_CHANNELS.UPDATE_LOCAL_CONFIG,
    (_event, patch: Partial<LocalDesktopConfig>) => {
      const prev = store.getLocalConfig();
      const next = store.updateLocalConfig(patch);

      if (patch.autostart !== undefined && patch.autostart !== prev.autostart) {
        applyAutostartSetting(next.autostart);
      }
      if (patch.popoverPinned !== undefined) {
        windowManager.setPopoverPinned(next.popoverPinned);
      }
      if (
        (patch.serverUrl !== undefined && patch.serverUrl !== prev.serverUrl) ||
        (patch.syncToken !== undefined && patch.syncToken !== prev.syncToken)
      ) {
        void syncClient.reconnectAndSync();
      }

      broadcastSnapshot();
      return buildSnapshot();
    },
  );

  ipcMain.handle(IPC_CHANNELS.SYNC_NOW, async () => {
    await syncClient.syncNow();
    broadcastSnapshot();
    return buildSnapshot();
  });

  ipcMain.handle(IPC_CHANNELS.WINDOW_ACTION, (_event, action: WindowAction) => {
    if (action === 'open-main') {
      windowManager.hidePopover();
      windowManager.showMainWindow();
    } else if (action === 'hide-popover') {
      windowManager.hidePopover();
    } else if (action === 'toggle-popover-pin') {
      const current = store.getLocalConfig().popoverPinned;
      const next = store.updateLocalConfig({ popoverPinned: !current });
      windowManager.setPopoverPinned(next.popoverPinned);
      broadcastSnapshot();
    } else if (action === 'hide-overlay') {
      distractionController.dismissPreviewOverlay();
    } else if (action === 'test-overlay') {
      distractionController.triggerPreviewOverlay(store.getState());
    }
  });

  ipcMain.handle(
    IPC_CHANNELS.RESOLVE_DISTRACTION,
    (_event, action: DistractionAction, mode?: DistractionResolveMode) => {
      distractionController.resolveDistraction(action, store.getState(), Date.now(), mode);
    },
  );
}

const gotSingleInstanceLock = app.requestSingleInstanceLock();
if (!gotSingleInstanceLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (windowManager) {
      windowManager.showMainWindow();
    }
  });

  app.whenReady().then(() => {
    const storePath = path.join(app.getPath('userData'), 'pixelfocus-store.json');
    store = new LocalDesktopStore(storePath);
    windowManager = new WindowManager();
    windowManager.setPopoverPinned(store.getLocalConfig().popoverPinned);
    applyAutostartSetting(store.getLocalConfig().autostart);

    watcher = new WindowsForegroundWatcher(
      (info) => distractionController.handleForegroundChange(info, store.getState()),
      () => {
        if (syncClient && distractionController) {
          broadcastSnapshotOnly();
        }
      },
    );

    distractionController = new DistractionController({
      watcher,
      overlayHost: windowManager,
      ownPid: process.pid,
      getClientId: () => store.getClientId(),
      enqueueMutation: (mutation) => store.enqueueAndApplyMutation(mutation),
      onAlertChanged: (alert) =>
        windowManager.broadcast(IPC_CHANNELS.DISTRACTION_ALERT, alert),
      onStateBroadcast: () => broadcastSnapshot(),
      onSyncNow: () => void syncClient.syncNow(),
    });

    syncClient = new DesktopSyncClient(
      store,
      () => broadcastSnapshot(),
      () => broadcastSnapshotOnly(),
    );

    tray = new Tray(getTrayIcon('idle', store.getState().mascot.flameColor));
    tray.on('click', () => {
      if (tray) windowManager.togglePopover(tray);
    });
    tray.on('double-click', () => {
      windowManager.showMainWindow();
    });

    registerIpc();
    syncRuntimeEffects();
    syncClient.start();

    // Показываем главное окно при первом запуске (если не свернуто в автозапуск)
    if (!process.argv.includes('--hidden')) {
      windowManager.showMainWindow();
    }
  });

  app.on('before-quit', () => {
    windowManager?.setQuitting(true);
    if (tickInterval) {
      clearInterval(tickInterval);
      tickInterval = null;
    }
    watcher?.stop();
    syncClient?.stop();
  });

  app.on('window-all-closed', () => {
    // Приложение продолжает жить в системном трее Windows
  });
}
