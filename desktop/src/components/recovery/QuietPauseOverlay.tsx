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
        background:
          'radial-gradient(circle at 50% 42%, rgba(25, 36, 56, 0.94) 0%, rgba(7, 11, 20, 0.98) 76%)',
        backdropFilter: 'blur(24px)',
      }}
    >
      <div className="max-w-sm space-y-4">
        <div
          className="text-[12px] font-semibold uppercase tracking-[0.2em]"
          style={{ color: 'rgba(226, 232, 240, 0.56)' }}
        >
          Тихая пауза
        </div>

        <div
          className="font-digits text-[58px] font-bold leading-none tracking-tight sm:text-[68px]"
          style={{ color: 'rgba(241, 250, 238, 0.86)' }}
        >
          {formatClock(remainingSec)}
        </div>

        <p
          className="text-[15px] leading-relaxed"
          style={{ color: 'rgba(226, 232, 240, 0.68)' }}
        >
          Закрой глаза и посиди в тишине — мозг сейчас закрепляет выученное без новых раздражителей.
        </p>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onClose();
          }}
          className="pf-glass-btn rounded-full px-5 py-2 text-[13px] font-semibold"
          style={{
            backgroundColor: 'rgba(255, 255, 255, 0.06)',
            borderColor: 'rgba(255, 255, 255, 0.14)',
            color: 'rgba(241, 250, 238, 0.78)',
          }}
        >
          Закрыть
        </button>
      </div>
    </div>
  );
};
