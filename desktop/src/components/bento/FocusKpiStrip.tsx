import React from 'react';
import {
  DailyGoalProgress,
  DualStreaks,
  FocusStatsSummary,
  SyncConnectionStatus,
} from '@pixel-focus/shared';
import { formatDurationRu, pluralizeRu } from '../../utils/formatters';
import { PixelCard } from '../PixelUI';

interface FocusKpiStripProps {
  stats: FocusStatsSummary;
  dailyGoal: DailyGoalProgress;
  dualStreaks: DualStreaks;
  todaySessionsCount: number;
  antiDistractionEnabled: boolean;
  isFocusing: boolean;
  isPaused: boolean;
  syncStatus: SyncConnectionStatus;
}

const SYNC_SHORT: Record<SyncConnectionStatus, string> = {
  connected: 'Синхронизация Live',
  connecting: 'Подключение…',
  disconnected: 'Локальный режим',
  auth_error: 'Ошибка токена',
  error: 'Нет связи с сервером',
};

export const FocusKpiStrip: React.FC<FocusKpiStripProps> = ({
  stats,
  dailyGoal,
  dualStreaks,
  todaySessionsCount,
  antiDistractionEnabled,
  isFocusing,
  isPaused,
  syncStatus,
}) => {
  const sessionWord = pluralizeRu(todaySessionsCount, 'сессия', 'сессии', 'сессий');

  return (
    <div className="grid grid-cols-2 gap-3 min-[820px]:grid-cols-4">
      <PixelCard alt className="bento-card-interactive flex flex-col justify-between gap-2 p-4">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[12px] font-medium" style={{ color: 'var(--pf-text-muted)' }}>
            Фокус сегодня
          </span>
          <span
            className="font-mono-meta text-[12px] font-medium"
            style={{ color: dailyGoal.todayGoalCompleted ? 'var(--pf-success)' : 'var(--pf-accent)' }}
          >
            {dailyGoal.todayGoalPercent}%
          </span>
        </div>
        <div className="text-[22px] font-medium leading-tight tabular-nums">
          {formatDurationRu(stats.todaySec)}
        </div>
        <div className="space-y-1.5">
          <div
            className="h-1 w-full overflow-hidden rounded-full"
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
          <div className="font-mono-meta text-[11px]" style={{ color: 'var(--pf-text-muted)' }}>
            Цель {dailyGoal.todayMinutes}/{dailyGoal.goalMinutes} мин · {todaySessionsCount} {sessionWord}
          </div>
        </div>
      </PixelCard>

      <PixelCard alt className="bento-card-interactive flex flex-col justify-between gap-2 p-4">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[12px] font-medium" style={{ color: 'var(--pf-text-muted)' }}>
            Серия дней
          </span>
          <span
            className="text-[12px] font-medium"
            style={{ color: dualStreaks.activityStreakDays > 0 ? 'var(--pf-accent)' : 'var(--pf-text-muted)' }}
          >
            ≥30м / цель
          </span>
        </div>
        <div className="text-[18px] font-medium leading-tight tabular-nums">
          Активность: {dualStreaks.activityStreakDays} дн · Цель: {dualStreaks.goalStreakDays} дн
        </div>
        <div className="font-mono-meta text-[11px]" style={{ color: 'var(--pf-text-muted)' }}>
          Рекорд: {dualStreaks.bestActivityStreakDays} / {dualStreaks.bestGoalStreakDays}
        </div>
      </PixelCard>

      <PixelCard alt className="bento-card-interactive flex flex-col justify-between gap-2 p-4">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[12px] font-medium" style={{ color: 'var(--pf-text-muted)' }}>
            Щит анти-отвлечения
          </span>
          <span
            className="inline-block h-1.5 w-1.5 rounded-full"
            style={{
              backgroundColor: antiDistractionEnabled ? 'var(--pf-success)' : 'var(--pf-text-muted)',
            }}
            aria-hidden="true"
          />
        </div>
        <div className="text-[20px] font-medium leading-tight">
          {!antiDistractionEnabled ? 'Выключен' : isFocusing ? 'Активен' : 'Готов'}
        </div>
        <div className="font-mono-meta text-[11px]" style={{ color: 'var(--pf-text-muted)' }}>
          Отбито: {stats.discipline.resistedCount}
        </div>
      </PixelCard>

      <PixelCard alt className="bento-card-interactive flex flex-col justify-between gap-2 p-4">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[12px] font-medium" style={{ color: 'var(--pf-text-muted)' }}>
            Режим ПК
          </span>
          <span
            className="text-[12px] font-medium"
            style={{
              color: isFocusing
                ? 'var(--pf-accent)'
                : isPaused
                  ? 'var(--pf-warning)'
                  : 'var(--pf-text-muted)',
            }}
          >
            {isFocusing ? 'Поток' : isPaused ? 'Пауза' : 'Покой'}
          </span>
        </div>
        <div className="text-[20px] font-medium leading-tight">
          {isFocusing ? 'В фокусе' : isPaused ? 'На паузе' : 'Режим покоя'}
        </div>
        <div className="text-[12px]" style={{ color: 'var(--pf-text-muted)' }}>
          {SYNC_SHORT[syncStatus]}
        </div>
      </PixelCard>
    </div>
  );
};
