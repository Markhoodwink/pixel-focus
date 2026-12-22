import React from 'react';
import {
  MAX_DAILY_GOAL_MINUTES,
  MIN_DAILY_GOAL_MINUTES,
  normalizeWeekdayGoalMin,
  normalizeWeekendGoalMin,
} from '@pixel-focus/shared';
import { PixelButton } from '../PixelUI';

interface DailyGoalsSettingsCardProps {
  dailyGoalMinutes: number;
  weekdayGoalMin?: number;
  weekendGoalMin?: number;
  onUpdateWeekdayGoal: (minutes: number) => void;
  onUpdateWeekendGoal: (minutes: number) => void;
}

export const DailyGoalsSettingsCard: React.FC<DailyGoalsSettingsCardProps> = ({
  dailyGoalMinutes,
  weekdayGoalMin,
  weekendGoalMin,
  onUpdateWeekdayGoal,
  onUpdateWeekendGoal,
}) => {
  const effectiveWeekday = normalizeWeekdayGoalMin(weekdayGoalMin, dailyGoalMinutes);
  const effectiveWeekend = normalizeWeekendGoalMin(weekendGoalMin);

  return (
    <div className="space-y-4 border-t pt-4" style={{ borderColor: 'var(--pf-hairline)' }}>
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-[14px] font-medium leading-snug">Цель в будни (Пн–Пт)</div>
            <div className="text-[13px]" style={{ color: 'var(--pf-text-muted)' }}>
              Норма фокуса для рабочих дней, серии цели и % выполнения
            </div>
          </div>
          <span className="font-mono-meta text-[14px] font-medium" style={{ color: 'var(--pf-accent)' }}>
            {effectiveWeekday} мин
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="range"
            aria-label="Цель дня в будни в минутах"
            min={MIN_DAILY_GOAL_MINUTES}
            max={MAX_DAILY_GOAL_MINUTES}
            step={15}
            value={effectiveWeekday}
            onChange={(e) => onUpdateWeekdayGoal(Number(e.target.value))}
            className="pf-slider min-w-[160px] flex-1 cursor-pointer"
          />
          {[60, 120, 180, 240].map((preset) => (
            <PixelButton
              key={preset}
              size="xs"
              variant={effectiveWeekday === preset ? 'primary' : 'neutral'}
              onClick={() => onUpdateWeekdayGoal(preset)}
            >
              {preset}м
            </PixelButton>
          ))}
        </div>
      </div>

      <div className="space-y-2 border-t pt-4" style={{ borderColor: 'var(--pf-hairline)' }}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-[14px] font-medium leading-snug">Цель в выходные (Сб–Вс)</div>
            <div className="text-[13px]" style={{ color: 'var(--pf-text-muted)' }}>
              Отдельная норма для субботы и воскресенья (не смешивается с буднями)
            </div>
          </div>
          <span className="font-mono-meta text-[14px] font-medium" style={{ color: 'var(--pf-accent)' }}>
            {effectiveWeekend} мин
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="range"
            aria-label="Цель дня в выходные в минутах"
            min={MIN_DAILY_GOAL_MINUTES}
            max={MAX_DAILY_GOAL_MINUTES}
            step={15}
            value={effectiveWeekend}
            onChange={(e) => onUpdateWeekendGoal(Number(e.target.value))}
            className="pf-slider min-w-[160px] flex-1 cursor-pointer"
          />
          {[180, 240, 300, 360].map((preset) => (
            <PixelButton
              key={preset}
              size="xs"
              variant={effectiveWeekend === preset ? 'primary' : 'neutral'}
              onClick={() => onUpdateWeekendGoal(preset)}
            >
              {preset}м
            </PixelButton>
          ))}
        </div>
      </div>
    </div>
  );
};
