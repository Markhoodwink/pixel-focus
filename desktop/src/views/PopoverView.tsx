import React, { useEffect, useMemo, useState } from 'react';
import {
  computeActiveElapsedSec,
  computeBreakDurationSec,
  computeDailyGoalProgress,
  computeFlowmodoroBreakMinutes,
  computeFocusStats,
  computePhaseElapsedSec,
  computePhaseRemainingSec,
  CustomCycleConfig,
  DEFAULT_CUSTOM_CYCLE,
  formatProtocolShortLabel,
  getAllBreakIdeas,
  isFocusOvertime,
  isFocusShieldActive,
  isTimedStudyCycle,
  resolveCycleConfig,
  resolveProtocolFromMode,
  resolveSessionPhase,
  resolveSessionProtocol,
  STUDY_PROTOCOL_PRESETS,
  StudyProtocolId,
} from '@pixel-focus/shared';
import { GlassCircularTimer } from '../components/GlassCircularTimer';
import { FocusIcon, PinIcon, SoundIcon, SunMoonIcon } from '../components/Icons';
import { ModeFormModal } from '../components/ModeFormModal';
import { PixelBadge, PixelButton, PixelCard } from '../components/PixelUI';
import { PhysiologicalSighWidget } from '../components/recovery/PhysiologicalSighWidget';
import { usePixelFocus } from '../hooks/usePixelFocus';
import { formatClock, formatDurationRu } from '../utils/formatters';

interface PopoverViewProps {
  controller: ReturnType<typeof usePixelFocus>;
}

