import React from 'react';

interface SnowflakeSpec {
  leftPct: number;
  size: number;
  opacity: number;
  durationSec: number;
  delaySec: number;
  driftPx: number;
  rotDeg: number;
  kind: 'dot' | 'star';
}

const MAIN_SNOWFLAKES: ReadonlyArray<SnowflakeSpec> = [
  { leftPct: 4, size: 3, opacity: 0.34, durationSec: 16, delaySec: -3, driftPx: 14, rotDeg: 0, kind: 'dot' },
  { leftPct: 11, size: 11, opacity: 0.26, durationSec: 21, delaySec: -11, driftPx: -12, rotDeg: 180, kind: 'star' },
  { leftPct: 17, size: 2.5, opacity: 0.30, durationSec: 15, delaySec: -7, driftPx: 10, rotDeg: 0, kind: 'dot' },
  { leftPct: 24, size: 13, opacity: 0.22, durationSec: 24, delaySec: -15, driftPx: 18, rotDeg: -160, kind: 'star' },
  { leftPct: 31, size: 3.5, opacity: 0.38, durationSec: 18, delaySec: -5, driftPx: -14, rotDeg: 0, kind: 'dot' },
  { leftPct: 38, size: 2, opacity: 0.28, durationSec: 14, delaySec: -9, driftPx: 8, rotDeg: 0, kind: 'dot' },
  { leftPct: 45, size: 12, opacity: 0.24, durationSec: 22, delaySec: -2, driftPx: 16, rotDeg: 210, kind: 'star' },
  { leftPct: 52, size: 3, opacity: 0.40, durationSec: 17, delaySec: -12, driftPx: -10, rotDeg: 0, kind: 'dot' },
  { leftPct: 59, size: 2.5, opacity: 0.30, durationSec: 16, delaySec: -4, driftPx: 12, rotDeg: 0, kind: 'dot' },
  { leftPct: 66, size: 14, opacity: 0.20, durationSec: 23, delaySec: -17, driftPx: -16, rotDeg: 170, kind: 'star' },
  { leftPct: 72, size: 3, opacity: 0.35, durationSec: 19, delaySec: -8, driftPx: 14, rotDeg: 0, kind: 'dot' },
  { leftPct: 78, size: 2, opacity: 0.26, durationSec: 14, delaySec: -1, driftPx: -8, rotDeg: 0, kind: 'dot' },
  { leftPct: 84, size: 11, opacity: 0.28, durationSec: 20, delaySec: -13, driftPx: 12, rotDeg: -190, kind: 'star' },
  { leftPct: 89, size: 3.5, opacity: 0.32, durationSec: 17, delaySec: -6, driftPx: -12, rotDeg: 0, kind: 'dot' },
  { leftPct: 94, size: 2.5, opacity: 0.36, durationSec: 15, delaySec: -10, driftPx: 10, rotDeg: 0, kind: 'dot' },
  { leftPct: 97, size: 10, opacity: 0.22, durationSec: 22, delaySec: -16, driftPx: -10, rotDeg: 150, kind: 'star' },
];

