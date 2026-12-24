import { parseLocalDateKey } from './honestAnalytics.js';
import { inferWorkType, normalizeWorkType, type WorkType } from './olympiad.js';
import { isCountableSession, toLocalDateKey } from './stats.js';
import { resolveSessionPhase } from './studyCycles.js';
import type { ActiveSession, FocusMode, FocusSession, SyncState } from './types.js';

export type DailyWrapUpOutcome = 'done' | 'partial' | 'missed';
export type DailyWrapUpEnergy = 1 | 2 | 3;
export type DailyWrapUpBlocker =
  | 'none'
  | 'fatigue'
  | 'phone'
  | 'hard_start'
  | 'school_chores'
  | 'stuck_problem';

export interface OffTimerLogEntry {
  id: string;
  modeId: string;
  modeName: string;
  workType: WorkType;
  durationMin: number;
  artifact: string;
}

export interface DailyWrapUp {
  dateKey: string;
  createdAt: string;
  updatedAt: string;
  dayOutcome: DailyWrapUpOutcome;
  energyEvening: DailyWrapUpEnergy;
  blockers: DailyWrapUpBlocker[];
  offTimerEntries: OffTimerLogEntry[];
  mainResult: string;
  nextDayFirstStep?: string;
}

export interface DailyWrapUpUpsertPayload {
  dateKey: string;
  dayOutcome: DailyWrapUpOutcome;
  energyEvening: DailyWrapUpEnergy;
  blockers: DailyWrapUpBlocker[];
  offTimerEntries?: OffTimerLogEntry[];
  mainResult: string;
  nextDayFirstStep?: string | null;
}

export const DEFAULT_DAILY_WRAPUP_ENABLED = true;
export const DEFAULT_DAILY_WRAPUP_TIME = '21:30';
export const MIN_OFF_TIMER_DURATION_MIN = 5;
export const MAX_OFF_TIMER_DURATION_MIN = 240;
export const OFF_TIMER_QUICK_MINUTES: readonly number[] = [15, 25, 30, 45, 60];
export const MAX_OFF_TIMER_ENTRIES_PER_DAY = 20;
export const MAX_WRAPUP_STORED_DAYS = 365;
export const MAX_OFF_TIMER_ARTIFACT_LENGTH = 160;
export const MAX_WRAPUP_MAIN_RESULT_LENGTH = 240;
export const MAX_WRAPUP_NEXT_STEP_LENGTH = 160;

export const DAILY_WRAPUP_OUTCOME_OPTIONS: ReadonlyArray<{
  id: DailyWrapUpOutcome;
  label: string;
  shortLabel: string;
}> = [
  { id: 'done', label: 'План выполнен', shortLabel: 'Выполнен' },
  { id: 'partial', label: 'Частично', shortLabel: 'Частично' },
  { id: 'missed', label: 'День сорван / отдых', shortLabel: 'Сорван / отдых' },
];

export const DAILY_WRAPUP_ENERGY_OPTIONS: ReadonlyArray<{
  value: DailyWrapUpEnergy;
  label: string;
}> = [
  { value: 1, label: '1 · Выжат' },
  { value: 2, label: '2 · Норм' },
  { value: 3, label: '3 · Есть запас' },
];

export const DAILY_WRAPUP_BLOCKER_OPTIONS: ReadonlyArray<{
  id: DailyWrapUpBlocker;
  label: string;
}> = [
  { id: 'none', label: 'Ничего' },
  { id: 'fatigue', label: 'Недосып / усталость' },
  { id: 'phone', label: 'Телефон' },
  { id: 'hard_start', label: 'Тяжёлый старт' },
  { id: 'school_chores', label: 'Школа / дела' },
  { id: 'stuck_problem', label: 'Застрял на задаче' },
];

const DATE_KEY_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const TIME_HHMM_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;

const VALID_OUTCOMES = new Set<DailyWrapUpOutcome>(['done', 'partial', 'missed']);
const VALID_BLOCKERS = new Set<DailyWrapUpBlocker>([
  'none',
  'fatigue',
  'phone',
  'hard_start',
  'school_chores',
  'stuck_problem',
]);

function trimClamped(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen).trim();
}

