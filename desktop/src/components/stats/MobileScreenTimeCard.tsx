import React from 'react';
import { MobileScreenTimeSnapshot } from '@pixel-focus/shared';
import { formatDateRu, formatDurationRu, formatShortDurationRu } from '../../utils/formatters';
import { PixelCard } from '../PixelUI';

interface MobileScreenTimeCardProps {
  snapshot: MobileScreenTimeSnapshot;
  todayFocusSec: number;
}

export const MobileScreenTimeCard: React.FC<MobileScreenTimeCardProps> = ({
  snapshot,
  todayFocusSec,
}) => {
  const maxDaySec = Math.max(
    1,
    ...snapshot.dailyTotals.map((d) => d.totalSec),
    snapshot.todayTotalSec,
  );
  const topApps = snapshot.topApps.slice(0, 5);
  const maxAppSec = Math.max(1, ...topApps.map((a) => a.durationSec));

  let deltaLabel = '';
  if (snapshot.yesterdayTotalSec >= 60) {
    const pct = Math.round(
      ((snapshot.todayTotalSec - snapshot.yesterdayTotalSec) / snapshot.yesterdayTotalSec) * 100,
    );
    const sign = pct > 0 ? '+' : '';
    deltaLabel = `${sign}${pct}% ко вчера`;
  }

  return (
    <PixelCard alt className="p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-[16px] font-medium leading-snug">Экранное время телефона</h3>
        <span className="font-mono-meta text-[11px]" style={{ color: 'var(--pf-text-muted)' }}>
          {formatDateRu(snapshot.dateKey)}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-2.5 min-[540px]:grid-cols-3">
        <div
          className="rounded-[10px] border p-3"
          style={{ borderColor: 'var(--pf-hairline)', backgroundColor: 'var(--pf-bg)' }}
        >
          <div className="text-[11px]" style={{ color: 'var(--pf-text-muted)' }}>
            Всего сегодня
          </div>
          <div className="mt-1 text-[20px] font-medium leading-tight tabular-nums">
            {formatDurationRu(snapshot.todayTotalSec)}
          </div>
          {deltaLabel ? (
            <div className="font-mono-meta mt-0.5 text-[11px]" style={{ color: 'var(--pf-text-muted)' }}>
              {deltaLabel}
            </div>
          ) : null}
        </div>

        <div
          className="rounded-[10px] border p-3"
          style={{ borderColor: 'var(--pf-hairline)', backgroundColor: 'var(--pf-bg)' }}
        >
          <div className="text-[11px]" style={{ color: 'var(--pf-text-muted)' }}>
            Отвлекающие
          </div>
          <div
            className="mt-1 text-[20px] font-medium leading-tight tabular-nums"
            style={{
              color: snapshot.todayDistractingSec > 0 ? 'var(--pf-danger)' : 'var(--pf-text)',
            }}
          >
            {formatDurationRu(snapshot.todayDistractingSec)}
          </div>
        </div>

        <div
          className="rounded-[10px] border p-3"
          style={{ borderColor: 'var(--pf-hairline)', backgroundColor: 'var(--pf-bg)' }}
        >
          <div className="text-[11px]" style={{ color: 'var(--pf-text-muted)' }}>
            Фокус / экран
          </div>
          <div className="mt-1 text-[16px] font-medium leading-tight tabular-nums">
            {formatShortDurationRu(todayFocusSec)} / {formatShortDurationRu(snapshot.todayTotalSec)}
          </div>
        </div>
      </div>

      {snapshot.dailyTotals.length > 0 ? (
        <div className="mt-4">
          <div className="mb-1.5 text-[11px]" style={{ color: 'var(--pf-text-muted)' }}>
            Последние 7 дней
          </div>
          <div className="flex h-20 items-end gap-1.5">
            {snapshot.dailyTotals.map((day) => {
              const totalPct = day.totalSec > 0 ? Math.max(8, Math.round((day.totalSec / maxDaySec) * 100)) : 4;
              const distPct = day.totalSec > 0 ? Math.min(100, Math.round((day.distractingSec / day.totalSec) * 100)) : 0;
              const isToday = day.dateKey === snapshot.dateKey;
              return (
                <div
                  key={day.dateKey}
                  className="flex h-full flex-1 flex-col items-center justify-end gap-1"
                  title={`${formatDateRu(day.dateKey)}: ${formatDurationRu(day.totalSec)}`}
                >
                  <div className="flex w-full flex-1 items-end">
                    <div
                      className="relative w-full overflow-hidden rounded-t-[4px] border"
                      style={{
                        height: `${totalPct}%`,
                        borderColor: isToday ? 'var(--pf-hairline-strong)' : 'var(--pf-hairline)',
                        backgroundColor: isToday ? 'var(--pf-surface-raised)' : 'var(--pf-heatmap-0)',
                      }}
                    >
                      {distPct > 0 ? (
                        <div
                          className="absolute inset-x-0 bottom-0"
                          style={{
                            height: `${distPct}%`,
                            backgroundColor: 'var(--pf-danger)',
                            opacity: 0.65,
                          }}
                        />
                      ) : null}
                    </div>
                  </div>
                  <span className="font-mono-meta text-[10px]" style={{ color: 'var(--pf-text-muted)' }}>
                    {day.dateKey.slice(8, 10)}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      ) : null}

      {topApps.length > 0 ? (
        <div
          className="mt-4 space-y-2 border-t pt-3"
          style={{ borderColor: 'var(--pf-hairline)' }}
        >
          {topApps.map((app) => {
            const pct = Math.max(4, Math.round((app.durationSec / maxAppSec) * 100));
            return (
              <div key={app.packageName} className="space-y-1">
                <div className="flex items-center justify-between gap-2 text-[13px]">
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="truncate font-medium">{app.appName}</span>
                    {app.isDistracting ? (
                      <span
                        className="shrink-0 text-[11px]"
                        style={{ color: 'var(--pf-danger)' }}
                      >
                        Отвлечение
                      </span>
                    ) : null}
                  </div>
                  <span
                    className="font-mono-meta shrink-0 text-[12px] tabular-nums"
                    style={{ color: 'var(--pf-text-muted)' }}
                  >
                    {formatShortDurationRu(app.durationSec)}
                  </span>
                </div>
                <div
                  className="h-1 w-full overflow-hidden rounded-full"
                  style={{ backgroundColor: 'var(--pf-glass-ring-track)' }}
                >
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${pct}%`,
                      backgroundColor: app.isDistracting ? 'var(--pf-danger)' : 'var(--pf-text-secondary)',
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      ) : null}
    </PixelCard>
  );
};