const POPOVER_SNOWFLAKES: ReadonlyArray<SnowflakeSpec> = [
  { leftPct: 7, size: 2.5, opacity: 0.30, durationSec: 15, delaySec: -4, driftPx: 10, rotDeg: 0, kind: 'dot' },
  { leftPct: 16, size: 10, opacity: 0.24, durationSec: 20, delaySec: -10, driftPx: -8, rotDeg: 160, kind: 'star' },
  { leftPct: 28, size: 2, opacity: 0.28, durationSec: 14, delaySec: -6, driftPx: 8, rotDeg: 0, kind: 'dot' },
  { leftPct: 39, size: 3, opacity: 0.36, durationSec: 17, delaySec: -12, driftPx: -10, rotDeg: 0, kind: 'dot' },
  { leftPct: 51, size: 11, opacity: 0.22, durationSec: 22, delaySec: -2, driftPx: 12, rotDeg: -150, kind: 'star' },
  { leftPct: 63, size: 2.5, opacity: 0.32, durationSec: 16, delaySec: -8, driftPx: -8, rotDeg: 0, kind: 'dot' },
  { leftPct: 74, size: 3, opacity: 0.38, durationSec: 18, delaySec: -14, driftPx: 10, rotDeg: 0, kind: 'dot' },
  { leftPct: 83, size: 10, opacity: 0.24, durationSec: 21, delaySec: -5, driftPx: -10, rotDeg: 180, kind: 'star' },
  { leftPct: 91, size: 2, opacity: 0.28, durationSec: 14, delaySec: -9, driftPx: 6, rotDeg: 0, kind: 'dot' },
  { leftPct: 96, size: 2.5, opacity: 0.34, durationSec: 16, delaySec: -3, driftPx: -6, rotDeg: 0, kind: 'dot' },
];

const GeometricSnowflake: React.FC<{ size: number }> = ({ size }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 16 16"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.2"
    strokeLinecap="round"
    aria-hidden="true"
  >
    <line x1="8" y1="1.5" x2="8" y2="14.5" />
    <line x1="2.37" y1="4.75" x2="13.63" y2="11.25" />
    <line x1="13.63" y1="4.75" x2="2.37" y2="11.25" />
    <polyline points="6.6,3.4 8,4.6 9.4,3.4" />
    <polyline points="6.6,12.6 8,11.4 9.4,12.6" />
  </svg>
);

export const WinterSnowfallOverlay: React.FC<{
  enabled: boolean;
  variant?: 'main' | 'popover';
}> = ({ enabled, variant = 'main' }) => {
  if (!enabled) {
    return null;
  }
  const flakes = variant === 'popover' ? POPOVER_SNOWFLAKES : MAIN_SNOWFLAKES;
  const positionClass = variant === 'popover' ? 'absolute' : 'fixed';

  return (
    <div
      data-testid="winter-snowfall"
      aria-hidden="true"
      className={`${positionClass} pointer-events-none inset-0 z-[5] overflow-hidden`}
    >
      {flakes.map((flake, idx) => (
        <span
          key={idx}
          className="pf-snowflake"
          style={
            {
              left: `${flake.leftPct}%`,
              opacity: flake.opacity,
              color: 'var(--pf-snow-flake)',
              animationDuration: `${flake.durationSec}s`,
              animationDelay: `${flake.delaySec}s`,
              '--pf-snow-drift': `${flake.driftPx}px`,
              '--pf-snow-rot': `${flake.rotDeg}deg`,
            } as React.CSSProperties
          }
        >
          {flake.kind === 'dot' ? (
            <span
              className="block rounded-full"
              style={{
                width: `${flake.size}px`,
                height: `${flake.size}px`,
                backgroundColor: 'currentColor',
              }}
            />
          ) : (
            <GeometricSnowflake size={flake.size} />
          )}
        </span>
      ))}
    </div>
  );
};

export const WinterTimerSnowCap: React.FC<{ enabled: boolean }> = ({ enabled }) => {
  if (!enabled) {
    return null;
  }
  return (
    <g data-testid="winter-timer-snow-cap" pointerEvents="none">
      <path
        d="M 68 17 C 81 9, 98 3, 120 3 C 142 3, 159 9, 172 17 C 169 20, 161 20, 154 17 C 147 14, 141 12, 134 14 C 127 16, 121 15, 114 13 C 107 11, 100 13, 93 16 C 86 19, 77 19, 68 17 Z"
        fill="var(--pf-snow-fill)"
        stroke="var(--pf-snow-edge)"
        strokeWidth="1"
        strokeLinejoin="round"
      />
      <path
        d="M 79 13 C 92 7, 105 4.5, 120 4.5 C 134 4.5, 147 7, 160 12.5"
        fill="none"
        stroke="var(--pf-snow-highlight)"
        strokeWidth="1.2"
        strokeLinecap="round"
        opacity="0.85"
      />
    </g>
  );
};