export function isValidDateKey(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  const match = DATE_KEY_RE.exec(value);
  if (!match) return false;
  const y = Number(match[1]);
  const m = Number(match[2]);
  const d = Number(match[3]);
  if (m < 1 || m > 12 || d < 1 || d > 31) return false;
  const parsed = new Date(y, m - 1, d);
  return (
    parsed.getFullYear() === y &&
    parsed.getMonth() === m - 1 &&
    parsed.getDate() === d
  );
}

export function normalizeDailyWrapUpEnabled(value?: unknown): boolean {
  return typeof value === 'boolean' ? value : DEFAULT_DAILY_WRAPUP_ENABLED;
}

export function normalizeDailyWrapUpTime(value?: unknown): string {
  if (typeof value !== 'string') return DEFAULT_DAILY_WRAPUP_TIME;
  const trimmed = value.trim();
  return TIME_HHMM_RE.test(trimmed) ? trimmed : DEFAULT_DAILY_WRAPUP_TIME;
}

export function normalizeDailyWrapUpOutcome(value?: unknown): DailyWrapUpOutcome {
  return typeof value === 'string' && VALID_OUTCOMES.has(value as DailyWrapUpOutcome)
    ? (value as DailyWrapUpOutcome)
    : 'partial';
}

export function normalizeDailyWrapUpEnergy(value?: unknown): DailyWrapUpEnergy {
  return value === 1 || value === 2 || value === 3 ? value : 2;
}

export function normalizeDailyWrapUpBlockers(raw?: unknown): DailyWrapUpBlocker[] {
  if (!Array.isArray(raw)) return ['none'];
  const seen = new Set<DailyWrapUpBlocker>();
  const out: DailyWrapUpBlocker[] = [];
  for (const item of raw) {
    if (typeof item === 'string' && VALID_BLOCKERS.has(item as DailyWrapUpBlocker)) {
      const typed = item as DailyWrapUpBlocker;
      if (!seen.has(typed)) {
        seen.add(typed);
        out.push(typed);
      }
    }
  }
  const nonNone = out.filter((b) => b !== 'none');
  if (nonNone.length > 0) return nonNone;
  return ['none'];
}

export function clampOffTimerDurationMin(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return 25;
  }
  return Math.max(
    MIN_OFF_TIMER_DURATION_MIN,
    Math.min(MAX_OFF_TIMER_DURATION_MIN, Math.round(value)),
  );
}

export function normalizeOffTimerEntries(
  raw?: unknown,
  modes?: readonly FocusMode[],
): OffTimerLogEntry[] {
  if (!Array.isArray(raw)) return [];
  const modeById = new Map((modes ?? []).map((m) => [m.id, m]));
  const seenIds = new Set<string>();
  const out: OffTimerLogEntry[] = [];

  for (let i = 0; i < raw.length; i += 1) {
    const item = raw[i];
    if (!item || typeof item !== 'object') continue;
    const rec = item as Record<string, unknown>;
    const artifact = trimClamped(rec.artifact, MAX_OFF_TIMER_ARTIFACT_LENGTH);
    if (!artifact) continue; // Anti-vague: strip entries without concrete artifact

    const modeId = trimClamped(rec.modeId, 120) || 'custom';
    const matchedMode = modeById.get(modeId);
    const modeName = trimClamped(rec.modeName, 120) || matchedMode?.name || 'Вне таймера';
    const workType: WorkType =
      normalizeWorkType(rec.workType) ?? inferWorkType(matchedMode ?? { name: modeName });
    const rawId = trimClamped(rec.id, 120) || `off-${i + 1}`;
    const id = seenIds.has(rawId) ? `${rawId}-${i + 1}` : rawId;
    seenIds.add(id);

    out.push({
      id,
      modeId,
      modeName,
      workType,
      durationMin: clampOffTimerDurationMin(rec.durationMin),
      artifact,
    });
    if (out.length >= MAX_OFF_TIMER_ENTRIES_PER_DAY) break;
  }

  return out;
}

