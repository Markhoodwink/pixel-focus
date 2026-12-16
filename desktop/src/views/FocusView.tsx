import React, { useEffect, useMemo, useState } from 'react';
import {
  computeActiveElapsedSec,
  computeDailyGoalProgress,
  computeFocusStats,
  computeRemainingSec,
  getRecentSessions,
  isCountableSession,
  TimerKind,
  toLocalDateKey,
} from '@pixel-focus/shared';
import { ActivitySparklineCard } from '../components/bento/ActivitySparklineCard';
import { AmbientSoundBar } from '../components/bento/AmbientSoundBar';
import { DisciplineMiniCard } from '../components/bento/DisciplineMiniCard';
import { FocusKpiStrip } from '../components/bento/FocusKpiStrip';
import { QuickModesCard } from '../components/bento/QuickModesCard';
import { RecentSessionsCard } from '../components/bento/RecentSessionsCard';
import { SessionNotePrompt } from '../components/bento/SessionNotePrompt';
import { GlassCircularTimer } from '../components/GlassCircularTimer';
import { FocusIcon } from '../components/Icons';
import { ModeFormModal } from '../components/ModeFormModal';
import { PixelBadge, PixelButton, PixelCard } from '../components/PixelUI';
import { usePixelFocus } from '../hooks/usePixelFocus';
import { formatClock, formatDurationRu } from '../utils/formatters';

interface FocusViewProps {
  controller: ReturnType<typeof usePixelFocus>;
  soundPreview?: boolean;
  onToggleSoundPreview?: () => void;
  onOpenStats?: () => void;
}

