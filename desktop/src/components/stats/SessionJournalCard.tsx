import React from 'react';
import { RecentSessionItem } from '@pixel-focus/shared';
import { formatShortDurationRu } from '../../utils/formatters';
import { FocusIcon } from '../Icons';
import { PixelBadge, PixelCard } from '../PixelUI';

interface SessionJournalCardProps {
  recentSessions: RecentSessionItem[];
}

function formatEndedAtRu(iso: string): string {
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

export const SessionJournalCard: React.FC<SessionJournalCardProps> = ({
  recentSessions,
}) => {
  return (
    <PixelCard alt className="p-4 sm:p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-[17px] font-bold leading-snug">История сессий</h3>
        <PixelBadge tone="neutral">Последние {recentSessions.length}</PixelBadge>
      </div>

      {recentSessions.length === 0 ? (
        <div className="text-[14px] leading-relaxed" style={{ color: 'var(--pf-text-muted)' }}>
          Завершите первую сессию от 1 минуты — она появится в журнале вместе с вашими заметками.
        </div>
      ) : (
        <div className="space-y-2">
          {recentSessions.map((item) => (
            <div
              key={item.id}
              className="flex flex-col gap-1.5 rounded-2xl border px-3 py-2.5"
              style={{
                borderColor: 'var(--pf-glass-border)',
                backgroundColor: 'var(--pf-glass-inset-bg)',
              }}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2">
                  <FocusIcon id={item.modeIcon} size={16} />
                  <span className="truncate text-[14px] font-bold">{item.modeName}</span>
                  <PixelBadge tone={item.isClean ? 'success' : 'warning'}>
                    {item.isClean ? 'Чисто' : 'Срыв'}
                  </PixelBadge>
                </div>
                <div className="flex items-center gap-2 text-[12px] font-semibold tabular-nums" style={{ color: 'var(--pf-text-muted)' }}>
                  <span style={{ color: 'var(--pf-text)' }}>
                    {formatShortDurationRu(item.elapsedSec)}
                  </span>
                  <span>·</span>
                  <span>{formatEndedAtRu(item.endedAt)}</span>
                </div>
              </div>
              {item.note ? (
                <p
                  className="text-[13px] italic leading-snug"
                  style={{ color: 'var(--pf-text-muted)' }}
                >
                  «{item.note}»
                </p>
              ) : null}
            </div>
          ))}
        </div>
      )}
    </PixelCard>
  );
};
