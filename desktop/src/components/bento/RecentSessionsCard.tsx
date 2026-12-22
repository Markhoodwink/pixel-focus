import React from 'react';
import {
  formatFocusQualityLabel,
  formatOlympiadLabel,
  formatProtocolShortLabel,
  RecentSessionItem,
} from '@pixel-focus/shared';
import { formatShortDurationRu } from '../../utils/formatters';
import { ChevronRightIcon, FocusIcon } from '../Icons';
import { PixelBadge, PixelCard } from '../PixelUI';

interface RecentSessionsCardProps {
  sessions: RecentSessionItem[];
  onOpenStats?: () => void;
  onEditSession?: (sessionId: string) => void;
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
  onEditSession,
}) => {
  return (
    <PixelCard alt className="flex flex-col gap-3 p-4">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-[14px] font-medium leading-snug">Последние сессии</h3>
        {onOpenStats ? (
          <button
            type="button"
            onClick={onOpenStats}
            className="inline-flex items-center gap-0.5 text-[12px] font-medium transition-colors hover:opacity-80"
            style={{ color: 'var(--pf-accent)' }}
          >
            <span>Вся статистика</span>
            <ChevronRightIcon size={14} />
          </button>
        ) : null}
      </div>

      {sessions.length === 0 ? (
        <div
          className="rounded-[10px] border px-3 py-3 text-[13px] leading-snug"
          style={{
            backgroundColor: 'var(--pf-bg)',
            borderColor: 'var(--pf-hairline)',
            color: 'var(--pf-text-muted)',
          }}
        >
          Завершённые сессии от 1 минуты появятся здесь
        </div>
      ) : (
        <div
          className="divide-y rounded-[10px] border"
          style={{
            backgroundColor: 'var(--pf-bg)',
            borderColor: 'var(--pf-hairline)',
          }}
        >
          {sessions.map((item) => (
            <div
              key={item.id}
              className="flex flex-col gap-1 px-3 py-2"
              style={{ borderColor: 'var(--pf-hairline)' }}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2">
                  <span style={{ color: 'var(--pf-text-muted)' }}>
                    <FocusIcon id={item.modeIcon} size={14} />
                  </span>
                  <span className="truncate text-[13px] font-medium">{item.modeName}</span>
                  <span
                    className="inline-flex items-center gap-1 text-[11px] font-medium"
                    style={{ color: item.isClean ? 'var(--pf-success)' : 'var(--pf-warning)' }}
                  >
                    <span
                      className="inline-block h-1.5 w-1.5 rounded-full"
                      style={{ backgroundColor: item.isClean ? 'var(--pf-success)' : 'var(--pf-warning)' }}
                      aria-hidden="true"
                    />
                    <span>{item.isClean ? 'Чисто' : 'Срыв'}</span>
                  </span>
                  {item.protocol ? (
                    <span className="font-mono-meta text-[11px]" style={{ color: 'var(--pf-text-muted)' }}>
                      {formatProtocolShortLabel(item.protocol)}
                    </span>
                  ) : null}
                  {item.isDraft ? (
                    <PixelBadge tone="warning" className="px-1.5 py-0 text-[10px]">Черновик</PixelBadge>
                  ) : null}
                  {item.focusQuality ? (
                    <span className="text-[11px]" style={{ color: 'var(--pf-text-secondary)' }}>
                      · {formatFocusQualityLabel(item.focusQuality)}
                    </span>
                  ) : null}
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  {onEditSession && item.isDraft ? (
                    <button
                      type="button"
                      onClick={() => onEditSession(item.id)}
                      className="text-[11px] font-medium transition-colors hover:opacity-80"
                      style={{ color: 'var(--pf-accent)' }}
                    >
                      Заполнить
                    </button>
                  ) : null}
                  <span
                    className="font-mono-meta text-[11px]"
                    style={{ color: 'var(--pf-text-muted)' }}
                  >
                    {formatShortDurationRu(item.elapsedSec)} · {formatTimeShortRu(item.endedAt)}
                  </span>
                </div>
              </div>
              {item.olympiadMeta || item.topic ? (
                <div className="truncate text-[12px]" style={{ color: 'var(--pf-text-secondary)' }}>
                  {formatOlympiadLabel(item.olympiadMeta) || item.topic}
                </div>
              ) : null}
              {item.cycleGoal ? (
                <div className="truncate text-[12px]" style={{ color: 'var(--pf-text-muted)' }}>
                  Цель: {item.cycleGoal}
                </div>
              ) : null}
              {item.note && item.note !== item.topic ? (
                <div className="truncate text-[12px]" style={{ color: 'var(--pf-text-secondary)' }}>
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
