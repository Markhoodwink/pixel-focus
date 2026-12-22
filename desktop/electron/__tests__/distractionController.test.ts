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
    accumulatedElapsedSec: 120,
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
      closeTab: vi.fn(),
      resetLastSignature: vi.fn(),
    };
    const overlayHost = {
      showOverlay: vi.fn(),
      hideOverlay: vi.fn(),
      destroyOverlay: vi.fn(),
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
    expect(overlayHost.destroyOverlay).toHaveBeenCalled();
  });

  it('does NOT auto-dismiss overlay when Electron/PixelFocus own PID or HWND takes focus', () => {
    const watcher = {
      start: vi.fn(),
      stop: vi.fn(),
      minimizeWindow: vi.fn(),
      closeTab: vi.fn(),
      resetLastSignature: vi.fn(),
    };
    const overlayHost = {
      showOverlay: vi.fn(),
      hideOverlay: vi.fn(),
      destroyOverlay: vi.fn(),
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
      destroyOverlay: vi.fn(),
      getOwnWindowHwnds: vi.fn(() => []),
    };

    const controller = new DistractionController({
      watcher: {
        start: vi.fn(),
        stop: vi.fn(),
        minimizeWindow: vi.fn(),
        closeTab: vi.fn(),
        resetLastSignature: vi.fn(),
      },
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
    expect(overlayHost.destroyOverlay).toHaveBeenCalledTimes(1);
    expect(enqueueMutation).not.toHaveBeenCalled();
  });

  it('sets isBrowserTab=true for browsers, supports close-tab, and reliably re-triggers on restore', () => {
    const watcher = {
      start: vi.fn(),
      stop: vi.fn(),
      minimizeWindow: vi.fn(),
      closeTab: vi.fn(),
      resetLastSignature: vi.fn(),
    };
    const overlayHost = {
      showOverlay: vi.fn(),
      hideOverlay: vi.fn(),
      destroyOverlay: vi.fn(),
      getOwnWindowHwnds: vi.fn(() => [9001]),
    };
    const enqueueMutation = vi.fn();

    const controller = new DistractionController({
      watcher,
      overlayHost,
      ownPid: 4242,
      getClientId: () => 'win-test',
      enqueueMutation,
      onAlertChanged: vi.fn(),
      onStateBroadcast: vi.fn(),
      onSyncNow: vi.fn(),
    });

    const state = {
      ...toPublicSyncState(createInitialSyncState('2026-12-14T10:00:00.000Z')),
      activeSession: makeRunningSession(),
    };

    const firefoxYouTube = {
      processName: 'firefox.exe',
      windowTitle: 'Lo-Fi Beats — YouTube — Mozilla Firefox',
      hwnd: 44444,
      processId: 8000,
    };

    // 1. User opens YouTube in Firefox -> isBrowserTab = true
    controller.handleForegroundChange(firefoxYouTube, state, 1000);
    expect(controller.getActiveAlert()?.isBrowserTab).toBe(true);
    expect(overlayHost.showOverlay).toHaveBeenCalledTimes(1);

    // 2. User clicks "Свернуть браузер" -> MINIMIZE, brief 400ms guard, no permanent suppression
    controller.resolveDistraction('resisted', state, 1100, 'minimize');
    expect(watcher.minimizeWindow).toHaveBeenCalledWith(44444);
    expect(watcher.resetLastSignature).toHaveBeenCalledTimes(1);
    expect(controller.getActiveAlert()).toBeNull();

    // Still minimizing 100ms later -> ignored by transition guard
    controller.handleForegroundChange(firefoxYouTube, state, 1200);
    expect(controller.getActiveAlert()).toBeNull();

    // Window actually minimizes and VS Code takes foreground -> clears transition guard
    controller.handleForegroundChange(
      { processName: 'Code.exe', windowTitle: 'main.ts', hwnd: 11111, processId: 3000 },
      state,
      1300,
    );

    // 3. User restores Firefox 1 second later with YouTube still open -> MUST re-trigger!
    controller.handleForegroundChange(firefoxYouTube, state, 2100);
    expect(controller.getActiveAlert()?.ruleId).toBe('rule-youtube');
    expect(controller.getActiveAlert()?.isBrowserTab).toBe(true);
    expect(overlayHost.showOverlay).toHaveBeenCalledTimes(2);

    // 4. User clicks "Закрыть вкладку" -> CLOSE_TAB command sent
    controller.resolveDistraction('resisted', state, 2200, 'close-tab');
    expect(watcher.closeTab).toHaveBeenCalledWith(44444);
    expect(controller.getActiveAlert()).toBeNull();

    // If user re-opens YouTube after 400ms guard -> MUST re-trigger again!
    controller.handleForegroundChange(firefoxYouTube, state, 2700);
    expect(controller.getActiveAlert()?.ruleId).toBe('rule-youtube');
    expect(overlayHost.showOverlay).toHaveBeenCalledTimes(3);

    // 5. Desktop app Telegram -> isBrowserTab = false
    controller.handleForegroundChange(
      { processName: 'Telegram.exe', windowTitle: 'Telegram', hwnd: 55555, processId: 9000 },
      state,
      3000,
    );
    expect(controller.getActiveAlert()?.ruleId).toBe('rule-telegram');
    expect(controller.getActiveAlert()?.isBrowserTab).toBe(false);
  });

  it('releases distraction shield completely during break and awaiting phases, and re-engages on next focus round', () => {
    const watcher = {
      start: vi.fn(),
      stop: vi.fn(),
      minimizeWindow: vi.fn(),
      closeTab: vi.fn(),
      resetLastSignature: vi.fn(),
    };
    const overlayHost = {
      showOverlay: vi.fn(),
      hideOverlay: vi.fn(),
      destroyOverlay: vi.fn(),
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

    const baseState = toPublicSyncState(createInitialSyncState('2026-12-17T10:00:00.000Z'));
    const focusState = {
      ...baseState,
      activeSession: {
        ...makeRunningSession('cyc-1'),
        protocol: 'deep_50_10' as const,
        phase: 'focus' as const,
        roundIndex: 1,
        totalRounds: 3,
      },
    };

    controller.syncRuntimeState(focusState);
    expect(watcher.start).toHaveBeenCalledTimes(1);

    controller.handleForegroundChange(
      { processName: 'Telegram.exe', windowTitle: 'Telegram', hwnd: 55555, processId: 9000 },
      focusState,
    );
    expect(overlayHost.showOverlay).toHaveBeenCalledTimes(1);
    expect(controller.getActiveAlert()).not.toBeNull();

    // Entering break stops watcher and destroys active overlay
    const breakState = {
      ...focusState,
      activeSession: {
        ...focusState.activeSession,
        phase: 'break' as const,
        status: 'running' as const,
      },
    };
    controller.syncRuntimeState(breakState);
    expect(watcher.stop).toHaveBeenCalledTimes(1);
    expect(overlayHost.destroyOverlay).toHaveBeenCalledTimes(1);
    expect(controller.getActiveAlert()).toBeNull();

    // Distraction apps during break must not trigger overlay
    controller.handleForegroundChange(
      { processName: 'Telegram.exe', windowTitle: 'Telegram', hwnd: 55555, processId: 9000 },
      breakState,
    );
    expect(overlayHost.showOverlay).toHaveBeenCalledTimes(1);

    // awaiting_break and awaiting_next_focus keep watcher stopped
    controller.syncRuntimeState({
      ...focusState,
      activeSession: { ...focusState.activeSession, phase: 'awaiting_break', status: 'paused' },
    });
    controller.syncRuntimeState({
      ...focusState,
      activeSession: { ...focusState.activeSession, phase: 'awaiting_next_focus', status: 'paused' },
    });
    expect(watcher.start).toHaveBeenCalledTimes(1);

    // Starting round 2 restarts watcher
    controller.syncRuntimeState({
      ...focusState,
      activeSession: { ...focusState.activeSession, phase: 'focus', status: 'running', roundIndex: 2 },
    });
    expect(watcher.start).toHaveBeenCalledTimes(2);
  });

  it('enforces 60s start grace buffer, music whitelist, false_positive_music action, and messenger snooze cap', () => {
    const watcher = {
      start: vi.fn(),
      stop: vi.fn(),
      minimizeWindow: vi.fn(),
      closeTab: vi.fn(),
      resetLastSignature: vi.fn(),
    };
    const overlayHost = {
      showOverlay: vi.fn(),
      hideOverlay: vi.fn(),
      destroyOverlay: vi.fn(),
      getOwnWindowHwnds: vi.fn(() => []),
    };
    const enqueueMutation = vi.fn();

    const controller = new DistractionController({
      watcher,
      overlayHost,
      ownPid: 4242,
      getClientId: () => 'win-test',
      enqueueMutation,
      onAlertChanged: vi.fn(),
      onStateBroadcast: vi.fn(),
      onSyncNow: vi.fn(),
    });

    const startMs = Date.parse('2026-12-22T10:00:00.000Z');
    const state = {
      ...toPublicSyncState(createInitialSyncState('2026-12-22T10:00:00.000Z')),
      activeSession: {
        ...makeRunningSession('s-grace'),
        startedAt: '2026-12-22T10:00:00.000Z',
        lastResumedAt: '2026-12-22T10:00:00.000Z',
        accumulatedElapsedSec: 0,
      },
      settings: {
        ...toPublicSyncState(createInitialSyncState('2026-12-22T10:00:00.000Z')).settings,
        shieldStartGraceSec: 60,
        messengerSnoozeLimitPerBlock: 1,
        musicWhitelistPatterns: ['Lofi Girl'],
      },
    };

    const tgWindow = {
      processName: 'Telegram.exe',
      windowTitle: 'Telegram',
      hwnd: 111,
      processId: 9001,
    };

    // During 60s start grace buffer: NO overlay
    controller.handleForegroundChange(tgWindow, state, startMs + 30_000);
    expect(controller.getActiveAlert()).toBeNull();
    expect(overlayHost.showOverlay).not.toHaveBeenCalled();

    // Whitelisted music title after grace window: NO overlay
    controller.handleForegroundChange(
      {
        processName: 'firefox.exe',
        windowTitle: 'Lofi Girl beats to relax/study — YouTube — Mozilla Firefox',
        hwnd: 222,
        processId: 9002,
      },
      state,
      startMs + 90_000,
    );
    expect(controller.getActiveAlert()).toBeNull();

    // Non-whitelisted YouTube -> canMarkAsMusic=true -> clicking "Это фоновая музыка" logs false_positive_music and updates whitelist
    controller.handleForegroundChange(
      {
        processName: 'firefox.exe',
        windowTitle: 'Ambient Piano 3 Hours — YouTube — Mozilla Firefox',
        hwnd: 223,
        processId: 9002,
      },
      state,
      startMs + 91_000,
    );
    expect(controller.getActiveAlert()?.canMarkAsMusic).toBe(true);
    controller.resolveDistraction('false_positive_music', state, startMs + 92_000);
    expect(enqueueMutation).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'distraction:log',
        payload: expect.objectContaining({
          event: expect.objectContaining({
            action: 'false_positive_music',
            classification: 'false_positive_music',
          }),
        }),
      }),
    );
    expect(enqueueMutation).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'settings:update',
        payload: expect.objectContaining({
          musicWhitelistPatterns: expect.arrayContaining(['Ambient Piano 3 Hours']),
        }),
      }),
    );

    // Telegram after grace window: 1st snooze allowed, 2nd trigger has canSnooze=false
    controller.handleForegroundChange(tgWindow, state, startMs + 100_000);
    expect(controller.getActiveAlert()?.isMessenger).toBe(true);
    expect(controller.getActiveAlert()?.canSnooze).toBe(true);
    controller.resolveDistraction('snoozed', state, startMs + 101_000);

    // After snooze expires: canSnooze is FALSE!
    controller.handleForegroundChange(tgWindow, state, startMs + 101_000 + 6 * 60_000);
    expect(controller.getActiveAlert()?.isMessenger).toBe(true);
    expect(controller.getActiveAlert()?.canSnooze).toBe(false);
    const prevCalls = enqueueMutation.mock.calls.length;
    controller.resolveDistraction('snoozed', state, startMs + 102_000 + 6 * 60_000);
    expect(enqueueMutation.mock.calls.length).toBe(prevCalls);
  });
});