export function normalizeDailyWrapUps(
  raw?: unknown,
  modes?: readonly FocusMode[],
): Record<string, DailyWrapUp> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const entries: Array<[string, DailyWrapUp]> = [];

  for (const [key, val] of Object.entries(raw as Record<string, unknown>)) {
    if (!isValidDateKey(key) || !val || typeof val !== 'object') continue;
    const rec = val as Record<string, unknown>;
    const createdAt =
      typeof rec.createdAt === 'string' && rec.createdAt.length > 0
        ? rec.createdAt
        : new Date().toISOString();
    const updatedAt =
      typeof rec.updatedAt === 'string' && rec.updatedAt.length > 0
        ? rec.updatedAt
        : createdAt;
    const mainResult = trimClamped(rec.mainResult, MAX_WRAPUP_MAIN_RESULT_LENGTH);
    const nextDayFirstStep = trimClamped(rec.nextDayFirstStep, MAX_WRAPUP_NEXT_STEP_LENGTH);

    entries.push([
      key,
      {
        dateKey: key,
        createdAt,
        updatedAt,
        dayOutcome: normalizeDailyWrapUpOutcome(rec.dayOutcome),
        energyEvening: normalizeDailyWrapUpEnergy(rec.energyEvening),
        blockers: normalizeDailyWrapUpBlockers(rec.blockers),
        offTimerEntries: normalizeOffTimerEntries(rec.offTimerEntries, modes),
        mainResult,
        ...(nextDayFirstStep ? { nextDayFirstStep } : {}),
      },
    ]);
  }

  entries.sort((a, b) => (a[0] < b[0] ? 1 : a[0] > b[0] ? -1 : 0));
  const trimmed = entries.slice(0, MAX_WRAPUP_STORED_DAYS);
  const out: Record<string, DailyWrapUp> = {};
  for (const [k, v] of trimmed) {
    out[k] = v;
  }
  return out;
}

export function formatDailyWrapUpOutcomeLabel(outcome: DailyWrapUpOutcome): string {
  return DAILY_WRAPUP_OUTCOME_OPTIONS.find((o) => o.id === outcome)?.label ?? outcome;
}

export function formatDailyWrapUpOutcomeShortLabel(outcome: DailyWrapUpOutcome): string {
  return DAILY_WRAPUP_OUTCOME_OPTIONS.find((o) => o.id === outcome)?.shortLabel ?? outcome;
}

export function formatDailyWrapUpEnergyLabel(energy: DailyWrapUpEnergy): string {
  return DAILY_WRAPUP_ENERGY_OPTIONS.find((o) => o.value === energy)?.label ?? `${energy}/3`;
}

export function formatDailyWrapUpBlockerLabel(blocker: DailyWrapUpBlocker): string {
  return DAILY_WRAPUP_BLOCKER_OPTIONS.find((o) => o.id === blocker)?.label ?? blocker;
}

export function canSaveDailyWrapUp(input: {
  dayOutcome: DailyWrapUpOutcome | null | undefined;
  energyEvening: DailyWrapUpEnergy | null | undefined;
  mainResult: string;
  offTimerEntries?: readonly Pick<OffTimerLogEntry, 'artifact'>[];
}): boolean {
  if (!input.dayOutcome || !VALID_OUTCOMES.has(input.dayOutcome)) return false;
  if (input.energyEvening !== 1 && input.energyEvening !== 2 && input.energyEvening !== 3) {
    return false;
  }
  if (
    (input.dayOutcome === 'done' || input.dayOutcome === 'partial') &&
    input.mainResult.trim().length === 0
  ) {
    return false;
  }
  if (input.offTimerEntries?.some((entry) => entry.artifact.trim().length === 0)) {
    return false;
  }
  return true;
}

