import React from 'react';
import { InsightSeverity, StudyInsight } from '@pixel-focus/shared';
import { PixelBadge } from '../PixelUI';

interface InsightBannerProps {
  insight: StudyInsight;
  onOpenStats?: () => void;
  onDismiss: () => void;
}

const SEVERITY_DOT_COLOR: Record<InsightSeverity, string> = {
  warning: 'var(--pf-danger)',
  nudge: 'var(--pf-warning)',
  info: 'var(--pf-accent-2)',
  positive: 'var(--pf-success)',
};

const SEVERITY_BADGE_TONE: Record<
  InsightSeverity,
  'accent' | 'warning' | 'secondary' | 'success'
> = {
  warning: 'accent',
  nudge: 'warning',
  info: 'secondary',
  positive: 'success',
};

export const InsightBanner: React.FC<InsightBannerProps> = ({
  insight,
  onOpenStats,
  onDismiss,
}) => {
  return (
    <div
      className="glass-panel flex items-center justify-between gap-3 px-4 py-2.5"
      role="status"
      aria-label={insight.title}
    >
      <div className="flex min-w-0 flex-1 items-center gap-2.5">
        <span
          className="inline-block h-2 w-2 shrink-0 rounded-full"
          style={{ backgroundColor: SEVERITY_DOT_COLOR[insight.severity] }}
          aria-hidden="true"
        />
        <div className="min-w-0 flex-1">
          <div className="line-clamp-2 text-[13px] leading-snug" style={{ color: 'var(--pf-text)' }}>
            <span className="font-bold">{insight.title}: </span>
            <span style={{ color: 'var(--pf-text-muted)' }}>{insight.message}</span>
          </div>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        {insight.metricBadge ? (
          <PixelBadge tone={SEVERITY_BADGE_TONE[insight.severity]} className="hidden sm:inline-flex">
            {insight.metricBadge}
          </PixelBadge>
        ) : null}

        {onOpenStats ? (
          <button
            type="button"
            onClick={onOpenStats}
            className="text-[12px] font-semibold transition-opacity hover:opacity-80"
            style={{ color: 'var(--pf-accent)' }}
          >
            Подробнее →
          </button>
        ) : null}

        <button
          type="button"
          onClick={onDismiss}
          aria-label="Скрыть подсказку"
          title="Скрыть на сегодня"
          className="flex h-6 w-6 items-center justify-center rounded-lg text-[13px] font-bold transition-opacity hover:opacity-80"
          style={{
            backgroundColor: 'var(--pf-glass-inset-bg)',
            color: 'var(--pf-text-muted)',
          }}
        >
          ×
        </button>
      </div>
    </div>
  );
};
