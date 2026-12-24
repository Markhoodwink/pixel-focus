import React, { useMemo, useState } from 'react';
import {
  computeAchievements,
  computeDailyGoalProgress,
  computeFocusStats,
  computeHonestAnalytics,
  getGoalMinutesForDate,
  getRecentSessions,
} from '@pixel-focus/shared';
import { FocusIcon } from '../components/Icons';
import { PixelCard, PixelModal } from '../components/PixelUI';
import { SessionReviewForm } from '../components/review/SessionReviewForm';
import { AchievementsGrid } from '../components/stats/AchievementsGrid';
import { AiExportCard } from '../components/stats/AiExportCard';
import { HonestMetricsCard } from '../components/stats/HonestMetricsCard';
import { MobileScreenTimeCard } from '../components/stats/MobileScreenTimeCard';
import { SessionExplorerCard } from '../components/stats/SessionExplorerCard';
import { SessionJournalCard } from '../components/stats/SessionJournalCard';
import { DailyWrapUpCard } from '../components/wrapup/DailyWrapUpCard';
import { usePixelFocus } from '../hooks/usePixelFocus';
import {
  formatDateRu,
  formatDurationRu,
  formatShortDurationRu,
} from '../utils/formatters';

interface StatsViewProps {
  controller: ReturnType<typeof usePixelFocus>;
  onOpenDailyWrapUp?: (dateKey: string) => void;
}

