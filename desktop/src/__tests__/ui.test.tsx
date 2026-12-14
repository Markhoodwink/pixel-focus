import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { App } from '../App';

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

  it('renders empty state welcoming card and lets user create a custom mode and start timer', async () => {
    window.location.hash = '#/main';
    render(<App />);

    expect(screen.getByText('Добро пожаловать в PixelFocus!')).toBeTruthy();
    expect(screen.getByText('Сегодняшний прогресс и быстрый старт')).toBeTruthy();
    const createButtons = screen.getAllByRole('button', { name: '+ Создать режим' });
    fireEvent.click(createButtons[0]);

    const nameInput = screen.getByLabelText('Название режима');
    fireEvent.change(nameInput, { target: { value: 'Алгоритмы' } });

    const submitBtn = screen.getByRole('button', { name: 'Создать режим' });
    fireEvent.click(submitBtn);

    expect(await screen.findByText('Режим: Алгоритмы')).toBeTruthy();
    const startBtn = screen.getByRole('button', { name: 'Запустить фокус-сессию' });
    fireEvent.click(startBtn);

    expect(await screen.findByText('Идёт фокус')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Пауза' })).toBeTruthy();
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
  });

  it('switches to SettingsView and displays v0.2.1, watcher status, test button, and Russian changelog entry', () => {
    window.location.hash = '#/main';
    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: 'Настройки' }));
    expect(screen.getByText('v0.2.1')).toBeTruthy();
    expect(screen.getByText('Статус наблюдателя:')).toBeTruthy();
    expect(screen.getByText('Ожидание фокуса')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Проверить шторку' })).toBeTruthy();
    expect(
      screen.getByText(/Версия 0\.2\.1 \(2026-12-14\) — Исправление блокировки Telegram и YouTube на Windows/),
    ).toBeTruthy();
  });

  it('renders OverlayView with active mode, live timer, and three Russian anti-distraction actions', async () => {
    const resolveMock = vi.fn().mockResolvedValue(undefined);
    window.pixelFocus = {
      getSnapshot: vi.fn().mockResolvedValue({
        state: {
          activeSession: {
            id: 's1',
            modeId: 'm1',
            modeName: 'Матан',
            modeIcon: 'book',
            timerKind: 'timer',
            targetDurationSec: 1500,
            status: 'running',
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
            themeId: 'new-year',
            colorScheme: 'light',
            antiDistractionEnabled: true,
            snoozeMinutes: 5,
            minimizeOnReturn: true,
            distractionRules: [],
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
        syncStatus: 'disconnected',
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
          snoozeMinutes: 5,
        },
        watcherStatus: {
          state: 'active',
          error: null,
        },
      }),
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
    expect(screen.getByLabelText('Таймер фокуса')).toBeTruthy();
    const backBtn = screen.getByRole('button', { name: 'Вернуться к делу' });
    fireEvent.click(backBtn);
    expect(resolveMock).toHaveBeenCalledWith('resisted');
    expect(screen.getByRole('button', { name: /Ещё 5 мин/i })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Завершить фокус' })).toBeTruthy();
  });
});
