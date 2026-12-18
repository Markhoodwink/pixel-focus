import React from 'react';
import { InsightSeverity, StudyInsight } from '@pixel-focus/shared';
import { ChevronRightIcon, CloseIcon } from '../Icons';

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

export const InsightBanner: React.FC<InsightBannerProps> = ({
  insight,
  onOpenStats,
  onDismiss,
}) => {
  return (
    <div
      className="flex items-center justify-between gap-3 rounded-[10px] border px-4 py-2.5"
      style={{
        backgroundColor: 'var(--pf-surface)',
        borderColor: 'var(--pf-hairline)',
      }}
      role="status"
      aria-label={insight.title}
    >
      <div className="flex min-w-0 flex-1 items-center gap-2.5">
        <span
          className="inline-block h-1.5 w-1.5 shrink-0 rounded-full"
          style={{ backgroundColor: SEVERITY_DOT_COLOR[insight.severity] }}
          aria-hidden="true"
        />
        <div className="min-w-0 flex-1">
          <div className="line-clamp-2 text-[13px] leading-snug" style={{ color: 'var(--pf-text)' }}>
            <span className="font-medium">{insight.title}: </span>
            <span style={{ color: 'var(--pf-text-secondary)' }}>{insight.message}</span>
          </div>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-3">
        {insight.metricBadge ? (
          <span
            className="font-mono-meta hidden text-[12px] sm:inline"
            style={{ color: 'var(--pf-text-muted)' }}
          >
            {insight.metricBadge}
          </span>
        ) : null}

        {onOpenStats ? (
          <button
            type="button"
            onClick={onOpenStats}
            className="inline-flex items-center gap-0.5 text-[12px] font-medium transition-opacity hover:opacity-80"
            style={{ color: 'var(--pf-accent)' }}
          >
            <span>Подробнее</span>
            <ChevronRightIcon size={14} />
          </button>
        ) : null}

        <button
          type="button"
          onClick={onDismiss}
          aria-label="Скрыть подсказку"
          title="Скрыть на сегодня"
          className="flex h-7 w-7 items-center justify-center rounded-[6px] transition-colors hover:bg-[var(--pf-surface-raised)]"
          style={{ color: 'var(--pf-text-muted)' }}
        >
          <CloseIcon size={14} />
        </button>
      </div>
    </div>
  );
};
