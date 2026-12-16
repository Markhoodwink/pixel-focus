import {
  extractCustomSoundId,
  isValidCustomSoundId,
  normalizeCustomSoundName,
  normalizeCustomSounds,
  normalizeSessionNote,
  normalizeSyncedSettings,
} from './defaults.js';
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
            status: 'paused',
            accumulatedElapsedSec: Math.max(
              state.activeSession.accumulatedElapsedSec,
              mutation.payload.elapsedSec,
            ),
            lastResumedAt: null,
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
      const alreadyRecorded = state.sessions.some((s) => s.id === active.id);
      const note = normalizeSessionNote(mutation.payload.note);
      const completed: FocusSession = {
        id: active.id,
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
        ...(note ? { note } : {}),
      };
      const sessions = alreadyRecorded
        ? state.sessions
        : [completed, ...state.sessions].slice(0, MAX_STORED_SESSIONS);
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

    case 'session:cancel': {
      const active = state.activeSession;
      if (!active || active.id !== mutation.payload.sessionId) {
        return {
          applied: true,
          state: { ...state, updatedAt: nextUpdatedAt, appliedMutationIds: nextIds },
        };
      }
      const alreadyRecorded = state.sessions.some((s) => s.id === active.id);
      const cancelled: FocusSession = {
        id: active.id,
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
      const mergedRaw = {
        ...state.settings,
        ...mutation.payload,
        distractionRules: hasRulesUpdate
          ? mutation.payload.distractionRules!.map((rule) => ({ ...rule }))
          : state.settings.distractionRules,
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
