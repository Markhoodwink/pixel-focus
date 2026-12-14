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
import {
  ForegroundWindowInfo,
  isSelfWindow,
  matchDistractionRule,
} from './distractionMatcher.js';
import {
  AppSnapshot,
  DistractionAlert,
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
let tray: Tray | null = null;
let tickInterval: NodeJS.Timeout | null = null;

let activeAlert: DistractionAlert | null = null;
let lastTrayState: TrayVisualState | null = null;
const snoozedUntilByRule = new Map<string, number>();

function buildSnapshot(): AppSnapshot {
  const syncInfo = syncClient.getStatus();
  return {
    state: store.getState(),
    localConfig: store.getLocalConfig(),
    syncStatus: syncInfo.status,
    syncError: syncInfo.error,
    pendingCount: store.getPendingMutations().length,
    clientId: store.getClientId(),
    activeAlert,
  };
}

function broadcastSnapshot(): void {
  windowManager.broadcast(IPC_CHANNELS.SNAPSHOT_UPDATED, buildSnapshot());
  syncRuntimeEffects();
}

function applyAutostartSetting(enabled: boolean): void {
  if (process.platform !== 'win32' && process.platform !== 'darwin') {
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
  const { autostart } = store.getLocalConfig();
  const menu = Menu.buildFromTemplate([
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
      label: 'Автозапуск с Windows',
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
  const active = store.getState().activeSession;
  const nextState: TrayVisualState = !active
    ? 'idle'
    : active.status === 'running'
      ? 'running'
      : 'paused';

  if (nextState !== lastTrayState) {
    tray.setImage(getTrayIcon(nextState));
    lastTrayState = nextState;
  }
  tray.setToolTip(formatTrayTooltip(active));
}

function syncRuntimeEffects(): void {
  const state = store.getState();
  const active = state.activeSession;
  const shouldWatch =
    Boolean(active) &&
    active?.status === 'running' &&
    state.settings.antiDistractionEnabled;

  if (shouldWatch) {
    watcher.start();
  } else {
    watcher.stop();
    if (activeAlert) {
      activeAlert = null;
      windowManager.hideOverlay();
      windowManager.broadcast(IPC_CHANNELS.DISTRACTION_ALERT, null);
    }
  }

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

function handleForegroundChange(info: ForegroundWindowInfo): void {
  const state = store.getState();
  const active = state.activeSession;
  if (!active || active.status !== 'running' || !state.settings.antiDistractionEnabled) {
    return;
  }

  if (isSelfWindow(info)) {
    return;
  }

  const matchedRule = matchDistractionRule(
    info,
    state.settings.distractionRules,
    snoozedUntilByRule,
  );

  if (!matchedRule) {
    if (activeAlert !== null) {
      activeAlert = null;
      windowManager.hideOverlay();
      windowManager.broadcast(IPC_CHANNELS.DISTRACTION_ALERT, null);
      windowManager.broadcast(IPC_CHANNELS.SNAPSHOT_UPDATED, buildSnapshot());
    }
    return;
  }

  if (
    activeAlert &&
    activeAlert.ruleId === matchedRule.id &&
    activeAlert.hwnd === info.hwnd
  ) {
    const prevBounds = activeAlert.bounds;
    const nextBounds = info.bounds ?? null;
    const boundsChanged =
      Boolean(prevBounds) !== Boolean(nextBounds) ||
      (prevBounds &&
        nextBounds &&
        (prevBounds.x !== nextBounds.x ||
          prevBounds.y !== nextBounds.y ||
          prevBounds.width !== nextBounds.width ||
          prevBounds.height !== nextBounds.height)) ||
      Boolean(activeAlert.isMaximized) !== Boolean(info.isMaximized);

    if (boundsChanged) {
      activeAlert = {
        ...activeAlert,
        windowTitle: info.windowTitle,
        bounds: nextBounds,
        isMaximized: info.isMaximized ?? false,
      };
      windowManager.showOverlay({
        bounds: info.bounds,
        isMaximized: info.isMaximized,
      });
    }
    return;
  }

  activeAlert = {
    sessionId: active.id,
    modeName: active.modeName,
    ruleId: matchedRule.id,
    ruleLabel: matchedRule.label || matchedRule.pattern,
    processName: info.processName,
    windowTitle: info.windowTitle,
    hwnd: info.hwnd,
    bounds: info.bounds ?? null,
    isMaximized: info.isMaximized ?? false,
    snoozeMinutes: state.settings.snoozeMinutes,
  };

  windowManager.broadcast(IPC_CHANNELS.DISTRACTION_ALERT, activeAlert);
  windowManager.broadcast(IPC_CHANNELS.SNAPSHOT_UPDATED, buildSnapshot());
  windowManager.showOverlay({
    bounds: info.bounds,
    isMaximized: info.isMaximized,
  });
}

function handleResolveDistraction(action: DistractionAction): void {
  const currentAlert = activeAlert;
  const state = store.getState();
  const active = state.activeSession;
  if (!currentAlert) {
    windowManager.hideOverlay();
    return;
  }

  const nowIso = new Date().toISOString();
  const clientId = store.getClientId();

  store.enqueueAndApplyMutation({
    id: crypto.randomUUID(),
    timestamp: nowIso,
    clientId,
    type: 'distraction:log',
    payload: {
      event: {
        id: crypto.randomUUID(),
        sessionId: currentAlert.sessionId,
        ruleId: currentAlert.ruleId,
        ruleLabel: currentAlert.ruleLabel,
        processName: currentAlert.processName,
        windowTitle: currentAlert.windowTitle,
        action,
        occurredAt: nowIso,
      },
    },
  });

  if (action === 'resisted') {
    snoozedUntilByRule.set(currentAlert.ruleId, Date.now() + 5000);
    windowManager.hideOverlay();
    if (currentAlert.hwnd > 0) {
      watcher.minimizeWindow(currentAlert.hwnd);
    }
  } else if (action === 'snoozed') {
    const snoozeMs = Math.max(1, state.settings.snoozeMinutes) * 60 * 1000;
    snoozedUntilByRule.set(currentAlert.ruleId, Date.now() + snoozeMs);
  } else if (action === 'broken' && active && active.id === currentAlert.sessionId) {
    const elapsedSec = computeActiveElapsedSec(active);
    store.enqueueAndApplyMutation({
      id: crypto.randomUUID(),
      timestamp: nowIso,
      clientId,
      type: 'session:finish',
      payload: {
        sessionId: active.id,
        endedAt: nowIso,
        elapsedSec,
        status: 'broken',
        hadBrokenDistraction: true,
      },
    });
  }

  activeAlert = null;
  windowManager.hideOverlay();
  windowManager.broadcast(IPC_CHANNELS.DISTRACTION_ALERT, null);
  broadcastSnapshot();
  void syncClient.syncNow();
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
      windowManager.hideOverlay();
    }
  });

  ipcMain.handle(
    IPC_CHANNELS.RESOLVE_DISTRACTION,
    (_event, action: DistractionAction) => {
      handleResolveDistraction(action);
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

    watcher = new WindowsForegroundWatcher((info) => handleForegroundChange(info));
    syncClient = new DesktopSyncClient(
      store,
      () => broadcastSnapshot(),
      () => windowManager.broadcast(IPC_CHANNELS.SNAPSHOT_UPDATED, buildSnapshot()),
    );

    tray = new Tray(getTrayIcon('idle'));
    tray.on('click', () => {
      if (tray) windowManager.togglePopover(tray);
    });
    tray.on('double-click', () => {
      windowManager.showMainWindow();
    });

    registerIpc();
    syncRuntimeEffects();
    syncClient.start();

    tickInterval = setInterval(() => {
      checkCountdownAutoComplete();
      updateTrayPresentation();
    }, 1000);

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
