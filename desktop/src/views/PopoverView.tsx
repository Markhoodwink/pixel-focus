import React, { useEffect, useMemo, useState } from 'react';
import {
  computeActiveElapsedSec,
  computeDailyGoalProgress,
  computeFocusStats,
  computeRemainingSec,
  TimerKind,
} from '@pixel-focus/shared';
import { GlassCircularTimer } from '../components/GlassCircularTimer';
import { FocusIcon } from '../components/Icons';
import { ModeFormModal } from '../components/ModeFormModal';
import {
  PixelBadge,
  PixelButton,
  PixelCard,
  SchemeToggleButton,
} from '../components/PixelUI';
import { usePixelFocus } from '../hooks/usePixelFocus';
import { formatClock, formatDurationRu } from '../utils/formatters';

interface PopoverViewProps {
  controller: ReturnType<typeof usePixelFocus>;
}

export const PopoverView: React.FC<PopoverViewProps> = ({ controller }) => {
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
    : dailyGoal.todayMinutes > 0
      ? Math.max(0.05, dailyGoal.todayGoalPercent / 100)
      : 1;

  const isFocusing = activeSession?.status === 'running';
  const isPaused = activeSession?.status === 'paused';

  const statusBadge = !activeSession ? (
    <PixelBadge tone="neutral">Ожидание</PixelBadge>
  ) : isFocusing ? (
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

  return (
    <div className="relative flex h-full flex-col justify-between gap-2.5 overflow-y-auto p-3">
      <div
        className={`pf-ambient-mesh ${isFocusing ? 'pf-ambient-mesh-active' : ''}`}
        aria-hidden="true"
      />
      <div className="pf-frost-noise" aria-hidden="true" />

      <div className="relative z-10 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span
              className="inline-block h-2 w-2 rounded-full"
              style={{
                background: 'linear-gradient(135deg, var(--pf-ring-start, #fbbf24), var(--pf-ring-end, #ff6b00))',
                boxShadow: '0 0 8px rgba(255, 158, 0, 0.7)',
              }}
              aria-hidden="true"
            />
            <span className="text-modern text-[14px] font-bold" style={{ color: 'var(--pf-text)' }}>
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

        {modes.length === 0 && !activeSession ? (
          <PixelCard className="p-4 text-center">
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
          <PixelCard active={isFocusing} className="space-y-2.5 p-3.5">
            {activeSession ? (
              <div className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-1.5 text-[14px] font-bold">
                  <FocusIcon id={activeSession.modeIcon} size={16} />
                  <span className="truncate">{activeSession.modeName}</span>
                </div>
                <span className="shrink-0 text-[12px] font-medium" style={{ color: 'var(--pf-text-muted)' }}>
                  {activeSession.timerKind === 'timer' ? 'Таймер' : 'Секундомер'}
                </span>
              </div>
            ) : (
              <div className="space-y-2">
                <div className="flex items-center gap-1.5">
                  <select
                    aria-label="Выбор режима"
                    value={selectedMode?.id ?? ''}
                    onChange={(e) => handleSelectMode(e.target.value)}
                    className="glass-input min-w-0 flex-1 px-2.5 py-1 text-[13px] font-semibold"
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
                  <div className="pf-glass-segmented">
                    <button
                      type="button"
                      onClick={() => setTimerKind('timer')}
                      className={`pf-glass-segmented-btn px-2 py-0.5 text-[12px] ${
                        timerKind === 'timer' ? 'pf-glass-segmented-btn-active' : ''
                      }`}
                    >
                      Таймер
                    </button>
                    <button
                      type="button"
                      onClick={() => setTimerKind('stopwatch')}
                      className={`pf-glass-segmented-btn px-2 py-0.5 text-[12px] ${
                        timerKind === 'stopwatch' ? 'pf-glass-segmented-btn-active' : ''
                      }`}
                    >
                      Секундомер
                    </button>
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
                        className="glass-input w-14 px-1.5 py-0.5 text-center text-[13px] font-bold tabular-nums"
                      />
                      <span className="text-[12px] font-semibold" style={{ color: 'var(--pf-text-muted)' }}>
                        м
                      </span>
                    </div>
                  ) : null}
                </div>
              </div>
            )}

            <GlassCircularTimer
              clockText={formatClock(displaySeconds)}
              progress={progressRatio}
              isRunning={isFocusing}
              isPaused={isPaused}
              subtitle=""
              size="sm"
            />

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

      <div className="relative z-10 space-y-2 pt-1">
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
