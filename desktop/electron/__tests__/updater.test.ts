import { EventEmitter } from 'node:events';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { AppUpdateState } from '../ipcChannels.js';
import {
  AppUpdaterController,
  AutoUpdaterLike,
  formatUpdaterErrorRu,
  UPDATER_INITIAL_DELAY_MS,
  UPDATER_PERIODIC_INTERVAL_MS,
} from '../updater.js';

class MockAutoUpdater extends EventEmitter implements AutoUpdaterLike {
  autoDownload = false;
  autoInstallOnAppQuit = false;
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
      currentVersion: '1.0.0',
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

  it('tracks checking -> available -> downloading (deduped) -> downloaded lifecycle and installs cleanly', async () => {
    const adapter = new MockAutoUpdater();
    const states: AppUpdateState[] = [];
    const onBeforeInstall = vi.fn();
    const controller = new AppUpdaterController({
      isPackaged: true,
      currentVersion: '1.0.0',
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
    expect(adapter.autoDownload).toBe(true);
    expect(adapter.autoInstallOnAppQuit).toBe(true);
    expect(finalState).toMatchObject({
      status: 'downloaded',
      currentVersion: '1.0.0',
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

  it('handles up-to-date and friendly Russian network errors', async () => {
    const adapter = new MockAutoUpdater();
    const controller = new AppUpdaterController({
      isPackaged: true,
      currentVersion: '1.0.0',
      autoUpdaterAdapter: adapter,
    });

    adapter.checkForUpdates.mockImplementationOnce(async () => {
      adapter.emit('update-not-available', { version: '1.0.0' });
    });
    const upToDate = await controller.checkForUpdates({ manual: true });
    expect(upToDate).toMatchObject({
      status: 'up-to-date',
      currentVersion: '1.0.0',
      latestVersion: '1.0.0',
    });

    adapter.checkForUpdates.mockRejectedValueOnce(new Error('net::ERR_NAME_NOT_RESOLVED'));
    const errState = await controller.checkForUpdates({ manual: true });
    expect(errState.status).toBe('error');
    expect(errState.errorMessage).toBe('Нет подключения к сети или GitHub недоступен.');
    expect(formatUpdaterErrorRu('404 latest.yml not found')).toBe(
      'Файл релиза ещё не опубликован на GitHub.',
    );
  });

  it('schedules one check 12s after startup and repeats every 6 hours', async () => {
    vi.useFakeTimers();
    const adapter = new MockAutoUpdater();
    adapter.checkForUpdates.mockImplementation(async () => {
      adapter.emit('update-not-available', { version: '1.0.0' });
    });
    const controller = new AppUpdaterController({
      isPackaged: true,
      currentVersion: '1.0.0',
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
