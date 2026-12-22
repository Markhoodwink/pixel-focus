import React from 'react';
import {
  formatOlympiadLabel,
  formatWorkTypeLabel,
  RecentSessionItem,
} from '@pixel-focus/shared';
import { formatShortDurationRu } from '../../utils/formatters';
import { FocusIcon } from '../Icons';
import { PixelBadge, PixelButton, PixelCard } from '../PixelUI';

interface SessionJournalCardProps {
  recentSessions: RecentSessionItem[];
  onEditSession?: (sessionId: string) => void;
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
  onEditSession,
}) => {
  return (
    <PixelCard alt className="p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-[16px] font-medium leading-snug">История сессий</h3>
        <span className="font-mono-meta text-[12px]" style={{ color: 'var(--pf-text-muted)' }}>
          Последние {recentSessions.length}
        </span>
      </div>

      {recentSessions.length === 0 ? (
        <div className="text-[13px] leading-relaxed" style={{ color: 'var(--pf-text-muted)' }}>
          Заверши первую сессию от 1 минуты — она появится в журнале вместе с заметками.
        </div>
      ) : (
        <div
          className="divide-y rounded-[10px] border"
          style={{
            borderColor: 'var(--pf-hairline)',
            backgroundColor: 'var(--pf-bg)',
          }}
        >
          {recentSessions.map((item) => (
            <div
              key={item.id}
              className="flex flex-col gap-1 px-3.5 py-2.5"
              style={{ borderColor: 'var(--pf-hairline)' }}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2">
                  <span style={{ color: 'var(--pf-text-muted)' }}>
                    <FocusIcon id={item.modeIcon} size={16} />
                  </span>
                  <span className="truncate text-[14px] font-medium">{item.modeName}</span>
                  <span
                    className="inline-flex items-center gap-1 text-[12px] font-medium"
                    style={{ color: item.isClean ? 'var(--pf-success)' : 'var(--pf-warning)' }}
                  >
                    <span
                      className="inline-block h-1.5 w-1.5 rounded-full"
                      style={{ backgroundColor: item.isClean ? 'var(--pf-success)' : 'var(--pf-warning)' }}
                      aria-hidden="true"
                    />
                    <span>{item.isClean ? 'Чисто' : 'Срыв'}</span>
                  </span>
                  {item.workType ? (
                    <span className="text-[11px]" style={{ color: 'var(--pf-text-muted)' }}>
                      {formatWorkTypeLabel(item.workType)}
                    </span>
                  ) : null}
                  {item.isDraft ? (
                    <PixelBadge tone="warning" className="px-1.5 py-0 text-[10px]">
                      Черновик
                    </PixelBadge>
                  ) : null}
                  {item.problemsCount ? (
                    <span className="font-mono-meta text-[11px]" style={{ color: 'var(--pf-text-muted)' }}>
                      · Задач: {item.problemsCount}
                    </span>
                  ) : null}
                </div>
                <div className="flex items-center gap-2">
                  {onEditSession ? (
                    <PixelButton
                      size="xs"
                      variant={item.isDraft ? 'secondary' : 'neutral'}
                      onClick={() => onEditSession(item.id)}
                    >
                      {item.isDraft ? 'Заполнить' : 'Изменить'}
                    </PixelButton>
                  ) : null}
                  <div className="font-mono-meta flex items-center gap-2 text-[12px]" style={{ color: 'var(--pf-text-muted)' }}>
                    <span style={{ color: 'var(--pf-text)' }}>
                      {formatShortDurationRu(item.elapsedSec)}
                    </span>
                    <span>·</span>
                    <span>{formatEndedAtRu(item.endedAt)}</span>
                  </div>
                </div>
              </div>
              {item.olympiadMeta || item.topic ? (
                <p
                  className="pl-6 text-[13px] font-medium leading-snug"
                  style={{ color: 'var(--pf-text-secondary)' }}
                >
                  {formatOlympiadLabel(item.olympiadMeta) || item.topic}
                </p>
              ) : null}
              {item.nextStep ? (
                <p
                  className="pl-6 text-[12px] leading-snug"
                  style={{ color: 'var(--pf-text-muted)' }}
                >
                  Дальше: {item.nextStep}
                </p>
              ) : null}
              {item.note && item.note !== item.topic && item.note !== item.nextStep ? (
                <p
                  className="pl-6 text-[13px] leading-snug"
                  style={{ color: 'var(--pf-text-secondary)' }}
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
