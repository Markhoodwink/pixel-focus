import type { AppUpdateState } from './ipcChannels.js';

export const UPDATER_INITIAL_DELAY_MS = 12_000;
export const UPDATER_PERIODIC_INTERVAL_MS = 6 * 60 * 60 * 1000;

export interface AutoUpdaterInfoLike {
  version?: string;
}

export interface AutoUpdaterProgressLike {
  percent?: number;
}

export interface AutoUpdaterLike {
  autoDownload: boolean;
  autoInstallOnAppQuit: boolean;
  on(event: 'checking-for-update', listener: () => void): unknown;
  on(event: 'update-available', listener: (info: AutoUpdaterInfoLike) => void): unknown;
  on(event: 'update-not-available', listener: (info: AutoUpdaterInfoLike) => void): unknown;
  on(event: 'download-progress', listener: (progress: AutoUpdaterProgressLike) => void): unknown;
  on(event: 'update-downloaded', listener: (info: AutoUpdaterInfoLike) => void): unknown;
  on(event: 'error', listener: (error: unknown) => void): unknown;
  checkForUpdates(): Promise<unknown>;
  quitAndInstall(isSilent?: boolean, isForceRunAfter?: boolean): void;
}

export interface AppUpdaterOptions {
  isPackaged: boolean;
  currentVersion: string;
  onStateChanged?: (state: AppUpdateState) => void;
  onBeforeInstall?: () => void;
  autoUpdaterAdapter?: AutoUpdaterLike;
  initialDelayMs?: number;
  periodicIntervalMs?: number;
}

export function formatUpdaterErrorRu(error: unknown): string {
  const raw =
    error instanceof Error
      ? error.message
      : typeof error === 'string'
        ? error
        : 'Не удалось проверить обновления.';
  const lower = raw.toLowerCase();

  if (
    lower.includes('err_internet_disconnected') ||
    lower.includes('err_name_not_resolved') ||
    lower.includes('enotfound') ||
    lower.includes('econnrefused') ||
    lower.includes('etimedout') ||
    lower.includes('network')
  ) {
    return 'Нет подключения к сети или GitHub недоступен.';
  }
  if (lower.includes('404') || lower.includes('latest.yml')) {
    return 'Файл релиза ещё не опубликован на GitHub.';
  }
  if (lower.includes('403') || lower.includes('rate limit')) {
    return 'Превышен лимит запросов к GitHub, попробуйте позже.';
  }
  return 'Не удалось проверить обновления. Попробуйте позже.';
}

/**
 * Coordinates automatic background and manual update checks via electron-updater.
 */
export class AppUpdaterController {
  private readonly isPackaged: boolean;
  private readonly currentVersion: string;
  private readonly onStateChanged?: (state: AppUpdateState) => void;
  private readonly onBeforeInstall?: () => void;
  private readonly initialDelayMs: number;
  private readonly periodicIntervalMs: number;

  private adapter: AutoUpdaterLike | null = null;
  private adapterAttached = false;
  private state: AppUpdateState;
  private initialTimer: NodeJS.Timeout | null = null;
  private periodicTimer: NodeJS.Timeout | null = null;
  private activeCheckPromise: Promise<AppUpdateState> | null = null;
  private stopped = false;

  constructor(options: AppUpdaterOptions) {
    this.isPackaged = options.isPackaged;
    this.currentVersion = options.currentVersion;
    this.onStateChanged = options.onStateChanged;
    this.onBeforeInstall = options.onBeforeInstall;
    this.adapter = options.autoUpdaterAdapter ?? null;
    this.initialDelayMs = options.initialDelayMs ?? UPDATER_INITIAL_DELAY_MS;
    this.periodicIntervalMs = options.periodicIntervalMs ?? UPDATER_PERIODIC_INTERVAL_MS;
    this.state = {
      status: options.isPackaged ? 'idle' : 'dev',
      currentVersion: options.currentVersion,
    };
  }

  getState(): AppUpdateState {
    return { ...this.state };
  }

  private setState(next: AppUpdateState): AppUpdateState {
    this.state = { ...next };
    this.onStateChanged?.(this.getState());
    return this.getState();
  }

  private async ensureAdapter(): Promise<AutoUpdaterLike | null> {
    if (!this.isPackaged) {
      return null;
    }
    if (!this.adapter) {
      const mod = await import('electron-updater');
      this.adapter = mod.autoUpdater as unknown as AutoUpdaterLike;
    }
    if (!this.adapterAttached && this.adapter) {
      this.attachAdapterListeners(this.adapter);
      this.adapterAttached = true;
    }
    return this.adapter;
  }

