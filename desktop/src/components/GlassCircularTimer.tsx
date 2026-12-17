import React, { useId } from 'react';
import { SessionPhase } from '@pixel-focus/shared';

interface GlassCircularTimerProps {
  clockText: string;
  progress: number;
  isRunning: boolean;
  isPaused: boolean;
  isCompleted?: boolean;
  isOvertime?: boolean;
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
  phase = 'focus',
  roundBadge,
  cycleGoal,
  subtitle,
  modeLabel,
  size = 'lg',
}) => {
  const uid = useId().replace(/:/g, '');
  const gradId = `pf-ring-grad-${uid}`;
  const glowId = `pf-ring-glow-${uid}`;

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
  const boxSizeClass = isLarge
    ? 'h-[212px] w-[212px] min-[500px]:h-[228px] min-[500px]:w-[228px]'
    : 'h-[146px] w-[146px]';

  const isBreakPhase = phase === 'break' || phase === 'awaiting_next_focus';
  const isAwaitingBreak = phase === 'awaiting_break';
  const isFocusOvertime = isOvertime && phase === 'focus';

  const statusText = isCompleted || isAwaitingBreak
    ? 'Раунд завершён'
    : phase === 'break'
      ? isPaused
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
    <div className={`flex flex-col items-center justify-center ${isLarge ? 'my-2 sm:my-2.5' : 'my-0.5'}`}>
      <div className={`relative flex items-center justify-center ${boxSizeClass}`}>
        {/* Ambient radial halo aura behind SVG dial */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-2 rounded-full transition-all duration-500"
          style={{
            background: isCompleted || isAwaitingBreak
              ? 'radial-gradient(circle, rgba(82, 183, 136, 0.26) 0%, transparent 72%)'
              : isBreakPhase
                ? 'radial-gradient(circle, rgba(82, 183, 136, 0.22) 0%, rgba(168, 218, 220, 0.10) 54%, transparent 74%)'
                : isRunning
                  ? 'radial-gradient(circle, rgba(var(--pf-accent-rgb), 0.28) 0%, rgba(var(--pf-accent-rgb), 0.08) 54%, transparent 74%)'
                  : isPaused
                    ? 'radial-gradient(circle, rgba(var(--pf-accent-rgb), 0.14) 0%, transparent 72%)'
                    : 'radial-gradient(circle, rgba(var(--pf-accent-rgb), 0.10) 0%, transparent 72%)',
            filter: 'blur(12px)',
          }}
        />

        {/* Inner frosted dial disc */}
        <div
          className="absolute rounded-full border"
          style={{
            inset: isLarge ? '22px' : '15px',
            background: 'var(--pf-glass-ring-inner)',
            borderColor: 'var(--pf-glass-border)',
            boxShadow:
              'inset 0 1px 0 var(--pf-glass-specular), 0 8px 24px rgba(0, 0, 0, 0.20)',
          }}
        />

        <svg
          viewBox="0 0 240 240"
          className="relative z-10 h-full w-full overflow-visible"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
              {isCompleted || isAwaitingBreak ? (
                <>
                  <stop offset="0%" stopColor="var(--pf-success)" />
                  <stop offset="100%" stopColor="var(--pf-accent-2)" />
                </>
              ) : isBreakPhase ? (
                <>
                  <stop offset="0%" stopColor="var(--pf-accent-2)" />
                  <stop offset="100%" stopColor="var(--pf-success)" />
                </>
              ) : (
                <>
                  <stop offset="0%" stopColor="var(--pf-ring-start)" />
                  <stop offset="52%" stopColor="var(--pf-accent)" />
                  <stop offset="100%" stopColor="var(--pf-ring-end)" />
                </>
              )}
            </linearGradient>

            <filter id={glowId} x="-25%" y="-25%" width="150%" height="150%">
              <feDropShadow
                dx="0"
                dy="0"
                stdDeviation={isRunning || isCompleted || isAwaitingBreak ? '4.2' : '2.2'}
                floodColor={
                  isCompleted || isAwaitingBreak
                    ? 'var(--pf-success)'
                    : isBreakPhase
                      ? 'var(--pf-accent-2)'
                      : 'var(--pf-accent)'
                }
                floodOpacity={isRunning || isCompleted || isAwaitingBreak ? '0.65' : '0.32'}
              />
            </filter>
          </defs>

          {/* 60 crisp dial tick marks */}
          {TICKS.map((idx) => {
            const isMajor = idx % 5 === 0;
            const angle = (idx * 6 - 90) * (Math.PI / 180);
            const rOuter = 113;
            const rInner = isMajor ? 105 : 108.5;
            return (
              <line
                key={idx}
                x1={cx + Math.cos(angle) * rInner}
                y1={cy + Math.sin(angle) * rInner}
                x2={cx + Math.cos(angle) * rOuter}
                y2={cy + Math.sin(angle) * rOuter}
                stroke={isMajor ? 'var(--pf-glass-tick-major)' : 'var(--pf-glass-tick-minor)'}
                strokeWidth={isMajor ? '1.8' : '1.1'}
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
            strokeWidth={isLarge ? '9' : '10'}
          />

          {/* Glowing progress arc */}
          <circle
            cx={cx}
            cy={cy}
            r={radius}
            fill="none"
            stroke={`url(#${gradId})`}
            strokeWidth={isLarge ? '9' : '10'}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            opacity={isPaused ? 0.68 : isRunning || isCompleted ? 1 : 0.78}
            transform={`rotate(-90 ${cx} ${cy})`}
            filter={`url(#${glowId})`}
            style={{ transition: 'stroke-dashoffset 320ms ease, opacity 200ms ease' }}
          />

          {/* Luminous tip orb when running */}
          {isRunning && clamped > 0.02 ? (
            <circle
              cx={tipX}
              cy={tipY}
              r={isLarge ? '5.5' : '6'}
              fill="var(--pf-accent-text)"
              stroke={isBreakPhase ? 'var(--pf-accent-2)' : 'var(--pf-ring-start)'}
              strokeWidth="2"
              filter={`url(#${glowId})`}
            />
          ) : null}
        </svg>

        {/* Center text stack */}
        <div className="pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center px-6 text-center">
          {(roundBadge || (modeLabel && isLarge)) ? (
            <span
              className="mb-1 max-w-[164px] truncate rounded-full border px-2.5 py-0.5 text-[11px] font-semibold"
              style={{
                backgroundColor: isFocusOvertime
                  ? 'var(--pf-glass-chip-active-bg)'
                  : 'var(--pf-glass-inset-bg)',
                borderColor: isFocusOvertime
                  ? 'var(--pf-glass-chip-active-border)'
                  : 'var(--pf-glass-border)',
                color: isFocusOvertime
                  ? 'var(--pf-glass-chip-active-text)'
                  : 'var(--pf-text-muted)',
              }}
            >
              {roundBadge ?? modeLabel}
            </span>
          ) : null}

          <div
            className={`font-digits font-bold leading-none tracking-tight ${
              isLarge ? 'text-[34px] min-[500px]:text-[40px]' : 'text-[23px]'
            }`}
            style={{ color: 'var(--pf-text)' }}
          >
            {clockText}
          </div>

          <span
            className={`font-semibold leading-tight ${isLarge ? 'mt-2 text-[12px]' : 'mt-1 text-[11px]'}`}
            style={{
              color: isCompleted || isAwaitingBreak
                ? 'var(--pf-success)'
                : isBreakPhase
                  ? 'var(--pf-accent-2)'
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
          className={`max-w-full truncate rounded-full border px-3 py-0.5 text-center font-semibold ${
            isLarge ? 'mt-2 text-[12px]' : 'mt-1 text-[11px]'
          }`}
          style={{
            backgroundColor: 'var(--pf-glass-inset-bg)',
            borderColor: 'var(--pf-glass-border)',
            color: 'var(--pf-text)',
          }}
          title={cycleGoal}
        >
          Цель: {cycleGoal}
        </div>
      ) : null}

      {subtitle ? (
        <div
          className={`text-center font-medium ${isLarge ? 'mt-2 text-[13px]' : 'mt-1 text-[11px]'}`}
          style={{ color: 'var(--pf-text-muted)' }}
        >
          {subtitle}
        </div>
      ) : null}
    </div>
  );
};
