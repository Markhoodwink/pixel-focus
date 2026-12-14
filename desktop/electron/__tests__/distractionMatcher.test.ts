import { describe, expect, it } from 'vitest';
import { DistractionRule } from '@pixel-focus/shared';
import {
  isBrowserProcess,
  isBrowserTabDistraction,
  isSelfWindow,
  matchDistractionRule,
} from '../distractionMatcher.js';

describe('distractionMatcher', () => {
  const rules: DistractionRule[] = [
    { id: 'r-tg', label: 'Telegram', pattern: 'telegram', matchTarget: 'process', enabled: true },
    { id: 'r-yt', label: 'YouTube', pattern: 'youtube', matchTarget: 'title', enabled: true },
    { id: 'r-vk', label: 'ВКонтакте', pattern: 'vk', matchTarget: 'title', enabled: true },
    { id: 'r-off', label: 'Steam', pattern: 'steam', matchTarget: 'process', enabled: false },
  ];

  it('ignores PixelFocus own windows by name, title, PID, or HWND', () => {
    expect(
      isSelfWindow({ processName: 'PixelFocus', windowTitle: 'PixelFocus', hwnd: 1 }),
    ).toBe(true);
    expect(
      isSelfWindow(
        { processName: 'electron', windowTitle: '', hwnd: 2, processId: 5555 },
        { ownPid: 5555 },
      ),
    ).toBe(true);
    expect(
      isSelfWindow(
        { processName: '', windowTitle: '', hwnd: 9009, processId: 0 },
        { ownHwnds: [9009] },
      ),
    ).toBe(true);
    expect(
      matchDistractionRule(
        { processName: 'electron', windowTitle: 'PixelFocus Мини', hwnd: 2 },
        rules,
        new Map(),
      ),
    ).toBeNull();
  });

  it('matches Telegram.exe, Telegram forks, Cyrillic titles, and YouTube in Chrome/Edge/Yandex', () => {
    expect(
      matchDistractionRule(
        { processName: 'Telegram.exe', windowTitle: 'Избранное', hwnd: 21 },
        rules,
        new Map(),
        1000,
      )?.id,
    ).toBe('r-tg');

    expect(
      matchDistractionRule(
        { processName: 'AyuGram.exe', windowTitle: 'AyuGram', hwnd: 22 },
        rules,
        new Map(),
        1000,
      )?.id,
    ).toBe('r-tg');

    expect(
      matchDistractionRule(
        { processName: 'chrome', windowTitle: 'Музыка — YouTube — Google Chrome', hwnd: 23 },
        rules,
        new Map(),
        1000,
      )?.id,
    ).toBe('r-yt');

    expect(
      matchDistractionRule(
        { processName: 'msedge', windowTitle: 'YouTube Shorts - Microsoft Edge', hwnd: 24 },
        rules,
        new Map(),
        1000,
      )?.id,
    ).toBe('r-yt');

    expect(
      matchDistractionRule(
        { processName: 'browser', windowTitle: 'Ютуб — Яндекс Браузер', hwnd: 25 },
        rules,
        new Map(),
        1000,
      )?.id,
    ).toBe('r-yt');

    expect(
      matchDistractionRule(
        { processName: 'chrome', windowTitle: 'Новости — ВКонтакте', hwnd: 26 },
        rules,
        new Map(),
        1000,
      )?.id,
    ).toBe('r-vk');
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

  it('detects browser tabs (firefox, chrome, msedge, browser/Yandex) vs standalone desktop apps', () => {
    const ytRule = rules[1];
    const tgRule = rules[0];

    for (const proc of ['firefox.exe', 'chrome', 'msedge.exe', 'browser', 'opera', 'brave', 'vivaldi', 'arc', 'waterfox', 'zen']) {
      expect(isBrowserProcess(proc)).toBe(true);
      expect(
        isBrowserTabDistraction(
          { processName: proc, windowTitle: 'Музыка — YouTube', hwnd: 100 },
          ytRule,
        ),
      ).toBe(true);
    }

    expect(isBrowserProcess('Telegram.exe')).toBe(false);
    expect(
      isBrowserTabDistraction(
        { processName: 'Telegram.exe', windowTitle: 'Telegram', hwnd: 101 },
        tgRule,
      ),
    ).toBe(false);
  });
});
