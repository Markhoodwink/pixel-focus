import React from 'react';
import {
  FocusMode,
  formatProtocolShortLabel,
  resolveProtocolFromMode,
} from '@pixel-focus/shared';
import { FocusIcon } from '../Icons';
import { PixelButton, PixelCard } from '../PixelUI';

interface QuickModesCardProps {
  modes: FocusMode[];
  selectedModeId: string;
  disabled: boolean;
  onSelectMode: (modeId: string) => void;
  onOpenCreateMode: () => void;
}

export const QuickModesCard: React.FC<QuickModesCardProps> = ({
  modes,
  selectedModeId,
  disabled,
  onSelectMode,
  onOpenCreateMode,
}) => {
  return (
    <PixelCard alt className="flex flex-col gap-3 p-4">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-[15px] font-bold leading-snug">Ваши режимы</h3>
        <PixelButton size="xs" variant="neutral" onClick={onOpenCreateMode}>
          + Новый режим
        </PixelButton>
      </div>

      {modes.length === 0 ? (
        <div
          className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border px-3.5 py-3"
          style={{
            backgroundColor: 'var(--pf-glass-inset-bg)',
            borderColor: 'var(--pf-glass-border)',
          }}
        >
          <span className="text-[13px] font-medium" style={{ color: 'var(--pf-text-muted)' }}>
            Создайте первый режим для учёбы или работы
          </span>
          <PixelButton size="xs" variant="primary" onClick={onOpenCreateMode}>
            + Создать режим
          </PixelButton>
        </div>
      ) : (
        <div className="flex flex-wrap gap-1.5">
          {modes.map((mode) => {
            const isSelected = mode.id === selectedModeId;
            return (
              <button
                key={mode.id}
                type="button"
                disabled={disabled}
                onClick={() => onSelectMode(mode.id)}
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
                  boxShadow: isSelected ? '0 0 14px rgba(var(--pf-accent-rgb), 0.16)' : 'none',
                }}
              >
                <FocusIcon id={mode.icon} size={15} />
                <span className="max-w-[140px] truncate">{mode.name}</span>
                <span className="opacity-70 tabular-nums">
                  {formatProtocolShortLabel(resolveProtocolFromMode(mode).protocol)}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </PixelCard>
  );
};
