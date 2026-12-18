import { afterEach, describe, expect, it, vi } from 'vitest';

const { createdWindows, MockBrowserWindow } = vi.hoisted(() => {
  const list: Array<{
    options: Record<string, unknown>;
    visible: boolean;
    destroyed: boolean;
    maximized: boolean;
    listeners: Map<string, Array<(...args: unknown[]) => void>>;
    emit: (event: string, ...args: unknown[]) => void;
    hide: ReturnType<typeof vi.fn>;
    destroy: ReturnType<typeof vi.fn>;
    minimize: ReturnType<typeof vi.fn>;
    maximize: ReturnType<typeof vi.fn>;
    unmaximize: ReturnType<typeof vi.fn>;
    close: ReturnType<typeof vi.fn>;
    setResizable: ReturnType<typeof vi.fn>;
    setBounds: ReturnType<typeof vi.fn>;
    webContents: { send: ReturnType<typeof vi.fn> };
  }> = [];

  class MockWin {
    options: Record<string, unknown>;
    visible = false;
    destroyed = false;
    maximized = false;
    listeners = new Map<string, Array<(...args: unknown[]) => void>>();

    constructor(options: Record<string, unknown>) {
      this.options = options;
      list.push(this);
    }

    on(event: string, cb: (...args: unknown[]) => void) {
      const arr = this.listeners.get(event) ?? [];
      arr.push(cb);
      this.listeners.set(event, arr);
      return this;
    }

    once(event: string, cb: (...args: unknown[]) => void) {
      return this.on(event, cb);
    }

    emit(event: string, ...args: unknown[]) {
      for (const cb of this.listeners.get(event) ?? []) {
        cb(...args);
      }
    }

    isDestroyed = vi.fn(() => this.destroyed);
    isMinimized = vi.fn(() => false);
    isMaximized = vi.fn(() => this.maximized);
    isVisible = vi.fn(() => this.visible);
    restore = vi.fn();
    minimize = vi.fn();
    maximize = vi.fn(() => {
      this.maximized = true;
      this.emit('maximize');
    });
    unmaximize = vi.fn(() => {
      this.maximized = false;
      this.emit('unmaximize');
    });
    close = vi.fn(() => {
      this.destroy();
    });
    show = vi.fn(() => {
      this.visible = true;
    });
    hide = vi.fn(() => {
      this.visible = false;
    });
    focus = vi.fn();
    destroy = vi.fn(() => {
      this.visible = false;
      this.destroyed = true;
      this.emit('closed');
    });
    loadFile = vi.fn().mockResolvedValue(undefined);
    loadURL = vi.fn().mockResolvedValue(undefined);
    setBounds = vi.fn();
    setResizable = vi.fn();
    setAlwaysOnTop = vi.fn();
    moveTop = vi.fn();
    getNativeWindowHandle = vi.fn(() => Buffer.alloc(8));
    webContents = { send: vi.fn() };
  }

  return { createdWindows: list, MockBrowserWindow: MockWin };
});

vi.mock('electron', () => ({
  BrowserWindow: MockBrowserWindow,
  screen: {
    getCursorScreenPoint: vi.fn(() => ({ x: 500, y: 500 })),
    getDisplayNearestPoint: vi.fn(() => ({
      workArea: { x: 0, y: 0, width: 1920, height: 1040 },
    })),
    getDisplayMatching: vi.fn(() => ({
      workArea: { x: 0, y: 0, width: 1920, height: 1040 },
    })),
    screenToDipRect: vi.fn((_win, rect) => rect),
  },
}));

import { IPC_CHANNELS } from '../ipcChannels.js';
import {
  MAIN_WINDOW_SHOW_FALLBACK_MS,
  OVERLAY_MIN_HEIGHT,
  OVERLAY_MIN_WIDTH,
  POPOVER_HEIGHT,
  POPOVER_IDLE_DESTROY_MS,
  POPOVER_WIDTH,
  resolveOverlayTargetBounds,
  WindowManager,
} from '../windowManager.js';

