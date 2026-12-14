import React from 'react';
import { computeActiveElapsedSec, computeRemainingSec } from '@pixel-focus/shared';
import { PixelIcon } from '../components/PixelIcons';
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
      <PixelCard className="w-full max-w-[490px] overflow-hidden">
        <div className="pixel-card-header flex flex-wrap items-center justify-between gap-2 px-4 py-3">
          <PixelBadge tone={isPreview ? 'accent' : 'warning'}>
            {isPreview ? 'Тест шторки' : 'Анти-отвлечение'}
          </PixelBadge>
          <PixelBadge tone="secondary">
            {activeAlert?.processName || targetLabel}
          </PixelBadge>
        </div>

        <div className="space-y-4 p-5">
          <div
            className="flex items-center justify-between gap-3 border-2 px-3.5 py-2.5"
            style={{
              borderColor: 'var(--pf-border)',
              backgroundColor: 'var(--pf-bg-alt)',
            }}
          >
            <div className="flex min-w-0 items-center gap-2">
              <PixelIcon id={modeIcon} size={18} />
              <span className="truncate text-[16px] font-bold">{modeName}</span>
            </div>
            <span className="font-digits shrink-0 text-[16px]" aria-label="Таймер фокуса">
              {formatClock(displaySec)}
            </span>
          </div>

          <div className="space-y-1.5">
            <h2 className="text-[19px] font-bold leading-snug sm:text-[20px]">
              Эй! Идёт режим «{modeName}» — ты сейчас лезешь в {targetLabel}
            </h2>
            <p
              className="truncate text-[16px] leading-relaxed"
              style={{ color: 'var(--pf-text-muted)' }}
            >
              {activeAlert?.windowTitle ||
                'Вернитесь к задаче, чтобы сохранить чистую фокус-серию.'}
            </p>
          </div>

          {isPreview ? (
            <div className="flex justify-end">
              <PixelButton
                size="md"
                variant="primary"
                className="w-full text-[16px]"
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
                className="w-full text-[16px]"
                onClick={() => void controller.resolveDistraction('resisted', 'close-tab')}
              >
                Закрыть вкладку
              </PixelButton>
              <PixelButton
                size="md"
                variant="secondary"
                className="w-full text-[16px]"
                onClick={() => void controller.resolveDistraction('resisted', 'minimize')}
              >
                Свернуть браузер
              </PixelButton>
              <PixelButton
                size="md"
                variant="secondary"
                className="w-full text-[16px]"
                onClick={() => void controller.resolveDistraction('snoozed')}
              >
                Ещё {snoozeMinutes} мин
              </PixelButton>
              <PixelButton
                size="md"
                variant="danger"
                className="w-full text-[16px]"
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
                className="w-full text-[16px]"
                onClick={() => void controller.resolveDistraction('resisted', 'minimize')}
              >
                Свернуть окно
              </PixelButton>
              <PixelButton
                size="md"
                variant="secondary"
                className="w-full text-[16px]"
                onClick={() => void controller.resolveDistraction('snoozed')}
              >
                Ещё {snoozeMinutes} мин
              </PixelButton>
              <PixelButton
                size="md"
                variant="danger"
                className="w-full text-[16px]"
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
