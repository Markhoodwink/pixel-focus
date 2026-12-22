import React from 'react';
import { computeActiveElapsedSec, computeRemainingSec } from '@pixel-focus/shared';
import { FocusIcon, ShieldIcon } from '../components/Icons';
import { PixelBadge, PixelButton, PixelCard } from '../components/PixelUI';
import { usePixelFocus } from '../hooks/usePixelFocus';
import { formatClock } from '../utils/formatters';

interface OverlayViewProps {
  controller: ReturnType<typeof usePixelFocus>;
}

export const OverlayView: React.FC<OverlayViewProps> = ({ controller }) => {
  const { activeAlert, state } = controller.snapshot;
  const activeSession = state.activeSession;

  const modeName = activeAlert?.modeName ?? activeSession?.modeName ?? 'Фокус';
  const modeIcon = activeSession?.modeIcon ?? 'target';
  const targetLabel =
    activeAlert?.ruleLabel || activeAlert?.processName || 'Отвлекающее приложение';
  const snoozeMinutes = activeAlert?.snoozeMinutes ?? state.settings.snoozeMinutes;

  const displaySec = activeSession
    ? activeSession.timerKind === 'timer'
      ? (computeRemainingSec(activeSession, controller.nowMs) ?? 0)
      : computeActiveElapsedSec(activeSession, controller.nowMs)
    : 0;

  const isPreview = Boolean(activeAlert?.isPreview);
  const isBrowserTab = Boolean(activeAlert?.isBrowserTab);
  const isMessenger = Boolean(activeAlert?.isMessenger);
  const canSnooze = activeAlert?.canSnooze !== false;
  const canMarkAsMusic = Boolean(activeAlert?.canMarkAsMusic);

  const handlePauseSession = () => {
    if (!activeSession) return;
    const elapsedSec = computeActiveElapsedSec(activeSession, controller.nowMs);
    void controller.pauseSession(activeSession.id, elapsedSec);
  };

  return (
    <div
      className="pf-overlay-veil flex h-full w-full select-none items-center justify-center p-4"
      onMouseDown={(e) => e.stopPropagation()}
      onWheel={(e) => e.stopPropagation()}
    >
      <PixelCard
        className="w-full max-w-[480px] overflow-hidden"
        style={{
          borderColor: 'var(--pf-hairline-strong)',
          boxShadow: '0 20px 48px rgba(0, 0, 0, 0.36)',
        }}
      >
        <div className="glass-card-header flex flex-wrap items-center justify-between gap-2 px-5 py-3">
          <div className="flex items-center gap-2">
            <span
              className="flex h-7 w-7 items-center justify-center rounded-[8px] border"
              style={{
                backgroundColor: 'var(--pf-surface-raised)',
                borderColor: 'var(--pf-hairline)',
                color: 'var(--pf-accent)',
              }}
            >
              <ShieldIcon size={16} />
            </span>
            <PixelBadge tone={isPreview ? 'accent' : 'warning'}>
              {isPreview ? 'Тест шторки' : 'Анти-отвлечение'}
            </PixelBadge>
          </div>
          <span className="font-mono-meta text-[12px]" style={{ color: 'var(--pf-text-secondary)' }}>
            {targetLabel}
          </span>
        </div>

        <div className="space-y-4 p-5">
          <div
            className="flex items-center justify-between gap-3 rounded-[10px] border px-4 py-3"
            style={{
              borderColor: 'var(--pf-hairline)',
              backgroundColor: 'var(--pf-bg)',
            }}
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <span style={{ color: 'var(--pf-text-muted)' }}>
                <FocusIcon id={modeIcon} size={16} />
              </span>
              <span className="truncate text-[14px] font-medium">{modeName}</span>
            </div>
            <span className="font-digits shrink-0 text-[20px]" aria-label="Таймер фокуса">
              {formatClock(displaySec)}
            </span>
          </div>

          <div className="space-y-1.5">
            <h2 className="text-[18px] font-medium leading-snug">
              Идёт фокус: «{modeName}»
            </h2>
            <p className="text-[14px] leading-relaxed" style={{ color: 'var(--pf-text-secondary)' }}>
              Обнаружено отвлечение: <span style={{ color: 'var(--pf-text)' }}>{targetLabel}</span>
              {activeAlert?.windowTitle ? ` (${activeAlert.windowTitle})` : ''}
            </p>
            <p className="text-[13px] leading-relaxed" style={{ color: 'var(--pf-text-muted)' }}>
              Вернись к текущей задаче, чтобы сохранить концентрацию и чистую серию фокуса.
            </p>
          </div>

          {isPreview ? (
            <div className="flex justify-end">
              <PixelButton
                size="md"
                variant="primary"
                className="w-full"
                onClick={() => void controller.windowAction('hide-overlay')}
              >
                Закрыть проверку
              </PixelButton>
            </div>
          ) : isMessenger ? (
            <div className="space-y-2">
              {!canSnooze ? (
                <div
                  className="rounded-[8px] border px-3 py-1.5 text-center text-[12px]"
                  style={{
                    borderColor: 'var(--pf-hairline)',
                    backgroundColor: 'var(--pf-bg)',
                    color: 'var(--pf-text-muted)',
                  }}
                >
                  Лимит «Отложить» за блок исчерпан
                </div>
              ) : null}
              <div
                className={`grid grid-cols-1 gap-2 ${canSnooze ? 'sm:grid-cols-3' : 'sm:grid-cols-2'}`}
              >
                <PixelButton
                  size="md"
                  variant="primary"
                  className="w-full"
                  onClick={() => void controller.resolveDistraction('resisted', 'minimize')}
                >
                  Отбить (закрыть до перерыва)
                </PixelButton>
                {canSnooze ? (
                  <PixelButton
                    size="md"
                    variant="secondary"
                    className="w-full"
                    onClick={() => void controller.resolveDistraction('snoozed')}
                  >
                    Отложить ({snoozeMinutes} мин)
                  </PixelButton>
                ) : null}
                <PixelButton
                  size="md"
                  variant="neutral"
                  className="w-full"
                  onClick={handlePauseSession}
                >
                  Пауза сессии
                </PixelButton>
              </div>
            </div>
          ) : isBrowserTab ? (
            <div className="space-y-2">
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <PixelButton
                  size="md"
                  variant="primary"
                  className="w-full"
                  onClick={() => void controller.resolveDistraction('resisted', 'close-tab')}
                >
                  Закрыть вкладку
                </PixelButton>
                <PixelButton
                  size="md"
                  variant="secondary"
                  className="w-full"
                  onClick={() => void controller.resolveDistraction('resisted', 'minimize')}
                >
                  Свернуть браузер
                </PixelButton>
                <PixelButton
                  size="md"
                  variant="secondary"
                  className="w-full"
                  onClick={() => void controller.resolveDistraction('snoozed')}
                >
                  Ещё {snoozeMinutes} мин
                </PixelButton>
                <PixelButton
                  size="md"
                  variant="danger"
                  className="w-full"
                  onClick={() => void controller.resolveDistraction('broken')}
                >
                  Завершить фокус
                </PixelButton>
              </div>
              <PixelButton
                size="sm"
                variant="neutral"
                className="w-full"
                onClick={() => void controller.resolveDistraction('false_positive_music')}
              >
                Это фоновая музыка
              </PixelButton>
            </div>
          ) : (
            <div className="space-y-2">
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                <PixelButton
                  size="md"
                  variant="primary"
                  className="w-full"
                  onClick={() => void controller.resolveDistraction('resisted', 'minimize')}
                >
                  Свернуть окно
                </PixelButton>
                <PixelButton
                  size="md"
                  variant="secondary"
                  className="w-full"
                  onClick={() => void controller.resolveDistraction('snoozed')}
                >
                  Ещё {snoozeMinutes} мин
                </PixelButton>
                <PixelButton
                  size="md"
                  variant="danger"
                  className="w-full"
                  onClick={() => void controller.resolveDistraction('broken')}
                >
                  Завершить фокус
                </PixelButton>
              </div>
              {canMarkAsMusic ? (
                <PixelButton
                  size="sm"
                  variant="neutral"
                  className="w-full"
                  onClick={() => void controller.resolveDistraction('false_positive_music')}
                >
                  Это фоновая музыка
                </PixelButton>
              ) : null}
            </div>
          )}
        </div>
      </PixelCard>
    </div>
  );
};
