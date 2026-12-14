export function pluralizeRu(
  count: number,
  one: string,
  few: string,
  many: string,
): string {
  const abs = Math.abs(Math.floor(count)) % 100;
  const mod10 = abs % 10;
  if (abs >= 11 && abs <= 19) return many;
  if (mod10 === 1) return one;
  if (mod10 >= 2 && mod10 <= 4) return few;
  return many;
}

export function formatClock(totalSec: number): string {
  const safe = Math.max(0, Math.floor(totalSec));
  const hours = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hours > 0) {
    return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatDurationRu(totalSec: number): string {
  const safe = Math.max(0, Math.floor(totalSec));
  if (safe < 60) {
    return `${safe} сек`;
  }
  const totalMin = Math.floor(safe / 60);
  const hours = Math.floor(totalMin / 60);
  const mins = totalMin % 60;
  if (hours === 0) {
    return `${mins} мин`;
  }
  if (mins === 0) {
    return `${hours} ${pluralizeRu(hours, 'час', 'часа', 'часов')}`;
  }
  return `${hours} ч ${mins} мин`;
}

export function formatShortDurationRu(totalSec: number): string {
  const safe = Math.max(0, Math.floor(totalSec));
  const totalMin = Math.floor(safe / 60);
  if (totalMin < 60) {
    return `${totalMin}м`;
  }
  const hours = Math.floor(totalMin / 60);
  const mins = totalMin % 60;
  return mins > 0 ? `${hours}ч ${mins}м` : `${hours}ч`;
}

export function formatDateRu(dateKey: string): string {
  const parts = dateKey.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) {
    return dateKey;
  }
  const [y, m, d] = parts;
  const date = new Date(y, m - 1, d);
  return date.toLocaleDateString('ru-RU', {
    day: 'numeric',
    month: 'short',
  });
}