export function applyDailyWrapUpUpsert(
  state: SyncState,
  payload: DailyWrapUpUpsertPayload,
  timestamp: string,
  nextUpdatedAt: string,
  nextIds: string[],
): { state: SyncState; applied: boolean } {
  if (!isValidDateKey(payload?.dateKey)) {
    return {
      applied: true,
      state: { ...state, updatedAt: nextUpdatedAt, appliedMutationIds: nextIds },
    };
  }

  const currentMap = normalizeDailyWrapUps(state.dailyWrapUps, state.modes);
  const existing = currentMap[payload.dateKey];
  const mainResult = trimClamped(payload.mainResult, MAX_WRAPUP_MAIN_RESULT_LENGTH);
  const nextDayFirstStep = trimClamped(payload.nextDayFirstStep, MAX_WRAPUP_NEXT_STEP_LENGTH);

  const entry: DailyWrapUp = {
    dateKey: payload.dateKey,
    createdAt: existing?.createdAt ?? timestamp,
    updatedAt: timestamp,
    dayOutcome: normalizeDailyWrapUpOutcome(payload.dayOutcome),
    energyEvening: normalizeDailyWrapUpEnergy(payload.energyEvening),
    blockers: normalizeDailyWrapUpBlockers(payload.blockers),
    offTimerEntries: normalizeOffTimerEntries(payload.offTimerEntries, state.modes),
    mainResult,
    ...(nextDayFirstStep ? { nextDayFirstStep } : {}),
  };

  const merged: Record<string, DailyWrapUp> = {
    ...currentMap,
    [payload.dateKey]: entry,
  };

  return {
    applied: true,
    state: {
      ...state,
      dailyWrapUps: normalizeDailyWrapUps(merged, state.modes),
      updatedAt: nextUpdatedAt,
      appliedMutationIds: nextIds,
    },
  };
}

export function shouldFireDailyWrapUpReminder(input: {
  settings: { dailyWrapUpEnabled?: boolean; dailyWrapUpTime?: string };
  dailyWrapUps?: Record<string, DailyWrapUp>;
  activeSession: ActiveSession | null;
  now?: Date;
  lastNotifiedDateKey?: string | null;
}): boolean {
  if (!normalizeDailyWrapUpEnabled(input.settings.dailyWrapUpEnabled)) {
    return false;
  }
  const now = input.now ?? new Date();
  const todayKey = toLocalDateKey(now);
  if (input.lastNotifiedDateKey === todayKey) {
    return false;
  }
  if (input.dailyWrapUps && input.dailyWrapUps[todayKey]) {
    return false;
  }
  const targetTime = normalizeDailyWrapUpTime(input.settings.dailyWrapUpTime);
  const [hh, mm] = targetTime.split(':').map(Number);
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const targetMinutes = hh * 60 + mm;
  if (nowMinutes < targetMinutes) {
    return false;
  }
  if (
    input.activeSession &&
    resolveSessionPhase(input.activeSession) === 'focus' &&
    input.activeSession.status === 'running'
  ) {
    return false;
  }
  return true;
}

function getYesterdayDate(base: Date): Date {
  return new Date(base.getFullYear(), base.getMonth(), base.getDate() - 1);
}

export function getDailyWrapUpStatus(
  dailyWrapUps: Record<string, DailyWrapUp> | undefined,
  now = new Date(),
): {
  todayKey: string;
  yesterdayKey: string;
  isSavedToday: boolean;
  showPendingDot: boolean;
  canOfferYesterday: boolean;
} {
  const todayKey = toLocalDateKey(now);
  const yesterdayKey = toLocalDateKey(getYesterdayDate(now));
  const isSavedToday = Boolean(dailyWrapUps?.[todayKey]);
  const isSavedYesterday = Boolean(dailyWrapUps?.[yesterdayKey]);
  return {
    todayKey,
    yesterdayKey,
    isSavedToday,
    showPendingDot: !isSavedToday && now.getHours() >= 21,
    canOfferYesterday: now.getHours() < 12 && !isSavedYesterday,
  };
}

export function getMorningFirstStepCue(
  dailyWrapUps: Record<string, DailyWrapUp> | undefined,
  now = new Date(),
): { sourceDateKey: string; todayKey: string; text: string } | null {
  if (!dailyWrapUps) return null;
  const todayKey = toLocalDateKey(now);
  const yesterdayKey = toLocalDateKey(getYesterdayDate(now));
  const text = dailyWrapUps[yesterdayKey]?.nextDayFirstStep?.trim() ?? '';
  if (!text) return null;
  return { sourceDateKey: yesterdayKey, todayKey, text };
}

export interface DayTimerAnchor {
  dateKey: string;
  totalTimerSec: number;
  byMode: Array<{ modeId: string; modeName: string; totalSec: number }>;
  draftSessions: FocusSession[];
}

