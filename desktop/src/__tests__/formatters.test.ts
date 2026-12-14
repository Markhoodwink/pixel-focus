import { describe, expect, it } from 'vitest';
import {
  formatClock,
  formatDurationRu,
  formatShortDurationRu,
  pluralizeRu,
} from '../utils/formatters';

describe('Russian formatters', () => {
  it('formats timer/stopwatch clocks accurately', () => {
    expect(formatClock(0)).toBe('00:00');
    expect(formatClock(65)).toBe('01:05');
    expect(formatClock(3661)).toBe('01:01:01');
  });

  it('formats durations and Russian plural forms naturally', () => {
    expect(pluralizeRu(1, 'день', 'дня', 'дней')).toBe('день');
    expect(pluralizeRu(3, 'день', 'дня', 'дней')).toBe('дня');
    expect(pluralizeRu(5, 'день', 'дня', 'дней')).toBe('дней');
    expect(pluralizeRu(21, 'час', 'часа', 'часов')).toBe('час');

    expect(formatDurationRu(45)).toBe('45 сек');
    expect(formatDurationRu(1500)).toBe('25 мин');
    expect(formatDurationRu(3600)).toBe('1 час');
    expect(formatDurationRu(5400)).toBe('1 ч 30 мин');
    expect(formatShortDurationRu(5400)).toBe('1ч 30м');
  });
});
