const DISMISSED_INSIGHT_STORAGE_KEY = 'pf_dismissed_insight';

interface StoredDismissal {
  id: string;
  dateKey: string;
}

export function isInsightDismissedToday(insightId: string, todayKey: string): boolean {
  try {
    const raw = window.localStorage.getItem(DISMISSED_INSIGHT_STORAGE_KEY);
    if (!raw) return false;
    const parsed = JSON.parse(raw) as Partial<StoredDismissal>;
    return parsed.id === insightId && parsed.dateKey === todayKey;
  } catch {
    return false;
  }
}

export function dismissInsightForToday(insightId: string, todayKey: string): void {
  try {
    const payload: StoredDismissal = { id: insightId, dateKey: todayKey };
    window.localStorage.setItem(DISMISSED_INSIGHT_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage unavailability
  }
}
