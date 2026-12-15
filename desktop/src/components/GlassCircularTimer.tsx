import React from 'react';

interface GlassCircularTimerProps {
  clockText: string;
  progress: number;
  isRunning: boolean;
  isPaused: boolean;
  isCompleted?: boolean;
  subtitle: string;
  modeLabel?: string;
}

export const GlassCircularTimer: React.FC<GlassCircularTimerProps> = ({
  clockText,
  progress,
  isRunning,
  isPaused,
  isCompleted = false,
  subtitle,
  modeLabel,
}) => {
  const clamped = Math.max(0, Math.min(1, progress));
  const angle = Math.round(clamped * 360);

  const ringBackground = isCompleted
    ? `conic-gradient(from -90deg, #00f0ff 0deg, #38bdf8 ${angle}deg, rgba(255, 255, 255, 0.08) ${angle}deg)`
    : isRunning
      ? `conic-gradient(from -90deg, #ff9e00 0deg, #ff6b00 ${angle}deg, rgba(255, 255, 255, 0.08) ${angle}deg)`
      : isPaused
        ? `conic-gradient(from -90deg, rgba(255, 158, 0, 0.55) 0deg, rgba(255, 107, 0, 0.45) ${angle}deg, rgba(255, 255, 255, 0.07) ${angle}deg)`
        : `conic-gradient(from -90deg, rgba(255, 158, 0, 0.42) 0deg, rgba(255, 255, 255, 0.08) 360deg)`;

  const outerGlow = isCompleted
    ? '0 0 36px rgba(0, 240, 255, 0.28), inset 0 0 24px rgba(0, 240, 255, 0.12)'
    : isRunning
      ? '0 0 40px rgba(255, 158, 0, 0.28), inset 0 0 24px rgba(255, 107, 0, 0.14)'
      : '0 10px 30px rgba(0, 0, 0, 0.32)';

  return (
    <div className="my-3 flex flex-col items-center justify-center sm:my-4">
      <div
        className="timer-circle h-[196px] w-[196px] p-[6px] min-[500px]:h-[220px] min-[500px]:w-[220px]"
        style={{
          background: ringBackground,
          boxShadow: outerGlow,
        }}
      >
        <div
          className="flex h-full w-full flex-col items-center justify-center rounded-full px-4 text-center"
          style={{
            background:
              'radial-gradient(circle at 50% 35%, rgba(23, 34, 77, 0.88) 0%, rgba(10, 15, 36, 0.96) 82%)',
            border: '1px solid rgba(255, 255, 255, 0.08)',
          }}
        >
          {modeLabel ? (
            <span
              className="mb-1 max-w-[140px] truncate text-[12px] font-medium"
              style={{ color: 'var(--pf-text-muted)' }}
            >
              {modeLabel}
            </span>
          ) : null}
          <div className="font-digits text-[36px] font-bold leading-none tracking-tight text-white min-[500px]:text-[42px]">
            {clockText}
          </div>
          <span
            className="mt-2 text-[12px] font-medium leading-tight"
            style={{
              color: isCompleted
                ? '#00f0ff'
                : isRunning
                  ? '#fff2cc'
                  : 'var(--pf-text-muted)',
            }}
          >
            {isCompleted
              ? 'Завершено'
              : isRunning
                ? 'В потоке'
                : isPaused
                  ? 'На паузе'
                  : 'Готов'}
          </span>
        </div>
      </div>

      <div
        className="mt-3 text-center text-[13px] font-medium"
        style={{ color: 'var(--pf-text-muted)' }}
      >
        {subtitle}
      </div>
    </div>
  );
};
