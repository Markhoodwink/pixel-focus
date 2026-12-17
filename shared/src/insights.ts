import {
  normalizeDailyFatigueMinutes,
  normalizeDailyGoalMinutes,
  normalizeFocusQuality,
} from './defaults.js';
import { computeActiveElapsedSec } from './reducer.js';
import { isCountableSession, toLocalDateKey } from './stats.js';
import {
  formatProtocolShortLabel,
  inferLegacySessionProtocol,
  resolveSessionPhase,
} from './studyCycles.js';
import {
  ActiveSession,
  DistractionEvent,
  FocusMode,
  FocusSession,
  StudyProtocolId,
} from './types.js';

export type InsightSeverity = 'warning' | 'nudge' | 'info' | 'positive';

export type InsightCategory =
  | 'overwork_daily'
  | 'continuous_overload'
  | 'weekly_slump'
  | 'inactivity_gap'
  | 'late_night_fatigue'
  | 'subject_imbalance'
  | 'best_protocol_peak'
  | 'positive_momentum';

export interface StudyInsight {
  id: string;
  category: InsightCategory;
  severity: InsightSeverity;
  priority: number;
  title: string;
  message: string;
  metricBadge?: string;
}

export interface StudyInsightsInput {
  sessions: FocusSession[];
  distractionEvents: DistractionEvent[];
  modes: FocusMode[];
  dailyGoalMinutes: number;
  dailyFatigueMinutes?: number;
  activeSession?: ActiveSession | null;
  now?: Date;
}

function addLocalDays(base: Date, deltaDays: number): Date {
  return new Date(base.getFullYear(), base.getMonth(), base.getDate() + deltaDays);
}

function startOfLocalDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function parseIsoDate(iso?: string | null): Date | null {
  if (!iso) return null;
  const ms = Date.parse(iso);
  return Number.isNaN(ms) ? null : new Date(ms);
}

function diffLocalDays(laterDay: Date, earlierDay: Date): number {
  const laterUtc = Date.UTC(laterDay.getFullYear(), laterDay.getMonth(), laterDay.getDate());
  const earlierUtc = Date.UTC(earlierDay.getFullYear(), earlierDay.getMonth(), earlierDay.getDate());
  return Math.round((laterUtc - earlierUtc) / (24 * 60 * 60 * 1000));
}

function pluralizeRu(count: number, one: string, few: string, many: string): string {
  const abs = Math.abs(Math.floor(count)) % 100;
  const mod10 = abs % 10;
  if (abs >= 11 && abs <= 19) return many;
  if (mod10 === 1) return one;
  if (mod10 >= 2 && mod10 <= 4) return few;
  return many;
}

export function formatHmRu(totalMinutes: number): string {
  const mins = Math.max(0, Math.round(totalMinutes));
  const hours = Math.floor(mins / 60);
  const rem = mins % 60;
  if (hours === 0) return `${rem} мин`;
  if (rem === 0) return `${hours} ч`;
  return `${hours} ч ${rem} мин`;
}

function getActiveRoundRecordId(active: ActiveSession): string {
  const round = Math.max(1, Math.floor(active.roundIndex ?? 1));
  return round === 1 ? active.id : `${active.id}-r${round}`;
}

const TIME_WINDOW_LABELS: Record<'morning' | 'afternoon' | 'evening' | 'night', string> = {
  morning: 'утро (06:00–11:59)',
  afternoon: 'день (12:00–17:59)',
  evening: 'вечер (18:00–22:59)',
  night: 'ночь (23:00–05:59)',
};

function resolveBucketId(hour: number): 'morning' | 'afternoon' | 'evening' | 'night' {
  if (hour >= 6 && hour <= 11) return 'morning';
  if (hour >= 12 && hour <= 17) return 'afternoon';
  if (hour >= 18 && hour <= 22) return 'evening';
  return 'night';
}

