import React from 'react';
import { FocusStatsSummary, SyncConnectionStatus } from '@pixel-focus/shared';
import { formatDurationRu, pluralizeRu } from '../../utils/formatters';
import { PixelBadge, PixelCard } from '../PixelUI';

interface FocusKpiStripProps {
  stats: FocusStatsSummary;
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
          <span
            className="flex h-6 w-6 items-center justify-center rounded-lg border"
            style={{
              backgroundColor: 'var(--pf-glass-inset-bg)',
              borderColor: 'var(--pf-glass-border)',
              color: 'var(--pf-accent)',
            }}
            aria-hidden="true"
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="9" />
              <polyline points="12 7 12 12 15 14" />
            </svg>
          </span>
        </div>
        <div className="text-[20px] font-bold leading-tight tabular-nums">
          {formatDurationRu(stats.todaySec)}
        </div>
        <div className="text-[12px] font-medium tabular-nums" style={{ color: 'var(--pf-text-muted)' }}>
          {todaySessionsCount} {sessionWord}
        </div>
      </PixelCard>

      <PixelCard alt className="bento-card-interactive flex flex-col justify-between gap-1.5 p-3.5">
        <div className="flex items-center justify-between gap-1.5">
          <span className="text-[12px] font-semibold" style={{ color: 'var(--pf-text-muted)' }}>
            Серия дней
          </span>
          <PixelBadge tone={stats.currentStreakDays > 0 ? 'accent' : 'neutral'}>
            Огонь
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
            Режим работы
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
