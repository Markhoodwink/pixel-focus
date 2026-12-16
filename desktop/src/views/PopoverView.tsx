import React, { useEffect, useMemo, useState } from 'react';
import {
  computeActiveElapsedSec,
  computeDailyGoalProgress,
  computeFocusStats,
  computeMascotProgress,
  computeRemainingSec,
  TimerKind,
} from '@pixel-focus/shared';
import { FLAME_PALETTES } from '../components/mascot/flameTypes';
import { PixelFlameCanvas } from '../components/mascot/PixelFlameCanvas';
import { SmoothFlameCanvas } from '../components/mascot/SmoothFlameCanvas';
import { ModeFormModal } from '../components/ModeFormModal';
import { PixelIcon } from '../components/PixelIcons';
import {
  PixelBadge,
  PixelButton,
  PixelCard,
  SchemeToggleButton,
} from '../components/PixelUI';
import { PixelScene } from '../components/scenes/PixelScene';
import { usePixelFocus } from '../hooks/usePixelFocus';
import { useInterfaceStyle } from '../theme/interfaceStyleContext';
import { formatClock, formatDurationRu } from '../utils/formatters';

interface PopoverViewProps {
  controller: ReturnType<typeof usePixelFocus>;
}

export const PopoverView: React.FC<PopoverViewProps> = ({ controller }) => {
  const isGlass = useInterfaceStyle() === 'glass';
  const { snapshot, nowMs } = controller;
  const { activeSession, modes, sessions, distractionEvents, settings } = snapshot.state;

  const [selectedModeId, setSelectedModeId] = useState<string>('');
  const [timerKind, setTimerKind] = useState<TimerKind>('timer');
  const [durationMinutes, setDurationMinutes] = useState<number>(25);
  const [modalOpen, setModalOpen] = useState(false);

  useEffect(() => {
    if (modes.length === 0) {
      setSelectedModeId('');
      return;
    }
    const found = modes.find((m) => m.id === selectedModeId) ?? modes[0];
    if (found && found.id !== selectedModeId) {
      setSelectedModeId(found.id);
      setTimerKind(found.defaultTimerKind);
      setDurationMinutes(found.defaultDurationMinutes);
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
  const mascotProgress = useMemo(
    () => computeMascotProgress(snapshot.state, nowMs),
    [snapshot.state, nowMs],
  );
  const mascotMood = activeSession
    ? activeSession.status === 'paused'
      ? 'paused'
      : 'focus'
    : 'idle';

  const activeElapsed = activeSession ? computeActiveElapsedSec(activeSession, nowMs) : 0;
  const activeRemaining = activeSession ? computeRemainingSec(activeSession, nowMs) : null;
  const displaySeconds = activeSession
    ? activeSession.timerKind === 'timer'
      ? (activeRemaining ?? 0)
      : activeElapsed
    : timerKind === 'timer'
      ? durationMinutes * 60
      : 0;

  const progressRatio = activeSession
    ? activeSession.timerKind === 'timer' && activeSession.targetDurationSec
      ? Math.min(1, activeElapsed / Math.max(1, activeSession.targetDurationSec))
      : (activeElapsed % 60) / 60
    : 0;

  const statusBadge = !activeSession ? (
    <PixelBadge tone="neutral">Ожидание</PixelBadge>
  ) : activeSession.status === 'running' ? (
    <PixelBadge tone="accent">В фокусе</PixelBadge>
  ) : (
    <PixelBadge tone="warning">Пауза</PixelBadge>
  );

  const handleSelectMode = (modeId: string) => {
    const mode = modes.find((m) => m.id === modeId);
    if (!mode) return;
    setSelectedModeId(mode.id);
    setTimerKind(mode.defaultTimerKind);
    setDurationMinutes(mode.defaultDurationMinutes);
  };

  const isFocusing = activeSession?.status === 'running';

  return (
    <div className="relative flex h-full flex-col justify-between gap-2.5 overflow-y-auto p-3">
      {isGlass ? (
        <>
          <div
            className={`pf-ambient-mesh ${isFocusing ? 'pf-ambient-mesh-active' : ''}`}
            aria-hidden="true"
          />
          <div className="pf-frost-noise" aria-hidden="true" />
        </>
      ) : null}

      <div className="relative z-10 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {isGlass ? (
              <span
                className="inline-block h-2 w-2 rounded-full"
                style={{
                  background: 'linear-gradient(135deg, #fbbf24, #ff6b00)',
                  boxShadow: '0 0 8px rgba(255, 158, 0, 0.7)',
                }}
                aria-hidden="true"
              />
            ) : null}
            <span
              className={isGlass ? 'text-modern text-[14px] font-bold' : 'font-digits text-[12px]'}
              style={isGlass ? { color: 'var(--pf-text)' } : undefined}
            >
              PixelFocus
            </span>
            {statusBadge}
          </div>
          <div className="flex items-center gap-1.5">
            <PixelButton
              size="xs"
              variant={settings.ambientSound !== 'off' ? 'secondary' : 'neutral'}
              onClick={() =>
                void controller.updateSettings({
                  ambientSound: settings.ambientSound === 'off' ? 'fireplace' : 'off',
                })
              }
              title={
                settings.ambientSound === 'off'
                  ? 'Включить фоновый звук (Костёр)'
                  : 'Выключить фоновый звук'
              }
            >
              {settings.ambientSound === 'off' ? 'Звук выкл' : 'Звук вкл'}
            </PixelButton>
            <PixelButton
              size="xs"
              variant={snapshot.localConfig.popoverPinned ? 'secondary' : 'neutral'}
              onClick={() => void controller.windowAction('toggle-popover-pin')}
              title={
                snapshot.localConfig.popoverPinned
                  ? 'Открепить мини-окно'
                  : 'Закрепить мини-окно поверх окон'
              }
            >
              {snapshot.localConfig.popoverPinned ? 'Закреп.' : 'Пин'}
            </PixelButton>
            <SchemeToggleButton
              colorScheme={settings.colorScheme}
              onToggle={() => void controller.toggleColorScheme()}
              compact
            />
          </div>
        </div>

        {isGlass ? (
          <div
            className="overflow-hidden rounded-2xl border"
            style={{
              borderColor: 'var(--pf-glass-border)',
              boxShadow: 'inset 0 1px 0 var(--pf-glass-specular)',
            }}
          >
            <div className="relative h-[112px] min-h-[112px] max-h-[112px] overflow-hidden">
              <PixelScene
                themeId={settings.themeId}
                colorScheme={settings.colorScheme}
                isActive={isFocusing}
                compact
                embedded
                mascot={{
                  name: snapshot.state.mascot.name,
                  stageId: mascotProgress.stage.id,
                  heatTier: mascotProgress.heatTier.id,
                  flameColor: snapshot.state.mascot.flameColor,
                  accessory: snapshot.state.mascot.accessory,
                  mood: mascotMood,
                  microScene: 'none',
                }}
              />
            </div>
          </div>
        ) : (
          <PixelScene
            themeId={settings.themeId}
            colorScheme={settings.colorScheme}
            isActive={isFocusing}
            compact
            mascot={{
              name: snapshot.state.mascot.name,
              stageId: mascotProgress.stage.id,
              heatTier: mascotProgress.heatTier.id,
              flameColor: snapshot.state.mascot.flameColor,
              accessory: snapshot.state.mascot.accessory,
              mood: mascotMood,
              microScene: 'none',
            }}
          />
        )}

        <div
          className={`flex items-center justify-between gap-2 px-2.5 py-1.5 ${
            isGlass ? 'rounded-2xl border' : 'border-2'
          }`}
          style={{
            borderColor: isGlass ? 'var(--pf-glass-border)' : 'var(--pf-border)',
            backgroundColor: isGlass ? 'var(--pf-glass-inset-bg)' : 'var(--pf-bg-alt)',
          }}
        >
          <div className="flex min-w-0 items-center gap-2">
            <div
              className={`shrink-0 overflow-hidden border ${isGlass ? 'rounded-full' : ''}`}
              style={{
                borderColor: isGlass ? 'var(--pf-glass-border)' : 'var(--pf-border)',
                background: `radial-gradient(circle at 50% 60%, ${
                  FLAME_PALETTES[snapshot.state.mascot.flameColor]?.showcaseTint ??
                  FLAME_PALETTES.classic.showcaseTint
                }, ${isGlass ? 'var(--pf-glass-portrait-base, #141934)' : '#141934'} 78%)`,
              }}
            >
              {isGlass ? (
                <SmoothFlameCanvas
                  stageId={mascotProgress.stage.id}
                  heatTier={mascotProgress.heatTier.id}
                  flameColor={snapshot.state.mascot.flameColor}
                  accessory={snapshot.state.mascot.accessory}
                  mood={mascotMood}
                  width={36}
                  height={36}
                />
              ) : (
                <PixelFlameCanvas
                  stageId={mascotProgress.stage.id}
                  heatTier={mascotProgress.heatTier.id}
                  flameColor={snapshot.state.mascot.flameColor}
                  accessory={snapshot.state.mascot.accessory}
                  mood={mascotMood}
                  width={32}
                  height={32}
                  scale={1}
                />
              )}
            </div>
            <span className="truncate text-[13px] font-bold">
              {snapshot.state.mascot.name} · {mascotProgress.stage.label}
            </span>
          </div>
          <PixelBadge tone={isFocusing ? 'accent' : 'neutral'}>
            {isFocusing
              ? mascotProgress.heatTier.label
              : `Зефир: ${snapshot.state.mascot.treats}`}
          </PixelBadge>
        </div>

        {modes.length === 0 && !activeSession ? (
          <PixelCard className="p-3.5 text-center">
            <div className="mb-1 text-[15px] font-bold">Пока нет ни одного режима</div>
            <div
              className="mb-3 text-[13px] leading-snug"
              style={{ color: 'var(--pf-text-muted)' }}
            >
              Создайте свой первый режим для учёбы или работы.
            </div>
            <PixelButton variant="primary" size="sm" onClick={() => setModalOpen(true)}>
              + Создать режим
            </PixelButton>
          </PixelCard>
        ) : (
          <PixelCard active={isGlass && isFocusing} className="p-3">
            {activeSession ? (
              <div className="mb-2 flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-1.5 text-[14px] font-bold">
                  <PixelIcon id={activeSession.modeIcon} size={16} />
                  <span className="truncate">{activeSession.modeName}</span>
                </div>
                <span className="shrink-0 text-[12px] font-medium" style={{ color: 'var(--pf-text-muted)' }}>
                  {activeSession.timerKind === 'timer' ? 'Таймер' : 'Секундомер'}
                </span>
              </div>
            ) : (
              <div className="mb-2 space-y-2">
                <div className="flex items-center gap-1.5">
                  <select
                    aria-label="Выбор режима"
                    value={selectedMode?.id ?? ''}
                    onChange={(e) => handleSelectMode(e.target.value)}
                    className="pixel-input min-w-0 flex-1 px-2 py-1 text-[13px] font-bold"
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
                <div className="flex items-center justify-between gap-1.5">
                  <div className="flex gap-1">
                    <PixelButton
                      size="xs"
                      variant={timerKind === 'timer' ? 'secondary' : 'neutral'}
                      onClick={() => setTimerKind('timer')}
                    >
                      Таймер
                    </PixelButton>
                    <PixelButton
                      size="xs"
                      variant={timerKind === 'stopwatch' ? 'secondary' : 'neutral'}
                      onClick={() => setTimerKind('stopwatch')}
                    >
                      Секундомер
                    </PixelButton>
                  </div>
                  {timerKind === 'timer' ? (
                    <div className="flex items-center gap-1">
                      <input
                        type="number"
                        min={1}
                        max={480}
                        aria-label="Минуты таймера"
                        value={durationMinutes}
                        onChange={(e) =>
                          setDurationMinutes(Math.max(1, Number(e.target.value) || 1))
                        }
                        className="pixel-input w-14 px-1.5 py-0.5 text-center text-[13px] font-bold tabular-nums"
                      />
                      <span className="text-[12px] font-bold">м</span>
                    </div>
                  ) : null}
                </div>
              </div>
            )}

            <div className="my-2 text-center font-digits text-[28px] leading-none tabular-nums">
              {formatClock(displaySeconds)}
            </div>

            {isGlass && activeSession ? (
              <div
                className="mb-2.5 h-1.5 w-full overflow-hidden rounded-full"
                style={{ backgroundColor: 'var(--pf-glass-ring-track)' }}
              >
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{
                    width: `${Math.max(4, Math.round(progressRatio * 100))}%`,
                    background: 'linear-gradient(90deg, #fbbf24 0%, #ff6b00 100%)',
                    boxShadow: '0 0 10px rgba(255, 158, 0, 0.5)',
                  }}
                />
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
                    void controller.startSession(selectedMode, timerKind, durationMinutes);
                  }
                }}
              >
                Начать фокус
              </PixelButton>
            ) : (
              <div className="grid grid-cols-3 gap-1.5">
                {isFocusing ? (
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
                <PixelButton
                  size="xs"
                  variant="danger"
                  onClick={() => void controller.cancelSession(activeSession.id, activeElapsed)}
                >
                  Сброс
                </PixelButton>
              </div>
            )}
          </PixelCard>
        )}
      </div>

      <div className="relative z-10 space-y-1.5 pt-1">
        {isGlass ? (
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
                    'linear-gradient(90deg, var(--pf-ring-start, #fbbf24), var(--pf-ring-end, #ff6b00))',
                }}
              />
            </div>
          </div>
        ) : null}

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
          setSelectedModeId(created.id);
          setTimerKind(created.defaultTimerKind);
          setDurationMinutes(created.defaultDurationMinutes);
        }}
      />
    </div>
  );
};
