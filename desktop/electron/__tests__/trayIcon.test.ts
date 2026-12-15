import { describe, expect, it, vi } from 'vitest';

vi.mock('electron', () => ({
  nativeImage: {
    createFromBuffer: vi.fn((buf: Buffer) => ({ buf })),
  },
}));

import { formatTrayTooltip, getTrayIcon, renderTrayIconRgba } from '../trayIcon.js';

describe('trayIcon pixel flame & tooltip', () => {
  it('renders distinct 16x16 RGBA sprites for idle, running, paused, and mascot flame colors', () => {
    const idleClassic = renderTrayIconRgba('idle', 'classic');
    const runningClassic = renderTrayIconRgba('running', 'classic');
    const runningIce = renderTrayIconRgba('running', 'ice');
    const runningNeon = renderTrayIconRgba('running', 'neon');
    const pausedClassic = renderTrayIconRgba('paused', 'classic');

    expect(idleClassic).toHaveLength(16 * 16 * 4);
    expect(runningClassic).toHaveLength(16 * 16 * 4);
    expect(Buffer.from(idleClassic).equals(Buffer.from(runningClassic))).toBe(false);
    expect(Buffer.from(runningClassic).equals(Buffer.from(runningIce))).toBe(false);
    expect(Buffer.from(runningClassic).equals(Buffer.from(runningNeon))).toBe(false);
    expect(Buffer.from(idleClassic).equals(Buffer.from(pausedClassic))).toBe(false);

    // Non-empty alpha pixels exist
    const alphaCount = Array.from(runningClassic).filter((_, idx) => idx % 4 === 3 && runningClassic[idx] === 255).length;
    expect(alphaCount).toBeGreaterThan(40);

    // Caching returns same instance for identical state + flameColor
    const img1 = getTrayIcon('running', 'emerald');
    const img2 = getTrayIcon('running', 'emerald');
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
