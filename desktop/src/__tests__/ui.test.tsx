import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { AppSnapshot, AppUpdateState, PixelFocusBridge } from '../../electron/ipcChannels';
import { App } from '../App';

function createMockBridge(
  initial: AppSnapshot,
  overrides: Partial<PixelFocusBridge> = {},
): PixelFocusBridge {
  const defaultUpdateState: AppUpdateState = {
    status: 'dev',
    currentVersion: '1.0.3',
  };
  return {
    getSnapshot: vi.fn().mockResolvedValue(initial),
    dispatchMutation: vi.fn().mockResolvedValue(initial),
    updateLocalConfig: vi.fn(),
    syncNow: vi.fn(),
    windowAction: vi.fn(),
    resolveDistraction: vi.fn(),
    importCustomSound: vi.fn().mockResolvedValue({ sound: null, snapshot: initial }),
    readCustomSound: vi.fn().mockResolvedValue(null),
    deleteCustomSound: vi.fn().mockResolvedValue(initial),
    renameCustomSound: vi.fn().mockResolvedValue(initial),
    saveExportFile: vi.fn().mockResolvedValue({ saved: true }),
    onSnapshotUpdated: () => () => undefined,
    onDistractionAlert: () => () => undefined,
    getUpdateState: vi.fn().mockResolvedValue(defaultUpdateState),
    checkForUpdates: vi.fn().mockResolvedValue(defaultUpdateState),
    installUpdate: vi.fn().mockResolvedValue(undefined),
    openReleaseUrl: vi.fn().mockResolvedValue(undefined),
    onUpdateStateChanged: () => () => undefined,
    minimizeWindow: vi.fn().mockResolvedValue(undefined),
    toggleMaximizeWindow: vi.fn().mockResolvedValue(true),
    closeWindow: vi.fn().mockResolvedValue(undefined),
    getWindowMaximized: vi.fn().mockResolvedValue(false),
    onWindowMaximizedChanged: () => () => undefined,
    ...overrides,
  };
}

function createMockSnapshot(): AppSnapshot {
  return {
    state: {
      activeSession: {
        id: 's1',
        modeId: 'm1',
        modeName: 'Матан',
        modeIcon: 'book' as const,
        timerKind: 'timer' as const,
        targetDurationSec: 1500,
        status: 'running' as const,
        startedAt: '2026-12-14T10:00:00.000Z',
        lastResumedAt: '2026-12-14T10:00:00.000Z',
        accumulatedElapsedSec: 0,
        resistedDistractions: 0,
        snoozedDistractions: 0,
      },
      modes: [],
      sessions: [],
      distractionEvents: [],
      customSounds: [],
      settings: {
        themeId: 'new-year' as const,
        colorScheme: 'light' as const,
        dailyGoalMinutes: 120,
        dailyFatigueMinutes: 360,
        ambientSound: 'off' as const,
        ambientVolume: 0.35,
        antiDistractionEnabled: true,
        snoozeMinutes: 5,
        minimizeOnReturn: true,
        distractionRules: [],
        customBreakIdeas: [],
        updatedAt: '2026-12-14T10:00:00.000Z',
      },
      updatedAt: '2026-12-14T10:00:00.000Z',
    },
    localConfig: {
      serverUrl: 'https://focus.mark-kun.ru',
      syncToken: '',
      autostart: false,
      popoverPinned: false,
    },
    syncStatus: 'disconnected' as const,
    syncError: null,
    pendingCount: 0,
    clientId: 'test',
    activeAlert: {
      sessionId: 's1',
      modeName: 'Матан',
      ruleId: 'r1',
      ruleLabel: 'Telegram',
      processName: 'Telegram.exe',
      windowTitle: 'Telegram',
      hwnd: 123,
      isBrowserTab: false,
      snoozeMinutes: 5,
    },
    watcherStatus: {
      state: 'active' as const,
      error: null,
    },
  };
}

