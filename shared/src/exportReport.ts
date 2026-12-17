import {
  DEFAULT_DAILY_FATIGUE_MINUTES,
  normalizeCycleGoal,
  normalizeDailyFatigueMinutes,
  normalizeDailyGoalMinutes,
  normalizeFocusQuality,
  normalizeSessionNote,
} from './defaults.js';
import { computeStudyInsights, StudyInsight } from './insights.js';
import { computeFocusStats, isCountableSession, toLocalDateKey } from './stats.js';
import {
  formatFocusQualityLabel,
  formatProtocolShortLabel,
  inferLegacySessionProtocol,
} from './studyCycles.js';
import {
  DistractionEvent,
  FocusMode,
  FocusQuality,
  FocusSession,
  StudyProtocolId,
} from './types.js';

export type ExportPeriod = '7d' | '30d' | 'all';

export interface StatsExportInput {
  sessions: FocusSession[];
  distractionEvents: DistractionEvent[];
  modes: FocusMode[];
  dailyGoalMinutes: number;
  dailyFatigueMinutes?: number;
  period: ExportPeriod;
  now?: Date;
}

export interface ExportModeItem {
  modeId: string;
  modeName: string;
  totalSec: number;
  totalMinutes: number;
  percent: number;
  sessionCount: number;
  avgSessionMinutes: number;
  cleanPercent: number;
}

export interface ExportProtocolItem {
  protocol: StudyProtocolId;
  label: string;
  totalSec: number;
  totalMinutes: number;
  sessionCount: number;
  cleanPercent: number;
  ratedCount: number;
  avgFocusQuality: number | null;
}

export interface ExportTimeOfDayBucket {
  id: 'morning' | 'afternoon' | 'evening' | 'night';
  label: string;
  totalSec: number;
  totalMinutes: number;
  sessionCount: number;
  distractionsCount: number;
}

export interface ExportDayOfWeekItem {
  dayIndex: number;
  label: string;
  totalSec: number;
  totalMinutes: number;
  sessionCount: number;
}

export interface ExportDistractionTarget {
  target: string;
  resistedCount: number;
  snoozedCount: number;
  brokenCount: number;
  totalCount: number;
}

export interface ExportJournalSession {
  id: string;
  date: string;
  time: string;
  modeName: string;
  durationSec: number;
  durationMinutes: number;
  status: 'clean' | 'broken';
  resistedDistractions: number;
  snoozedDistractions: number;
  note?: string;
  protocol?: StudyProtocolId;
  protocolLabel?: string;
  cycleGoal?: string;
  focusQuality?: FocusQuality;
  focusQualityLabel?: string;
}

export interface AnalyticsExportSnapshot {
  exportedAt: string;
  period: ExportPeriod;
  periodLabel: string;
  dateRange: { from: string | null; to: string };
  summary: {
    totalSec: number;
    totalMinutes: number;
    totalHoursFormatted: string;
    sessionsCount: number;
    averageSessionMinutes: number;
    longestSessionMinutes: number;
    dailyGoalMinutes: number;
    activeDaysCount: number;
    daysMetGoal: number;
    goalCompletionRatePercent: number;
    currentStreakDays: number;
    bestStreakDays: number;
    cleanSessionsCount: number;
    totalFinishedCount: number;
    cleanPercent: number;
    resistedCount: number;
    snoozedCount: number;
    brokenCount: number;
  };
  byMode: ExportModeItem[];
  byProtocol: ExportProtocolItem[];
  byTimeOfDay: ExportTimeOfDayBucket[];
  byDayOfWeek: ExportDayOfWeekItem[];
  topDistractions: ExportDistractionTarget[];
  insights: StudyInsight[];
  sessions: ExportJournalSession[];
  distractionEvents: DistractionEvent[];
}

const PERIOD_LABELS: Record<ExportPeriod, string> = {
  '7d': '7 дней',
  '30d': '30 дней',
  all: 'Всё время',
};

