import { describe, expect, it, vi } from 'vitest';
import {
  ActiveSession,
  createInitialSyncState,
  toPublicSyncState,
} from '@pixel-focus/shared';
import { DistractionController } from '../distractionController.js';

function makeRunningSession(id = 'android-session-1'): ActiveSession {
  return {
    id,
    modeId: 'mode-1',
    modeName: 'Алгоритмы',
    modeIcon: 'code',
    timerKind: 'timer',
    targetDurationSec: 1500,
    status: 'running',
    startedAt: '2026-12-14T10:00:00.000Z',
    lastResumedAt: '2026-12-14T10:00:00.000Z',
    accumulatedElapsedSec: 0,
    resistedDistractions: 0,
    snoozedDistractions: 0,
  };
}

describe('DistractionController', () => {
  it('starts watcher automatically on remote Android session start and stops when session ends', () => {
    const watcher = {
      start: vi.fn(),
      stop: vi.fn(),
      minimizeWindow: vi.fn(),
    };
    const overlayHost = {
      showOverlay: vi.fn(),
      hideOverlay: vi.fn(),
      getOwnWindowHwnds: vi.fn(() => [9001]),
    };

    const controller = new DistractionController({
      watcher,
      overlayHost,
      ownPid: 4242,
      getClientId: () => 'win-test',
      enqueueMutation: vi.fn(),
      onAlertChanged: vi.fn(),
      onStateBroadcast: vi.fn(),
      onSyncNow: vi.fn(),
    });

    const idleState = toPublicSyncState(createInitialSyncState('2026-12-14T10:00:00.000Z'));
    controller.syncRuntimeState(idleState);
    expect(watcher.start).not.toHaveBeenCalled();
    expect(watcher.stop).toHaveBeenCalledTimes(1);

    // Remote state:patch / session:updated arrives from Android
    const remoteRunningState = {
      ...idleState,
      activeSession: makeRunningSession(),
    };
    controller.syncRuntimeState(remoteRunningState);
    expect(watcher.start).toHaveBeenCalledTimes(1);

    // Remote session finishes on Android
    const remoteEndedState = {
      ...remoteRunningState,
      activeSession: null,
    };
    controller.syncRuntimeState(remoteEndedState);
    expect(watcher.stop).toHaveBeenCalledTimes(2);
  });

  it('does NOT auto-dismiss overlay when Electron/PixelFocus own PID or HWND takes focus', () => {
    const watcher = {
      start: vi.fn(),
      stop: vi.fn(),
      minimizeWindow: vi.fn(),
    };
    const overlayHost = {
      showOverlay: vi.fn(),
      hideOverlay: vi.fn(),
      getOwnWindowHwnds: vi.fn(() => [77777]),
    };
    const onAlertChanged = vi.fn();

    const controller = new DistractionController({
      watcher,
      overlayHost,
      ownPid: 12345,
      getClientId: () => 'win-test',
      enqueueMutation: vi.fn(),
      onAlertChanged,
      onStateBroadcast: vi.fn(),
      onSyncNow: vi.fn(),
    });

    const state = {
      ...toPublicSyncState(createInitialSyncState('2026-12-14T10:00:00.000Z')),
      activeSession: makeRunningSession(),
    };

    // User opens Telegram -> overlay appears
    controller.handleForegroundChange(
      {
        processName: 'Telegram.exe',
        windowTitle: 'Telegram',
        hwnd: 55555,
        processId: 9999,
        bounds: { x: 100, y: 100, width: 1000, height: 700 },
        isMaximized: false,
      },
      state,
      1000,
    );

    expect(controller.getActiveAlert()?.ruleId).toBe('rule-telegram');
    expect(overlayHost.showOverlay).toHaveBeenCalledTimes(1);
    expect(overlayHost.hideOverlay).not.toHaveBeenCalled();

    // Overlay window takes focus in dev mode (processName = 'electron', empty title, same PID)
    controller.handleForegroundChange(
      {
        processName: 'electron',
        windowTitle: '',
        hwnd: 88888,
        processId: 12345,
        bounds: { x: 100, y: 100, width: 1000, height: 700 },
        isMaximized: false,
      },
      state,
      1250,
    );

    expect(controller.getActiveAlert()?.ruleId).toBe('rule-telegram');
    expect(overlayHost.hideOverlay).not.toHaveBeenCalled();

    // Overlay HWND takes focus even if processId is 0
    controller.handleForegroundChange(
      {
        processName: '',
        windowTitle: '',
        hwnd: 77777,
        processId: 0,
      },
      state,
      1500,
    );

    expect(controller.getActiveAlert()?.ruleId).toBe('rule-telegram');
    expect(overlayHost.hideOverlay).not.toHaveBeenCalled();

    // User actually switches to VS Code -> overlay auto-dismisses
    controller.handleForegroundChange(
      {
        processName: 'Code.exe',
        windowTitle: 'main.ts - Visual Studio Code',
        hwnd: 66666,
        processId: 22222,
      },
      state,
      1750,
    );

    expect(controller.getActiveAlert()).toBeNull();
    expect(overlayHost.hideOverlay).toHaveBeenCalledTimes(1);
  });

  it('opens and closes preview overlay without logging fake distractions', () => {
    const enqueueMutation = vi.fn();
    const overlayHost = {
      showOverlay: vi.fn(),
      hideOverlay: vi.fn(),
      getOwnWindowHwnds: vi.fn(() => []),
    };

    const controller = new DistractionController({
      watcher: { start: vi.fn(), stop: vi.fn(), minimizeWindow: vi.fn() },
      overlayHost,
      ownPid: 100,
      getClientId: () => 'win-test',
      enqueueMutation,
      onAlertChanged: vi.fn(),
      onStateBroadcast: vi.fn(),
      onSyncNow: vi.fn(),
    });

    const state = toPublicSyncState(createInitialSyncState('2026-12-14T10:00:00.000Z'));
    controller.triggerPreviewOverlay(state);
    expect(controller.getActiveAlert()?.isPreview).toBe(true);
    expect(overlayHost.showOverlay).toHaveBeenCalledTimes(1);

    controller.resolveDistraction('broken', state);
    expect(controller.getActiveAlert()).toBeNull();
    expect(overlayHost.hideOverlay).toHaveBeenCalledTimes(1);
    expect(enqueueMutation).not.toHaveBeenCalled();
  });
});
