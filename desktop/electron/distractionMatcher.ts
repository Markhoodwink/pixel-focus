import { DistractionRule, matchesMusicWhitelist } from '@pixel-focus/shared';

export interface WindowBounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface ForegroundWindowInfo {
  processName: string;
  windowTitle: string;
  hwnd: number;
  processId?: number;
  bounds?: WindowBounds | null;
  isMaximized?: boolean;
}

export interface SelfWindowContext {
  ownPid?: number;
  ownHwnds?: ReadonlySet<number> | ReadonlyArray<number>;
}

const SELF_PROCESS_NAMES = new Set(['pixelfocus', 'pixelfocus.exe']);

const BROWSER_PROCESS_NAMES = new Set([
  'firefox',
  'chrome',
  'msedge',
  'browser',
  'opera',
  'brave',
  'vivaldi',
  'arc',
  'waterfox',
  'zen',
]);

const PROCESS_ALIASES: Readonly<Record<string, ReadonlyArray<string>>> = {
  telegram: ['telegram', 'ayugram', 'kotatogram'],
};

const TITLE_ALIASES: Readonly<Record<string, ReadonlyArray<string>>> = {
  youtube: ['youtube', 'shorts', 'ютуб'],
  vk: ['vk', 'вконтакте', 'vkontakte'],
  telegram: ['telegram', 'телеграм'],
};

function stripExe(value: string): string {
  const lower = value.trim().toLowerCase();
  return lower.endsWith('.exe') ? lower.slice(0, -4) : lower;
}

export function isBrowserProcess(processName: string): boolean {
  const normalized = stripExe(processName);
  return normalized.length > 0 && BROWSER_PROCESS_NAMES.has(normalized);
}

export function isBrowserTabDistraction(
  info: ForegroundWindowInfo,
  rule: DistractionRule,
): boolean {
  if (!isBrowserProcess(info.processName)) {
    return false;
  }
  const pattern = rule.pattern.trim();
  if (!pattern) {
    return false;
  }
  if (rule.matchTarget === 'title') {
    return matchesTitle(info.windowTitle, pattern);
  }
  if (rule.matchTarget === 'both') {
    return (
      matchesTitle(info.windowTitle, pattern) &&
      !matchesProcess(info.processName, pattern)
    );
  }
  return false;
}

function hasOwnHwnd(
  hwnd: number,
  ownHwnds?: ReadonlySet<number> | ReadonlyArray<number>,
): boolean {
  if (!ownHwnds || hwnd <= 0) {
    return false;
  }
  if (Array.isArray(ownHwnds)) {
    return ownHwnds.includes(hwnd);
  }
  return (ownHwnds as ReadonlySet<number>).has(hwnd);
}

export function isSelfWindow(
  info: ForegroundWindowInfo,
  context?: SelfWindowContext,
): boolean {
  if (
    context?.ownPid &&
    context.ownPid > 0 &&
    typeof info.processId === 'number' &&
    info.processId === context.ownPid
  ) {
    return true;
  }

  if (hasOwnHwnd(info.hwnd, context?.ownHwnds)) {
    return true;
  }

  const proc = info.processName.trim().toLowerCase();
  const title = info.windowTitle.trim().toLowerCase();

  if (SELF_PROCESS_NAMES.has(proc) || stripExe(proc) === 'pixelfocus') {
    return true;
  }
  if (title.includes('pixelfocus')) {
    return true;
  }
  return false;
}

function matchesProcess(procRaw: string, patternRaw: string): boolean {
  const proc = stripExe(procRaw);
  const pattern = stripExe(patternRaw);
  if (!proc || !pattern) {
    return false;
  }
  if (proc.includes(pattern)) {
    return true;
  }
  const aliases = PROCESS_ALIASES[pattern];
  if (aliases) {
    return aliases.some((alias) => proc.includes(alias));
  }
  return false;
}

function matchesTitle(titleRaw: string, patternRaw: string): boolean {
  const title = titleRaw.trim().toLowerCase();
  const pattern = patternRaw.trim().toLowerCase();
  if (!title || !pattern) {
    return false;
  }
  if (title.includes(pattern)) {
    return true;
  }
  const aliases = TITLE_ALIASES[pattern];
  if (aliases) {
    return aliases.some((alias) => title.includes(alias));
  }
  return false;
}

export function matchDistractionRule(
  info: ForegroundWindowInfo,
  rules: DistractionRule[],
  snoozedUntilByRule: ReadonlyMap<string, number>,
  nowMs = Date.now(),
  selfContext?: SelfWindowContext,
  musicWhitelistPatterns?: readonly string[],
): DistractionRule | null {
  if (isSelfWindow(info, selfContext)) {
    return null;
  }

  if (matchesMusicWhitelist(info.windowTitle, musicWhitelistPatterns)) {
    return null;
  }

  for (const rule of rules) {
    if (!rule.enabled) {
      continue;
    }
    const pattern = rule.pattern.trim();
    if (!pattern) {
      continue;
    }

    const snoozedUntil = snoozedUntilByRule.get(rule.id) ?? 0;
    if (snoozedUntil > nowMs) {
      continue;
    }

    if (rule.matchTarget === 'process' && matchesProcess(info.processName, pattern)) {
      return rule;
    }
    if (rule.matchTarget === 'title' && matchesTitle(info.windowTitle, pattern)) {
      return rule;
    }
    if (
      rule.matchTarget === 'both' &&
      (matchesProcess(info.processName, pattern) || matchesTitle(info.windowTitle, pattern))
    ) {
      return rule;
    }
  }

  return null;
}
