import React from 'react';
import {
  normalizeDailyWrapUpEnabled,
  normalizeDailyWrapUpTime,
} from '@pixel-focus/shared';
import { PixelButton, PixelCard, PixelToggle } from '../PixelUI';

interface DailyWrapUpSettingsCardProps {
  dailyWrapUpEnabled?: boolean;
  dailyWrapUpTime?: string;
  onUpdateEnabled: (enabled: boolean) => void;
  onUpdateTime: (timeHHmm: string) => void;
}

export const DailyWrapUpSettingsCard: React.FC<DailyWrapUpSettingsCardProps> = ({
  dailyWrapUpEnabled,
  dailyWrapUpTime,
  onUpdateEnabled,
  onUpdateTime,
}) => {
  const enabled = normalizeDailyWrapUpEnabled(dailyWrapUpEnabled);
  const time = normalizeDailyWrapUpTime(dailyWrapUpTime);

  return (
    <PixelCard alt className="space-y-3 p-5">
      <div>
        <h3 className="text-[16px] font-medium leading-snug">Итоги дня</h3>
        <p className="mt-0.5 text-[13px] leading-relaxed" style={{ color: 'var(--pf-text-muted)' }}>
          Спокойное вечернее напоминание о коротком итоге дня — пропускается, если итоги уже записаны на ПК или Android, и откладывается во время активного фокуса
        </p>
      </div>

      <PixelToggle
        checked={enabled}
        onChange={onUpdateEnabled}
        label="Напоминание об итогах дня"
        description="Одно уведомление в день по локальному времени"
      />

      <div
        className="flex flex-wrap items-center justify-between gap-3 border-t pt-3"
        style={{ borderColor: 'var(--pf-hairline)' }}
      >
        <div>
          <label htmlFor="daily-wrapup-time" className="block text-[14px] font-medium">
            Время напоминания
          </label>
          <span className="text-[12px]" style={{ color: 'var(--pf-text-muted)' }}>
            По умолчанию 21:30
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(['21:00', '21:30', '22:00'] as const).map((preset) => (
            <PixelButton
              key={preset}
              size="xs"
              variant={time === preset ? 'primary' : 'neutral'}
              onClick={() => onUpdateTime(preset)}
            >
              {preset}
            </PixelButton>
          ))}
          <input
            id="daily-wrapup-time"
            type="time"
            aria-label="Время напоминания"
            value={time}
            disabled={!enabled}
            onChange={(e) => {
              if (e.target.value) onUpdateTime(e.target.value);
            }}
            className="glass-input font-mono-meta h-8 px-2.5 text-[13px] tabular-nums"
          />
        </div>
      </div>
    </PixelCard>
  );
};
