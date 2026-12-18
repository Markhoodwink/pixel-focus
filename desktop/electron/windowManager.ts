import fs from 'node:fs';
import path from 'node:path';
import { BrowserWindow, screen, type Tray } from 'electron';
import type { WindowBounds } from './distractionMatcher.js';
import { IPC_CHANNELS } from './ipcChannels.js';

export const POPOVER_WIDTH = 368;
export const POPOVER_HEIGHT = 520;
export const POPOVER_IDLE_DESTROY_MS = 20_000;
export const OVERLAY_MIN_WIDTH = 520;
export const OVERLAY_MIN_HEIGHT = 340;
export const MAIN_WINDOW_SHOW_FALLBACK_MS = 1_200;

export interface DipRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface OverlayTargetInput {
  windowDipBounds: DipRect | null;
  isMaximized?: boolean;
  workArea: DipRect;
}

function isValidRect(rect: DipRect | null | undefined): rect is DipRect {
  return (
    Boolean(rect) &&
    Number.isFinite(rect!.x) &&
    Number.isFinite(rect!.y) &&
    Number.isFinite(rect!.width) &&
    Number.isFinite(rect!.height) &&
    rect!.width > 0 &&
    rect!.height > 0
  );
}

function roundRect(rect: DipRect): DipRect {
  return {
    x: Math.round(rect.x),
    y: Math.round(rect.y),
    width: Math.max(1, Math.round(rect.width)),
    height: Math.max(1, Math.round(rect.height)),
  };
}

export function resolveOverlayTargetBounds({
  windowDipBounds,
  isMaximized,
  workArea,
}: OverlayTargetInput): DipRect {
  const safeWorkArea: DipRect = isValidRect(workArea)
    ? roundRect(workArea)
    : { x: 0, y: 0, width: OVERLAY_MIN_WIDTH, height: OVERLAY_MIN_HEIGHT };

  if (!isValidRect(windowDipBounds) || isMaximized) {
    return safeWorkArea;
  }
  if (
    windowDipBounds.width < OVERLAY_MIN_WIDTH ||
    windowDipBounds.height < OVERLAY_MIN_HEIGHT
  ) {
    return safeWorkArea;
  }

  const margin = 16;
  const offLeft = windowDipBounds.x < safeWorkArea.x - margin;
  const offTop = windowDipBounds.y < safeWorkArea.y - margin;
  const offRight =
    windowDipBounds.x + windowDipBounds.width >
    safeWorkArea.x + safeWorkArea.width + margin;
  const offBottom =
    windowDipBounds.y + windowDipBounds.height >
    safeWorkArea.y + safeWorkArea.height + margin;

  if (offLeft || offTop || offRight || offBottom) {
    return safeWorkArea;
  }

  return roundRect(windowDipBounds);
}

function readNativeHwnd(win: BrowserWindow | null): number | null {
  if (!win || win.isDestroyed()) {
    return null;
  }
  try {
    const buf = win.getNativeWindowHandle();
    if (buf.length >= 8) {
      const value = Number(buf.readBigInt64LE(0));
      return Number.isSafeInteger(value) && value > 0 ? value : null;
    }
    if (buf.length >= 4) {
      const value = buf.readUInt32LE(0);
      return value > 0 ? value : null;
    }
  } catch {
    // ignore platform without native HWND
  }
  return null;
}

export function resolveAppIconPath(): string | undefined {
  const candidates: string[] = [];
  if (typeof process.resourcesPath === 'string' && process.resourcesPath.length > 0) {
    candidates.push(path.join(process.resourcesPath, 'icon.png'));
  }
  candidates.push(path.join(__dirname, '../build/icon.png'));
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      return candidate;
    }
  }
  return undefined;
}

export class WindowManager {
  private mainWin: BrowserWindow | null = null;
  private popoverWin: BrowserWindow | null = null;
  private overlayWin: BrowserWindow | null = null;
  private popoverIdleTimer: NodeJS.Timeout | null = null;
  private isQuitting = false;
  private popoverPinned = false;
  private colorScheme: 'light' | 'dark' = 'light';

  setColorScheme(scheme: 'light' | 'dark'): void {
    this.colorScheme = scheme;
  }

