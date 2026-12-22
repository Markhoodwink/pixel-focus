import type {
  FocusIconId,
  FocusMode,
  FocusQuality,
  FocusSession,
  StudyProtocolId,
  SyncState,
  TimerKind,
} from './types.js';

export type WorkType = 'active' | 'review' | 'passive';
export type PhysicsSubkind = 'variant' | 'problems' | 'review' | 'lecture';
export type OlympiadName = 'Физтех' | 'Росатом' | 'ВсОШ' | 'МОШ' | 'Всесиб' | 'Другое';

export interface OlympiadMeta {
  olympiad: OlympiadName;
  yearStage?: string;
  variant?: string;
}

export type CheckFormat = 'criteria' | 'answer_only' | 'unchecked';
export type FatigueLevel = 1 | 2 | 3;
export type BreakContext = 'light_move' | 'bed_dark' | 'phone' | 'none';
export type ProblemStatus = 'solved_clean' | 'solved_hard' | 'self_fixed' | 'unsolved';

export type ProblemErrorTag =
  | 'arithmetic_x2'
  | 'sign_transfer'
  | 'misread_condition'
  | 'no_proof'
  | 'unknown_model'
  | 'out_of_time';

export interface SessionProblemEntry {
  id: string;
  number: string;
  status: ProblemStatus;
  score?: number | null;
  maxScore?: number | null;
  errorTags: ProblemErrorTag[];
  check30sPassed: boolean;
  addToResolveQueue: boolean;
  resolveDelayDays?: 7 | 14;
  note?: string;
}

export interface ResolveAttempt {
  attemptedAt: string;
  result: 'solved_self' | 'failed';
  note?: string;
}

export interface ResolveQueueItem {
  id: string;
  sourceSessionId: string;
  createdAt: string;
  updatedAt: string;
  olympiadLabel: string;
  problemNumber: string;
  originalStatus: ProblemStatus;
  errorTags: ProblemErrorTag[];
  note?: string;
  dueAt: string;
  status: 'pending' | 'resolved';
  attempts: ResolveAttempt[];
}

export interface SessionReviewPayload {
  sessionId: string;
  workType?: WorkType;
  isDraft?: boolean;
  topic?: string | null;
  olympiadMeta?: OlympiadMeta | null;
  checkFormat?: CheckFormat | null;
  focusQuality?: FocusQuality | null;
  fatigueAfter?: FatigueLevel | null;
  breakContext?: BreakContext | null;
  nextStep?: string | null;
  note?: string | null;
  problems?: SessionProblemEntry[];
}

export interface PhysicsModeTemplate {
  name: string;
  icon: FocusIconId;
  defaultProtocol: StudyProtocolId;
  defaultTimerKind: TimerKind;
  defaultDurationMinutes: number;
  workType: WorkType;
  physicsSubkind: PhysicsSubkind;
  perProblemEnabled: boolean;
}

export const MAX_TOPIC_LENGTH = 120;
export const MAX_NEXT_STEP_LENGTH = 160;
export const MAX_PROBLEM_NOTE_LENGTH = 180;
export const MAX_RESOLVE_QUEUE_ITEMS = 500;
export const DAY_MS = 24 * 60 * 60 * 1000;

export const WORK_TYPE_OPTIONS: ReadonlyArray<{
  id: WorkType;
  label: string;
  hint: string;
}> = [
  { id: 'active', label: 'Активно', hint: 'Решение вариантов, задач, практика' },
  { id: 'review', label: 'Разбор / ошибки', hint: 'Сверка с критериями, перерешивание, реестр' },
  { id: 'passive', label: 'Пассивно', hint: 'Вебинар, теория, лекции' },
];

export const OLYMPIAD_NAMES: readonly OlympiadName[] = [
  'Физтех',
  'Росатом',
  'ВсОШ',
  'МОШ',
  'Всесиб',
  'Другое',
];

