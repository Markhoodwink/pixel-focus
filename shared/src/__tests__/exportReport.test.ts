import { describe, expect, it } from 'vitest';
import {
  buildAiMarkdownReport,
  buildAnalyticsJsonExport,
  DistractionEvent,
  FocusMode,
  FocusSession,
} from '../index.js';

describe('AI-ready stats export engine', () => {
  const modes: FocusMode[] = [
    {
      id: 'm1',
      name: 'Матан',
      icon: 'flask',
      defaultTimerKind: 'timer',
      defaultDurationMinutes: 45,
      order: 0,
      createdAt: '2026-11-01T10:00:00.000Z',
      updatedAt: '2026-11-01T10:00:00.000Z',
    },
    {
      id: 'm2',
      name: 'Код',
      icon: 'code',
      defaultTimerKind: 'timer',
      defaultDurationMinutes: 60,
      order: 1,
      createdAt: '2026-11-01T10:00:00.000Z',
      updatedAt: '2026-11-01T10:00:00.000Z',
    },
  ];

  const now = new Date(2026, 11, 16, 18, 0, 0);
  const localIso = (monthIndex: number, day: number, hour: number) =>
    new Date(2026, monthIndex, day, hour, 15, 0).toISOString();

  const sessions: FocusSession[] = [
    {
      id: 's1',
      modeId: 'm1',
      modeName: 'Матан',
      modeIcon: 'flask',
      timerKind: 'timer',
      targetDurationSec: 3600,
      elapsedSec: 3600,
      status: 'completed',
      startedAt: localIso(11, 16, 9),
      endedAt: localIso(11, 16, 10),
      resistedDistractions: 1,
      snoozedDistractions: 0,
      hadBrokenDistraction: false,
      note: 'Интегралы | Ряды',
      protocol: 'deep_50_10',
      cycleGoal: 'Закрыть ряды Тейлора',
      focusQuality: 3,
    },
    {
      id: 's2',
      modeId: 'm2',
      modeName: 'Код',
      modeIcon: 'code',
      timerKind: 'timer',
      targetDurationSec: 1800,
      elapsedSec: 1800,
      status: 'broken',
      startedAt: localIso(11, 12, 20),
      endedAt: localIso(11, 12, 20),
      resistedDistractions: 0,
      snoozedDistractions: 1,
      hadBrokenDistraction: true,
    },
    {
      id: 's-old-20d',
      modeId: 'm2',
      modeName: 'Код',
      modeIcon: 'code',
      timerKind: 'timer',
      targetDurationSec: 2700,
      elapsedSec: 2700,
      status: 'completed',
      startedAt: localIso(10, 25, 14),
      endedAt: localIso(10, 25, 14),
      resistedDistractions: 0,
      snoozedDistractions: 0,
      hadBrokenDistraction: false,
    },
    {
      id: 's-ancient',
      modeId: 'm1',
      modeName: 'Матан',
      modeIcon: 'flask',
      timerKind: 'timer',
      targetDurationSec: 1500,
      elapsedSec: 1500,
      status: 'completed',
      startedAt: localIso(9, 10, 11),
      endedAt: localIso(9, 10, 11),
      resistedDistractions: 0,
      snoozedDistractions: 0,
      hadBrokenDistraction: false,
    },
  ];

  const events: DistractionEvent[] = [
    {
      id: 'e1',
      sessionId: 's1',
      ruleId: 'rule-tg',
      ruleLabel: 'Telegram',
      processName: 'Telegram.exe',
      windowTitle: 'Telegram',
      action: 'resisted',
      occurredAt: localIso(11, 16, 9),
    },
    {
      id: 'e2',
      sessionId: 's2',
      ruleId: 'rule-yt',
      ruleLabel: 'YouTube',
      processName: 'chrome.exe',
      windowTitle: 'YouTube',
      action: 'broken',
      occurredAt: localIso(11, 12, 20),
    },
  ];

  it('builds idiomatic Russian AI-ready Markdown prompt filtered by 7d, 30d, and all periods', () => {
    const md7 = buildAiMarkdownReport({
      sessions,
      distractionEvents: events,
      modes,
      dailyGoalMinutes: 60,
      period: '7d',
      now,
    });

    expect(md7).toContain('Проанализируй мою статистику учёбы и фокуса из PixelFocus за период «7 дней»');
    expect(md7).toContain('## Выводы алгоритма');
    expect(md7).toContain('## Разбивка по предметам / режимам');
    expect(md7).toContain('## Эффективность по протоколам');
    expect(md7).toContain('## Продуктивность по времени суток');
    expect(md7).toContain('## Активность по дням недели');
    expect(md7).toContain('## Главные источники отвлечений');
    expect(md7).toContain('## Журнал сессий');
    expect(md7).toContain('Интегралы \\| Ряды');
    expect(md7).toContain('Закрыть ряды Тейлора');
    expect(md7).toContain('Глубокий поток');
    expect(md7).toContain('50/10');
    expect(md7).toContain('Telegram');
    expect(md7).toContain('YouTube');
    expect(md7).toContain('90 мин');

    const md30 = buildAiMarkdownReport({
      sessions,
      distractionEvents: events,
      modes,
      dailyGoalMinutes: 60,
      period: '30d',
      now,
    });
    expect(md30).toContain('135 мин');

    const mdAll = buildAiMarkdownReport({
      sessions,
      distractionEvents: events,
      modes,
      dailyGoalMinutes: 60,
      period: 'all',
      now,
    });
    expect(mdAll).toContain('160 мин');
  });

  it('builds structured JSON export with summary, buckets, distractions, and sessions', () => {
    const rawJson = buildAnalyticsJsonExport({
      sessions,
      distractionEvents: events,
      modes,
      dailyGoalMinutes: 60,
      period: '7d',
      now,
    });

    const parsed = JSON.parse(rawJson) as {
      period: string;
      summary: { totalMinutes: number; sessionsCount: number; daysMetGoal: number };
      byMode: Array<{ modeName: string; totalMinutes: number }>;
      byProtocol: Array<{ protocol: string; label: string; avgFocusQuality: number | null }>;
      byTimeOfDay: Array<{ id: string; sessionCount: number }>;
      byDayOfWeek: Array<{ label: string }>;
      topDistractions: Array<{ target: string; totalCount: number }>;
      insights: Array<{ id: string; category: string; title: string }>;
      sessions: Array<{ id: string; protocol?: string; focusQuality?: number; cycleGoal?: string }>;
    };

    expect(parsed.period).toBe('7d');
    expect(parsed.summary.totalMinutes).toBe(90);
    expect(parsed.summary.sessionsCount).toBe(2);
    expect(parsed.summary.daysMetGoal).toBe(1);
    expect(Array.isArray(parsed.insights)).toBe(true);
    expect(parsed.byMode.map((m) => m.modeName)).toEqual(['Матан', 'Код']);
    expect(parsed.byProtocol.some((p) => p.protocol === 'deep_50_10' && p.avgFocusQuality === 3)).toBe(true);
    expect(parsed.sessions[0].cycleGoal).toBe('Закрыть ряды Тейлора');
    expect(parsed.sessions[0].focusQuality).toBe(3);
    expect(parsed.byTimeOfDay).toHaveLength(4);
    expect(parsed.byDayOfWeek).toHaveLength(7);
    expect(parsed.topDistractions).toHaveLength(2);
    expect(parsed.sessions).toHaveLength(2);
  });
});
