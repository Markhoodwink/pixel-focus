import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { app, BrowserWindow, dialog, ipcMain, Menu, Notification, shell, Tray } from 'electron';
import {
  APP_VERSION,
  computeActiveElapsedSec,
  computePhaseRemainingSec,
  DistractionAction,
  isFocusShieldActive,
  LocalDesktopConfig,
  resolveSessionPhase,
  shouldFireDailyWrapUpReminder,
  SyncMutation,
  toLocalDateKey,
} from '@pixel-focus/shared';
import { DistractionController } from './distractionController.js';
import {
  AppSnapshot,
  DistractionResolveMode,
  IPC_CHANNELS,
  SaveExportFileInput,
  WindowAction,
} from './ipcChannels.js';
import { LocalDesktopStore } from './localStore.js';
import { DesktopSoundStore } from './soundStore.js';
import { DesktopSyncClient } from './syncClient.js';
import { formatTrayTooltip, getTrayIcon, TrayVisualState } from './trayIcon.js';
import { AppUpdaterController, sanitizeReleaseUrl } from './updater.js';
import { WindowManager } from './windowManager.js';
import { WindowsForegroundWatcher } from './windowsWatcher.js';

let store: LocalDesktopStore;
let soundStore: DesktopSoundStore;
let syncClient: DesktopSyncClient;
let windowManager: WindowManager;
let watcher: WindowsForegroundWatcher;
let distractionController: DistractionController;
let updater: AppUpdaterController | null = null;
let tray: Tray | null = null;
let tickInterval: NodeJS.Timeout | null = null;
let dailyWrapUpInterval: NodeJS.Timeout | null = null;

let lastTrayKey: string | null = null;
let lastTrayMenuKey = '';
let lastDailyWrapUpNotifiedDateKey: string | null = null;
let pendingShowMainWindow = false;

export function shouldStartHidden(argv: readonly string[]): boolean {
  if (argv.includes('--show') || argv.includes('--preview')) {
    return false;
  }
  return argv.includes('--hidden');
}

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
      ...(process.platform === 'win32' && enabled ? { args: ['--hidden'] } : {}),
    });
  } catch (error) {
    console.warn('[PixelFocus] Не удалось применить настройку автозапуска:', error);
  }
}

function prepareForQuitAndInstall(): void {
  updater?.stop();
  windowManager?.setQuitting(true);
  if (tickInterval) {
    clearInterval(tickInterval);
    tickInterval = null;
  }
  if (dailyWrapUpInterval) {
    clearInterval(dailyWrapUpInterval);
    dailyWrapUpInterval = null;
  }
  watcher?.stop();
  syncClient?.stop();
  windowManager?.destroyAllWindows();
  if (tray) {
    tray.destroy();
    tray = null;
  }
}