const WEEKDAYS_MON_FIRST: ReadonlyArray<{ jsDay: number; label: string }> = [
  { jsDay: 1, label: 'Пн' },
  { jsDay: 2, label: 'Вт' },
  { jsDay: 3, label: 'Ср' },
  { jsDay: 4, label: 'Чт' },
  { jsDay: 5, label: 'Пт' },
  { jsDay: 6, label: 'Сб' },
  { jsDay: 0, label: 'Вс' },
];

function addDays(base: Date, delta: number): Date {
  return new Date(base.getFullYear(), base.getMonth(), base.getDate() + delta);
}

function parseTimestamp(iso: string): Date | null {
  const ms = Date.parse(iso);
  if (Number.isNaN(ms)) return null;
  return new Date(ms);
}

function formatDurationHuman(totalSec: number): string {
  const safe = Math.max(0, Math.floor(totalSec));
  if (safe < 60) return `${safe} сек`;
  const totalMin = Math.floor(safe / 60);
  const hours = Math.floor(totalMin / 60);
  const mins = totalMin % 60;
  if (hours === 0) return `${mins} мин`;
  if (mins === 0) return `${hours} ч`;
  return `${hours} ч ${mins} мин`;
}

function formatTimeHHMM(date: Date): string {
  const h = String(date.getHours()).padStart(2, '0');
  const m = String(date.getMinutes()).padStart(2, '0');
  return `${h}:${m}`;
}

function resolveTimeBucketId(hour: number): ExportTimeOfDayBucket['id'] {
  if (hour >= 6 && hour <= 11) return 'morning';
  if (hour >= 12 && hour <= 17) return 'afternoon';
  if (hour >= 18 && hour <= 22) return 'evening';
  return 'night';
}

function escapeMdCell(value: string): string {
  return value.replace(/\|/g, '\\|').replace(/\r?\n/g, ' ').trim();
}

