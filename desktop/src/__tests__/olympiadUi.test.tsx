import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { AppSnapshot, AppUpdateState, PixelFocusBridge } from '../../electron/ipcChannels';
import { App } from '../App';

function createBaseSnapshot(): AppSnapshot {
  return {
    state: {
      activeSession: null,
      modes: [
        {
          id: 'm-var',
          name: 'физика — вариант',
          icon: 'target',
          defaultTimerKind: 'timer',
          defaultDurationMinutes: 90,
          defaultProtocol: 'ultradian_90_20',
          workType: 'active',
          physicsSubkind: 'variant',
          perProblemEnabled: true,
          order: 0,
          createdAt: '2026-12-20T10:00:00.000Z',
          updatedAt: '2026-12-20T10:00:00.000Z',
        },
      ],
      sessions: [
        {
          id: 'draft-1',
          modeId: 'm-var',
          modeName: 'физика — вариант',
          modeIcon: 'target',
          timerKind: 'timer',
          targetDurationSec: 5400,
          elapsedSec: 5400,
          status: 'completed',
          startedAt: '2026-12-22T09:00:00.000Z',
          endedAt: '2026-12-22T10:30:00.000Z',
          resistedDistractions: 0,
          snoozedDistractions: 0,
          hadBrokenDistraction: false,
          workType: 'active',
          isDraft: true,
        },
      ],
      distractionEvents: [],
      customSounds: [],
      resolveQueue: [
        {
          id: 'rq-overdue-1',
          sourceSessionId: 'old-1',
          createdAt: '2026-12-01T10:00:00.000Z',
          updatedAt: '2026-12-01T10:00:00.000Z',
          olympiadLabel: 'Физтех 2025 закл · В2',
          problemNumber: '4',
          originalStatus: 'unsolved',
          errorTags: ['sign_transfer'],
          note: 'Потерял знак в законе сохранения',
          dueAt: '2026-12-08T10:00:00.000Z',
          status: 'pending',
          attempts: [],
        },
      ],
      settings: {
        themeId: 'new-year',
        colorScheme: 'light',
        dailyGoalMinutes: 120,
        dailyFatigueMinutes: 360,
        ambientSound: 'off',
        ambientVolume: 0.35,
        antiDistractionEnabled: true,
        snoozeMinutes: 5,
        minimizeOnReturn: true,
        distractionRules: [],
        customBreakIdeas: [],
        updatedAt: '2026-12-22T10:00:00.000Z',
      },
      updatedAt: '2026-12-22T10:30:00.000Z',
    },
    localConfig: {
      serverUrl: 'https://focus.mark-kun.ru',
      syncToken: '',
      autostart: false,
      popoverPinned: false,
      winterDecorEnabled: true,
    },
    syncStatus: 'disconnected',
    syncError: null,
    pendingCount: 0,
    clientId: 'test-client',
    activeAlert: null,
    watcherStatus: { state: 'idle', error: null },
  };
}

function createBridge(initial: AppSnapshot, dispatchMutation = vi.fn().mockResolvedValue(initial)): PixelFocusBridge {
  const upd: AppUpdateState = { status: 'dev', currentVersion: '1.7.0' };
  return {
    getSnapshot: vi.fn().mockResolvedValue(initial),
    dispatchMutation,
    updateLocalConfig: vi.fn().mockResolvedValue(initial),
    syncNow: vi.fn().mockResolvedValue(initial),
    windowAction: vi.fn().mockResolvedValue(undefined),
    resolveDistraction: vi.fn().mockResolvedValue(undefined),
    importCustomSound: vi.fn().mockResolvedValue({ sound: null, snapshot: initial }),
    readCustomSound: vi.fn().mockResolvedValue(null),
    deleteCustomSound: vi.fn().mockResolvedValue(initial),
    renameCustomSound: vi.fn().mockResolvedValue(initial),
    saveExportFile: vi.fn().mockResolvedValue({ saved: true }),
    onSnapshotUpdated: () => () => undefined,
    onDistractionAlert: () => () => undefined,
    getUpdateState: vi.fn().mockResolvedValue(upd),
    checkForUpdates: vi.fn().mockResolvedValue(upd),
    installUpdate: vi.fn().mockResolvedValue(undefined),
    openReleaseUrl: vi.fn().mockResolvedValue(undefined),
    onUpdateStateChanged: () => () => undefined,
    minimizeWindow: vi.fn().mockResolvedValue(undefined),
    toggleMaximizeWindow: vi.fn().mockResolvedValue(true),
    closeWindow: vi.fn().mockResolvedValue(undefined),
    getWindowMaximized: vi.fn().mockResolvedValue(false),
    onWindowMaximizedChanged: () => () => undefined,
    onOpenDailyWrapUp: () => () => undefined,
  };
}

