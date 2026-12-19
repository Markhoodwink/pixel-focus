import React, { useId } from 'react';

interface SnowflakeSpec {
  leftPct: number;
  size: number;
  opacity: number;
  durationSec: number;
  delaySec: number;
  driftPx: number;
  rotDeg: number;
  kind: 'dot' | 'crystal';
}

const MAIN_SNOWFLAKES: ReadonlyArray<SnowflakeSpec> = [
  { leftPct: 3, size: 15, opacity: 0.46, durationSec: 22, delaySec: -5, driftPx: 18, rotDeg: 180, kind: 'crystal' },
  { leftPct: 7, size: 2.5, opacity: 0.34, durationSec: 15, delaySec: -2, driftPx: -10, rotDeg: 0, kind: 'dot' },
  { leftPct: 12, size: 3.5, opacity: 0.44, durationSec: 17, delaySec: -9, driftPx: 14, rotDeg: 0, kind: 'dot' },
  { leftPct: 17, size: 19, opacity: 0.56, durationSec: 26, delaySec: -14, driftPx: -20, rotDeg: -165, kind: 'crystal' },
  { leftPct: 22, size: 2, opacity: 0.28, durationSec: 13, delaySec: -7, driftPx: 8, rotDeg: 0, kind: 'dot' },
  { leftPct: 27, size: 13, opacity: 0.40, durationSec: 20, delaySec: -11, driftPx: 16, rotDeg: 150, kind: 'crystal' },
  { leftPct: 32, size: 3, opacity: 0.48, durationSec: 16, delaySec: -4, driftPx: -12, rotDeg: 0, kind: 'dot' },
  { leftPct: 37, size: 2.5, opacity: 0.32, durationSec: 14, delaySec: -12, driftPx: 10, rotDeg: 0, kind: 'dot' },
  { leftPct: 42, size: 16, opacity: 0.50, durationSec: 24, delaySec: -3, driftPx: -16, rotDeg: 210, kind: 'crystal' },
  { leftPct: 47, size: 4, opacity: 0.52, durationSec: 19, delaySec: -8, driftPx: 12, rotDeg: 0, kind: 'dot' },
  { leftPct: 52, size: 2, opacity: 0.30, durationSec: 14, delaySec: -1, driftPx: -8, rotDeg: 0, kind: 'dot' },
  { leftPct: 57, size: 18, opacity: 0.62, durationSec: 27, delaySec: -17, driftPx: 22, rotDeg: -190, kind: 'crystal' },
  { leftPct: 62, size: 3, opacity: 0.42, durationSec: 16, delaySec: -6, driftPx: -14, rotDeg: 0, kind: 'dot' },
  { leftPct: 67, size: 12, opacity: 0.38, durationSec: 21, delaySec: -13, driftPx: 14, rotDeg: 170, kind: 'crystal' },
  { leftPct: 72, size: 3.5, opacity: 0.50, durationSec: 18, delaySec: -10, driftPx: -10, rotDeg: 0, kind: 'dot' },
  { leftPct: 77, size: 2.5, opacity: 0.35, durationSec: 15, delaySec: -4, driftPx: 12, rotDeg: 0, kind: 'dot' },
  { leftPct: 81, size: 20, opacity: 0.64, durationSec: 28, delaySec: -19, driftPx: -18, rotDeg: 160, kind: 'crystal' },
  { leftPct: 85, size: 2, opacity: 0.28, durationSec: 13, delaySec: -7, driftPx: 8, rotDeg: 0, kind: 'dot' },
  { leftPct: 89, size: 14, opacity: 0.48, durationSec: 23, delaySec: -15, driftPx: 16, rotDeg: -175, kind: 'crystal' },
  { leftPct: 92, size: 3.5, opacity: 0.44, durationSec: 17, delaySec: -3, driftPx: -12, rotDeg: 0, kind: 'dot' },
  { leftPct: 95, size: 2.5, opacity: 0.36, durationSec: 15, delaySec: -11, driftPx: 10, rotDeg: 0, kind: 'dot' },
  { leftPct: 97, size: 13, opacity: 0.42, durationSec: 22, delaySec: -8, driftPx: -12, rotDeg: 195, kind: 'crystal' },
];