  private getWindowBackgroundColor(): string {
    return this.colorScheme === 'light' ? '#edf4fc' : '#0a0f24';
  }

  setQuitting(quitting: boolean): void {
    this.isQuitting = quitting;
    if (quitting) {
      this.clearPopoverDisposeTimer();
    }
  }

  setPopoverPinned(pinned: boolean): void {
    this.popoverPinned = pinned;
  }

  hasMainWindow(): boolean {
    return Boolean(this.mainWin && !this.mainWin.isDestroyed());
  }

  hasPopoverWindow(): boolean {
    return Boolean(this.popoverWin && !this.popoverWin.isDestroyed());
  }

  hasOverlayWindow(): boolean {
    return Boolean(this.overlayWin && !this.overlayWin.isDestroyed());
  }

  private clearPopoverDisposeTimer(): void {
    if (this.popoverIdleTimer) {
      clearTimeout(this.popoverIdleTimer);
      this.popoverIdleTimer = null;
    }
  }

  private schedulePopoverDispose(): void {
    if (this.isQuitting) {
      return;
    }
    this.clearPopoverDisposeTimer();
    this.popoverIdleTimer = setTimeout(() => {
      this.popoverIdleTimer = null;
      if (this.popoverWin && !this.popoverWin.isDestroyed() && !this.popoverWin.isVisible()) {
        this.destroyPopover();
      }
    }, POPOVER_IDLE_DESTROY_MS);
  }

  destroyPopover(): void {
    this.clearPopoverDisposeTimer();
    if (this.popoverWin && !this.popoverWin.isDestroyed()) {
      const target = this.popoverWin;
      this.popoverWin = null;
      target.destroy();
    } else {
      this.popoverWin = null;
    }
  }

  private getPreloadPath(): string {
    return path.join(__dirname, 'preload.cjs');
  }

  private loadRoute(win: BrowserWindow, hashRoute: string): void {
    const devServerUrl = process.env.VITE_DEV_SERVER_URL;
    if (devServerUrl) {
      const normalized = devServerUrl.replace(/\/+$/, '');
      void win.loadURL(`${normalized}/#${hashRoute}`);
      return;
    }
    const indexHtml = path.join(__dirname, '../dist/index.html');
    void win.loadFile(indexHtml, { hash: hashRoute });
  }

  private revealMainWindow(win: BrowserWindow): void {
    if (win.isDestroyed()) {
      return;
    }
    if (win.isMinimized()) {
      win.restore();
    }
    win.show();
    if (typeof win.moveTop === 'function') {
      win.moveTop();
    }
    if (process.platform === 'win32' && typeof win.setAlwaysOnTop === 'function') {
      win.setAlwaysOnTop(true);
      win.focus();
      win.setAlwaysOnTop(false);
    } else {
      win.focus();
    }
  }

  showMainWindow(): BrowserWindow {
    if (this.mainWin && !this.mainWin.isDestroyed()) {
      this.revealMainWindow(this.mainWin);
      return this.mainWin;
    }

    const iconPath = resolveAppIconPath();
    const win = new BrowserWindow({
      width: 920,
      height: 680,
      minWidth: 380,
      minHeight: 540,
      frame: false,
      resizable: true,
      maximizable: true,
      minimizable: true,
      backgroundColor: this.getWindowBackgroundColor(),
      title: 'PixelFocus',
      ...(iconPath ? { icon: iconPath } : {}),
      show: false,
      autoHideMenuBar: true,
      webPreferences: {
        preload: this.getPreloadPath(),
        contextIsolation: true,
        nodeIntegration: false,
        backgroundThrottling: true,
      },
    });

    let revealed = false;
    let fallbackTimer: NodeJS.Timeout | null = null;
    const clearFallbackTimer = () => {
      if (fallbackTimer) {
        clearTimeout(fallbackTimer);
        fallbackTimer = null;
      }
    };
    const revealOnce = () => {
      if (revealed) {
        return;
      }
      revealed = true;
      clearFallbackTimer();
      this.revealMainWindow(win);
    };

    win.once('ready-to-show', revealOnce);

    if (typeof win.webContents?.on === 'function') {
      win.webContents.on('did-fail-load', (_event, errorCode, errorDescription, validatedURL) => {
        console.error(
          `[PixelFocus] Main window failed to load (${errorCode}): ${errorDescription} [${validatedURL}]`,
        );
        revealOnce();
      });
    }

    fallbackTimer = setTimeout(revealOnce, MAIN_WINDOW_SHOW_FALLBACK_MS);

    win.on('maximize', () => {
      this.broadcast(IPC_CHANNELS.WINDOW_MAXIMIZED_CHANGED, true);
    });

    win.on('unmaximize', () => {
      this.broadcast(IPC_CHANNELS.WINDOW_MAXIMIZED_CHANGED, false);
    });

    win.on('closed', () => {
      clearFallbackTimer();
      if (this.mainWin === win) {
        this.mainWin = null;
      }
    });

    this.mainWin = win;
    this.loadRoute(win, '/main');
    return win;
  }