function rebuildTrayMenu(): void {
  if (!tray) return;
  const active = store.getState().activeSession;
  const phase = resolveSessionPhase(active);
  const { autostart } = store.getLocalConfig();
  const updateState = updater?.getState();
  const statusLabel = !active
    ? 'Режим покоя (0% нагрузки)'
    : active.isStandaloneBreak
      ? active.status === 'running'
        ? 'Свободный отдых'
        : 'Пауза отдыха'
      : phase === 'break'
        ? `Перерыв: ${active.modeName}`
        : phase === 'awaiting_break'
          ? `Раунд завершён: ${active.modeName}`
          : phase === 'awaiting_next_focus'
            ? `Перерыв окончен: ${active.modeName}`
            : active.status === 'running'
              ? `Фокус: ${active.modeName}`
              : `Пауза: ${active.modeName}`;

  const updateMenuLabel =
    updateState?.status === 'downloaded'
      ? `Установить обновление v${updateState.latestVersion ?? ''}`.trim()
      : 'Проверить обновления';

  const menuKey = `${statusLabel}|${autostart}|${app.isPackaged}|${updateState?.status ?? 'idle'}|${updateState?.latestVersion ?? ''}`;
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
    {
      label: 'Итоги дня',
      click: () => {
        openDailyWrapUpInMainWindow();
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
    {
      label: updateMenuLabel,
      click: () => {
        if (updater?.getState().status === 'downloaded') {
          updater.installUpdate();
        } else {
          void updater?.checkForUpdates({ manual: true });
        }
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
  try {
    tray.setContextMenu(menu);
  } catch (error) {
    console.warn('[PixelFocus] Не удалось обновить меню системного трея:', error);
  }
}

function updateTrayPresentation(): void {
  if (!tray) return;
  const state = store.getState();
  const active = state.activeSession;
  const themeId = state.settings.themeId;
  const nextState: TrayVisualState = !active
    ? 'idle'
    : isFocusShieldActive(active)
      ? 'running'
      : 'paused';

  const trayKey = `${nextState}:${themeId}`;
  try {
    if (trayKey !== lastTrayKey) {
      tray.setImage(getTrayIcon(nextState, themeId));
      lastTrayKey = trayKey;
    }
    tray.setToolTip(formatTrayTooltip(active));
  } catch (error) {
    console.warn('[PixelFocus] Не удалось обновить иконку системного трея:', error);
  }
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
  const cfg = store.getLocalConfig();
  windowManager.setColorScheme(state.settings.colorScheme);
  distractionController.syncRuntimeState(state);
  syncTickInterval();
  updateTrayPresentation();
  rebuildTrayMenu();
  checkDailyWrapUpReminder();
  if (soundStore && state.customSounds.length > 0) {
    void soundStore.syncSoundsWithServer(state.customSounds, cfg.serverUrl, cfg.syncToken);
  }
}

function dispatchLocalAndSync(mutation: SyncMutation): void {
  store.enqueueAndApplyMutation(mutation);
  broadcastSnapshot();
  void syncClient.syncNow();
}

function openDailyWrapUpInMainWindow(dateKey?: string): void {
  const win = windowManager.showMainWindow();
  const payload = dateKey ?? toLocalDateKey(new Date());
  const send = () => {
    if (!win.isDestroyed()) {
      win.webContents.send(IPC_CHANNELS.UI_OPEN_DAILY_WRAPUP, payload);
    }
  };
  if (win.webContents.isLoading()) {
    win.webContents.once('did-finish-load', send);
  } else {
    send();
  }
}

function checkDailyWrapUpReminder(): void {
  if (!store || !windowManager) return;
  const state = store.getState();
  const now = new Date();
  if (
    !shouldFireDailyWrapUpReminder({
      settings: state.settings,
      dailyWrapUps: state.dailyWrapUps,
      activeSession: state.activeSession,
      now,
      lastNotifiedDateKey: lastDailyWrapUpNotifiedDateKey,
    })
  ) {
    return;
  }
  const todayKey = toLocalDateKey(now);
  lastDailyWrapUpNotifiedDateKey = todayKey;
  try {
    if (Notification.isSupported()) {
      const notification = new Notification({
        title: 'PixelFocus — Итоги дня',
        body: 'Подведи итоги дня за 30 секунд (и зафиксируй подходы вне таймера, если были).',
        silent: false,
      });
      notification.on('click', () => {
        openDailyWrapUpInMainWindow(todayKey);
      });
      notification.show();
    }
  } catch {
    // ignore notification failures on restricted desktops
  }
}

function showPhaseNotification(title: string, body: string): void {
  try {
    if (Notification.isSupported()) {
      new Notification({ title, body, silent: false }).show();
    }
  } catch {
    // ignore notification failures on restricted desktops
  }
}

function checkCountdownAutoComplete(): void {
  const active = store.getState().activeSession;
  if (!active || active.status !== 'running') {
    return;
  }
  const phase = resolveSessionPhase(active);
  const remaining = computePhaseRemainingSec(active);
  if (remaining === null || remaining > 0) {
    return;
  }

  const nowIso = new Date().toISOString();
  if (phase === 'focus') {
    const elapsedSec = active.phaseTargetSec ?? active.targetDurationSec ?? computeActiveElapsedSec(active);
    dispatchLocalAndSync({
      id: crypto.randomUUID(),
      timestamp: nowIso,
      clientId: store.getClientId(),
      type: 'session:focusComplete',
      payload: {
        sessionId: active.id,
        endedAt: nowIso,
        elapsedSec,
      },
    });
    showPhaseNotification(
      'Раунд фокуса завершён',
      `Режим «${active.modeName}»: время на перерыв. Нажмите «Начать перерыв», когда будете готовы.`,
    );
  } else if (phase === 'break') {
    const wasStandalone = Boolean(active.isStandaloneBreak);
    dispatchLocalAndSync({
      id: crypto.randomUUID(),
      timestamp: nowIso,
      clientId: store.getClientId(),
      type: 'session:breakComplete',
      payload: {
        sessionId: active.id,
        endedAt: nowIso,
      },
    });
    if (wasStandalone) {
      showPhaseNotification(
        'Отдых завершён',
        'Отдых завершён. Можно возвращаться к фокусу.',
      );
    } else {
      showPhaseNotification(
        'Перерыв окончен',
        `Режим «${active.modeName}»: можно начинать следующий раунд фокуса.`,
      );
    }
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

  ipcMain.handle(IPC_CHANNELS.SOUND_IMPORT, async (event) => {
    try {
      const senderWin = BrowserWindow.fromWebContents(event.sender);
      const sound = await soundStore.pickAndImportSound(senderWin);
      if (!sound) {
        return { sound: null, snapshot: buildSnapshot() };
      }
      const nowIso = new Date().toISOString();
      dispatchLocalAndSync({
        id: crypto.randomUUID(),
        timestamp: nowIso,
        clientId: store.getClientId(),
        type: 'sound:add',
        payload: { sound },
      });
      const cfg = store.getLocalConfig();
      void soundStore.syncSoundsWithServer(
        store.getState().customSounds,
        cfg.serverUrl,
        cfg.syncToken,
      );
      return { sound, snapshot: buildSnapshot() };
    } catch (error) {
      return {
        sound: null,
        snapshot: buildSnapshot(),
        error: error instanceof Error ? error.message : 'Не удалось импортировать звук.',
      };
    }
  });

  ipcMain.handle(IPC_CHANNELS.SOUND_READ, async (_event, soundId: string) => {
    const state = store.getState();
    const track = state.customSounds.find((s) => s.id === soundId);
    if (!track) return null;
    const cfg = store.getLocalConfig();
    return soundStore.readSoundBytes(track, cfg.serverUrl, cfg.syncToken);
  });

  ipcMain.handle(IPC_CHANNELS.SOUND_DELETE, async (_event, soundId: string) => {
    const cfg = store.getLocalConfig();
    const nowIso = new Date().toISOString();
    dispatchLocalAndSync({
      id: crypto.randomUUID(),
      timestamp: nowIso,
      clientId: store.getClientId(),
      type: 'sound:delete',
      payload: { id: soundId },
    });
    await soundStore.deleteSound(soundId, cfg.serverUrl, cfg.syncToken);
    return buildSnapshot();
  });

  ipcMain.handle(IPC_CHANNELS.SOUND_RENAME, (_event, soundId: string, name: string) => {
    const nowIso = new Date().toISOString();
    dispatchLocalAndSync({
      id: crypto.randomUUID(),
      timestamp: nowIso,
      clientId: store.getClientId(),
      type: 'sound:rename',
      payload: { id: soundId, name },
    });
    return buildSnapshot();
  });

  ipcMain.handle(
    IPC_CHANNELS.EXPORT_SAVE_FILE,
    async (event, input: SaveExportFileInput) => {
      const senderWin = BrowserWindow.fromWebContents(event.sender);
      const filters =
        input.format === 'json'
          ? [{ name: 'JSON-файл', extensions: ['json'] }]
          : [{ name: 'Markdown-отчёт', extensions: ['md'] }];
      const dialogOpts: Electron.SaveDialogOptions = {
        title: 'Сохранить отчёт PixelFocus',
        defaultPath: input.defaultFileName,
        filters,
      };
      const result =
        senderWin && !senderWin.isDestroyed()
          ? await dialog.showSaveDialog(senderWin, dialogOpts)
          : await dialog.showSaveDialog(dialogOpts);
      if (result.canceled || !result.filePath) {
        return { saved: false };
      }
      await fs.promises.writeFile(result.filePath, input.content, 'utf8');
      return { saved: true, filePath: result.filePath };
    },
  );

  ipcMain.handle(IPC_CHANNELS.UPDATER_GET_STATE, () => {
    return (
      updater?.getState() ?? {
        status: app.isPackaged ? 'idle' : 'dev',
        currentVersion: APP_VERSION,
      }
    );
  });

  ipcMain.handle(IPC_CHANNELS.UPDATER_CHECK, async () => {
    if (!updater) {
      return {
        status: app.isPackaged ? 'idle' : 'dev',
        currentVersion: APP_VERSION,
      };
    }
    return updater.checkForUpdates({ manual: true });
  });

  ipcMain.handle(IPC_CHANNELS.UPDATER_INSTALL, () => {
    updater?.installUpdate();
  });

  ipcMain.handle(IPC_CHANNELS.UPDATER_OPEN_RELEASE, async (_event, url?: string) => {
    await shell.openExternal(sanitizeReleaseUrl(url));
  });

  ipcMain.handle(IPC_CHANNELS.WINDOW_MINIMIZE, () => {
    windowManager.minimizeMainWindow();
  });

  ipcMain.handle(IPC_CHANNELS.WINDOW_TOGGLE_MAXIMIZE, () => {
    return windowManager.toggleMaximizeMainWindow();
  });

  ipcMain.handle(IPC_CHANNELS.WINDOW_CLOSE, () => {
    windowManager.closeMainWindow();
  });

  ipcMain.handle(IPC_CHANNELS.WINDOW_GET_MAXIMIZED, () => {
    return windowManager.isMainWindowMaximized();
  });
}

const gotSingleInstanceLock = app.requestSingleInstanceLock();
if (!gotSingleInstanceLock) {
  app.quit();
} else {
  app.on('second-instance', (_event, argv) => {
    if (shouldStartHidden(argv)) {
      return;
    }
    if (windowManager) {
      windowManager.showMainWindow();
    } else {
      pendingShowMainWindow = true;
    }
  });

  app.whenReady().then(() => {
    const userDataDir = app.getPath('userData');
    const storePath = path.join(userDataDir, 'pixelfocus-store.json');
    store = new LocalDesktopStore(storePath);
    soundStore = new DesktopSoundStore(userDataDir);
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

    updater = new AppUpdaterController({
      isPackaged: app.isPackaged,
      currentVersion: APP_VERSION,
      onStateChanged: (nextState) => {
        windowManager.broadcast(IPC_CHANNELS.UPDATER_STATE, nextState);
        rebuildTrayMenu();
      },
      onBeforeInstall: () => prepareForQuitAndInstall(),
    });

    try {
      tray = new Tray(getTrayIcon('idle', store.getState().settings.themeId));
      tray.on('click', () => {
        if (tray) windowManager.togglePopover(tray);
      });
      tray.on('double-click', () => {
        windowManager.showMainWindow();
      });
    } catch (error) {
      tray = null;
      console.warn('[PixelFocus] Не удалось создать иконку системного трея:', error);
    }

    registerIpc();
    syncRuntimeEffects();
    if (!dailyWrapUpInterval) {
      dailyWrapUpInterval = setInterval(() => {
        checkDailyWrapUpReminder();
      }, 30_000);
    }
    syncClient.start();
    updater.start();

    // Показываем главное окно при запуске (свернуто в трей только при --hidden / автозапуске)
    if (pendingShowMainWindow || !shouldStartHidden(process.argv)) {
      pendingShowMainWindow = false;
      windowManager.showMainWindow();
    }
  });

  app.on('before-quit', () => {
    updater?.stop();
    windowManager?.setQuitting(true);
    if (tickInterval) {
      clearInterval(tickInterval);
      tickInterval = null;
    }
    if (dailyWrapUpInterval) {
      clearInterval(dailyWrapUpInterval);
      dailyWrapUpInterval = null;
    }
    watcher?.stop();
    syncClient?.stop();
  });

  app.on('window-all-closed', () => {
    // Приложение продолжает жить в системном трее Windows
  });
}
