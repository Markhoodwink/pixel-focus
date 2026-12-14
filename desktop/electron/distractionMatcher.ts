import { DistractionRule } from '@pixel-focus/shared';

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
  bounds?: WindowBounds | null;
  isMaximized?: boolean;
}

const SELF_PROCESS_NAMES = new Set(['pixelfocus', 'pixelfocus.exe']);

export function isSelfWindow(info: ForegroundWindowInfo): boolean {
  const proc = info.processName.trim().toLowerCase();
  const title = info.windowTitle.trim().toLowerCase();

  if (SELF_PROCESS_NAMES.has(proc)) {
    return true;
  }
  if (title.includes('pixelfocus')) {
    return true;
  }
  return false;
}

export function matchDistractionRule(
  info: ForegroundWindowInfo,
  rules: DistractionRule[],
  snoozedUntilByRule: ReadonlyMap<string, number>,
  nowMs = Date.now(),
): DistractionRule | null {
  if (isSelfWindow(info)) {
    return null;
  }

  const proc = info.processName.trim().toLowerCase();
  const title = info.windowTitle.trim().toLowerCase();

  for (const rule of rules) {
    if (!rule.enabled) {
      continue;
    }
    const pattern = rule.pattern.trim().toLowerCase();
    if (!pattern) {
      continue;
    }

    const snoozedUntil = snoozedUntilByRule.get(rule.id) ?? 0;
    if (snoozedUntil > nowMs) {
      continue;
    }

    if (rule.matchTarget === 'process' && proc.includes(pattern)) {
      return rule;
    }
    if (rule.matchTarget === 'title' && title.includes(pattern)) {
      return rule;
    }
    if (
      rule.matchTarget === 'both' &&
      (proc.includes(pattern) || title.includes(pattern))
    ) {
      return rule;
    }
  }

  return null;
}