export const CHECK_FORMAT_OPTIONS: ReadonlyArray<{ id: CheckFormat; label: string }> = [
  { id: 'criteria', label: 'По критериям' },
  { id: 'answer_only', label: 'Только ответ' },
  { id: 'unchecked', label: 'Не проверял' },
];

export const FOCUS_QUALITY_OPTIONS: ReadonlyArray<{ value: FocusQuality; label: string }> = [
  { value: 1, label: '1 · Рвано' },
  { value: 2, label: '2 · Норм' },
  { value: 3, label: '3 · Поток' },
];

export const FATIGUE_AFTER_OPTIONS: ReadonlyArray<{ value: FatigueLevel; label: string }> = [
  { value: 1, label: '1 · Легко' },
  { value: 2, label: '2 · Средне' },
  { value: 3, label: '3 · Тяжело' },
];

export const BREAK_CONTEXT_OPTIONS: ReadonlyArray<{ id: BreakContext; label: string }> = [
  { id: 'light_move', label: 'Свет + движение' },
  { id: 'bed_dark', label: 'Кровать + темнота' },
  { id: 'phone', label: 'Телефон' },
  { id: 'none', label: 'Нет' },
];

export const PROBLEM_STATUS_OPTIONS: ReadonlyArray<{ id: ProblemStatus; label: string; shortLabel: string }> = [
  { id: 'solved_clean', label: 'Решил чисто', shortLabel: 'Чисто' },
  { id: 'solved_hard', label: 'Решил тяжело (в копилку)', shortLabel: 'Тяжело' },
  { id: 'self_fixed', label: 'Ошибка, нашёл сам', shortLabel: 'Сам испр.' },
  { id: 'unsolved', label: 'Не решил', shortLabel: 'Не решил' },
];

export const PROBLEM_ERROR_TAG_OPTIONS: ReadonlyArray<{ id: ProblemErrorTag; label: string }> = [
  { id: 'arithmetic_x2', label: 'Арифметика / ×2' },
  { id: 'sign_transfer', label: 'Знак / перенос' },
  { id: 'misread_condition', label: 'Не понял условие / термины' },
  { id: 'no_proof', label: 'Нет доказательства / вывода' },
  { id: 'unknown_model', label: 'Не знал конструкцию / модель' },
  { id: 'out_of_time', label: 'Не хватило времени' },
];

export const PHYSICS_MODE_TEMPLATES: readonly PhysicsModeTemplate[] = [
  {
    name: 'физика — вариант',
    icon: 'target',
    defaultProtocol: 'ultradian_90_20',
    defaultTimerKind: 'timer',
    defaultDurationMinutes: 90,
    workType: 'active',
    physicsSubkind: 'variant',
    perProblemEnabled: true,
  },
  {
    name: 'физика — задачи',
    icon: 'flask',
    defaultProtocol: 'deep_50_10',
    defaultTimerKind: 'timer',
    defaultDurationMinutes: 50,
    workType: 'active',
    physicsSubkind: 'problems',
    perProblemEnabled: true,
  },
  {
    name: 'физика — разбор/ошибки',
    icon: 'pencil',
    defaultProtocol: 'deep_50_10',
    defaultTimerKind: 'timer',
    defaultDurationMinutes: 50,
    workType: 'review',
    physicsSubkind: 'review',
    perProblemEnabled: false,
  },
  {
    name: 'физика — веб/теория',
    icon: 'book',
    defaultProtocol: 'deep_50_10',
    defaultTimerKind: 'timer',
    defaultDurationMinutes: 50,
    workType: 'passive',
    physicsSubkind: 'lecture',
    perProblemEnabled: false,
  },
];

