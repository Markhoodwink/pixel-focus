import React, { useMemo } from 'react';
import { computeFocusStats } from '@pixel-focus/shared';
import { PixelIcon } from '../components/PixelIcons';
import { PixelBadge, PixelCard } from '../components/PixelUI';
import { usePixelFocus } from '../hooks/usePixelFocus';
import { useInterfaceStyle } from '../theme/interfaceStyleContext';
import {
  formatDateRu,
  formatDurationRu,
  formatShortDurationRu,
  pluralizeRu,
} from '../utils/formatters';

interface StatsViewProps {
  controller: ReturnType<typeof usePixelFocus>;
}

export const StatsView: React.FC<StatsViewProps> = ({ controller }) => {
  const isGlass = useInterfaceStyle() === 'glass';
  const { sessions, distractionEvents, modes } = controller.snapshot.state;
  const stats = useMemo(
    () => computeFocusStats(sessions, distractionEvents, modes),
    [sessions, distractionEvents, modes],
  );

  const maxBarSec = Math.max(
    1,
    ...stats.dailyBars.map((bar) => bar.totalSec),
  );

  const heatmapWeeks = useMemo(() => {
    const weeks: Array<typeof stats.heatmapDays> = [];
    for (let i = 0; i < stats.heatmapDays.length; i += 7) {
      weeks.push(stats.heatmapDays.slice(i, i + 7));
    }
    return weeks;
  }, [stats]);

  return (
    <div className="flex flex-1 flex-col gap-4">
      <div className="grid grid-cols-1 gap-3 min-[460px]:grid-cols-2 min-[900px]:grid-cols-4">
        <PixelCard className="p-3.5 sm:p-4">
          <div className="text-[14px] font-semibold" style={{ color: 'var(--pf-text-muted)' }}>
            Сегодня
          </div>
          <div className="mt-1.5 text-[26px] font-bold leading-tight xl:text-[32px]">
            {formatDurationRu(stats.todaySec)}
          </div>
        </PixelCard>

        <PixelCard className="p-3.5 sm:p-4">
          <div className="text-[14px] font-semibold" style={{ color: 'var(--pf-text-muted)' }}>
            За 7 дней
          </div>
          <div className="mt-1.5 text-[26px] font-bold leading-tight xl:text-[32px]">
            {formatDurationRu(stats.last7DaysSec)}
          </div>
        </PixelCard>

        <PixelCard className="p-3.5 sm:p-4">
          <div className="text-[14px] font-semibold" style={{ color: 'var(--pf-text-muted)' }}>
            За 30 дней
          </div>
          <div className="mt-1.5 text-[26px] font-bold leading-tight xl:text-[32px]">
            {formatDurationRu(stats.last30DaysSec)}
          </div>
        </PixelCard>

        <PixelCard className="p-3.5 sm:p-4">
          <div className="text-[14px] font-semibold" style={{ color: 'var(--pf-text-muted)' }}>
            За всё время
          </div>
          <div className="mt-1.5 text-[26px] font-bold leading-tight xl:text-[32px]">
            {formatDurationRu(stats.allTimeSec)}
          </div>
        </PixelCard>
      </div>

      <div className="grid grid-cols-1 gap-4 min-[760px]:grid-cols-2">
        <PixelCard alt className="flex flex-col justify-between p-4 sm:p-5">
          <div>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
              <h3 className="text-[19px] font-bold leading-snug">
                Календарь активности (12 недель)
              </h3>
              <div className="flex flex-wrap items-center gap-1.5">
                <PixelBadge tone="secondary">
                  Серия: {stats.currentStreakDays}{' '}
                  {pluralizeRu(stats.currentStreakDays, 'день', 'дня', 'дней')}
                </PixelBadge>
                <PixelBadge tone="neutral">Рекорд: {stats.bestStreakDays}</PixelBadge>
              </div>
            </div>

            <div className="flex gap-1.5 overflow-x-auto pb-1">
              {heatmapWeeks.map((week, wIdx) => (
                <div key={wIdx} className="flex flex-col gap-1.5">
                  {week.map((day) => (
                    <div
                      key={day.dateKey}
                      title={`${formatDateRu(day.dateKey)}: ${formatDurationRu(day.totalSec)}`}
                      className={`h-4 w-4 border ${isGlass ? 'rounded-[4px]' : ''}`}
                      style={{
                        borderColor: isGlass ? 'rgba(255, 255, 255, 0.08)' : 'var(--pf-border)',
                        backgroundColor: `var(--pf-heatmap-${day.level})`,
                      }}
                    />
                  ))}
                </div>
              ))}
            </div>
          </div>

          <div
            className="mt-3 flex items-center justify-end gap-1.5 text-[13px] font-semibold"
            style={{ color: 'var(--pf-text-muted)' }}
          >
            <span>Меньше</span>
            {[0, 1, 2, 3, 4].map((lvl) => (
              <span
                key={lvl}
                className={`inline-block h-3 w-3 border ${isGlass ? 'rounded-[3px]' : ''}`}
                style={{
                  borderColor: isGlass ? 'rgba(255, 255, 255, 0.08)' : 'var(--pf-border)',
                  backgroundColor: `var(--pf-heatmap-${lvl})`,
                }}
              />
            ))}
            <span>Больше</span>
          </div>
        </PixelCard>

        <PixelCard alt className="flex flex-col justify-between p-4 sm:p-5">
          <div>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-[19px] font-bold leading-snug">
                Дисциплина и анти-отвлечения
              </h3>
              <PixelBadge tone="success">{stats.discipline.cleanPercent}% чистых</PixelBadge>
            </div>

            <div className="grid grid-cols-3 gap-2.5 text-center">
              <div
                className={`${isGlass ? 'rounded-2xl border' : 'border-2'} p-2.5 sm:p-3`}
                style={{
                  borderColor: isGlass ? 'rgba(0, 240, 255, 0.22)' : 'var(--pf-border)',
                  backgroundColor: isGlass ? 'rgba(0, 240, 255, 0.06)' : 'var(--pf-surface)',
                }}
              >
                <div
                  className="text-[26px] font-bold leading-none"
                  style={{ color: 'var(--pf-success)' }}
                >
                  {stats.discipline.resistedCount}
                </div>
                <div className="mt-1.5 text-[14px] font-bold">Отбито</div>
              </div>

              <div
                className={`${isGlass ? 'rounded-2xl border' : 'border-2'} p-2.5 sm:p-3`}
                style={{
                  borderColor: isGlass ? 'rgba(255, 158, 0, 0.22)' : 'var(--pf-border)',
                  backgroundColor: isGlass ? 'rgba(255, 158, 0, 0.06)' : 'var(--pf-surface)',
                }}
              >
                <div
                  className="text-[26px] font-bold leading-none"
                  style={{ color: 'var(--pf-warning)' }}
                >
                  {stats.discipline.snoozedCount}
                </div>
                <div className="mt-1.5 text-[14px] font-bold">Отложено</div>
              </div>

              <div
                className={`${isGlass ? 'rounded-2xl border' : 'border-2'} p-2.5 sm:p-3`}
                style={{
                  borderColor: isGlass ? 'rgba(255, 77, 109, 0.22)' : 'var(--pf-border)',
                  backgroundColor: isGlass ? 'rgba(255, 77, 109, 0.06)' : 'var(--pf-surface)',
                }}
              >
                <div
                  className="text-[26px] font-bold leading-none"
                  style={{ color: 'var(--pf-danger)' }}
                >
                  {stats.discipline.brokenCount}
                </div>
                <div className="mt-1.5 text-[14px] font-bold">Сорвано</div>
              </div>
            </div>
          </div>

          <div
            className={`mt-3 pt-3 text-[14px] leading-relaxed ${isGlass ? 'border-t' : 'border-t-2'}`}
            style={{ borderColor: 'var(--pf-border)', color: 'var(--pf-text-muted)' }}
          >
            Чистых сессий: {stats.discipline.cleanSessionsCount} из{' '}
            {stats.discipline.totalFinishedCount}. Засчитано сессий (≥ 1 мин):{' '}
            {stats.totalCompletedSessions}.
          </div>
        </PixelCard>
      </div>

      <div className="grid flex-1 grid-cols-1 gap-4 min-[760px]:grid-cols-[1.25fr_1fr]">
        <PixelCard alt className="flex flex-col justify-between p-4 sm:p-5">
          <h3 className="mb-3 text-[19px] font-bold leading-snug">Фокус по дням (14 дней)</h3>
          <div className="flex h-40 min-w-0 items-end gap-1 overflow-x-auto pb-1 sm:gap-1.5">
            {stats.dailyBars.map((bar) => {
              const heightPct =
                bar.totalSec > 0
                  ? Math.max(10, Math.round((bar.totalSec / maxBarSec) * 100))
                  : 5;
              return (
                <div
                  key={bar.dateKey}
                  className="flex h-full min-w-[18px] flex-1 flex-col items-center justify-end gap-1"
                  title={`${formatDateRu(bar.dateKey)}: ${formatDurationRu(bar.totalSec)}`}
                >
                  <div
                    className={`w-full border ${isGlass ? 'rounded-t-lg' : ''}`}
                    style={{
                      height: `${heightPct}%`,
                      borderColor: isGlass ? 'rgba(255, 255, 255, 0.08)' : 'var(--pf-border)',
                      background:
                        isGlass && bar.totalSec > 0
                          ? 'linear-gradient(180deg, #ff9e00 0%, #ff6b00 100%)'
                          : undefined,
                      backgroundColor:
                        isGlass && bar.totalSec > 0
                          ? undefined
                          : bar.totalSec > 0
                            ? 'var(--pf-accent)'
                            : 'var(--pf-heatmap-0)',
                    }}
                  />
                  <span className="text-[12px] font-bold leading-none">{bar.label}</span>
                </div>
              );
            })}
          </div>
        </PixelCard>

        <PixelCard alt className="flex flex-col justify-between p-4 sm:p-5">
          <div>
            <h3 className="mb-3 text-[19px] font-bold leading-snug">Разбивка по режимам</h3>
            {stats.modeBreakdown.length === 0 ? (
              <div className="text-[15px] leading-relaxed" style={{ color: 'var(--pf-text-muted)' }}>
                Завершённых сессий пока нет. Проведите хотя бы одну минуту в фокусе.
              </div>
            ) : (
              <div className="space-y-3">
                {stats.modeBreakdown.map((item) => (
                  <div key={item.modeId} className="space-y-1">
                    <div className="flex items-center justify-between gap-2 text-[15px] font-bold">
                      <span className="flex min-w-0 items-center gap-1.5">
                        <PixelIcon id={item.modeIcon} size={16} />
                        <span className="truncate">{item.modeName}</span>
                      </span>
                      <span className="shrink-0 text-[14px]">
                        {formatShortDurationRu(item.totalSec)} ({item.percent}%)
                      </span>
                    </div>
                    <div
                      className={`h-3 w-full overflow-hidden border ${isGlass ? 'rounded-full' : ''}`}
                      style={{
                        borderColor: isGlass ? 'rgba(255, 255, 255, 0.08)' : 'var(--pf-border)',
                        backgroundColor: isGlass ? 'rgba(255, 255, 255, 0.05)' : 'var(--pf-surface)',
                      }}
                    >
                      <div
                        className={`h-full ${isGlass ? 'rounded-full' : ''}`}
                        style={{
                          width: `${item.percent}%`,
                          background: isGlass
                            ? 'linear-gradient(90deg, #ff9e00 0%, #00f0ff 100%)'
                            : undefined,
                          backgroundColor: isGlass ? undefined : 'var(--pf-secondary)',
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </PixelCard>
      </div>
    </div>
  );
};
