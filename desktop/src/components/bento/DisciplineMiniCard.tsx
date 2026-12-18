import React from 'react';
import { DisciplineStats } from '@pixel-focus/shared';
import { PixelCard } from '../PixelUI';

interface DisciplineMiniCardProps {
  discipline: DisciplineStats;
}

export const DisciplineMiniCard: React.FC<DisciplineMiniCardProps> = ({ discipline }) => {
  return (
    <PixelCard alt className="flex flex-col justify-between gap-2 p-4">
      <div className="flex items-center justify-between gap-2">
        <span className="truncate text-[12px] font-medium" style={{ color: 'var(--pf-text-muted)' }}>
          Дисциплина
        </span>
        <span
          className="inline-block h-1.5 w-1.5 rounded-full"
          style={{
            backgroundColor: discipline.cleanPercent >= 80 ? 'var(--pf-success)' : 'var(--pf-warning)',
          }}
          aria-hidden="true"
        />
      </div>

      <div>
        <div className="text-[24px] font-medium leading-none tabular-nums" style={{ color: 'var(--pf-text)' }}>
          {discipline.cleanPercent}%
        </div>
        <div
          className="mt-2 h-1.5 w-full overflow-hidden rounded-full"
          style={{ backgroundColor: 'var(--pf-glass-ring-track)' }}
        >
          <div
            className="h-full rounded-full transition-[width] duration-300"
            style={{
              width: `${discipline.cleanPercent}%`,
              backgroundColor: 'var(--pf-success)',
            }}
          />
        </div>
      </div>

      <div
        className="font-mono-meta flex items-center justify-between gap-2 text-[11px]"
        style={{ color: 'var(--pf-text-muted)' }}
      >
        <span>
          Отбито <span style={{ color: 'var(--pf-success)' }}>{discipline.resistedCount}</span>
        </span>
        <span>
          Сорвано <span style={{ color: 'var(--pf-danger)' }}>{discipline.brokenCount}</span>
        </span>
      </div>
    </PixelCard>
  );
};