const VALID_WORK_TYPES = new Set<WorkType>(['active', 'review', 'passive']);
const VALID_PHYSICS_SUBKINDS = new Set<PhysicsSubkind>(['variant', 'problems', 'review', 'lecture']);
const VALID_OLYMPIADS = new Set<OlympiadName>(OLYMPIAD_NAMES);
const VALID_CHECK_FORMATS = new Set<CheckFormat>(['criteria', 'answer_only', 'unchecked']);
const VALID_BREAK_CONTEXTS = new Set<BreakContext>(['light_move', 'bed_dark', 'phone', 'none']);
const VALID_PROBLEM_STATUSES = new Set<ProblemStatus>([
  'solved_clean',
  'solved_hard',
  'self_fixed',
  'unsolved',
]);
const VALID_ERROR_TAGS = new Set<ProblemErrorTag>([
  'arithmetic_x2',
  'sign_transfer',
  'misread_condition',
  'no_proof',
  'unknown_model',
  'out_of_time',
]);

const REVIEW_NAME_RE = /разбор|ошибк|перереш|реестр/i;
const PASSIVE_NAME_RE = /веб|теор|лекц/i;
const PHYSICS_NAME_RE = /физик/i;
const VARIANT_NAME_RE = /вариант/i;
const PROBLEMS_NAME_RE = /задач/i;

export function normalizeWorkType(value?: unknown): WorkType | undefined {
  return typeof value === 'string' && VALID_WORK_TYPES.has(value as WorkType)
    ? (value as WorkType)
    : undefined;
}

export function normalizePhysicsSubkind(value?: unknown): PhysicsSubkind | null | undefined {
  if (value === null) return null;
  return typeof value === 'string' && VALID_PHYSICS_SUBKINDS.has(value as PhysicsSubkind)
    ? (value as PhysicsSubkind)
    : undefined;
}

export function inferWorkType(
  mode?: Partial<Pick<FocusMode, 'name' | 'workType' | 'physicsSubkind'>> | null,
): WorkType {
  if (!mode) return 'active';
  const explicit = normalizeWorkType(mode.workType);
  if (explicit) return explicit;
  if (mode.physicsSubkind === 'review') return 'review';
  if (mode.physicsSubkind === 'lecture') return 'passive';
  if (mode.physicsSubkind === 'variant' || mode.physicsSubkind === 'problems') return 'active';
  const name = (mode.name ?? '').trim();
  if (REVIEW_NAME_RE.test(name)) return 'review';
  if (PASSIVE_NAME_RE.test(name)) return 'passive';
  return 'active';
}

export function isPhysicsMode(
  mode?: Partial<Pick<FocusMode, 'name' | 'physicsSubkind'>> | null,
): boolean {
  if (!mode) return false;
  if (mode.physicsSubkind) return true;
  return PHYSICS_NAME_RE.test((mode.name ?? '').trim());
}

export function isVariantPhysicsMode(
  mode?: Partial<Pick<FocusMode, 'name' | 'physicsSubkind'>> | null,
): boolean {
  if (!mode) return false;
  if (mode.physicsSubkind === 'variant') return true;
  const name = (mode.name ?? '').trim();
  return PHYSICS_NAME_RE.test(name) && VARIANT_NAME_RE.test(name);
}

export function supportsPerProblemInput(
  mode?: Partial<Pick<FocusMode, 'name' | 'physicsSubkind' | 'perProblemEnabled'>> | null,
): boolean {
  if (!mode) return false;
  if (typeof mode.perProblemEnabled === 'boolean') return mode.perProblemEnabled;
  if (mode.physicsSubkind === 'variant' || mode.physicsSubkind === 'problems') return true;
  if (mode.physicsSubkind === 'review' || mode.physicsSubkind === 'lecture') return false;
  const name = (mode.name ?? '').trim();
  return PHYSICS_NAME_RE.test(name) && (VARIANT_NAME_RE.test(name) || PROBLEMS_NAME_RE.test(name));
}

