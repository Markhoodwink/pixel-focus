import {
  extractCustomSoundId,
  isValidCustomSoundId,
  normalizeCustomSoundName,
  normalizeCustomSounds,
  normalizeCycleGoal,
  normalizeFocusQuality,
  normalizeSessionNote,
  normalizeSyncedSettings,
} from './defaults.js';
import {
  computeBreakDurationSec,
  normalizeCustomCycleConfig,
  resolveCycleConfig,
  resolveSessionPhase,
  resolveSessionProtocol,
} from './studyCycles.js';
import {
  ActiveSession,
  CustomSoundTrack,
  FocusSession,
  PublicSyncState,
  SyncMutation,
  SyncState,
} from './types.js';

const MAX_APPLIED_MUTATION_IDS = 2000;
const MAX_STORED_SESSIONS = 5000;
const MAX_STORED_EVENTS = 5000;
const MAX_CUSTOM_SOUNDS = 50;

export function toPublicSyncState(state: SyncState): PublicSyncState {
  return {
    activeSession: state.activeSession,
    modes: state.modes,
    sessions: state.sessions,
    distractionEvents: state.distractionEvents,
    customSounds: normalizeCustomSounds(state.customSounds),
    settings: normalizeSyncedSettings(state.settings, state.updatedAt),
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

function getRoundRecordId(active: ActiveSession): string {
  const round = Math.max(1, Math.floor(active.roundIndex ?? 1));
  return round === 1 ? active.id : `${active.id}-r${round}`;
}

function upsertSessionRecord(sessions: FocusSession[], record: FocusSession): FocusSession[] {
  const existingIdx = sessions.findIndex((s) => s.id === record.id);
  if (existingIdx >= 0) {
    const next = sessions.slice();
    next[existingIdx] = record;
    return next;
  }
  return [record, ...sessions].slice(0, MAX_STORED_SESSIONS);
}

function recordMutationId(ids: string[], id: string): string[] {
  const next = [...ids, id];
  if (next.length > MAX_APPLIED_MUTATION_IDS) {
    return next.slice(next.length - MAX_APPLIED_MUTATION_IDS);
  }
  return next;
}

export function applyMutation(
  state: SyncState,
  mutation: SyncMutation,
): { state: SyncState; applied: boolean } {
  if (state.appliedMutationIds.includes(mutation.id)) {
    return { state, applied: false };
  }

  const nextUpdatedAt =
    mutation.timestamp > state.updatedAt ? mutation.timestamp : state.updatedAt;
  const nextIds = recordMutationId(state.appliedMutationIds, mutation.id);

  switch (mutation.type) {
    case 'mode:create': {
      const exists = state.modes.some((m) => m.id === mutation.payload.mode.id);
      const modes = exists
        ? state.modes
        : [...state.modes, mutation.payload.mode].sort((a, b) => a.order - b.order);
      return {
        applied: true,
        state: { ...state, modes, updatedAt: nextUpdatedAt, appliedMutationIds: nextIds },
      };
    }

    case 'mode:update': {
      const modes = state.modes.map((mode) =>
        mode.id === mutation.payload.id
          ? {
              ...mode,
              name: mutation.payload.name,
              icon: mutation.payload.icon,
              defaultTimerKind: mutation.payload.defaultTimerKind,
              defaultDurationMinutes: mutation.payload.defaultDurationMinutes,
              ...(mutation.payload.defaultProtocol !== undefined
                ? { defaultProtocol: mutation.payload.defaultProtocol }
                : {}),
              ...(mutation.payload.customCycle !== undefined
                ? { customCycle: normalizeCustomCycleConfig(mutation.payload.customCycle) }
                : {}),
              updatedAt: mutation.timestamp,
            }
          : mode,
      );
      return {
        applied: true,
        state: { ...state, modes, updatedAt: nextUpdatedAt, appliedMutationIds: nextIds },
      };
    }

    case 'mode:reorder': {
      const orderMap = new Map<string, number>();
      mutation.payload.orderedIds.forEach((id, idx) => orderMap.set(id, idx));
      const modes = state.modes
        .map((mode) => ({
          ...mode,
          order: orderMap.get(mode.id) ?? mode.order + 1000,
          updatedAt: mutation.timestamp,
        }))
        .sort((a, b) => a.order - b.order)
        .map((mode, idx) => ({ ...mode, order: idx }));
      return {
        applied: true,
        state: { ...state, modes, updatedAt: nextUpdatedAt, appliedMutationIds: nextIds },
      };
    }

    case 'mode:delete': {
      const modes = state.modes
        .filter((mode) => mode.id !== mutation.payload.id)
        .map((mode, idx) => ({ ...mode, order: idx }));
      return {
        applied: true,
        state: { ...state, modes, updatedAt: nextUpdatedAt, appliedMutationIds: nextIds },
      };
    }

    case 'session:start': {
      return {
        applied: true,
        state: {
          ...state,
          activeSession: mutation.payload.session,
          updatedAt: nextUpdatedAt,
          appliedMutationIds: nextIds,
        },
      };
    }

    case 'session:pause': {
      const active = state.activeSession;
      if (!active || active.id !== mutation.payload.sessionId) {
        return {
          applied: true,
          state: { ...state, updatedAt: nextUpdatedAt, appliedMutationIds: nextIds },
        };
      }
      const phase = resolveSessionPhase(active);
      const nextAcc = Math.max(0, Math.floor(mutation.payload.elapsedSec));
      return {
        applied: true,
        state: {
          ...state,
          activeSession:
            phase === 'break'
              ? {
                  ...active,
                  status: 'paused',
                  phaseAccumulatedSec: Math.max(active.phaseAccumulatedSec ?? 0, nextAcc),
                  phaseStartedAt: null,
                  lastResumedAt: null,
                }
              : {
                  ...active,
                  status: 'paused',
                  accumulatedElapsedSec: Math.max(active.accumulatedElapsedSec, nextAcc),
                  phaseAccumulatedSec: Math.max(active.phaseAccumulatedSec ?? 0, nextAcc),
                  lastResumedAt: null,
                  phaseStartedAt: null,
                },
          updatedAt: nextUpdatedAt,
          appliedMutationIds: nextIds,
        },
      };
    }

    case 'session:resume': {
      if (!state.activeSession || state.activeSession.id !== mutation.payload.sessionId) {
        return {
          applied: true,
          state: { ...state, updatedAt: nextUpdatedAt, appliedMutationIds: nextIds },
        };
      }
      return {
        applied: true,
        state: {
          ...state,
          activeSession: {
            ...state.activeSession,
            status: 'running',
            lastResumedAt: mutation.payload.resumedAt,
            phaseStartedAt: mutation.payload.resumedAt,
          },
          updatedAt: nextUpdatedAt,
          appliedMutationIds: nextIds,
        },
      };
    }

    case 'session:finish': {
      const active = state.activeSession;
      if (!active || active.id !== mutation.payload.sessionId) {
        return {
          applied: true,
          state: { ...state, updatedAt: nextUpdatedAt, appliedMutationIds: nextIds },
        };
      }
      const phase = resolveSessionPhase(active);
      const recordId = getRoundRecordId(active);
      const note = normalizeSessionNote(mutation.payload.note);
      const focusQuality = normalizeFocusQuality(mutation.payload.focusQuality);

      if (phase !== 'focus') {
        const existing = state.sessions.find((s) => s.id === recordId);
        const sessions = existing && (note || focusQuality)
          ? upsertSessionRecord(state.sessions, {
              ...existing,
              ...(note ? { note } : {}),
              ...(focusQuality ? { focusQuality } : {}),
            })
          : state.sessions;
        return {
          applied: true,
          state: {
            ...state,
            activeSession: null,
            sessions,
            updatedAt: nextUpdatedAt,
            appliedMutationIds: nextIds,
          },
        };
      }

      const protocol = resolveSessionProtocol(active);
      const cycleGoal = normalizeCycleGoal(active.cycleGoal);
      const existing = state.sessions.find((s) => s.id === recordId);
      const completed: FocusSession = {
        id: recordId,
        modeId: active.modeId,
        modeName: active.modeName,
        modeIcon: active.modeIcon,
        timerKind: active.timerKind,
        targetDurationSec: active.targetDurationSec,
        elapsedSec: Math.max(0, Math.floor(mutation.payload.elapsedSec)),
        status: mutation.payload.status,
        startedAt: active.startedAt,
        endedAt: mutation.payload.endedAt,
        resistedDistractions: active.resistedDistractions,
        snoozedDistractions: active.snoozedDistractions,
        hadBrokenDistraction:
          Boolean(mutation.payload.hadBrokenDistraction) ||
          mutation.payload.status === 'broken',
        protocol,
        ...(cycleGoal ? { cycleGoal } : {}),
        ...(note ?? existing?.note ? { note: note ?? existing?.note } : {}),
        ...(focusQuality ?? existing?.focusQuality
          ? { focusQuality: focusQuality ?? existing?.focusQuality }
          : {}),
      };
      const sessions = upsertSessionRecord(state.sessions, completed);
      return {
        applied: true,
        state: {
          ...state,
          activeSession: null,
          sessions,
          updatedAt: nextUpdatedAt,
          appliedMutationIds: nextIds,
        },
      };
    }

    case 'session:focusComplete': {
      const active = state.activeSession;
      if (!active || active.id !== mutation.payload.sessionId) {
        return {
          applied: true,
          state: { ...state, updatedAt: nextUpdatedAt, appliedMutationIds: nextIds },
        };
      }
      if (resolveSessionPhase(active) !== 'focus') {
        return {
          applied: true,
          state: { ...state, updatedAt: nextUpdatedAt, appliedMutationIds: nextIds },
        };
      }

      const roundIndex = Math.max(1, Math.floor(active.roundIndex ?? 1));
      const protocol = resolveSessionProtocol(active);
      const elapsedSec = Math.max(0, Math.floor(mutation.payload.elapsedSec));
      const recordId = getRoundRecordId(active);
      const alreadyExists = state.sessions.some((s) => s.id === recordId);
      const cycleGoal = normalizeCycleGoal(active.cycleGoal);
      const note = normalizeSessionNote(mutation.payload.note);
      const focusQuality = normalizeFocusQuality(mutation.payload.focusQuality);

      let sessions = state.sessions;
      if (elapsedSec >= 60 || active.timerKind === 'timer') {
        const existing = state.sessions.find((s) => s.id === recordId);
        const completed: FocusSession = {
          id: recordId,
          modeId: active.modeId,
          modeName: active.modeName,
          modeIcon: active.modeIcon,
          timerKind: active.timerKind,
          targetDurationSec: active.targetDurationSec,
          elapsedSec,
          status: 'completed',
          startedAt: active.startedAt,
          endedAt: mutation.payload.endedAt,
          resistedDistractions: active.resistedDistractions,
          snoozedDistractions: active.snoozedDistractions,
          hadBrokenDistraction: false,
          protocol,
          ...(cycleGoal ? { cycleGoal } : {}),
          ...(note ?? existing?.note ? { note: note ?? existing?.note } : {}),
          ...(focusQuality ?? existing?.focusQuality
            ? { focusQuality: focusQuality ?? existing?.focusQuality }
            : {}),
        };
        sessions = upsertSessionRecord(state.sessions, completed);
      }

      const computedBreak = computeBreakDurationSec(
        protocol,
        roundIndex,
        elapsedSec,
        active.customCycle,
      );
      const breakSec =
        typeof mutation.payload.breakDurationSec === 'number' &&
        Number.isFinite(mutation.payload.breakDurationSec) &&
        mutation.payload.breakDurationSec >= 60
          ? Math.min(90 * 60, Math.round(mutation.payload.breakDurationSec))
          : computedBreak.durationSec;

      const startBreakNow = Boolean(mutation.payload.startBreakImmediately);
      const completedRounds = (active.completedFocusRounds ?? 0) + (alreadyExists ? 0 : 1);

      return {
        applied: true,
        state: {
          ...state,
          activeSession: {
            ...active,
            protocol,
            phase: startBreakNow ? 'break' : 'awaiting_break',
            status: startBreakNow ? 'running' : 'paused',
            roundIndex,
            accumulatedElapsedSec: elapsedSec,
            phaseTargetSec: breakSec,
            phaseAccumulatedSec: 0,
            phaseStartedAt: startBreakNow ? mutation.payload.endedAt : null,
            lastResumedAt: startBreakNow ? mutation.payload.endedAt : null,
            completedFocusRounds: completedRounds,
          },
          sessions,
          updatedAt: nextUpdatedAt,
          appliedMutationIds: nextIds,
        },
      };
    }

    case 'session:extendFocus': {
      const active = state.activeSession;
      if (!active || active.id !== mutation.payload.sessionId) {
        return {
          applied: true,
          state: { ...state, updatedAt: nextUpdatedAt, appliedMutationIds: nextIds },
        };
      }
      const extraSec = Math.max(
        60,
        Math.min(3600, Math.floor(mutation.payload.extraSec ?? 300)),
      );
      const phase = resolveSessionPhase(active);
      if (phase === 'awaiting_break') {
        const baseSec = Math.max(active.accumulatedElapsedSec, active.targetDurationSec ?? 0);
        const nextTarget = Math.min(480 * 60, baseSec + extraSec);
        return {
          applied: true,
          state: {
            ...state,
            activeSession: {
              ...active,
              phase: 'focus',
              status: 'running',
              timerKind: 'timer',
              targetDurationSec: nextTarget,
              phaseTargetSec: nextTarget,
              accumulatedElapsedSec: baseSec,
              phaseAccumulatedSec: baseSec,
              lastResumedAt: mutation.payload.extendedAt,
              phaseStartedAt: mutation.payload.extendedAt,
            },
            updatedAt: nextUpdatedAt,
            appliedMutationIds: nextIds,
          },
        };
      }
      if (phase === 'focus' && active.targetDurationSec !== null) {
        const nextTarget = Math.min(480 * 60, active.targetDurationSec + extraSec);
        return {
          applied: true,
          state: {
            ...state,
            activeSession: {
              ...active,
              targetDurationSec: nextTarget,
              phaseTargetSec: nextTarget,
            },
            updatedAt: nextUpdatedAt,
            appliedMutationIds: nextIds,
          },
        };
      }
      return {
        applied: true,
        state: { ...state, updatedAt: nextUpdatedAt, appliedMutationIds: nextIds },
      };
    }

    case 'session:startBreak': {
      const active = state.activeSession;
      if (!active || active.id !== mutation.payload.sessionId) {
        return {
          applied: true,
          state: { ...state, updatedAt: nextUpdatedAt, appliedMutationIds: nextIds },
        };
      }
      const breakSec = Math.max(
        60,
        Math.min(
          90 * 60,
          Math.floor(mutation.payload.breakDurationSec ?? active.phaseTargetSec ?? 300),
        ),
      );
      return {
        applied: true,
        state: {
          ...state,
          activeSession: {
            ...active,
            phase: 'break',
            status: 'running',
            phaseTargetSec: breakSec,
            phaseAccumulatedSec: 0,
            phaseStartedAt: mutation.payload.startedAt,
            lastResumedAt: mutation.payload.startedAt,
          },
          updatedAt: nextUpdatedAt,
          appliedMutationIds: nextIds,
        },
      };
    }

    case 'session:breakComplete': {
      const active = state.activeSession;
      if (
        !active ||
        active.id !== mutation.payload.sessionId ||
        resolveSessionPhase(active) !== 'break'
      ) {
        return {
          applied: true,
          state: { ...state, updatedAt: nextUpdatedAt, appliedMutationIds: nextIds },
        };
      }
      return {
        applied: true,
        state: {
          ...state,
          activeSession: {
            ...active,
            phase: 'awaiting_next_focus',
            status: 'paused',
            phaseAccumulatedSec: active.phaseTargetSec ?? active.phaseAccumulatedSec ?? 0,
            phaseStartedAt: null,
            lastResumedAt: null,
          },
          updatedAt: nextUpdatedAt,
          appliedMutationIds: nextIds,
        },
      };
    }

    case 'session:extendBreak': {
      const active = state.activeSession;
      if (!active || active.id !== mutation.payload.sessionId) {
        return {
          applied: true,
          state: { ...state, updatedAt: nextUpdatedAt, appliedMutationIds: nextIds },
        };
      }
      const extraSec = Math.max(
        60,
        Math.min(3600, Math.floor(mutation.payload.extraSec ?? 300)),
      );
      const phase = resolveSessionPhase(active);
      if (phase === 'awaiting_next_focus') {
        const baseSec = active.phaseTargetSec ?? active.phaseAccumulatedSec ?? 0;
        return {
          applied: true,
          state: {
            ...state,
            activeSession: {
              ...active,
              phase: 'break',
              status: 'running',
              phaseTargetSec: baseSec + extraSec,
              phaseAccumulatedSec: baseSec,
              phaseStartedAt: mutation.payload.extendedAt,
              lastResumedAt: mutation.payload.extendedAt,
            },
            updatedAt: nextUpdatedAt,
            appliedMutationIds: nextIds,
          },
        };
      }
      if (phase === 'break') {
        return {
          applied: true,
          state: {
            ...state,
            activeSession: {
              ...active,
              phaseTargetSec: (active.phaseTargetSec ?? 300) + extraSec,
            },
            updatedAt: nextUpdatedAt,
            appliedMutationIds: nextIds,
          },
        };
      }
      return {
        applied: true,
        state: { ...state, updatedAt: nextUpdatedAt, appliedMutationIds: nextIds },
      };
    }

    case 'session:startNextRound': {
      const active = state.activeSession;
      if (!active || active.id !== mutation.payload.sessionId) {
        return {
          applied: true,
          state: { ...state, updatedAt: nextUpdatedAt, appliedMutationIds: nextIds },
        };
      }
      const protocol = resolveSessionProtocol(active);
      const cfg = resolveCycleConfig(protocol, active.customCycle);
      const nextFocusSec = cfg ? cfg.focusMin * 60 : null;
      const nextGoal =
        mutation.payload.cycleGoal !== undefined
          ? normalizeCycleGoal(mutation.payload.cycleGoal)
          : active.cycleGoal;
      const nextRound = Math.max(1, Math.floor(active.roundIndex ?? 1)) + 1;

      return {
        applied: true,
        state: {
          ...state,
          activeSession: {
            ...active,
            protocol,
            phase: 'focus',
            status: 'running',
            roundIndex: nextRound,
            timerKind: nextFocusSec !== null ? 'timer' : 'stopwatch',
            targetDurationSec: nextFocusSec,
            phaseTargetSec: nextFocusSec,
            startedAt: mutation.payload.startedAt,
            lastResumedAt: mutation.payload.startedAt,
            phaseStartedAt: mutation.payload.startedAt,
            accumulatedElapsedSec: 0,
            phaseAccumulatedSec: 0,
            resistedDistractions: 0,
            snoozedDistractions: 0,
            ...(nextGoal ? { cycleGoal: nextGoal } : { cycleGoal: undefined }),
          },
          updatedAt: nextUpdatedAt,
          appliedMutationIds: nextIds,
        },
      };
    }

    case 'session:cancel': {
      const active = state.activeSession;
      if (!active || active.id !== mutation.payload.sessionId) {
        return {
          applied: true,
          state: { ...state, updatedAt: nextUpdatedAt, appliedMutationIds: nextIds },
        };
      }
      if (resolveSessionPhase(active) !== 'focus') {
        return {
          applied: true,
          state: {
            ...state,
            activeSession: null,
            updatedAt: nextUpdatedAt,
            appliedMutationIds: nextIds,
          },
        };
      }
      const recordId = getRoundRecordId(active);
      const alreadyRecorded = state.sessions.some((s) => s.id === recordId);
      const cancelled: FocusSession = {
        id: recordId,
        modeId: active.modeId,
        modeName: active.modeName,
        modeIcon: active.modeIcon,
        timerKind: active.timerKind,
        targetDurationSec: active.targetDurationSec,
        elapsedSec: Math.max(0, Math.floor(mutation.payload.elapsedSec)),
        status: 'cancelled',
        startedAt: active.startedAt,
        endedAt: mutation.payload.endedAt,
        resistedDistractions: active.resistedDistractions,
        snoozedDistractions: active.snoozedDistractions,
        hadBrokenDistraction: false,
        protocol: resolveSessionProtocol(active),
      };
      const sessions = alreadyRecorded
        ? state.sessions
        : [cancelled, ...state.sessions].slice(0, MAX_STORED_SESSIONS);
      return {
        applied: true,
        state: {
          ...state,
          activeSession: null,
          sessions,
          updatedAt: nextUpdatedAt,
          appliedMutationIds: nextIds,
        },
      };
    }

    case 'distraction:log': {
      const evt = mutation.payload.event;
      const alreadyExists = state.distractionEvents.some((e) => e.id === evt.id);
      const distractionEvents = alreadyExists
        ? state.distractionEvents
        : [evt, ...state.distractionEvents].slice(0, MAX_STORED_EVENTS);
      let activeSession = state.activeSession;
      if (!alreadyExists && activeSession && activeSession.id === evt.sessionId) {
        activeSession = {
          ...activeSession,
          resistedDistractions:
            activeSession.resistedDistractions + (evt.action === 'resisted' ? 1 : 0),
          snoozedDistractions:
            activeSession.snoozedDistractions + (evt.action === 'snoozed' ? 1 : 0),
        };
      }
      return {
        applied: true,
        state: {
          ...state,
          activeSession,
          distractionEvents,
          updatedAt: nextUpdatedAt,
          appliedMutationIds: nextIds,
        },
      };
    }

    case 'settings:update': {
      const hasRulesUpdate = Array.isArray(mutation.payload.distractionRules);
      const hasIdeasUpdate = Array.isArray(mutation.payload.customBreakIdeas);
      const mergedRaw = {
        ...state.settings,
        ...mutation.payload,
        distractionRules: hasRulesUpdate
          ? mutation.payload.distractionRules!.map((rule) => ({ ...rule }))
          : state.settings.distractionRules,
        customBreakIdeas: hasIdeasUpdate
          ? [...mutation.payload.customBreakIdeas!]
          : state.settings.customBreakIdeas,
      };
      const settings = normalizeSyncedSettings(mergedRaw, mutation.payload.updatedAt);
      return {
        applied: true,
        state: {
          ...state,
          settings,
          updatedAt: nextUpdatedAt,
          appliedMutationIds: nextIds,
        },
      };
    }

    case 'sound:add': {
      const candidate = mutation.payload.sound;
      const existingList = normalizeCustomSounds(state.customSounds);
      if (!candidate || !isValidCustomSoundId(candidate.id)) {
        return {
          applied: true,
          state: { ...state, customSounds: existingList, updatedAt: nextUpdatedAt, appliedMutationIds: nextIds },
        };
      }
      const normalizedItem: CustomSoundTrack = {
        id: candidate.id,
        name: normalizeCustomSoundName(candidate.name, candidate.fileName),
        fileName: candidate.fileName.trim().slice(0, 140),
        mimeType: candidate.mimeType || 'audio/mpeg',
        sizeBytes: Math.max(1, Math.round(candidate.sizeBytes)),
        createdAt: candidate.createdAt || mutation.timestamp,
      };
      const filtered = existingList.filter((s) => s.id !== normalizedItem.id);
      const customSounds = [normalizedItem, ...filtered].slice(0, MAX_CUSTOM_SOUNDS);
      return {
        applied: true,
        state: {
          ...state,
          customSounds,
          updatedAt: nextUpdatedAt,
          appliedMutationIds: nextIds,
        },
      };
    }

    case 'sound:rename': {
      const existingList = normalizeCustomSounds(state.customSounds);
      const customSounds = existingList.map((s) =>
        s.id === mutation.payload.id
          ? { ...s, name: normalizeCustomSoundName(mutation.payload.name, s.name) }
          : s,
      );
      return {
        applied: true,
        state: {
          ...state,
          customSounds,
          updatedAt: nextUpdatedAt,
          appliedMutationIds: nextIds,
        },
      };
    }

    case 'sound:delete': {
      const targetId = mutation.payload.id;
      const existingList = normalizeCustomSounds(state.customSounds);
      const customSounds = existingList.filter((s) => s.id !== targetId);
      const activeCustomId = extractCustomSoundId(state.settings.ambientSound);
      const settings =
        activeCustomId === targetId
          ? {
              ...state.settings,
              ambientSound: 'off' as const,
              updatedAt: mutation.timestamp,
            }
          : state.settings;
      return {
        applied: true,
        state: {
          ...state,
          customSounds,
          settings,
          updatedAt: nextUpdatedAt,
          appliedMutationIds: nextIds,
        },
      };
    }

    default:
      // Safely ignore unknown or legacy (e.g. pre-v0.6.0 mascot:*) mutation types
      return { state, applied: false };
  }
}

export function applyMutations(
  initialState: SyncState,
  mutations: SyncMutation[],
): { state: SyncState; appliedIds: string[] } {
  let current = initialState;
  const appliedIds: string[] = [];

  for (const mutation of mutations) {
    const result = applyMutation(current, mutation);
    current = result.state;
    if (result.applied) {
      appliedIds.push(mutation.id);
    }
  }

  return { state: current, appliedIds };
}
