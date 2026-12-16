import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { App } from '../App';
import { drawPixelFlame } from '../components/mascot/flameSprites';
import { drawSmoothFlame } from '../components/mascot/smoothFlameRenderer';
import { SmoothNewYearScene } from '../components/scenes/SmoothNewYearScene';

function createMockSnapshot(treats = 0) {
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
      settings: {
        themeId: 'new-year' as const,
        colorScheme: 'light' as const,
        interfaceStyle: 'glass' as const,
        dailyGoalMinutes: 120,
        ambientSound: 'off' as const,
        ambientVolume: 0.35,
        antiDistractionEnabled: true,
        snoozeMinutes: 5,
        minimizeOnReturn: true,
        distractionRules: [],
        updatedAt: '2026-12-14T10:00:00.000Z',
      },
      mascot: {
        name: 'Искорка',
        flameColor: 'classic' as const,
        accessory: 'none' as const,
        treats,
        totalFeeds: 0,
        lastFedAt: null,
        totalXp: 0,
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

describe('PixelFocus Desktop UI', () => {
  beforeEach(() => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    cleanup();
    window.location.hash = '';
    delete window.pixelFocus;
  });

  it('renders hero timer and Bento widgets even with 0 modes, lets user create a mode and start timer', async () => {
    window.location.hash = '#/main';
    render(<App />);

    expect(screen.getByText('25:00')).toBeTruthy();
    expect(screen.getByText('Готов к фокусу')).toBeTruthy();
    expect(screen.getByText('Создайте свой первый режим для фокуса')).toBeTruthy();
    expect(screen.getByText('Активность (7 дн.)')).toBeTruthy();
    expect(screen.getByText('Дисциплина')).toBeTruthy();
    expect(screen.getByText('Фокус сегодня')).toBeTruthy();
    expect(screen.getByText('Серия дней')).toBeTruthy();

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

  it('preserves pixel retro mode layout and controls when style is set to pixel', async () => {
    window.location.hash = '#/main';
    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: 'Переключить на пиксельный стиль' }));
    expect(document.documentElement.dataset.style).toBe('pixel');
    expect(screen.getByText('Добро пожаловать в PixelFocus!')).toBeTruthy();
    expect(screen.getByText('Сегодняшний прогресс и быстрый старт')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: '+ Создать режим' }));
    fireEvent.change(screen.getByLabelText('Название режима'), { target: { value: 'Чтение' } });
    fireEvent.click(screen.getByRole('button', { name: 'Создать режим' }));

    expect(await screen.findByText('Режим: Чтение')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Запустить фокус-сессию' })).toBeTruthy();
  });

  it('switches to StatsView and renders Russian KPI cards without font-digits on Russian labels/values', () => {
    window.location.hash = '#/main';
    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: 'Статистика' }));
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
    expect(screen.getByText('Первая искра')).toBeTruthy();
    expect(screen.getByText('История сессий')).toBeTruthy();
  });

  it('switches to SettingsView, displays v0.5.2, watcher status, light/dark, aurora theme, & style toggles', () => {
    window.location.hash = '#/main';
    render(<App />);

    expect(document.documentElement.dataset.style).toBe('glass');
    expect(document.documentElement.dataset.scheme).toBe('light');

    fireEvent.click(screen.getByRole('button', { name: 'Включить тёмную тему' }));
    expect(document.documentElement.dataset.scheme).toBe('dark');
    fireEvent.click(screen.getByRole('button', { name: 'Включить светлую тему' }));
    expect(document.documentElement.dataset.scheme).toBe('light');

    fireEvent.click(screen.getByRole('button', { name: 'Настройки' }));
    expect(screen.getByText('v0.5.2')).toBeTruthy();
    expect(screen.getByText('Стиль интерфейса')).toBeTruthy();
    expect(screen.getByText('Статус наблюдателя:')).toBeTruthy();
    expect(screen.getByText('Ожидание фокуса')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Проверить шторку' })).toBeTruthy();
    expect(
      screen.getByText(/Режим разработки: автозапуск с Windows активируется автоматически/),
    ).toBeTruthy();
    expect(
      screen.getByText(/Версия 0\.5\.2 \(2026-12-16\)/),
    ).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Северное сияние/i }));
    expect(document.documentElement.dataset.theme).toBe('midnight-aurora');

    fireEvent.click(screen.getByRole('button', { name: /Пиксельный \(Ретро\)/i }));
    expect(document.documentElement.dataset.style).toBe('pixel');
    fireEvent.click(screen.getByRole('button', { name: 'Настройки' }));
    fireEvent.click(screen.getByRole('button', { name: /Стекло \(Glassmorphism\)/i }));
    expect(document.documentElement.dataset.style).toBe('glass');
  });

  it('allows selecting ambient sound and saving a session completion note', async () => {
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

    window.pixelFocus = {
      getSnapshot: vi.fn().mockResolvedValue(initial),
      dispatchMutation: dispatchMock,
      updateLocalConfig: vi.fn(),
      syncNow: vi.fn(),
      windowAction: vi.fn(),
      resolveDistraction: vi.fn(),
      onSnapshotUpdated: () => () => undefined,
      onDistractionAlert: () => () => undefined,
    };

    window.location.hash = '#/main';
    render(<App />);

    fireEvent.click(await screen.findByRole('button', { name: 'Дождь' }));
    expect(dispatchMock).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'settings:update',
        payload: expect.objectContaining({ ambientSound: 'rain' }),
      }),
    );

    fireEvent.click(screen.getByRole('button', { name: 'Завершить' }));
    const noteInput = await screen.findByLabelText(/Заметка к сессии/i);
    fireEvent.change(noteInput, { target: { value: 'Решил 8 задач по физике' } });
    fireEvent.click(screen.getByRole('button', { name: 'Сохранить' }));

    expect(dispatchMock).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'session:finish',
        payload: expect.objectContaining({ note: 'Решил 8 задач по физике' }),
      }),
    );
  });

  it('renders smooth vector flame across all moods and accessories', () => {
    const beginPath = vi.fn();
    const fill = vi.fn();
    const stroke = vi.fn();
    const mockGrad = { addColorStop: vi.fn() };
    const mockCtx = {
      fillStyle: '',
      strokeStyle: '',
      lineWidth: 1,
      lineCap: 'round',
      lineJoin: 'round',
      globalAlpha: 1,
      shadowColor: '',
      shadowBlur: 0,
      font: '',
      save: vi.fn(),
      restore: vi.fn(),
      translate: vi.fn(),
      scale: vi.fn(),
      beginPath,
      closePath: vi.fn(),
      moveTo: vi.fn(),
      lineTo: vi.fn(),
      bezierCurveTo: vi.fn(),
      quadraticCurveTo: vi.fn(),
      arc: vi.fn(),
      ellipse: vi.fn(),
      rect: vi.fn(),
      fill,
      stroke,
      fillRect: vi.fn(),
      fillText: vi.fn(),
      createRadialGradient: vi.fn(() => mockGrad),
      createLinearGradient: vi.fn(() => mockGrad),
    } as unknown as CanvasRenderingContext2D;

    const moods = ['idle', 'focus', 'glaring', 'eating', 'celebrating', 'shivering', 'tickled', 'sleeping', 'paused'] as const;
    const accessories = ['none', 'scarf', 'glasses', 'headphones', 'helmet', 'crown'] as const;

    for (const mood of moods) {
      for (const accessory of accessories) {
        beginPath.mockClear();
        fill.mockClear();
        drawSmoothFlame({
          ctx: mockCtx,
          anchorX: 48,
          anchorY: 86,
          size: 84,
          phase: 1.2,
          stageId: 'solar_spirit',
          heatTier: 'hyperfocus',
          flameColor: 'classic',
          accessory,
          mood,
          microScene: mood === 'focus' ? 'book' : 'none',
          showHalo: true,
          showGroundPool: true,
        });
        expect(beginPath.mock.calls.length).toBeGreaterThan(2);
      }
    }
  });

  it('renders high-contrast outlined pixel flame across moods and accessories', () => {
    const fillRect = vi.fn();
    const mockCtx = {
      fillStyle: '',
      fillRect,
    } as unknown as CanvasRenderingContext2D;

    const moods = ['idle', 'glaring', 'eating', 'tickled', 'sleeping', 'paused'] as const;
    const accessories = ['none', 'scarf', 'glasses', 'headphones', 'helmet', 'crown'] as const;

    for (const mood of moods) {
      for (const accessory of accessories) {
        fillRect.mockClear();
        drawPixelFlame({
          ctx: mockCtx,
          anchorX: 42,
          anchorY: 76,
          scale: 3,
          tick: 4,
          stageId: 'campfire',
          heatTier: 'hyperfocus',
          flameColor: 'classic',
          accessory,
          mood,
          showHalo: true,
          showGroundPool: true,
        });
        expect(fillRect.mock.calls.length).toBeGreaterThan(20);
      }
    }
  });

  it('renders FocusView mascot strip, handles poke/5-click spam/wardrobe rename, and feeds treats', async () => {
    window.location.hash = '#/main';
    render(<App />);

    expect(screen.getByText('Искорка')).toBeTruthy();
    expect(screen.getByText('Искра')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Покормить (0)' })).toBeTruthy();

    // 5 rapid pokes trigger tickle easter egg
    const mascotBtn = screen.getByRole('button', { name: 'Огонёк Искорка' });
    for (let i = 0; i < 5; i += 1) {
      fireEvent.click(mascotBtn);
    }
    expect(
      screen.getByRole('status').textContent,
    ).toMatch(/кликер|список задач|искрами|печенька/i);

    // Open wardrobe, rename mascot, verify locked/unlocked items
    fireEvent.click(screen.getByRole('button', { name: 'Гардероб' }));
    expect(screen.getByRole('dialog', { name: /Гардероб Огонька/i })).toBeTruthy();
    const nameInput = screen.getByLabelText('Имя маскота');
    fireEvent.change(nameInput, { target: { value: 'Уголёк' } });
    fireEvent.click(screen.getByRole('button', { name: 'Сохранить имя' }));
    expect(await screen.findAllByText('Уголёк')).toHaveLength(2);
    expect(screen.getByText(/Открывается: Завершите 3 фокус-сессии/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Закрыть' }));
  });

  it('supports feeding treats in FocusView when treats > 0', async () => {
    const dispatchMock = vi.fn().mockImplementation(async (mut) => ({
      ...createMockSnapshot(),
      state: {
        ...createMockSnapshot().state,
        mascot: {
          name: 'Искорка',
          flameColor: 'classic' as const,
          accessory: 'none' as const,
          treats: mut.type === 'mascot:feed' ? 1 : 2,
          totalFeeds: mut.type === 'mascot:feed' ? 1 : 0,
          lastFedAt: mut.type === 'mascot:feed' ? mut.timestamp : null,
          totalXp: 15,
        },
      },
    }));

    window.pixelFocus = {
      getSnapshot: vi.fn().mockResolvedValue(createMockSnapshot(2)),
      dispatchMutation: dispatchMock,
      updateLocalConfig: vi.fn(),
      syncNow: vi.fn(),
      windowAction: vi.fn(),
      resolveDistraction: vi.fn(),
      onSnapshotUpdated: () => () => undefined,
      onDistractionAlert: () => () => undefined,
    };

    window.location.hash = '#/main';
    render(<App />);
    const feedBtn = await screen.findByRole('button', { name: 'Покормить (2)' });
    fireEvent.click(feedBtn);
    expect(dispatchMock).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'mascot:feed' }),
    );
    expect(await screen.findByRole('button', { name: 'Покормить (1)' })).toBeTruthy();
  });

  it('renders OverlayView for desktop apps with 3 actions and for browser tabs with Закрыть вкладку + Свернуть браузер', async () => {
    const resolveMock = vi.fn().mockResolvedValue(undefined);
    const baseSnapshot = createMockSnapshot(0);

    window.pixelFocus = {
      getSnapshot: vi.fn().mockResolvedValue(baseSnapshot),
      dispatchMutation: vi.fn(),
      updateLocalConfig: vi.fn(),
      syncNow: vi.fn(),
      windowAction: vi.fn(),
      resolveDistraction: resolveMock,
      onSnapshotUpdated: () => () => undefined,
      onDistractionAlert: () => () => undefined,
    };

    window.location.hash = '#/overlay';
    render(<App />);

    expect(await screen.findByText('Матан')).toBeTruthy();
    expect(screen.getByText('Анти-отвлечение')).toBeTruthy();
    expect(screen.getByText('Искорка ворчит:')).toBeTruthy();
    expect(screen.getByLabelText('Таймер фокуса')).toBeTruthy();
    const minAppBtn = screen.getByRole('button', { name: 'Свернуть окно' });
    fireEvent.click(minAppBtn);
    expect(resolveMock).toHaveBeenCalledWith('resisted', 'minimize');
    expect(screen.getByRole('button', { name: /Ещё 5 мин/i })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Завершить фокус' })).toBeTruthy();

    // Browser tab layout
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

  it('keeps smooth scene canvas height strictly bounded under repeated ResizeObserver callbacks', () => {
    const mockGrad = { addColorStop: vi.fn() };
    const mockCtx = {
      fillStyle: '',
      strokeStyle: '',
      lineWidth: 1,
      lineCap: 'round',
      lineJoin: 'round',
      globalAlpha: 1,
      shadowColor: '',
      shadowBlur: 0,
      save: vi.fn(),
      restore: vi.fn(),
      translate: vi.fn(),
      scale: vi.fn(),
      beginPath: vi.fn(),
      closePath: vi.fn(),
      moveTo: vi.fn(),
      lineTo: vi.fn(),
      bezierCurveTo: vi.fn(),
      quadraticCurveTo: vi.fn(),
      arc: vi.fn(),
      ellipse: vi.fn(),
      rect: vi.fn(),
      fill: vi.fn(),
      stroke: vi.fn(),
      fillRect: vi.fn(),
      strokeRect: vi.fn(),
      createRadialGradient: vi.fn(() => mockGrad),
      createLinearGradient: vi.fn(() => mockGrad),
    } as unknown as CanvasRenderingContext2D;

    const getContextSpy = vi
      .spyOn(HTMLCanvasElement.prototype, 'getContext')
      .mockReturnValue(mockCtx);

    const origDpr = window.devicePixelRatio;
    Object.defineProperty(window, 'devicePixelRatio', {
      configurable: true,
      value: 2,
    });

    let capturedCb: ResizeObserverCallback | null = null;
    const origResizeObserver = globalThis.ResizeObserver;
    class MockResizeObserver {
      constructor(cb: ResizeObserverCallback) {
        capturedCb = cb;
      }
      observe = vi.fn();
      unobserve = vi.fn();
      disconnect = vi.fn();
    }
    globalThis.ResizeObserver = MockResizeObserver as unknown as typeof ResizeObserver;

    try {
      const { container } = render(
        <SmoothNewYearScene colorScheme="dark" isActive={false} />,
      );
      const canvas = container.querySelector('canvas') as HTMLCanvasElement;
      const wrapper = canvas.parentElement as HTMLDivElement;

      expect(canvas.className).toContain('absolute');
      expect(canvas.className).toContain('inset-0');
      expect(canvas.className).toContain('block');
      expect(canvas.className).toContain('h-full');
      expect(canvas.className).toContain('w-full');
      expect(wrapper.style.height).toBe('210px');

      let currentHeight = 210;
      Object.defineProperty(wrapper, 'clientWidth', { configurable: true, get: () => 440 });
      Object.defineProperty(wrapper, 'clientHeight', { configurable: true, get: () => currentHeight });
      wrapper.getBoundingClientRect = () =>
        ({
          width: 440,
          height: currentHeight,
          top: 0,
          left: 0,
          bottom: currentHeight,
          right: 440,
          x: 0,
          y: 0,
          toJSON: () => ({}),
        }) as DOMRect;

      expect(capturedCb).not.toBeNull();
      const invokeObserver = (h: number) => {
        currentHeight = h;
        act(() => {
          capturedCb?.([], {} as ResizeObserver);
        });
      };

      invokeObserver(210);
      const callsAfter210 = getContextSpy.mock.calls.length;
      expect(canvas.height).toBe(210 * 2);
      expect(wrapper.style.height).toBe('210px');

      // Identical dimension callbacks must not reallocate canvas
      invokeObserver(210);
      expect(getContextSpy.mock.calls.length).toBe(callsAfter210);

      // Even if a buggy caller reports huge heights, canvas height is strictly clamped <= 320 * dpr
      invokeObserver(420);
      expect(canvas.height).toBe(320 * 2);
      expect(wrapper.style.height).toBe('210px');

      invokeObserver(900);
      expect(canvas.height).toBe(320 * 2);
      expect(wrapper.style.height).toBe('210px');

      invokeObserver(2000);
      expect(canvas.height).toBe(320 * 2);
      expect(wrapper.style.height).toBe('210px');
    } finally {
      globalThis.ResizeObserver = origResizeObserver;
      Object.defineProperty(window, 'devicePixelRatio', {
        configurable: true,
        value: origDpr,
      });
    }
  });
});
