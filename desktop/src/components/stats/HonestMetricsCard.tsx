import React, { useMemo, useState } from 'react';
import {
  computeHonestAnalytics,
  DistractionEvent,
  FocusMode,
  FocusSession,
  HonestGoalSettings,
  MIN_HONEST_SAMPLE_SIZE,
  toLocalDateKey,
} from '@pixel-focus/shared';
import { formatDurationRu } from '../../utils/formatters';
import { PixelBadge, PixelCard } from '../PixelUI';

interface HonestMetricsCardProps {
  sessions: FocusSession[];
  distractionEvents: DistractionEvent[];
  modes: FocusMode[];
  settings: HonestGoalSettings;
}

type WindowDays = 7 | 30;

function addDays(base: Date, delta: number): Date {
  return new Date(base.getFullYear(), base.getMonth(), base.getDate() + delta);
}

export const HonestMetricsCard: React.FC<HonestMetricsCardProps> = ({
  sessions,
  distractionEvents,
  modes,
  settings,
}) => {
  const [windowDays, setWindowDays] = useState<WindowDays>(7);

  const metrics = useMemo(() => {
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const fromDateKey = toLocalDateKey(addDays(todayStart, -(windowDays - 1)));
    const toDateKey = toLocalDateKey(todayStart);
    return computeHonestAnalytics({
      sessions,
      distractionEvents,
      modes,
      settings,
      fromDateKey,
      toDateKey,
      now,
    });
  }, [sessions, distractionEvents, modes, settings, windowDays]);

  const peakBucket = metrics.peakTimeBucketId
    ? metrics.timeOfDayBuckets.find((b) => b.id === metrics.peakTimeBucketId) ?? null
    : null;

  return (
    <PixelCard alt className="space-y-4 p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-[16px] font-medium leading-snug">Фактические показатели</h3>
          <p className="mt-0.5 text-[13px]" style={{ color: 'var(--pf-text-muted)' }}>
            Незавершённый сегодня исключён из % цели и средних · пики только при n≥{MIN_HONEST_SAMPLE_SIZE}
          </p>
        </div>
        <div className="pf-glass-segmented">
          {([7, 30] as const).map((days) => (
            <button
              key={days}
              type="button"
              onClick={() => setWindowDays(days)}
              className={`pf-glass-segmented-btn ${
                windowDays === days ? 'pf-glass-segmented-btn-active' : ''
              }`}
            >
              {days} дней
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-2.5 min-[540px]:grid-cols-2 min-[900px]:grid-cols-4">
        <div
          className="rounded-[10px] border p-3"
          style={{ borderColor: 'var(--pf-hairline)', backgroundColor: 'var(--pf-bg)' }}
        >
          <div className="text-[12px]" style={{ color: 'var(--pf-text-muted)' }}>
            Будни (цель {metrics.weekdayGoalMin} мин)
          </div>
          <div className="mt-1 text-[18px] font-medium tabular-nums">
            {metrics.completedDays.weekdayAvgMin !== null
              ? `ср. ${metrics.completedDays.weekdayAvgMin} мин/дн`
              : '—'}
          </div>
          <div className="font-mono-meta mt-0.5 text-[11px]" style={{ color: 'var(--pf-text-muted)' }}>
            n={metrics.completedDays.weekdayDaysCount} заверш. дн
          </div>
        </div>

        <div
          className="rounded-[10px] border p-3"
          style={{ borderColor: 'var(--pf-hairline)', backgroundColor: 'var(--pf-bg)' }}
        >
          <div className="text-[12px]" style={{ color: 'var(--pf-text-muted)' }}>
            Выходные (цель {metrics.weekendGoalMin} мин)
          </div>
          <div className="mt-1 text-[18px] font-medium tabular-nums">
            {metrics.completedDays.weekendAvgMin !== null
              ? `ср. ${metrics.completedDays.weekendAvgMin} мин/дн`
              : '—'}
          </div>
          <div className="font-mono-meta mt-0.5 text-[11px]" style={{ color: 'var(--pf-text-muted)' }}>
            n={metrics.completedDays.weekendDaysCount} заверш. дн
          </div>
        </div>

        <div
          className="rounded-[10px] border p-3"
          style={{ borderColor: 'var(--pf-hairline)', backgroundColor: 'var(--pf-bg)' }}
        >
          <div className="text-[12px]" style={{ color: 'var(--pf-text-muted)' }}>
            Выполнение цели
          </div>
          <div className="mt-1 text-[18px] font-medium tabular-nums">
            {metrics.completedDays.goalCompletionPercent !== null
              ? `${metrics.completedDays.goalCompletionPercent}%`
              : '—'}
          </div>
          <div className="font-mono-meta mt-0.5 text-[11px]" style={{ color: 'var(--pf-text-muted)' }}>
            {metrics.completedDays.daysMetGoal}/{metrics.completedDays.totalCompletedDays} заверш. дн
          </div>
        </div>

        <div
          className="rounded-[10px] border p-3"
          style={{ borderColor: 'var(--pf-hairline)', backgroundColor: 'var(--pf-bg)' }}
        >
          <div className="text-[12px]" style={{ color: 'var(--pf-text-muted)' }}>
            Серии (двойной учёт)
          </div>
          <div className="mt-1 text-[16px] font-medium tabular-nums">
            Акт.: {metrics.streaks.activityStreakDays} · Цель: {metrics.streaks.goalStreakDays} дн
          </div>
          <div className="font-mono-meta mt-0.5 text-[11px]" style={{ color: 'var(--pf-text-muted)' }}>
            ≥30м · рекорд {metrics.streaks.bestActivityStreakDays}/{metrics.streaks.bestGoalStreakDays}
          </div>
        </div>
      </div>

      {/* Work type split + physics review share */}
      <div
        className="space-y-2 rounded-[10px] border p-3.5"
        style={{ borderColor: 'var(--pf-hairline)', backgroundColor: 'var(--pf-bg)' }}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 text-[13px]">
          <span className="font-medium">Структура нагрузки</span>
          <span className="font-mono-meta text-[12px]" style={{ color: 'var(--pf-text-muted)' }}>
            Отработка ошибок от физики:{' '}
            {metrics.physics.physicsReviewSharePercent !== null
              ? `${metrics.physics.physicsReviewSharePercent}%`
              : '—'}
          </span>
        </div>
        <div className="grid grid-cols-1 gap-2 min-[520px]:grid-cols-3 text-[13px]">
          <div className="flex items-center justify-between gap-2">
            <span style={{ color: 'var(--pf-text-secondary)' }}>Активно</span>
            <span className="font-mono-meta">
              {formatDurationRu(metrics.workType.activeSec)} ({metrics.workType.activePercent}%)
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span style={{ color: 'var(--pf-text-secondary)' }}>Разбор / ошибки</span>
            <span className="font-mono-meta">
              {formatDurationRu(metrics.workType.reviewSec)} ({metrics.workType.reviewPercent}%)
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span style={{ color: 'var(--pf-text-secondary)' }}>Пассив / вебы</span>
            <span className="font-mono-meta">
              {formatDurationRu(metrics.workType.passiveSec)} ({metrics.workType.passivePercent}%)
            </span>
          </div>
        </div>
      </div>

      {/* Time-of-day table */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2 text-[13px]">
          <span className="font-medium">Время суток (без фоновой музыки)</span>
          {peakBucket ? (
            <PixelBadge tone="secondary">
              Пик (n={peakBucket.sessionCount}): {peakBucket.label}
            </PixelBadge>
          ) : (
            <span className="font-mono-meta text-[12px]" style={{ color: 'var(--pf-text-muted)' }}>
              Пик: мало данных (нужно n≥{MIN_HONEST_SAMPLE_SIZE})
            </span>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-[12px]">
            <thead>
              <tr
                className="border-b"
                style={{ borderColor: 'var(--pf-hairline)', color: 'var(--pf-text-muted)' }}
              >
                <th className="py-1.5 pr-3 font-medium">Интервал</th>
                <th className="py-1.5 px-2 text-right font-medium">Мин</th>
                <th className="py-1.5 px-2 text-right font-medium">n</th>
                <th className="py-1.5 px-2 text-right font-medium">Ср. чистая</th>
                <th className="py-1.5 px-2 text-right font-medium">Качество (n)</th>
                <th className="py-1.5 pl-2 text-right font-medium">Отвл./ч</th>
              </tr>
            </thead>
            <tbody>
              {metrics.timeOfDayBuckets.map((b) => {
                const isPeak = b.id === metrics.peakTimeBucketId;
                return (
                  <tr
                    key={b.id}
                    className="border-b last:border-b-0"
                    style={{ borderColor: 'var(--pf-hairline)' }}
                  >
                    <td className="py-1.5 pr-3 font-medium">
                      {b.label}
                      {!b.hasEnoughData && b.sessionCount > 0 ? (
                        <span
                          className="ml-1.5 font-normal"
                          style={{ color: 'var(--pf-text-muted)' }}
                        >
                          (мало данных, n={b.sessionCount})
                        </span>
                      ) : isPeak ? (
                        <span
                          className="ml-1.5 font-normal"
                          style={{ color: 'var(--pf-accent)' }}
                        >
                          · пик
                        </span>
                      ) : null}
                    </td>
                    <td className="font-mono-meta py-1.5 px-2 text-right">{b.totalMinutes}</td>
                    <td className="font-mono-meta py-1.5 px-2 text-right">{b.sessionCount}</td>
                    <td className="font-mono-meta py-1.5 px-2 text-right">
                      {b.avgCleanSessionMin !== null ? `${b.avgCleanSessionMin}м` : '—'}
                    </td>
                    <td className="font-mono-meta py-1.5 px-2 text-right">
                      {b.avgFocusQuality !== null
                        ? `${b.avgFocusQuality.toFixed(1)} (n=${b.qualitySampleCount})`
                        : '—'}
                    </td>
                    <td className="font-mono-meta py-1.5 pl-2 text-right">
                      {b.realDistractionsPerHour !== null
                        ? b.realDistractionsPerHour.toFixed(1)
                        : '—'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {metrics.distractions.excludedMusicCount > 0 ? (
          <div className="font-mono-meta text-[11px]" style={{ color: 'var(--pf-text-muted)' }}>
            Исключено событий фоновой музыки (false_positive_music):{' '}
            {metrics.distractions.excludedMusicCount}
          </div>
        ) : null}
      </div>
    </PixelCard>
  );
};
