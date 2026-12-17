import type { AppUpdateState } from './ipcChannels.js';

export const UPDATER_INITIAL_DELAY_MS = 12_000;
export const UPDATER_PERIODIC_INTERVAL_MS = 6 * 60 * 60 * 1000;
export const GITHUB_FALLBACK_TIMEOUT_MS = 10_000;

export const GITHUB_UPDATER_FEED = {
  provider: 'github' as const,
  owner: 'Markhoodwink',
  repo: 'pixel-focus',
  releaseType: 'release' as const,
};

export const GITHUB_LATEST_RELEASE_API_URL =
  'https://api.github.com/repos/Markhoodwink/pixel-focus/releases/latest';
export const GITHUB_RELEASES_FALLBACK_URL =
  'https://github.com/Markhoodwink/pixel-focus/releases/latest';

export interface AutoUpdaterInfoLike {
  version?: string;
}

export interface AutoUpdaterProgressLike {
  percent?: number;
}

export interface AutoUpdaterFeedOptions {
  provider: 'github';
  owner: string;
  repo: string;
  releaseType?: 'release' | 'prerelease' | 'draft';
}

export interface AutoUpdaterLike {
  autoDownload: boolean;
  autoInstallOnAppQuit: boolean;
  setFeedURL?: (options: AutoUpdaterFeedOptions) => void;
  on(event: 'checking-for-update', listener: () => void): unknown;
  on(event: 'update-available', listener: (info: AutoUpdaterInfoLike) => void): unknown;
  on(event: 'update-not-available', listener: (info: AutoUpdaterInfoLike) => void): unknown;
  on(event: 'download-progress', listener: (progress: AutoUpdaterProgressLike) => void): unknown;
  on(event: 'update-downloaded', listener: (info: AutoUpdaterInfoLike) => void): unknown;
  on(event: 'error', listener: (error: unknown) => void): unknown;
  checkForUpdates(): Promise<unknown>;
  quitAndInstall(isSilent?: boolean, isForceRunAfter?: boolean): void;
}

export interface GitHubReleaseFallbackResult {
  version: string;
  url: string;
}

export type FetchLike = (
  input: string,
  init?: { headers?: Record<string, string>; signal?: AbortSignal },
) => Promise<{
  ok: boolean;
  status: number;
  json(): Promise<unknown>;
}>;

export interface AppUpdaterOptions {
  isPackaged: boolean;
  currentVersion: string;
  onStateChanged?: (state: AppUpdateState) => void;
  onBeforeInstall?: () => void;
  autoUpdaterAdapter?: AutoUpdaterLike;
  loadAutoUpdater?: () => Promise<AutoUpdaterLike>;
  fetchImpl?: FetchLike;
  initialDelayMs?: number;
  periodicIntervalMs?: number;
  fallbackTimeoutMs?: number;
}

export function normalizeVersionTag(raw: string): string {
  return raw.trim().replace(/^v/i, '');
}

export function isNewerSemver(candidate: string, current: string): boolean {
  const parse = (value: string): [number, number, number] | null => {
    const clean = normalizeVersionTag(value).split('-')[0];
    const parts = clean.split('.').map((p) => Number.parseInt(p, 10));
    if (parts.length < 2 || parts.some((n) => !Number.isFinite(n) || n < 0)) {
      return null;
    }
    return [parts[0] ?? 0, parts[1] ?? 0, parts[2] ?? 0];
  };

  const cand = parse(candidate);
  const curr = parse(current);
  if (!cand || !curr) {
    return false;
  }
  for (let i = 0; i < 3; i += 1) {
    if (cand[i] !== curr[i]) {
      return cand[i] > curr[i];
    }
  }
  return false;
}

export function sanitizeReleaseUrl(url?: string | null): string {
  if (
    typeof url === 'string' &&
    url.startsWith('https://github.com/Markhoodwink/pixel-focus/releases')
  ) {
    return url;
  }
  return GITHUB_RELEASES_FALLBACK_URL;
}

export function resolveAutoUpdaterFromModule(mod: unknown): AutoUpdaterLike | null {
  if (!mod || typeof mod !== 'object') {
    return null;
  }
  const record = mod as {
    autoUpdater?: unknown;
    default?: { autoUpdater?: unknown };
  };
  const candidate = record.autoUpdater ?? record.default?.autoUpdater;
  if (
    candidate &&
    typeof candidate === 'object' &&
    typeof (candidate as AutoUpdaterLike).checkForUpdates === 'function' &&
    typeof (candidate as AutoUpdaterLike).on === 'function'
  ) {
    return candidate as AutoUpdaterLike;
  }
  return null;
}

async function defaultLoadAutoUpdater(): Promise<AutoUpdaterLike> {
  const mod = await import('electron-updater');
  const resolved = resolveAutoUpdaterFromModule(mod);
  if (!resolved) {
    throw new Error('Модуль electron-updater не предоставил объект autoUpdater.');
  }
  return resolved;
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
  if (lower.includes('app-update.yml') || lower.includes('electron-updater')) {
    return 'Ошибка конфигурации автообновления. Попробуйте скачать релиз вручную.';
  }
  return 'Не удалось проверить обновления. Попробуйте позже.';
}