describe('PixelFocus Desktop Pure Glassmorphism UI', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    cleanup();
    window.location.hash = '';
    delete window.pixelFocus;
  });

  it('renders pure Glassmorphism Bento FocusView without mascot, lets user create a mode and start timer', async () => {
    window.location.hash = '#/main';
    render(<App />);

    expect(screen.getByText('25:00')).toBeTruthy();
    expect(screen.getByText('Готов к фокусу')).toBeTruthy();
    expect(screen.getByText('Ваши режимы')).toBeTruthy();
    expect(screen.getByText('Создайте первый режим для учёбы или работы')).toBeTruthy();
    expect(screen.getByText('Активность (7 дн.)')).toBeTruthy();
    expect(screen.getByText('Дисциплина')).toBeTruthy();
    expect(screen.getByText('Последние сессии')).toBeTruthy();
    expect(screen.getByText('Фокус сегодня')).toBeTruthy();
    expect(screen.getByText('Серия дней')).toBeTruthy();
    expect(screen.getByText('Режим ПК')).toBeTruthy();

    // No mascot or pixel switcher UI remains
    expect(screen.queryByText('Искорка')).toBeNull();
    expect(screen.queryByRole('button', { name: /пиксельный/i })).toBeNull();

    const createButtons = screen.getAllByRole('button', { name: '+ Создать режим' });
    fireEvent.click(createButtons[0]);

    const nameInput = screen.getByLabelText('Название режима');
    fireEvent.change(nameInput, { target: { value: 'Алгоритмы' } });

    const submitBtn = screen.getByRole('button', { name: 'Создать режим' });
    fireEvent.click(submitBtn);

    expect(await screen.findByText('Режим: Алгоритмы')).toBeTruthy();
    const startBtn = screen.getByRole('button', { name: 'Начать фокус' });
    fireEvent.click(startBtn);

    expect(await screen.findByText('Идёт фокус')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Пауза' })).toBeTruthy();
  });

  it('switches to StatsView and renders AI export card, algorithmic insights, KPIs and 12 achievements', async () => {
    const writeTextMock = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: writeTextMock },
      configurable: true,
    });

    window.location.hash = '#/main';
    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: 'Статистика' }));
    expect(screen.getByText('Экспорт для анализа в ИИ')).toBeTruthy();
    expect(screen.getByText('Анализ и рекомендации')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Скопировать отчёт для ИИ' }));
    expect(writeTextMock).toHaveBeenCalledTimes(1);
    expect(await screen.findByText('Скопировано!')).toBeTruthy();

    const todayLabel = screen.getByText('Сегодня');
    expect(todayLabel).toBeTruthy();
    const todayValue = todayLabel.nextElementSibling;
    expect(todayValue?.textContent).toBe('0 сек');
    expect(todayValue?.className).not.toContain('font-digits');

    expect(screen.getByText('За 7 дней')).toBeTruthy();
    expect(screen.getByText('Дисциплина и анти-отвлечения')).toBeTruthy();
    expect(screen.getByText('Календарь активности (12 недель)')).toBeTruthy();
    expect(screen.getByText(/Цель дня: 0 из 120 мин/)).toBeTruthy();
    expect(screen.getByText('Достижения')).toBeTruthy();
    expect(screen.getByText('Первый фокус')).toBeTruthy();
    expect(screen.getByText('В ритме')).toBeTruthy();
    expect(screen.queryByText('Шеф-повар')).toBeNull();
    expect(screen.getByText('История сессий')).toBeTruthy();
  });

  it('switches to SettingsView, displays v1.0.3, recovery settings, signature theme accents, and custom sound button', () => {
    window.location.hash = '#/main';
    render(<App />);

    expect(document.documentElement.dataset.scheme).toBe('light');
    expect(document.documentElement.style.getPropertyValue('--pf-accent')).toBe('#e63946');
    expect(screen.getByRole('button', { name: '+ Добавить звук' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Включить тёмную тему' }));
    expect(document.documentElement.dataset.scheme).toBe('dark');
    fireEvent.click(screen.getByRole('button', { name: 'Включить светлую тему' }));
    expect(document.documentElement.dataset.scheme).toBe('light');

    fireEvent.click(screen.getByRole('button', { name: 'Настройки' }));
    expect(screen.getByText('v1.0.3')).toBeTruthy();
    expect(screen.getByText('Оформление и палитра')).toBeTruthy();
    expect(screen.getByText('Восстановление и порог усталости')).toBeTruthy();
    expect(screen.getByLabelText('Порог усталости за день в минутах')).toBeTruthy();
    expect(screen.getByLabelText('Новая идея для перерыва')).toBeTruthy();
    expect(screen.queryByText('Стиль интерфейса')).toBeNull();
    expect(screen.getByText('Статус наблюдателя:')).toBeTruthy();
    expect(screen.getByText('Ожидание фокуса')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Проверить шторку' })).toBeTruthy();
    expect(
      screen.getByText(/Режим разработки: автозапуск с Windows активируется автоматически/),
    ).toBeTruthy();
    expect(screen.getByText(/Версия 1\.0\.3 \(2026-12-17\)/)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Северное сияние/i }));
    expect(document.documentElement.dataset.theme).toBe('midnight-aurora');
    expect(document.documentElement.style.getPropertyValue('--pf-accent')).toBe('#7c3aed');
  });

  it('allows selecting ambient sound and saving a session completion note with focus quality', async () => {
    const dispatchMock = vi.fn().mockImplementation(async (mut) => {
      const base = createMockSnapshot();
      return {
        ...base,
        state: {
          ...base.state,
          activeSession:
            mut.type === 'session:finish'
              ? null
              : {
                  ...base.state.activeSession!,
                  accumulatedElapsedSec: 1800,
                },
          settings:
            mut.type === 'settings:update'
              ? { ...base.state.settings, ...mut.payload }
              : base.state.settings,
        },
      };
    });

    const initial = createMockSnapshot();
    initial.state.activeSession = {
      ...initial.state.activeSession!,
      accumulatedElapsedSec: 1800,
    };

    window.pixelFocus = createMockBridge(initial, { dispatchMutation: dispatchMock });

    window.location.hash = '#/main';
    render(<App />);

    fireEvent.click(await screen.findByRole('button', { name: 'Дождь' }));
    expect(dispatchMock).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'settings:update',
        payload: expect.objectContaining({ ambientSound: 'rain' }),
      }),
    );

    fireEvent.click(screen.getByRole('button', { name: 'Завершить цикл' }));
    const noteInput = await screen.findByLabelText(/Оценка фокуса и заметка/i);
    fireEvent.click(screen.getByRole('button', { name: 'Глубокий поток' }));
    fireEvent.change(noteInput, { target: { value: 'Решил 8 задач по физике' } });
    fireEvent.click(screen.getByRole('button', { name: 'Сохранить' }));

    expect(dispatchMock).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'session:finish',
        payload: expect.objectContaining({
          note: 'Решил 8 задач по физике',
          focusQuality: 3,
        }),
      }),
    );
  });

  it('renders PopoverView with single-row icon buttons and cycle phase controls without text wrap', async () => {
    const snap = createMockSnapshot();
    snap.state.activeSession = {
      ...snap.state.activeSession!,
      protocol: 'deep_50_10',
      phase: 'awaiting_break',
      roundIndex: 1,
      totalRounds: 3,
      phaseTargetSec: 600,
      status: 'paused' as const,
    };
    window.pixelFocus = createMockBridge(snap);

    window.location.hash = '#/popover';
    render(<App />);

    expect(await screen.findByRole('button', { name: 'Включить фоновый звук' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Закрепить мини-окно поверх окон' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Включить тёмную тему' })).toBeTruthy();
    expect(screen.queryByText('Звук выкл')).toBeNull();
    expect(screen.getByRole('button', { name: 'Начать перерыв (10 мин)' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Дожать +5 мин' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Открыть полностью' })).toBeTruthy();
  });

  it('renders serious OverlayView without mascot for desktop apps and browser tabs', async () => {
    const resolveMock = vi.fn().mockResolvedValue(undefined);
    const baseSnapshot = createMockSnapshot();

    window.pixelFocus = createMockBridge(baseSnapshot, { resolveDistraction: resolveMock });

    window.location.hash = '#/overlay';
    render(<App />);

    expect(await screen.findByText('Матан')).toBeTruthy();
    expect(screen.getByText('Анти-отвлечение')).toBeTruthy();
    expect(screen.getByText('Идёт фокус: «Матан»')).toBeTruthy();
    expect(screen.queryByText(/ворчит/i)).toBeNull();
    expect(screen.getByLabelText('Таймер фокуса')).toBeTruthy();

    const minAppBtn = screen.getByRole('button', { name: 'Свернуть окно' });
    fireEvent.click(minAppBtn);
    expect(resolveMock).toHaveBeenCalledWith('resisted', 'minimize');
    expect(screen.getByRole('button', { name: /Ещё 5 мин/i })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Завершить фокус' })).toBeTruthy();

    cleanup();
    resolveMock.mockClear();
    window.pixelFocus.getSnapshot = vi.fn().mockResolvedValue({
      ...baseSnapshot,
      activeAlert: {
        ...baseSnapshot.activeAlert,
        ruleId: 'r-yt',
        ruleLabel: 'YouTube',
        processName: 'firefox.exe',
        windowTitle: 'YouTube — Mozilla Firefox',
        isBrowserTab: true,
      },
    });

    render(<App />);
    const closeTabBtn = await screen.findByRole('button', { name: 'Закрыть вкладку' });
    fireEvent.click(closeTabBtn);
    expect(resolveMock).toHaveBeenCalledWith('resisted', 'close-tab');

    const minBrowserBtn = screen.getByRole('button', { name: 'Свернуть браузер' });
    fireEvent.click(minBrowserBtn);
    expect(resolveMock).toHaveBeenCalledWith('resisted', 'minimize');
  });

  it('shows break recovery ONLY during break phase, keeps Popover bloat-free, and renders single dismissible insight in FocusView', async () => {
    const snap = createMockSnapshot();
    const now = new Date();
    const sStart = new Date(now.getTime() - 370 * 60_000).toISOString();
    const sEnd = new Date(now.getTime() - 5 * 60_000).toISOString();
    snap.state.sessions = [
      {
        id: 'overwork-1',
        modeId: 'm1',
        modeName: 'Матан',
        modeIcon: 'book',
        timerKind: 'timer',
        targetDurationSec: 22200,
        elapsedSec: 22200,
        status: 'completed',
        startedAt: sStart,
        endedAt: sEnd,
        resistedDistractions: 0,
        snoozedDistractions: 0,
        hadBrokenDistraction: false,
      },
    ];
    snap.state.activeSession = {
      ...snap.state.activeSession!,
      phase: 'break',
      phaseTargetSec: 300,
      phaseStartedAt: now.toISOString(),
      status: 'running',
    };

    window.pixelFocus = createMockBridge(snap);

    // 1. PopoverView during break: shows compact recovery strip, NEVER shows insight banners
    window.location.hash = '#/popover';
    render(<App />);
    expect(await screen.findByRole('button', { name: 'Тихая пауза' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Дыхание' })).toBeTruthy();
    expect(screen.queryByText('Порог усталости достигнут')).toBeNull();

    // Tapping Дыхание replaces dial inline with breathing widget and Назад button
    fireEvent.click(screen.getByRole('button', { name: 'Дыхание' }));
    expect(screen.getByText(/Цикл 1 из 6/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Назад' }));
    expect(screen.getByRole('button', { name: 'Тихая пауза' })).toBeTruthy();

    cleanup();

    // 2. FocusView during break: shows single dismissible insight + BreakRecoveryPanel
    window.location.hash = '#/main';
    render(<App />);
    expect(await screen.findByText(/Порог усталости достигнут/)).toBeTruthy();
    expect(screen.getByText('Восстановление')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Глаза 20-20-20' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Скрыть подсказку' }));
    expect(screen.queryByText(/Порог усталости достигнут/)).toBeNull();

    // 3. FocusView during focus phase: BreakRecoveryPanel is NOT rendered
    cleanup();
    const focusSnap = createMockSnapshot();
    focusSnap.state.activeSession = {
      ...focusSnap.state.activeSession!,
      phase: 'focus',
      status: 'running',
    };
    window.pixelFocus.getSnapshot = vi.fn().mockResolvedValue(focusSnap);
    render(<App />);
    expect(await screen.findByText('Идёт фокус')).toBeTruthy();
    expect(screen.queryByText('Восстановление')).toBeNull();
  });

  it('wires frameless WindowTitleBar buttons, shows downloaded update strip only when ready, and supports Settings update check', async () => {
    const base = createMockSnapshot();
    base.state.activeSession = null;

    const minimizeMock = vi.fn().mockResolvedValue(undefined);
    const toggleMaxMock = vi.fn().mockResolvedValue(true);
    const closeMock = vi.fn().mockResolvedValue(undefined);
    const installMock = vi.fn().mockResolvedValue(undefined);
    const openReleaseMock = vi.fn().mockResolvedValue(undefined);
    const checkMock = vi.fn().mockResolvedValue({
      status: 'up-to-date',
      currentVersion: '1.0.3',
    });

    const updateListeners = new Set<(st: AppUpdateState) => void>();
    window.pixelFocus = createMockBridge(base, {
      minimizeWindow: minimizeMock,
      toggleMaximizeWindow: toggleMaxMock,
      closeWindow: closeMock,
      installUpdate: installMock,
      openReleaseUrl: openReleaseMock,
      checkForUpdates: checkMock,
      getUpdateState: vi.fn().mockResolvedValue({
        status: 'up-to-date',
        currentVersion: '1.0.3',
      }),
      onUpdateStateChanged: (listener) => {
        updateListeners.add(listener);
        return () => {
          updateListeners.delete(listener);
        };
      },
    });

    window.location.hash = '#/main';
    render(<App />);

    // Titlebar window controls
    fireEvent.click(await screen.findByRole('button', { name: 'Свернуть' }));
    expect(minimizeMock).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: 'Развернуть' }));
    expect(toggleMaxMock).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: 'Скрыть в трей' }));
    expect(closeMock).toHaveBeenCalledTimes(1);

    // No update banner when status is up-to-date
    expect(screen.queryByRole('button', { name: 'Перезапустить и обновить' })).toBeNull();

    // Push downloaded update state
    for (const listener of updateListeners) {
      listener({
        status: 'downloaded',
        currentVersion: '1.0.3',
        latestVersion: '1.1.0',
        progressPercent: 100,
      });
    }

    expect(await screen.findByText('Готово обновление v1.1.0')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Перезапустить и обновить' }));
    expect(installMock).toHaveBeenCalledTimes(1);

    // Dismissing hides the strip
    fireEvent.click(screen.getByRole('button', { name: 'Скрыть уведомление об обновлении' }));
    expect(screen.queryByText('Готово обновление v1.1.0')).toBeNull();

    // SettingsView shows update status and action buttons
    fireEvent.click(screen.getByRole('button', { name: 'Настройки' }));
    expect(screen.getByText('Обновление v1.1.0 готово к установке')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Перезапустить и обновить' }));
    expect(installMock).toHaveBeenCalledTimes(2);
    fireEvent.click(screen.getByRole('button', { name: 'Проверить обновления' }));
    expect(checkMock).toHaveBeenCalledTimes(1);
    expect(await screen.findByText(/Установлена последняя версия \(v1\.0\.3\)/)).toBeTruthy();

    // Error state with GitHub fallback releaseUrl renders «Открыть релиз» button
    for (const listener of updateListeners) {
      listener({
        status: 'error',
        currentVersion: '1.0.3',
        latestVersion: '1.0.4',
        releaseUrl: 'https://github.com/Markhoodwink/pixel-focus/releases/tag/v1.0.4',
        errorMessage: 'Доступна версия v1.0.4, но автообновление не сработало. Откройте релиз на GitHub.',
      });
    }
    const openBtn = await screen.findByRole('button', { name: 'Открыть релиз' });
    fireEvent.click(openBtn);
    expect(openReleaseMock).toHaveBeenCalledWith(
      'https://github.com/Markhoodwink/pixel-focus/releases/tag/v1.0.4',
    );
  });

  it('renders unambiguous «На перерыв» and «Завершить цикл» buttons during overtime focus in Main and Popover views', async () => {
    const dispatchMock = vi.fn().mockImplementation(async () => createMockSnapshot());
    const snap = createMockSnapshot();
    snap.state.activeSession = {
      ...snap.state.activeSession!,
      protocol: 'pomodoro_25_5',
      phase: 'focus',
      roundIndex: 1,
      totalRounds: 4,
      targetDurationSec: 1800,
      phaseTargetSec: 1800,
      accumulatedElapsedSec: 1620,
      status: 'paused',
      overtimeAddedSec: 300,
      lastSavedRoundSessionId: 's1',
    };
    window.pixelFocus = createMockBridge(snap, { dispatchMutation: dispatchMock });

    window.location.hash = '#/main';
    render(<App />);

    expect(await screen.findByText('Раунд 1/4 · Доп. время')).toBeTruthy();
    expect(screen.getAllByText('Пауза · Доп. время').length).toBeGreaterThanOrEqual(2);
    const toBreakBtn = screen.getByRole('button', { name: 'На перерыв' });
    expect(toBreakBtn).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Завершить цикл' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Завершить' })).toBeNull();

    fireEvent.click(toBreakBtn);
    expect(dispatchMock).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'session:finishFocusToBreak',
        payload: expect.objectContaining({
          sessionId: 's1',
          elapsedSec: 1620,
        }),
      }),
    );

    cleanup();
    window.location.hash = '#/popover';
    render(<App />);

    expect(await screen.findByRole('button', { name: 'На перерыв' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Далее' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Стоп цикл' })).toBeTruthy();
  });
});
