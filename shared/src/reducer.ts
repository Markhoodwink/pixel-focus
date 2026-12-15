import { normalizeInterfaceStyle, normalizeMascotState } from './defaults.js';
import {
  computeMascotUnlocks,
  isAccessoryUnlocked,
  isFlameColorUnlocked,
} from './mascot.js';
import { isCountableSession } from './stats.js';
import {
  ActiveSession,
  FocusSession,
  PublicSyncState,
  SyncMutation,
  SyncState,
} from './types.js';

const MAX_APPLIED_MUTATION_IDS = 2000;
const MAX_STORED_SESSIONS = 5000;
const MAX_STORED_EVENTS = 5000;

export function toPublicSyncState(state: SyncState): PublicSyncState {
  return {
    activeSession: state.activeSession,
    modes: state.modes,
    sessions: state.sessions,
    distractionEvents: state.distractionEvents,
    settings: {
      ...state.settings,
      interfaceStyle: normalizeInterfaceStyle(state.settings.interfaceStyle),
    },
    mascot: normalizeMascotState(state.mascot),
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
      };
      const sessions = alreadyRecorded
        ? state.sessions
        : [completed, ...state.sessions].slice(0, MAX_STORED_SESSIONS);
      let mascot = normalizeMascotState(state.mascot);
      if (!alreadyRecorded) {
        const isClean =
          !completed.hadBrokenDistraction && completed.status !== 'broken';
        const hasPriorCountable = state.sessions.some(isCountableSession);
        let treatsEarned = 0;
        if (completed.elapsedSec >= 2700 && isClean) {
          treatsEarned = 2;
        } else if (completed.elapsedSec >= 900) {
          treatsEarned = 1;
        } else if (!hasPriorCountable && completed.elapsedSec >= 60 && isClean) {
          treatsEarned = 1;
        }
        const xpEarned =
          Math.floor(completed.elapsedSec / 60) * 2 +
          (isClean && completed.elapsedSec >= 60 ? 10 : 0);
        mascot = {
          ...mascot,
          treats: mascot.treats + treatsEarned,
          totalXp: mascot.totalXp + xpEarned,
        };
      }
      return {
        applied: true,
        state: {
          ...state,
          activeSession: null,
          sessions,
          mascot,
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
      let mascot = normalizeMascotState(state.mascot);
      if (!alreadyExists && evt.action === 'resisted') {
        let consecutiveResisted = 0;
        for (const item of distractionEvents) {
          if (item.action !== 'resisted') {
            break;
          }
          consecutiveResisted += 1;
        }
        const bonusTreat =
          consecutiveResisted > 0 && consecutiveResisted % 5 === 0 ? 1 : 0;
        mascot = {
          ...mascot,
          treats: mascot.treats + bonusTreat,
          totalXp: mascot.totalXp + 5,
        };
      }
      return {
        applied: true,
        state: {
          ...state,
          activeSession,
          distractionEvents,
          mascot,
          updatedAt: nextUpdatedAt,
          appliedMutationIds: nextIds,
        },
      };
    }

    case 'settings:update': {
      const hasRulesUpdate = Array.isArray(mutation.payload.distractionRules);
      const nextInterfaceStyle =
        mutation.payload.interfaceStyle !== undefined
          ? normalizeInterfaceStyle(mutation.payload.interfaceStyle)
          : normalizeInterfaceStyle(state.settings.interfaceStyle);
      const settings = {
        ...state.settings,
        ...mutation.payload,
        interfaceStyle: nextInterfaceStyle,
        distractionRules: hasRulesUpdate
          ? mutation.payload.distractionRules!.map((rule) => ({ ...rule }))
          : state.settings.distractionRules,
        updatedAt: mutation.payload.updatedAt,
      };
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

    case 'mascot:rename': {
      const currentMascot = normalizeMascotState(state.mascot);
      const trimmed =
        typeof mutation.payload.name === 'string'
          ? mutation.payload.name.trim().slice(0, 24)
          : '';
      const mascot = trimmed.length > 0 ? { ...currentMascot, name: trimmed } : currentMascot;
      return {
        applied: true,
        state: {
          ...state,
          mascot,
          updatedAt: nextUpdatedAt,
          appliedMutationIds: nextIds,
        },
      };
    }

    case 'mascot:customize': {
      const currentMascot = normalizeMascotState(state.mascot);
      const unlocks = computeMascotUnlocks(state.sessions, state.distractionEvents);
      let nextColor = currentMascot.flameColor;
      let nextAccessory = currentMascot.accessory;

      if (
        mutation.payload.flameColor &&
        isFlameColorUnlocked(mutation.payload.flameColor, unlocks)
      ) {
        nextColor = mutation.payload.flameColor;
      }
      if (
        mutation.payload.accessory &&
        isAccessoryUnlocked(mutation.payload.accessory, unlocks)
      ) {
        nextAccessory = mutation.payload.accessory;
      }

      return {
        applied: true,
        state: {
          ...state,
          mascot: {
            ...currentMascot,
            flameColor: nextColor,
            accessory: nextAccessory,
          },
          updatedAt: nextUpdatedAt,
          appliedMutationIds: nextIds,
        },
      };
    }

    case 'mascot:feed': {
      const currentMascot = normalizeMascotState(state.mascot);
      if (currentMascot.treats < 1) {
        return {
          applied: true,
          state: {
            ...state,
            mascot: currentMascot,
            updatedAt: nextUpdatedAt,
            appliedMutationIds: nextIds,
          },
        };
      }
      return {
        applied: true,
        state: {
          ...state,
          mascot: {
            ...currentMascot,
            treats: currentMascot.treats - 1,
            totalFeeds: currentMascot.totalFeeds + 1,
            lastFedAt: mutation.payload.fedAt || mutation.timestamp,
            totalXp: currentMascot.totalXp + 15,
          },
          updatedAt: nextUpdatedAt,
          appliedMutationIds: nextIds,
        },
      };
    }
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