export function buildAnalyticsSnapshot(input: StatsExportInput): AnalyticsExportSnapshot {
  const now = input.now ?? new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const todayKey = toLocalDateKey(todayStart);
  const minDateKey =
    input.period === '7d'
      ? toLocalDateKey(addDays(todayStart, -6))
      : input.period === '30d'
        ? toLocalDateKey(addDays(todayStart, -29))
        : null;

  const dailyGoalMinutes = normalizeDailyGoalMinutes(input.dailyGoalMinutes);
  const dailyFatigueMinutes = normalizeDailyFatigueMinutes(
    input.dailyFatigueMinutes ?? DEFAULT_DAILY_FATIGUE_MINUTES,
  );
  const modeById = new Map(input.modes.map((m) => [m.id, m]));

  const inRange = (dateKey: string): boolean => {
    if (!minDateKey) return true;
    return dateKey >= minDateKey && dateKey <= todayKey;
  };

  const filteredSessions = input.sessions.filter((session) => {
    if (session.status === 'cancelled') return false;
    const d = parseTimestamp(session.endedAt || session.startedAt);
    const key = d ? toLocalDateKey(d) : todayKey;
    return inRange(key);
  });

  const countableSessions = filteredSessions.filter(isCountableSession);

  const filteredEvents = input.distractionEvents.filter((evt) => {
    const d = parseTimestamp(evt.occurredAt);
    const key = d ? toLocalDateKey(d) : todayKey;
    return inRange(key);
  });

  let totalSec = 0;
  let longestSessionSec = 0;
  let cleanSessionsCount = 0;
  let totalFinishedCount = 0;
  const dayTotals = new Map<string, number>();

  const modeAcc = new Map<
    string,
    {
      modeId: string;
      modeName: string;
      totalSec: number;
      count: number;
      cleanCount: number;
    }
  >();

  const protocolAcc = new Map<
    StudyProtocolId,
    {
      protocol: StudyProtocolId;
      totalSec: number;
      count: number;
      cleanCount: number;
      qualitySum: number;
      ratedCount: number;
    }
  >();

  const timeBuckets: Record<ExportTimeOfDayBucket['id'], ExportTimeOfDayBucket> = {
    morning: {
      id: 'morning',
      label: 'Утро (06:00–11:59)',
      totalSec: 0,
      totalMinutes: 0,
      sessionCount: 0,
      distractionsCount: 0,
    },
    afternoon: {
      id: 'afternoon',
      label: 'День (12:00–17:59)',
      totalSec: 0,
      totalMinutes: 0,
      sessionCount: 0,
      distractionsCount: 0,
    },
    evening: {
      id: 'evening',
      label: 'Вечер (18:00–22:59)',
      totalSec: 0,
      totalMinutes: 0,
      sessionCount: 0,
      distractionsCount: 0,
    },
    night: {
      id: 'night',
      label: 'Ночь (23:00–05:59)',
      totalSec: 0,
      totalMinutes: 0,
      sessionCount: 0,
      distractionsCount: 0,
    },
  };

  const weekdayTotals = new Map<number, { totalSec: number; count: number }>();
  for (const wd of WEEKDAYS_MON_FIRST) {
    weekdayTotals.set(wd.jsDay, { totalSec: 0, count: 0 });
  }

  for (const session of filteredSessions) {
    totalFinishedCount += 1;
    const isClean = !session.hadBrokenDistraction && session.status !== 'broken';
    if (isClean) cleanSessionsCount += 1;
  }

  const journalSessions: ExportJournalSession[] = [];

  for (const session of countableSessions) {
    const startOrEnd = parseTimestamp(session.startedAt) ?? parseTimestamp(session.endedAt) ?? now;
    const endDate = parseTimestamp(session.endedAt || session.startedAt) ?? now;
    const dateKey = toLocalDateKey(endDate);
    const sec = Math.max(0, Math.floor(session.elapsedSec));
    const isClean = !session.hadBrokenDistraction && session.status !== 'broken';

    totalSec += sec;
    if (sec > longestSessionSec) longestSessionSec = sec;
    dayTotals.set(dateKey, (dayTotals.get(dateKey) ?? 0) + sec);

    const currentMode = modeById.get(session.modeId);
    const modeName = currentMode?.name ?? session.modeName;
    const existingMode = modeAcc.get(session.modeId);
    if (existingMode) {
      existingMode.totalSec += sec;
      existingMode.count += 1;
      if (isClean) existingMode.cleanCount += 1;
    } else {
      modeAcc.set(session.modeId, {
        modeId: session.modeId,
        modeName,
        totalSec: sec,
        count: 1,
        cleanCount: isClean ? 1 : 0,
      });
    }

    const bucketId = resolveTimeBucketId(startOrEnd.getHours());
    timeBuckets[bucketId].totalSec += sec;
    timeBuckets[bucketId].sessionCount += 1;

    const wdEntry = weekdayTotals.get(endDate.getDay());
    if (wdEntry) {
      wdEntry.totalSec += sec;
      wdEntry.count += 1;
    }

    const note = normalizeSessionNote(session.note);
    const protocol = inferLegacySessionProtocol(session);
    const protocolLabel = formatProtocolShortLabel(protocol);
    const cycleGoal = normalizeCycleGoal(session.cycleGoal);
    const focusQuality = normalizeFocusQuality(session.focusQuality);
    const focusQualityLabel = focusQuality ? formatFocusQualityLabel(focusQuality) : undefined;

    const existingProto = protocolAcc.get(protocol);
    if (existingProto) {
      existingProto.totalSec += sec;
      existingProto.count += 1;
      if (isClean) existingProto.cleanCount += 1;
      if (focusQuality) {
        existingProto.qualitySum += focusQuality;
        existingProto.ratedCount += 1;
      }
    } else {
      protocolAcc.set(protocol, {
        protocol,
        totalSec: sec,
        count: 1,
        cleanCount: isClean ? 1 : 0,
        qualitySum: focusQuality ?? 0,
        ratedCount: focusQuality ? 1 : 0,
      });
    }

    journalSessions.push({
      id: session.id,
      date: dateKey,
      time: formatTimeHHMM(startOrEnd),
      modeName,
      durationSec: sec,
      durationMinutes: Math.round(sec / 60),
      status: isClean ? 'clean' : 'broken',
      resistedDistractions: session.resistedDistractions,
      snoozedDistractions: session.snoozedDistractions,
      protocol,
      protocolLabel,
      ...(cycleGoal ? { cycleGoal } : {}),
      ...(focusQuality ? { focusQuality, focusQualityLabel } : {}),
      ...(note ? { note } : {}),
    });
  }

  journalSessions.sort((a, b) => `${b.date} ${b.time}`.localeCompare(`${a.date} ${a.time}`));

  let resistedCount = 0;
  let snoozedCount = 0;
  let brokenCount = 0;
  const distractionByTarget = new Map<
    string,
    { target: string; resistedCount: number; snoozedCount: number; brokenCount: number }
  >();

  for (const evt of filteredEvents) {
    if (evt.action === 'resisted') resistedCount += 1;
    else if (evt.action === 'snoozed') snoozedCount += 1;
    else if (evt.action === 'broken') brokenCount += 1;

    const evtDate = parseTimestamp(evt.occurredAt);
    if (evtDate) {
      const bucketId = resolveTimeBucketId(evtDate.getHours());
      timeBuckets[bucketId].distractionsCount += 1;
    }

    const target = (evt.ruleLabel || evt.processName || 'Другое').trim();
    const rec = distractionByTarget.get(target) ?? {
      target,
      resistedCount: 0,
      snoozedCount: 0,
      brokenCount: 0,
    };
    if (evt.action === 'resisted') rec.resistedCount += 1;
    else if (evt.action === 'snoozed') rec.snoozedCount += 1;
    else if (evt.action === 'broken') rec.brokenCount += 1;
    distractionByTarget.set(target, rec);
  }

  const allStats = computeFocusStats(
    input.sessions,
    input.distractionEvents,
    input.modes,
    now,
  );

  const goalSec = dailyGoalMinutes * 60;
  let daysMetGoal = 0;
  for (const sec of dayTotals.values()) {
    if (sec >= goalSec) daysMetGoal += 1;
  }
  const activeDaysCount = dayTotals.size;
  const periodDaysDivisor =
    input.period === '7d' ? 7 : input.period === '30d' ? 30 : Math.max(1, activeDaysCount);
  const goalCompletionRatePercent =
    activeDaysCount > 0 ? Math.round((daysMetGoal / periodDaysDivisor) * 100) : 0;

  const byMode: ExportModeItem[] = Array.from(modeAcc.values())
    .sort((a, b) => b.totalSec - a.totalSec)
    .map((m) => ({
      modeId: m.modeId,
      modeName: m.modeName,
      totalSec: m.totalSec,
      totalMinutes: Math.round(m.totalSec / 60),
      percent: totalSec > 0 ? Math.round((m.totalSec / totalSec) * 100) : 0,
      sessionCount: m.count,
      avgSessionMinutes: m.count > 0 ? Math.round(m.totalSec / 60 / m.count) : 0,
      cleanPercent: m.count > 0 ? Math.round((m.cleanCount / m.count) * 100) : 100,
    }));

  const byProtocol: ExportProtocolItem[] = Array.from(protocolAcc.values())
    .sort((a, b) => b.totalSec - a.totalSec)
    .map((p) => ({
      protocol: p.protocol,
      label: formatProtocolShortLabel(p.protocol),
      totalSec: p.totalSec,
      totalMinutes: Math.round(p.totalSec / 60),
      sessionCount: p.count,
      cleanPercent: p.count > 0 ? Math.round((p.cleanCount / p.count) * 100) : 100,
      ratedCount: p.ratedCount,
      avgFocusQuality:
        p.ratedCount > 0 ? Math.round((p.qualitySum / p.ratedCount) * 10) / 10 : null,
    }));

  const byTimeOfDay: ExportTimeOfDayBucket[] = (
    ['morning', 'afternoon', 'evening', 'night'] as const
  ).map((id) => ({
    ...timeBuckets[id],
    totalMinutes: Math.round(timeBuckets[id].totalSec / 60),
  }));

  const byDayOfWeek: ExportDayOfWeekItem[] = WEEKDAYS_MON_FIRST.map((wd, idx) => {
    const acc = weekdayTotals.get(wd.jsDay) ?? { totalSec: 0, count: 0 };
    return {
      dayIndex: idx + 1,
      label: wd.label,
      totalSec: acc.totalSec,
      totalMinutes: Math.round(acc.totalSec / 60),
      sessionCount: acc.count,
    };
  });

  const topDistractions: ExportDistractionTarget[] = Array.from(distractionByTarget.values())
    .map((d) => ({
      ...d,
      totalCount: d.resistedCount + d.snoozedCount + d.brokenCount,
    }))
    .sort((a, b) => b.totalCount - a.totalCount);

  const sessionsCount = countableSessions.length;
  const cleanPercent =
    totalFinishedCount > 0 ? Math.round((cleanSessionsCount / totalFinishedCount) * 100) : 100;

  const insights = computeStudyInsights({
    sessions: input.sessions,
    distractionEvents: input.distractionEvents,
    modes: input.modes,
    dailyGoalMinutes,
    dailyFatigueMinutes,
    now,
  });

  return {
    exportedAt: now.toISOString(),
    period: input.period,
    periodLabel: PERIOD_LABELS[input.period],
    dateRange: { from: minDateKey, to: todayKey },
    summary: {
      totalSec,
      totalMinutes: Math.round(totalSec / 60),
      totalHoursFormatted: formatDurationHuman(totalSec),
      sessionsCount,
      averageSessionMinutes: sessionsCount > 0 ? Math.round(totalSec / 60 / sessionsCount) : 0,
      longestSessionMinutes: Math.round(longestSessionSec / 60),
      dailyGoalMinutes,
      activeDaysCount,
      daysMetGoal,
      goalCompletionRatePercent,
      currentStreakDays: allStats.currentStreakDays,
      bestStreakDays: allStats.bestStreakDays,
      cleanSessionsCount,
      totalFinishedCount,
      cleanPercent,
      resistedCount,
      snoozedCount,
      brokenCount,
    },
    byMode,
    byProtocol,
    byTimeOfDay,
    byDayOfWeek,
    topDistractions,
    insights,
    sessions: journalSessions,
    distractionEvents: filteredEvents,
  };
}

