import React, { useEffect, useMemo, useState } from 'react';
import {
  computeActiveElapsedSec,
  computeDailyGoalProgress,
  computeFocusStats,
  computeMascotProgress,
  computeRemainingSec,
  isCountableSession,
  TimerKind,
  toLocalDateKey,
} from '@pixel-focus/shared';
import { ActivitySparklineCard } from '../components/bento/ActivitySparklineCard';
import { AmbientSoundBar } from '../components/bento/AmbientSoundBar';
import { DisciplineMiniCard } from '../components/bento/DisciplineMiniCard';
import { FocusKpiStrip } from '../components/bento/FocusKpiStrip';
import { MascotGlassShowcase } from '../components/bento/MascotGlassShowcase';
import { SessionNotePrompt } from '../components/bento/SessionNotePrompt';
import { GlassCircularTimer } from '../components/GlassCircularTimer';
import { MascotPanel } from '../components/mascot/MascotPanel';
import { MascotWardrobeModal } from '../components/mascot/MascotWardrobeModal';
import { ModeFormModal } from '../components/ModeFormModal';
import { PixelIcon } from '../components/PixelIcons';
import { PixelBadge, PixelButton, PixelCard } from '../components/PixelUI';
import { PixelScene } from '../components/scenes/PixelScene';
import { useMascotCompanion } from '../hooks/useMascotCompanion';
import { usePixelFocus } from '../hooks/usePixelFocus';
import { useInterfaceStyle } from '../theme/interfaceStyleContext';
import { formatClock, formatDurationRu, pluralizeRu } from '../utils/formatters';

interface FocusViewProps {
  controller: ReturnType<typeof usePixelFocus>;
  soundPreview?: boolean;
  onToggleSoundPreview?: () => void;
}