describe('resolveOverlayTargetBounds', () => {
  const workArea = { x: 0, y: 0, width: 1920, height: 1040 };

  it('covers exact distracting window bounds when sized above minimum and inside workArea', () => {
    const result = resolveOverlayTargetBounds({
      windowDipBounds: { x: 120, y: 80, width: 900, height: 650 },
      isMaximized: false,
      workArea,
    });
    expect(result).toEqual({ x: 120, y: 80, width: 900, height: 650 });
  });

  it('covers half-screen snapped windows accurately with 16px DWM tolerance', () => {
    const result = resolveOverlayTargetBounds({
      windowDipBounds: { x: -4, y: 0, width: 964, height: 1040 },
      isMaximized: false,
      workArea,
    });
    expect(result).toEqual({ x: -4, y: 0, width: 964, height: 1040 });
  });

  it('falls back to full workArea when maximized, small, null, or off-bounds', () => {
    expect(
      resolveOverlayTargetBounds({
        windowDipBounds: { x: 0, y: 0, width: 1920, height: 1040 },
        isMaximized: true,
        workArea,
      }),
    ).toEqual(workArea);

    expect(
      resolveOverlayTargetBounds({
        windowDipBounds: { x: 100, y: 100, width: OVERLAY_MIN_WIDTH - 10, height: 400 },
        isMaximized: false,
        workArea,
      }),
    ).toEqual(workArea);

    expect(
      resolveOverlayTargetBounds({
        windowDipBounds: { x: 100, y: 100, width: 600, height: OVERLAY_MIN_HEIGHT - 1 },
        isMaximized: false,
        workArea,
      }),
    ).toEqual(workArea);

    expect(
      resolveOverlayTargetBounds({
        windowDipBounds: null,
        isMaximized: false,
        workArea,
      }),
    ).toEqual(workArea);

    expect(
      resolveOverlayTargetBounds({
        windowDipBounds: { x: 1500, y: 100, width: 700, height: 500 },
        isMaximized: false,
        workArea,
      }),
    ).toEqual(workArea);
  });
});