export function buildAiMarkdownReport(input: StatsExportInput): string {
  const snap = buildAnalyticsSnapshot(input);
  const s = snap.summary;
  const rangeText = snap.dateRange.from
    ? `${snap.dateRange.from} — ${snap.dateRange.to}`
    : `до ${snap.dateRange.to}`;

  const lines: string[] = [
    `> **Запрос для ИИ:** Проанализируй мою статистику учёбы и фокуса из PixelFocus за период «${snap.periodLabel}» (${rangeText}), выяви пиковые часы продуктивности, эффективность учебных протоколов и качество концентрации, главные источники отвлечений, динамику по предметам и дай 5 конкретных рекомендаций, как улучшить фокус.`,
    '',
    `# Отчёт PixelFocus (${snap.periodLabel})`,
    '',
    '## Общие показатели',
    `- **Всего в фокусе:** ${s.totalHoursFormatted} (${s.totalMinutes} мин)`,
    `- **Засчитанных сессий (≥ 1 мин):** ${s.sessionsCount}`,
    `- **Средняя / самая длинная сессия:** ${s.averageSessionMinutes} мин / ${s.longestSessionMinutes} мин`,
    `- **Дневная цель (${s.dailyGoalMinutes} мин):** выполнена в ${s.daysMetGoal} дн. (активных дней: ${s.activeDaysCount}, выполнение: ${s.goalCompletionRatePercent}%)`,
    `- **Серия дней (текущая / рекорд):** ${s.currentStreakDays} / ${s.bestStreakDays}`,
    `- **Чистые сессии:** ${s.cleanPercent}% (${s.cleanSessionsCount} из ${s.totalFinishedCount})`,
    `- **Анти-отвлечения:** отбито ${s.resistedCount}, отложено ${s.snoozedCount}, сорвано ${s.brokenCount}`,
    '',
    '## Выводы алгоритма',
  ];

  if (snap.insights.length === 0) {
    lines.push('_Пока недостаточно данных или все показатели в балансе._');
  } else {
    for (const insight of snap.insights) {
      const badge = insight.metricBadge ? ` (${insight.metricBadge})` : '';
      lines.push(`- **${escapeMdCell(insight.title)}${badge}:** ${escapeMdCell(insight.message)}`);
    }
  }

  lines.push('', '## Разбивка по предметам / режимам');

  if (snap.byMode.length === 0) {
    lines.push('_Нет завершённых сессий за выбранный период._');
  } else {
    lines.push('| Режим | Время | Доля | Сессий | Средняя | Чистых |');
    lines.push('| --- | ---: | ---: | ---: | ---: | ---: |');
    for (const m of snap.byMode) {
      lines.push(
        `| ${escapeMdCell(m.modeName)} | ${formatDurationHuman(m.totalSec)} | ${m.percent}% | ${m.sessionCount} | ${m.avgSessionMinutes} мин | ${m.cleanPercent}% |`,
      );
    }
  }

  lines.push('', '## Эффективность по протоколам');
  if (snap.byProtocol.length === 0) {
    lines.push('_Нет данных по протоколам за выбранный период._');
  } else {
    lines.push('| Протокол | Время | Сессий | Чистых | Ср. качество (1–3) |');
    lines.push('| --- | ---: | ---: | ---: | ---: |');
    for (const p of snap.byProtocol) {
      const qualText =
        p.avgFocusQuality !== null ? `${p.avgFocusQuality.toFixed(1)} (${p.ratedCount})` : '—';
      lines.push(
        `| ${escapeMdCell(p.label)} | ${formatDurationHuman(p.totalSec)} | ${p.sessionCount} | ${p.cleanPercent}% | ${qualText} |`,
      );
    }
  }

  lines.push('', '## Продуктивность по времени суток');
  lines.push('| Время суток | Минуты | Сессий | Отвлечений |');
  lines.push('| --- | ---: | ---: | ---: |');
  for (const b of snap.byTimeOfDay) {
    lines.push(`| ${b.label} | ${b.totalMinutes} мин | ${b.sessionCount} | ${b.distractionsCount} |`);
  }

  lines.push('', '## Активность по дням недели');
  lines.push('| День | Минуты | Сессий |');
  lines.push('| --- | ---: | ---: |');
  for (const d of snap.byDayOfWeek) {
    lines.push(`| ${d.label} | ${d.totalMinutes} мин | ${d.sessionCount} |`);
  }

  lines.push('', '## Главные источники отвлечений');
  if (snap.topDistractions.length === 0) {
    lines.push('_Срабатываний щита анти-отвлечения за выбранный период не зафиксировано._');
  } else {
    lines.push('| Приложение / сайт | Отбито | Отложено | Сорвано | Всего |');
    lines.push('| --- | ---: | ---: | ---: | ---: |');
    for (const d of snap.topDistractions) {
      lines.push(
        `| ${escapeMdCell(d.target)} | ${d.resistedCount} | ${d.snoozedCount} | ${d.brokenCount} | ${d.totalCount} |`,
      );
    }
  }

  lines.push('', '## Журнал сессий');
  if (snap.sessions.length === 0) {
    lines.push('_Журнал за выбранный период пуст._');
  } else {
    lines.push('| Дата | Время | Режим | Протокол | Длительность | Статус | Качество | Цель / Заметка |');
    lines.push('| --- | --- | --- | --- | ---: | --- | --- | --- |');
    for (const sess of snap.sessions) {
      const statusRu = sess.status === 'clean' ? 'Чисто' : 'Срыв';
      const protoText = sess.protocolLabel ? escapeMdCell(sess.protocolLabel) : '—';
      const qualText = sess.focusQualityLabel ? escapeMdCell(sess.focusQualityLabel) : '—';
      const parts: string[] = [];
      if (sess.cycleGoal) parts.push(`Цель: ${escapeMdCell(sess.cycleGoal)}`);
      if (sess.note) parts.push(escapeMdCell(sess.note));
      const detailText = parts.length > 0 ? parts.join(' · ') : '—';
      lines.push(
        `| ${sess.date} | ${sess.time} | ${escapeMdCell(sess.modeName)} | ${protoText} | ${sess.durationMinutes} мин | ${statusRu} | ${qualText} | ${detailText} |`,
      );
    }
  }

  return lines.join('\n');
}

export function buildAnalyticsJsonExport(input: StatsExportInput): string {
  return JSON.stringify(buildAnalyticsSnapshot(input), null, 2);
}