export function getMissingPhysicsTemplates(
  existingModes: ReadonlyArray<Pick<FocusMode, 'name' | 'physicsSubkind'>>,
): PhysicsModeTemplate[] {
  const existingNames = new Set(existingModes.map((m) => m.name.trim().toLocaleLowerCase('ru-RU')));
  const existingSubkinds = new Set(
    existingModes.map((m) => m.physicsSubkind).filter((s): s is PhysicsSubkind => Boolean(s)),
  );
  return PHYSICS_MODE_TEMPLATES.filter((tpl) => {
    if (existingNames.has(tpl.name.toLocaleLowerCase('ru-RU'))) return false;
    if (existingSubkinds.has(tpl.physicsSubkind)) return false;
    return true;
  });
}

function normalizeShortText(value: unknown, maxLen: number): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim().slice(0, maxLen).trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

export function normalizeOlympiadMeta(value?: unknown): OlympiadMeta | null | undefined {
  if (value === null) return null;
  if (!value || typeof value !== 'object') return undefined;
  const rec = value as Record<string, unknown>;
  if (typeof rec.olympiad !== 'string' || !VALID_OLYMPIADS.has(rec.olympiad as OlympiadName)) {
    return undefined;
  }
  const yearStage = normalizeShortText(rec.yearStage, 40);
  const variant = normalizeShortText(rec.variant, 24);
  return {
    olympiad: rec.olympiad as OlympiadName,
    ...(yearStage ? { yearStage } : {}),
    ...(variant ? { variant } : {}),
  };
}

export function normalizeCheckFormat(value?: unknown): CheckFormat | null | undefined {
  if (value === null) return null;
  return typeof value === 'string' && VALID_CHECK_FORMATS.has(value as CheckFormat)
    ? (value as CheckFormat)
    : undefined;
}

export function normalizeFatigueAfter(value?: unknown): FatigueLevel | null | undefined {
  if (value === null) return null;
  return value === 1 || value === 2 || value === 3 ? value : undefined;
}

export function normalizeBreakContext(value?: unknown): BreakContext | null | undefined {
  if (value === null) return null;
  return typeof value === 'string' && VALID_BREAK_CONTEXTS.has(value as BreakContext)
    ? (value as BreakContext)
    : undefined;
}

export function normalizeErrorTags(raw?: unknown): ProblemErrorTag[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<ProblemErrorTag>();
  const out: ProblemErrorTag[] = [];
  for (const tag of raw) {
    if (typeof tag === 'string' && VALID_ERROR_TAGS.has(tag as ProblemErrorTag)) {
      const typed = tag as ProblemErrorTag;
      if (!seen.has(typed)) {
        seen.add(typed);
        out.push(typed);
      }
    }
  }
  return out;
}

function normalizeFiniteScore(value: unknown): number | null | undefined {
  if (value === null || value === undefined || value === '') return null;
  if (typeof value !== 'number' || !Number.isFinite(value)) return undefined;
  return Math.max(0, Math.min(1000, Math.round(value * 10) / 10));
}

export function normalizeSessionProblems(raw?: unknown): SessionProblemEntry[] {
  if (!Array.isArray(raw)) return [];
  const out: SessionProblemEntry[] = [];
  const seenIds = new Set<string>();
  for (let i = 0; i < raw.length; i += 1) {
    const item = raw[i];
    if (!item || typeof item !== 'object') continue;
    const rec = item as Record<string, unknown>;
    const rawId = normalizeShortText(rec.id, 64) ?? `p-${i + 1}`;
    const id = seenIds.has(rawId) ? `${rawId}-${i + 1}` : rawId;
    seenIds.add(id);
    const number = normalizeShortText(rec.number, 24) ?? String(i + 1);
    const status: ProblemStatus =
      typeof rec.status === 'string' && VALID_PROBLEM_STATUSES.has(rec.status as ProblemStatus)
        ? (rec.status as ProblemStatus)
        : 'unsolved';
    const score = normalizeFiniteScore(rec.score);
    const maxScore = normalizeFiniteScore(rec.maxScore);
    const resolveDelayDays: 7 | 14 = rec.resolveDelayDays === 14 ? 14 : 7;
    const note = normalizeShortText(rec.note, MAX_PROBLEM_NOTE_LENGTH);
    out.push({
      id,
      number,
      status,
      ...(score !== undefined ? { score } : {}),
      ...(maxScore !== undefined ? { maxScore } : {}),
      errorTags: normalizeErrorTags(rec.errorTags),
      check30sPassed: Boolean(rec.check30sPassed),
      addToResolveQueue: Boolean(rec.addToResolveQueue),
      resolveDelayDays,
      ...(note ? { note } : {}),
    });
    if (out.length >= 40) break;
  }
  return out;
}

