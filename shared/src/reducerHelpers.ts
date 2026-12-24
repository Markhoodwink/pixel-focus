import { normalizeDailyWrapUps } from './dailyWrapUp.js';
import {
  normalizeCustomSounds,
  normalizeFocusQuality,
  normalizeCycleGoal,
  normalizeSessionNote,
  normalizeSyncedSettings,
} from './defaults.js';
import { normalizeMobileScreenTime } from './mobileScreenTime.js';
import { inferWorkType, normalizeResolveQueue } from './olympiad.js';
import {
  computeBreakDurationSec,
  resolveSessionPhase,
  resolveSessionProtocol,
} from './studyCycles.js';
import {
  ActiveSession,
  FocusMode,
  FocusSession,
  PublicSyncState,
  SyncedSettings,
  SyncState,
} from './types.js';

export const MAX_APPLIED_MUTATION_IDS = 2000;
export const MAX_STORED_SESSIONS = 5000;
export const MAX_STORED_EVENTS = 5000;
export const MAX_CUSTOM_SOUNDS = 50;

export function toPublicSyncState(state: SyncState): PublicSyncState {
  const mobileScreenTime = normalizeMobileScreenTime(state.mobileScreenTime);
  return {
    activeSession: state.activeSession,
    modes: state.modes,
    sessions: state.sessions,
    distractionEvents: state.distractionEvents,
    customSounds: normalizeCustomSounds(state.customSounds),
    settings: normalizeSyncedSettings(state.settings, state.updatedAt),
    ...(mobileScreenTime ? { mobileScreenTime } : {}),
    resolveQueue: normalizeResolveQueue(state.resolveQueue),
    dailyWrapUps: normalizeDailyWrapUps(state.dailyWrapUps, state.modes),
    lastAuditExportAt: state.lastAuditExportAt ?? null,
    lastNotebookExportAt: state.lastNotebookExportAt ?? null,
    updatedAt: state.updatedAt,
  };
}

export function computeActiveElapsedSec(
  session: ActiveSession,
  nowMs = Date.now(),
): number {
  if (session.status !== 'running' || !session.lastResumedAt) {
    return Math.max(0, Math.floor(session.accumulatedElapsedSec));
  }
  const resumedMs = Date.parse(session.lastResumedAt);
  if (Number.isNaN(resumedMs)) {
    return Math.max(0, Math.floor(session.accumulatedElapsedSec));
  }
  const deltaSec = Math.max(0, Math.floor((nowMs - resumedMs) / 1000));
  return Math.max(0, Math.floor(session.accumulatedElapsedSec) + deltaSec);
}

export function computeRemainingSec(
  session: ActiveSession,
  nowMs = Date.now(),
): number | null {
  if (session.timerKind !== 'timer' || session.targetDurationSec === null) {
    return null;
  }
  const elapsed = computeActiveElapsedSec(session, nowMs);
  return Math.max(0, session.targetDurationSec - elapsed);
}

export function computePhaseElapsedSec(
  session: ActiveSession,
  nowMs = Date.now(),
): number {
  const phase = resolveSessionPhase(session);
  if (phase === 'focus') {
    return computeActiveElapsedSec(session, nowMs);
  }
  const baseAcc = Math.max(0, Math.floor(session.phaseAccumulatedSec ?? 0));
  if (phase !== 'break') {
    return Math.max(0, Math.floor(session.phaseAccumulatedSec ?? session.accumulatedElapsedSec));
  }
  const startedIso = session.phaseStartedAt ?? session.lastResumedAt;
  if (session.status !== 'running' || !startedIso) {
    return baseAcc;
  }
  const startedMs = Date.parse(startedIso);
  if (Number.isNaN(startedMs)) {
    return baseAcc;
  }
  const deltaSec = Math.max(0, Math.floor((nowMs - startedMs) / 1000));
  return baseAcc + deltaSec;
}