  minimizeMainWindow(): void {
    if (this.mainWin && !this.mainWin.isDestroyed()) {
      this.mainWin.minimize();
    }
  }

  toggleMaximizeMainWindow(): boolean {
    if (!this.mainWin || this.mainWin.isDestroyed()) {
      return false;
    }
    if (this.mainWin.isMaximized()) {
      this.mainWin.unmaximize();
      return false;
    }
    this.mainWin.maximize();
    return true;
  }

  closeMainWindow(): void {
    if (this.mainWin && !this.mainWin.isDestroyed()) {
      this.mainWin.close();
    }
  }

  isMainWindowMaximized(): boolean {
    if (!this.mainWin || this.mainWin.isDestroyed()) {
      return false;
    }
    return this.mainWin.isMaximized();
  }

  destroyAllWindows(): void {
    this.clearPopoverDisposeTimer();
    for (const win of [this.mainWin, this.popoverWin, this.overlayWin]) {
      if (win && !win.isDestroyed()) {
        win.destroy();
      }
    }
    this.mainWin = null;
    this.popoverWin = null;
    this.overlayWin = null;
  }

  togglePopover(tray: Tray): void {
    if (this.popoverWin && !this.popoverWin.isDestroyed() && this.popoverWin.isVisible()) {
      this.hidePopover();
      return;
    }
    this.showPopover(tray);
  }

  showPopover(tray: Tray): BrowserWindow {
    this.clearPopoverDisposeTimer();
    const win = this.ensurePopoverWindow();
    this.positionPopoverNearTray(win, tray);
    win.show();
    win.focus();
    return win;
  }

  hidePopover(): void {
    if (this.popoverWin && !this.popoverWin.isDestroyed()) {
      this.popoverWin.hide();
      this.schedulePopoverDispose();
    }
  }

  private ensurePopoverWindow(): BrowserWindow {
    if (this.popoverWin && !this.popoverWin.isDestroyed()) {
      return this.popoverWin;
    }

    const win = new BrowserWindow({
      width: POPOVER_WIDTH,
      height: POPOVER_HEIGHT,
      backgroundColor: this.getWindowBackgroundColor(),
      frame: false,
      resizable: false,
      movable: false,
      skipTaskbar: true,
      alwaysOnTop: true,
      show: false,
      title: 'PixelFocus Мини',
      webPreferences: {
        preload: this.getPreloadPath(),
        contextIsolation: true,
        nodeIntegration: false,
        backgroundThrottling: true,
      },
    });

    win.on('blur', () => {
      if (!this.popoverPinned && !win.isDestroyed()) {
        win.hide();
        this.schedulePopoverDispose();
      }
    });

    win.on('closed', () => {
      this.clearPopoverDisposeTimer();
      if (this.popoverWin === win) {
        this.popoverWin = null;
      }
    });

    this.popoverWin = win;
    this.loadRoute(win, '/popover');
    return win;
  }

