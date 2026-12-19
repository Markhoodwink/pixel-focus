import React, { useState } from 'react';
import { PixelButton } from './PixelUI';

interface BreakQuickStartProps {
  onStartBreak: (durationSec: number) => void;
  compact?: boolean;
}

const PRESET_MINUTES = [5, 10, 15, 20] as const;

function parseCustomMinutes(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed) || parsed <= 0) return null;
  return Math.max(1, Math.min(120, Math.round(parsed)));
}

export const BreakQuickStart: React.FC<BreakQuickStartProps> = ({
  onStartBreak,
  compact = false,
}) => {
  const [customOpen, setCustomOpen] = useState(false);
  const [customInput, setCustomInput] = useState('');

  const handleSubmitCustom = (e: React.FormEvent) => {
    e.preventDefault();
    const mins = parseCustomMinutes(customInput);
    if (mins === null) return;
    setCustomInput('');
    setCustomOpen(false);
    onStartBreak(mins * 60);
  };

  if (compact) {
    if (customOpen) {
      return (
        <form
          onSubmit={handleSubmitCustom}
          className="flex items-center gap-1"
          aria-label="Своё время отдыха"
        >
          <span className="shrink-0 text-[11px] font-medium" style={{ color: 'var(--pf-text-muted)' }}>
            Отдых:
          </span>
          <input
            type="number"
            min={1}
            max={120}
            value={customInput}
            onChange={(e) => setCustomInput(e.target.value)}
            placeholder="1–120 мин"
            aria-label="Своё время отдыха (мин)"
            className="glass-input h-6 min-w-0 flex-1 px-2 text-center text-[11px] tabular-nums"
            autoFocus
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                e.preventDefault();
                setCustomOpen(false);
              }
            }}
          />
          <PixelButton
            type="submit"
            size="xs"
            variant="secondary"
            className="h-6 shrink-0 px-2 text-[11px]"
            disabled={parseCustomMinutes(customInput) === null}
          >
            Старт
          </PixelButton>
          <button
            type="button"
            onClick={() => setCustomOpen(false)}
            aria-label="Закрыть ввод времени отдыха"
            className="pf-glass-btn pf-glass-btn-neutral inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-[6px] text-[12px]"
          >
            ×
          </button>
        </form>
      );
    }

    return (
      <div
        className="flex items-center justify-between gap-1"
        role="group"
        aria-label="Быстрый таймер отдыха"
      >
        <span className="shrink-0 text-[11px] font-medium" style={{ color: 'var(--pf-text-muted)' }}>
          Отдых:
        </span>
        <div className="flex min-w-0 flex-1 items-center justify-end gap-1">
          {PRESET_MINUTES.map((mins) => (
            <button
              key={mins}
              type="button"
              onClick={() => onStartBreak(mins * 60)}
              className="pf-glass-btn pf-glass-btn-neutral h-6 shrink-0 rounded-[6px] px-1.5 text-[11px] font-medium tabular-nums"
            >
              {mins}м
            </button>
          ))}
          <button
            type="button"
            onClick={() => setCustomOpen(true)}
            className="pf-glass-btn pf-glass-btn-neutral h-6 shrink-0 rounded-[6px] px-1.5 text-[11px] font-medium"
          >
            Своё
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      className="flex flex-wrap items-center justify-between gap-2 pt-0.5"
      role="group"
      aria-label="Быстрый таймер отдыха"
    >
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-[12px] font-medium" style={{ color: 'var(--pf-text-muted)' }}>
          Отдых:
        </span>
        {PRESET_MINUTES.map((mins) => (
          <button
            key={mins}
            type="button"
            onClick={() => onStartBreak(mins * 60)}
            className="pf-glass-btn pf-glass-btn-neutral h-7 rounded-[7px] px-2.5 text-[12px] font-medium tabular-nums"
          >
            {mins}м
          </button>
        ))}
      </div>

      <form onSubmit={handleSubmitCustom} className="flex items-center gap-1.5">
        <input
          type="number"
          min={1}
          max={120}
          value={customInput}
          onChange={(e) => setCustomInput(e.target.value)}
          placeholder="… мин"
          aria-label="Своё время отдыха (мин)"
          className="glass-input h-7 w-[68px] px-2 text-center text-[12px] tabular-nums"
        />
        <PixelButton
          type="submit"
          size="xs"
          variant="secondary"
          disabled={parseCustomMinutes(customInput) === null}
        >
          Старт
        </PixelButton>
      </form>
    </div>
  );
};
