import React, { useMemo } from 'react';
import { computeFocusStats } from '@pixel-focus/shared';
import { PixelIcon } from '../components/PixelIcons';
import { PixelBadge, PixelCard } from '../components/PixelUI';
import { usePixelFocus } from '../hooks/usePixelFocus';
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
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <PixelCard className="p-3">
          <div className="text-xs font-bold" style={{ color: 'var(--pf-text-muted)' }}>
            Сегодня
          </div>
          <div className="mt-1 font-digits text-lg">{formatDurationRu(stats.todaySec)}</div>
        </PixelCard>

        <PixelCard className="p-3">
          <div className="text-xs font-bold" style={{ color: 'var(--pf-text-muted)' }}>
            За 7 дней
          </div>
          <div className="mt-1 font-digits text-lg">
            {formatDurationRu(stats.last7DaysSec)}
          </div>
        </PixelCard>

        <PixelCard className="p-3">
          <div className="text-xs font-bold" style={{ color: 'var(--pf-text-muted)' }}>
            За 30 дней
          </div>
          <div className="mt-1 font-digits text-lg">
            {formatDurationRu(stats.last30DaysSec)}
          </div>
        </PixelCard>

        <PixelCard className="p-3">
          <div className="text-xs font-bold" style={{ color: 'var(--pf-text-muted)' }}>
            За всё время
          </div>
          <div className="mt-1 font-digits text-lg">{formatDurationRu(stats.allTimeSec)}</div>
        </PixelCard>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <PixelCard alt className="p-4">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-bold">Календарь активности (12 недель)</h3>
            <div className="flex items-center gap-2 text-xs font-bold">
              <span>
                Серия: {stats.currentStreakDays}{' '}
                {pluralizeRu(stats.currentStreakDays, 'день', 'дня', 'дней')}
              </span>
              <span style={{ color: 'var(--pf-text-muted)' }}>
                · Рекорд: {stats.bestStreakDays}
              </span>
            </div>
          </div>

          <div className="flex gap-1 overflow-x-auto pb-1">
            {heatmapWeeks.map((week, wIdx) => (
              <div key={wIdx} className="flex flex-col gap-1">
                {week.map((day) => (
                  <div
                    key={day.dateKey}
                    title={`${formatDateRu(day.dateKey)}: ${formatDurationRu(day.totalSec)}`}
                    className="h-3.5 w-3.5 border"
                    style={{
                      borderColor: 'var(--pf-border)',
                      backgroundColor: `var(--pf-heatmap-${day.level})`,
                    }}
                  />
                ))}
              </div>
            ))}
          </div>

          <div
            className="mt-2 flex items-center justify-end gap-1 text-xs"
            style={{ color: 'var(--pf-text-muted)' }}
          >
            <span>Меньше</span>
            {[0, 1, 2, 3, 4].map((lvl) => (
              <span
                key={lvl}
                className="inline-block h-2.5 w-2.5 border"
                style={{
                  borderColor: 'var(--pf-border)',
                  backgroundColor: `var(--pf-heatmap-${lvl})`,
                }}
              />
            ))}
            <span>Больше</span>
          </div>
        </PixelCard>

        <PixelCard alt className="p-4">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-bold">Дисциплина и анти-отвлечения</h3>
            <PixelBadge tone="success">{stats.discipline.cleanPercent}% чистых</PixelBadge>
          </div>

          <div className="grid grid-cols-3 gap-2 text-center">
            <div
              className="border-2 p-2"
              style={{ borderColor: 'var(--pf-border)', backgroundColor: 'var(--pf-bg)' }}
            >
              <div className="font-digits text-base" style={{ color: 'var(--pf-success)' }}>
                {stats.discipline.resistedCount}
              </div>
              <div className="mt-1 text-xs font-bold">Отбито</div>
            </div>

            <div
              className="border-2 p-2"
              style={{ borderColor: 'var(--pf-border)', backgroundColor: 'var(--pf-bg)' }}
            >
              <div className="font-digits text-base" style={{ color: 'var(--pf-warning)' }}>
                {stats.discipline.snoozedCount}
              </div>
              <div className="mt-1 text-xs font-bold">Отложено</div>
            </div>

            <div
              className="border-2 p-2"
              style={{ borderColor: 'var(--pf-border)', backgroundColor: 'var(--pf-bg)' }}
            >
              <div className="font-digits text-base" style={{ color: 'var(--pf-danger)' }}>
                {stats.discipline.brokenCount}
              </div>
              <div className="mt-1 text-xs font-bold">Сорвано</div>
            </div>
          </div>

          <div className="mt-3 text-xs" style={{ color: 'var(--pf-text-muted)' }}>
            Чистых сессий: {stats.discipline.cleanSessionsCount} из{' '}
            {stats.discipline.totalFinishedCount}. Засчитано сессий (≥ 1 мин):{' '}
            {stats.totalCompletedSessions}.
          </div>
        </PixelCard>
      </div>

      <div className="grid gap-4 md:grid-cols-[1.2fr_1fr]">
        <PixelCard alt className="p-4">
          <h3 className="mb-3 text-sm font-bold">Фокус по дням (14 дней)</h3>
          <div className="flex h-36 items-end gap-1.5">
            {stats.dailyBars.map((bar) => {
              const heightPct =
                bar.totalSec > 0
                  ? Math.max(8, Math.round((bar.totalSec / maxBarSec) * 100))
                  : 4;
              return (
                <div
                  key={bar.dateKey}
                  className="flex flex-1 flex-col items-center justify-end gap-1"
                  title={`${formatDateRu(bar.dateKey)}: ${formatDurationRu(bar.totalSec)}`}
                >
                  <div
                    className="w-full border"
                    style={{
                      height: `${heightPct}%`,
                      borderColor: 'var(--pf-border)',
                      backgroundColor:
                        bar.totalSec > 0 ? 'var(--pf-accent)' : 'var(--pf-heatmap-0)',
                    }}
                  />
                  <span className="text-[10px] font-bold">{bar.label}</span>
                </div>
              );
            })}
          </div>
        </PixelCard>

        <PixelCard alt className="p-4">
          <h3 className="mb-3 text-sm font-bold">Разбивка по режимам</h3>
          {stats.modeBreakdown.length === 0 ? (
            <div className="text-xs" style={{ color: 'var(--pf-text-muted)' }}>
              Завершённых сессий пока нет. Проведите хотя бы одну минуту в фокусе.
            </div>
          ) : (
            <div className="space-y-2.5">
              {stats.modeBreakdown.map((item) => (
                <div key={item.modeId} className="space-y-1">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="flex items-center gap-1.5">
                      <PixelIcon id={item.modeIcon} size={14} />
                      <span>{item.modeName}</span>
                    </span>
                    <span>
                      {formatShortDurationRu(item.totalSec)} ({item.percent}%)
                    </span>
                  </div>
                  <div
                    className="h-2.5 w-full border"
                    style={{
                      borderColor: 'var(--pf-border)',
                      backgroundColor: 'var(--pf-bg)',
                    }}
                  >
                    <div
                      className="h-full"
                      style={{
                        width: `${item.percent}%`,
                        backgroundColor: 'var(--pf-secondary)',
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </PixelCard>
      </div>
    </div>
  );
};