  private positionPopoverNearTray(win: BrowserWindow, tray: Tray): void {
    const trayBounds = tray.getBounds();
    const anchorPoint =
      trayBounds.width > 0 || trayBounds.height > 0
        ? {
            x: Math.round(trayBounds.x + trayBounds.width / 2),
            y: Math.round(trayBounds.y + trayBounds.height / 2),
          }
        : screen.getCursorScreenPoint();

    const display = screen.getDisplayNearestPoint(anchorPoint);
    const workArea = display.workArea;
    const margin = 8;
    const targetHeight = Math.min(
      540,
      Math.min(POPOVER_HEIGHT, Math.max(380, workArea.height - 24)),
    );

    let x = anchorPoint.x - Math.round(POPOVER_WIDTH / 2);
    let y =
      trayBounds.height > 0 && trayBounds.y > workArea.y + workArea.height / 2
        ? trayBounds.y - targetHeight - margin
        : workArea.y + workArea.height - targetHeight - margin;

    if (trayBounds.height > 0 && trayBounds.y < workArea.y + 80) {
      y = trayBounds.y + trayBounds.height + margin;
    }

    x = Math.max(
      workArea.x + margin,
      Math.min(x, workArea.x + workArea.width - POPOVER_WIDTH - margin),
    );
    y = Math.max(
      workArea.y + margin,
      Math.min(y, workArea.y + workArea.height - targetHeight - margin),
    );

    win.setResizable(true);
    win.setBounds({
      x: Math.round(x),
      y: Math.round(y),
      width: POPOVER_WIDTH,
      height: targetHeight,
    });
    win.setResizable(false);
  }

  showOverlay(target?: {
    bounds?: WindowBounds | null;
    isMaximized?: boolean;
  }): BrowserWindow {
    const win = this.ensureOverlayWindow();

    let dipBounds: DipRect | null = null;
    if (target?.bounds && target.bounds.width > 0 && target.bounds.height > 0) {
      const physicalRect = roundRect(target.bounds);
      dipBounds =
        process.platform === 'win32'
          ? screen.screenToDipRect(win, physicalRect)
          : physicalRect;
    }

    const display = dipBounds
      ? screen.getDisplayMatching(dipBounds)
      : screen.getDisplayNearestPoint(screen.getCursorScreenPoint());

    const finalBounds = resolveOverlayTargetBounds({
      windowDipBounds: dipBounds,
      isMaximized: target?.isMaximized,
      workArea: display.workArea,
    });

    // Electron на Windows игнорирует setBounds для окна с resizable:false при смене размера
    win.setResizable(true);
    win.setBounds(finalBounds);
    win.setResizable(false);

    win.setAlwaysOnTop(true, 'screen-saver');
    win.moveTop();
    win.show();
    win.focus();
    return win;
  }

  getOwnWindowHwnds(): number[] {
    const hwnds: number[] = [];
    for (const win of [this.mainWin, this.popoverWin, this.overlayWin]) {
      const hwnd = readNativeHwnd(win);
      if (hwnd !== null) {
        hwnds.push(hwnd);
      }
    }
    return hwnds;
  }

  hideOverlay(): void {
    if (this.overlayWin && !this.overlayWin.isDestroyed()) {
      this.overlayWin.hide();
    }
  }

  destroyOverlay(): void {
    if (this.overlayWin && !this.overlayWin.isDestroyed()) {
      const target = this.overlayWin;
      this.overlayWin = null;
      target.destroy();
    } else {
      this.overlayWin = null;
    }
  }

  private ensureOverlayWindow(): BrowserWindow {
    if (this.overlayWin && !this.overlayWin.isDestroyed()) {
      return this.overlayWin;
    }

    const win = new BrowserWindow({
      width: OVERLAY_MIN_WIDTH,
      height: OVERLAY_MIN_HEIGHT,
      transparent: true,
      backgroundColor: '#00000000',
      frame: false,
      resizable: false,
      movable: false,
      skipTaskbar: true,
      alwaysOnTop: true,
      hasShadow: false,
      focusable: true,
      show: false,
      title: 'PixelFocus Напоминание',
      webPreferences: {
        preload: this.getPreloadPath(),
        contextIsolation: true,
        nodeIntegration: false,
        backgroundThrottling: true,
      },
    });

    win.on('closed', () => {
      if (this.overlayWin === win) {
        this.overlayWin = null;
      }
    });

    this.overlayWin = win;
    this.loadRoute(win, '/overlay');
    return win;
  }

  broadcast(channel: string, payload: unknown): void {
    const windows = [this.mainWin, this.popoverWin, this.overlayWin];
    for (const win of windows) {
      if (win && !win.isDestroyed()) {
        win.webContents.send(channel, payload);
      }
    }
  }
}