describe('Olympiad Stage 1 UI workflows', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    cleanup();
    window.location.hash = '';
    delete window.pixelFocus;
  });

  it('opens a draft session from RecentSessionsCard, validates required fields, and saves olympiad problems 1-5', async () => {
    const snap = createBaseSnapshot();
    const dispatchMock = vi.fn().mockResolvedValue(snap);
    window.pixelFocus = createBridge(snap, dispatchMock);
    window.location.hash = '#/main';
    render(<App />);

    expect(await screen.findByText('Черновик')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Заполнить' }));

    const saveBtn = (await screen.findByRole('button', { name: 'Сохранить' })) as HTMLButtonElement;
    expect(saveBtn.disabled).toBe(true);

    fireEvent.click(screen.getByRole('button', { name: 'Физтех' }));
    fireEvent.click(screen.getByRole('button', { name: 'По критериям' }));
    fireEvent.click(screen.getByRole('button', { name: '3 · Поток' }));
    expect(saveBtn.disabled).toBe(false);

    fireEvent.click(screen.getByRole('button', { name: '+ Добавить задачи' }));
    fireEvent.click(screen.getByRole('button', { name: '1–5' }));
    expect(screen.getByText('Задачи варианта (5)')).toBeTruthy();

    fireEvent.click(saveBtn);
    await waitFor(() => {
      expect(dispatchMock).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'session:updateReview',
          payload: expect.objectContaining({
            sessionId: 'draft-1',
            checkFormat: 'criteria',
            focusQuality: 3,
            isDraft: false,
          }),
        }),
      );
    });
  });

  it('renders ResolveQueueView overdue >14d badge and dispatches solved_self / failed attempts', async () => {
    const snap = createBaseSnapshot();
    const dispatchMock = vi.fn().mockResolvedValue(snap);
    window.pixelFocus = createBridge(snap, dispatchMock);
    window.location.hash = '#/main';
    render(<App />);

    fireEvent.click(await screen.findByRole('button', { name: 'Перерешивание' }));
    expect(await screen.findByText('Физтех 2025 закл · В2 · №4')).toBeTruthy();
    expect(screen.getByText('Просрочено >14 дн')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Снова не вышло (+7 дн)' }));
    await waitFor(() => {
      expect(dispatchMock).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'resolveQueue:attempt',
          payload: expect.objectContaining({
            itemId: 'rq-overdue-1',
            result: 'failed',
            nextDelayDays: 7,
          }),
        }),
      );
    });

    fireEvent.click(screen.getByRole('button', { name: 'Перерешал сам' }));
    await waitFor(() => {
      expect(dispatchMock).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'resolveQueue:attempt',
          payload: expect.objectContaining({
            itemId: 'rq-overdue-1',
            result: 'solved_self',
          }),
        }),
      );
    });
  });

  it('adds only missing physics templates in ModesView', async () => {
    const snap = createBaseSnapshot();
    const dispatchMock = vi.fn().mockResolvedValue(snap);
    window.pixelFocus = createBridge(snap, dispatchMock);
    window.location.hash = '#/main';
    render(<App />);

    fireEvent.click(await screen.findByRole('button', { name: 'Режимы' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Добавить шаблоны физики' }));

    await waitFor(() => {
      const modeCreates = dispatchMock.mock.calls.filter(([m]) => m.type === 'mode:create');
      expect(modeCreates).toHaveLength(3);
    });
  });
});
