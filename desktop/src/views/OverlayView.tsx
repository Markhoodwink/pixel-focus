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

  return (
    <div
      className="pf-overlay-veil flex h-full w-full select-none items-center justify-center p-4"
      onMouseDown={(e) => e.stopPropagation()}
      onWheel={(e) => e.stopPropagation()}
    >
      <PixelCard active className="w-full max-w-[500px] overflow-hidden rounded-3xl">
        <div className="glass-card-header flex flex-wrap items-center justify-between gap-2 px-5 py-3">
          <div className="flex items-center gap-2">
            <span
              className="flex h-7 w-7 items-center justify-center rounded-lg border"
              style={{
                backgroundColor: 'var(--pf-glass-chip-active-bg)',
                borderColor: 'var(--pf-glass-chip-active-border)',
                color: 'var(--pf-accent)',
              }}
            >
              <ShieldIcon size={16} />
            </span>
            <PixelBadge tone={isPreview ? 'accent' : 'warning'}>
              {isPreview ? 'Тест шторки' : 'Анти-отвлечение'}
            </PixelBadge>
          </div>
          <PixelBadge tone="secondary">
            {targetLabel}
          </PixelBadge>
        </div>

        <div className="space-y-4 p-5">
          <div
            className="flex items-center justify-between gap-3 rounded-2xl border px-4 py-3"
            style={{
              borderColor: 'var(--pf-glass-border)',
              backgroundColor: 'var(--pf-glass-inset-bg)',
            }}
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <FocusIcon id={modeIcon} size={18} />
              <span className="truncate text-[15px] font-bold">{modeName}</span>
            </div>
            <span className="font-digits shrink-0 text-[18px]" aria-label="Таймер фокуса">
              {formatClock(displaySec)}
            </span>
          </div>

          <div className="space-y-1.5 px-1">
            <h2 className="text-[18px] font-bold leading-snug">
              Идёт фокус: «{modeName}»
            </h2>
            <p className="text-[14px] leading-relaxed" style={{ color: 'var(--pf-text-muted)' }}>
              Обнаружено отвлечение: <strong style={{ color: 'var(--pf-text)' }}>{targetLabel}</strong>.
              {activeAlert?.windowTitle ? ` (${activeAlert.windowTitle})` : ''}
            </p>
            <p className="text-[13px] leading-relaxed" style={{ color: 'var(--pf-text-muted)' }}>
              Вернитесь к текущей задаче, чтобы сохранить концентрацию и чистую серию фокуса.
            </p>
          </div>

          {isPreview ? (
            <div className="flex justify-end">
              <PixelButton
                size="md"
                variant="primary"
                className="w-full text-[15px]"
                onClick={() => void controller.windowAction('hide-overlay')}
              >
                Закрыть проверку
              </PixelButton>
            </div>
          ) : isBrowserTab ? (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <PixelButton
                size="md"
                variant="primary"
                className="w-full text-[15px]"
                onClick={() => void controller.resolveDistraction('resisted', 'close-tab')}
              >
                Закрыть вкладку
              </PixelButton>
              <PixelButton
                size="md"
                variant="secondary"
                className="w-full text-[15px]"
                onClick={() => void controller.resolveDistraction('resisted', 'minimize')}
              >
                Свернуть браузер
              </PixelButton>
              <PixelButton
                size="md"
                variant="secondary"
                className="w-full text-[15px]"
                onClick={() => void controller.resolveDistraction('snoozed')}
              >
                Ещё {snoozeMinutes} мин
              </PixelButton>
              <PixelButton
                size="md"
                variant="danger"
                className="w-full text-[15px]"
                onClick={() => void controller.resolveDistraction('broken')}
              >
                Завершить фокус
              </PixelButton>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              <PixelButton
                size="md"
                variant="primary"
                className="w-full text-[15px]"
                onClick={() => void controller.resolveDistraction('resisted', 'minimize')}
              >
                Свернуть окно
              </PixelButton>
              <PixelButton
                size="md"
                variant="secondary"
                className="w-full text-[15px]"
                onClick={() => void controller.resolveDistraction('snoozed')}
              >
                Ещё {snoozeMinutes} мин
              </PixelButton>
              <PixelButton
                size="md"
                variant="danger"
                className="w-full text-[15px]"
                onClick={() => void controller.resolveDistraction('broken')}
              >
                Завершить фокус
              </PixelButton>
            </div>
          )}
        </div>
      </PixelCard>
    </div>
  );
};