export function normalizeResolveQueue(raw?: unknown): ResolveQueueItem[] {
  if (!Array.isArray(raw)) return [];
  const seenIds = new Set<string>();
  const out: ResolveQueueItem[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Record<string, unknown>;
    const id = normalizeShortText(rec.id, 120);
    const problemNumber = normalizeShortText(rec.problemNumber, 24);
    if (!id || !problemNumber || seenIds.has(id)) continue;
    seenIds.add(id);
    const sourceSessionId = typeof rec.sourceSessionId === 'string' ? rec.sourceSessionId.trim().slice(0, 120) : '';
    const createdAt = typeof rec.createdAt === 'string' && rec.createdAt ? rec.createdAt : new Date().toISOString();
    const updatedAt = typeof rec.updatedAt === 'string' && rec.updatedAt ? rec.updatedAt : createdAt;
    const olympiadLabel = normalizeShortText(rec.olympiadLabel, 120) ?? 'Физика';
    const originalStatus: ProblemStatus =
      typeof rec.originalStatus === 'string' && VALID_PROBLEM_STATUSES.has(rec.originalStatus as ProblemStatus)
        ? (rec.originalStatus as ProblemStatus)
        : 'unsolved';
    const dueAt = typeof rec.dueAt === 'string' && rec.dueAt ? rec.dueAt : addDaysIso(createdAt, 7);
    const status: 'pending' | 'resolved' = rec.status === 'resolved' ? 'resolved' : 'pending';
    const note = normalizeShortText(rec.note, MAX_PROBLEM_NOTE_LENGTH);
    const attemptsRaw = Array.isArray(rec.attempts) ? rec.attempts : [];
    const attempts: ResolveAttempt[] = [];
    for (const att of attemptsRaw) {
      if (!att || typeof att !== 'object') continue;
      const a = att as Record<string, unknown>;
      const result: 'solved_self' | 'failed' = a.result === 'solved_self' ? 'solved_self' : 'failed';
      const attemptedAt = typeof a.attemptedAt === 'string' && a.attemptedAt ? a.attemptedAt : updatedAt;
      const attNote = normalizeShortText(a.note, MAX_PROBLEM_NOTE_LENGTH);
      attempts.push({
        attemptedAt,
        result,
        ...(attNote ? { note: attNote } : {}),
      });
    }
    out.push({
      id,
      sourceSessionId,
      createdAt,
      updatedAt,
      olympiadLabel,
      problemNumber,
      originalStatus,
      errorTags: normalizeErrorTags(rec.errorTags),
      ...(note ? { note } : {}),
      dueAt,
      status,
      attempts,
    });
    if (out.length >= MAX_RESOLVE_QUEUE_ITEMS) break;
  }
  return out;
}

export function formatWorkTypeLabel(workType?: WorkType): string {
  switch (workType) {
    case 'review':
      return 'Разбор / ошибки';
    case 'passive':
      return 'Пассивно';
    case 'active':
    default:
      return 'Активно';
  }
}

export function formatOlympiadLabel(meta?: OlympiadMeta | null): string {
  if (!meta) return '';
  const head = [meta.olympiad, meta.yearStage].filter(Boolean).join(' ');
  return meta.variant ? `${head} · ${meta.variant}` : head;
}