export const FocusView: React.FC<FocusViewProps> = ({
  controller,
  soundPreview = false,
  onToggleSoundPreview,
  onOpenStats,
}) => {
  const { snapshot, nowMs } = controller;
  const { activeSession, modes, sessions, distractionEvents, customSounds, settings } = snapshot.state;

  const [selectedModeId, setSelectedModeId] = useState<string>('');
  const [timerKind, setTimerKind] = useState<TimerKind>('timer');
  const [durationMinutes, setDurationMinutes] = useState<number>(25);
  const [modalOpen, setModalOpen] = useState(false);
  const [finishNoteOpen, setFinishNoteOpen] = useState(false);

  useEffect(() => {
    if (modes.length === 0) {
      setSelectedModeId('');
      return;
    }
    const existing = modes.find((m) => m.id === selectedModeId);
    if (!existing) {
      const first = modes[0];
      setSelectedModeId(first.id);
      setTimerKind(first.defaultTimerKind);
      setDurationMinutes(first.defaultDurationMinutes);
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

  const dailyGoal = useMemo(
    () => computeDailyGoalProgress(stats.todaySec, settings.dailyGoalMinutes),
    [stats.todaySec, settings.dailyGoalMinutes],
  );

  const recentThree = useMemo(
    () => getRecentSessions(sessions, modes, 3),
    [sessions, modes],
  );

  useEffect(() => {
    if (!activeSession) {
      setFinishNoteOpen(false);
    }
  }, [activeSession]);

  const activeElapsed = activeSession ? computeActiveElapsedSec(activeSession, nowMs) : 0;
  const activeRemaining = activeSession ? computeRemainingSec(activeSession, nowMs) : null;
  const clockSec = activeSession
    ? activeSession.timerKind === 'timer'
      ? (activeRemaining ?? 0)
      : activeElapsed
    : timerKind === 'timer'
      ? durationMinutes * 60
      : 0;

  const timerProgress = activeSession
    ? activeSession.timerKind === 'timer' && activeSession.targetDurationSec
      ? Math.min(1, activeElapsed / Math.max(1, activeSession.targetDurationSec))
      : dailyGoal.todayMinutes > 0
        ? dailyGoal.todayGoalPercent / 100
        : (activeElapsed % 60) / 60
    : dailyGoal.todayMinutes > 0
      ? Math.max(0.05, dailyGoal.todayGoalPercent / 100)
      : 1;

  const handleChooseMode = (modeId: string) => {
    const mode = modes.find((m) => m.id === modeId);
    if (!mode) return;
    setSelectedModeId(mode.id);
    setTimerKind(mode.defaultTimerKind);
    setDurationMinutes(mode.defaultDurationMinutes);
  };

  const timerSubtitle = activeSession
    ? `Прошло: ${formatDurationRu(activeElapsed)} · Отбито отвлечений: ${activeSession.resistedDistractions}`
    : timerKind === 'timer'
      ? `Таймер на ${durationMinutes} мин`
      : 'Свободный секундомер без ограничения';

  const isFocusing = activeSession?.status === 'running';
  const isPaused = activeSession?.status === 'paused';

  return (
    <div className="flex flex-col gap-4">
      {/* 12-column Clean Bento Grid */}
      <div className="grid grid-cols-1 items-start gap-4 min-[820px]:grid-cols-12">
        {/* Left Hero Column (7 cols): Primary Luminous Timer */}
        <PixelCard
          active={isFocusing}
          className="flex flex-col overflow-hidden min-[820px]:col-span-7"
        >
          <div className="glass-card-header flex flex-wrap items-center justify-between gap-2 px-5 py-3">
            {activeSession ? (
              <div className="flex min-w-0 items-center gap-2">
                <FocusIcon id={activeSession.modeIcon} size={18} />
                <span className="truncate text-[16px] font-bold leading-snug">
                  {activeSession.modeName}
                </span>
              </div>
            ) : selectedMode ? (
              <div className="flex min-w-0 items-center gap-2">
                <FocusIcon id={selectedMode.icon} size={18} />
                <span className="truncate text-[16px] font-bold leading-snug">
                  Режим: {selectedMode.name}
                </span>
              </div>
            ) : (
              <div className="min-w-0 truncate text-[16px] font-bold leading-snug">
                Таймер фокуса
              </div>
            )}

            {activeSession ? (
              <PixelBadge tone={isFocusing ? 'accent' : 'warning'}>
                {isFocusing ? 'Идёт фокус' : 'На паузе'}
              </PixelBadge>
            ) : (
              <PixelBadge tone="neutral">Готов к старту</PixelBadge>
            )}
          </div>

          <div className="flex flex-col gap-3.5 p-4 sm:p-5">
            <GlassCircularTimer
              clockText={formatClock(clockSec)}
              progress={timerProgress}
              isRunning={isFocusing}
              isPaused={isPaused}
              subtitle={timerSubtitle}
              modeLabel={activeSession?.modeName ?? selectedMode?.name}
              size="lg"
            />

            {!activeSession ? (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="pf-glass-segmented">
                    <button
                      type="button"
                      onClick={() => setTimerKind('timer')}
                      className={`pf-glass-segmented-btn ${
                        timerKind === 'timer' ? 'pf-glass-segmented-btn-active' : ''
                      }`}
                    >
                      Таймер
                    </button>
                    <button
                      type="button"
                      onClick={() => setTimerKind('stopwatch')}
                      className={`pf-glass-segmented-btn ${
                        timerKind === 'stopwatch' ? 'pf-glass-segmented-btn-active' : ''
                      }`}
                    >
                      Секундомер
                    </button>
                  </div>

                  {timerKind === 'timer' ? (
                    <div className="flex flex-wrap items-center gap-1.5">
                      {[25, 45, 60].map((preset) => (
                        <PixelButton
                          key={preset}
                          size="xs"
                          variant={durationMinutes === preset ? 'secondary' : 'neutral'}
                          onClick={() => setDurationMinutes(preset)}
                        >
                          {preset}м
                        </PixelButton>
                      ))}
                      <input
                        type="number"
                        min={1}
                        max={480}
                        aria-label="Своя длительность в минутах"
                        value={durationMinutes}
                        onChange={(e) =>
                          setDurationMinutes(Math.max(1, Number(e.target.value) || 1))
                        }
                        className="glass-input w-14 px-2 py-1 text-center text-[13px] font-bold tabular-nums"
                      />
                    </div>
                  ) : null}
                </div>

                <PixelButton
                  variant="primary"
                  className="w-full py-2.5 text-[15px]"
                  disabled={!selectedMode}
                  onClick={() => {
                    if (selectedMode) {
                      void controller.startSession(selectedMode, timerKind, durationMinutes);
                    }
                  }}
                >
                  Начать фокус
                </PixelButton>
              </div>
            ) : finishNoteOpen ? (
              <SessionNotePrompt
                onCancelPrompt={() => setFinishNoteOpen(false)}
                onSave={(note) => {
                  setFinishNoteOpen(false);
                  void controller.finishSession(
                    activeSession.id,
                    activeElapsed,
                    'completed_early',
                    note,
                  );
                }}
              />
            ) : (
              <div className="space-y-2.5">
                <div className="grid grid-cols-1 gap-2 min-[440px]:grid-cols-3">
                  {isFocusing ? (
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

                  <PixelButton
                    variant="danger"
                    onClick={() => void controller.cancelSession(activeSession.id, activeElapsed)}
                  >
                    Отменить
                  </PixelButton>
                </div>
                {activeElapsed < 60 ? (
                  <div className="text-center text-[12px]" style={{ color: 'var(--pf-text-muted)' }}>
                    Кнопка «Завершить» станет активна после 1 минуты фокуса.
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

        {/* Right Productivity Column (5 cols) */}
        <div className="flex flex-col gap-4 min-[820px]:col-span-5">
          <QuickModesCard
            modes={modes}
            selectedModeId={selectedMode?.id ?? ''}
            disabled={Boolean(activeSession)}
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
          />
        </div>
      </div>

      {/* Bottom Compact 4-KPI Bento Strip */}
      <FocusKpiStrip
        stats={stats}
        dailyGoal={dailyGoal}
        todaySessionsCount={todaySessionsCount}
        antiDistractionEnabled={settings.antiDistractionEnabled}
        isFocusing={isFocusing}
        isPaused={isPaused}
        syncStatus={snapshot.syncStatus}
      />

      <ModeFormModal
        open={modalOpen}
        editingMode={null}
        onClose={() => setModalOpen(false)}
        onSave={async (data) => {
          const created = await controller.createMode(data);
          setSelectedModeId(created.id);
          setTimerKind(created.defaultTimerKind);
          setDurationMinutes(created.defaultDurationMinutes);
        }}
      />
    </div>
  );
};
