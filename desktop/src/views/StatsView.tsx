import React, { useMemo } from 'react';
import {
  computeAchievements,
  computeDailyGoalProgress,
  computeFocusStats,
  getRecentSessions,
} from '@pixel-focus/shared';
import { PixelIcon } from '../components/PixelIcons';
import { PixelBadge, PixelCard } from '../components/PixelUI';
import { AchievementsGrid } from '../components/stats/AchievementsGrid';
import { SessionJournalCard } from '../components/stats/SessionJournalCard';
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
  const { sessions, distractionEvents, modes, mascot, settings } = controller.snapshot.state;
  const stats = useMemo(
    () => computeFocusStats(sessions, distractionEvents, modes),
    [sessions, distractionEvents, modes],
  );
  const dailyGoal = useMemo(
    () => computeDailyGoalProgress(stats.todaySec, settings.dailyGoalMinutes),
    [stats.todaySec, settings.dailyGoalMinutes],
  );
  const achievements = useMemo(
    () =>
      computeAchievements({
        sessions,
        distractionEvents,
        stats,
        mascot,
        dailyGoalMinutes: settings.dailyGoalMinutes,
      }),
    [sessions, distractionEvents, stats, mascot, settings.dailyGoalMinutes],
  );
  const recentSessions = useMemo(
    () => getRecentSessions(sessions, modes, 20),
    [sessions, modes],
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

  const kpiCards = [
    { label: 'Сегодня', value: formatDurationRu(stats.todaySec) },
    { label: 'За 7 дней', value: formatDurationRu(stats.last7DaysSec) },
    { label: 'За 30 дней', value: formatDurationRu(stats.last30DaysSec) },
    { label: 'За всё время', value: formatDurationRu(stats.allTimeSec) },
  ];

  return (
    <div className="flex flex-1 flex-col gap-4">
      <div className="grid grid-cols-1 gap-3 min-[460px]:grid-cols-2 min-[900px]:grid-cols-4">
        {kpiCards.map((card) => (
          <PixelCard key={card.label} className={isGlass ? 'bento-card-interactive p-4' : 'p-3.5 sm:p-4'}>
            <div className="text-[13px] font-semibold" style={{ color: 'var(--pf-text-muted)' }}>
              {card.label}
            </div>
            <div className="mt-1.5 text-[26px] font-bold leading-tight tabular-nums xl:text-[30px]">
              {card.value}
            </div>
          </PixelCard>
        ))}
      </div>

      {/* Daily Goal Banner */}
      <PixelCard alt className="p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className={isGlass ? 'text-[16px] font-bold' : 'text-[18px] font-bold'}>
              Цель дня: {dailyGoal.todayMinutes} из {dailyGoal.goalMinutes} мин
            </div>
            <div className="text-[13px]" style={{ color: 'var(--pf-text-muted)' }}>
              {dailyGoal.todayGoalCompleted
                ? 'Дневная цель выполнена! Искорка гордится вашей выдержкой.'
                : `Осталось ${Math.max(0, dailyGoal.goalMinutes - dailyGoal.todayMinutes)} мин до закрытия дневной нормы.`}
            </div>
          </div>
          <PixelBadge tone={dailyGoal.todayGoalCompleted ? 'success' : 'accent'}>
            {dailyGoal.todayGoalPercent}%
          </PixelBadge>
        </div>
        <div
          className={`mt-3 h-2.5 w-full overflow-hidden border ${isGlass ? 'rounded-full' : ''}`}
          style={{
            borderColor: isGlass ? 'var(--pf-glass-border)' : 'var(--pf-border)',
            backgroundColor: isGlass ? 'var(--pf-glass-inset-bg)' : 'var(--pf-surface)',
          }}
        >
          <div
            className={`h-full transition-all duration-300 ${isGlass ? 'rounded-full' : ''}`}
            style={{
              width: `${dailyGoal.todayGoalPercent}%`,
              background: isGlass
                ? 'linear-gradient(90deg, var(--pf-ring-start, #fbbf24) 0%, var(--pf-ring-end, #ff6b00) 100%)'
                : undefined,
              backgroundColor: isGlass ? undefined : 'var(--pf-accent)',
            }}
          />
        </div>
      </PixelCard>

      <div className="grid grid-cols-1 gap-4 min-[760px]:grid-cols-2">
        <PixelCard alt className="flex flex-col justify-between p-4 sm:p-5">
          <div>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
              <h3 className={isGlass ? 'text-[17px] font-bold leading-snug' : 'text-[19px] font-bold leading-snug'}>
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
                        borderColor: isGlass ? 'var(--pf-glass-border)' : 'var(--pf-border)',
                        backgroundColor: `var(--pf-heatmap-${day.level})`,
                      }}
                    />
                  ))}
                </div>
              ))}
            </div>
          </div>

          <div
            className="mt-3 flex items-center justify-end gap-1.5 text-[12px] font-semibold"
            style={{ color: 'var(--pf-text-muted)' }}
          >
            <span>Меньше</span>
            {[0, 1, 2, 3, 4].map((lvl) => (
              <span
                key={lvl}
                className={`inline-block h-3 w-3 border ${isGlass ? 'rounded-[3px]' : ''}`}
                style={{
                  borderColor: isGlass ? 'var(--pf-glass-border)' : 'var(--pf-border)',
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
              <h3 className={isGlass ? 'text-[17px] font-bold leading-snug' : 'text-[19px] font-bold leading-snug'}>
                Дисциплина и анти-отвлечения
              </h3>
              <PixelBadge tone="success">{stats.discipline.cleanPercent}% чистых</PixelBadge>
            </div>

            <div className="grid grid-cols-3 gap-2.5 text-center">
              <div
                className={`${isGlass ? 'rounded-2xl border' : 'border-2'} p-2.5 sm:p-3`}
                style={{
                  borderColor: isGlass ? 'rgba(13, 148, 136, 0.30)' : 'var(--pf-border)',
                  backgroundColor: isGlass ? 'rgba(13, 148, 136, 0.08)' : 'var(--pf-surface)',
                }}
              >
                <div
                  className="text-[26px] font-bold leading-none tabular-nums"
                  style={{ color: 'var(--pf-success)' }}
                >
                  {stats.discipline.resistedCount}
                </div>
                <div className="mt-1.5 text-[13px] font-bold">Отбито</div>
              </div>

              <div
                className={`${isGlass ? 'rounded-2xl border' : 'border-2'} p-2.5 sm:p-3`}
                style={{
                  borderColor: isGlass ? 'rgba(217, 119, 6, 0.30)' : 'var(--pf-border)',
                  backgroundColor: isGlass ? 'rgba(217, 119, 6, 0.08)' : 'var(--pf-surface)',
                }}
              >
                <div
                  className="text-[26px] font-bold leading-none tabular-nums"
                  style={{ color: 'var(--pf-warning)' }}
                >
                  {stats.discipline.snoozedCount}
                </div>
                <div className="mt-1.5 text-[13px] font-bold">Отложено</div>
              </div>

              <div
                className={`${isGlass ? 'rounded-2xl border' : 'border-2'} p-2.5 sm:p-3`}
                style={{
                  borderColor: isGlass ? 'rgba(225, 29, 72, 0.30)' : 'var(--pf-border)',
                  backgroundColor: isGlass ? 'rgba(225, 29, 72, 0.08)' : 'var(--pf-surface)',
                }}
              >
                <div
                  className="text-[26px] font-bold leading-none tabular-nums"
                  style={{ color: 'var(--pf-danger)' }}
                >
                  {stats.discipline.brokenCount}
                </div>
                <div className="mt-1.5 text-[13px] font-bold">Сорвано</div>
              </div>
            </div>
          </div>

          <div
            className={`mt-3 pt-3 text-[13px] leading-relaxed tabular-nums ${isGlass ? 'border-t' : 'border-t-2 text-[14px]'}`}
            style={{ borderColor: 'var(--pf-border)', color: 'var(--pf-text-muted)' }}
          >
            Чистых сессий: {stats.discipline.cleanSessionsCount} из{' '}
            {stats.discipline.totalFinishedCount}. Засчитано сессий (≥ 1 мин):{' '}
            {stats.totalCompletedSessions}.
          </div>
        </PixelCard>
      </div>

      <div className="grid grid-cols-1 gap-4 min-[760px]:grid-cols-[1.25fr_1fr]">
        <PixelCard alt className="flex flex-col gap-3 p-4 sm:p-5">
          <h3 className={`font-bold leading-snug ${isGlass ? 'text-[17px]' : 'text-[19px]'}`}>
            Фокус по дням (14 дней)
          </h3>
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
                      borderColor: isGlass ? 'var(--pf-glass-border)' : 'var(--pf-border)',
                      background:
                        isGlass && bar.totalSec > 0
                          ? 'linear-gradient(180deg, var(--pf-ring-start, #fbbf24) 0%, var(--pf-ring-end, #ff6b00) 100%)'
                          : undefined,
                      backgroundColor:
                        isGlass && bar.totalSec > 0
                          ? undefined
                          : bar.totalSec > 0
                            ? 'var(--pf-accent)'
                            : 'var(--pf-heatmap-0)',
                    }}
                  />
                  <span className="text-[11px] font-bold leading-none" style={{ color: 'var(--pf-text-muted)' }}>
                    {bar.label}
                  </span>
                </div>
              );
            })}
          </div>
        </PixelCard>

        <PixelCard alt className="flex flex-col gap-3 p-4 sm:p-5">
          <div>
            <h3 className={`mb-3 font-bold leading-snug ${isGlass ? 'text-[17px]' : 'text-[19px]'}`}>
              Разбивка по режимам
            </h3>
            {stats.modeBreakdown.length === 0 ? (
              <div className="text-[14px] leading-relaxed" style={{ color: 'var(--pf-text-muted)' }}>
                Завершённых сессий пока нет. Проведите хотя бы одну минуту в фокусе.
              </div>
            ) : (
              <div className="space-y-3">
                {stats.modeBreakdown.map((item) => (
                  <div key={item.modeId} className="space-y-1">
                    <div className="flex items-center justify-between gap-2 text-[14px] font-bold">
                      <span className="flex min-w-0 items-center gap-1.5">
                        <PixelIcon id={item.modeIcon} size={16} />
                        <span className="truncate">{item.modeName}</span>
                      </span>
                      <span className="shrink-0 text-[13px] tabular-nums">
                        {formatShortDurationRu(item.totalSec)} ({item.percent}%)
                      </span>
                    </div>
                    <div
                      className={`h-2.5 w-full overflow-hidden border ${isGlass ? 'rounded-full' : ''}`}
                      style={{
                        borderColor: isGlass ? 'var(--pf-glass-border)' : 'var(--pf-border)',
                        backgroundColor: isGlass ? 'var(--pf-glass-inset-bg)' : 'var(--pf-surface)',
                      }}
                    >
                      <div
                        className={`h-full ${isGlass ? 'rounded-full' : ''}`}
                        style={{
                          width: `${item.percent}%`,
                          background: isGlass
                            ? 'linear-gradient(90deg, var(--pf-ring-start, #ff9e00) 0%, var(--pf-success, #00f0ff) 100%)'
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

      <AchievementsGrid achievements={achievements} isGlass={isGlass} />

      <SessionJournalCard recentSessions={recentSessions} isGlass={isGlass} />
    </div>
  );
};
