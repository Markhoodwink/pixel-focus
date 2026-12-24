import {
  computeOffTimerPeriodSummary,
  formatDailyWrapUpBlockerLabel,
  formatDailyWrapUpEnergyLabel,
  formatDailyWrapUpOutcomeShortLabel,
  type DailyWrapUp,
} from './dailyWrapUp.js';
import {
  computeHonestAnalytics,
  HonestGoalSettings,
  MIN_HONEST_SAMPLE_SIZE,
  parseLocalDateKey,
} from './honestAnalytics.js';
import {
  formatBreakContextLabel,
  formatCheckFormatLabel,
  formatErrorTagLabel,
  formatFatigueLabel,
  formatOlympiadLabel,
  formatProblemStatusShortLabel,
  getResolveOverdueState,
  inferWorkType,
  type ProblemErrorTag,
  type ResolveQueueItem,
} from './olympiad.js';
import { isCountableSession, toLocalDateKey } from './stats.js';
import { formatProtocolShortLabel, inferLegacySessionProtocol } from './studyCycles.js';
import type { DistractionEvent, FocusMode, FocusSession } from './types.js';

export type AuditExportPeriod = 'today' | '7d' | 'since_last_export';

export interface AuditExportInput {
  sessions: FocusSession[];
  distractionEvents: DistractionEvent[];
  modes: FocusMode[];
  resolveQueue?: ResolveQueueItem[];
  dailyWrapUps?: Record<string, DailyWrapUp>;
  settings: HonestGoalSettings;
  period: AuditExportPeriod;
  lastAuditExportAt?: string | null;
  now?: Date;
}

export interface NotebookExportEntry {
  key: string;
  dateKey: string;
  olympiadOrTopic: string;
  problemNumber: string;
  statusLabel: string;
  errorTagsLabel: string;
  check30sLabel: 'да' | 'нет';
  note: string;
  timestampMs: number;
}

export interface NotebookExportResult {
  text: string;
  count: number;
  entries: NotebookExportEntry[];
}

function addLocalDays(base: Date, delta: number): Date {
  return new Date(base.getFullYear(), base.getMonth(), base.getDate() + delta);
}

function parseIso(iso?: string | null): Date | null {
  if (!iso) return null;
  const ms = Date.parse(iso);
  return Number.isNaN(ms) ? null : new Date(ms);
}

function diffDaysInclusive(fromKey: string, toKey: string): number {
  const from = parseLocalDateKey(fromKey);
  const to = parseLocalDateKey(toKey);
  const diff = Math.round(
    (Date.UTC(to.getFullYear(), to.getMonth(), to.getDate()) -
      Date.UTC(from.getFullYear(), from.getMonth(), from.getDate())) /
      86_400_000,
  );
  return Math.max(1, diff + 1);
}

function escapeCell(value: string): string {
  return value.replace(/\|/g, '\\|').replace(/\r?\n/g, ' ').trim();
}

function formatHm(totalSec: number): string {
  const mins = Math.max(0, Math.round(totalSec / 60));
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h === 0) return `${m} мин`;
  if (m === 0) return `${h} ч`;
  return `${h} ч ${m} мин`;
}

function formatDeltaMin(cur: number | null, prev: number | null, unit = 'мин'): string {
  if (cur === null || prev === null) return '—';
  const d = cur - prev;
  if (d === 0) return `0 ${unit}`;
  return `${d > 0 ? '+' : ''}${d} ${unit}`;
}

function formatDeltaPct(cur: number | null, prev: number | null): string {
  if (cur === null || prev === null) return '—';
  const d = cur - prev;
  if (d === 0) return '0 п.п.';
  return `${d > 0 ? '+' : ''}${d} п.п.`;
}

