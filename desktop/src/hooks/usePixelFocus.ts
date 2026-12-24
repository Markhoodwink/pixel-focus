import { useCallback, useEffect, useState } from 'react';
import {
  APP_VERSION,
  applyMutation,
  createDefaultLocalConfig,
  createInitialSyncState,
  CustomCycleConfig,
  DailyWrapUpUpsertPayload,
  DistractionAction,
  DistractionRule,
  FocusIconId,
  FocusMode,
  FocusQuality,
  getStudyProtocolPreset,
  getMissingPhysicsTemplates,
  inferWorkType,
  LocalDesktopConfig,
  normalizeCustomCycleConfig,
  normalizeCycleGoal,
  PhysicsSubkind,
  resolveCycleConfig,
  ResolveQueueItem,
  SessionReviewPayload,
  StudyProtocolId,
  SyncedSettings,
  SyncMutation,
  TimerKind,
  toPublicSyncState,
  WorkType,
} from '@pixel-focus/shared';
import type {
  AppSnapshot,
  AppUpdateState,
  CustomSoundBytesResult,
  DistractionResolveMode,
  SaveExportFileInput,
  SaveExportFileResult,
  WindowAction,
} from '../../electron/ipcChannels';

function createFallbackSnapshot(): AppSnapshot {
  const initial = createInitialSyncState();
  return {
    state: toPublicSyncState(initial),
    localConfig: createDefaultLocalConfig(),
    syncStatus: 'disconnected',
    syncError: null,
    pendingCount: 0,
    clientId: 'web-preview',
    activeAlert: null,
    watcherStatus: { state: 'idle', error: null },
    isPackaged: false,
  };
}

function makeUuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `pf-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export function usePixelFocus() {
  const [snapshot, setSnapshot] = useState<AppSnapshot>(() => createFallbackSnapshot());
  const [updateState, setUpdateState] = useState<AppUpdateState>(() => ({
    status: 'dev',
    currentVersion: APP_VERSION,
  }));
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  const isSessionRunning = snapshot.state.activeSession?.status === 'running';

  useEffect(() => {
    if (!isSessionRunning) {
      return;
    }

    let timer: number | null = null;

    const stopTick = () => {
      if (timer !== null) {
        window.clearInterval(timer);
        timer = null;
      }
    };

    const startTick = () => {
      if (timer === null && !document.hidden) {
        setNowMs(Date.now());
        timer = window.setInterval(() => setNowMs(Date.now()), 1000);
      }
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        stopTick();
      } else {
        startTick();
      }
    };

    startTick();
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      stopTick();
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [isSessionRunning]);

  useEffect(() => {
    const bridge = window.pixelFocus;
    if (!bridge) {
      return;
    }

    let mounted = true;
    void bridge.getSnapshot().then((snap) => {
      if (mounted) setSnapshot(snap);
    });
    if (typeof bridge.getUpdateState === 'function') {
      void bridge.getUpdateState().then((next) => {
        if (mounted) setUpdateState(next);
      });
    }

    const unsubSnap = bridge.onSnapshotUpdated((snap) => {
      if (mounted) setSnapshot(snap);
    });
    const unsubAlert = bridge.onDistractionAlert((alert) => {
      if (mounted) {
        setSnapshot((prev) => ({ ...prev, activeAlert: alert }));
      }
    });
    const unsubUpdate =
      typeof bridge.onUpdateStateChanged === 'function'
        ? bridge.onUpdateStateChanged((next) => {
            if (mounted) setUpdateState(next);
          })
        : () => undefined;

    return () => {
      mounted = false;
      unsubSnap();
      unsubAlert();
      unsubUpdate();
    };
  }, []);

  const dispatchMutation = useCallback(
    async (
      type: SyncMutation['type'],
      payload: SyncMutation['payload'],
    ): Promise<void> => {
      const mutation = {
        id: makeUuid(),
        timestamp: new Date().toISOString(),
        clientId: snapshot.clientId,
        type,
        payload,
      } as SyncMutation;

      const bridge = window.pixelFocus;
      if (bridge) {
        const updated = await bridge.dispatchMutation(mutation);
        setSnapshot(updated);
        return;
      }

      setSnapshot((prev) => {
        const res = applyMutation(
          { ...prev.state, appliedMutationIds: [] },
          mutation,
        );
        return { ...prev, state: toPublicSyncState(res.state) };
      });
    },
    [snapshot.clientId],
  );

  const createMode = useCallback(
    async (input: {
      name: string;
      icon: FocusIconId;
      defaultTimerKind: TimerKind;
      defaultDurationMinutes: number;
      defaultProtocol?: StudyProtocolId;
      customCycle?: CustomCycleConfig;
      workType?: WorkType;
      physicsSubkind?: PhysicsSubkind | null;
      perProblemEnabled?: boolean;
    }) => {
      const now = new Date().toISOString();
      const mode: FocusMode = {
        id: makeUuid(),
        name: input.name.trim(),
        icon: input.icon,
        defaultTimerKind: input.defaultTimerKind,
        defaultDurationMinutes: Math.max(1, Math.min(480, Math.round(input.defaultDurationMinutes))),
        ...(input.defaultProtocol ? { defaultProtocol: input.defaultProtocol } : {}),
        ...(input.customCycle ? { customCycle: normalizeCustomCycleConfig(input.customCycle) } : {}),
        ...(input.workType ? { workType: input.workType } : {}),
        ...(input.physicsSubkind !== undefined ? { physicsSubkind: input.physicsSubkind } : {}),
        ...(input.perProblemEnabled !== undefined ? { perProblemEnabled: input.perProblemEnabled } : {}),
        order: snapshot.state.modes.length,
        createdAt: now,
        updatedAt: now,
      };
      await dispatchMutation('mode:create', { mode });
      return mode;
    },
    [dispatchMutation, snapshot.state.modes.length],
  );

  const addMissingPhysicsTemplates = useCallback(async (): Promise<number> => {
    const missing = getMissingPhysicsTemplates(snapshot.state.modes);
    if (missing.length === 0) return 0;
    const baseOrder = snapshot.state.modes.length;
    for (let i = 0; i < missing.length; i += 1) {
      const tpl = missing[i];
      const now = new Date().toISOString();
      const mode: FocusMode = {
        id: makeUuid(),
        name: tpl.name,
        icon: tpl.icon,
        defaultTimerKind: tpl.defaultTimerKind,
        defaultDurationMinutes: tpl.defaultDurationMinutes,
        defaultProtocol: tpl.defaultProtocol,
        workType: tpl.workType,
        physicsSubkind: tpl.physicsSubkind,
        perProblemEnabled: tpl.perProblemEnabled,
        order: baseOrder + i,
        createdAt: now,
        updatedAt: now,
      };
      await dispatchMutation('mode:create', { mode });
    }
    return missing.length;
  }, [dispatchMutation, snapshot.state.modes]);

  const updateMode = useCallback(
    async (input: {
      id: string;
      name: string;
      icon: FocusIconId;
      defaultTimerKind: TimerKind;
      defaultDurationMinutes: number;
      defaultProtocol?: StudyProtocolId;
      customCycle?: CustomCycleConfig;
      workType?: WorkType;
      physicsSubkind?: PhysicsSubkind | null;
      perProblemEnabled?: boolean;
    }) => {
      await dispatchMutation('mode:update', {
        id: input.id,
        name: input.name.trim(),
        icon: input.icon,
        defaultTimerKind: input.defaultTimerKind,
        defaultDurationMinutes: Math.max(1, Math.min(480, Math.round(input.defaultDurationMinutes))),
        ...(input.defaultProtocol ? { defaultProtocol: input.defaultProtocol } : {}),
        ...(input.customCycle ? { customCycle: normalizeCustomCycleConfig(input.customCycle) } : {}),
        ...(input.workType ? { workType: input.workType } : {}),
        ...(input.physicsSubkind !== undefined ? { physicsSubkind: input.physicsSubkind } : {}),
        ...(input.perProblemEnabled !== undefined ? { perProblemEnabled: input.perProblemEnabled } : {}),
      });
    },
    [dispatchMutation],
  );

  const reorderModes = useCallback(
    async (orderedIds: string[]) => {
      await dispatchMutation('mode:reorder', { orderedIds });
    },
    [dispatchMutation],
  );

  const deleteMode = useCallback(
    async (id: string) => {
      await dispatchMutation('mode:delete', { id });
    },
    [dispatchMutation],
  );

  const startSession = useCallback(
    async (
      mode: FocusMode,
      protocol: StudyProtocolId = 'pomodoro_25_5',
      customCycle?: CustomCycleConfig,
      cycleGoal?: string,
    ) => {
      const now = new Date().toISOString();
      const preset = getStudyProtocolPreset(protocol);
      const normalizedCustom =
        protocol === 'custom_cycle' ? normalizeCustomCycleConfig(customCycle) : undefined;
      const cfg = resolveCycleConfig(protocol, normalizedCustom);
      const timerKind: TimerKind = preset.timerKind;
      const targetSec = cfg ? cfg.focusMin * 60 : null;
      const cleanGoal = normalizeCycleGoal(cycleGoal);

      await dispatchMutation('session:start', {
        session: {
          id: makeUuid(),
          modeId: mode.id,
          modeName: mode.name,
          modeIcon: mode.icon,
          timerKind,
          targetDurationSec: targetSec,
          status: 'running',
          startedAt: now,
          lastResumedAt: now,
          accumulatedElapsedSec: 0,
          resistedDistractions: 0,
          snoozedDistractions: 0,
          protocol,
          ...(normalizedCustom ? { customCycle: normalizedCustom } : {}),
          phase: 'focus',
          roundIndex: 1,
          ...(cfg ? { totalRounds: cfg.roundsBeforeLongBreak } : {}),
          phaseTargetSec: targetSec,
          phaseStartedAt: now,
          phaseAccumulatedSec: 0,
          ...(cleanGoal ? { cycleGoal: cleanGoal } : {}),
          completedFocusRounds: 0,
          overtimeAddedSec: 0,
          lastSavedRoundSessionId: null,
          workType: inferWorkType(mode),
        },
      });
    },
    [dispatchMutation],
  );

  const pauseSession = useCallback(
    async (sessionId: string, elapsedSec: number) => {
      await dispatchMutation('session:pause', {
        sessionId,
        elapsedSec,
        pausedAt: new Date().toISOString(),
      });
    },
    [dispatchMutation],
  );

  const resumeSession = useCallback(
    async (sessionId: string) => {
      await dispatchMutation('session:resume', {
        sessionId,
        resumedAt: new Date().toISOString(),
      });
    },
    [dispatchMutation],
  );

  const finishSession = useCallback(
    async (
      sessionId: string,
      elapsedSec: number,
      status: 'completed' | 'completed_early' | 'broken',
      note?: string,
      focusQuality?: FocusQuality,
    ) => {
      const trimmedNote = typeof note === 'string' ? note.trim().slice(0, 200) : '';
      await dispatchMutation('session:finish', {
        sessionId,
        endedAt: new Date().toISOString(),
        elapsedSec,
        status,
        hadBrokenDistraction: status === 'broken',
        ...(trimmedNote ? { note: trimmedNote } : {}),
        ...(focusQuality ? { focusQuality } : {}),
      });
    },
    [dispatchMutation],
  );

  const completeFocusPhase = useCallback(
    async (
      sessionId: string,
      elapsedSec: number,
      options?: {
        startBreakImmediately?: boolean;
        breakDurationSec?: number;
        note?: string;
        focusQuality?: FocusQuality;
      },
    ) => {
      await dispatchMutation('session:focusComplete', {
        sessionId,
        endedAt: new Date().toISOString(),
        elapsedSec,
        ...options,
      });
    },
    [dispatchMutation],
  );

  const extendFocus = useCallback(
    async (sessionId: string, extraSec = 300) => {
      await dispatchMutation('session:extendFocus', {
        sessionId,
        extraSec,
        extendedAt: new Date().toISOString(),
      });
    },
    [dispatchMutation],
  );

  const finishFocusToBreak = useCallback(
    async (
      sessionId: string,
      elapsedSec: number,
      options?: {
        breakDurationSec?: number;
        note?: string;
        focusQuality?: FocusQuality;
      },
    ) => {
      await dispatchMutation('session:finishFocusToBreak', {
        sessionId,
        endedAt: new Date().toISOString(),
        elapsedSec,
        ...options,
      });
    },
    [dispatchMutation],
  );

  const startBreak = useCallback(
    async (sessionId: string, breakDurationSec?: number) => {
      await dispatchMutation('session:startBreak', {
        sessionId,
        startedAt: new Date().toISOString(),
        ...(breakDurationSec !== undefined ? { breakDurationSec } : {}),
      });
    },
    [dispatchMutation],
  );

  const startStandaloneBreak = useCallback(
    async (durationSec: number, modeId?: string | null) => {
      await dispatchMutation('session:startStandaloneBreak', {
        sessionId: makeUuid(),
        durationSec,
        modeId: modeId ?? null,
        startedAt: new Date().toISOString(),
      });
    },
    [dispatchMutation],
  );

  const skipBreak = useCallback(
    async (sessionId: string) => {
      await dispatchMutation('session:skipBreak', {
        sessionId,
        endedAt: new Date().toISOString(),
      });
    },
    [dispatchMutation],
  );

  const updateSessionNote = useCallback(
    async (sessionId: string, note: string, focusQuality?: FocusQuality) => {
      const trimmedNote = typeof note === 'string' ? note.trim().slice(0, 200) : '';
      await dispatchMutation('session:updateNote', {
        sessionId,
        note: trimmedNote,
        ...(focusQuality ? { focusQuality } : {}),
      });
    },
    [dispatchMutation],
  );

  const updateSessionReview = useCallback(
    async (payload: SessionReviewPayload) => {
      await dispatchMutation('session:updateReview', payload);
    },
    [dispatchMutation],
  );

  const addResolveQueueItem = useCallback(
    async (item: ResolveQueueItem) => {
      await dispatchMutation('resolveQueue:add', { item });
    },
    [dispatchMutation],
  );

  const attemptResolveQueueItem = useCallback(
    async (payload: {
      itemId: string;
      result: 'solved_self' | 'failed';
      nextDelayDays?: 7 | 14;
      note?: string;
    }) => {
      await dispatchMutation('resolveQueue:attempt', payload);
    },
    [dispatchMutation],
  );

  const deleteResolveQueueItem = useCallback(
    async (itemId: string) => {
      await dispatchMutation('resolveQueue:delete', { itemId });
    },
    [dispatchMutation],
  );

  const markExportTimestamp = useCallback(
    async (kind: 'audit' | 'notebook', exportedAt = new Date().toISOString()) => {
      await dispatchMutation('export:markTimestamp', { kind, exportedAt });
    },
    [dispatchMutation],
  );

  const upsertDailyWrapUp = useCallback(
    async (payload: DailyWrapUpUpsertPayload) => {
      await dispatchMutation('dailyWrapUp:upsert', payload);
    },
    [dispatchMutation],
  );

  const completeBreakPhase = useCallback(
    async (sessionId: string) => {
      await dispatchMutation('session:breakComplete', {
        sessionId,
        endedAt: new Date().toISOString(),
      });
    },
    [dispatchMutation],
  );

  const extendBreak = useCallback(
    async (sessionId: string, extraSec = 300) => {
      await dispatchMutation('session:extendBreak', {
        sessionId,
        extraSec,
        extendedAt: new Date().toISOString(),
      });
    },
    [dispatchMutation],
  );

  const startNextRound = useCallback(
    async (sessionId: string, cycleGoal?: string) => {
      await dispatchMutation('session:startNextRound', {
        sessionId,
        startedAt: new Date().toISOString(),
        ...(cycleGoal !== undefined ? { cycleGoal } : {}),
      });
    },
    [dispatchMutation],
  );

  const cancelSession = useCallback(
    async (sessionId: string, elapsedSec: number) => {
      await dispatchMutation('session:cancel', {
        sessionId,
        endedAt: new Date().toISOString(),
        elapsedSec,
      });
    },
    [dispatchMutation],
  );

  const updateSettings = useCallback(
    async (patch: Partial<Omit<SyncedSettings, 'updatedAt'>>) => {
      await dispatchMutation('settings:update', {
        ...patch,
        updatedAt: new Date().toISOString(),
      });
    },
    [dispatchMutation],
  );

  const toggleColorScheme = useCallback(async () => {
    const next = snapshot.state.settings.colorScheme === 'light' ? 'dark' : 'light';
    await updateSettings({ colorScheme: next });
  }, [snapshot.state.settings.colorScheme, updateSettings]);

  const updateLocalConfig = useCallback(async (patch: Partial<LocalDesktopConfig>) => {
    const bridge = window.pixelFocus;
    if (bridge) {
      const updated = await bridge.updateLocalConfig(patch);
      setSnapshot(updated);
      return;
    }
    setSnapshot((prev) => ({
      ...prev,
      localConfig: { ...prev.localConfig, ...patch },
    }));
  }, []);

  const syncNow = useCallback(async () => {
    const bridge = window.pixelFocus;
    if (bridge) {
      const updated = await bridge.syncNow();
      setSnapshot(updated);
    }
  }, []);

  const windowAction = useCallback(async (action: WindowAction) => {
    await window.pixelFocus?.windowAction(action);
  }, []);

  const resolveDistraction = useCallback(
    async (action: DistractionAction, mode?: DistractionResolveMode) => {
      await window.pixelFocus?.resolveDistraction(action, mode);
    },
    [],
  );

  const updateDistractionRules = useCallback(
    async (rules: DistractionRule[]) => {
      await updateSettings({ distractionRules: rules });
    },
    [updateSettings],
  );

  const importCustomSound = useCallback(async (): Promise<{
    imported: boolean;
    error?: string;
  }> => {
    const bridge = window.pixelFocus;
    if (!bridge) {
      return {
        imported: false,
        error: 'Добавление своих аудиофайлов доступно в настольном приложении Windows.',
      };
    }
    const res = await bridge.importCustomSound();
    setSnapshot(res.snapshot);
    return {
      imported: Boolean(res.sound),
      ...(res.error ? { error: res.error } : {}),
    };
  }, []);

  const readCustomSound = useCallback(
    async (soundId: string): Promise<CustomSoundBytesResult | null> => {
      const bridge = window.pixelFocus;
      if (!bridge) return null;
      return bridge.readCustomSound(soundId);
    },
    [],
  );

  const deleteCustomSound = useCallback(
    async (soundId: string) => {
      const bridge = window.pixelFocus;
      if (bridge) {
        const updated = await bridge.deleteCustomSound(soundId);
        setSnapshot(updated);
        return;
      }
      await dispatchMutation('sound:delete', { id: soundId });
    },
    [dispatchMutation],
  );

  const renameCustomSound = useCallback(
    async (soundId: string, name: string) => {
      const bridge = window.pixelFocus;
      if (bridge) {
        const updated = await bridge.renameCustomSound(soundId, name);
        setSnapshot(updated);
        return;
      }
      await dispatchMutation('sound:rename', { id: soundId, name });
    },
    [dispatchMutation],
  );

  const saveExportFile = useCallback(
    async (input: SaveExportFileInput): Promise<SaveExportFileResult> => {
      const bridge = window.pixelFocus;
      if (bridge) {
        return bridge.saveExportFile(input);
      }
      const blob = new Blob([input.content], {
        type: input.format === 'json' ? 'application/json;charset=utf-8' : 'text/markdown;charset=utf-8',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = input.defaultFileName;
      a.click();
      URL.revokeObjectURL(url);
      return { saved: true };
    },
    [],
  );

  const checkForUpdates = useCallback(async () => {
    const bridge = window.pixelFocus;
    if (bridge && typeof bridge.checkForUpdates === 'function') {
      setUpdateState((prev) => {
        if (
          prev.status === 'dev' ||
          prev.status === 'downloaded' ||
          prev.status === 'downloading'
        ) {
          return prev;
        }
        return {
          ...prev,
          status: 'checking',
          errorMessage: undefined,
          releaseUrl: undefined,
        };
      });
      try {
        const next = await bridge.checkForUpdates();
        setUpdateState(next);
        return next;
      } catch {
        const fallbackError: AppUpdateState = {
          status: 'error',
          currentVersion: APP_VERSION,
          errorMessage: 'Не удалось проверить обновления. Попробуйте позже.',
          checkedAt: new Date().toISOString(),
        };
        setUpdateState(fallbackError);
        return fallbackError;
      }
    }
    return updateState;
  }, [updateState]);

  const installUpdate = useCallback(async () => {
    await window.pixelFocus?.installUpdate?.();
  }, []);

  const openReleaseUrl = useCallback(async (url?: string) => {
    const bridge = window.pixelFocus;
    if (bridge && typeof bridge.openReleaseUrl === 'function') {
      await bridge.openReleaseUrl(url);
      return;
    }
    const target =
      typeof url === 'string' &&
      url.startsWith('https://github.com/Markhoodwink/pixel-focus/releases')
        ? url
        : 'https://github.com/Markhoodwink/pixel-focus/releases/latest';
    window.open(target, '_blank', 'noopener,noreferrer');
  }, []);

  return {
    snapshot,
    updateState,
    nowMs,
    createMode,
    addMissingPhysicsTemplates,
    updateMode,
    reorderModes,
    deleteMode,
    startSession,
    pauseSession,
    resumeSession,
    finishSession,
    completeFocusPhase,
    extendFocus,
    finishFocusToBreak,
    startBreak,
    startStandaloneBreak,
    skipBreak,
    updateSessionNote,
    updateSessionReview,
    addResolveQueueItem,
    attemptResolveQueueItem,
    deleteResolveQueueItem,
    markExportTimestamp,
    upsertDailyWrapUp,
    completeBreakPhase,
    extendBreak,
    startNextRound,
    cancelSession,
    updateSettings,
    toggleColorScheme,
    updateLocalConfig,
    syncNow,
    windowAction,
    resolveDistraction,
    updateDistractionRules,
    importCustomSound,
    readCustomSound,
    deleteCustomSound,
    renameCustomSound,
    saveExportFile,
    checkForUpdates,
    installUpdate,
    openReleaseUrl,
  };
}
