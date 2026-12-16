import React from 'react';
import { DailyGoalProgress, FocusStatsSummary, SyncConnectionStatus } from '@pixel-focus/shared';
import { formatDurationRu, pluralizeRu } from '../../utils/formatters';
import { PixelBadge, PixelCard } from '../PixelUI';

interface FocusKpiStripProps {
  stats: FocusStatsSummary;
  dailyGoal: DailyGoalProgress;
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
  todaySessionsCount,
  antiDistractionEnabled,
  isFocusing,
  isPaused,
  syncStatus,
}) => {
  const sessionWord = pluralizeRu(todaySessionsCount, 'сессия', 'сессии', 'сессий');
  const streakWord = pluralizeRu(stats.currentStreakDays, 'день', 'дня', 'дней');

  return (
    <div className="grid grid-cols-2 gap-3 min-[820px]:grid-cols-4">
      <PixelCard alt className="bento-card-interactive flex flex-col justify-between gap-1.5 p-3.5">
        <div className="flex items-center justify-between gap-1.5">
          <span className="text-[12px] font-semibold" style={{ color: 'var(--pf-text-muted)' }}>
            Фокус сегодня
          </span>
          <PixelBadge tone={dailyGoal.todayGoalCompleted ? 'success' : 'accent'}>
            {dailyGoal.todayGoalPercent}%
          </PixelBadge>
        </div>
        <div className="text-[20px] font-bold leading-tight tabular-nums">
          {formatDurationRu(stats.todaySec)}
        </div>
        <div className="space-y-1">
          <div
            className="h-1.5 w-full overflow-hidden rounded-full border"
            style={{
              backgroundColor: 'var(--pf-glass-inset-bg)',
              borderColor: 'var(--pf-glass-border)',
            }}
          >
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{
                width: `${dailyGoal.todayGoalPercent}%`,
                background:
                  'linear-gradient(90deg, var(--pf-ring-start, #fbbf24), var(--pf-ring-end, #ff6b00))',
              }}
            />
          </div>
          <div className="text-[11px] font-medium tabular-nums" style={{ color: 'var(--pf-text-muted)' }}>
            Цель: {dailyGoal.todayMinutes}/{dailyGoal.goalMinutes} мин · {todaySessionsCount} {sessionWord}
          </div>
        </div>
      </PixelCard>

      <PixelCard alt className="bento-card-interactive flex flex-col justify-between gap-1.5 p-3.5">
        <div className="flex items-center justify-between gap-1.5">
          <span className="text-[12px] font-semibold" style={{ color: 'var(--pf-text-muted)' }}>
            Серия дней
          </span>
          <PixelBadge tone={stats.currentStreakDays > 0 ? 'accent' : 'neutral'}>
            {stats.currentStreakDays > 0 ? 'Активна' : 'Старт'}
          </PixelBadge>
        </div>
        <div className="text-[20px] font-bold leading-tight tabular-nums">
          {stats.currentStreakDays} {streakWord}
        </div>
        <div className="text-[12px] font-medium tabular-nums" style={{ color: 'var(--pf-text-muted)' }}>
          Рекорд: {stats.bestStreakDays}
        </div>
      </PixelCard>

      <PixelCard alt className="bento-card-interactive flex flex-col justify-between gap-1.5 p-3.5">
        <div className="flex items-center justify-between gap-1.5">
          <span className="text-[12px] font-semibold" style={{ color: 'var(--pf-text-muted)' }}>
            Щит анти-отвлечения
          </span>
          <span
            className="inline-block h-2 w-2 rounded-full"
            style={{
              backgroundColor: antiDistractionEnabled ? 'var(--pf-success)' : '#64748b',
              boxShadow: antiDistractionEnabled ? '0 0 10px rgba(0, 240, 255, 0.7)' : 'none',
            }}
            aria-hidden="true"
          />
        </div>
        <div className="text-[18px] font-bold leading-tight">
          {!antiDistractionEnabled ? 'Выключен' : isFocusing ? 'Активен' : 'Готов'}
        </div>
        <div className="text-[12px] font-medium tabular-nums" style={{ color: 'var(--pf-text-muted)' }}>
          Отбито: {stats.discipline.resistedCount}
        </div>
      </PixelCard>

      <PixelCard alt className="bento-card-interactive flex flex-col justify-between gap-1.5 p-3.5">
        <div className="flex items-center justify-between gap-1.5">
          <span className="text-[12px] font-semibold" style={{ color: 'var(--pf-text-muted)' }}>
            Режим ПК
          </span>
          <PixelBadge tone={isFocusing ? 'accent' : isPaused ? 'warning' : 'neutral'}>
            {isFocusing ? 'Поток' : isPaused ? 'Пауза' : 'Покой'}
          </PixelBadge>
        </div>
        <div className="text-[18px] font-bold leading-tight">
          {isFocusing ? 'В фокусе' : isPaused ? 'На паузе' : 'Режим покоя'}
        </div>
        <div className="text-[12px] font-medium" style={{ color: 'var(--pf-text-muted)' }}>
          {isFocusing ? SYNC_SHORT[syncStatus] : `0% нагрузки · ${SYNC_SHORT[syncStatus]}`}
        </div>
      </PixelCard>
    </div>
  );
};
