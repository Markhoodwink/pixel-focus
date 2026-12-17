import React from 'react';
import {
  formatFocusQualityLabel,
  formatProtocolShortLabel,
  RecentSessionItem,
} from '@pixel-focus/shared';
import { formatShortDurationRu } from '../../utils/formatters';
import { FocusIcon } from '../Icons';
import { PixelBadge, PixelCard } from '../PixelUI';

interface RecentSessionsCardProps {
  sessions: RecentSessionItem[];
  onOpenStats?: () => void;
}

function formatTimeShortRu(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  return date.toLocaleString('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export const RecentSessionsCard: React.FC<RecentSessionsCardProps> = ({
  sessions,
  onOpenStats,
}) => {
  return (
    <PixelCard alt className="flex flex-col gap-2.5 p-4">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-[15px] font-bold leading-snug">Последние сессии</h3>
        {onOpenStats ? (
          <button
            type="button"
            onClick={onOpenStats}
            className="text-[12px] font-semibold transition-opacity hover:opacity-80"
            style={{ color: 'var(--pf-accent)' }}
          >
            Вся статистика →
          </button>
        ) : null}
      </div>

      {sessions.length === 0 ? (
        <div
          className="rounded-2xl border px-3.5 py-3 text-[13px] leading-snug"
          style={{
            backgroundColor: 'var(--pf-glass-inset-bg)',
            borderColor: 'var(--pf-glass-border)',
            color: 'var(--pf-text-muted)',
          }}
        >
          Завершённые сессии от 1 минуты появятся здесь.
        </div>
      ) : (
        <div className="space-y-1.5">
          {sessions.map((item) => (
            <div
              key={item.id}
              className="flex flex-col gap-1 rounded-xl border px-3 py-2"
              style={{
                backgroundColor: 'var(--pf-glass-inset-bg)',
                borderColor: 'var(--pf-glass-border)',
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-1.5">
                  <FocusIcon id={item.modeIcon} size={14} />
                  <span className="truncate text-[13px] font-semibold">{item.modeName}</span>
                  <PixelBadge tone={item.isClean ? 'success' : 'warning'} className="px-1.5 py-0 text-[10px]">
                    {item.isClean ? 'Чисто' : 'Срыв'}
                  </PixelBadge>
                  {item.protocol ? (
                    <span className="text-[11px] font-medium" style={{ color: 'var(--pf-text-muted)' }}>
                      {formatProtocolShortLabel(item.protocol)}
                    </span>
                  ) : null}
                  {item.focusQuality ? (
                    <span className="text-[11px] font-semibold" style={{ color: 'var(--pf-accent)' }}>
                      · {formatFocusQualityLabel(item.focusQuality)}
                    </span>
                  ) : null}
                </div>
                <span className="shrink-0 text-[12px] font-semibold tabular-nums" style={{ color: 'var(--pf-text-muted)' }}>
                  {formatShortDurationRu(item.elapsedSec)} · {formatTimeShortRu(item.endedAt)}
                </span>
              </div>
              {item.cycleGoal ? (
                <div className="truncate text-[11px] font-medium" style={{ color: 'var(--pf-text-muted)' }}>
                  Цель: {item.cycleGoal}
                </div>
              ) : null}
              {item.note ? (
                <div className="truncate text-[12px] italic" style={{ color: 'var(--pf-text-muted)' }}>
                  «{item.note}»
                </div>
              ) : null}
            </div>
          ))}
        </div>
      )}
    </PixelCard>
  );
};