const POPOVER_SNOWFLAKES: ReadonlyArray<SnowflakeSpec> = [
  { leftPct: 5, size: 13, opacity: 0.44, durationSec: 20, delaySec: -4, driftPx: 12, rotDeg: 165, kind: 'crystal' },
  { leftPct: 13, size: 2.5, opacity: 0.34, durationSec: 15, delaySec: -9, driftPx: -8, rotDeg: 0, kind: 'dot' },
  { leftPct: 21, size: 3.5, opacity: 0.46, durationSec: 17, delaySec: -2, driftPx: 10, rotDeg: 0, kind: 'dot' },
  { leftPct: 29, size: 16, opacity: 0.54, durationSec: 24, delaySec: -13, driftPx: -14, rotDeg: -170, kind: 'crystal' },
  { leftPct: 37, size: 2, opacity: 0.28, durationSec: 14, delaySec: -6, driftPx: 8, rotDeg: 0, kind: 'dot' },
  { leftPct: 46, size: 3, opacity: 0.42, durationSec: 16, delaySec: -11, driftPx: -10, rotDeg: 0, kind: 'dot' },
  { leftPct: 54, size: 14, opacity: 0.48, durationSec: 22, delaySec: -3, driftPx: 14, rotDeg: 185, kind: 'crystal' },
  { leftPct: 62, size: 2.5, opacity: 0.36, durationSec: 15, delaySec: -8, driftPx: -8, rotDeg: 0, kind: 'dot' },
  { leftPct: 70, size: 3.5, opacity: 0.48, durationSec: 18, delaySec: -14, driftPx: 10, rotDeg: 0, kind: 'dot' },
  { leftPct: 78, size: 17, opacity: 0.58, durationSec: 25, delaySec: -7, driftPx: -12, rotDeg: -160, kind: 'crystal' },
  { leftPct: 85, size: 2, opacity: 0.30, durationSec: 13, delaySec: -5, driftPx: 6, rotDeg: 0, kind: 'dot' },
  { leftPct: 90, size: 12, opacity: 0.40, durationSec: 21, delaySec: -12, driftPx: -10, rotDeg: 175, kind: 'crystal' },
  { leftPct: 94, size: 3, opacity: 0.44, durationSec: 16, delaySec: -1, driftPx: 8, rotDeg: 0, kind: 'dot' },
  { leftPct: 97, size: 2.5, opacity: 0.34, durationSec: 15, delaySec: -10, driftPx: -6, rotDeg: 0, kind: 'dot' },
];

const CRYSTAL_ANGLES = [0, 60, 120, 180, 240, 300] as const;

const CrystallineSnowflake: React.FC<{ size: number }> = ({ size }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.15"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <polygon points="12,9.2 14.4,10.6 14.4,13.4 12,14.8 9.6,13.4 9.6,10.6" opacity="0.72" />
    {CRYSTAL_ANGLES.map((deg) => (
      <g key={deg} transform={`rotate(${deg} 12 12)`}>
        <line x1="12" y1="12" x2="12" y2="2" />
        <polyline points="9.8,4.6 12,6.4 14.2,4.6" />
        <polyline points="10.4,7.6 12,8.9 13.6,7.6" opacity="0.82" />
      </g>
    ))}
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
            <CrystallineSnowflake size={flake.size} />
          )}
        </span>
      ))}
    </div>
  );
};