export function computeDayTimerAnchor(
  sessions: readonly FocusSession[],
  modes: readonly FocusMode[],
  dateKey: string,
): DayTimerAnchor {
  const modeById = new Map(modes.map((m) => [m.id, m]));
  const byModeAcc = new Map<string, { modeId: string; modeName: string; totalSec: number }>();
  const draftSessions: FocusSession[] = [];
  let totalTimerSec = 0;

  for (const s of sessions) {
    if (!isCountableSession(s)) continue;
    const ms = Date.parse(s.endedAt || s.startedAt);
    if (Number.isNaN(ms)) continue;
    if (toLocalDateKey(new Date(ms)) !== dateKey) continue;

    const sec = Math.max(0, Math.floor(s.elapsedSec));
    totalTimerSec += sec;
    const modeName = modeById.get(s.modeId)?.name ?? s.modeName;
    const prev = byModeAcc.get(s.modeId);
    if (prev) {
      prev.totalSec += sec;
    } else {
      byModeAcc.set(s.modeId, { modeId: s.modeId, modeName, totalSec: sec });
    }
    if (s.isDraft === true) {
      draftSessions.push(s);
    }
  }

  const byMode = Array.from(byModeAcc.values()).sort((a, b) => b.totalSec - a.totalSec);
  return { dateKey, totalTimerSec, byMode, draftSessions };
}

export interface OffTimerPeriodSummary {
  offTimerTotalMin: number;
  offTimerActiveMin: number;
  offTimerReviewMin: number;
  offTimerPassiveMin: number;
  offTimerEntriesCount: number;
  filledDaysCount: number;
  totalDaysInRange: number;
  filledDaysPercent: number | null;
  wrapUps: DailyWrapUp[];
  offTimerRows: Array<{ dateKey: string; entry: OffTimerLogEntry }>;
}

function countDaysInclusive(fromKey: string, toKey: string): number {
  const from = parseLocalDateKey(fromKey);
  const to = parseLocalDateKey(toKey);
  const diff = Math.round(
    (Date.UTC(to.getFullYear(), to.getMonth(), to.getDate()) -
      Date.UTC(from.getFullYear(), from.getMonth(), from.getDate())) /
      86_400_000,
  );
  return Math.max(1, diff + 1);
}

export function computeOffTimerPeriodSummary(input: {
  dailyWrapUps?: Record<string, DailyWrapUp>;
  fromDateKey: string;
  toDateKey: string;
}): OffTimerPeriodSummary {
  const totalDaysInRange = countDaysInclusive(input.fromDateKey, input.toDateKey);
  const wrapUps: DailyWrapUp[] = [];
  const offTimerRows: Array<{ dateKey: string; entry: OffTimerLogEntry }> = [];
  let offTimerTotalMin = 0;
  let offTimerActiveMin = 0;
  let offTimerReviewMin = 0;
  let offTimerPassiveMin = 0;

  if (input.dailyWrapUps) {
    for (const [dateKey, wrap] of Object.entries(input.dailyWrapUps)) {
      if (!isValidDateKey(dateKey)) continue;
      if (dateKey < input.fromDateKey || dateKey > input.toDateKey) continue;
      wrapUps.push(wrap);
      for (const entry of wrap.offTimerEntries) {
        const mins = clampOffTimerDurationMin(entry.durationMin);
        offTimerTotalMin += mins;
        if (entry.workType === 'review') offTimerReviewMin += mins;
        else if (entry.workType === 'passive') offTimerPassiveMin += mins;
        else offTimerActiveMin += mins;
        offTimerRows.push({ dateKey, entry });
      }
    }
  }

  wrapUps.sort((a, b) => (a.dateKey < b.dateKey ? 1 : a.dateKey > b.dateKey ? -1 : 0));
  offTimerRows.sort((a, b) =>
    a.dateKey < b.dateKey ? 1 : a.dateKey > b.dateKey ? -1 : 0,
  );

  const filledDaysCount = wrapUps.length;
  const filledDaysPercent =
    totalDaysInRange > 0 ? Math.round((filledDaysCount / totalDaysInRange) * 100) : null;

  return {
    offTimerTotalMin,
    offTimerActiveMin,
    offTimerReviewMin,
    offTimerPassiveMin,
    offTimerEntriesCount: offTimerRows.length,
    filledDaysCount,
    totalDaysInRange,
    filledDaysPercent,
    wrapUps,
    offTimerRows,
  };
}