function formatTimeHHMM(date: Date): string {
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

function formatWorkTypeShort(wt: string): string {
  if (wt === 'review') return 'разб';
  if (wt === 'passive') return 'пасс';
  return 'акт';
}

function resolvePeriodWindow(
  period: AuditExportPeriod,
  lastAuditExportAt: string | null | undefined,
  now: Date,
): {
  label: string;
  fromKey: string;
  toKey: string;
  prevFromKey: string;
  prevToKey: string;
} {
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const todayKey = toLocalDateKey(todayStart);

  if (period === 'today') {
    const prevKey = toLocalDateKey(addLocalDays(todayStart, -1));
    return {
      label: 'Сегодня',
      fromKey: todayKey,
      toKey: todayKey,
      prevFromKey: prevKey,
      prevToKey: prevKey,
    };
  }

  if (period === 'since_last_export') {
    const lastDate = parseIso(lastAuditExportAt);
    if (lastDate) {
      const fromKey = toLocalDateKey(lastDate);
      const clampedFrom = fromKey <= todayKey ? fromKey : todayKey;
      const spanDays = diffDaysInclusive(clampedFrom, todayKey);
      const prevTo = addLocalDays(parseLocalDateKey(clampedFrom), -1);
      const prevFrom = addLocalDays(prevTo, -(spanDays - 1));
      return {
        label: `С последнего экспорта (${clampedFrom})`,
        fromKey: clampedFrom,
        toKey: todayKey,
        prevFromKey: toLocalDateKey(prevFrom),
        prevToKey: toLocalDateKey(prevTo),
      };
    }
  }

  const fromDate = addLocalDays(todayStart, -6);
  const prevTo = addLocalDays(fromDate, -1);
  const prevFrom = addLocalDays(prevTo, -6);
  return {
    label: period === 'since_last_export' ? '7 дней (экспорт ранее не выполнялся)' : '7 дней',
    fromKey: toLocalDateKey(fromDate),
    toKey: todayKey,
    prevFromKey: toLocalDateKey(prevFrom),
    prevToKey: toLocalDateKey(prevTo),
  };
}

export function buildAuditMarkdownExport(input: AuditExportInput): string {
  const now = input.now ?? new Date();
  const win = resolvePeriodWindow(input.period, input.lastAuditExportAt, now);
  const cur = computeHonestAnalytics({
    sessions: input.sessions,
    distractionEvents: input.distractionEvents,
    modes: input.modes,
    settings: input.settings,
    fromDateKey: win.fromKey,
    toDateKey: win.toKey,
    now,
  });
  const prev = computeHonestAnalytics({
    sessions: input.sessions,
    distractionEvents: input.distractionEvents,
    modes: input.modes,
    settings: input.settings,
    fromDateKey: win.prevFromKey,
    toDateKey: win.prevToKey,
    now,
  });
  const curOff = computeOffTimerPeriodSummary({
    dailyWrapUps: input.dailyWrapUps,
    fromDateKey: win.fromKey,
    toDateKey: win.toKey,
  });
  const prevOff = computeOffTimerPeriodSummary({
    dailyWrapUps: input.dailyWrapUps,
    fromDateKey: win.prevFromKey,
    toDateKey: win.prevToKey,
  });
  const curCombinedMin = cur.totalMinutes + curOff.offTimerTotalMin;
  const prevCombinedMin = prev.totalMinutes + prevOff.offTimerTotalMin;

  const modeById = new Map(input.modes.map((m) => [m.id, m]));
  const periodSessions = input.sessions
    .filter((s) => {
      if (!isCountableSession(s)) return false;
      const d = parseIso(s.endedAt || s.startedAt) ?? now;
      const key = toLocalDateKey(d);
      return key >= win.fromKey && key <= win.toKey;
    })
    .slice()
    .sort((a, b) => Date.parse(b.endedAt || b.startedAt) - Date.parse(a.endedAt || a.startedAt));

  const lines: string[] = [
    `# ИИ-аудит PixelFocus: ${win.label}`,
    `Период: ${win.fromKey} — ${win.toKey} · Сравнение с: ${win.prevFromKey} — ${win.prevToKey}`,
    `Сформировано: ${now.toISOString()}`,
    '',
    '## 1. Сводка периода и динамика (Δ к прошлому периоду)',
    '| Показатель | Текущий период | Прошлый период | Δ |',
    '| --- | ---: | ---: | ---: |',
    `| Всего времени | ${formatHm(cur.totalSec)} (${cur.totalMinutes} мин) | ${formatHm(prev.totalSec)} (${prev.totalMinutes} мин) | ${formatDeltaMin(cur.totalMinutes, prev.totalMinutes)} |`,
    `| Активно | ${formatHm(cur.workType.activeSec)} (${cur.workType.activePercent}%) | ${formatHm(prev.workType.activeSec)} (${prev.workType.activePercent}%) | ${formatDeltaPct(cur.workType.activePercent, prev.workType.activePercent)} |`,
    `| Разбор / ошибки | ${formatHm(cur.workType.reviewSec)} (${cur.workType.reviewPercent}%) | ${formatHm(prev.workType.reviewSec)} (${prev.workType.reviewPercent}%) | ${formatDeltaPct(cur.workType.reviewPercent, prev.workType.reviewPercent)} |`,
    `| Пассивно / вебы | ${formatHm(cur.workType.passiveSec)} (${cur.workType.passivePercent}%) | ${formatHm(prev.workType.passiveSec)} (${prev.workType.passivePercent}%) | ${formatDeltaPct(cur.workType.passivePercent, prev.workType.passivePercent)} |`,
    `| Доля разбора от всей физики | ${cur.physics.physicsReviewSharePercent !== null ? `${cur.physics.physicsReviewSharePercent}%` : '—'} | ${prev.physics.physicsReviewSharePercent !== null ? `${prev.physics.physicsReviewSharePercent}%` : '—'} | ${formatDeltaPct(cur.physics.physicsReviewSharePercent, prev.physics.physicsReviewSharePercent)} |`,
    `| Будни (среднее/дн, цель ${cur.weekdayGoalMin} мин) | ${cur.completedDays.weekdayAvgMin !== null ? `${cur.completedDays.weekdayAvgMin} мин (n=${cur.completedDays.weekdayDaysCount})` : '—'} | ${prev.completedDays.weekdayAvgMin !== null ? `${prev.completedDays.weekdayAvgMin} мин (n=${prev.completedDays.weekdayDaysCount})` : '—'} | ${formatDeltaMin(cur.completedDays.weekdayAvgMin, prev.completedDays.weekdayAvgMin)} |`,
    `| Выходные (среднее/дн, цель ${cur.weekendGoalMin} мин) | ${cur.completedDays.weekendAvgMin !== null ? `${cur.completedDays.weekendAvgMin} мин (n=${cur.completedDays.weekendDaysCount})` : '—'} | ${prev.completedDays.weekendAvgMin !== null ? `${prev.completedDays.weekendAvgMin} мин (n=${prev.completedDays.weekendDaysCount})` : '—'} | ${formatDeltaMin(cur.completedDays.weekendAvgMin, prev.completedDays.weekendAvgMin)} |`,
    `| Выполнение цели (только завершённые дни) | ${cur.completedDays.goalCompletionPercent !== null ? `${cur.completedDays.goalCompletionPercent}% (${cur.completedDays.daysMetGoal}/${cur.completedDays.totalCompletedDays})` : '— (день не завершён)'} | ${prev.completedDays.goalCompletionPercent !== null ? `${prev.completedDays.goalCompletionPercent}% (${prev.completedDays.daysMetGoal}/${prev.completedDays.totalCompletedDays})` : '—'} | ${formatDeltaPct(cur.completedDays.goalCompletionPercent, prev.completedDays.goalCompletionPercent)} |`,
    `| Серия активности (≥30 мин) / Цель дня | ${cur.streaks.activityStreakDays} дн / ${cur.streaks.goalStreakDays} дн | — | — |`,
    `| Заполненные заметки/ревью (не черновики) | ${cur.reviewQuality.nonDraftPercent !== null ? `${cur.reviewQuality.nonDraftPercent}% (${cur.reviewQuality.nonDraftCount}/${cur.sessionsCount})` : '—'} | ${prev.reviewQuality.nonDraftPercent !== null ? `${prev.reviewQuality.nonDraftPercent}% (${prev.reviewQuality.nonDraftCount}/${prev.sessionsCount})` : '—'} | ${formatDeltaPct(cur.reviewQuality.nonDraftPercent, prev.reviewQuality.nonDraftPercent)} |`,
    `| Сессии с оценкой качества | ${cur.reviewQuality.qualityRatedPercent !== null ? `${cur.reviewQuality.qualityRatedPercent}% (${cur.reviewQuality.qualityRatedCount}/${cur.sessionsCount})` : '—'} | ${prev.reviewQuality.qualityRatedPercent !== null ? `${prev.reviewQuality.qualityRatedPercent}% (${prev.reviewQuality.qualityRatedCount}/${prev.sessionsCount})` : '—'} | ${formatDeltaPct(cur.reviewQuality.qualityRatedPercent, prev.reviewQuality.qualityRatedPercent)} |`,
    `| Варианты/физика по критериям | ${cur.physics.criteriaCheckedPercent !== null ? `${cur.physics.criteriaCheckedPercent}% (${cur.physics.criteriaCheckedCount}/${cur.physics.variantOrPhysicsCount})` : '—'} | ${prev.physics.criteriaCheckedPercent !== null ? `${prev.physics.criteriaCheckedPercent}% (${prev.physics.criteriaCheckedCount}/${prev.physics.variantOrPhysicsCount})` : '—'} | ${formatDeltaPct(cur.physics.criteriaCheckedPercent, prev.physics.criteriaCheckedPercent)} |`,
    `| Время вне таймера (по памяти) | ${formatHm(curOff.offTimerTotalMin * 60)} (акт ${curOff.offTimerActiveMin}м / разб ${curOff.offTimerReviewMin}м / пасс ${curOff.offTimerPassiveMin}м) | ${formatHm(prevOff.offTimerTotalMin * 60)} (${prevOff.offTimerTotalMin} мин) | ${formatDeltaMin(curOff.offTimerTotalMin, prevOff.offTimerTotalMin)} |`,
    `| Фактический итог (таймер + вне таймера) | ${formatHm(curCombinedMin * 60)} (${curCombinedMin} мин) | ${formatHm(prevCombinedMin * 60)} (${prevCombinedMin} мин) | ${formatDeltaMin(curCombinedMin, prevCombinedMin)} |`,
    `| % дней с заполненными итогами дня | ${curOff.filledDaysPercent !== null ? `${curOff.filledDaysPercent}% (${curOff.filledDaysCount}/${curOff.totalDaysInRange})` : '—'} | ${prevOff.filledDaysPercent !== null ? `${prevOff.filledDaysPercent}% (${prevOff.filledDaysCount}/${prevOff.totalDaysInRange})` : '—'} | ${formatDeltaPct(curOff.filledDaysPercent, prevOff.filledDaysPercent)} |`,
    '',
    '## 2. Продуктивность по времени суток и типам перерывов',
    '| Время суток | Мин | Сессий (n) | Ср. чистая длина | Ср. качество (n) | Реальных отвл./ч |',
    '| --- | ---: | ---: | ---: | ---: | ---: |',
  ];

  for (const b of cur.timeOfDayBuckets) {
    const cleanLen = b.avgCleanSessionMin !== null ? `${b.avgCleanSessionMin} мин` : '—';
    const qual =
      b.avgFocusQuality !== null
        ? `${b.avgFocusQuality.toFixed(1)} (n=${b.qualitySampleCount})`
        : '—';
    const dph = b.realDistractionsPerHour !== null ? b.realDistractionsPerHour.toFixed(1) : '—';
    lines.push(
      `| ${b.label} | ${b.totalMinutes} | ${b.sessionCount} | ${cleanLen} | ${qual} | ${dph} |`,
    );
  }

  const peakBucket = cur.peakTimeBucketId
    ? cur.timeOfDayBuckets.find((b) => b.id === cur.peakTimeBucketId)
    : null;
  lines.push(
    peakBucket
      ? `Окно с лучшим сочетанием (n≥${MIN_HONEST_SAMPLE_SIZE}): ${peakBucket.label} (n=${peakBucket.sessionCount}).`
      : `Окно с лучшим сочетанием: мало данных (нет интервалов с n≥${MIN_HONEST_SAMPLE_SIZE}).`,
    '',
    '| Тип перерыва | Сессий (n) | Ср. качество (n) | Ср. усталость (n) | Ср. длина | Реальных отвл./ч |',
    '| --- | ---: | ---: | ---: | ---: | ---: |',
  );

  for (const b of cur.breakContextBuckets) {
    const qual =
      b.avgFocusQuality !== null
        ? `${b.avgFocusQuality.toFixed(1)} (n=${b.qualitySampleCount})`
        : '—';
    const fat =
      b.avgFatigue !== null ? `${b.avgFatigue.toFixed(1)} (n=${b.fatigueSampleCount})` : '—';
    const avgLen = b.avgSessionMin !== null ? `${b.avgSessionMin} мин` : '—';
    const dph = b.realDistractionsPerHour !== null ? b.realDistractionsPerHour.toFixed(1) : '—';
    lines.push(`| ${b.label} | ${b.sessionCount} | ${qual} | ${fat} | ${avgLen} | ${dph} |`);
  }

  lines.push('', '## 3. Отвлечения (без белого списка музыки)');
  if (cur.distractions.byApp.length === 0) {
    lines.push('_Реальных срабатываний щита за период не зафиксировано._');
  } else {
    lines.push('| Приложение | Отбито | Отложено | Сорвано | На час работы |');
    lines.push('| --- | ---: | ---: | ---: | ---: |');
    for (const row of cur.distractions.byApp) {
      const perHour = row.perWorkHour !== null ? row.perWorkHour.toFixed(1) : '—';
      lines.push(
        `| ${escapeCell(row.target)} | ${row.resistedCount} | ${row.snoozedCount} | ${row.brokenCount} | ${perHour} |`,
      );
    }
  }
  lines.push(
    `Исключено событий фоновой музыки (false_positive_music): ${cur.distractions.excludedMusicCount}.`,
  );

  lines.push('', '## 4. Варианты и задачи за период');
  const problemRows: string[] = [];
  const errorCounts = new Map<ProblemErrorTag, number>();
  let totalErrorTags = 0;

  for (const s of periodSessions) {
    const d = parseIso(s.endedAt || s.startedAt) ?? now;
    const dateKey = toLocalDateKey(d);
    const label = formatOlympiadLabel(s.olympiadMeta) || s.topic || s.modeName;
    const durMin = Math.round(s.elapsedSec / 60);
    const checkLabel = formatCheckFormatLabel(s.checkFormat);

    if (s.problems && s.problems.length > 0) {
      for (const p of s.problems) {
        const scoreText =
          p.score !== null && p.score !== undefined
            ? `${p.score}${p.maxScore !== null && p.maxScore !== undefined ? `/${p.maxScore}` : ''}`
            : '—';
        const tagsText =
          p.errorTags.length > 0
            ? p.errorTags.map((t) => formatErrorTagLabel(t)).join(', ')
            : '—';
        for (const tag of p.errorTags) {
          errorCounts.set(tag, (errorCounts.get(tag) ?? 0) + 1);
          totalErrorTags += 1;
        }
        problemRows.push(
          `| ${dateKey} | ${escapeCell(label)} | ${durMin} мин | ${escapeCell(checkLabel)} | №${escapeCell(p.number)} | ${escapeCell(formatProblemStatusShortLabel(p.status))} | ${scoreText} | ${escapeCell(tagsText)} | ${p.check30sPassed ? 'да' : 'нет'} |`,
        );
      }
    } else if (s.olympiadMeta || s.checkFormat) {
      problemRows.push(
        `| ${dateKey} | ${escapeCell(label)} | ${durMin} мин | ${escapeCell(checkLabel)} | — | — | — | — | — |`,
      );
    }
  }

  if (problemRows.length === 0) {
    lines.push('_Записей по вариантам и задачам за период нет._');
  } else {
    lines.push(
      '| Дата | Олимпиада / Год / Вариант (или тема) | Время | Проверка | № задачи | Статус | Балл/макс | Чипсы ошибок | Чек 30с |',
    );
    lines.push('| --- | --- | ---: | --- | --- | --- | ---: | --- | --- |');
    lines.push(...problemRows);
  }

  lines.push('', '## 5. Срез ошибок и очередь перерешивания');
  if (totalErrorTags === 0) {
    lines.push('_Теги ошибок за период не отмечены._');
  } else {
    lines.push('| Тип ошибки | Шт | Доля |');
    lines.push('| --- | ---: | ---: |');
    const sortedErrors = Array.from(errorCounts.entries()).sort((a, b) => b[1] - a[1]);
    for (const [tag, count] of sortedErrors) {
      const pct = Math.round((count / totalErrorTags) * 100);
      lines.push(`| ${escapeCell(formatErrorTagLabel(tag))} | ${count} | ${pct}% |`);
    }
  }

  const queue = input.resolveQueue ?? [];
  const pendingItems = queue.filter((q) => q.status === 'pending');
  let overdueCount = 0;
  let over14Count = 0;
  let solvedSelfInPeriod = 0;
  let failedInPeriod = 0;

  for (const item of pendingItems) {
    const overdue = getResolveOverdueState(item, now.getTime());
    if (overdue.isOverdue) overdueCount += 1;
    if (overdue.isOver14Days) over14Count += 1;
  }
  for (const item of queue) {
    for (const att of item.attempts) {
      const d = parseIso(att.attemptedAt);
      if (!d) continue;
      const key = toLocalDateKey(d);
      if (key >= win.fromKey && key <= win.toKey) {
        if (att.result === 'solved_self') solvedSelfInPeriod += 1;
        else failedInPeriod += 1;
      }
    }
  }

  lines.push(
    '',
    `Очередь перерешивания: всего ${queue.length} (в работе: ${pendingItems.length}, просрочено: ${overdueCount}, >14 дн: ${over14Count}).`,
    `Повторные попытки за период: перерешал сам — ${solvedSelfInPeriod}, снова не вышло — ${failedInPeriod}.`,
  );

  lines.push('', '## 6. Сырой журнал сессий');
  if (periodSessions.length === 0) {
    lines.push('_Журнал сессий за период пуст._');
  } else {
    lines.push(
      '| Дата и старт | Режим | Тип | Мин | Протокол | Качество | Усталость | Перерыв | Статус | Тема / Заметка / Следующий шаг |',
    );
    lines.push('| --- | --- | --- | ---: | --- | ---: | ---: | --- | --- | --- |');
    for (const s of periodSessions) {
      const startD = parseIso(s.startedAt) ?? parseIso(s.endedAt) ?? now;
      const dateTime = `${toLocalDateKey(startD)} ${formatTimeHHMM(startD)}`;
      const mode = modeById.get(s.modeId);
      const wt = formatWorkTypeShort(s.workType ?? inferWorkType(mode ?? { name: s.modeName }));
      const mins = Math.round(s.elapsedSec / 60);
      const proto = formatProtocolShortLabel(inferLegacySessionProtocol(s));
      const qual = s.focusQuality ? `${s.focusQuality}/3` : '—';
      const fat = s.fatigueAfter ? formatFatigueLabel(s.fatigueAfter) : '—';
      const brk = s.breakContext ? formatBreakContextLabel(s.breakContext) : '—';
      const isBroken = s.hadBrokenDistraction || s.status === 'broken';
      const status = isBroken ? 'срыв' : s.isDraft ? 'черновик' : 'чисто';
      const detailParts: string[] = [];
      if (s.topic) detailParts.push(`Тема: ${escapeCell(s.topic)}`);
      if (s.note) detailParts.push(escapeCell(s.note));
      if (s.nextStep) detailParts.push(`Дальше: ${escapeCell(s.nextStep)}`);
      const details = detailParts.length > 0 ? detailParts.join(' · ') : '—';
      lines.push(
        `| ${dateTime} | ${escapeCell(mode?.name ?? s.modeName)} | ${wt} | ${mins} | ${escapeCell(proto)} | ${qual} | ${escapeCell(fat)} | ${escapeCell(brk)} | ${status} | ${details} |`,
      );
    }
  }

  lines.push('', '## 7. Итоги дня и подходы вне таймера');
  const timerByDay = new Map<string, number>();
  for (const s of periodSessions) {
    const d = parseIso(s.endedAt || s.startedAt) ?? now;
    const key = toLocalDateKey(d);
    timerByDay.set(key, (timerByDay.get(key) ?? 0) + Math.max(0, Math.floor(s.elapsedSec)));
  }

  if (curOff.wrapUps.length === 0) {
    lines.push('_Итоги дня за период не заполнены._');
  } else {
    lines.push(
      '| Дата | По таймеру | Вне таймера (по памяти) | Итог | Энергия | Затыки | Главный факт дня | Первый шаг на завтра |',
    );
    lines.push('| --- | ---: | ---: | --- | --- | --- | --- | --- |');
    for (const w of curOff.wrapUps) {
      const tSec = timerByDay.get(w.dateKey) ?? 0;
      const offMin = w.offTimerEntries.reduce((sum, e) => sum + e.durationMin, 0);
      const blockersText = w.blockers.map((b) => formatDailyWrapUpBlockerLabel(b)).join(', ');
      lines.push(
        `| ${w.dateKey} | ${formatHm(tSec)} | ${offMin > 0 ? `${offMin} мин` : '0 мин'} | ${escapeCell(formatDailyWrapUpOutcomeShortLabel(w.dayOutcome))} | ${escapeCell(formatDailyWrapUpEnergyLabel(w.energyEvening))} | ${escapeCell(blockersText)} | ${escapeCell(w.mainResult || '—')} | ${escapeCell(w.nextDayFirstStep || '—')} |`,
      );
    }
  }

  if (curOff.offTimerRows.length > 0) {
    lines.push('', '### Подходы вне таймера (по памяти)');
    lines.push('| Дата | Режим | Тип | Мин (память) | Конкретный результат |');
    lines.push('| --- | --- | --- | ---: | --- |');
    for (const row of curOff.offTimerRows) {
      lines.push(
        `| ${row.dateKey} | ${escapeCell(row.entry.modeName)} | ${formatWorkTypeShort(row.entry.workType)} | ${row.entry.durationMin} | ${escapeCell(row.entry.artifact)} |`,
      );
    }
  }

  return lines.join('\n');
}

export function buildNotebookExport(input: {
  sessions: FocusSession[];
  resolveQueue?: ResolveQueueItem[];
  lastNotebookExportAt?: string | null;
}): NotebookExportResult {
  const cutoffMs = input.lastNotebookExportAt ? Date.parse(input.lastNotebookExportAt) : NaN;
  const hasCutoff = !Number.isNaN(cutoffMs);
  const entries: NotebookExportEntry[] = [];
  const seenKeys = new Set<string>();

  for (const s of input.sessions) {
    if (!s.problems || s.problems.length === 0) continue;
    const refDate = parseIso(s.endedAt || s.startedAt);
    if (!refDate) continue;
    const ts = refDate.getTime();
    if (hasCutoff && ts <= cutoffMs) continue;

    const dateKey = toLocalDateKey(refDate);
    const label = formatOlympiadLabel(s.olympiadMeta) || s.topic || s.modeName;
    for (const p of s.problems) {
      const key = `sess:${s.id}:${p.number.trim().toLocaleLowerCase('ru-RU')}`;
      if (seenKeys.has(key)) continue;
      seenKeys.add(key);
      const tagsLabel =
        p.errorTags.length > 0
          ? p.errorTags.map((t) => formatErrorTagLabel(t)).join(', ')
          : '—';
      entries.push({
        key,
        dateKey,
        olympiadOrTopic: label,
        problemNumber: p.number,
        statusLabel: formatProblemStatusShortLabel(p.status),
        errorTagsLabel: tagsLabel,
        check30sLabel: p.check30sPassed ? 'да' : 'нет',
        note: p.note?.trim() || s.note?.trim() || '—',
        timestampMs: ts,
      });
    }
  }

  for (const item of input.resolveQueue ?? []) {
    const refDate = parseIso(item.updatedAt || item.createdAt);
    if (!refDate) continue;
    const ts = refDate.getTime();
    if (hasCutoff && ts <= cutoffMs) continue;

    const hasAttemptAfterCutoff = item.attempts.some((a) => {
      const aMs = Date.parse(a.attemptedAt);
      return !Number.isNaN(aMs) && (!hasCutoff || aMs > cutoffMs);
    });
    const sourceKey = `sess:${item.sourceSessionId}:${item.problemNumber.trim().toLocaleLowerCase('ru-RU')}`;
    if (seenKeys.has(sourceKey) && !hasAttemptAfterCutoff) {
      continue;
    }

    const lastAttempt = item.attempts.length > 0 ? item.attempts[item.attempts.length - 1] : null;
    const statusLabel = lastAttempt
      ? lastAttempt.result === 'solved_self'
        ? 'Перерешал сам'
        : 'Повтор: не вышло'
      : formatProblemStatusShortLabel(item.originalStatus);
    const tagsLabel =
      item.errorTags.length > 0
        ? item.errorTags.map((t) => formatErrorTagLabel(t)).join(', ')
        : '—';
    const note = lastAttempt?.note?.trim() || item.note?.trim() || '—';

    const key = `rq:${item.id}:${item.attempts.length}`;
    if (seenKeys.has(key)) continue;
    seenKeys.add(key);

    entries.push({
      key,
      dateKey: toLocalDateKey(refDate),
      olympiadOrTopic: item.olympiadLabel,
      problemNumber: item.problemNumber,
      statusLabel,
      errorTagsLabel: tagsLabel,
      check30sLabel: 'нет',
      note,
      timestampMs: ts,
    });
  }

  entries.sort((a, b) => a.timestampMs - b.timestampMs);
  const text = entries
    .map(
      (e) =>
        `${e.dateKey} | ${e.olympiadOrTopic} | №${e.problemNumber} | ${e.statusLabel} | Ошибки: ${e.errorTagsLabel} | Чек 30с: ${e.check30sLabel} | Заметка: ${e.note}`,
    )
    .join('\n');

  return {
    text,
    count: entries.length,
    entries,
  };
}