export function formatCheckFormatLabel(format?: CheckFormat | null): string {
  return CHECK_FORMAT_OPTIONS.find((o) => o.id === format)?.label ?? '—';
}

export function formatFatigueLabel(level?: FatigueLevel | null): string {
  return FATIGUE_AFTER_OPTIONS.find((o) => o.value === level)?.label ?? '—';
}

export function formatBreakContextLabel(ctx?: BreakContext | null): string {
  return BREAK_CONTEXT_OPTIONS.find((o) => o.id === ctx)?.label ?? '—';
}

export function formatProblemStatusLabel(status: ProblemStatus): string {
  return PROBLEM_STATUS_OPTIONS.find((o) => o.id === status)?.label ?? status;
}

export function formatProblemStatusShortLabel(status: ProblemStatus): string {
  return PROBLEM_STATUS_OPTIONS.find((o) => o.id === status)?.shortLabel ?? status;
}

export function formatErrorTagLabel(tag: ProblemErrorTag): string {
  return PROBLEM_ERROR_TAG_OPTIONS.find((o) => o.id === tag)?.label ?? tag;
}

export function canSaveSessionReview(input: {
  focusQuality?: FocusQuality | null;
  topic?: string | null;
  olympiadMeta?: OlympiadMeta | null;
  nextStep?: string | null;
  note?: string | null;
}): boolean {
  const hasQuality = input.focusQuality === 1 || input.focusQuality === 2 || input.focusQuality === 3;
  if (!hasQuality) return false;
  const hasTopic = Boolean(input.topic?.trim());
  const hasOlympiad = Boolean(input.olympiadMeta?.olympiad);
  const hasNextStep = Boolean(input.nextStep?.trim());
  const hasNote = Boolean(input.note?.trim());
  return hasTopic || hasOlympiad || hasNextStep || hasNote;
}

export function addDaysIso(baseIso: string, days: number): string {
  const parsed = Date.parse(baseIso);
  const baseMs = Number.isNaN(parsed) ? Date.now() : parsed;
  return new Date(baseMs + Math.max(1, Math.round(days)) * DAY_MS).toISOString();
}

export function getResolveOverdueState(
  item: Pick<ResolveQueueItem, 'createdAt' | 'dueAt' | 'status'>,
  nowMs = Date.now(),
): { isOverdue: boolean; isOver14Days: boolean; overdueDays: number } {
  if (item.status !== 'pending') {
    return { isOverdue: false, isOver14Days: false, overdueDays: 0 };
  }
  const dueMs = Date.parse(item.dueAt);
  const createdMs = Date.parse(item.createdAt);
  if (Number.isNaN(dueMs)) {
    return { isOverdue: false, isOver14Days: false, overdueDays: 0 };
  }
  const isOverdue = nowMs > dueMs;
  const overdueDays = isOverdue ? Math.max(1, Math.floor((nowMs - dueMs) / DAY_MS)) : 0;
  const ageDays = Number.isNaN(createdMs) ? 0 : Math.floor((nowMs - createdMs) / DAY_MS);
  const isOver14Days = isOverdue && (overdueDays >= 14 || ageDays >= 14);
  return { isOverdue, isOver14Days, overdueDays };
}