export const WinterTimerSnowCap: React.FC<{ enabled: boolean }> = ({ enabled }) => {
  const uid = useId().replace(/:/g, '');
  if (!enabled) {
    return null;
  }
  const gradId = `pf-timer-snow-${uid}`;
  const shadowFilterId = `pf-timer-snow-sh-${uid}`;
  const frostGradA = `pf-timer-frost-a-${uid}`;
  const frostGradB = `pf-timer-frost-b-${uid}`;

  return (
    <g data-testid="winter-timer-snow-cap" pointerEvents="none">
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--pf-snow-top)" />
          <stop offset="56%" stopColor="var(--pf-snow-mid)" />
          <stop offset="100%" stopColor="var(--pf-snow-shade)" />
        </linearGradient>
        <filter id={shadowFilterId} x="-10%" y="-20%" width="120%" height="160%">
          <feGaussianBlur stdDeviation="1.6" />
        </filter>
        <linearGradient id={frostGradA} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="var(--pf-frost-color)" stopOpacity="0.34" />
          <stop offset="100%" stopColor="var(--pf-frost-color)" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={frostGradB} x1="1" y1="1" x2="0" y2="0">
          <stop offset="0%" stopColor="var(--pf-frost-color)" stopOpacity="0.30" />
          <stop offset="100%" stopColor="var(--pf-frost-color)" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* Subtle hoarfrost wisps along inner dial rim (~1:30-2:30 and ~7:30-8:30) */}
      <g opacity="0.88">
        <path
          d="M 183 58 C 194 69, 202 83, 205 98 C 201 93, 198 86, 193 79 C 195 85, 196 90, 196 95 C 192 86, 187 77, 180 68 C 183 73, 184 77, 184 81 C 179 74, 175 68, 170 63 C 175 61, 179 60, 183 58 Z"
          fill={`url(#${frostGradA})`}
        />
        <path
          d="M 55 182 C 44 171, 36 157, 33 142 C 37 148, 41 155, 45 162 C 43 156, 42 151, 42 146 C 46 155, 51 164, 58 173 C 55 168, 54 164, 54 160 C 59 167, 63 172, 68 177 C 63 179, 59 180, 55 182 Z"
          fill={`url(#${frostGradB})`}
        />
      </g>

      {/* Soft cast shadow underneath the snow cap */}
      <path
        d="M 32 51 C 46 31, 68 17, 94 11 C 107 8, 133 8, 146 11 C 172 17, 194 31, 208 51 C 203 55, 195 52, 187 44 C 174 31, 158 23, 141 19 C 127 16, 113 16, 99 19 C 82 23, 66 31, 53 44 C 45 52, 37 55, 32 51 Z"
        fill="var(--pf-snow-shadow)"
        filter={`url(#${shadowFilterId})`}
      />

      {/* Wide sculpted 3D snow cap hugging upper arc (~10:30 to ~1:30) */}
      <path
        d="M 30 48 C 43 27, 64 13, 88 6 C 99 2.5, 108 0, 120 0 C 132 0, 142 3, 152 6 C 176 13, 197 27, 210 48 C 207 52, 199 50, 192 43 C 184 35, 174 28, 162 23 C 154 20, 147 21, 140 19 C 133 17, 127 14, 120 15 C 113 16, 106 19, 98 18 C 90 17, 83 20, 74 24 C 63 29, 55 36, 48 43 C 41 50, 33 52, 30 48 Z"
        fill={`url(#${gradId})`}
        stroke="var(--pf-snow-outline)"
        strokeWidth="0.9"
        strokeLinejoin="round"
      />

      {/* Crisp bright top snow crest highlight */}
      <path
        d="M 48 31 C 62 18, 79 9, 98 5 C 109 2.6, 129 2.6, 142 5 C 161 9, 178 18, 192 31"
        fill="none"
        stroke="var(--pf-snow-top)"
        strokeWidth="1.4"
        strokeLinecap="round"
        opacity="0.92"
      />
    </g>
  );
};

