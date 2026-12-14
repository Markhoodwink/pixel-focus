import React from 'react';
import { PixelBadge, PixelButton, PixelCard } from '../components/PixelUI';
import { usePixelFocus } from '../hooks/usePixelFocus';

interface OverlayViewProps {
  controller: ReturnType<typeof usePixelFocus>;
}

export const OverlayView: React.FC<OverlayViewProps> = ({ controller }) => {
  const { activeAlert } = controller.snapshot;

  const modeName = activeAlert?.modeName ?? 'Фокус';
  const targetLabel =
    activeAlert?.ruleLabel || activeAlert?.processName || 'Отвлекающее приложение';
  const snoozeMinutes =
    activeAlert?.snoozeMinutes ?? controller.snapshot.state.settings.snoozeMinutes;

  return (
    <div className="flex h-full items-center justify-center p-3">
      <PixelCard className="w-full p-4">
        <div className="mb-2 flex items-center justify-between gap-2">
          <PixelBadge tone="warning">Анти-отвлечение</PixelBadge>
          <span className="truncate text-[13px] font-bold" style={{ color: 'var(--pf-text-muted)' }}>
            {activeAlert?.processName || 'Окно'}
          </span>
        </div>

        <h2 className="mb-1 text-[17px] font-bold leading-snug">
          Эй! Идёт режим «{modeName}» — ты сейчас лезешь отвлекаться ({targetLabel})
        </h2>
        <p className="mb-3 truncate text-[14px]" style={{ color: 'var(--pf-text-muted)' }}>
          {activeAlert?.windowTitle || 'Вернитесь к задаче, чтобы сохранить чистую серию.'}
        </p>

        <div className="grid grid-cols-3 gap-2">
          <PixelButton
            size="xs"
            variant="primary"
            onClick={() => void controller.resolveDistraction('resisted')}
          >
            Вернуться к делу
          </PixelButton>
          <PixelButton
            size="xs"
            variant="secondary"
            onClick={() => void controller.resolveDistraction('snoozed')}
          >
            Ещё {snoozeMinutes} мин
          </PixelButton>
          <PixelButton
            size="xs"
            variant="danger"
            onClick={() => void controller.resolveDistraction('broken')}
          >
            Завершить фокус
          </PixelButton>
        </div>
      </PixelCard>
    </div>
  );
};
