import React, { useEffect, useMemo, useState } from 'react';
import {
  computeActiveElapsedSec,
  computeBreakDurationSec,
  computeDailyGoalProgress,
  computeFlowmodoroBreakMinutes,
  computeFocusStats,
  computeHonestAnalytics,
  computePhaseElapsedSec,
  computePhaseRemainingSec,
  CustomCycleConfig,
  DEFAULT_CUSTOM_CYCLE,
  formatProtocolShortLabel,
  getDailyWrapUpStatus,
  getGoalMinutesForDate,
  getRecentSessions,
  getStudyProtocolPreset,
  isCountableSession,
  isFocusOvertime,
  isFocusShieldActive,
  isTimedStudyCycle,
  resolveCycleConfig,
  resolveProtocolFromMode,
  resolveRoundRecordId,
  resolveSessionPhase,
  resolveSessionProtocol,
  SessionReviewPayload,
  StudyProtocolId,
  toLocalDateKey,
} from '@pixel-focus/shared';
import { ActivitySparklineCard } from '../components/bento/ActivitySparklineCard';
import { AmbientSoundBar } from '../components/bento/AmbientSoundBar';
import { DisciplineMiniCard } from '../components/bento/DisciplineMiniCard';
import { FocusKpiStrip } from '../components/bento/FocusKpiStrip';
import { QuickModesCard } from '../components/bento/QuickModesCard';
import { RecentSessionsCard } from '../components/bento/RecentSessionsCard';
import { BreakQuickStart } from '../components/BreakQuickStart';
import { GlassCircularTimer } from '../components/GlassCircularTimer';
import { FocusIcon } from '../components/Icons';
import { ModeFormModal } from '../components/ModeFormModal';
import { PixelButton, PixelCard, PixelModal } from '../components/PixelUI';
import { BreakRecoveryPanel } from '../components/recovery/BreakRecoveryPanel';
import { SessionReviewForm } from '../components/review/SessionReviewForm';
import { StudyProtocolPicker } from '../components/StudyProtocolPicker';
import { WinterCardSnowRim } from '../components/winter/WinterAtmosphere';
import { DailyWrapUpMorningCue } from '../components/wrapup/DailyWrapUpMorningCue';
import { usePixelFocus } from '../hooks/usePixelFocus';
import { formatClock, formatDurationRu } from '../utils/formatters';

interface FocusViewProps {
  controller: ReturnType<typeof usePixelFocus>;
  soundPreview?: boolean;
  onToggleSoundPreview?: () => void;
  onOpenStats?: () => void;
  onOpenDailyWrapUp?: (dateKey?: string) => void;
  winterDecorActive?: boolean;
}