export const WinterCardSnowRim: React.FC<{ enabled: boolean; compact?: boolean }> = ({
  enabled,
  compact = false,
}) => {
  const uid = useId().replace(/:/g, '');
  if (!enabled) {
    return null;
  }
  const gradId = `pf-card-snow-${uid}`;
  const heightPx = compact ? 11 : 14;

  return (
    <div
      data-testid="winter-card-snow-rim"
      aria-hidden="true"
      className="pointer-events-none absolute -left-[1px] -right-[1px] -top-[4px] z-20 overflow-visible"
      style={{ height: `${heightPx}px` }}
    >
      {/* Subtle corner frost wisps */}
      <span
        className="pointer-events-none absolute left-1 top-[5px] h-4 w-12 rounded-br-full"
        style={{
          background:
            'radial-gradient(ellipse at top left, var(--pf-frost-color) 0%, transparent 72%)',
          opacity: 0.18,
        }}
      />
      <span
        className="pointer-events-none absolute right-1 top-[5px] h-4 w-12 rounded-bl-full"
        style={{
          background:
            'radial-gradient(ellipse at top right, var(--pf-frost-color) 0%, transparent 72%)',
          opacity: 0.18,
        }}
      />

      <svg
        viewBox="0 0 400 18"
        preserveAspectRatio="none"
        className="h-full w-full overflow-visible"
      >
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--pf-snow-top)" />
            <stop offset="58%" stopColor="var(--pf-snow-mid)" />
            <stop offset="100%" stopColor="var(--pf-snow-shade)" />
          </linearGradient>
        </defs>

        {/* Cast shadow onto the card header below */}
        <path
          d="M 4 9 C 24 13, 46 8, 72 12 C 102 16, 134 9, 168 12.5 C 204 16, 236 9.5, 272 13 C 306 16, 338 9, 368 12.5 C 382 14, 392 11, 396 9 L 396 12 C 370 16.5, 336 12, 304 16.5 C 270 14, 236 17, 200 15.5 C 166 13.5, 134 17, 100 16 C 68 13, 38 16, 4 12 Z"
          fill="var(--pf-snow-shadow)"
          opacity="0.72"
        />

        {/* Sculpted full-width rolling snow drift hugging rounded top corners */}
        <path
          d="M 2 10 C 4 4, 10 2, 22 2.5 C 44 3.5, 64 0.5, 92 1.8 C 122 3.2, 148 0.8, 182 2.2 C 216 3.5, 246 0.4, 280 2 C 312 3.4, 344 1, 376 2.5 C 390 3, 396 4.5, 398 10 C 388 12.5, 376 9.5, 362 11.5 C 344 14, 326 8.5, 304 11 C 280 13.8, 256 8.8, 232 11.2 C 206 13.8, 182 9, 156 11.5 C 130 14, 104 8.5, 78 11 C 54 13.2, 32 9, 16 11 C 9 11.8, 4 11.5, 2 10 Z"
          fill={`url(#${gradId})`}
          stroke="var(--pf-snow-outline)"
          strokeWidth="0.85"
          strokeLinejoin="round"
        />

        {/* Top snow-white crest highlight */}
        <path
          d="M 14 4 C 42 4, 66 2, 94 3 C 124 4, 152 2, 184 3.2 C 218 4.2, 248 1.8, 282 3.1 C 314 4.2, 346 2.2, 384 4"
          fill="none"
          stroke="var(--pf-snow-top)"
          strokeWidth="1.2"
          strokeLinecap="round"
          opacity="0.92"
        />
      </svg>
    </div>
  );
};

export const WinterBottomDrift: React.FC<{ enabled: boolean; compact?: boolean }> = ({
  enabled,
  compact = false,
}) => {
  const uid = useId().replace(/:/g, '');
  if (!enabled) {
    return null;
  }
  const gradId = `pf-bottom-bank-${uid}`;
  const heightPx = compact ? 9 : 13;

  return (
    <svg
      data-testid="winter-bottom-drift"
      viewBox="0 0 600 20"
      preserveAspectRatio="none"
      aria-hidden="true"
      className={`${compact ? 'absolute' : 'fixed'} pointer-events-none bottom-0 left-0 right-0 z-20 w-full`}
      style={{ height: `${heightPx}px` }}
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--pf-snow-top)" />
          <stop offset="52%" stopColor="var(--pf-snow-mid)" />
          <stop offset="100%" stopColor="var(--pf-snow-bank-base)" />
        </linearGradient>
      </defs>

      {/* Soft back drift layer for depth */}
      <path
        d="M 0 20 L 0 11 C 68 4, 134 12, 212 6 C 292 1, 362 11, 444 5 C 512 1, 560 9, 600 6 L 600 20 Z"
        fill="var(--pf-snow-mid)"
        opacity="0.46"
      />

      {/* Sculpted foreground snow bank */}
      <path
        d="M 0 20 L 0 10 C 52 3, 108 13, 174 8 C 240 3, 304 14, 374 7 C 444 1, 514 12, 600 8 L 600 20 Z"
        fill={`url(#${gradId})`}
      />

      {/* Bright top snow crest */}
      <path
        d="M 0 10 C 52 3, 108 13, 174 8 C 240 3, 304 14, 374 7 C 444 1, 514 12, 600 8"
        fill="none"
        stroke="var(--pf-snow-outline)"
        strokeWidth="1"
      />
    </svg>
  );
};

export const WinterTitlebarGarland: React.FC<{ enabled: boolean }> = ({ enabled }) => {
  if (!enabled) {
    return null;
  }
  return (
    <div
      data-testid="winter-titlebar-garland"
      aria-hidden="true"
      className="pointer-events-none absolute left-0 right-0 top-0 h-[2px] overflow-hidden"
    >
      <div
        className="h-full w-full"
        style={{
          background:
            'linear-gradient(90deg, transparent 0%, var(--pf-frost-line) 22%, var(--pf-frost-line) 78%, transparent 100%)',
        }}
      />
    </div>
  );
};
