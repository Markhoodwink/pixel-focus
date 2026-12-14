import path from 'node:path';
import { BrowserWindow, screen, type Tray } from 'electron';

export const POPOVER_WIDTH = 340;
export const POPOVER_HEIGHT = 460;
export const OVERLAY_WIDTH = 420;
export const OVERLAY_HEIGHT = 230;

export class WindowManager {
  private mainWin: BrowserWindow | null = null;
  private popoverWin: BrowserWindow | null = null;
  private overlayWin: BrowserWindow | null = null;
  private isQuitting = false;
  private popoverPinned = false;

  setQuitting(quitting: boolean): void {
    this.isQuitting = quitting;
  }

  setPopoverPinned(pinned: boolean): void {
    this.popoverPinned = pinned;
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

  showMainWindow(): BrowserWindow {
    if (this.mainWin && !this.mainWin.isDestroyed()) {
      if (this.mainWin.isMinimized()) {
        this.mainWin.restore();
      }
      this.mainWin.show();
      this.mainWin.focus();
      return this.mainWin;
    }

    const win = new BrowserWindow({
      width: 980,
      height: 680,
      minWidth: 800,
      minHeight: 560,
      title: 'PixelFocus',
      show: false,
      autoHideMenuBar: true,
      webPreferences: {
        preload: this.getPreloadPath(),
        contextIsolation: true,
        nodeIntegration: false,
      },
    });

    win.once('ready-to-show', () => {
      win.show();
      win.focus();
    });

    win.on('close', (event) => {
      if (!this.isQuitting) {
        event.preventDefault();
        win.hide();
      }
    });

    win.on('closed', () => {
      if (this.mainWin === win) {
        this.mainWin = null;
      }
    });

    this.mainWin = win;
    this.loadRoute(win, '/main');
    return win;
  }

  togglePopover(tray: Tray): void {
    if (this.popoverWin && !this.popoverWin.isDestroyed() && this.popoverWin.isVisible()) {
      this.popoverWin.hide();
      return;
    }
    this.showPopover(tray);
  }

  showPopover(tray: Tray): BrowserWindow {
    const win = this.ensurePopoverWindow();
    this.positionPopoverNearTray(win, tray);
    win.show();
    win.focus();
    return win;
  }

  hidePopover(): void {
    if (this.popoverWin && !this.popoverWin.isDestroyed()) {
      this.popoverWin.hide();
    }
  }

  private ensurePopoverWindow(): BrowserWindow {
    if (this.popoverWin && !this.popoverWin.isDestroyed()) {
      return this.popoverWin;
    }

    const win = new BrowserWindow({
      width: POPOVER_WIDTH,
      height: POPOVER_HEIGHT,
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
      },
    });

    win.on('blur', () => {
      if (!this.popoverPinned && !win.isDestroyed()) {
        win.hide();
      }
    });

    win.on('closed', () => {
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

    let x = anchorPoint.x - Math.round(POPOVER_WIDTH / 2);
    let y =
      trayBounds.height > 0 && trayBounds.y > workArea.y + workArea.height / 2
        ? trayBounds.y - POPOVER_HEIGHT - margin
        : workArea.y + workArea.height - POPOVER_HEIGHT - margin;

    if (trayBounds.height > 0 && trayBounds.y < workArea.y + 80) {
      y = trayBounds.y + trayBounds.height + margin;
    }

    x = Math.max(
      workArea.x + margin,
      Math.min(x, workArea.x + workArea.width - POPOVER_WIDTH - margin),
    );
    y = Math.max(
      workArea.y + margin,
      Math.min(y, workArea.y + workArea.height - POPOVER_HEIGHT - margin),
    );

    win.setBounds({
      x: Math.round(x),
      y: Math.round(y),
      width: POPOVER_WIDTH,
      height: POPOVER_HEIGHT,
    });
  }

  showOverlay(): BrowserWindow {
    const win = this.ensureOverlayWindow();
    const cursor = screen.getCursorScreenPoint();
    const display = screen.getDisplayNearestPoint(cursor);
    const workArea = display.workArea;
    const x = Math.round(workArea.x + (workArea.width - OVERLAY_WIDTH) / 2);
    const y = Math.round(workArea.y + 18);

    win.setBounds({ x, y, width: OVERLAY_WIDTH, height: OVERLAY_HEIGHT });
    win.setAlwaysOnTop(true, 'screen-saver');
    win.show();
    win.focus();
    return win;
  }

  hideOverlay(): void {
    if (this.overlayWin && !this.overlayWin.isDestroyed()) {
      this.overlayWin.hide();
    }
  }

  private ensureOverlayWindow(): BrowserWindow {
    if (this.overlayWin && !this.overlayWin.isDestroyed()) {
      return this.overlayWin;
    }

    const win = new BrowserWindow({
      width: OVERLAY_WIDTH,
      height: OVERLAY_HEIGHT,
      frame: false,
      resizable: false,
      skipTaskbar: true,
      alwaysOnTop: true,
      show: false,
      title: 'PixelFocus Напоминание',
      webPreferences: {
        preload: this.getPreloadPath(),
        contextIsolation: true,
        nodeIntegration: false,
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