/**
 * Coordinates automatic background and manual update checks via electron-updater,
 * with explicit GitHub feed configuration and GitHub Releases API fallback.
 */
export class AppUpdaterController {
  private readonly isPackaged: boolean;
  private readonly currentVersion: string;
  private readonly onStateChanged?: (state: AppUpdateState) => void;
  private readonly onBeforeInstall?: () => void;
  private readonly loadAutoUpdaterFn: () => Promise<AutoUpdaterLike>;
  private readonly fetchImpl?: FetchLike;
  private readonly initialDelayMs: number;
  private readonly periodicIntervalMs: number;
  private readonly fallbackTimeoutMs: number;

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
    this.loadAutoUpdaterFn = options.loadAutoUpdater ?? defaultLoadAutoUpdater;
    this.fetchImpl = options.fetchImpl;
    this.initialDelayMs = options.initialDelayMs ?? UPDATER_INITIAL_DELAY_MS;
    this.periodicIntervalMs = options.periodicIntervalMs ?? UPDATER_PERIODIC_INTERVAL_MS;
    this.fallbackTimeoutMs = options.fallbackTimeoutMs ?? GITHUB_FALLBACK_TIMEOUT_MS;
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

  private async ensureAdapter(): Promise<AutoUpdaterLike> {
    if (!this.adapter) {
      this.adapter = await this.loadAutoUpdaterFn();
    }
    if (!this.adapterAttached) {
      this.attachAdapterListeners(this.adapter);
      this.adapterAttached = true;
    }
    return this.adapter;
  }

  private attachAdapterListeners(adapter: AutoUpdaterLike): void {
    adapter.autoDownload = true;
    adapter.autoInstallOnAppQuit = true;
    if (typeof adapter.setFeedURL === 'function') {
      adapter.setFeedURL(GITHUB_UPDATER_FEED);
    }

    adapter.on('checking-for-update', () => {
      if (this.state.status === 'downloaded' || this.state.status === 'checking') {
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
      // During an active checkForUpdates() call, the catch block handles error + GitHub fallback
      // to avoid emitting a transient error state before fallback enrichment finishes.
      if (this.activeCheckPromise) {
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

  private async fetchLatestGitHubRelease(): Promise<GitHubReleaseFallbackResult | null> {
    const fetchFn: FetchLike | undefined =
      this.fetchImpl ??
      (typeof globalThis.fetch === 'function'
        ? (input, init) => globalThis.fetch(input, init)
        : undefined);
    if (!fetchFn) {
      return null;
    }

    const abortController = new AbortController();
    const timer = setTimeout(() => abortController.abort(), this.fallbackTimeoutMs);
    try {
      const response = await fetchFn(GITHUB_LATEST_RELEASE_API_URL, {
        headers: {
          Accept: 'application/vnd.github+json',
          'User-Agent': `PixelFocus/${this.currentVersion}`,
        },
        signal: abortController.signal,
      });
      if (!response.ok) {
        return null;
      }
      const data = (await response.json()) as {
        tag_name?: unknown;
        html_url?: unknown;
        draft?: unknown;
        prerelease?: unknown;
      };
      if (data?.draft === true || data?.prerelease === true) {
        return null;
      }
      if (typeof data?.tag_name !== 'string' || !data.tag_name.trim()) {
        return null;
      }
      const version = normalizeVersionTag(data.tag_name);
      if (!isNewerSemver(version, this.currentVersion)) {
        return null;
      }
      return {
        version,
        url: sanitizeReleaseUrl(typeof data.html_url === 'string' ? data.html_url : undefined),
      };
    } catch {
      return null;
    } finally {
      clearTimeout(timer);
    }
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

    // Immediately emit 'checking' BEFORE awaiting module loading or network calls
    this.setState({
      status: 'checking',
      currentVersion: this.currentVersion,
      checkedAt: new Date().toISOString(),
    });

    const runCheck = async (): Promise<AppUpdateState> => {
      try {
        const adapter = await this.ensureAdapter();
        await adapter.checkForUpdates();

        if (this.state.status === 'checking') {
          throw new Error('electron-updater не вернул статус проверки обновлений.');
        }
        return this.getState();
      } catch (error) {
        if (this.state.status === 'downloaded') {
          return this.getState();
        }
        const baseMessage = formatUpdaterErrorRu(error);
        const fallbackRelease = await this.fetchLatestGitHubRelease();

        if (!options?.manual) {
          console.info('[PixelFocus Updater] Фоновая проверка не удалась:', baseMessage);
        }

        if (fallbackRelease) {
          return this.setState({
            status: 'error',
            currentVersion: this.currentVersion,
            latestVersion: fallbackRelease.version,
            releaseUrl: fallbackRelease.url,
            errorMessage: `Доступна версия v${fallbackRelease.version}, но автообновление не сработало. Откройте релиз на GitHub.`,
            checkedAt: new Date().toISOString(),
          });
        }

        return this.setState({
          status: 'error',
          currentVersion: this.currentVersion,
          latestVersion: this.state.latestVersion,
          errorMessage: baseMessage,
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