export function applySessionUpdateReview(
  state: SyncState,
  payload: SessionReviewPayload,
  timestamp: string,
  nextUpdatedAt: string,
  nextIds: string[],
): { state: SyncState; applied: boolean } {
  const idx = state.sessions.findIndex((s) => s.id === payload.sessionId);
  if (idx < 0) {
    return {
      applied: true,
      state: { ...state, updatedAt: nextUpdatedAt, appliedMutationIds: nextIds },
    };
  }
  const existing = state.sessions[idx];
  const updated: FocusSession = { ...existing };

  if (payload.workType !== undefined) {
    const wt = normalizeWorkType(payload.workType);
    if (wt) updated.workType = wt;
  }
  if (payload.topic !== undefined) {
    const topic = normalizeShortText(payload.topic, MAX_TOPIC_LENGTH);
    if (topic) updated.topic = topic;
    else delete updated.topic;
  }
  if (payload.olympiadMeta !== undefined) {
    const meta = normalizeOlympiadMeta(payload.olympiadMeta);
    if (meta) updated.olympiadMeta = meta;
    else delete updated.olympiadMeta;
  }
  if (payload.checkFormat !== undefined) {
    const cf = normalizeCheckFormat(payload.checkFormat);
    if (cf) updated.checkFormat = cf;
    else delete updated.checkFormat;
  }
  if (payload.focusQuality !== undefined) {
    if (payload.focusQuality === 1 || payload.focusQuality === 2 || payload.focusQuality === 3) {
      updated.focusQuality = payload.focusQuality;
    } else {
      delete updated.focusQuality;
    }
  }
  if (payload.fatigueAfter !== undefined) {
    const fat = normalizeFatigueAfter(payload.fatigueAfter);
    if (fat) updated.fatigueAfter = fat;
    else delete updated.fatigueAfter;
  }
  if (payload.breakContext !== undefined) {
    const bc = normalizeBreakContext(payload.breakContext);
    if (bc) updated.breakContext = bc;
    else delete updated.breakContext;
  }
  if (payload.nextStep !== undefined) {
    const ns = normalizeShortText(payload.nextStep, MAX_NEXT_STEP_LENGTH);
    if (ns) updated.nextStep = ns;
    else delete updated.nextStep;
  }
  if (payload.note !== undefined) {
    const note = normalizeShortText(payload.note, 200);
    if (note) updated.note = note;
    else delete updated.note;
  }
  if (payload.problems !== undefined) {
    updated.problems = normalizeSessionProblems(payload.problems);
  }

  if (payload.isDraft === true) {
    updated.isDraft = true;
  } else if (canSaveSessionReview(updated)) {
    updated.isDraft = false;
  } else if (existing.isDraft === true || payload.isDraft === false) {
    updated.isDraft = true;
  }

  const sessions = state.sessions.slice();
  sessions[idx] = updated;

  const queue = normalizeResolveQueue(state.resolveQueue).slice();
  if (updated.problems && updated.problems.length > 0) {
    const sessionLabel =
      formatOlympiadLabel(updated.olympiadMeta) || updated.topic || updated.modeName;
    for (const problem of updated.problems) {
      if (!problem.addToResolveQueue) continue;
      const numKey = problem.number.trim().toLocaleLowerCase('ru-RU');
      const existingQueueIdx = queue.findIndex(
        (q) =>
          q.sourceSessionId === updated.id &&
          q.problemNumber.trim().toLocaleLowerCase('ru-RU') === numKey,
      );
      if (existingQueueIdx >= 0) {
        queue[existingQueueIdx] = {
          ...queue[existingQueueIdx],
          olympiadLabel: sessionLabel,
          originalStatus: problem.status,
          errorTags: problem.errorTags,
          ...(problem.note ? { note: problem.note } : { note: undefined }),
          updatedAt: timestamp,
        };
      } else {
        const delayDays = problem.resolveDelayDays === 14 ? 14 : 7;
        queue.unshift({
          id: `rq-${updated.id}-${problem.id}`,
          sourceSessionId: updated.id,
          createdAt: timestamp,
          updatedAt: timestamp,
          olympiadLabel: sessionLabel,
          problemNumber: problem.number,
          originalStatus: problem.status,
          errorTags: problem.errorTags,
          ...(problem.note ? { note: problem.note } : {}),
          dueAt: addDaysIso(timestamp, delayDays),
          status: 'pending',
          attempts: [],
        });
      }
    }
  }

  return {
    applied: true,
    state: {
      ...state,
      sessions,
      resolveQueue: queue.slice(0, MAX_RESOLVE_QUEUE_ITEMS),
      updatedAt: nextUpdatedAt,
      appliedMutationIds: nextIds,
    },
  };
}

