import React, { useId } from 'react';

interface GlassCircularTimerProps {
  clockText: string;
  progress: number;
  isRunning: boolean;
  isPaused: boolean;
  isCompleted?: boolean;
  subtitle: string;
  modeLabel?: string;
  heatTierLabel?: string;
  size?: 'lg' | 'sm';
}

const TICKS = Array.from({ length: 60 }, (_, idx) => idx);

export const GlassCircularTimer: React.FC<GlassCircularTimerProps> = ({
  clockText,
  progress,
  isRunning,
  isPaused,
  isCompleted = false,
  subtitle,
  modeLabel,
  heatTierLabel,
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

  const statusText = isCompleted
    ? 'Завершено'
    : isRunning
      ? heatTierLabel
        ? `В потоке · ${heatTierLabel}`
        : 'В потоке'
      : isPaused
        ? 'На паузе'
        : 'Готов к фокусу';

  return (
    <div className={`flex flex-col items-center justify-center ${isLarge ? 'my-2 sm:my-3' : 'my-1'}`}>
      <div className={`relative flex items-center justify-center ${boxSizeClass}`}>
        {/* Ambient radial halo aura behind SVG dial */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-2 rounded-full transition-all duration-500"
          style={{
            background: isCompleted
              ? 'radial-gradient(circle, rgba(0, 240, 255, 0.24) 0%, transparent 72%)'
              : isRunning
                ? 'radial-gradient(circle, rgba(255, 158, 0, 0.28) 0%, rgba(255, 107, 0, 0.08) 54%, transparent 74%)'
                : isPaused
                  ? 'radial-gradient(circle, rgba(255, 158, 0, 0.14) 0%, transparent 72%)'
                  : 'radial-gradient(circle, rgba(255, 158, 0, 0.10) 0%, transparent 72%)',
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
              {isCompleted ? (
                <>
                  <stop offset="0%" stopColor="var(--pf-success, #38bdf8)" />
                  <stop offset="100%" stopColor="var(--pf-ring-end, #00f0ff)" />
                </>
              ) : (
                <>
                  <stop offset="0%" stopColor="var(--pf-ring-start, #fbbf24)" />
                  <stop offset="52%" stopColor="var(--pf-accent, #ff9e00)" />
                  <stop offset="100%" stopColor="var(--pf-ring-end, #ff5500)" />
                </>
              )}
            </linearGradient>

            <filter id={glowId} x="-25%" y="-25%" width="150%" height="150%">
              <feDropShadow
                dx="0"
                dy="0"
                stdDeviation={isRunning || isCompleted ? '4.2' : '2.2'}
                floodColor={isCompleted ? '#00f0ff' : '#ff8c00'}
                floodOpacity={isRunning || isCompleted ? '0.65' : '0.32'}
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
              fill="var(--pf-accent-text, #fff7d6)"
              stroke="var(--pf-ring-start, #fbbf24)"
              strokeWidth="2"
              filter={`url(#${glowId})`}
            />
          ) : null}
        </svg>

        {/* Center text stack */}
        <div className="pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center px-6 text-center">
          {modeLabel && isLarge ? (
            <span
              className="mb-1 max-w-[138px] truncate rounded-full border px-2.5 py-0.5 text-[11px] font-semibold"
              style={{
                backgroundColor: 'var(--pf-glass-inset-bg)',
                borderColor: 'var(--pf-glass-border)',
                color: 'var(--pf-text-muted)',
              }}
            >
              {modeLabel}
            </span>
          ) : null}

          <div
            className={`font-digits font-bold leading-none tracking-tight ${
              isLarge ? 'text-[34px] min-[500px]:text-[40px]' : 'text-[24px]'
            }`}
            style={{ color: 'var(--pf-text)' }}
          >
            {clockText}
          </div>

          <span
            className={`font-semibold leading-tight ${isLarge ? 'mt-2 text-[12px]' : 'mt-1 text-[11px]'}`}
            style={{
              color: isCompleted
                ? 'var(--pf-success)'
                : isRunning
                  ? 'var(--pf-accent)'
                  : 'var(--pf-text-muted)',
            }}
          >
            {statusText}
          </span>
        </div>
      </div>

      {subtitle ? (
        <div
          className={`text-center font-medium ${isLarge ? 'mt-2.5 text-[13px]' : 'mt-1.5 text-[12px]'}`}
          style={{ color: 'var(--pf-text-muted)' }}
        >
          {subtitle}
        </div>
      ) : null}
    </div>
  );
};
