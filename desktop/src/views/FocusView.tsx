import React, { useEffect, useMemo, useState } from 'react';
import {
  computeActiveElapsedSec,
  computeRemainingSec,
  TimerKind,
} from '@pixel-focus/shared';
import { ModeFormModal } from '../components/ModeFormModal';
import { PixelIcon } from '../components/PixelIcons';
import { PixelBadge, PixelButton, PixelCard } from '../components/PixelUI';
import { PixelScene } from '../components/scenes/PixelScene';
import { usePixelFocus } from '../hooks/usePixelFocus';
import { formatClock, formatDurationRu } from '../utils/formatters';

interface FocusViewProps {
  controller: ReturnType<typeof usePixelFocus>;
}

export const FocusView: React.FC<FocusViewProps> = ({ controller }) => {
  const { snapshot, nowMs } = controller;
  const { activeSession, modes, settings } = snapshot.state;

  const [selectedModeId, setSelectedModeId] = useState<string>('');
  const [timerKind, setTimerKind] = useState<TimerKind>('timer');
  const [durationMinutes, setDurationMinutes] = useState<number>(25);
  const [modalOpen, setModalOpen] = useState(false);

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

  const activeElapsed = activeSession ? computeActiveElapsedSec(activeSession, nowMs) : 0;
  const activeRemaining = activeSession ? computeRemainingSec(activeSession, nowMs) : null;
  const clockSec = activeSession
    ? activeSession.timerKind === 'timer'
      ? (activeRemaining ?? 0)
      : activeElapsed
    : timerKind === 'timer'
      ? durationMinutes * 60
      : 0;

  const handleChooseMode = (modeId: string) => {
    const mode = modes.find((m) => m.id === modeId);
    if (!mode) return;
    setSelectedModeId(mode.id);
    setTimerKind(mode.defaultTimerKind);
    setDurationMinutes(mode.defaultDurationMinutes);
  };

  return (
    <div className="space-y-4">
      <PixelScene
        themeId={settings.themeId}
        colorScheme={settings.colorScheme}
        isActive={activeSession?.status === 'running'}
      />

      {modes.length === 0 && !activeSession ? (
        <PixelCard className="p-6 text-center">
          <h2 className="mb-2 text-lg font-bold">Добро пожаловать в PixelFocus!</h2>
          <p className="mx-auto mb-4 max-w-md text-sm" style={{ color: 'var(--pf-text-muted)' }}>
            Здесь нет навязанных шаблонов. Создайте свои режимы для учёбы, кодинга или чтения — и
            запустите первую фокус-сессию.
          </p>
          <PixelButton variant="primary" onClick={() => setModalOpen(true)}>
            + Создать режим
          </PixelButton>
        </PixelCard>
      ) : (
        <div className="grid gap-4 md:grid-cols-[1.2fr_1fr]">
          <PixelCard className="flex flex-col justify-between p-5">
            <div className="flex items-center justify-between gap-2">
              {activeSession ? (
                <div className="flex items-center gap-2">
                  <PixelIcon id={activeSession.modeIcon} size={20} />
                  <span className="text-base font-bold">{activeSession.modeName}</span>
                </div>
              ) : (
                <div className="text-sm font-bold">
                  {selectedMode ? `Режим: ${selectedMode.name}` : 'Выберите режим'}
                </div>
              )}

              {activeSession ? (
                <PixelBadge
                  tone={activeSession.status === 'running' ? 'accent' : 'warning'}
                >
                  {activeSession.status === 'running' ? 'Идёт фокус' : 'На паузе'}
                </PixelBadge>
              ) : (
                <PixelBadge tone="neutral">Готов к старту</PixelBadge>
              )}
            </div>

            <div className="my-6 text-center">
              <div className="font-digits text-4xl sm:text-5xl">
                {formatClock(clockSec)}
              </div>
              {activeSession ? (
                <div className="mt-2 text-xs font-bold" style={{ color: 'var(--pf-text-muted)' }}>
                  Прошло: {formatDurationRu(activeElapsed)} · Отбито отвлечений:{' '}
                  {activeSession.resistedDistractions}
                </div>
              ) : null}
            </div>

            {!activeSession ? (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex gap-1.5">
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
                    <div className="flex items-center gap-1.5">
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
                        className="pixel-input w-16 px-2 py-1 text-center text-xs font-bold"
                      />
                    </div>
                  ) : null}
                </div>

                <PixelButton
                  variant="primary"
                  className="w-full py-2.5 text-base"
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
              <div className="grid grid-cols-3 gap-2">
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
          </PixelCard>

          <PixelCard alt className="flex flex-col justify-between p-4">
            <div>
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-sm font-bold">Ваши режимы</h3>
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
                      className="pixel-btn inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-bold"
                      style={{
                        backgroundColor: isSelected ? 'var(--pf-accent)' : 'var(--pf-bg)',
                        color: isSelected ? 'var(--pf-accent-text)' : 'var(--pf-text)',
                      }}
                    >
                      <PixelIcon id={mode.icon} size={15} />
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
              className="mt-4 border-t-2 pt-3 text-xs"
              style={{ borderColor: 'var(--pf-border)', color: 'var(--pf-text-muted)' }}
            >
              <div>
                Защита от отвлечений:{' '}
                <strong style={{ color: 'var(--pf-text)' }}>
                  {settings.antiDistractionEnabled ? 'Активна во время фокуса' : 'Отключена'}
                </strong>
              </div>
              {activeSession && activeElapsed < 60 ? (
                <div className="mt-1">
                  Кнопка «Завершить» станет активна после 1 минуты фокуса.
                </div>
              ) : null}
            </div>
          </PixelCard>
        </div>
      )}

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