export function computePhaseRemainingSec(
  session: ActiveSession,
  nowMs = Date.now(),
): number | null {
  const phase = resolveSessionPhase(session);
  const protocol = resolveSessionProtocol(session);
  if (phase === 'focus') {
    if (protocol === 'flowmodoro' || protocol === 'stopwatch' || session.timerKind === 'stopwatch') {
      return null;
    }
    const target = session.phaseTargetSec ?? session.targetDurationSec;
    if (target === null || target === undefined) {
      return null;
    }
    return Math.max(0, target - computeActiveElapsedSec(session, nowMs));
  }
  if (phase === 'break') {
    const target = session.phaseTargetSec ?? 300;
    return Math.max(0, target - computePhaseElapsedSec(session, nowMs));
  }
  if (phase === 'awaiting_break') {
    return session.phaseTargetSec ?? 300;
  }
  return 0;
}

export function getRoundRecordId(active: ActiveSession): string {
  const round = Math.max(1, Math.floor(active.roundIndex ?? 1));
  return round === 1 ? active.id : `${active.id}-r${round}`;
}

export function resolveRoundRecordId(active: ActiveSession): string {
  return active.lastSavedRoundSessionId ?? getRoundRecordId(active);
}

export function buildRoundSessionRecord(params: {
  active: ActiveSession;
  recordId: string;
  existing: FocusSession | undefined;
  elapsedSec: number;
  endedAt: string;
  status: FocusSession['status'];
  hadBrokenDistraction: boolean;
  note?: string;
  focusQuality?: FocusSession['focusQuality'];
  modes?: FocusMode[];
}): FocusSession {
  const { active, recordId, existing, elapsedSec, endedAt, status, hadBrokenDistraction } = params;
  const protocol = resolveSessionProtocol(active);
  const cycleGoal = normalizeCycleGoal(active.cycleGoal);
  const note = normalizeSessionNote(params.note) ?? existing?.note;
  const focusQuality = normalizeFocusQuality(params.focusQuality) ?? existing?.focusQuality;
  const matchedMode = params.modes?.find((m) => m.id === active.modeId);
  const workType =
    active.workType ??
    existing?.workType ??
    inferWorkType(matchedMode ?? { name: active.modeName });
  const hasFilledSummary = Boolean(
    focusQuality &&
      (note || existing?.topic || existing?.olympiadMeta || existing?.nextStep),
  );
  const isDraft =
    existing?.isDraft === false
      ? false
      : elapsedSec >= 60 && status !== 'cancelled'
        ? !hasFilledSummary
        : existing?.isDraft;
  return {
    id: recordId,
    modeId: active.modeId,
    modeName: active.modeName,
    modeIcon: active.modeIcon,
    timerKind: active.timerKind,
    targetDurationSec: active.targetDurationSec,
    elapsedSec,
    status,
    startedAt: existing?.startedAt ?? active.startedAt,
    endedAt,
    resistedDistractions: active.resistedDistractions,
    snoozedDistractions: active.snoozedDistractions,
    hadBrokenDistraction,
    protocol,
    workType,
    ...(isDraft !== undefined ? { isDraft } : {}),
    ...(cycleGoal ? { cycleGoal } : {}),
    ...(note ? { note } : {}),
    ...(focusQuality ? { focusQuality } : {}),
    ...(existing?.topic ? { topic: existing.topic } : {}),
    ...(existing?.olympiadMeta ? { olympiadMeta: existing.olympiadMeta } : {}),
    ...(existing?.checkFormat ? { checkFormat: existing.checkFormat } : {}),
    ...(existing?.fatigueAfter ? { fatigueAfter: existing.fatigueAfter } : {}),
    ...(existing?.breakContext ? { breakContext: existing.breakContext } : {}),
    ...(existing?.nextStep ? { nextStep: existing.nextStep } : {}),
    ...(existing?.problems ? { problems: existing.problems } : {}),
  };
}

