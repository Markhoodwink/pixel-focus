import { describe, expect, it, vi } from 'vitest';

vi.mock('electron', () => ({
  BrowserWindow: vi.fn(),
  screen: {},
}));

import { OVERLAY_MIN_HEIGHT, OVERLAY_MIN_WIDTH, resolveOverlayTargetBounds } from '../windowManager.js';

describe('resolveOverlayTargetBounds', () => {
  const workArea = { x: 0, y: 0, width: 1920, height: 1040 };

  it('covers exact distracting window bounds when sized above minimum and inside workArea', () => {
    const result = resolveOverlayTargetBounds({
      windowDipBounds: { x: 120, y: 80, width: 900, height: 650 },
      isMaximized: false,
      workArea,
    });
    expect(result).toEqual({ x: 120, y: 80, width: 900, height: 650 });
  });

  it('covers half-screen snapped windows accurately with 16px DWM tolerance', () => {
    const result = resolveOverlayTargetBounds({
      windowDipBounds: { x: -4, y: 0, width: 964, height: 1040 },
      isMaximized: false,
      workArea,
    });
    expect(result).toEqual({ x: -4, y: 0, width: 964, height: 1040 });
  });

  it('falls back to full workArea when maximized, small, null, or off-bounds', () => {
    expect(
      resolveOverlayTargetBounds({
        windowDipBounds: { x: 0, y: 0, width: 1920, height: 1040 },
        isMaximized: true,
        workArea,
      }),
    ).toEqual(workArea);

    expect(
      resolveOverlayTargetBounds({
        windowDipBounds: { x: 100, y: 100, width: OVERLAY_MIN_WIDTH - 10, height: 400 },
        isMaximized: false,
        workArea,
      }),
    ).toEqual(workArea);

    expect(
      resolveOverlayTargetBounds({
        windowDipBounds: { x: 100, y: 100, width: 600, height: OVERLAY_MIN_HEIGHT - 1 },
        isMaximized: false,
        workArea,
      }),
    ).toEqual(workArea);

    expect(
      resolveOverlayTargetBounds({
        windowDipBounds: null,
        isMaximized: false,
        workArea,
      }),
    ).toEqual(workArea);

    expect(
      resolveOverlayTargetBounds({
        windowDipBounds: { x: 1500, y: 100, width: 700, height: 500 },
        isMaximized: false,
        workArea,
      }),
    ).toEqual(workArea);
  });
});