export function applyResolveQueueAdd(
  state: SyncState,
  rawItem: ResolveQueueItem,
  timestamp: string,
  nextUpdatedAt: string,
  nextIds: string[],
): { state: SyncState; applied: boolean } {
  const queue = normalizeResolveQueue(state.resolveQueue);
  const normalizedList = normalizeResolveQueue([
    {
      ...rawItem,
      createdAt: rawItem.createdAt || timestamp,
      updatedAt: rawItem.updatedAt || timestamp,
    },
  ]);
  const item = normalizedList[0];
  if (!item) {
    return {
      applied: true,
      state: { ...state, updatedAt: nextUpdatedAt, appliedMutationIds: nextIds },
    };
  }
  const numKey = item.problemNumber.trim().toLocaleLowerCase('ru-RU');
  const duplicate = queue.some(
    (q) =>
      q.id === item.id ||
      (item.sourceSessionId.length > 0 &&
        q.sourceSessionId === item.sourceSessionId &&
        q.problemNumber.trim().toLocaleLowerCase('ru-RU') === numKey),
  );
  const nextQueue = duplicate
    ? queue
    : [item, ...queue].slice(0, MAX_RESOLVE_QUEUE_ITEMS);
  return {
    applied: true,
    state: {
      ...state,
      resolveQueue: nextQueue,
      updatedAt: nextUpdatedAt,
      appliedMutationIds: nextIds,
    },
  };
}

export function applyResolveQueueAttempt(
  state: SyncState,
  payload: {
    itemId: string;
    result: 'solved_self' | 'failed';
    nextDelayDays?: 7 | 14;
    note?: string;
  },
  timestamp: string,
  nextUpdatedAt: string,
  nextIds: string[],
): { state: SyncState; applied: boolean } {
  const queue = normalizeResolveQueue(state.resolveQueue);
  const idx = queue.findIndex((q) => q.id === payload.itemId);
  if (idx < 0) {
    return {
      applied: true,
      state: { ...state, updatedAt: nextUpdatedAt, appliedMutationIds: nextIds },
    };
  }
  const current = queue[idx];
  const note = normalizeShortText(payload.note, MAX_PROBLEM_NOTE_LENGTH);
  const attempt: ResolveAttempt = {
    attemptedAt: timestamp,
    result: payload.result === 'solved_self' ? 'solved_self' : 'failed',
    ...(note ? { note } : {}),
  };
  const nextDelay = payload.nextDelayDays === 14 ? 14 : 7;
  const updated: ResolveQueueItem = {
    ...current,
    updatedAt: timestamp,
    attempts: [...current.attempts, attempt],
    ...(attempt.result === 'solved_self'
      ? { status: 'resolved' as const }
      : {
          status: 'pending' as const,
          dueAt: addDaysIso(timestamp, nextDelay),
        }),
  };
  const nextQueue = queue.slice();
  nextQueue[idx] = updated;
  return {
    applied: true,
    state: {
      ...state,
      resolveQueue: nextQueue,
      updatedAt: nextUpdatedAt,
      appliedMutationIds: nextIds,
    },
  };
}

export function applyResolveQueueDelete(
  state: SyncState,
  itemId: string,
  nextUpdatedAt: string,
  nextIds: string[],
): { state: SyncState; applied: boolean } {
  const nextQueue = normalizeResolveQueue(state.resolveQueue).filter((q) => q.id !== itemId);
  return {
    applied: true,
    state: {
      ...state,
      resolveQueue: nextQueue,
      updatedAt: nextUpdatedAt,
      appliedMutationIds: nextIds,
    },
  };
}
