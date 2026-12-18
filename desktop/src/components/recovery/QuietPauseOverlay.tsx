import React, { useEffect } from 'react';
import { formatClock } from '../../utils/formatters';

interface QuietPauseOverlayProps {
  open: boolean;
  remainingSec: number;
  onClose: () => void;
}

export const QuietPauseOverlay: React.FC<QuietPauseOverlayProps> = ({
  open,
  remainingSec,
  onClose,
}) => {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Тихая пауза"
      onClick={onClose}
      className="fixed inset-0 z-50 flex cursor-pointer flex-col items-center justify-center p-6 text-center select-none"
      style={{
        backgroundColor: 'rgba(11, 13, 17, 0.96)',
        backdropFilter: 'blur(8px)',
      }}
    >
      <div className="max-w-sm space-y-4">
        <div
          className="text-[12px] font-medium"
          style={{ color: 'rgba(237, 240, 245, 0.56)' }}
        >
          Тихая пауза
        </div>

        <div
          className="font-digits text-[56px] font-medium leading-none tracking-[-0.03em] sm:text-[64px]"
          style={{ color: 'rgba(237, 240, 245, 0.92)' }}
        >
          {formatClock(remainingSec)}
        </div>

        <p
          className="text-[14px] leading-relaxed"
          style={{ color: 'rgba(237, 240, 245, 0.68)' }}
        >
          Закрой глаза и посиди в тишине — мозг сейчас закрепляет выученное без новых раздражителей.
        </p>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onClose();
          }}
          className="pf-glass-btn h-8 rounded-[8px] px-4 text-[13px] font-medium"
          style={{
            backgroundColor: 'rgba(255, 255, 255, 0.06)',
            borderColor: 'rgba(255, 255, 255, 0.14)',
            color: 'rgba(237, 240, 245, 0.84)',
          }}
        >
          Закрыть
        </button>
      </div>
    </div>
  );
};
