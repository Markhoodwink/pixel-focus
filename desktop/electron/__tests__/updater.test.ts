import { EventEmitter } from 'node:events';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { AppUpdateState } from '../ipcChannels.js';
import {
  AppUpdaterController,
  AutoUpdaterLike,
  formatUpdaterErrorRu,
  GITHUB_RELEASES_FALLBACK_URL,
  GITHUB_UPDATER_FEED,
  isNewerSemver,
  resolveAutoUpdaterFromModule,
  sanitizeReleaseUrl,
  UPDATER_INITIAL_DELAY_MS,
  UPDATER_PERIODIC_INTERVAL_MS,
} from '../updater.js';

class MockAutoUpdater extends EventEmitter implements AutoUpdaterLike {
  autoDownload = false;
  autoInstallOnAppQuit = false;
  setFeedURL = vi.fn();
  checkForUpdates = vi.fn().mockResolvedValue(undefined);
  quitAndInstall = vi.fn();
}

describe('AppUpdaterController', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('stays disabled in dev mode without making network calls', async () => {
    const adapter = new MockAutoUpdater();
    const states: AppUpdateState[] = [];
    const controller = new AppUpdaterController({
      isPackaged: false,
      currentVersion: '1.0.2',
      autoUpdaterAdapter: adapter,
      onStateChanged: (st) => states.push(st),
    });

    expect(controller.getState().status).toBe('dev');
    controller.start();
    const checked = await controller.checkForUpdates({ manual: true });
    expect(checked.status).toBe('dev');
    expect(adapter.checkForUpdates).not.toHaveBeenCalled();
    expect(controller.installUpdate()).toBe(false);
    expect(states[states.length - 1]?.status).toBe('dev');
  });

  it('emits checking synchronously before awaiting adapter loading and configures explicit GitHub feed', async () => {
    const adapter = new MockAutoUpdater();
    const states: AppUpdateState[] = [];
    let resolveLoad!: (value: AutoUpdaterLike) => void;
    const loadPromise = new Promise<AutoUpdaterLike>((resolve) => {
      resolveLoad = resolve;
    });

    const controller = new AppUpdaterController({
      isPackaged: true,
      currentVersion: '1.0.2',
      loadAutoUpdater: () => loadPromise,
      onStateChanged: (st) => states.push(st),
    });

    const checkPromise = controller.checkForUpdates({ manual: true });

    // Even before loadAutoUpdater resolves, state MUST already be 'checking'
    expect(controller.getState().status).toBe('checking');
    expect(states[0]?.status).toBe('checking');

    adapter.checkForUpdates.mockImplementationOnce(async () => {
      adapter.emit('update-not-available', { version: '1.0.2' });
    });
    resolveLoad(adapter);

    const finalState = await checkPromise;
    expect(adapter.setFeedURL).toHaveBeenCalledWith(GITHUB_UPDATER_FEED);
    expect(finalState).toMatchObject({
      status: 'up-to-date',
      currentVersion: '1.0.2',
      latestVersion: '1.0.2',
    });
  });

  it('resolves autoUpdater from both named and default CJS-interop exports', () => {
    const adapter = new MockAutoUpdater();
    expect(resolveAutoUpdaterFromModule({ autoUpdater: adapter })).toBe(adapter);
    expect(resolveAutoUpdaterFromModule({ default: { autoUpdater: adapter } })).toBe(adapter);
    expect(resolveAutoUpdaterFromModule({ default: {} })).toBeNull();
    expect(resolveAutoUpdaterFromModule(null)).toBeNull();
  });

  it('tracks checking -> available -> downloading (deduped) -> downloaded lifecycle and installs cleanly', async () => {
    const adapter = new MockAutoUpdater();
    const states: AppUpdateState[] = [];
    const onBeforeInstall = vi.fn();
    const controller = new AppUpdaterController({
      isPackaged: true,
      currentVersion: '1.0.2',
      autoUpdaterAdapter: adapter,
      onStateChanged: (st) => states.push(st),
      onBeforeInstall,
    });

    adapter.checkForUpdates.mockImplementationOnce(async () => {
      adapter.emit('checking-for-update');
      adapter.emit('update-available', { version: '1.1.0' });
      adapter.emit('download-progress', { percent: 42.4 });
      adapter.emit('download-progress', { percent: 42.2 }); // deduped rounded 42%
      adapter.emit('download-progress', { percent: 88.6 });
      adapter.emit('update-downloaded', { version: '1.1.0' });
    });

    const finalState = await controller.checkForUpdates({ manual: true });
    expect(adapter.checkForUpdates).toHaveBeenCalledTimes(1);
    expect(adapter.setFeedURL).toHaveBeenCalledWith(GITHUB_UPDATER_FEED);
    expect(adapter.autoDownload).toBe(true);
    expect(adapter.autoInstallOnAppQuit).toBe(true);
    expect(finalState).toMatchObject({
      status: 'downloaded',
      currentVersion: '1.0.2',
      latestVersion: '1.1.0',
      progressPercent: 100,
    });

    // Duplicate progress updates were skipped
    const downloadingPercents = states
      .filter((s) => s.status === 'downloading')
      .map((s) => s.progressPercent);
    expect(downloadingPercents).toEqual([42, 89]);

    // Subsequent error must not erase downloaded state
    adapter.emit('error', new Error('ERR_INTERNET_DISCONNECTED'));
    expect(controller.getState().status).toBe('downloaded');

    expect(controller.installUpdate()).toBe(true);
    expect(onBeforeInstall).toHaveBeenCalledTimes(1);
    expect(adapter.quitAndInstall).toHaveBeenCalledWith(false, true);
  });

  it('falls back to GitHub Releases API when electron-updater fails and surfaces releaseUrl for newer versions', async () => {
    const adapter = new MockAutoUpdater();
    adapter.checkForUpdates.mockRejectedValueOnce(new Error('404 latest.yml not found'));

    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        tag_name: 'v1.0.3',
        html_url: 'https://github.com/Markhoodwink/pixel-focus/releases/tag/v1.0.3',
        draft: false,
        prerelease: false,
      }),
    });

    const controller = new AppUpdaterController({
      isPackaged: true,
      currentVersion: '1.0.2',
      autoUpdaterAdapter: adapter,
      fetchImpl: fetchMock,
    });

    const errState = await controller.checkForUpdates({ manual: true });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(errState).toMatchObject({
      status: 'error',
      currentVersion: '1.0.2',
      latestVersion: '1.0.3',
      releaseUrl: 'https://github.com/Markhoodwink/pixel-focus/releases/tag/v1.0.3',
    });
    expect(errState.errorMessage).toContain('v1.0.3');
  });

  it('never silently resets to idle if checkForUpdates resolves without emitting an event', async () => {
    const adapter = new MockAutoUpdater();
    adapter.checkForUpdates.mockResolvedValueOnce(null);

    const fetchMock = vi.fn().mockRejectedValue(new Error('offline'));
    const controller = new AppUpdaterController({
      isPackaged: true,
      currentVersion: '1.0.2',
      autoUpdaterAdapter: adapter,
      fetchImpl: fetchMock,
    });

    const errState = await controller.checkForUpdates({ manual: true });
    expect(errState.status).toBe('error');
    expect(errState.errorMessage).toBeTruthy();
    expect(errState.releaseUrl).toBeUndefined();
  });

  it('handles up-to-date and friendly Russian network errors', async () => {
    const adapter = new MockAutoUpdater();
    const fetchMock = vi.fn().mockRejectedValue(new Error('offline'));
    const controller = new AppUpdaterController({
      isPackaged: true,
      currentVersion: '1.0.2',
      autoUpdaterAdapter: adapter,
      fetchImpl: fetchMock,
    });

    adapter.checkForUpdates.mockImplementationOnce(async () => {
      adapter.emit('update-not-available', { version: '1.0.2' });
    });
    const upToDate = await controller.checkForUpdates({ manual: true });
    expect(upToDate).toMatchObject({
      status: 'up-to-date',
      currentVersion: '1.0.2',
      latestVersion: '1.0.2',
    });

    adapter.checkForUpdates.mockRejectedValueOnce(new Error('net::ERR_NAME_NOT_RESOLVED'));
    const errState = await controller.checkForUpdates({ manual: true });
    expect(errState.status).toBe('error');
    expect(errState.errorMessage).toBe('Нет подключения к сети или GitHub недоступен.');
    expect(formatUpdaterErrorRu('404 latest.yml not found')).toBe(
      'Файл релиза ещё не опубликован на GitHub.',
    );
    expect(isNewerSemver('1.0.3', '1.0.2')).toBe(true);
    expect(isNewerSemver('v1.0.2', '1.0.2')).toBe(false);
    expect(isNewerSemver('1.0.1', '1.0.2')).toBe(false);
    expect(sanitizeReleaseUrl('https://evil.example.com/phish')).toBe(GITHUB_RELEASES_FALLBACK_URL);
  });

  it('schedules one check 12s after startup and repeats every 6 hours', async () => {
    vi.useFakeTimers();
    const adapter = new MockAutoUpdater();
    adapter.checkForUpdates.mockImplementation(async () => {
      adapter.emit('update-not-available', { version: '1.0.2' });
    });
    const controller = new AppUpdaterController({
      isPackaged: true,
      currentVersion: '1.0.2',
      autoUpdaterAdapter: adapter,
    });

    controller.start();
    expect(adapter.checkForUpdates).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(UPDATER_INITIAL_DELAY_MS);
    expect(adapter.checkForUpdates).toHaveBeenCalledTimes(1);

    await vi.advanceTimersByTimeAsync(UPDATER_PERIODIC_INTERVAL_MS);
    expect(adapter.checkForUpdates).toHaveBeenCalledTimes(2);

    controller.stop();
    await vi.advanceTimersByTimeAsync(UPDATER_PERIODIC_INTERVAL_MS);
    expect(adapter.checkForUpdates).toHaveBeenCalledTimes(2);
  });
});