describe('WindowManager zero-load lifecycle disposal', () => {
  afterEach(() => {
    createdWindows.length = 0;
    vi.useRealTimers();
  });

  it('destroys main window on close-to-tray instead of preventing close, and enables backgroundThrottling', () => {
    const manager = new WindowManager();
    manager.showMainWindow();
    expect(manager.hasMainWindow()).toBe(true);
    expect(createdWindows).toHaveLength(1);

    const mainWin = createdWindows[0];
    expect((mainWin.options.webPreferences as Record<string, unknown>)?.backgroundThrottling).toBe(true);
    // Should NOT register a 'close' listener that blocks closing to tray
    expect(mainWin.listeners.get('close')).toBeUndefined();

    // Closing the window destroys it and clears reference
    mainWin.destroy();
    expect(manager.hasMainWindow()).toBe(false);

    // Reopening creates a fresh main window on demand
    manager.showMainWindow();
    expect(manager.hasMainWindow()).toBe(true);
    expect(createdWindows).toHaveLength(2);
  });

  it('creates overlay lazily and destroys it completely when session stops', () => {
    const manager = new WindowManager();
    expect(manager.hasOverlayWindow()).toBe(false);

    manager.showOverlay({ bounds: null, isMaximized: true });
    expect(manager.hasOverlayWindow()).toBe(true);
    const overlayWin = createdWindows[0];
    expect((overlayWin.options.webPreferences as Record<string, unknown>)?.backgroundThrottling).toBe(true);

    manager.destroyOverlay();
    expect(overlayWin.destroy).toHaveBeenCalledTimes(1);
    expect(manager.hasOverlayWindow()).toBe(false);
  });

  it('sizes popover to 368x520 without clipping and toggles resizable around setBounds', () => {
    const manager = new WindowManager();
    const fakeTray = {
      getBounds: () => ({ x: 1800, y: 1000, width: 24, height: 24 }),
    } as unknown as import('electron').Tray;

    manager.showPopover(fakeTray);
    const popWin = createdWindows[0];
    expect(POPOVER_WIDTH).toBe(368);
    expect(POPOVER_HEIGHT).toBe(520);
    expect(popWin.setResizable).toHaveBeenCalledWith(true);
    expect(popWin.setBounds).toHaveBeenCalledWith(
      expect.objectContaining({
        width: 368,
        height: 520,
      }),
    );
    expect(popWin.setResizable).toHaveBeenLastCalledWith(false);
  });

  it('destroys popover after 20s idle when hidden, and cancels disposal if reopened in time', () => {
    vi.useFakeTimers();
    const manager = new WindowManager();
    const fakeTray = {
      getBounds: () => ({ x: 1800, y: 1040, width: 24, height: 24 }),
    } as unknown as import('electron').Tray;

    manager.showPopover(fakeTray);
    expect(manager.hasPopoverWindow()).toBe(true);
    const popWin = createdWindows[0];

    // Blur hides popover and starts 20s timer
    popWin.emit('blur');
    expect(popWin.hide).toHaveBeenCalledTimes(1);

    // Reopening before 20s cancels destruction
    vi.advanceTimersByTime(POPOVER_IDLE_DESTROY_MS - 1000);
    expect(popWin.destroy).not.toHaveBeenCalled();
    manager.showPopover(fakeTray);
    vi.advanceTimersByTime(POPOVER_IDLE_DESTROY_MS + 1000);
    expect(popWin.destroy).not.toHaveBeenCalled();
    expect(manager.hasPopoverWindow()).toBe(true);

    // Hiding again and waiting full 20s destroys popover renderer
    manager.hidePopover();
    vi.advanceTimersByTime(POPOVER_IDLE_DESTROY_MS);
    expect(popWin.destroy).toHaveBeenCalledTimes(1);
    expect(manager.hasPopoverWindow()).toBe(false);
  });

  it('creates frameless mainWindow with custom icon and exposes IPC window controls', () => {
    const manager = new WindowManager();
    manager.showMainWindow();

    const mainWin = createdWindows[0];
    expect(mainWin.options).toMatchObject({
      frame: false,
      resizable: true,
      maximizable: true,
      minimizable: true,
      minWidth: 380,
      minHeight: 540,
    });
    expect(String(mainWin.options.icon)).toMatch(/icon\.png$/);

    manager.minimizeMainWindow();
    expect(mainWin.minimize).toHaveBeenCalledTimes(1);

    expect(manager.isMainWindowMaximized()).toBe(false);
    expect(manager.toggleMaximizeMainWindow()).toBe(true);
    expect(mainWin.maximize).toHaveBeenCalledTimes(1);
    expect(mainWin.webContents.send).toHaveBeenCalledWith(
      IPC_CHANNELS.WINDOW_MAXIMIZED_CHANGED,
      true,
    );
    expect(manager.isMainWindowMaximized()).toBe(true);

    expect(manager.toggleMaximizeMainWindow()).toBe(false);
    expect(mainWin.unmaximize).toHaveBeenCalledTimes(1);
    expect(mainWin.webContents.send).toHaveBeenCalledWith(
      IPC_CHANNELS.WINDOW_MAXIMIZED_CHANGED,
      false,
    );

    manager.closeMainWindow();
    expect(mainWin.close).toHaveBeenCalledTimes(1);
    expect(manager.hasMainWindow()).toBe(false);

    // destroyAllWindows cleans up any active windows
    manager.showMainWindow();
    manager.showOverlay({ bounds: null, isMaximized: true });
    expect(manager.hasMainWindow()).toBe(true);
    expect(manager.hasOverlayWindow()).toBe(true);
    manager.destroyAllWindows();
    expect(manager.hasMainWindow()).toBe(false);
    expect(manager.hasOverlayWindow()).toBe(false);
  });

  it('reveals mainWindow on ready-to-show or fallback timeout if ready-to-show never fires', () => {
    vi.useFakeTimers();
    const manager = new WindowManager();
    manager.showMainWindow();

    const mainWin = createdWindows[0];
    expect(mainWin.visible).toBe(false);

    vi.advanceTimersByTime(MAIN_WINDOW_SHOW_FALLBACK_MS);
    expect(mainWin.visible).toBe(true);

    // Calling showMainWindow again on existing window focuses it without creating a duplicate
    manager.showMainWindow();
    expect(createdWindows).toHaveLength(1);
    expect(mainWin.visible).toBe(true);
  });
});
