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

  it('switches to StatsView and renders Russian KPI cards & discipline block', () => {
    window.location.hash = '#/main';
    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: 'Статистика' }));
    expect(screen.getByText('Сегодня')).toBeTruthy();
    expect(screen.getByText('За 7 дней')).toBeTruthy();
    expect(screen.getByText('Дисциплина и анти-отвлечения')).toBeTruthy();
    expect(screen.getByText('Календарь активности (12 недель)')).toBeTruthy();
  });

  it('renders OverlayView with three Russian anti-distraction actions', () => {
    const resolveMock = vi.fn().mockResolvedValue(undefined);
    window.pixelFocus = {
      getSnapshot: vi.fn().mockResolvedValue({
        state: {
          activeSession: null,
          modes: [],
          sessions: [],
          distractionEvents: [],
          settings: {
            themeId: 'new-year',
            colorScheme: 'light',
            antiDistractionEnabled: true,
            snoozeMinutes: 5,
            minimizeOnReturn: false,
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

    const backBtn = screen.getByRole('button', { name: 'Вернуться к делу' });
    fireEvent.click(backBtn);
    expect(resolveMock).toHaveBeenCalledWith('resisted');
    expect(screen.getByRole('button', { name: /Ещё 5 мин/i })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Завершить фокус' })).toBeTruthy();
  });
});