export function computeStudyInsights(input: StudyInsightsInput): StudyInsight[] {
  const now = input.now ?? new Date();
  const nowMs = now.getTime();
  const todayStart = startOfLocalDay(now);
  const todayKey = toLocalDateKey(todayStart);
  const min7Key = toLocalDateKey(addLocalDays(todayStart, -6));
  const min14Key = toLocalDateKey(addLocalDays(todayStart, -13));
  const min21Key = toLocalDateKey(addLocalDays(todayStart, -20));
  const min28Key = toLocalDateKey(addLocalDays(todayStart, -27));
  const min30Key = toLocalDateKey(addLocalDays(todayStart, -29));

  const fatigueMin = normalizeDailyFatigueMinutes(input.dailyFatigueMinutes);
  const dailyGoalMin = normalizeDailyGoalMinutes(input.dailyGoalMinutes);

  const countable = input.sessions.filter(isCountableSession);
  const nonCancelled = input.sessions.filter((s) => s.status !== 'cancelled');

  const dayTotals = new Map<string, number>();
  let todaySec = 0;
  let last7Sec = 0;
  let w2Sec = 0;
  let w3Sec = 0;
  let w4Sec = 0;
  let earliestDay: Date | null = null;
  let lastActiveDay: Date | null = null;

  const mode7Sec = new Map<string, number>();
  const modeLastActiveDay = new Map<string, Date>();

  for (const s of countable) {
    const endDate = parseIsoDate(s.endedAt || s.startedAt) ?? now;
    const endLocalDay = startOfLocalDay(endDate);
    const key = toLocalDateKey(endLocalDay);
    const sec = Math.max(0, Math.floor(s.elapsedSec));

    dayTotals.set(key, (dayTotals.get(key) ?? 0) + sec);
    if (!earliestDay || endLocalDay < earliestDay) earliestDay = endLocalDay;
    if (!lastActiveDay || endLocalDay > lastActiveDay) lastActiveDay = endLocalDay;

    if (key === todayKey) todaySec += sec;
    if (key >= min7Key && key <= todayKey) {
      last7Sec += sec;
      mode7Sec.set(s.modeId, (mode7Sec.get(s.modeId) ?? 0) + sec);
    } else if (key >= min14Key && key < min7Key) {
      w2Sec += sec;
    } else if (key >= min21Key && key < min14Key) {
      w3Sec += sec;
    } else if (key >= min28Key && key < min21Key) {
      w4Sec += sec;
    }

    const prevModeDay = modeLastActiveDay.get(s.modeId);
    if (!prevModeDay || endLocalDay > prevModeDay) {
      modeLastActiveDay.set(s.modeId, endLocalDay);
    }
  }

  const active = input.activeSession ?? null;
  const activePhase = resolveSessionPhase(active);
  const activeFocusSec =
    active && activePhase === 'focus' ? computeActiveElapsedSec(active, nowMs) : 0;
  const activeRecordId = active ? getActiveRoundRecordId(active) : null;
  const activeAlreadyRecorded = activeRecordId
    ? input.sessions.some((s) => s.id === activeRecordId)
    : false;

  const todayWithActiveSec = todaySec + (activeAlreadyRecorded ? 0 : activeFocusSec);
  const todayMinutes = Math.floor(todayWithActiveSec / 60);

  const insights: StudyInsight[] = [];

  // 1. Перегруз за день (overwork_daily)
  if (todayMinutes >= fatigueMin) {
    insights.push({
      id: 'overwork_daily',
      category: 'overwork_daily',
      severity: 'warning',
      priority: 100,
      title: 'Порог усталости достигнут',
      message: `Сегодня уже ${formatHmRu(todayMinutes)} чистого фокуса. После ${formatHmRu(fatigueMin)} усвоение материала резко падает — лучше остановиться и дать мозгу восстановиться до завтра.`,
      metricBadge: formatHmRu(todayMinutes),
    });
  }

  // 2. Длинный марафон без перерыва (continuous_overload)
  const windowStartMs = nowMs - 210 * 60_000;
  const marathonBlocks: Array<{ startMs: number; endMs: number; sec: number }> = [];
  for (const s of countable) {
    const endDate = parseIsoDate(s.endedAt || s.startedAt);
    if (!endDate) continue;
    const endMs = endDate.getTime();
    if (endMs < windowStartMs || endMs > nowMs + 60_000) continue;
    const sec = Math.max(0, Math.floor(s.elapsedSec));
    const startDate = parseIsoDate(s.startedAt);
    const startMs = startDate ? startDate.getTime() : endMs - sec * 1000;
    marathonBlocks.push({ startMs, endMs, sec });
  }
  if (active && activePhase === 'focus' && activeFocusSec >= 60 && !activeAlreadyRecorded) {
    marathonBlocks.push({
      startMs: nowMs - activeFocusSec * 1000,
      endMs: nowMs,
      sec: activeFocusSec,
    });
  }
  marathonBlocks.sort((a, b) => a.startMs - b.startMs);

  let maxClusterSec = 0;
  let clusterSec = 0;
  let clusterEndMs = -Infinity;
  for (const block of marathonBlocks) {
    if (clusterSec === 0 || block.startMs - clusterEndMs < 5 * 60_000) {
      clusterSec += block.sec;
      clusterEndMs = Math.max(clusterEndMs, block.endMs);
    } else {
      clusterSec = block.sec;
      clusterEndMs = block.endMs;
    }
    if (clusterSec > maxClusterSec) maxClusterSec = clusterSec;
  }

  if (activeFocusSec >= 120 * 60 || maxClusterSec >= 150 * 60) {
    const marathonMin = Math.floor(
      Math.max(activeFocusSec >= 120 * 60 ? activeFocusSec : 0, maxClusterSec) / 60,
    );
    insights.push({
      id: 'continuous_overload',
      category: 'continuous_overload',
      severity: 'warning',
      priority: 90,
      title: 'Длинный марафон без отдыха',
      message: `Ты работаешь уже ${formatHmRu(marathonMin)} почти без пауз. Сделай офлайн-перерыв на 15–20 минут вдали от экрана, чтобы вернуть ясность внимания.`,
      metricBadge: `${marathonMin} мин подряд`,
    });
  }

  // 3. Просадка недели / простой (weekly_slump / inactivity_gap)
  const last7Min = Math.round(last7Sec / 60);
  let priorWeeksCount = 0;
  if (earliestDay) {
    const priorWeekEnds = [-7, -14, -21];
    for (const endOffset of priorWeekEnds) {
      if (addLocalDays(todayStart, endOffset) >= earliestDay) {
        priorWeeksCount += 1;
      }
    }
  }
  const safePriorWeeks = Math.max(1, Math.min(3, priorWeeksCount));
  const baselineMin = Math.round((w2Sec + w3Sec + w4Sec) / safePriorWeeks / 60);

  if (baselineMin >= 60 && last7Min <= baselineMin * 0.65) {
    const dropPct = Math.round(((baselineMin - last7Min) / baselineMin) * 100);
    if (dropPct >= 35) {
      insights.push({
        id: 'weekly_slump',
        category: 'weekly_slump',
        severity: 'nudge',
        priority: 75,
        title: 'Спад фокуса за неделю',
        message: `За последние 7 дней ${formatHmRu(last7Min)} против твоей обычной нормы ${formatHmRu(baselineMin)} (−${dropPct}%). Начни хотя бы с одного раунда 25/5, чтобы вернуть ритм.`,
        metricBadge: `−${dropPct}%`,
      });
    }
  } else if (countable.length >= 3 && todayWithActiveSec === 0 && lastActiveDay) {
    const gapDays = diffLocalDays(todayStart, lastActiveDay);
    if (gapDays >= 2) {
      insights.push({
        id: 'inactivity_gap',
        category: 'inactivity_gap',
        severity: 'nudge',
        priority: 74,
        title: 'Пауза в занятиях',
        message: `Уже ${gapDays} ${pluralizeRu(gapDays, 'день', 'дня', 'дней')} без единой фокус-сессии. Запусти короткий блок 25/5, чтобы не растерять привычку.`,
        metricBadge: `${gapDays} дн.`,
      });
    }
  }

  // 4. Поздняя усталость (late_night_fatigue)
  const nightSessions: FocusSession[] = [];
  const daySessions: FocusSession[] = [];
  for (const s of nonCancelled) {
    const startDate = parseIsoDate(s.startedAt || s.endedAt);
    if (!startDate) continue;
    const key = toLocalDateKey(startDate);
    if (key < min30Key || key > todayKey) continue;
    const hour = startDate.getHours();
    if (hour === 23 || (hour >= 0 && hour <= 4)) {
      nightSessions.push(s);
    } else if (hour >= 6 && hour <= 21) {
      daySessions.push(s);
    }
  }

  if (nightSessions.length >= 3 && daySessions.length >= 2) {
    const isBroken = (s: FocusSession) => s.hadBrokenDistraction || s.status === 'broken';
    const nightBrokenRate = nightSessions.filter(isBroken).length / nightSessions.length;
    const dayBrokenRate = daySessions.filter(isBroken).length / daySessions.length;

    const ratedNight = nightSessions
      .map((s) => normalizeFocusQuality(s.focusQuality))
      .filter((q): q is 1 | 2 | 3 => q !== undefined);
    const ratedDay = daySessions
      .map((s) => normalizeFocusQuality(s.focusQuality))
      .filter((q): q is 1 | 2 | 3 => q !== undefined);

    const nightAvgQ =
      ratedNight.length >= 2
        ? ratedNight.reduce((acc, q) => acc + q, 0) / ratedNight.length
        : null;
    const dayAvgQ =
      ratedDay.length >= 2
        ? ratedDay.reduce((acc, q) => acc + q, 0) / ratedDay.length
        : null;

    const brokenWorse = nightBrokenRate - dayBrokenRate >= 0.15 && nightBrokenRate >= 0.25;
    const qualityWorse = nightAvgQ !== null && dayAvgQ !== null && dayAvgQ - nightAvgQ >= 0.4;

    if (brokenWorse || qualityWorse) {
      const nightBrokenPct = Math.round(nightBrokenRate * 100);
      const dayBrokenPct = Math.round(dayBrokenRate * 100);
      const detail = brokenWorse
        ? `после 23:00 срывается ${nightBrokenPct}% сессий против ${dayBrokenPct}% днём`
        : `качество фокуса ночью ${nightAvgQ!.toFixed(1)}/3 против ${dayAvgQ!.toFixed(1)}/3 днём`;
      insights.push({
        id: 'late_night_fatigue',
        category: 'late_night_fatigue',
        severity: 'nudge',
        priority: 65,
        title: 'Поздняя усталость снижает фокус',
        message: `За последние 30 дней ${detail}. Попробуй переносить сложные задачи на более ранние часы.`,
        metricBadge: '23:00–05:00',
      });
    }
  }

  // 5. Перекос по предметам (subject_imbalance)
  if (input.modes.length >= 2 && last7Sec >= 3600) {
    let topMode: FocusMode | null = null;
    let topSec = 0;
    for (const m of input.modes) {
      const sec = mode7Sec.get(m.id) ?? 0;
      if (sec > topSec) {
        topSec = sec;
        topMode = m;
      }
    }
    if (topMode && topSec > 0) {
      const topShare = Math.round((topSec / last7Sec) * 100);
      if (topShare >= 80) {
        let neglectedMode: FocusMode | null = null;
        let maxDaysUnused = 0;
        for (const m of input.modes) {
          if (m.id === topMode.id) continue;
          const lastUsed = modeLastActiveDay.get(m.id);
          const createdDate = parseIsoDate(m.createdAt);
          const refDay = lastUsed ?? (createdDate ? startOfLocalDay(createdDate) : null);
          if (!refDay) continue;
          const daysUnused = diffLocalDays(todayStart, refDay);
          if (daysUnused >= 4 && daysUnused > maxDaysUnused) {
            maxDaysUnused = daysUnused;
            neglectedMode = m;
          }
        }
        if (neglectedMode) {
          insights.push({
            id: 'subject_imbalance',
            category: 'subject_imbalance',
            severity: 'info',
            priority: 55,
            title: 'Перекос по предметам',
            message: `Всю неделю идёт «${topMode.name}» (${topShare}%), а «${neglectedMode.name}» не открывался ${maxDaysUnused} ${pluralizeRu(maxDaysUnused, 'день', 'дня', 'дней')}.`,
            metricBadge: `${topShare}%`,
          });
        }
      }
    }
  }

  // 6. Лучший протокол и пик продуктивности (best_protocol_peak)
  if (countable.length >= 6) {
    const protoMap = new Map<
      StudyProtocolId,
      { count: number; cleanCount: number; qSum: number; qCount: number }
    >();
    const bucketSec: Record<'morning' | 'afternoon' | 'evening' | 'night', { sec: number; count: number }> = {
      morning: { sec: 0, count: 0 },
      afternoon: { sec: 0, count: 0 },
      evening: { sec: 0, count: 0 },
      night: { sec: 0, count: 0 },
    };

    for (const s of countable) {
      const proto = inferLegacySessionProtocol(s);
      const isClean = !s.hadBrokenDistraction && s.status !== 'broken';
      const q = normalizeFocusQuality(s.focusQuality);
      const entry = protoMap.get(proto) ?? { count: 0, cleanCount: 0, qSum: 0, qCount: 0 };
      entry.count += 1;
      if (isClean) entry.cleanCount += 1;
      if (q !== undefined) {
        entry.qSum += q;
        entry.qCount += 1;
      }
      protoMap.set(proto, entry);

      const startDate = parseIsoDate(s.startedAt || s.endedAt);
      if (startDate) {
        const b = resolveBucketId(startDate.getHours());
        bucketSec[b].sec += Math.max(0, Math.floor(s.elapsedSec));
        bucketSec[b].count += 1;
      }
    }

    let bestProto: {
      protocol: StudyProtocolId;
      score: number;
      cleanPct: number;
      avgQ: number | null;
      count: number;
    } | null = null;
    for (const [protocol, acc] of protoMap.entries()) {
      if (acc.count < 2) continue;
      const cleanRate = acc.cleanCount / acc.count;
      const avgQ = acc.qCount > 0 ? acc.qSum / acc.qCount : null;
      const score = cleanRate * 0.6 + ((avgQ ?? 2.0) / 3.0) * 0.4;
      if (!bestProto || score > bestProto.score || (score === bestProto.score && acc.count > bestProto.count)) {
        bestProto = {
          protocol,
          score,
          cleanPct: Math.round(cleanRate * 100),
          avgQ,
          count: acc.count,
        };
      }
    }

    let peakBucket: 'morning' | 'afternoon' | 'evening' | 'night' | null = null;
    let peakSec = 0;
    for (const id of ['morning', 'afternoon', 'evening', 'night'] as const) {
      if (bucketSec[id].count >= 2 && bucketSec[id].sec > peakSec) {
        peakSec = bucketSec[id].sec;
        peakBucket = id;
      }
    }

    if (bestProto && peakBucket) {
      const protoLabel = formatProtocolShortLabel(bestProto.protocol);
      const qualClause =
        bestProto.avgQ !== null ? ` и среднее качество ${bestProto.avgQ.toFixed(1)}/3` : '';
      insights.push({
        id: 'best_protocol_peak',
        category: 'best_protocol_peak',
        severity: 'info',
        priority: 45,
        title: 'Лучший протокол и пик фокуса',
        message: `Лучше всего работает «${protoLabel}» (${bestProto.cleanPct}% чистых сессий${qualClause}), а твой пик концентрации приходится на ${TIME_WINDOW_LABELS[peakBucket]}.`,
        metricBadge: protoLabel,
      });
    }
  }

  // 7. Честный прогресс (positive_momentum)
  const goalSec = dailyGoalMin * 60;
  let goalStreakDays = 0;
  const startCursor =
    (dayTotals.get(todayKey) ?? 0) >= goalSec
      ? todayStart
      : (dayTotals.get(toLocalDateKey(addLocalDays(todayStart, -1))) ?? 0) >= goalSec
        ? addLocalDays(todayStart, -1)
        : null;
  if (startCursor) {
    let cursor = startCursor;
    while ((dayTotals.get(toLocalDateKey(cursor)) ?? 0) >= goalSec) {
      goalStreakDays += 1;
      cursor = addLocalDays(cursor, -1);
    }
  }

  const hasWeeklyGrowth = baselineMin >= 30 && last7Min >= 60 && last7Min >= baselineMin * 1.2;
  if (hasWeeklyGrowth || goalStreakDays >= 3) {
    if (hasWeeklyGrowth) {
      const growthPct = Math.round(((last7Min - baselineMin) / baselineMin) * 100);
      insights.push({
        id: 'positive_momentum',
        category: 'positive_momentum',
        severity: 'positive',
        priority: 35,
        title: 'Отличный темп недели',
        message: `За последние 7 дней набрано ${formatHmRu(last7Min)} — это на ${growthPct}% выше твоей обычной нормы (${formatHmRu(baselineMin)}).`,
        metricBadge: `+${growthPct}%`,
      });
    } else {
      insights.push({
        id: 'positive_momentum',
        category: 'positive_momentum',
        severity: 'positive',
        priority: 35,
        title: 'Стабильное выполнение цели',
        message: `Дневная цель (${dailyGoalMin} мин) выполнена уже ${goalStreakDays} ${pluralizeRu(goalStreakDays, 'день', 'дня', 'дней')} подряд — так держать!`,
        metricBadge: `${goalStreakDays} дн. подряд`,
      });
    }
  }

  return insights.sort((a, b) => b.priority - a.priority);
}
