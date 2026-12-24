import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { toLocalDateKey } from '@pixel-focus/shared';
import type { AppSnapshot, AppUpdateState, PixelFocusBridge } from '../../electron/ipcChannels';
import { App } from '../App';

function createSnapshot(): AppSnapshot {
  const now = new Date();
  const todayKey = toLocalDateKey(now);
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 14, 0).toISOString();
  const end = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 15, 20).toISOString();
  return {
    state: {
      activeSession: null,
      modes: [
        {
          id: 'm-phys',
          name: 'физика — вариант',
          icon: 'target',
          defaultTimerKind: 'timer',
          defaultDurationMinutes: 90,
          workType: 'active',
          physicsSubkind: 'variant',
          order: 0,
          createdAt: start,
          updatedAt: start,
        },
      ],
      sessions: [
        {
          id: 'sess-today',
          modeId: 'm-phys',
          modeName: 'физика — вариант',
          modeIcon: 'target',
          timerKind: 'timer',
          targetDurationSec: 4800,
          elapsedSec: 4800, // 1 ч 20 мин
          status: 'completed',
          startedAt: start,
          endedAt: end,
          resistedDistractions: 0,
          snoozedDistractions: 0,
          hadBrokenDistraction: false,
          workType: 'active',
          isDraft: true,
        },
      ],
      distractionEvents: [],
      customSounds: [],
      dailyWrapUps: {},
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
        dailyWrapUpEnabled: true,
        dailyWrapUpTime: '21:30',
        updatedAt: `${todayKey}T10:00:00.000Z`,
      },
      updatedAt: `${todayKey}T10:00:00.000Z`,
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
    clientId: 'test-wrapup',
    activeAlert: null,
    watcherStatus: { state: 'idle', error: null },
  };
}

function createBridge(
  initial: AppSnapshot,
  dispatchMutation = vi.fn().mockResolvedValue(initial),
): PixelFocusBridge {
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

describe('Daily Wrap-Up UI workflows', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    cleanup();
    window.location.hash = '';
    delete window.pixelFocus;
  });

  it('opens DailyWrapUpModal, displays timer anchor, enforces non-empty off-timer artifact, and dispatches dailyWrapUp:upsert', async () => {
    const snap = createSnapshot();
    const todayKey = toLocalDateKey(new Date());
    const dispatchMock = vi.fn().mockResolvedValue(snap);
    window.pixelFocus = createBridge(snap, dispatchMock);
    window.location.hash = '#/main';

    render(<App />);
    const openButtons = await screen.findAllByRole('button', { name: 'Итоги дня' });
    fireEvent.click(openButtons[0]);

    expect(await screen.findByText(/По таймеру за день:/)).toBeTruthy();
    expect(screen.getByText(/Незаполненных черновиков: 1/)).toBeTruthy();

    const saveBtn = screen.getByRole('button', { name: 'Сохранить итоги дня' }) as HTMLButtonElement;
    expect(saveBtn.disabled).toBe(true);

    // Fill outcome, energy, blocker, main result, next step
    fireEvent.click(screen.getByRole('button', { name: 'План выполнен' }));
    fireEvent.click(screen.getByRole('button', { name: '2 · Норм' }));
    fireEvent.click(screen.getByRole('button', { name: 'Телефон' }));
    fireEvent.change(screen.getByLabelText(/Главный факт дня/), {
      target: { value: 'Разобрал весь вариант Физтех В2' },
    });
    fireEvent.change(screen.getByLabelText(/Первый шаг на завтра/), {
      target: { value: 'Перерешать №4' },
    });
    expect(saveBtn.disabled).toBe(false);

    // Add off-timer entry -> empty artifact MUST block save
    fireEvent.click(screen.getByRole('button', { name: '+ Добавить подход вне таймера' }));
    expect(saveBtn.disabled).toBe(true);
    expect(screen.getByText(/Хранится отдельно от таймера/)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: '30м' }));
    fireEvent.change(screen.getByLabelText('Результат подхода 1'), {
      target: { value: '2 задачи на динамику' },
    });
    expect(saveBtn.disabled).toBe(false);

    fireEvent.click(saveBtn);
    await waitFor(() => {
      expect(dispatchMock).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'dailyWrapUp:upsert',
          payload: expect.objectContaining({
            dateKey: todayKey,
            dayOutcome: 'done',
            energyEvening: 2,
            blockers: ['phone'],
            mainResult: 'Разобрал весь вариант Физтех В2',
            nextDayFirstStep: 'Перерешать №4',
            offTimerEntries: [
              expect.objectContaining({
                modeId: 'm-phys',
                durationMin: 30,
                artifact: '2 задачи на динамику',
              }),
            ],
          }),
        }),
      );
    });
  });

  it('renders Daily Wrap-Up reminder toggle and 21:30 time control in SettingsView', async () => {
    const snap = createSnapshot();
    const dispatchMock = vi.fn().mockResolvedValue(snap);
    window.pixelFocus = createBridge(snap, dispatchMock);
    window.location.hash = '#/main';

    render(<App />);
    fireEvent.click(await screen.findByRole('button', { name: 'Настройки' }));

    const timeInput = screen.getByLabelText('Время напоминания') as HTMLInputElement;
    expect(timeInput.value).toBe('21:30');

    fireEvent.click(screen.getByRole('button', { name: '22:00' }));
    await waitFor(() => {
      expect(dispatchMock).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'settings:update',
          payload: expect.objectContaining({ dailyWrapUpTime: '22:00' }),
        }),
      );
    });
  });
});