export const PopoverView: React.FC<PopoverViewProps> = ({ controller }) => {
  const { snapshot, nowMs } = controller;
  const { activeSession, modes, sessions, distractionEvents, settings } = snapshot.state;

  const [selectedModeId, setSelectedModeId] = useState<string>('');
  const [protocol, setProtocol] = useState<StudyProtocolId>('pomodoro_25_5');
  const [customCycle, setCustomCycle] = useState<CustomCycleConfig>({ ...DEFAULT_CUSTOM_CYCLE });
  const [modalOpen, setModalOpen] = useState(false);
  const [popoverRecoveryMode, setPopoverRecoveryMode] = useState<'none' | 'quiet' | 'breath'>('none');
  const [breakIdeaIndex, setBreakIdeaIndex] = useState(0);

  useEffect(() => {
    if (modes.length === 0) {
      setSelectedModeId('');
      return;
    }
    const found = modes.find((m) => m.id === selectedModeId) ?? modes[0];
    if (found && found.id !== selectedModeId) {
      const resolved = resolveProtocolFromMode(found);
      setSelectedModeId(found.id);
      setProtocol(resolved.protocol);
      setCustomCycle(resolved.customCycle);
    }
  }, [modes, selectedModeId]);

  const selectedMode = useMemo(
    () => modes.find((m) => m.id === selectedModeId) ?? modes[0] ?? null,
    [modes, selectedModeId],
  );

  const stats = useMemo(
    () => computeFocusStats(sessions, distractionEvents, modes, new Date(nowMs)),
    [sessions, distractionEvents, modes, nowMs],
  );
  const dailyGoal = useMemo(
    () => computeDailyGoalProgress(stats.todaySec, settings.dailyGoalMinutes),
    [stats.todaySec, settings.dailyGoalMinutes],
  );

  const phase = resolveSessionPhase(activeSession);
  const breakIdeas = useMemo(
    () => getAllBreakIdeas(settings.customBreakIdeas),
    [settings.customBreakIdeas],
  );
  useEffect(() => {
    if (phase !== 'break') {
      setPopoverRecoveryMode('none');
    }
  }, [phase]);
  const activeProtocol = activeSession ? resolveSessionProtocol(activeSession) : protocol;
  const activeElapsed = activeSession ? computeActiveElapsedSec(activeSession, nowMs) : 0;
  const phaseElapsed = activeSession ? computePhaseElapsedSec(activeSession, nowMs) : 0;
  const phaseRemaining = activeSession ? computePhaseRemainingSec(activeSession, nowMs) : null;

  const draftCfg = resolveCycleConfig(protocol, customCycle);
  const displaySeconds = activeSession
    ? phase === 'focus'
      ? phaseRemaining !== null
        ? phaseRemaining
        : activeElapsed
      : (phaseRemaining ?? 0)
    : draftCfg
      ? draftCfg.focusMin * 60
      : 0;

  const progressRatio = activeSession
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
            : (activeElapsed % 60) / 60
    : dailyGoal.todayMinutes > 0
      ? Math.max(0.05, dailyGoal.todayGoalPercent / 100)
      : 1;

  const isShieldRunning = isFocusShieldActive(activeSession);
  const isBreakRunning = Boolean(activeSession) && phase === 'break' && activeSession?.status === 'running';
  const isPaused = activeSession?.status === 'paused';
  const isOvertime = isFocusOvertime(activeSession);
  const isTimedCycle = isTimedStudyCycle(activeProtocol);

  const statusBadge = !activeSession ? (
    <PixelBadge tone="neutral" className="px-2 py-0 text-[11px]">Ожидание</PixelBadge>
  ) : phase === 'awaiting_break' ? (
    <PixelBadge tone="success" className="px-2 py-0 text-[11px]">Готово</PixelBadge>
  ) : phase === 'break' ? (
    <PixelBadge tone="success" className="px-2 py-0 text-[11px]">Перерыв</PixelBadge>
  ) : phase === 'awaiting_next_focus' ? (
    <PixelBadge tone="secondary" className="px-2 py-0 text-[11px]">Отдохнули</PixelBadge>
  ) : isOvertime ? (
    <PixelBadge tone={isShieldRunning ? 'secondary' : 'warning'} className="px-2 py-0 text-[11px]">
      {isShieldRunning ? 'Доп. время' : 'Пауза'}
    </PixelBadge>
  ) : isShieldRunning ? (
    <PixelBadge tone="accent" className="px-2 py-0 text-[11px]">Фокус</PixelBadge>
  ) : (
    <PixelBadge tone="warning" className="px-2 py-0 text-[11px]">Пауза</PixelBadge>
  );

  const handleSelectMode = (modeId: string) => {
    const mode = modes.find((m) => m.id === modeId);
    if (!mode) return;
    const resolved = resolveProtocolFromMode(mode);
    setSelectedModeId(mode.id);
    setProtocol(resolved.protocol);
    setCustomCycle(resolved.customCycle);
  };

  const roundIndex = Math.max(1, activeSession?.roundIndex ?? 1);
  const totalRounds = activeSession?.totalRounds;
  const flowBreakMin = computeFlowmodoroBreakMinutes(activeElapsed);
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

  const cycleBadgeText = activeSession
    ? phase === 'break'
      ? `Перерыв · ${awaitingBreakMins} мин`
      : isOvertime
        ? totalRounds
          ? `Раунд ${roundIndex}/${totalRounds} · Доп. время`
          : `Раунд ${roundIndex} · Доп. время`
        : activeProtocol === 'flowmodoro'
          ? `Раунд ${roundIndex} · ÷5`
          : activeProtocol === 'stopwatch'
            ? 'Секундомер'
            : totalRounds
              ? `Раунд ${roundIndex}/${totalRounds} · ${formatProtocolShortLabel(activeProtocol)}`
              : `Раунд ${roundIndex} · ${formatProtocolShortLabel(activeProtocol)}`
    : undefined;

  const isSoundOn = settings.ambientSound !== 'off';
  const isDark = settings.colorScheme === 'dark';

  return (
    <div className="pf-popover-root relative flex flex-col justify-between gap-2 p-3">
      <div
        className={`pf-ambient-mesh ${isShieldRunning ? 'pf-ambient-mesh-active' : ''}`}
        aria-hidden="true"
      />
      <div className="pf-frost-noise" aria-hidden="true" />

      <div className="relative z-10 space-y-2">
        {/* Single-row crisp header: zero wrapping, zero right-edge clipping */}
        <div className="flex flex-nowrap items-center justify-between gap-1.5">
          <div className="flex min-w-0 items-center gap-1.5">
            <span
              className="inline-block h-2 w-2 shrink-0 rounded-full"
              style={{
                background: 'linear-gradient(135deg, var(--pf-ring-start), var(--pf-ring-end))',
                boxShadow: '0 0 8px rgba(var(--pf-accent-rgb), 0.7)',
              }}
              aria-hidden="true"
            />
            <span className="text-modern shrink-0 text-[13px] font-bold" style={{ color: 'var(--pf-text)' }}>
              PixelFocus
            </span>
            {statusBadge}
          </div>

          <div className="flex shrink-0 items-center gap-1">
            <PixelButton
              size="xs"
              variant={isSoundOn ? 'secondary' : 'neutral'}
              className="h-8 w-8 shrink-0 rounded-xl p-0"
              onClick={() =>
                void controller.updateSettings({
                  ambientSound: isSoundOn ? 'off' : 'fireplace',
                })
              }
              title={isSoundOn ? 'Выключить фоновый звук' : 'Включить фоновый звук (Костёр)'}
              aria-label={isSoundOn ? 'Выключить фоновый звук' : 'Включить фоновый звук'}
            >
              <SoundIcon active={isSoundOn} size={15} />
            </PixelButton>

            <PixelButton
              size="xs"
              variant={snapshot.localConfig.popoverPinned ? 'secondary' : 'neutral'}
              className="h-8 w-8 shrink-0 rounded-xl p-0"
              onClick={() => void controller.windowAction('toggle-popover-pin')}
              title={
                snapshot.localConfig.popoverPinned
                  ? 'Открепить мини-окно'
                  : 'Закрепить мини-окно поверх окон'
              }
              aria-label={
                snapshot.localConfig.popoverPinned
                  ? 'Открепить мини-окно'
                  : 'Закрепить мини-окно поверх окон'
              }
            >
              <PinIcon pinned={snapshot.localConfig.popoverPinned} size={15} />
            </PixelButton>

            <PixelButton
              size="xs"
              variant="neutral"
              className="h-8 w-8 shrink-0 rounded-xl p-0"
              onClick={() => void controller.toggleColorScheme()}
              title={isDark ? 'Включить светлую тему' : 'Включить тёмную тему'}
              aria-label={isDark ? 'Включить светлую тему' : 'Включить тёмную тему'}
            >
              <SunMoonIcon isDark={isDark} size={15} />
            </PixelButton>
          </div>
        </div>

        {modes.length === 0 && !activeSession ? (
          <PixelCard className="p-4 text-center">
            <div className="mb-1 text-[14px] font-bold">Пока нет ни одного режима</div>
            <div
              className="mb-3 text-[12px] leading-snug"
              style={{ color: 'var(--pf-text-muted)' }}
            >
              Создайте свой первый режим для учёбы или работы.
            </div>
            <PixelButton variant="primary" size="sm" onClick={() => setModalOpen(true)}>
              + Создать режим
            </PixelButton>
          </PixelCard>
        ) : (
          <PixelCard active={isShieldRunning} className="space-y-2 p-3">
            {activeSession ? (
              <div className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-1.5 text-[13px] font-bold">
                  <FocusIcon id={activeSession.modeIcon} size={15} />
                  <span className="truncate">{activeSession.modeName}</span>
                </div>
                <span className="shrink-0 text-[11px] font-semibold" style={{ color: 'var(--pf-text-muted)' }}>
                  {cycleBadgeText}
                </span>
              </div>
            ) : (
              <div className="space-y-1.5">
                <div className="flex items-center gap-1.5">
                  <select
                    aria-label="Выбор режима"
                    value={selectedMode?.id ?? ''}
                    onChange={(e) => handleSelectMode(e.target.value)}
                    className="glass-input min-w-0 flex-1 px-2.5 py-1 text-[12px] font-semibold"
                  >
                    {modes.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name}
                      </option>
                    ))}
                  </select>
                  <PixelButton size="xs" onClick={() => setModalOpen(true)} title="Новый режим">
                    +
                  </PixelButton>
                </div>

                <div className="flex flex-wrap gap-1" role="group" aria-label="Быстрый выбор протокола">
                  {STUDY_PROTOCOL_PRESETS.map((preset) => {
                    const selected = preset.id === protocol;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => setProtocol(preset.id)}
                        className="pf-glass-btn rounded-lg px-2 py-0.5 text-[11px] font-semibold"
                        style={{
                          background: selected
                            ? 'var(--pf-glass-chip-active-bg)'
                            : 'var(--pf-glass-inset-bg)',
                          borderColor: selected
                            ? 'var(--pf-glass-chip-active-border)'
                            : 'var(--pf-glass-border)',
                          color: selected
                            ? 'var(--pf-glass-chip-active-text)'
                            : 'var(--pf-text)',
                        }}
                      >
                        {preset.shortLabel}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {phase === 'break' && popoverRecoveryMode === 'quiet' ? (
              <div
                className="flex h-[154px] flex-col items-center justify-center gap-2 rounded-2xl border p-3 text-center"
                style={{
                  background:
                    'radial-gradient(circle at 50% 40%, rgba(25, 36, 56, 0.92) 0%, rgba(8, 12, 22, 0.96) 80%)',
                  borderColor: 'var(--pf-glass-border)',
                }}
              >
                <span
                  className="text-[10px] font-semibold uppercase tracking-[0.18em]"
                  style={{ color: 'rgba(226, 232, 240, 0.58)' }}
                >
                  Тихая пауза
                </span>
                <div
                  className="font-digits text-[32px] font-bold leading-none tabular-nums"
                  style={{ color: 'rgba(241, 250, 238, 0.88)' }}
                >
                  {formatClock(displaySeconds)}
                </div>
                <div className="text-[11px]" style={{ color: 'rgba(226, 232, 240, 0.68)' }}>
                  Закройте глаза на 3–5 минут
                </div>
                <PixelButton
                  size="xs"
                  variant="neutral"
                  onClick={() => setPopoverRecoveryMode('none')}
                >
                  Назад
                </PixelButton>
              </div>
            ) : phase === 'break' && popoverRecoveryMode === 'breath' ? (
              <PhysiologicalSighWidget
                compact
                soundVolume={settings.ambientVolume}
                onClose={() => setPopoverRecoveryMode('none')}
              />
            ) : (
              <GlassCircularTimer
                clockText={formatClock(displaySeconds)}
                progress={progressRatio}
                isRunning={isShieldRunning || isBreakRunning}
                isPaused={Boolean(isPaused) && phase !== 'awaiting_break' && phase !== 'awaiting_next_focus'}
                isCompleted={phase === 'awaiting_break'}
                isOvertime={isOvertime}
                phase={phase}
                roundBadge={cycleBadgeText}
                cycleGoal={activeSession?.cycleGoal}
                subtitle=""
                size="sm"
              />
            )}

            {phase === 'break' && popoverRecoveryMode === 'none' ? (
              <div
                className="flex items-center justify-between gap-1.5 rounded-xl border px-2 py-1"
                style={{
                  borderColor: 'var(--pf-glass-border)',
                  backgroundColor: 'var(--pf-glass-inset-bg)',
                }}
              >
                <span
                  className="min-w-0 flex-1 truncate text-[11px]"
                  style={{ color: 'var(--pf-text-muted)' }}
                  title={breakIdeas[breakIdeaIndex % Math.max(1, breakIdeas.length)]}
                >
                  {breakIdeas[breakIdeaIndex % Math.max(1, breakIdeas.length)]}
                </span>
                <div className="flex shrink-0 items-center gap-1">
                  {breakIdeas.length > 1 ? (
                    <button
                      type="button"
                      onClick={() => setBreakIdeaIndex((prev) => (prev + 1) % breakIdeas.length)}
                      className="pf-glass-btn rounded-md px-1.5 py-0.5 text-[10px]"
                      style={{
                        backgroundColor: 'var(--pf-glass-inset-bg)',
                        color: 'var(--pf-text-muted)',
                      }}
                      title="Другая идея"
                      aria-label="Другая идея"
                    >
                      ↻
                    </button>
                  ) : null}
                  <button
                    type="button"
                    onClick={() => setPopoverRecoveryMode('quiet')}
                    className="pf-glass-btn rounded-md px-1.5 py-0.5 text-[10px] font-semibold"
                    style={{
                      backgroundColor: 'var(--pf-glass-inset-bg)',
                      color: 'var(--pf-text)',
                    }}
                  >
                    Тихая пауза
                  </button>
                  <button
                    type="button"
                    onClick={() => setPopoverRecoveryMode('breath')}
                    className="pf-glass-btn rounded-md px-1.5 py-0.5 text-[10px] font-semibold"
                    style={{
                      backgroundColor: 'var(--pf-glass-inset-bg)',
                      color: 'var(--pf-text)',
                    }}
                  >
                    Дыхание
                  </button>
                </div>
              </div>
            ) : null}

            {!activeSession ? (
              <PixelButton
                variant="primary"
                size="sm"
                className="w-full"
                disabled={!selectedMode}
                onClick={() => {
                  if (selectedMode) {
                    void controller.startSession(selectedMode, protocol, customCycle);
                  }
                }}
              >
                Начать фокус
              </PixelButton>
            ) : phase === 'awaiting_break' ? (
              <div className="grid grid-cols-2 gap-1.5">
                <PixelButton
                  size="xs"
                  variant="primary"
                  className="col-span-2"
                  onClick={() => void controller.startBreak(activeSession.id)}
                >
                  Начать перерыв ({awaitingBreakMins} мин)
                </PixelButton>
                <PixelButton
                  size="xs"
                  variant="secondary"
                  onClick={() => void controller.extendFocus(activeSession.id, 300)}
                >
                  Дожать +5 мин
                </PixelButton>
                <PixelButton
                  size="xs"
                  variant="neutral"
                  onClick={() =>
                    void controller.finishSession(activeSession.id, activeElapsed, 'completed')
                  }
                >
                  Завершить цикл
                </PixelButton>
              </div>
            ) : phase === 'break' ? (
              <div className="grid grid-cols-3 gap-1.5">
                {activeSession.status === 'running' ? (
                  <PixelButton
                    size="xs"
                    variant="secondary"
                    onClick={() => void controller.pauseSession(activeSession.id, phaseElapsed)}
                  >
                    Пауза
                  </PixelButton>
                ) : (
                  <PixelButton
                    size="xs"
                    variant="primary"
                    onClick={() => void controller.resumeSession(activeSession.id)}
                  >
                    Далее
                  </PixelButton>
                )}
                <PixelButton
                  size="xs"
                  variant="neutral"
                  onClick={() => void controller.extendBreak(activeSession.id, 300)}
                >
                  +5 мин
                </PixelButton>
                <PixelButton
                  size="xs"
                  variant="primary"
                  onClick={() => void controller.startNextRound(activeSession.id)}
                >
                  Раунд {roundIndex + 1}
                </PixelButton>
              </div>
            ) : phase === 'awaiting_next_focus' ? (
              <div className="grid grid-cols-2 gap-1.5">
                <PixelButton
                  size="xs"
                  variant="primary"
                  className="col-span-2"
                  onClick={() => void controller.startNextRound(activeSession.id)}
                >
                  Начать раунд {roundIndex + 1}
                </PixelButton>
                <PixelButton
                  size="xs"
                  variant="secondary"
                  onClick={() => void controller.extendBreak(activeSession.id, 300)}
                >
                  Ещё +5 мин
                </PixelButton>
                <PixelButton
                  size="xs"
                  variant="neutral"
                  onClick={() =>
                    void controller.finishSession(activeSession.id, activeElapsed, 'completed')
                  }
                >
                  Завершить цикл
                </PixelButton>
              </div>
            ) : isTimedCycle && isOvertime ? (
              <div className="grid grid-cols-3 gap-1.5">
                <PixelButton
                  size="xs"
                  variant="primary"
                  onClick={() =>
                    void controller.finishFocusToBreak(activeSession.id, activeElapsed)
                  }
                >
                  На перерыв
                </PixelButton>
                {isShieldRunning ? (
                  <PixelButton
                    size="xs"
                    variant="secondary"
                    onClick={() => void controller.pauseSession(activeSession.id, activeElapsed)}
                  >
                    Пауза
                  </PixelButton>
                ) : (
                  <PixelButton
                    size="xs"
                    variant="primary"
                    onClick={() => void controller.resumeSession(activeSession.id)}
                  >
                    Далее
                  </PixelButton>
                )}
                <PixelButton
                  size="xs"
                  variant="neutral"
                  title="Завершить весь учебный цикл"
                  onClick={() =>
                    void controller.finishSession(
                      activeSession.id,
                      activeElapsed,
                      'completed_early',
                    )
                  }
                >
                  Стоп цикл
                </PixelButton>
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-1.5">
                {isShieldRunning ? (
                  <PixelButton
                    size="xs"
                    variant="secondary"
                    onClick={() => void controller.pauseSession(activeSession.id, activeElapsed)}
                  >
                    Пауза
                  </PixelButton>
                ) : (
                  <PixelButton
                    size="xs"
                    variant="primary"
                    onClick={() => void controller.resumeSession(activeSession.id)}
                  >
                    Далее
                  </PixelButton>
                )}
                {activeProtocol === 'flowmodoro' ? (
                  <PixelButton
                    size="xs"
                    variant="primary"
                    onClick={() =>
                      void controller.completeFocusPhase(activeSession.id, activeElapsed, {
                        startBreakImmediately: true,
                        breakDurationSec: flowBreakMin * 60,
                      })
                    }
                  >
                    На перерыв
                  </PixelButton>
                ) : isTimedCycle ? (
                  <PixelButton
                    size="xs"
                    variant="neutral"
                    disabled={activeElapsed < 60}
                    title={
                      activeElapsed < 60
                        ? 'Переход на перерыв доступен после 1 минуты'
                        : 'Засчитать фокус и перейти к перерыву'
                    }
                    onClick={() =>
                      void controller.finishFocusToBreak(activeSession.id, activeElapsed)
                    }
                  >
                    На перерыв
                  </PixelButton>
                ) : (
                  <PixelButton
                    size="xs"
                    variant="neutral"
                    disabled={activeElapsed < 60}
                    title={
                      activeElapsed < 60
                        ? 'Завершить досрочно можно после 1 минуты'
                        : 'Засчитать текущее время'
                    }
                    onClick={() =>
                      void controller.finishSession(
                        activeSession.id,
                        activeElapsed,
                        'completed_early',
                      )
                    }
                  >
                    Завершить
                  </PixelButton>
                )}
                {isTimedCycle &&
                (activeElapsed >= 60 || (activeSession.completedFocusRounds ?? 0) > 0) ? (
                  <PixelButton
                    size="xs"
                    variant="neutral"
                    title="Завершить весь учебный цикл"
                    onClick={() =>
                      void controller.finishSession(
                        activeSession.id,
                        activeElapsed,
                        'completed_early',
                      )
                    }
                  >
                    Стоп цикл
                  </PixelButton>
                ) : (
                  <PixelButton
                    size="xs"
                    variant="danger"
                    onClick={() => void controller.cancelSession(activeSession.id, activeElapsed)}
                  >
                    Сброс
                  </PixelButton>
                )}
              </div>
            )}
          </PixelCard>
        )}
      </div>

      <div className="relative z-10 space-y-1.5 pt-0.5">
        <div className="space-y-1">
          <div className="flex items-center justify-between text-[11px] font-semibold" style={{ color: 'var(--pf-text-muted)' }}>
            <span>Цель дня</span>
            <span className="tabular-nums">
              {dailyGoal.todayMinutes}/{dailyGoal.goalMinutes} мин ({dailyGoal.todayGoalPercent}%)
            </span>
          </div>
          <div
            className="h-1.5 w-full overflow-hidden rounded-full border"
            style={{
              borderColor: 'var(--pf-glass-border)',
              backgroundColor: 'var(--pf-glass-inset-bg)',
            }}
          >
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{
                width: `${dailyGoal.todayGoalPercent}%`,
                background:
                  'linear-gradient(90deg, var(--pf-ring-start), var(--pf-ring-end))',
              }}
            />
          </div>
        </div>

        <div className="flex items-center justify-between gap-2">
          <div className="text-[12px] font-bold tabular-nums" style={{ color: 'var(--pf-text-muted)' }}>
            Сегодня: {formatDurationRu(stats.todaySec)}
          </div>
          <PixelButton
            size="xs"
            variant="secondary"
            onClick={() => void controller.windowAction('open-main')}
          >
            Открыть полностью
          </PixelButton>
        </div>
      </div>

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
    </div>
  );
};
