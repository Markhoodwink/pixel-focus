import {
  MobileScreenTimeAppItem,
  MobileScreenTimeDayTotal,
  MobileScreenTimeSnapshot,
} from './types.js';

const DATE_KEY_RE = /^\d{4}-\d{2}-\d{2}$/;
const MAX_DAY_SEC = 86_400;
const MAX_DAILY_TOTALS = 7;
const MAX_TOP_APPS = 8;
const MAX_APP_NAME_LEN = 80;
const MAX_PKG_NAME_LEN = 160;

function clampSec(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return 0;
  }
  return Math.max(0, Math.min(MAX_DAY_SEC, Math.floor(value)));
}

function clampCount(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return 0;
  }
  return Math.max(0, Math.min(100_000, Math.floor(value)));
}

export function normalizeMobileScreenTime(raw: unknown): MobileScreenTimeSnapshot | null {
  if (!raw || typeof raw !== 'object') {
    return null;
  }
  const rec = raw as Record<string, unknown>;
  if (typeof rec.updatedAt !== 'string' || rec.updatedAt.trim().length === 0) {
    return null;
  }
  if (typeof rec.dateKey !== 'string' || !DATE_KEY_RE.test(rec.dateKey.trim())) {
    return null;
  }

  const dailyTotals: MobileScreenTimeDayTotal[] = [];
  if (Array.isArray(rec.dailyTotals)) {
    for (const item of rec.dailyTotals) {
      if (!item || typeof item !== 'object') continue;
      const d = item as Record<string, unknown>;
      if (typeof d.dateKey !== 'string' || !DATE_KEY_RE.test(d.dateKey.trim())) continue;
      dailyTotals.push({
        dateKey: d.dateKey.trim(),
        totalSec: clampSec(d.totalSec),
        distractingSec: clampSec(d.distractingSec),
      });
      if (dailyTotals.length >= MAX_DAILY_TOTALS) break;
    }
  }

  const topApps: MobileScreenTimeAppItem[] = [];
  if (Array.isArray(rec.topApps)) {
    for (const item of rec.topApps) {
      if (!item || typeof item !== 'object') continue;
      const a = item as Record<string, unknown>;
      if (typeof a.packageName !== 'string') continue;
      const packageName = a.packageName.trim().slice(0, MAX_PKG_NAME_LEN);
      if (!packageName) continue;
      const rawName = typeof a.appName === 'string' ? a.appName.trim() : '';
      const appName = (rawName || packageName).slice(0, MAX_APP_NAME_LEN);
      topApps.push({
        packageName,
        appName,
        durationSec: clampSec(a.durationSec),
        launchCount: clampCount(a.launchCount),
        isDistracting: Boolean(a.isDistracting),
      });
      if (topApps.length >= MAX_TOP_APPS) break;
    }
  }

  const todayTotalSec = clampSec(rec.todayTotalSec);
  const todayDistractingSec = Math.min(todayTotalSec, clampSec(rec.todayDistractingSec));

  return {
    updatedAt: rec.updatedAt.trim(),
    dateKey: rec.dateKey.trim(),
    todayTotalSec,
    todayDistractingSec,
    yesterdayTotalSec: clampSec(rec.yesterdayTotalSec),
    dailyTotals,
    topApps,
  };
}
