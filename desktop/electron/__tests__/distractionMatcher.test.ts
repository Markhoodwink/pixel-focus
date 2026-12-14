import { describe, expect, it } from 'vitest';
import { DistractionRule } from '@pixel-focus/shared';
import { isSelfWindow, matchDistractionRule } from '../distractionMatcher.js';

describe('distractionMatcher', () => {
  const rules: DistractionRule[] = [
    { id: 'r-tg', label: 'Telegram', pattern: 'telegram', matchTarget: 'process', enabled: true },
    { id: 'r-yt', label: 'YouTube', pattern: 'youtube', matchTarget: 'title', enabled: true },
    { id: 'r-off', label: 'Steam', pattern: 'steam', matchTarget: 'process', enabled: false },
  ];

  it('ignores PixelFocus own windows', () => {
    expect(
      isSelfWindow({ processName: 'PixelFocus', windowTitle: 'PixelFocus', hwnd: 1 }),
    ).toBe(true);
    expect(
      matchDistractionRule(
        { processName: 'electron', windowTitle: 'PixelFocus Мини', hwnd: 2 },
        rules,
        new Map(),
      ),
    ).toBeNull();
  });

  it('matches process and title case-insensitively and skips disabled or snoozed rules', () => {
    const matchedProc = matchDistractionRule(
      { processName: 'Telegram.exe', windowTitle: 'Чат', hwnd: 10 },
      rules,
      new Map(),
      1000,
    );
    expect(matchedProc?.id).toBe('r-tg');

    const matchedTitle = matchDistractionRule(
      { processName: 'chrome', windowTitle: 'Музыка — YouTube', hwnd: 11 },
      rules,
      new Map(),
      1000,
    );
    expect(matchedTitle?.id).toBe('r-yt');

    const disabledMatch = matchDistractionRule(
      { processName: 'steam', windowTitle: 'Steam', hwnd: 12 },
      rules,
      new Map(),
      1000,
    );
    expect(disabledMatch).toBeNull();

    const snoozedMatch = matchDistractionRule(
      { processName: 'Telegram.exe', windowTitle: 'Чат', hwnd: 10 },
      rules,
      new Map([['r-tg', 5000]]),
      2000,
    );
    expect(snoozedMatch).toBeNull();
  });
});
