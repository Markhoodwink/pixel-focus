import { describe, expect, it, vi } from 'vitest';

vi.mock('electron', () => ({
  nativeImage: {
    createFromBuffer: vi.fn((buf: Buffer) => ({ buf })),
  },
}));

import { formatTrayTooltip, getTrayIcon, renderTrayIconRgba } from '../trayIcon.js';

describe('trayIcon minimalist focus ring & tooltip', () => {
  it('renders distinct anti-aliased 16x16 RGBA rings for idle, running, paused, and themes', () => {
    const idle = renderTrayIconRgba('idle', 'new-year');
    const runningWinter = renderTrayIconRgba('running', 'new-year');
    const runningAurora = renderTrayIconRgba('running', 'midnight-aurora');
    const paused = renderTrayIconRgba('paused', 'new-year');

    expect(idle).toHaveLength(16 * 16 * 4);
    expect(runningWinter).toHaveLength(16 * 16 * 4);
    expect(Buffer.from(idle).equals(Buffer.from(runningWinter))).toBe(false);
    expect(Buffer.from(runningWinter).equals(Buffer.from(runningAurora))).toBe(false);
    expect(Buffer.from(idle).equals(Buffer.from(paused))).toBe(false);

    // Non-empty visible pixels exist
    const alphaCount = Array.from(runningWinter).filter(
      (_, idx) => idx % 4 === 3 && runningWinter[idx] > 128,
    ).length;
    expect(alphaCount).toBeGreaterThan(24);

    // Caching returns same instance for identical state + themeId
    const img1 = getTrayIcon('running', 'tropical-forest');
    const img2 = getTrayIcon('running', 'tropical-forest');
    expect(img1).toBe(img2);
  });

  it('formats zero-load idle tooltip and active session tooltip in Russian', () => {
    expect(formatTrayTooltip(null)).toBe('PixelFocus — Режим покоя (0% нагрузки)');
    const tooltip = formatTrayTooltip(
      {
        id: 's1',
        modeId: 'm1',
        modeName: 'Алгоритмы',
        modeIcon: 'code',
        timerKind: 'timer',
        targetDurationSec: 1500,
        status: 'running',
        startedAt: '2026-12-15T10:00:00.000Z',
        lastResumedAt: '2026-12-15T10:00:00.000Z',
        accumulatedElapsedSec: 0,
        resistedDistractions: 0,
        snoozedDistractions: 0,
      },
      Date.parse('2026-12-15T10:05:00.000Z'),
    );
    expect(tooltip).toBe('PixelFocus — Фокус: Алгоритмы (20:00)');
  });
});
