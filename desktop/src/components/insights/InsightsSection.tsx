import React from 'react';
import { InsightCategory, InsightSeverity, StudyInsight } from '@pixel-focus/shared';
import { PixelBadge, PixelCard } from '../PixelUI';

interface InsightsSectionProps {
  insights: StudyInsight[];
}

const CATEGORY_TAG_RU: Record<InsightCategory, string> = {
  overwork_daily: 'Перегруз',
  continuous_overload: 'Перегруз',
  weekly_slump: 'Спад',
  inactivity_gap: 'Спад',
  late_night_fatigue: 'Ритм',
  subject_imbalance: 'Баланс',
  best_protocol_peak: 'Инсайт',
  positive_momentum: 'Прогресс',
};

const SEVERITY_TONE: Record<
  InsightSeverity,
  'accent' | 'warning' | 'secondary' | 'success'
> = {
  warning: 'accent',
  nudge: 'warning',
  info: 'secondary',
  positive: 'success',
};

export const InsightsSection: React.FC<InsightsSectionProps> = ({ insights }) => {
  return (
    <PixelCard alt className="p-4 sm:p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-[17px] font-bold leading-snug">Анализ и рекомендации</h3>
          <p className="text-[13px]" style={{ color: 'var(--pf-text-muted)' }}>
            Офлайн-алгоритм оценивает нагрузку, ритм недели и качество концентрации.
          </p>
        </div>
        <PixelBadge tone={insights.length > 0 ? 'secondary' : 'neutral'}>
          {insights.length > 0 ? `Выводов: ${insights.length}` : 'В балансе'}
        </PixelBadge>
      </div>

      {insights.length === 0 ? (
        <div
          className="rounded-xl border px-3.5 py-2.5 text-[13px]"
          style={{
            borderColor: 'var(--pf-glass-border)',
            backgroundColor: 'var(--pf-glass-inset-bg)',
            color: 'var(--pf-text-muted)',
          }}
        >
          Показатели ровные, перегруза не обнаружено. Продолжай заниматься в комфортном темпе.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-2.5 min-[760px]:grid-cols-2">
          {insights.map((item) => (
            <div
              key={item.id}
              className="flex flex-col justify-between gap-2 rounded-2xl border p-3.5"
              style={{
                borderColor: 'var(--pf-glass-border)',
                backgroundColor: 'var(--pf-glass-inset-bg)',
              }}
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <PixelBadge tone={SEVERITY_TONE[item.severity]}>
                      {CATEGORY_TAG_RU[item.category]}
                    </PixelBadge>
                    <span className="truncate text-[14px] font-bold">{item.title}</span>
                  </div>
                  {item.metricBadge ? (
                    <span
                      className="shrink-0 text-[12px] font-bold tabular-nums"
                      style={{ color: 'var(--pf-text-muted)' }}
                    >
                      {item.metricBadge}
                    </span>
                  ) : null}
                </div>
                <p className="text-[13px] leading-relaxed" style={{ color: 'var(--pf-text-muted)' }}>
                  {item.message}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </PixelCard>
  );
};
