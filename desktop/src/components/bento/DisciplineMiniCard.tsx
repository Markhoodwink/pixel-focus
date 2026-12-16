import React from 'react';
import { DisciplineStats } from '@pixel-focus/shared';
import { PixelCard } from '../PixelUI';

interface DisciplineMiniCardProps {
  discipline: DisciplineStats;
}

export const DisciplineMiniCard: React.FC<DisciplineMiniCardProps> = ({ discipline }) => {
  return (
    <PixelCard alt className="flex flex-col justify-between gap-2.5 p-3.5">
      <div className="flex items-center justify-between gap-1.5">
        <span className="truncate text-[12px] font-semibold" style={{ color: 'var(--pf-text-muted)' }}>
          Дисциплина
        </span>
        <span
          className="inline-block h-2 w-2 rounded-full"
          style={{
            backgroundColor: discipline.cleanPercent >= 80 ? 'var(--pf-success)' : 'var(--pf-warning)',
            boxShadow:
              discipline.cleanPercent >= 80
                ? '0 0 8px rgba(0, 240, 255, 0.55)'
                : '0 0 8px rgba(255, 158, 0, 0.55)',
          }}
          aria-hidden="true"
        />
      </div>

      <div>
        <div className="text-[24px] font-bold leading-none tabular-nums" style={{ color: 'var(--pf-text)' }}>
          {discipline.cleanPercent}%
        </div>
        <div
          className="mt-2 h-2 w-full overflow-hidden rounded-full border"
          style={{
            backgroundColor: 'var(--pf-glass-inset-bg)',
            borderColor: 'var(--pf-glass-border)',
          }}
        >
          <div
            className="h-full rounded-full transition-all duration-300"
            style={{
              width: `${discipline.cleanPercent}%`,
              background: 'linear-gradient(90deg, var(--pf-ring-start, #ff9e00) 0%, var(--pf-success, #00f0ff) 100%)',
            }}
          />
        </div>
      </div>

      <div className="flex items-center justify-between gap-2 text-[11px] font-semibold tabular-nums" style={{ color: 'var(--pf-text-muted)' }}>
        <span>
          Отбито: <strong style={{ color: 'var(--pf-success)' }}>{discipline.resistedCount}</strong>
        </span>
        <span>
          Сорвано: <strong style={{ color: 'var(--pf-danger)' }}>{discipline.brokenCount}</strong>
        </span>
      </div>
    </PixelCard>
  );
};