export const FocusView: React.FC<FocusViewProps> = ({
  controller,
  soundPreview = false,
  onToggleSoundPreview,
}) => {
  const isGlass = useInterfaceStyle() === 'glass';
  const { snapshot, nowMs } = controller;
  const { activeSession, modes, sessions, distractionEvents, settings } = snapshot.state;

  const [selectedModeId, setSelectedModeId] = useState<string>('');
  const [timerKind, setTimerKind] = useState<TimerKind>('timer');
  const [durationMinutes, setDurationMinutes] = useState<number>(25);
  const [modalOpen, setModalOpen] = useState(false);
  const [wardrobeOpen, setWardrobeOpen] = useState(false);
  const [finishNoteOpen, setFinishNoteOpen] = useState(false);

  const mascotProgress = useMemo(
    () => computeMascotProgress(snapshot.state, nowMs),
    [snapshot.state, nowMs],
  );
  const companion = useMascotCompanion(snapshot.state, mascotProgress.heatTier.id);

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

  const quickStartModes = useMemo(() => modes.slice(0, 3), [modes]);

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

  if (isGlass) {
    const isFocusing = activeSession?.status === 'running';
    const isPaused = activeSession?.status === 'paused';

    return (
      <div className="flex flex-1 flex-col gap-4">
        {/* 12-column Flagship Bento Grid */}
        <div className="grid flex-1 grid-cols-1 items-stretch gap-4 min-[820px]:grid-cols-12">
          {/* Left Hero Column (7 cols): Primary Luminous Timer */}
          <PixelCard
            active={isFocusing}
            className="flex flex-col justify-between overflow-hidden min-[820px]:col-span-7"
          >
            <div className="pixel-card-header flex flex-wrap items-center justify-between gap-2 px-5 py-3">
              {activeSession ? (
                <div className="flex min-w-0 items-center gap-2">
                  <PixelIcon id={activeSession.modeIcon} size={18} />
                  <span className="truncate text-[16px] font-bold leading-snug">
                    {activeSession.modeName}
                  </span>
                </div>
              ) : (
                <div className="min-w-0 truncate text-[16px] font-bold leading-snug">
                  {selectedMode ? `Режим: ${selectedMode.name}` : 'Таймер фокуса'}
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

            <div className="flex flex-1 flex-col justify-between gap-3.5 p-4 sm:p-5">
              <GlassCircularTimer
                clockText={formatClock(clockSec)}
                progress={timerProgress}
                isRunning={isFocusing}
                isPaused={isPaused}
                subtitle={timerSubtitle}
                modeLabel={activeSession?.modeName ?? selectedMode?.name}
                heatTierLabel={isFocusing ? mascotProgress.heatTier.label : undefined}
                size="lg"
              />

              {/* Mode Selector Pills or Inline Onboarding Pill */}
              {!activeSession ? (
                <div className="space-y-3">
                  {modes.length === 0 ? (
                    <div
                      className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border px-3.5 py-2.5"
                      style={{
                        backgroundColor: 'var(--pf-glass-inset-bg)',
                        borderColor: 'var(--pf-glass-border)',
                      }}
                    >
                      <span className="text-[13px] font-medium" style={{ color: 'var(--pf-text-muted)' }}>
                        Создайте свой первый режим для фокуса
                      </span>
                      <PixelButton size="sm" variant="primary" onClick={() => setModalOpen(true)}>
                        + Создать режим
                      </PixelButton>
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center gap-1.5">
                      {modes.map((mode) => {
                        const isSelected = selectedMode?.id === mode.id;
                        return (
                          <button
                            key={mode.id}
                            type="button"
                            onClick={() => handleChooseMode(mode.id)}
                            className="pf-glass-btn inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-[13px] font-semibold leading-snug"
                            style={{
                              background: isSelected
                                ? 'var(--pf-glass-chip-active-bg)'
                                : 'var(--pf-glass-inset-bg)',
                              borderColor: isSelected
                                ? 'var(--pf-glass-chip-active-border)'
                                : 'var(--pf-glass-border)',
                              color: isSelected
                                ? 'var(--pf-glass-chip-active-text)'
                                : 'var(--pf-text)',
                              boxShadow: isSelected ? '0 0 16px rgba(255, 158, 0, 0.16)' : 'none',
                            }}
                          >
                            <PixelIcon id={mode.icon} size={15} />
                            <span>{mode.name}</span>
                            <span className="opacity-70 tabular-nums">
                              {mode.defaultTimerKind === 'timer'
                                ? `${mode.defaultDurationMinutes}м`
                                : '∞'}
                            </span>
                          </button>
                        );
                      })}
                      <PixelButton size="xs" variant="neutral" onClick={() => setModalOpen(true)}>
                        + Новый режим
                      </PixelButton>
                    </div>
                  )}

                  {/* Segmented Kind Control + Duration Presets */}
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
                          className="pixel-input w-14 px-2 py-1 text-center text-[13px] font-bold tabular-nums"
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
                onSelectSound={(nextSound) => void controller.updateSettings({ ambientSound: nextSound })}
                onChangeVolume={(nextVol) => void controller.updateSettings({ ambientVolume: nextVol })}
                onTogglePreview={() => onToggleSoundPreview?.()}
              />
            </div>
          </PixelCard>

          {/* Right Column (5 cols): Mascot Terrarium + 2 Compact Bento Widgets */}
          <div className="flex flex-col gap-4 min-[820px]:col-span-5">
            <MascotGlassShowcase
              themeId={settings.themeId}
              colorScheme={settings.colorScheme}
              mascot={snapshot.state.mascot}
              progress={mascotProgress}
              mood={companion.mood}
              microScene={companion.microScene}
              isFocusing={isFocusing}
              speechText={companion.speechText}
              pokeTick={companion.pokeTick}
              onPoke={companion.handlePoke}
              onFeed={() => {
                if (snapshot.state.mascot.treats < 1) return;
                companion.handleFedAnimation();
                void controller.feedMascot();
              }}
              onOpenWardrobe={() => setWardrobeOpen(true)}
            />

            <div className="grid grid-cols-2 gap-3">
              <ActivitySparklineCard
                dailyBars={stats.dailyBars}
                last7DaysSec={stats.last7DaysSec}
              />
              <DisciplineMiniCard discipline={stats.discipline} />
            </div>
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

        <MascotWardrobeModal
          open={wardrobeOpen}
          mascot={snapshot.state.mascot}
          progress={mascotProgress}
          mood={companion.mood}
          onClose={() => setWardrobeOpen(false)}
          onRename={controller.renameMascot}
          onCustomize={controller.customizeMascot}
        />
      </div>
    );
  }

  // Pixel Retro Layout (preserved intact)
  const mascotPanelNode = (
    <MascotPanel
      mascot={snapshot.state.mascot}
      progress={mascotProgress}
      mood={companion.mood}
      microScene={companion.microScene}
      isFocusing={activeSession?.status === 'running'}
      speechText={companion.speechText}
      onPoke={companion.handlePoke}
      onFeed={() => {
        if (snapshot.state.mascot.treats < 1) return;
        companion.handleFedAnimation();
        void controller.feedMascot();
      }}
      onOpenWardrobe={() => setWardrobeOpen(true)}
    />
  );

  const modesPanelNode = (
    <PixelCard alt className="flex flex-col justify-between p-4 sm:p-5">
      <div>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-[19px] font-bold leading-snug">Ваши режимы</h3>
          <PixelButton size="sm" variant="primary" onClick={() => setModalOpen(true)}>
            + Новый режим
          </PixelButton>
        </div>

        <div className="flex flex-wrap gap-2">
          {modes.map((mode) => {
            const isSelected = selectedMode?.id === mode.id;
            return (
              <button
                key={mode.id}
                type="button"
                disabled={Boolean(activeSession)}
                onClick={() => handleChooseMode(mode.id)}
                className="pixel-btn inline-flex items-center gap-2 px-3 py-2 text-[14px] font-bold leading-snug"
                style={{
                  backgroundColor: isSelected ? 'var(--pf-accent)' : 'var(--pf-surface)',
                  color: isSelected ? 'var(--pf-accent-text)' : 'var(--pf-text)',
                }}
              >
                <PixelIcon id={mode.icon} size={16} />
                <span>{mode.name}</span>
                <span className="opacity-75">
                  {mode.defaultTimerKind === 'timer'
                    ? `${mode.defaultDurationMinutes}м`
                    : '∞'}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div
        className="mt-4 border-t-2 pt-3 text-[14px] leading-relaxed"
        style={{ borderColor: 'var(--pf-border)', color: 'var(--pf-text-muted)' }}
      >
        <div className="flex items-center gap-2">
          <span>
            Защита от отвлечений:{' '}
            <strong style={{ color: 'var(--pf-text)' }}>
              {settings.antiDistractionEnabled ? 'Активна во время фокуса' : 'Отключена'}
            </strong>
          </span>
        </div>
        {activeSession && activeElapsed < 60 ? (
          <div className="mt-1">
            Кнопка «Завершить» станет активна после 1 минуты фокуса.
          </div>
        ) : null}
      </div>
    </PixelCard>
  );

  const timerCardNode = (
    <PixelCard className="flex flex-col justify-between overflow-hidden">
      <div className="pixel-card-header flex flex-wrap items-center justify-between gap-2 px-4 py-3">
        {activeSession ? (
          <div className="flex min-w-0 items-center gap-2">
            <PixelIcon id={activeSession.modeIcon} size={20} />
            <span className="truncate text-[17px] font-bold leading-snug">
              {activeSession.modeName}
            </span>
          </div>
        ) : (
          <div className="min-w-0 truncate text-[17px] font-bold leading-snug">
            {selectedMode ? `Режим: ${selectedMode.name}` : 'Выберите режим'}
          </div>
        )}

        {activeSession ? (
          <PixelBadge tone={activeSession.status === 'running' ? 'accent' : 'warning'}>
            {activeSession.status === 'running' ? 'Идёт фокус' : 'На паузе'}
          </PixelBadge>
        ) : (
          <PixelBadge tone="neutral">Готов к старту</PixelBadge>
        )}
      </div>

      <div className="flex flex-1 flex-col justify-between p-4 sm:p-5">
        <div className="my-5 text-center sm:my-7">
          <div className="font-digits text-[36px] leading-none tracking-wider min-[500px]:text-[46px] lg:text-[56px]">
            {formatClock(clockSec)}
          </div>
          <div
            className="mt-3 text-[14px] font-semibold"
            style={{ color: 'var(--pf-text-muted)' }}
          >
            {timerSubtitle}
          </div>
        </div>

        {!activeSession ? (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1.5">
                <PixelButton
                  size="sm"
                  variant={timerKind === 'timer' ? 'secondary' : 'neutral'}
                  onClick={() => setTimerKind('timer')}
                >
                  Таймер
                </PixelButton>
                <PixelButton
                  size="sm"
                  variant={timerKind === 'stopwatch' ? 'secondary' : 'neutral'}
                  onClick={() => setTimerKind('stopwatch')}
                >
                  Секундомер
                </PixelButton>
              </div>

              {timerKind === 'timer' ? (
                <div className="flex flex-wrap items-center gap-1.5">
                  {[25, 45, 60].map((preset) => (
                    <PixelButton
                      key={preset}
                      size="sm"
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
                    className="pixel-input w-16 px-2 py-1 text-center text-[14px] font-bold"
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
              Запустить фокус-сессию
            </PixelButton>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-2 min-[440px]:grid-cols-3">
            {activeSession.status === 'running' ? (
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
                  : 'Засчитать прошедшее время'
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

            <PixelButton
              variant="danger"
              onClick={() => void controller.cancelSession(activeSession.id, activeElapsed)}
            >
              Отменить
            </PixelButton>
          </div>
        )}
      </div>
    </PixelCard>
  );

  return (
    <div className="flex flex-1 flex-col justify-between gap-4">
      <div className="space-y-4">
        <PixelScene
          themeId={settings.themeId}
          colorScheme={settings.colorScheme}
          isActive={activeSession?.status === 'running'}
          mascot={{
            name: snapshot.state.mascot.name,
            stageId: mascotProgress.stage.id,
            heatTier: mascotProgress.heatTier.id,
            flameColor: snapshot.state.mascot.flameColor,
            accessory: snapshot.state.mascot.accessory,
            mood: companion.mood,
            microScene: companion.microScene,
            speechText: companion.speechText,
            pokeTick: companion.pokeTick,
            onPoke: companion.handlePoke,
          }}
        />

        {mascotPanelNode}

        {modes.length === 0 && !activeSession ? (
          <PixelCard className="p-6 text-center sm:p-8">
            <h2 className="mb-2 text-[20px] font-bold leading-snug sm:text-[22px]">
              Добро пожаловать в PixelFocus!
            </h2>
            <p
              className="mx-auto mb-5 max-w-lg text-[15px] leading-relaxed"
              style={{ color: 'var(--pf-text-muted)' }}
            >
              Здесь нет навязанных шаблонов. Создайте свои режимы для учёбы, кодинга или чтения —
              и запустите первую фокус-сессию.
            </p>
            <PixelButton variant="primary" onClick={() => setModalOpen(true)}>
              + Создать режим
            </PixelButton>
          </PixelCard>
        ) : (
          <div className="grid grid-cols-1 gap-4 min-[760px]:grid-cols-[1.25fr_1fr]">
            {timerCardNode}
            {modesPanelNode}
          </div>
        )}
      </div>

      <PixelCard alt className="p-4 sm:p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-[19px] font-bold leading-snug">
            Сегодняшний прогресс и быстрый старт
          </h3>
          <PixelBadge tone="secondary">
            Серия: {stats.currentStreakDays}{' '}
            {pluralizeRu(stats.currentStreakDays, 'день', 'дня', 'дней')}
          </PixelBadge>
        </div>

        <div className="grid grid-cols-2 gap-2.5 min-[760px]:grid-cols-4">
          {[
            { label: 'Фокус сегодня', value: formatDurationRu(stats.todaySec) },
            { label: 'Сессий сегодня', value: String(todaySessionsCount) },
            { label: 'За 7 дней', value: formatDurationRu(stats.last7DaysSec) },
            { label: 'Чистых сессий', value: `${stats.discipline.cleanPercent}%` },
          ].map((tile) => (
            <div
              key={tile.label}
              className="border-2 p-2.5 sm:p-3"
              style={{
                borderColor: 'var(--pf-border)',
                backgroundColor: 'var(--pf-surface)',
              }}
            >
              <div
                className="text-[12px] font-semibold"
                style={{ color: 'var(--pf-text-muted)' }}
              >
                {tile.label}
              </div>
              <div className="mt-1 text-[20px] font-bold leading-tight">{tile.value}</div>
            </div>
          ))}
        </div>

        {!activeSession && quickStartModes.length > 0 ? (
          <div
            className="mt-3 flex flex-wrap items-center gap-2 border-t-2 pt-3"
            style={{ borderColor: 'var(--pf-border)' }}
          >
            <span className="text-[13px] font-semibold" style={{ color: 'var(--pf-text-muted)' }}>
              Быстрый старт:
            </span>
            {quickStartModes.map((mode) => (
              <PixelButton
                key={mode.id}
                size="sm"
                variant="neutral"
                onClick={() =>
                  void controller.startSession(
                    mode,
                    mode.defaultTimerKind,
                    mode.defaultDurationMinutes,
                  )
                }
              >
                <PixelIcon id={mode.icon} size={15} />
                <span>{mode.name}</span>
                <span style={{ color: 'var(--pf-text-muted)' }}>
                  {mode.defaultTimerKind === 'timer' ? `${mode.defaultDurationMinutes}м` : '∞'}
                </span>
              </PixelButton>
            ))}
          </div>
        ) : activeSession ? (
          <div
            className="mt-3 border-t-2 pt-2.5 text-[14px]"
            style={{ borderColor: 'var(--pf-border)', color: 'var(--pf-text-muted)' }}
          >
            Идёт активная сессия «{activeSession.modeName}» — оставайтесь в потоке!
          </div>
        ) : null}
      </PixelCard>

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

      <MascotWardrobeModal
        open={wardrobeOpen}
        mascot={snapshot.state.mascot}
        progress={mascotProgress}
        mood={companion.mood}
        onClose={() => setWardrobeOpen(false)}
        onRename={controller.renameMascot}
        onCustomize={controller.customizeMascot}
      />
    </div>
  );
};
