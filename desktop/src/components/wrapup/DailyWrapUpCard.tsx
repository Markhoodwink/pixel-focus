import React, { useMemo } from 'react';
import {
  computeOffTimerPeriodSummary,
  DailyWrapUp,
  formatDailyWrapUpEnergyLabel,
  formatDailyWrapUpOutcomeShortLabel,
  isCountableSession,
  FocusSession,
  toLocalDateKey,
} from '@pixel-focus/shared';
import { formatDateRu, formatDurationRu } from '../../utils/formatters';
import { PixelButton, PixelCard } from '../PixelUI';

interface DailyWrapUpCardProps {
  sessions: FocusSession[];
  dailyWrapUps?: Record<string, DailyWrapUp>;
  onOpenDate: (dateKey: string) => void;
}

function addDays(base: Date, delta: number): Date {
  return new Date(base.getFullYear(), base.getMonth(), base.getDate() + delta);
}

export const DailyWrapUpCard: React.FC<DailyWrapUpCardProps> = ({
  sessions,
  dailyWrapUps,
  onOpenDate,
}) => {
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const todayKey = toLocalDateKey(todayStart);
  const fromKey = toLocalDateKey(addDays(todayStart, -6));

  const summary = useMemo(
    () =>
      computeOffTimerPeriodSummary({
        dailyWrapUps,
        fromDateKey: fromKey,
        toDateKey: todayKey,
      }),
    [dailyWrapUps, fromKey, todayKey],
  );

  const { periodTimerSec, timerByDay } = useMemo(() => {
    const byDay = new Map<string, number>();
    let total = 0;
    for (const s of sessions) {
      if (!isCountableSession(s)) continue;
      const ms = Date.parse(s.endedAt || s.startedAt);
      if (Number.isNaN(ms)) continue;
      const key = toLocalDateKey(new Date(ms));
      const sec = Math.max(0, Math.floor(s.elapsedSec));
      byDay.set(key, (byDay.get(key) ?? 0) + sec);
      if (key >= fromKey && key <= todayKey) {
        total += sec;
      }
    }
    return { periodTimerSec: total, timerByDay: byDay };
  }, [sessions, fromKey, todayKey]);

  const recentWrapUps = useMemo(() => {
    const items = Object.values(dailyWrapUps ?? {});
    items.sort((a, b) => (a.dateKey < b.dateKey ? 1 : a.dateKey > b.dateKey ? -1 : 0));
    return items.slice(0, 14);
  }, [dailyWrapUps]);

  const offTimerSec = summary.offTimerTotalMin * 60;
  const combinedSec = periodTimerSec + offTimerSec;

  return (
    <PixelCard alt className="space-y-4 p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-[16px] font-medium leading-snug">Итоги дня (7 дней)</h3>
          <p className="mt-0.5 text-[13px]" style={{ color: 'var(--pf-text-muted)' }}>
            Подходы вне таймера хранятся отдельно, чтобы не искажать статистику таймера
          </p>
        </div>
        <PixelButton size="xs" variant="secondary" onClick={() => onOpenDate(todayKey)}>
          {dailyWrapUps?.[todayKey] ? 'Изменить итоги за сегодня' : 'Итоги за сегодня'}
        </PixelButton>
      </div>

      <div className="grid grid-cols-1 gap-2.5 min-[600px]:grid-cols-3">
        <div
          className="rounded-[10px] border p-3"
          style={{ borderColor: 'var(--pf-hairline)', backgroundColor: 'var(--pf-bg)' }}
        >
          <div className="text-[12px]" style={{ color: 'var(--pf-text-muted)' }}>
            Таймер (подтверждено)
          </div>
          <div className="mt-1 text-[18px] font-medium tabular-nums">
            {formatDurationRu(periodTimerSec)}
          </div>
        </div>

        <div
          className="rounded-[10px] border p-3"
          style={{ borderColor: 'var(--pf-hairline)', backgroundColor: 'var(--pf-bg)' }}
        >
          <div className="text-[12px]" style={{ color: 'var(--pf-text-muted)' }}>
            Вне таймера (по памяти)
          </div>
          <div className="mt-1 text-[18px] font-medium tabular-nums">
            {formatDurationRu(offTimerSec)}
          </div>
          {summary.offTimerEntriesCount > 0 ? (
            <div className="font-mono-meta mt-0.5 text-[11px]" style={{ color: 'var(--pf-text-muted)' }}>
              акт {summary.offTimerActiveMin}м · разб {summary.offTimerReviewMin}м · пасс {summary.offTimerPassiveMin}м
            </div>
          ) : null}
        </div>

        <div
          className="rounded-[10px] border p-3"
          style={{ borderColor: 'var(--pf-hairline)', backgroundColor: 'var(--pf-bg)' }}
        >
          <div className="text-[12px]" style={{ color: 'var(--pf-text-muted)' }}>
            Фактический итог (таймер + память)
          </div>
          <div className="mt-1 text-[18px] font-medium tabular-nums">
            {formatDurationRu(combinedSec)}
          </div>
          <div className="font-mono-meta mt-0.5 text-[11px]" style={{ color: 'var(--pf-text-muted)' }}>
            Заполнено: {summary.filledDaysCount}/{summary.totalDaysInRange} дн
          </div>
        </div>
      </div>

      {recentWrapUps.length === 0 ? (
        <div className="text-[13px]" style={{ color: 'var(--pf-text-muted)' }}>
          Сохранённых итогов дня пока нет.
        </div>
      ) : (
        <div className="space-y-1.5">
          {recentWrapUps.map((wrap) => {
            const tSec = timerByDay.get(wrap.dateKey) ?? 0;
            const oMin = wrap.offTimerEntries.reduce((sum, e) => sum + e.durationMin, 0);
            return (
              <button
                key={wrap.dateKey}
                type="button"
                onClick={() => onOpenDate(wrap.dateKey)}
                className="flex w-full flex-wrap items-center justify-between gap-2 rounded-[8px] border px-3 py-2 text-left transition-colors hover:bg-[var(--pf-surface-raised)]"
                style={{
                  borderColor: 'var(--pf-hairline)',
                  backgroundColor: 'var(--pf-bg)',
                  color: 'var(--pf-text)',
                }}
              >
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2 text-[13px]">
                    <span className="font-mono-meta font-medium">{formatDateRu(wrap.dateKey)}</span>
                    <span style={{ color: 'var(--pf-text-secondary)' }}>
                      {formatDailyWrapUpOutcomeShortLabel(wrap.dayOutcome)}
                    </span>
                    <span style={{ color: 'var(--pf-text-muted)' }}>
                      · {formatDailyWrapUpEnergyLabel(wrap.energyEvening)}
                    </span>
                  </div>
                  {wrap.mainResult ? (
                    <div className="truncate text-[12px]" style={{ color: 'var(--pf-text-muted)' }}>
                      {wrap.mainResult}
                    </div>
                  ) : null}
                </div>
                <div className="font-mono-meta shrink-0 text-[12px] tabular-nums" style={{ color: 'var(--pf-text-muted)' }}>
                  {formatDurationRu(tSec)}
                  {oMin > 0 ? ` + ${oMin}м (память)` : ''}
                </div>
              </button>
            );
          })}
        </div>
      )}
    </PixelCard>
  );
};
