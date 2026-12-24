import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { AppSnapshot, AppUpdateState, PixelFocusBridge } from '../../electron/ipcChannels';
import { App } from '../App';

function createMockBridge(
  initial: AppSnapshot,
  overrides: Partial<PixelFocusBridge> = {},
): PixelFocusBridge {
  const defaultUpdateState: AppUpdateState = {
    status: 'dev',
    currentVersion: '1.7.0',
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
    onOpenDailyWrapUp: () => () => undefined,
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
      winterDecorEnabled: true,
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

  it('switches to StatsView and renders AI export card, session explorer, mobile screen time, KPIs and 30 filterable achievements', async () => {
    const writeTextMock = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: writeTextMock },
      configurable: true,
    });

    const snap = createMockSnapshot();
    snap.state.activeSession = null;
    snap.state.modes = [
      {
        id: 'm-phys',
        name: 'Физика',
        icon: 'flask',
        defaultTimerKind: 'timer',
        defaultDurationMinutes: 25,
        order: 0,
        createdAt: '2026-12-19T08:00:00.000Z',
        updatedAt: '2026-12-19T08:00:00.000Z',
      },
    ];
    snap.state.sessions = [
      {
        id: 'exp-morn',
        modeId: 'm-phys',
        modeName: 'Физика',
        modeIcon: 'flask',
        timerKind: 'timer',
        targetDurationSec: 1500,
        elapsedSec: 1500,
        status: 'completed',
        startedAt: new Date(2026, 11, 19, 7, 30, 0).toISOString(),
        endedAt: new Date(2026, 11, 19, 7, 55, 0).toISOString(),
        resistedDistractions: 0,
        snoozedDistractions: 0,
        hadBrokenDistraction: false,
        note: 'Оптика',
      },
      {
        id: 'exp-eve',
        modeId: 'm-phys',
        modeName: 'Физика',
        modeIcon: 'flask',
        timerKind: 'timer',
        targetDurationSec: 1800,
        elapsedSec: 1800,
        status: 'completed',
        startedAt: new Date(2026, 11, 19, 19, 0, 0).toISOString(),
        endedAt: new Date(2026, 11, 19, 19, 30, 0).toISOString(),
        resistedDistractions: 0,
        snoozedDistractions: 0,
        hadBrokenDistraction: false,
      },
    ];
    snap.state.mobileScreenTime = {
      updatedAt: '2026-12-19T14:00:00.000Z',
      dateKey: '2026-12-19',
      todayTotalSec: 7200,
      todayDistractingSec: 2700,
      yesterdayTotalSec: 9000,
      dailyTotals: [
        { dateKey: '2026-12-18', totalSec: 9000, distractingSec: 3000 },
        { dateKey: '2026-12-19', totalSec: 7200, distractingSec: 2700 },
      ],
      topApps: [
        {
          packageName: 'com.zhiliaoapp.musically',
          appName: 'TikTok',
          durationSec: 2700,
          launchCount: 9,
          isDistracting: true,
        },
      ],
    };
    window.pixelFocus = createMockBridge(snap);

    window.location.hash = '#/main';
    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: 'Статистика' }));
    expect(await screen.findByText('Экспорт для ИИ-аудита')).toBeTruthy();
    expect(screen.getByText('Фактические показатели')).toBeTruthy();
    expect(screen.queryByText('Анализ и рекомендации')).toBeNull();
    expect(screen.getAllByRole('button', { name: 'Сегодня' }).length).toBeGreaterThanOrEqual(2);
    expect(screen.getAllByRole('button', { name: '7 дней' }).length).toBeGreaterThanOrEqual(2);
    expect(screen.getByRole('button', { name: 'С последнего экспорта' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Экспорт новых задач для блокнота' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Скопировать для ИИ-аудита' }));
    expect(writeTextMock).toHaveBeenCalledTimes(1);
    expect(await screen.findByText('Скопировано!')).toBeTruthy();

    // Session Explorer card & interactive filtering
    expect(screen.getByText('Счётчик сессий')).toBeTruthy();
    const sessionsLabel = screen.getByText('Сессий');
    expect(sessionsLabel.nextElementSibling?.textContent).toBe('2');
    fireEvent.click(screen.getByRole('button', { name: 'С заметкой' }));
    expect(sessionsLabel.nextElementSibling?.textContent).toBe('1');
    fireEvent.click(screen.getByRole('button', { name: 'Сбросить' }));
    expect(sessionsLabel.nextElementSibling?.textContent).toBe('2');

    // Mobile Screen Time card
    expect(screen.getByText('Экранное время телефона')).toBeTruthy();
    expect(screen.getByText('TikTok')).toBeTruthy();
    expect(screen.getByText('Отвлечение')).toBeTruthy();

    expect(screen.getByText('За 7 дней')).toBeTruthy();
    expect(screen.getByText('Дисциплина и анти-отвлечения')).toBeTruthy();
    expect(screen.getByText('Календарь активности (12 недель)')).toBeTruthy();
    expect(screen.getByText('Достижения')).toBeTruthy();
    expect(screen.getByText(/\d+ из 30/)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Открытые' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'В процессе' })).toBeTruthy();
    expect(screen.getByText('Первый фокус')).toBeTruthy();
    expect(screen.getByText('Ранний старт')).toBeTruthy();
    expect(screen.queryByText('Шеф-повар')).toBeNull();
    expect(screen.getByText('История сессий')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Открытые' }));
    expect(screen.getByText('Первый фокус')).toBeTruthy();
    expect(screen.queryByText('Сотня часов')).toBeNull();
  });

  it('switches to SettingsView, displays v1.7.0, weekday/weekend goals, shield grace/whitelist/snooze cap, and custom sound button', () => {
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
    expect(screen.getByText('v1.7.0')).toBeTruthy();
    expect(screen.getByText('Оформление и палитра')).toBeTruthy();
    expect(screen.getByLabelText('Цель дня в будни в минутах')).toBeTruthy();
    expect(screen.getByLabelText('Цель дня в выходные в минутах')).toBeTruthy();
    expect(screen.getByLabelText('Время напоминания')).toBeTruthy();
    expect(screen.getByLabelText('Буфер старта щита в секундах')).toBeTruthy();
    expect(screen.getByLabelText('Добавить в белый список музыки')).toBeTruthy();
    expect(screen.getByLabelText('Лимит откладывания мессенджеров')).toBeTruthy();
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
    const topicInput = await screen.findByLabelText(/Объект \/ тема/i);
    const saveBtn = screen.getByRole('button', { name: 'Сохранить' }) as HTMLButtonElement;
    expect(saveBtn.disabled).toBe(true);

    fireEvent.click(screen.getByRole('button', { name: '3 · Поток' }));
    fireEvent.change(topicInput, { target: { value: 'Решил 8 задач по физике' } });
    expect(saveBtn.disabled).toBe(false);
    fireEvent.click(saveBtn);

    await waitFor(() => {
      expect(dispatchMock).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'session:finish',
          payload: expect.objectContaining({
            note: 'Решил 8 задач по физике',
            focusQuality: 3,
          }),
        }),
      );
      expect(dispatchMock).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'session:updateReview',
          payload: expect.objectContaining({
            topic: 'Решил 8 задач по физике',
            focusQuality: 3,
            isDraft: false,
          }),
        }),
      );
    });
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

  it('renders OverlayView with music whitelist button on YouTube and hides snooze when messenger limit is reached', async () => {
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
        canMarkAsMusic: true,
      },
    });

    render(<App />);
    const closeTabBtn = await screen.findByRole('button', { name: 'Закрыть вкладку' });
    fireEvent.click(closeTabBtn);
    expect(resolveMock).toHaveBeenCalledWith('resisted', 'close-tab');
    const musicBtn = screen.getByRole('button', { name: 'Это фоновая музыка' });
    fireEvent.click(musicBtn);
    expect(resolveMock).toHaveBeenCalledWith('false_positive_music', undefined);

    // Messenger with snooze cap reached -> hides snooze, keeps only Отбить and Пауза сессии
    cleanup();
    resolveMock.mockClear();
    window.pixelFocus.getSnapshot = vi.fn().mockResolvedValue({
      ...baseSnapshot,
      activeAlert: {
        ...baseSnapshot.activeAlert,
        ruleId: 'r-tg',
        ruleLabel: 'Telegram',
        processName: 'Telegram.exe',
        windowTitle: 'Telegram',
        isBrowserTab: false,
        isMessenger: true,
        canSnooze: false,
      },
    });
    render(<App />);
    expect(await screen.findByRole('button', { name: 'Отбить (закрыть до перерыва)' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Пауза сессии' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Отложить|Ещё 5 мин/i })).toBeNull();
  });

  it('shows break recovery ONLY during break phase and keeps FocusView & Popover free of algorithmic praise banners', async () => {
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

    // 2. FocusView during break: shows BreakRecoveryPanel and NO algorithmic insight banner
    window.location.hash = '#/main';
    render(<App />);
    expect(await screen.findByText('Восстановление')).toBeTruthy();
    expect(screen.queryByText(/Порог усталости достигнут/)).toBeNull();
    expect(screen.getByRole('button', { name: 'Глаза 20-20-20' })).toBeTruthy();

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
      currentVersion: '1.7.0',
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
        currentVersion: '1.7.0',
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
        currentVersion: '1.7.0',
        latestVersion: '1.8.0',
        progressPercent: 100,
      });
    }

    expect(await screen.findByText('Готово обновление v1.8.0')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Перезапустить и обновить' }));
    expect(installMock).toHaveBeenCalledTimes(1);

    // Dismissing hides the strip
    fireEvent.click(screen.getByRole('button', { name: 'Скрыть уведомление об обновлении' }));
    expect(screen.queryByText('Готово обновление v1.8.0')).toBeNull();

    // SettingsView shows update status and action buttons
    fireEvent.click(screen.getByRole('button', { name: 'Настройки' }));
    expect(screen.getByText('Обновление v1.8.0 готово к установке')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Перезапустить и обновить' }));
    expect(installMock).toHaveBeenCalledTimes(2);
    fireEvent.click(screen.getByRole('button', { name: 'Проверить обновления' }));
    expect(checkMock).toHaveBeenCalledTimes(1);
    expect(await screen.findByText(/Установлена последняя версия \(v1\.7\.0\)/)).toBeTruthy();

    // Error state with GitHub fallback releaseUrl renders «Открыть релиз» button
    for (const listener of updateListeners) {
      listener({
        status: 'error',
        currentVersion: '1.7.0',
        latestVersion: '1.8.1',
        releaseUrl: 'https://github.com/Markhoodwink/pixel-focus/releases/tag/v1.8.1',
        errorMessage: 'Доступна версия v1.8.1, но автообновление не сработало. Откройте релиз на GitHub.',
      });
    }
    const openBtn = await screen.findByRole('button', { name: 'Открыть релиз' });
    fireEvent.click(openBtn);
    expect(openReleaseMock).toHaveBeenCalledWith(
      'https://github.com/Markhoodwink/pixel-focus/releases/tag/v1.8.1',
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

  it('dispatches session:startStandaloneBreak from idle quick-start in FocusView and PopoverView and renders active standalone break state', async () => {
    const idleSnap = createMockSnapshot();
    idleSnap.state.activeSession = null;
    idleSnap.state.modes = [
      {
        id: 'm1',
        name: 'Матан',
        icon: 'book',
        defaultTimerKind: 'timer',
        defaultDurationMinutes: 25,
        order: 0,
        createdAt: '2026-12-19T10:00:00.000Z',
        updatedAt: '2026-12-19T10:00:00.000Z',
      },
    ];

    const dispatchMock = vi.fn().mockImplementation(async (mut) => {
      if (mut.type === 'session:startStandaloneBreak') {
        return {
          ...idleSnap,
          state: {
            ...idleSnap.state,
            activeSession: {
              id: mut.payload.sessionId ?? 'sb-1',
              modeId: 'm1',
              modeName: 'Свободный отдых',
              modeIcon: 'book' as const,
              timerKind: 'timer' as const,
              targetDurationSec: mut.payload.durationSec,
              status: 'running' as const,
              startedAt: new Date().toISOString(),
              lastResumedAt: new Date().toISOString(),
              accumulatedElapsedSec: 0,
              resistedDistractions: 0,
              snoozedDistractions: 0,
              protocol: 'stopwatch' as const,
              phase: 'break' as const,
              roundIndex: 0,
              totalRounds: 0,
              phaseTargetSec: mut.payload.durationSec,
              phaseStartedAt: new Date().toISOString(),
              phaseAccumulatedSec: 0,
              isStandaloneBreak: true,
            },
          },
        };
      }
      return idleSnap;
    });

    window.pixelFocus = createMockBridge(idleSnap, { dispatchMutation: dispatchMock });

    window.location.hash = '#/main';
    render(<App />);

    fireEvent.click(await screen.findByRole('button', { name: '10м' }));
    expect(dispatchMock).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'session:startStandaloneBreak',
        payload: expect.objectContaining({ durationSec: 600 }),
      }),
    );

    expect(await screen.findAllByText('Свободный отдых')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Завершить отдых' })).toBeTruthy();

    cleanup();
    dispatchMock.mockClear();
    window.location.hash = '#/popover';
    render(<App />);

    fireEvent.click(await screen.findByRole('button', { name: '15м' }));
    expect(dispatchMock).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'session:startStandaloneBreak',
        payload: expect.objectContaining({ durationSec: 900 }),
      }),
    );
    expect(await screen.findByRole('button', { name: 'Завершить отдых' })).toBeTruthy();
  });

  it('shows inline session note prompt in PopoverView after finishing focus and dispatches session:updateNote', async () => {
    const startSnap = createMockSnapshot();
    startSnap.state.activeSession = {
      ...startSnap.state.activeSession!,
      id: 'pop-fin-1',
      protocol: 'stopwatch',
      timerKind: 'stopwatch',
      targetDurationSec: null,
      accumulatedElapsedSec: 2340,
      status: 'paused',
    };
    startSnap.state.modes = [
      {
        id: 'm1',
        name: 'Физика',
        icon: 'flask',
        defaultTimerKind: 'stopwatch',
        defaultDurationMinutes: 25,
        order: 0,
        createdAt: '2026-12-19T10:00:00.000Z',
        updatedAt: '2026-12-19T10:00:00.000Z',
      },
    ];

    const finishedSnap: AppSnapshot = {
      ...startSnap,
      state: {
        ...startSnap.state,
        activeSession: null,
        sessions: [
          {
            id: 'pop-fin-1',
            modeId: 'm1',
            modeName: 'Физика',
            modeIcon: 'flask',
            timerKind: 'stopwatch',
            targetDurationSec: null,
            elapsedSec: 2340,
            status: 'completed_early',
            startedAt: '2026-12-19T10:00:00.000Z',
            endedAt: '2026-12-19T10:39:00.000Z',
            resistedDistractions: 0,
            snoozedDistractions: 0,
            hadBrokenDistraction: false,
          },
        ],
      },
    };

    const dispatchMock = vi.fn().mockImplementation(async (mut) => {
      if (mut.type === 'session:finish') return finishedSnap;
      if (mut.type === 'session:updateNote') {
        return {
          ...finishedSnap,
          state: {
            ...finishedSnap.state,
            sessions: [{ ...finishedSnap.state.sessions[0], note: mut.payload.note }],
          },
        };
      }
      return startSnap;
    });

    window.pixelFocus = createMockBridge(startSnap, { dispatchMutation: dispatchMock });
    window.location.hash = '#/popover';
    render(<App />);

    fireEvent.click(await screen.findByRole('button', { name: 'Завершить' }));
    const noteInput = await screen.findByPlaceholderText('Тема или следующий шаг…');
    expect(screen.getByText('Итог сессии')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: '2 · Норм' }));
    fireEvent.change(noteInput, { target: { value: 'Решил все задачи из главы 3' } });
    fireEvent.click(screen.getByRole('button', { name: 'Сохранить' }));

    expect(dispatchMock).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'session:updateReview',
        payload: expect.objectContaining({
          sessionId: 'pop-fin-1',
          topic: 'Решил все задачи из главы 3',
          focusQuality: 2,
          isDraft: false,
        }),
      }),
    );
    expect(screen.queryByTestId('popover-session-note-card')).toBeNull();
  });

  it('renders winter decor ONLY for new-year palette when enabled and hides for other palettes or when toggled off', async () => {
    let currentSnap = createMockSnapshot();
    currentSnap.state.activeSession = null;
    currentSnap.localConfig.winterDecorEnabled = true;
    currentSnap.state.settings.themeId = 'new-year';

    const updateLocalConfigMock = vi.fn().mockImplementation(async (patch) => {
      currentSnap = {
        ...currentSnap,
        localConfig: { ...currentSnap.localConfig, ...patch },
      };
      return currentSnap;
    });
    const dispatchMock = vi.fn().mockImplementation(async (mut) => {
      if (mut.type === 'settings:update') {
        currentSnap = {
          ...currentSnap,
          state: {
            ...currentSnap.state,
            settings: { ...currentSnap.state.settings, ...mut.payload },
          },
        };
      }
      return currentSnap;
    });

    window.pixelFocus = createMockBridge(currentSnap, {
      getSnapshot: vi.fn().mockImplementation(async () => currentSnap),
      updateLocalConfig: updateLocalConfigMock,
      dispatchMutation: dispatchMock,
    });

    window.location.hash = '#/main';
    render(<App />);

    // Default new-year + enabled -> snow + cap + garland visible
    expect(await screen.findByTestId('winter-snowfall')).toBeTruthy();
    expect(screen.getByTestId('winter-timer-snow-cap')).toBeTruthy();
    expect(screen.getByTestId('winter-titlebar-garland')).toBeTruthy();

    // Toggle off in SettingsView -> hides winter decor
    fireEvent.click(screen.getByRole('button', { name: 'Настройки' }));
    const toggleLabel = screen.getByText('Зимний декор (снег и снежные кромки)');
    fireEvent.click(toggleLabel);
    expect(updateLocalConfigMock).toHaveBeenCalledWith({ winterDecorEnabled: false });
    await waitFor(() => {
      expect(screen.queryByTestId('winter-snowfall')).toBeNull();
      expect(screen.queryByTestId('winter-titlebar-garland')).toBeNull();
    });

    // Toggle back on, then switch palette to midnight-aurora -> hides winter decor
    fireEvent.click(toggleLabel);
    expect(await screen.findByTestId('winter-snowfall')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Северное сияние/i }));
    await waitFor(() => {
      expect(screen.queryByTestId('winter-snowfall')).toBeNull();
      expect(screen.queryByTestId('winter-titlebar-garland')).toBeNull();
    });
  });
});