export const WinterCardSnowRim: React.FC<{ enabled: boolean; compact?: boolean }> = ({
  enabled,
  compact = false,
}) => {
  if (!enabled) {
    return null;
  }
  const heightPx = compact ? 6 : 8;
  return (
    <svg
      data-testid="winter-card-snow-rim"
      viewBox="0 0 400 10"
      preserveAspectRatio="none"
      aria-hidden="true"
      className="pointer-events-none absolute left-0 right-0 top-0 z-20 w-full"
      style={{ height: `${heightPx}px` }}
    >
      <path
        d="M 0 0 L 400 0 L 400 3.5 C 372 7, 344 2, 314 5.5 C 284 8.5, 252 3, 222 5 C 192 7, 162 2.5, 132 5.5 C 102 8, 70 2, 40 5 C 22 6.8, 10 4, 0 3.5 Z"
        fill="var(--pf-snow-fill)"
        opacity="0.92"
      />
      <path
        d="M 0 3.5 C 10 4, 22 6.8, 40 5 C 70 2, 102 8, 132 5.5 C 162 2.5, 192 7, 222 5 C 252 3, 284 8.5, 314 5.5 C 344 2, 372 7, 400 3.5"
        fill="none"
        stroke="var(--pf-snow-edge)"
        strokeWidth="1"
      />
    </svg>
  );
};

export const WinterBottomDrift: React.FC<{ enabled: boolean; compact?: boolean }> = ({
  enabled,
  compact = false,
}) => {
  if (!enabled) {
    return null;
  }
  const heightPx = compact ? 6 : 10;
  return (
    <svg
      data-testid="winter-bottom-drift"
      viewBox="0 0 600 14"
      preserveAspectRatio="none"
      aria-hidden="true"
      className={`${compact ? 'absolute' : 'fixed'} pointer-events-none bottom-0 left-0 right-0 z-[6] w-full`}
      style={{ height: `${heightPx}px` }}
    >
      <path
        d="M 0 14 L 0 9 C 55 4, 115 11, 178 7 C 242 3, 305 11, 372 6 C 438 2, 510 10, 600 7 L 600 14 Z"
        fill="var(--pf-snow-fill)"
        opacity="0.82"
      />
      <path
        d="M 0 9 C 55 4, 115 11, 178 7 C 242 3, 305 11, 372 6 C 438 2, 510 10, 600 7"
        fill="none"
        stroke="var(--pf-snow-edge)"
        strokeWidth="1"
      />
    </svg>
  );
};

const GARLAND_DOT_COLORS = ['#e63946', '#e9c46a', '#52b788'] as const;
const GARLAND_DOT_COUNT = 26;

export const WinterTitlebarGarland: React.FC<{ enabled: boolean }> = ({ enabled }) => {
  if (!enabled) {
    return null;
  }
  return (
    <div
      data-testid="winter-titlebar-garland"
      aria-hidden="true"
      className="pointer-events-none absolute left-0 right-0 top-0 h-[5px] overflow-hidden"
    >
      <div
        className="absolute left-0 right-0 top-[1px] h-[1px]"
        style={{ backgroundColor: 'var(--pf-garland-line)', opacity: 0.72 }}
      />
      <div className="flex h-full items-start justify-around px-3 pt-[1px]">
        {Array.from({ length: GARLAND_DOT_COUNT }, (_, idx) => (
          <span
            key={idx}
            className="block h-[3px] w-[3px] shrink-0 rounded-full"
            style={{
              backgroundColor: GARLAND_DOT_COLORS[idx % GARLAND_DOT_COLORS.length],
              opacity: 0.82,
            }}
          />
        ))}
      </div>
    </div>
  );
};