  private attachAdapterListeners(adapter: AutoUpdaterLike): void {
    adapter.autoDownload = true;
    adapter.autoInstallOnAppQuit = true;

    adapter.on('checking-for-update', () => {
      if (this.state.status === 'downloaded') {
        return;
      }
      this.setState({
        status: 'checking',
        currentVersion: this.currentVersion,
        checkedAt: new Date().toISOString(),
      });
    });

    adapter.on('update-available', (info) => {
      if (this.state.status === 'downloaded') {
        return;
      }
      this.setState({
        status: 'available',
        currentVersion: this.currentVersion,
        latestVersion: info?.version,
        progressPercent: 0,
        checkedAt: new Date().toISOString(),
      });
    });

    adapter.on('update-not-available', (info) => {
      if (this.state.status === 'downloaded') {
        return;
      }
      this.setState({
        status: 'up-to-date',
        currentVersion: this.currentVersion,
        latestVersion: info?.version ?? this.currentVersion,
        checkedAt: new Date().toISOString(),
      });
    });

    adapter.on('download-progress', (progress) => {
      if (this.state.status === 'downloaded') {
        return;
      }
      const rawPercent = typeof progress?.percent === 'number' ? progress.percent : 0;
      const clamped = Math.max(0, Math.min(100, Math.round(rawPercent)));
      if (this.state.status === 'downloading' && this.state.progressPercent === clamped) {
        return;
      }
      this.setState({
        status: 'downloading',
        currentVersion: this.currentVersion,
        latestVersion: this.state.latestVersion,
        progressPercent: clamped,
        checkedAt: this.state.checkedAt ?? new Date().toISOString(),
      });
    });

    adapter.on('update-downloaded', (info) => {
      this.setState({
        status: 'downloaded',
        currentVersion: this.currentVersion,
        latestVersion: info?.version ?? this.state.latestVersion,
        progressPercent: 100,
        checkedAt: new Date().toISOString(),
      });
    });

    adapter.on('error', (error) => {
      if (this.state.status === 'downloaded') {
        return;
      }
      this.setState({
        status: 'error',
        currentVersion: this.currentVersion,
        latestVersion: this.state.latestVersion,
        errorMessage: formatUpdaterErrorRu(error),
        checkedAt: new Date().toISOString(),
      });
    });
  }

  start(): void {
    if (!this.isPackaged) {
      return;
    }
    this.stopped = false;
    this.stopTimers();

    this.initialTimer = setTimeout(() => {
      this.initialTimer = null;
      if (!this.stopped) {
        void this.checkForUpdates({ manual: false });
      }
    }, this.initialDelayMs);

    this.periodicTimer = setInterval(() => {
      if (!this.stopped) {
        void this.checkForUpdates({ manual: false });
      }
    }, this.periodicIntervalMs);
  }

  stop(): void {
    this.stopped = true;
    this.stopTimers();
  }

  private stopTimers(): void {
    if (this.initialTimer) {
      clearTimeout(this.initialTimer);
      this.initialTimer = null;
    }
    if (this.periodicTimer) {
      clearInterval(this.periodicTimer);
      this.periodicTimer = null;
    }
  }

  async checkForUpdates(options?: { manual?: boolean }): Promise<AppUpdateState> {
    if (!this.isPackaged) {
      return this.setState({
        status: 'dev',
        currentVersion: this.currentVersion,
        checkedAt: new Date().toISOString(),
      });
    }

    if (this.state.status === 'downloaded') {
      return this.getState();
    }

    if (this.activeCheckPromise) {
      return this.activeCheckPromise;
    }

    if (this.state.status === 'checking' || this.state.status === 'downloading') {
      return this.getState();
    }

    const runCheck = async (): Promise<AppUpdateState> => {
      try {
        const adapter = await this.ensureAdapter();
        if (!adapter) {
          return this.getState();
        }
        this.setState({
          status: 'checking',
          currentVersion: this.currentVersion,
          checkedAt: new Date().toISOString(),
        });
        await adapter.checkForUpdates();
        if (this.state.status === 'checking') {
          this.setState({
            status: 'idle',
            currentVersion: this.currentVersion,
            checkedAt: new Date().toISOString(),
          });
        }
        return this.getState();
      } catch (error) {
        if (this.state.status === 'downloaded') {
          return this.getState();
        }
        const message = formatUpdaterErrorRu(error);
        if (!options?.manual) {
          console.info('[PixelFocus Updater] Фоновая проверка не удалась:', message);
        }
        return this.setState({
          status: 'error',
          currentVersion: this.currentVersion,
          latestVersion: this.state.latestVersion,
          errorMessage: message,
          checkedAt: new Date().toISOString(),
        });
      } finally {
        this.activeCheckPromise = null;
      }
    };

    this.activeCheckPromise = runCheck();
    return this.activeCheckPromise;
  }

  installUpdate(): boolean {
    if (!this.isPackaged || this.state.status !== 'downloaded' || !this.adapter) {
      return false;
    }
    this.stop();
    this.onBeforeInstall?.();
    this.adapter.quitAndInstall(false, true);
    return true;
  }
}
