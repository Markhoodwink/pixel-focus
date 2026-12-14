import { describe, expect, it } from 'vitest';
import {
  buildForegroundSignature,
  formatMinimizeCommand,
  parseWatcherLine,
  WATCHER_POLL_INTERVAL_MS,
} from '../windowsWatcher.js';

describe('windowsWatcher helpers', () => {
  it('polls every 250ms for near-instant distraction detection', () => {
    expect(WATCHER_POLL_INTERVAL_MS).toBe(250);
  });

  it('formats MINIMIZE command safely for positive integer hwnds', () => {
    expect(formatMinimizeCommand(123456)).toBe('MINIMIZE 123456\n');
    expect(formatMinimizeCommand(42.9)).toBe('MINIMIZE 42\n');
    expect(formatMinimizeCommand(0)).toBeNull();
    expect(formatMinimizeCommand(-10)).toBeNull();
    expect(formatMinimizeCommand(Number.NaN)).toBeNull();
  });

  it('parses watcher JSON lines with processId and DWM/GetWindowRect bounds', () => {
    const valid = parseWatcherLine(
      JSON.stringify({
        processName: 'Telegram',
        windowTitle: 'Telegram Desktop',
        hwnd: 98765,
        processId: 4321,
        isMaximized: false,
        bounds: { x: 100, y: 80, width: 1100, height: 740 },
      }),
    );

    expect(valid).toEqual({
      processName: 'Telegram',
      windowTitle: 'Telegram Desktop',
      hwnd: 98765,
      processId: 4321,
      isMaximized: false,
      bounds: { x: 100, y: 80, width: 1100, height: 740 },
    });

    const invalidBounds = parseWatcherLine(
      JSON.stringify({
        processName: 'chrome',
        windowTitle: 'YouTube',
        hwnd: '555',
        processId: '888',
        isMaximized: true,
        bounds: { x: 0, y: 0, width: 0, height: 400 },
      }),
    );

    expect(invalidBounds).toEqual({
      processName: 'chrome',
      windowTitle: 'YouTube',
      hwnd: 555,
      processId: 888,
      isMaximized: true,
      bounds: null,
    });

    expect(parseWatcherLine('not-json')).toBeNull();
  });

  it('builds distinct signatures when title, hwnd, maximized, or bounds change', () => {
    const base = {
      processName: 'chrome',
      windowTitle: 'Docs',
      hwnd: 10,
      isMaximized: false,
      bounds: { x: 0, y: 0, width: 800, height: 600 },
    };
    const moved = {
      ...base,
      bounds: { x: 20, y: 0, width: 800, height: 600 },
    };
    const maxChanged = {
      ...base,
      isMaximized: true,
    };

    expect(buildForegroundSignature(base)).toBe(buildForegroundSignature({ ...base }));
    expect(buildForegroundSignature(base)).not.toBe(buildForegroundSignature(moved));
    expect(buildForegroundSignature(base)).not.toBe(buildForegroundSignature(maxChanged));
  });
});