export function resolveBreakDurationSec(
  active: ActiveSession,
  roundIndex: number,
  focusedSec: number,
  requestedSec?: number,
): number {
  if (typeof requestedSec === 'number' && Number.isFinite(requestedSec) && requestedSec >= 60) {
    return Math.min(90 * 60, Math.round(requestedSec));
  }
  const protocol = resolveSessionProtocol(active);
  return computeBreakDurationSec(protocol, roundIndex, focusedSec, active.customCycle).durationSec;
}

export function upsertSessionRecord(sessions: FocusSession[], record: FocusSession): FocusSession[] {
  const existingIdx = sessions.findIndex((s) => s.id === record.id);
  if (existingIdx >= 0) {
    const next = sessions.slice();
    next[existingIdx] = record;
    return next;
  }
  return [record, ...sessions].slice(0, MAX_STORED_SESSIONS);
}

export function recordMutationId(ids: string[], id: string): string[] {
  const next = [...ids, id];
  if (next.length > MAX_APPLIED_MUTATION_IDS) {
    return next.slice(next.length - MAX_APPLIED_MUTATION_IDS);
  }
  return next;
}

export function withStatePatch(
  state: SyncState,
  nextUpdatedAt: string,
  nextIds: string[],
  patch: Partial<SyncState> = {},
): { state: SyncState; applied: boolean } {
  return {
    applied: true,
    state: { ...state, ...patch, updatedAt: nextUpdatedAt, appliedMutationIds: nextIds },
  };
}

export function applySettingsUpdate(
  state: SyncState,
  payload: Partial<Omit<SyncedSettings, 'updatedAt'>> & { updatedAt: string },
  nextUpdatedAt: string,
  nextIds: string[],
): { state: SyncState; applied: boolean } {
  const hasRulesUpdate = Array.isArray(payload.distractionRules);
  const hasIdeasUpdate = Array.isArray(payload.customBreakIdeas);
  const hasMusicUpdate = Array.isArray(payload.musicWhitelistPatterns);
  const syncGoalPatch: Partial<SyncedSettings> = {};
  if (payload.weekdayGoalMin !== undefined && payload.dailyGoalMinutes === undefined) {
    syncGoalPatch.dailyGoalMinutes = payload.weekdayGoalMin;
  } else if (payload.dailyGoalMinutes !== undefined && payload.weekdayGoalMin === undefined) {
    syncGoalPatch.weekdayGoalMin = payload.dailyGoalMinutes;
  }
  const mergedRaw = {
    ...state.settings,
    ...payload,
    ...syncGoalPatch,
    distractionRules: hasRulesUpdate
      ? payload.distractionRules!.map((rule) => ({ ...rule }))
      : state.settings.distractionRules,
    customBreakIdeas: hasIdeasUpdate
      ? [...payload.customBreakIdeas!]
      : state.settings.customBreakIdeas,
    musicWhitelistPatterns: hasMusicUpdate
      ? [...payload.musicWhitelistPatterns!]
      : state.settings.musicWhitelistPatterns,
  };
  const settings = normalizeSyncedSettings(mergedRaw, payload.updatedAt);
  return withStatePatch(state, nextUpdatedAt, nextIds, { settings });
}

export function applyExportMarkTimestamp(
  state: SyncState,
  payload: { kind: 'audit' | 'notebook'; exportedAt: string },
  timestamp: string,
  nextUpdatedAt: string,
  nextIds: string[],
): { state: SyncState; applied: boolean } {
  const iso =
    typeof payload.exportedAt === 'string' && payload.exportedAt.length > 0
      ? payload.exportedAt
      : timestamp;
  if (payload.kind === 'audit') {
    return withStatePatch(state, nextUpdatedAt, nextIds, { lastAuditExportAt: iso });
  }
  if (payload.kind === 'notebook') {
    return withStatePatch(state, nextUpdatedAt, nextIds, { lastNotebookExportAt: iso });
  }
  return withStatePatch(state, nextUpdatedAt, nextIds);
}