export const FocusView: React.FC<FocusViewProps> = ({
  controller,
  soundPreview = false,
  onToggleSoundPreview,
  onOpenStats,
  onOpenDailyWrapUp,
  winterDecorActive = false,
}) => {
  const { snapshot, nowMs } = controller;
  const { activeSession, modes, sessions, distractionEvents, customSounds, settings, dailyWrapUps } = snapshot.state;

  const [selectedModeId, setSelectedModeId] = useState<string>('');
  const [protocol, setProtocol] = useState<StudyProtocolId>('pomodoro_25_5');
  const [customCycle, setCustomCycle] = useState<CustomCycleConfig>({ ...DEFAULT_CUSTOM_CYCLE });
  const [cycleGoal, setCycleGoal] = useState<string>('');
  const [modalOpen, setModalOpen] = useState(false);
  const [finishNoteOpen, setFinishNoteOpen] = useState(false);
  const [editingSessionId, setEditingSessionId] = useState<string | null>(null);

  useEffect(() => {
    if (modes.length === 0) {
      setSelectedModeId('');
      return;
    }
    const existing = modes.find((m) => m.id === selectedModeId);
    if (!existing) {
      const first = modes[0];
      const resolved = resolveProtocolFromMode(first);
      setSelectedModeId(first.id);
      setProtocol(resolved.protocol);
      setCustomCycle(resolved.customCycle);
    }
  }, [modes, selectedModeId]);

  const selectedMode = useMemo(
    () => modes.find((m) => m.id === selectedModeId) ?? modes[0] ?? null,
    [modes, selectedModeId],
  );

  const todayKey = toLocalDateKey(new Date(nowMs));
  const stats = useMemo(
    () => computeFocusStats(sessions, distractionEvents, modes, new Date(nowMs)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [sessions, distractionEvents, modes, todayKey],
  );

  const todaySessionsCount = useMemo(
    () =>
      sessions.filter((session) => {
        if (!isCountableSession(session)) return false;
        const endDate = new Date(session.endedAt || session.startedAt);
        const key = Number.isNaN(endDate.getTime()) ? todayKey : toLocalDateKey(endDate);
        return key === todayKey;
      }).length,
    [sessions, todayKey],
  );

  const todayGoalMin = useMemo(
    () => getGoalMinutesForDate(new Date(nowMs), settings),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [todayKey, settings.dailyGoalMinutes, settings.weekdayGoalMin, settings.weekendGoalMin],
  );

  const dailyGoal = useMemo(
    () => computeDailyGoalProgress(stats.todaySec, todayGoalMin),
    [stats.todaySec, todayGoalMin],
  );

  const recentThree = useMemo(
    () => getRecentSessions(sessions, modes, 3),
    [sessions, modes],
  );

  const honest = useMemo(
    () =>
      computeHonestAnalytics({
        sessions,
        distractionEvents,
        modes,
        settings,
        now: new Date(nowMs),
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      sessions,
      distractionEvents,
      modes,
      settings.dailyGoalMinutes,
      settings.weekdayGoalMin,
      settings.weekendGoalMin,
      todayKey,
    ],
  );

  useEffect(() => {
    if (!activeSession) {
      setFinishNoteOpen(false);
    }
  }, [activeSession]);

  const phase = resolveSessionPhase(activeSession);
  const isStandaloneBreak = Boolean(activeSession?.isStandaloneBreak) && phase === 'break';
  const activeProtocol = activeSession ? resolveSessionProtocol(activeSession) : protocol;
  const activeElapsed = activeSession ? computeActiveElapsedSec(activeSession, nowMs) : 0;
  const phaseElapsed = activeSession ? computePhaseElapsedSec(activeSession, nowMs) : 0;
  const phaseRemaining = activeSession ? computePhaseRemainingSec(activeSession, nowMs) : null;

  const draftCfg = resolveCycleConfig(protocol, customCycle);
  const clockSec = activeSession
    ? phase === 'focus'
      ? phaseRemaining !== null
        ? phaseRemaining
        : activeElapsed
      : (phaseRemaining ?? 0)
    : draftCfg
      ? draftCfg.focusMin * 60
      : 0;

  const timerProgress = activeSession
    ? phase === 'awaiting_break'
      ? 1
      : phase === 'awaiting_next_focus'
        ? 0
        : phase === 'break' && activeSession.phaseTargetSec
          ? Math.min(1, phaseElapsed / Math.max(1, activeSession.phaseTargetSec))
          : activeSession.timerKind === 'timer' && (activeSession.phaseTargetSec ?? activeSession.targetDurationSec)
            ? Math.min(
                1,
                activeElapsed /
                  Math.max(1, activeSession.phaseTargetSec ?? activeSession.targetDurationSec ?? 1),
              )
            : dailyGoal.todayMinutes > 0
              ? dailyGoal.todayGoalPercent / 100
              : (activeElapsed % 60) / 60
    : dailyGoal.todayMinutes > 0
      ? Math.max(0.05, dailyGoal.todayGoalPercent / 100)
      : 1;

  const handleChooseMode = (modeId: string) => {
    const mode = modes.find((m) => m.id === modeId);
    if (!mode) return;
    const resolved = resolveProtocolFromMode(mode);
    setSelectedModeId(mode.id);
    setProtocol(resolved.protocol);
    setCustomCycle(resolved.customCycle);
  };

  const flowBreakMinutes = computeFlowmodoroBreakMinutes(activeElapsed);
  const roundIndex = Math.max(1, activeSession?.roundIndex ?? 1);
  const totalRounds = activeSession?.totalRounds;
  const isOvertime = isFocusOvertime(activeSession);
  const isTimedCycle = isTimedStudyCycle(activeProtocol);
  const roundBadge = activeSession
    ? isStandaloneBreak
      ? 'Отдых'
      : isOvertime
        ? totalRounds
          ? `Раунд ${roundIndex}/${totalRounds} · Доп. время`
          : `Раунд ${roundIndex} · Доп. время`
        : activeProtocol === 'flowmodoro'
          ? `Раунд ${roundIndex} · Поток ÷5`
          : activeProtocol === 'stopwatch'
            ? 'Секундомер'
            : totalRounds
              ? `Раунд ${roundIndex}/${totalRounds} · ${formatProtocolShortLabel(activeProtocol)}`
              : `Раунд ${roundIndex} · ${formatProtocolShortLabel(activeProtocol)}`
    : undefined;

  const nextBreakInfo = activeSession
    ? computeBreakDurationSec(
        activeProtocol,
        roundIndex,
        activeElapsed,
        activeSession.customCycle,
      )
    : null;
  const awaitingBreakMins = activeSession
    ? Math.max(1, Math.round((activeSession.phaseTargetSec ?? nextBreakInfo?.durationSec ?? 300) / 60))
    : 5;

  const timerSubtitle = activeSession
    ? phase === 'awaiting_break'
      ? `Раунд ${roundIndex} выполнен (${formatDurationRu(activeElapsed)}) · Перерыв ${awaitingBreakMins} мин готов`
      : isStandaloneBreak
        ? 'Свободный отдых'
        : phase === 'break'
          ? 'Свободный перерыв · щит анти-отвлечения на паузе'
        : phase === 'awaiting_next_focus'
          ? `Перерыв окончен · ждём старта раунда ${roundIndex + 1}`
          : isOvertime
            ? `Доп. время (+${Math.round((activeSession.overtimeAddedSec ?? 0) / 60)} мин) · Всего в раунде: ${formatDurationRu(activeElapsed)}`
            : activeProtocol === 'flowmodoro'
              ? `Прошло: ${formatDurationRu(activeElapsed)} · Отдых: ~${flowBreakMinutes} мин`
              : `Прошло: ${formatDurationRu(activeElapsed)} · Отбито отвлечений: ${activeSession.resistedDistractions}`
    : draftCfg
      ? `${getStudyProtocolPreset(protocol).name} · ${draftCfg.focusMin} мин фокус`
      : getStudyProtocolPreset(protocol).name;

  const isShieldRunning = isFocusShieldActive(activeSession);
  const isBreakRunning = Boolean(activeSession) && phase === 'break' && activeSession?.status === 'running';
  const isPaused = activeSession?.status === 'paused';

  const headerStatus = !activeSession
    ? { label: 'Готов к старту', color: 'var(--pf-text-muted)', live: false }
    : phase === 'awaiting_break'
      ? { label: 'Раунд завершён', color: 'var(--pf-success)', live: false }
      : isStandaloneBreak
        ? {
            label: activeSession.status === 'running' ? 'Идёт отдых' : 'Пауза отдыха',
            color: 'var(--pf-success)',
            live: activeSession.status === 'running',
          }
        : phase === 'break'
        ? {
            label: activeSession.status === 'running' ? 'Свободный перерыв' : 'Пауза перерыва',
            color: 'var(--pf-success)',
            live: activeSession.status === 'running',
          }
        : phase === 'awaiting_next_focus'
          ? { label: 'Перерыв окончен', color: 'var(--pf-text-secondary)', live: false }
          : isOvertime
            ? {
                label: isShieldRunning ? 'Доп. время' : 'Пауза · Доп. время',
                color: 'var(--pf-warning)',
                live: isShieldRunning,
              }
            : {
                label: isShieldRunning ? 'Идёт фокус' : 'На паузе',
                color: isShieldRunning ? 'var(--pf-accent)' : 'var(--pf-warning)',
                live: isShieldRunning,
              };

  const wrapUpStatus = getDailyWrapUpStatus(dailyWrapUps, new Date(nowMs));

  return (
    <div className="flex flex-col gap-4">
      {!activeSession ? (
        <DailyWrapUpMorningCue dailyWrapUps={dailyWrapUps} nowMs={nowMs} />
      ) : null}
      <div className="grid grid-cols-1 items-start gap-4 min-[880px]:grid-cols-12">
        <PixelCard
          active={isShieldRunning}
          className="relative flex flex-col min-[880px]:col-span-7"
        >
          <WinterCardSnowRim enabled={winterDecorActive} />
          <div className="glass-card-header flex flex-wrap items-center justify-between gap-2 px-5 py-3">
            {activeSession ? (
              <div className="flex min-w-0 items-center gap-2">
                <span style={{ color: 'var(--pf-text-muted)' }}>
                  <FocusIcon id={activeSession.modeIcon} size={16} />
                </span>
                <span className="truncate text-[15px] font-medium leading-snug">
                  {isStandaloneBreak ? 'Свободный отдых' : activeSession.modeName}
                </span>
              </div>
            ) : selectedMode ? (
              <div className="flex min-w-0 items-center gap-2">
                <span style={{ color: 'var(--pf-text-muted)' }}>
                  <FocusIcon id={selectedMode.icon} size={16} />
                </span>
                <span className="truncate text-[15px] font-medium leading-snug">
                  Режим: {selectedMode.name}
                </span>
              </div>
            ) : (
              <div className="min-w-0 truncate text-[15px] font-medium leading-snug">
                Таймер фокуса
              </div>
            )}

            <div className="flex items-center gap-2">
              {onOpenDailyWrapUp ? (
                <button
                  type="button"
                  onClick={() => onOpenDailyWrapUp(wrapUpStatus.todayKey)}
                  className="inline-flex h-7 items-center gap-1.5 rounded-[7px] border px-2.5 text-[12px] font-medium transition-colors hover:bg-[var(--pf-surface-raised)]"
                  style={{
                    borderColor: 'var(--pf-hairline)',
                    color: wrapUpStatus.isSavedToday
                      ? 'var(--pf-success)'
                      : 'var(--pf-text-secondary)',
                  }}
                >
                  {wrapUpStatus.isSavedToday ? (
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                  ) : wrapUpStatus.showPendingDot ? (
                    <span
                      className="inline-block h-1.5 w-1.5 rounded-full"
                      style={{ backgroundColor: 'var(--pf-text-secondary)' }}
                      aria-hidden="true"
                    />
                  ) : null}
                  <span>{wrapUpStatus.isSavedToday ? 'Итоги записаны' : 'Итоги дня'}</span>
                </button>
              ) : null}

              <span
                className="inline-flex items-center gap-1.5 text-[12px] font-medium"
                style={{ color: headerStatus.color }}
              >
                <span
                  className={`inline-block h-1.5 w-1.5 rounded-full ${headerStatus.live ? 'animate-pulse' : ''}`}
                  style={{ backgroundColor: headerStatus.color }}
                  aria-hidden="true"
                />
                <span>{headerStatus.label}</span>
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-4 p-5">
            <GlassCircularTimer
              clockText={formatClock(clockSec)}
              progress={timerProgress}
              isRunning={isShieldRunning || isBreakRunning}
              isPaused={Boolean(isPaused) && phase !== 'awaiting_break' && phase !== 'awaiting_next_focus'}
              isCompleted={phase === 'awaiting_break'}
              isOvertime={isOvertime}
              isStandaloneBreak={isStandaloneBreak}
              winterDecorActive={winterDecorActive}
              phase={phase}
              roundBadge={roundBadge}
              cycleGoal={activeSession?.cycleGoal}
              subtitle={timerSubtitle}
              modeLabel={activeSession?.modeName ?? selectedMode?.name}
              size="lg"
            />

            {!activeSession ? (
              <div className="space-y-3">
                <StudyProtocolPicker
                  protocol={protocol}
                  customCycle={customCycle}
                  cycleGoal={cycleGoal}
                  onChangeProtocol={setProtocol}
                  onChangeCustomCycle={setCustomCycle}
                  onChangeCycleGoal={setCycleGoal}
                />

                <PixelButton
                  variant="primary"
                  className="h-11 w-full text-[15px]"
                  disabled={!selectedMode}
                  onClick={() => {
                    if (selectedMode) {
                      void controller.startSession(selectedMode, protocol, customCycle, cycleGoal);
                    }
                  }}
                >
                  Начать фокус
                </PixelButton>

                <BreakQuickStart
                  onStartBreak={(durationSec) =>
                    void controller.startStandaloneBreak(durationSec, selectedMode?.id ?? null)
                  }
                />
              </div>
            ) : finishNoteOpen ? (
              <SessionReviewForm
                mode={modes.find((m) => m.id === activeSession.modeId) ?? { name: activeSession.modeName }}
                modeLabel={`${activeSession.modeName} · ${formatDurationRu(activeElapsed)}`}
                onCancel={() => setFinishNoteOpen(false)}
                onSave={async (review: Omit<SessionReviewPayload, 'sessionId'>) => {
                  const targetSessionId = resolveRoundRecordId(activeSession);
                  setFinishNoteOpen(false);
                  await controller.finishSession(
                    activeSession.id,
                    activeElapsed,
                    phase === 'focus' ? 'completed_early' : 'completed',
                    review.note ?? undefined,
                    review.focusQuality ?? undefined,
                  );
                  await controller.updateSessionReview({
                    sessionId: targetSessionId,
                    ...review,
                    isDraft: false,
                  });
                }}
                onSaveDraft={async (partial: Omit<SessionReviewPayload, 'sessionId'>) => {
                  const targetSessionId = resolveRoundRecordId(activeSession);
                  setFinishNoteOpen(false);
                  await controller.finishSession(
                    activeSession.id,
                    activeElapsed,
                    phase === 'focus' ? 'completed_early' : 'completed',
                    partial.note ?? undefined,
                    partial.focusQuality ?? undefined,
                  );
                  await controller.updateSessionReview({
                    sessionId: targetSessionId,
                    ...partial,
                    isDraft: true,
                  });
                }}
              />
            ) : phase === 'awaiting_break' ? (
              <div className="space-y-3">
                <div
                  className="rounded-[10px] border px-3 py-2 text-center text-[13px]"
                  style={{
                    backgroundColor: 'var(--pf-bg)',
                    borderColor: 'var(--pf-hairline)',
                    color: 'var(--pf-text-secondary)',
                  }}
                >
                  Раунд выполнен. Щит отвлечений на паузе — перерыв начнётся по твоему клику
                </div>
                <div className="grid grid-cols-1 gap-2 min-[460px]:grid-cols-3">
                  <PixelButton
                    variant="primary"
                    onClick={() => void controller.startBreak(activeSession.id)}
                  >
                    Начать перерыв ({awaitingBreakMins} мин)
                  </PixelButton>
                  <PixelButton
                    variant="secondary"
                    onClick={() => void controller.extendFocus(activeSession.id, 300)}
                  >
                    Дожать +5 мин
                  </PixelButton>
                  <PixelButton
                    variant="neutral"
                    onClick={() => setFinishNoteOpen(true)}
                  >
                    Завершить цикл
                  </PixelButton>
                </div>
              </div>
            ) : isStandaloneBreak ? (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-2">
                  {activeSession.status === 'running' ? (
                    <PixelButton
                      variant="secondary"
                      onClick={() => void controller.pauseSession(activeSession.id, phaseElapsed)}
                    >
                      Пауза
                    </PixelButton>
                  ) : (
                    <PixelButton
                      variant="primary"
                      onClick={() => void controller.resumeSession(activeSession.id)}
                    >
                      Продолжить
                    </PixelButton>
                  )}
                  <PixelButton
                    variant="neutral"
                    onClick={() =>
                      void controller.finishSession(activeSession.id, phaseElapsed, 'completed')
                    }
                  >
                    Завершить отдых
                  </PixelButton>
                </div>
                <BreakRecoveryPanel
                  remainingSec={phaseRemaining ?? 0}
                  customBreakIdeas={settings.customBreakIdeas}
                  soundVolume={settings.ambientVolume}
                />
              </div>
            ) : phase === 'break' ? (
              <div className="space-y-3">
                <div className="grid grid-cols-1 gap-2 min-[460px]:grid-cols-3">
                  {activeSession.status === 'running' ? (
                    <PixelButton
                      variant="secondary"
                      onClick={() => void controller.pauseSession(activeSession.id, phaseElapsed)}
                    >
                      Пауза
                    </PixelButton>
                  ) : (
                    <PixelButton
                      variant="primary"
                      onClick={() => void controller.resumeSession(activeSession.id)}
                    >
                      Продолжить
                    </PixelButton>
                  )}
                  <PixelButton
                    variant="neutral"
                    onClick={() => void controller.extendBreak(activeSession.id, 300)}
                  >
                    +5 мин
                  </PixelButton>
                  <PixelButton
                    variant="primary"
                    onClick={() => void controller.startNextRound(activeSession.id)}
                  >
                    К раунду {roundIndex + 1}
                  </PixelButton>
                </div>
                <div className="flex justify-center">
                  <PixelButton
                    size="xs"
                    variant="neutral"
                    onClick={() => setFinishNoteOpen(true)}
                  >
                    Завершить цикл и оценить фокус
                  </PixelButton>
                </div>
                <BreakRecoveryPanel
                  remainingSec={phaseRemaining ?? 0}
                  customBreakIdeas={settings.customBreakIdeas}
                  soundVolume={settings.ambientVolume}
                />
              </div>
            ) : phase === 'awaiting_next_focus' ? (
              <div className="space-y-3">
                <div
                  className="rounded-[10px] border px-3 py-2 text-center text-[13px]"
                  style={{
                    backgroundColor: 'var(--pf-bg)',
                    borderColor: 'var(--pf-hairline)',
                    color: 'var(--pf-text-secondary)',
                  }}
                >
                  Перерыв окончен — щит включится сразу после старта раунда
                </div>
                <div className="grid grid-cols-1 gap-2 min-[460px]:grid-cols-3">
                  <PixelButton
                    variant="primary"
                    onClick={() => void controller.startNextRound(activeSession.id)}
                  >
                    Начать раунд {roundIndex + 1}
                  </PixelButton>
                  <PixelButton
                    variant="secondary"
                    onClick={() => void controller.extendBreak(activeSession.id, 300)}
                  >
                    Ещё +5 мин
                  </PixelButton>
                  <PixelButton
                    variant="neutral"
                    onClick={() => setFinishNoteOpen(true)}
                  >
                    Завершить цикл
                  </PixelButton>
                </div>
              </div>
            ) : isTimedCycle && isOvertime ? (
              <div className="space-y-2.5">
                <PixelButton
                  variant="primary"
                  className="h-11 w-full text-[15px]"
                  onClick={() =>
                    void controller.finishFocusToBreak(activeSession.id, activeElapsed)
                  }
                >
                  На перерыв
                </PixelButton>

                <div className="grid grid-cols-1 gap-2 min-[440px]:grid-cols-3">
                  {isShieldRunning ? (
                    <PixelButton
                      variant="secondary"
                      onClick={() => void controller.pauseSession(activeSession.id, activeElapsed)}
                    >
                      Пауза
                    </PixelButton>
                  ) : (
                    <PixelButton
                      variant="primary"
                      onClick={() => void controller.resumeSession(activeSession.id)}
                    >
                      Продолжить
                    </PixelButton>
                  )}

                  <PixelButton
                    variant="neutral"
                    onClick={() => void controller.extendFocus(activeSession.id, 300)}
                  >
                    +5 мин
                  </PixelButton>

                  <PixelButton
                    variant="neutral"
                    title="Завершить весь учебный цикл и оценить фокус"
                    onClick={() => setFinishNoteOpen(true)}
                  >
                    Завершить цикл
                  </PixelButton>
                </div>
              </div>
            ) : (
              <div className="space-y-2.5">
                <div className="grid grid-cols-1 gap-2 min-[440px]:grid-cols-3">
                  {isShieldRunning ? (
                    <PixelButton
                      variant="secondary"
                      onClick={() => void controller.pauseSession(activeSession.id, activeElapsed)}
                    >
                      Пауза
                    </PixelButton>
                  ) : (
                    <PixelButton
                      variant="primary"
                      onClick={() => void controller.resumeSession(activeSession.id)}
                    >
                      Продолжить
                    </PixelButton>
                  )}

                  {activeProtocol === 'flowmodoro' ? (
                    <PixelButton
                      variant="primary"
                      onClick={() =>
                        void controller.completeFocusPhase(activeSession.id, activeElapsed, {
                          startBreakImmediately: true,
                          breakDurationSec: flowBreakMinutes * 60,
                        })
                      }
                    >
                      На перерыв ({flowBreakMinutes}м)
                    </PixelButton>
                  ) : isTimedCycle ? (
                    <PixelButton
                      variant="neutral"
                      disabled={activeElapsed < 60}
                      title={
                        activeElapsed < 60
                          ? 'Переход на перерыв доступен после 1 минуты фокуса'
                          : 'Засчитать прошедшее время и сразу перейти к перерыву'
                      }
                      onClick={() =>
                        void controller.finishFocusToBreak(activeSession.id, activeElapsed)
                      }
                    >
                      На перерыв
                    </PixelButton>
                  ) : (
                    <PixelButton
                      variant="neutral"
                      disabled={activeElapsed < 60}
                      title={
                        activeElapsed < 60
                          ? 'Досрочное завершение засчитывается от 1 минуты'
                          : 'Засчитать прошедшее время и добавить заметку'
                      }
                      onClick={() => setFinishNoteOpen(true)}
                    >
                      Завершить
                    </PixelButton>
                  )}

                  <PixelButton
                    variant="danger"
                    onClick={() => void controller.cancelSession(activeSession.id, activeElapsed)}
                  >
                    Отменить
                  </PixelButton>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-2">
                  {isTimedCycle ? (
                    <>
                      <PixelButton
                        size="xs"
                        variant="neutral"
                        onClick={() => void controller.extendFocus(activeSession.id, 300)}
                      >
                        +5 мин к раунду
                      </PixelButton>
                      <PixelButton
                        size="xs"
                        variant="neutral"
                        disabled={
                          activeElapsed < 60 && (activeSession.completedFocusRounds ?? 0) === 0
                        }
                        title="Завершить весь учебный цикл и оценить фокус"
                        onClick={() => setFinishNoteOpen(true)}
                      >
                        Завершить цикл
                      </PixelButton>
                    </>
                  ) : null}
                  {activeProtocol === 'flowmodoro' &&
                  (activeElapsed >= 60 || (activeSession.completedFocusRounds ?? 0) > 0) ? (
                    <PixelButton
                      size="xs"
                      variant="neutral"
                      onClick={() => setFinishNoteOpen(true)}
                    >
                      Завершить цикл
                    </PixelButton>
                  ) : null}
                </div>

                {activeElapsed < 60 && activeProtocol !== 'flowmodoro' ? (
                  <div className="text-center text-[12px]" style={{ color: 'var(--pf-text-muted)' }}>
                    {isTimedCycle
                      ? 'Кнопки «На перерыв» и «Завершить цикл» станут активны после 1 минуты фокуса'
                      : 'Кнопка «Завершить» станет активна после 1 минуты фокуса'}
                  </div>
                ) : null}
              </div>
            )}

            <AmbientSoundBar
              sound={settings.ambientSound}
              volume={settings.ambientVolume}
              previewActive={soundPreview}
              customSounds={customSounds}
              onSelectSound={(nextSound) => void controller.updateSettings({ ambientSound: nextSound })}
              onChangeVolume={(nextVol) => void controller.updateSettings({ ambientVolume: nextVol })}
              onTogglePreview={() => onToggleSoundPreview?.()}
              onAddCustomSound={() => void controller.importCustomSound()}
            />
          </div>
        </PixelCard>

        <div className="flex flex-col gap-4 min-[880px]:col-span-5">
          <QuickModesCard
            modes={modes}
            selectedModeId={selectedMode?.id ?? ''}
            disabled={Boolean(activeSession)}
            winterDecorActive={winterDecorActive}
            onSelectMode={handleChooseMode}
            onOpenCreateMode={() => setModalOpen(true)}
          />

          <div className="grid grid-cols-2 gap-3">
            <ActivitySparklineCard
              dailyBars={stats.dailyBars}
              last7DaysSec={stats.last7DaysSec}
            />
            <DisciplineMiniCard discipline={stats.discipline} />
          </div>

          <RecentSessionsCard
            sessions={recentThree}
            onOpenStats={onOpenStats}
            onEditSession={(id) => setEditingSessionId(id)}
          />
        </div>
      </div>

      <FocusKpiStrip
        stats={stats}
        dailyGoal={dailyGoal}
        dualStreaks={honest.streaks}
        todaySessionsCount={todaySessionsCount}
        antiDistractionEnabled={settings.antiDistractionEnabled}
        isFocusing={isShieldRunning}
        isPaused={Boolean(isPaused) && phase === 'focus'}
        syncStatus={snapshot.syncStatus}
      />

      <ModeFormModal
        open={modalOpen}
        editingMode={null}
        onClose={() => setModalOpen(false)}
        onSave={async (data) => {
          const created = await controller.createMode(data);
          const resolved = resolveProtocolFromMode(created);
          setSelectedModeId(created.id);
          setProtocol(resolved.protocol);
          setCustomCycle(resolved.customCycle);
        }}
      />

      {(() => {
        const editingSession = editingSessionId
          ? sessions.find((s) => s.id === editingSessionId) ?? null
          : null;
        const editingMode = editingSession
          ? modes.find((m) => m.id === editingSession.modeId) ?? { name: editingSession.modeName }
          : null;
        return (
          <PixelModal
            open={Boolean(editingSession)}
            size="lg"
            title={editingSession?.isDraft ? 'Заполнить черновик сессии' : 'Редактировать итог сессии'}
            onClose={() => setEditingSessionId(null)}
          >
            {editingSession ? (
              <SessionReviewForm
                mode={editingMode}
                initial={editingSession}
                modeLabel={`${editingSession.modeName} · ${formatDurationRu(editingSession.elapsedSec)}`}
                secondaryLabel={editingSession.isDraft ? 'Оставить черновиком' : 'Отмена'}
                onSave={async (review) => {
                  await controller.updateSessionReview({
                    sessionId: editingSession.id,
                    ...review,
                    isDraft: false,
                  });
                  setEditingSessionId(null);
                }}
                onSaveDraft={async (partial) => {
                  if (editingSession.isDraft) {
                    await controller.updateSessionReview({
                      sessionId: editingSession.id,
                      ...partial,
                      isDraft: true,
                    });
                  }
                  setEditingSessionId(null);
                }}
              />
            ) : null}
          </PixelModal>
        );
      })()}
    </div>
  );
};
