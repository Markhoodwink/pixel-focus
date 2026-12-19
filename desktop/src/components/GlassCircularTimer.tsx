import React from 'react';
import { SessionPhase } from '@pixel-focus/shared';
import { WinterTimerSnowCap } from './winter/WinterAtmosphere';

interface GlassCircularTimerProps {
  clockText: string;
  progress: number;
  isRunning: boolean;
  isPaused: boolean;
  isCompleted?: boolean;
  isOvertime?: boolean;
  isStandaloneBreak?: boolean;
  winterDecorActive?: boolean;
  phase?: SessionPhase;
  roundBadge?: string;
  cycleGoal?: string;
  subtitle: string;
  modeLabel?: string;
  size?: 'lg' | 'sm';
}

const TICKS = Array.from({ length: 60 }, (_, idx) => idx);

export const GlassCircularTimer: React.FC<GlassCircularTimerProps> = ({
  clockText,
  progress,
  isRunning,
  isPaused,
  isCompleted = false,
  isOvertime = false,
  isStandaloneBreak = false,
  winterDecorActive = false,
  phase = 'focus',
  roundBadge,
  cycleGoal,
  subtitle,
  modeLabel,
  size = 'lg',
}) => {
  const clamped = Math.max(0, Math.min(1, progress));
  const cx = 120;
  const cy = 120;
  const radius = 98;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - clamped);
  const tipAngleRad = (-90 + clamped * 360) * (Math.PI / 180);
  const tipX = cx + Math.cos(tipAngleRad) * radius;
  const tipY = cy + Math.sin(tipAngleRad) * radius;

  const isLarge = size === 'lg';
  const boxSizeClass = isLarge ? 'h-[232px] w-[232px]' : 'h-[144px] w-[144px]';

  const isBreakPhase = phase === 'break' || phase === 'awaiting_next_focus';
  const isAwaitingBreak = phase === 'awaiting_break';
  const isFocusOvertime = isOvertime && phase === 'focus';

  const strokeColor =
    isCompleted || isAwaitingBreak || isBreakPhase
      ? 'var(--pf-success)'
      : isFocusOvertime
        ? 'var(--pf-warning)'
        : 'var(--pf-accent)';

  const statusText = isCompleted || isAwaitingBreak
    ? 'Раунд завершён'
    : phase === 'break'
      ? isStandaloneBreak
        ? isPaused
          ? 'Пауза отдыха'
          : 'Свободный отдых'
        : isPaused
          ? 'Пауза перерыва'
          : 'Перерыв'
      : phase === 'awaiting_next_focus'
        ? 'Отдых завершён'
        : isFocusOvertime
          ? isPaused
            ? 'Пауза · Доп. время'
            : 'Доп. время'
          : isRunning
            ? 'В потоке'
            : isPaused
              ? 'На паузе'
              : 'Готов к фокусу';

  return (
    <div className={`flex flex-col items-center justify-center ${isLarge ? 'my-2' : 'my-0'}`}>
      <div className={`relative flex items-center justify-center ${boxSizeClass}`}>
        {/* Clean inner dial face */}
        <div
          className="absolute rounded-full border"
          style={{
            inset: isLarge ? '24px' : '16px',
            backgroundColor: 'var(--pf-bg)',
            borderColor: 'var(--pf-hairline)',
          }}
        />

        <svg
          viewBox="0 0 240 240"
          className="relative z-10 h-full w-full overflow-visible"
          aria-hidden="true"
        >
          {/* Outer hairline ring */}
          <circle
            cx={cx}
            cy={cy}
            r={116}
            fill="none"
            stroke="var(--pf-hairline)"
            strokeWidth="1"
          />

          {/* 60 crisp minute dial ticks */}
          {TICKS.map((idx) => {
            const isMajor = idx % 5 === 0;
            const angle = (idx * 6 - 90) * (Math.PI / 180);
            const rOuter = 114;
            const rInner = isMajor ? 105.5 : 109.5;
            return (
              <line
                key={idx}
                x1={cx + Math.cos(angle) * rInner}
                y1={cy + Math.sin(angle) * rInner}
                x2={cx + Math.cos(angle) * rOuter}
                y2={cy + Math.sin(angle) * rOuter}
                stroke={isMajor ? 'var(--pf-glass-tick-major)' : 'var(--pf-glass-tick-minor)'}
                strokeWidth={isMajor ? '1.5' : '1'}
                strokeLinecap="round"
              />
            );
          })}

          {/* Track ring */}
          <circle
            cx={cx}
            cy={cy}
            r={radius}
            fill="none"
            stroke="var(--pf-glass-ring-track)"
            strokeWidth={isLarge ? '5' : '6'}
          />

          {/* Crisp solid progress arc */}
          <circle
            cx={cx}
            cy={cy}
            r={radius}
            fill="none"
            stroke={strokeColor}
            strokeWidth={isLarge ? '5' : '6'}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            opacity={isPaused ? 0.55 : isRunning || isCompleted ? 1 : 0.72}
            transform={`rotate(-90 ${cx} ${cy})`}
            style={{ transition: 'stroke-dashoffset 320ms var(--pf-ease), opacity 180ms var(--pf-ease)' }}
          />

          {/* Precision indicator dot at arc tip when active */}
          {isRunning && clamped > 0.02 ? (
            <circle
              cx={tipX}
              cy={tipY}
              r={isLarge ? '3.5' : '4'}
              fill="var(--pf-bg)"
              stroke={strokeColor}
              strokeWidth="2.2"
            />
          ) : null}

          <WinterTimerSnowCap enabled={winterDecorActive} />
        </svg>

        {/* Center text stack */}
        <div className="pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center px-6 text-center">
          {(roundBadge || (modeLabel && isLarge)) ? (
            <span
              className="font-mono-meta mb-1 max-w-[164px] truncate text-[11px] font-medium"
              style={{
                color: isFocusOvertime ? 'var(--pf-warning)' : 'var(--pf-text-muted)',
              }}
            >
              {roundBadge ?? modeLabel}
            </span>
          ) : null}

          <div
            className={`font-digits font-medium leading-none tracking-[-0.03em] ${
              isLarge ? 'text-[44px]' : 'text-[26px]'
            }`}
            style={{ color: 'var(--pf-text)' }}
          >
            {clockText}
          </div>

          <span
            className={`font-medium leading-tight ${isLarge ? 'mt-2 text-[12px]' : 'mt-1 text-[11px]'}`}
            style={{
              color:
                isCompleted || isAwaitingBreak || isBreakPhase
                  ? 'var(--pf-success)'
                  : isFocusOvertime
                    ? 'var(--pf-warning)'
                    : isRunning
                      ? 'var(--pf-accent)'
                      : 'var(--pf-text-muted)',
            }}
          >
            {statusText}
          </span>
        </div>
      </div>

      {cycleGoal ? (
        <div
          className={`flex max-w-full items-center gap-1.5 truncate text-center font-medium ${
            isLarge ? 'mt-2 text-[13px]' : 'mt-1 text-[11px]'
          }`}
          style={{ color: 'var(--pf-text-secondary)' }}
          title={cycleGoal}
        >
          <span
            className="inline-block h-1.5 w-1.5 shrink-0 rounded-full"
            style={{ backgroundColor: 'var(--pf-accent)' }}
            aria-hidden="true"
          />
          <span className="truncate">Цель: {cycleGoal}</span>
        </div>
      ) : null}

      {subtitle ? (
        <div
          className={`text-center font-normal ${isLarge ? 'mt-1.5 text-[13px]' : 'mt-1 text-[11px]'}`}
          style={{ color: 'var(--pf-text-muted)' }}
        >
          {subtitle}
        </div>
      ) : null}
    </div>
  );
};
