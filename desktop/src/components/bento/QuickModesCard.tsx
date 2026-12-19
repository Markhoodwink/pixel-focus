import React from 'react';
import {
  FocusMode,
  formatProtocolShortLabel,
  resolveProtocolFromMode,
} from '@pixel-focus/shared';
import { FocusIcon } from '../Icons';
import { PixelButton, PixelCard } from '../PixelUI';
import { WinterCardSnowRim } from '../winter/WinterAtmosphere';

interface QuickModesCardProps {
  modes: FocusMode[];
  selectedModeId: string;
  disabled: boolean;
  winterDecorActive?: boolean;
  onSelectMode: (modeId: string) => void;
  onOpenCreateMode: () => void;
}

export const QuickModesCard: React.FC<QuickModesCardProps> = ({
  modes,
  selectedModeId,
  disabled,
  winterDecorActive = false,
  onSelectMode,
  onOpenCreateMode,
}) => {
  return (
    <PixelCard alt className="relative flex flex-col gap-3 p-4">
      <WinterCardSnowRim enabled={winterDecorActive} />
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-[14px] font-medium leading-snug">Ваши режимы</h3>
        <PixelButton size="xs" variant="neutral" onClick={onOpenCreateMode}>
          + Новый режим
        </PixelButton>
      </div>

      {modes.length === 0 ? (
        <div
          className="flex flex-wrap items-center justify-between gap-3 rounded-[10px] border px-3 py-3"
          style={{
            backgroundColor: 'var(--pf-bg)',
            borderColor: 'var(--pf-hairline)',
          }}
        >
          <span className="text-[13px]" style={{ color: 'var(--pf-text-muted)' }}>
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
                className="pf-glass-btn inline-flex h-8 items-center gap-1.5 rounded-[8px] px-2.5 text-[13px] font-medium leading-none"
                style={{
                  backgroundColor: isSelected ? 'var(--pf-surface-raised)' : 'transparent',
                  borderColor: isSelected ? 'var(--pf-accent)' : 'var(--pf-hairline)',
                  color: isSelected ? 'var(--pf-text)' : 'var(--pf-text-secondary)',
                }}
              >
                <FocusIcon id={mode.icon} size={15} />
                <span className="max-w-[140px] truncate">{mode.name}</span>
                <span
                  className="font-mono-meta text-[11px]"
                  style={{ color: 'var(--pf-text-muted)' }}
                >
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