export const StatsView: React.FC<StatsViewProps> = ({ controller, onOpenDailyWrapUp }) => {
  const {
    sessions,
    distractionEvents,
    modes,
    settings,
    mobileScreenTime,
    resolveQueue,
    dailyWrapUps,
    lastAuditExportAt,
    lastNotebookExportAt,
  } = controller.snapshot.state;
  const [editingSessionId, setEditingSessionId] = useState<string | null>(null);
  const stats = useMemo(
    () => computeFocusStats(sessions, distractionEvents, modes),
    [sessions, distractionEvents, modes],
  );
  const todayGoalMin = useMemo(
    () => getGoalMinutesForDate(new Date(), settings),
    [settings],
  );
  const dailyGoal = useMemo(
    () => computeDailyGoalProgress(stats.todaySec, todayGoalMin),
    [stats.todaySec, todayGoalMin],
  );
  const achievements = useMemo(
    () =>
      computeAchievements({
        sessions,
        distractionEvents,
        stats,
        dailyGoalMinutes: todayGoalMin,
      }),
    [sessions, distractionEvents, stats, todayGoalMin],
  );
  const recentSessions = useMemo(
    () => getRecentSessions(sessions, modes, 20),
    [sessions, modes],
  );
  const honest = useMemo(
    () =>
      computeHonestAnalytics({
        sessions,
        distractionEvents,
        modes,
        settings,
      }),
    [sessions, distractionEvents, modes, settings],
  );

  const maxBarSec = Math.max(
    1,
    ...stats.dailyBars.map((bar) => bar.totalSec),
  );
  const hasAnyBarSec = stats.dailyBars.some((bar) => bar.totalSec > 0);
  const peakDateKey = hasAnyBarSec
    ? stats.dailyBars.reduce((best, cur) => (cur.totalSec >= best.totalSec ? cur : best), stats.dailyBars[0]).dateKey
    : null;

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
          <PixelCard key={card.label} className="bento-card-interactive p-4">
            <div className="text-[12px] font-medium" style={{ color: 'var(--pf-text-muted)' }}>
              {card.label}
            </div>
            <div className="mt-1.5 text-[26px] font-medium leading-tight tabular-nums xl:text-[28px]">
              {card.value}
            </div>
          </PixelCard>
        ))}
      </div>

      {/* Daily Goal Banner */}
      <PixelCard alt className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-[15px] font-medium">
              Цель дня: {dailyGoal.todayMinutes} из {dailyGoal.goalMinutes} мин
            </div>
            <div className="mt-0.5 text-[13px]" style={{ color: 'var(--pf-text-muted)' }}>
              {dailyGoal.todayGoalCompleted
                ? 'Норма на сегодня закрыта (незавершённый день не входит в % цели за период)'
                : `Осталось ${Math.max(0, dailyGoal.goalMinutes - dailyGoal.todayMinutes)} мин до нормы`}
            </div>
          </div>
          <span
            className="font-mono-meta text-[13px] font-medium"
            style={{ color: dailyGoal.todayGoalCompleted ? 'var(--pf-success)' : 'var(--pf-accent)' }}
          >
            {dailyGoal.todayGoalPercent}%
          </span>
        </div>
        <div
          className="mt-3 h-1.5 w-full overflow-hidden rounded-full"
          style={{ backgroundColor: 'var(--pf-glass-ring-track)' }}
        >
          <div
            className="h-full rounded-full transition-[width] duration-300"
            style={{
              width: `${dailyGoal.todayGoalPercent}%`,
              backgroundColor: dailyGoal.todayGoalCompleted ? 'var(--pf-success)' : 'var(--pf-accent)',
            }}
          />
        </div>
      </PixelCard>

      {/* Primary chart + narrower mode breakdown */}
      <div className="grid grid-cols-1 gap-4 min-[840px]:grid-cols-[1.6fr_1fr]">
        <PixelCard alt className="flex flex-col justify-between gap-3 p-5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-[16px] font-medium leading-snug">
              Фокус по дням (14 дней)
            </h3>
            <span className="font-mono-meta text-[12px]" style={{ color: 'var(--pf-text-muted)' }}>
              Пик: {hasAnyBarSec ? formatShortDurationRu(maxBarSec) : '0 мин'}
            </span>
          </div>

          <div className="relative h-48 pt-2">
            <div
              className="pointer-events-none absolute inset-x-0 top-2 bottom-6 flex flex-col justify-between"
              aria-hidden="true"
            >
              <div className="border-t" style={{ borderColor: 'var(--pf-hairline)' }} />
              <div className="border-t" style={{ borderColor: 'var(--pf-hairline)' }} />
              <div className="border-t" style={{ borderColor: 'var(--pf-hairline)' }} />
              <div className="border-t" style={{ borderColor: 'var(--pf-hairline-strong)' }} />
            </div>

            <div className="relative z-10 flex h-full min-w-0 items-end gap-1.5 overflow-x-auto pb-0.5">
              {stats.dailyBars.map((bar) => {
                const heightPct =
                  bar.totalSec > 0
                    ? Math.max(8, Math.round((bar.totalSec / maxBarSec) * 100))
                    : 3;
                const isHighlight = bar.dateKey === peakDateKey && bar.totalSec > 0;
                return (
                  <div
                    key={bar.dateKey}
                    className="flex h-full min-w-[18px] flex-1 flex-col items-center justify-end gap-1.5"
                    title={`${formatDateRu(bar.dateKey)}: ${formatDurationRu(bar.totalSec)}`}
                  >
                    <div className="flex w-full flex-1 items-end">
                      <div
                        className="w-full rounded-t-[4px] border transition-[height,background-color] duration-200"
                        style={{
                          height: `${heightPct}%`,
                          borderColor: isHighlight
                            ? 'transparent'
                            : bar.totalSec > 0
                              ? 'var(--pf-hairline-strong)'
                              : 'var(--pf-hairline)',
                          backgroundColor: isHighlight
                            ? 'var(--pf-accent)'
                            : bar.totalSec > 0
                              ? 'var(--pf-surface-raised)'
                              : 'var(--pf-heatmap-0)',
                        }}
                      />
                    </div>
                    <span
                      className="font-mono-meta text-[10px] leading-none"
                      style={{ color: isHighlight ? 'var(--pf-text)' : 'var(--pf-text-muted)' }}
                    >
                      {bar.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </PixelCard>

        <PixelCard alt className="flex flex-col gap-3 p-5">
          <h3 className="text-[16px] font-medium leading-snug">
            Разбивка по режимам
          </h3>
          {stats.modeBreakdown.length === 0 ? (
            <div className="text-[13px] leading-relaxed" style={{ color: 'var(--pf-text-muted)' }}>
              Завершённых сессий пока нет. Проведи хотя бы одну минуту в фокусе.
            </div>
          ) : (
            <div className="space-y-3">
              {stats.modeBreakdown.map((item, idx) => (
                <div key={item.modeId} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-[13px]">
                    <span className="flex min-w-0 items-center gap-2 font-medium">
                      <span style={{ color: 'var(--pf-text-muted)' }}>
                        <FocusIcon id={item.modeIcon} size={15} />
                      </span>
                      <span className="truncate">{item.modeName}</span>
                    </span>
                    <span className="font-mono-meta shrink-0 text-[12px]" style={{ color: 'var(--pf-text-muted)' }}>
                      {formatShortDurationRu(item.totalSec)} ({item.percent}%)
                    </span>
                  </div>
                  <div
                    className="h-1.5 w-full overflow-hidden rounded-full"
                    style={{ backgroundColor: 'var(--pf-glass-ring-track)' }}
                  >
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${item.percent}%`,
                        backgroundColor: idx === 0 ? 'var(--pf-accent)' : 'var(--pf-text-secondary)',
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </PixelCard>
      </div>

      <div className="grid grid-cols-1 gap-4 min-[760px]:grid-cols-2">
        <PixelCard alt className="flex flex-col justify-between p-5">
          <div>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
              <h3 className="text-[16px] font-medium leading-snug">
                Календарь активности (12 недель)
              </h3>
              <div className="font-mono-meta flex flex-wrap items-center gap-3 text-[12px]" style={{ color: 'var(--pf-text-muted)' }}>
                <span>
                  Активность:{' '}
                  <span style={{ color: 'var(--pf-text)' }}>{honest.streaks.activityStreakDays}</span> дн ·{' '}
                  Цель:{' '}
                  <span style={{ color: 'var(--pf-text)' }}>{honest.streaks.goalStreakDays}</span> дн
                </span>
                <span>
                  Рекорд: {honest.streaks.bestActivityStreakDays}/{honest.streaks.bestGoalStreakDays}
                </span>
              </div>
            </div>

            <div className="flex gap-1.5 overflow-x-auto pb-1">
              {heatmapWeeks.map((week, wIdx) => (
                <div key={wIdx} className="flex flex-col gap-1.5">
                  {week.map((day) => (
                    <div
                      key={day.dateKey}
                      title={`${formatDateRu(day.dateKey)}: ${formatDurationRu(day.totalSec)}`}
                      className="h-3.5 w-3.5 rounded-[3px] border"
                      style={{
                        borderColor: 'var(--pf-hairline)',
                        backgroundColor: `var(--pf-heatmap-${day.level})`,
                      }}
                    />
                  ))}
                </div>
              ))}
            </div>
          </div>

          <div
            className="mt-3 flex items-center justify-end gap-1.5 text-[11px]"
            style={{ color: 'var(--pf-text-muted)' }}
          >
            <span>Меньше</span>
            {[0, 1, 2, 3, 4].map((lvl) => (
              <span
                key={lvl}
                className="inline-block h-2.5 w-2.5 rounded-[2px] border"
                style={{
                  borderColor: 'var(--pf-hairline)',
                  backgroundColor: `var(--pf-heatmap-${lvl})`,
                }}
              />
            ))}
            <span>Больше</span>
          </div>
        </PixelCard>

        <PixelCard alt className="flex flex-col justify-between p-5">
          <div>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-[16px] font-medium leading-snug">
                Дисциплина и анти-отвлечения
              </h3>
              <span className="font-mono-meta text-[12px] font-medium" style={{ color: 'var(--pf-success)' }}>
                {stats.discipline.cleanPercent}% чистых
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2.5 text-center">
              <div
                className="rounded-[10px] border p-3"
                style={{
                  borderColor: 'var(--pf-hairline)',
                  backgroundColor: 'var(--pf-bg)',
                }}
              >
                <div
                  className="text-[24px] font-medium leading-none tabular-nums"
                  style={{ color: 'var(--pf-success)' }}
                >
                  {stats.discipline.resistedCount}
                </div>
                <div className="mt-1.5 text-[12px]" style={{ color: 'var(--pf-text-secondary)' }}>Отбито</div>
              </div>

              <div
                className="rounded-[10px] border p-3"
                style={{
                  borderColor: 'var(--pf-hairline)',
                  backgroundColor: 'var(--pf-bg)',
                }}
              >
                <div
                  className="text-[24px] font-medium leading-none tabular-nums"
                  style={{ color: 'var(--pf-warning)' }}
                >
                  {stats.discipline.snoozedCount}
                </div>
                <div className="mt-1.5 text-[12px]" style={{ color: 'var(--pf-text-secondary)' }}>Отложено</div>
              </div>

              <div
                className="rounded-[10px] border p-3"
                style={{
                  borderColor: 'var(--pf-hairline)',
                  backgroundColor: 'var(--pf-bg)',
                }}
              >
                <div
                  className="text-[24px] font-medium leading-none tabular-nums"
                  style={{ color: 'var(--pf-danger)' }}
                >
                  {stats.discipline.brokenCount}
                </div>
                <div className="mt-1.5 text-[12px]" style={{ color: 'var(--pf-text-secondary)' }}>Сорвано</div>
              </div>
            </div>
          </div>

          <div
            className="font-mono-meta mt-3 border-t pt-3 text-[12px] leading-relaxed"
            style={{ borderColor: 'var(--pf-hairline)', color: 'var(--pf-text-muted)' }}
          >
            Чистых сессий: {stats.discipline.cleanSessionsCount} из{' '}
            {stats.discipline.totalFinishedCount} · Засчитано (≥ 1 мин):{' '}
            {stats.totalCompletedSessions}
          </div>
        </PixelCard>
      </div>

      <SessionExplorerCard sessions={sessions} modes={modes} />

      {mobileScreenTime ? (
        <MobileScreenTimeCard
          snapshot={mobileScreenTime}
          todayFocusSec={stats.todaySec}
        />
      ) : null}

      <HonestMetricsCard
        sessions={sessions}
        distractionEvents={distractionEvents}
        modes={modes}
        settings={settings}
      />

      <DailyWrapUpCard
        sessions={sessions}
        dailyWrapUps={dailyWrapUps}
        onOpenDate={(dateKey) => onOpenDailyWrapUp?.(dateKey)}
      />

      <AiExportCard
        sessions={sessions}
        distractionEvents={distractionEvents}
        modes={modes}
        resolveQueue={resolveQueue ?? []}
        dailyWrapUps={dailyWrapUps}
        settings={settings}
        lastAuditExportAt={lastAuditExportAt}
        lastNotebookExportAt={lastNotebookExportAt}
        onMarkExportTimestamp={controller.markExportTimestamp}
        onSaveFile={controller.saveExportFile}
      />

      <AchievementsGrid achievements={achievements} />

      <SessionJournalCard
        recentSessions={recentSessions}
        onEditSession={(id) => setEditingSessionId(id)}
      />

      {(() => {
        const editingSession = editingSessionId
          ? sessions.find((s) => s.id === editingSessionId) ?? null
          : null;
        const editingMode = editingSession
          ? modes.find((m) => m.id === editingSession.modeId) ?? { name: editingSession.modeName }
          : null;
        return (
          <PixelModal
            open={Boolean(editingSession)}
            size="lg"
            title={editingSession?.isDraft ? 'Заполнить черновик сессии' : 'Редактировать итог сессии'}
            onClose={() => setEditingSessionId(null)}
          >
            {editingSession ? (
              <SessionReviewForm
                mode={editingMode}
                initial={editingSession}
                modeLabel={`${editingSession.modeName} · ${formatDurationRu(editingSession.elapsedSec)}`}
                secondaryLabel={editingSession.isDraft ? 'Оставить черновиком' : 'Отмена'}
                onSave={async (review) => {
                  await controller.updateSessionReview({
                    sessionId: editingSession.id,
                    ...review,
                    isDraft: false,
                  });
                  setEditingSessionId(null);
                }}
                onSaveDraft={async (partial) => {
                  if (editingSession.isDraft) {
                    await controller.updateSessionReview({
                      sessionId: editingSession.id,
                      ...partial,
                      isDraft: true,
                    });
                  }
                  setEditingSessionId(null);
                }}
              />
            ) : null}
          </PixelModal>
        );
      })()}
    </div>
  );
};
