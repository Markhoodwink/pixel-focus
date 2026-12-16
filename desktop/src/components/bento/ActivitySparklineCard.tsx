import React, { useId } from 'react';
import { DailyBarPoint } from '@pixel-focus/shared';
import { formatShortDurationRu } from '../../utils/formatters';
import { PixelCard } from '../PixelUI';

interface ActivitySparklineCardProps {
  dailyBars: DailyBarPoint[];
  last7DaysSec: number;
}

function buildSmoothPath(points: Array<{ x: number; y: number }>): string {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  let d = `M ${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`;
  for (let i = 0; i < points.length - 1; i += 1) {
    const p0 = points[i];
    const p1 = points[i + 1];
    const cx = ((p0.x + p1.x) / 2).toFixed(2);
    d += ` C ${cx} ${p0.y.toFixed(2)}, ${cx} ${p1.y.toFixed(2)}, ${p1.x.toFixed(2)} ${p1.y.toFixed(2)}`;
  }
  return d;
}

export const ActivitySparklineCard: React.FC<ActivitySparklineCardProps> = ({
  dailyBars,
  last7DaysSec,
}) => {
  const uid = useId().replace(/:/g, '');
  const areaGradId = `pf-spark-area-${uid}`;
  const days = dailyBars.slice(-7);
  const maxSec = Math.max(1, ...days.map((d) => d.totalSec));
  const hasData = days.some((d) => d.totalSec > 0);

  const w = 180;
  const h = 54;
  const padX = 8;
  const topY = 8;
  const baseY = 46;
  const spanX = w - padX * 2;

  const coords = days.map((bar, idx) => {
    const x = days.length > 1 ? padX + (idx / (days.length - 1)) * spanX : w / 2;
    const ratio = hasData ? bar.totalSec / maxSec : 0;
    const y = baseY - ratio * (baseY - topY);
    return { x, y, label: bar.label, totalSec: bar.totalSec };
  });

  const linePath = buildSmoothPath(coords);
  const areaPath =
    coords.length > 0
      ? `${linePath} L ${coords[coords.length - 1].x.toFixed(2)} ${baseY} L ${coords[0].x.toFixed(2)} ${baseY} Z`
      : '';

  const lastPoint = coords[coords.length - 1];
  const totalLabel = last7DaysSec > 0 ? formatShortDurationRu(last7DaysSec) : '0 мин';

  return (
    <PixelCard alt className="flex flex-col justify-between gap-2 p-3.5">
      <div className="flex items-center justify-between gap-1.5">
        <span className="truncate text-[12px] font-semibold" style={{ color: 'var(--pf-text-muted)' }}>
          Активность (7 дн.)
        </span>
        <span className="shrink-0 text-[13px] font-bold tabular-nums" style={{ color: 'var(--pf-text)' }}>
          {totalLabel}
        </span>
      </div>

      <svg viewBox={`0 0 ${w} ${h}`} className="h-[54px] w-full overflow-visible" aria-hidden="true">
        <defs>
          <linearGradient id={areaGradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--pf-spark-stroke, #ff9e00)" stopOpacity="0.40" />
            <stop offset="100%" stopColor="var(--pf-ring-end, #ff6b00)" stopOpacity="0.02" />
          </linearGradient>
        </defs>

        {/* Subtle baseline grid */}
        <line x1={padX} y1={18} x2={w - padX} y2={18} stroke="var(--pf-glass-tick-minor)" strokeWidth="1" />
        <line x1={padX} y1={32} x2={w - padX} y2={32} stroke="var(--pf-glass-tick-minor)" strokeWidth="1" />
        <line x1={padX} y1={baseY} x2={w - padX} y2={baseY} stroke="var(--pf-glass-border)" strokeWidth="1" />

        {areaPath ? <path d={areaPath} fill={`url(#${areaGradId})`} /> : null}
        {linePath ? (
          <path
            d={linePath}
            fill="none"
            stroke={hasData ? 'var(--pf-spark-stroke, #ff9e00)' : 'var(--pf-glass-tick-major)'}
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ) : null}

        {lastPoint ? (
          <>
            <circle
              cx={lastPoint.x}
              cy={lastPoint.y}
              r="5.5"
              fill={hasData ? 'rgba(255, 158, 0, 0.28)' : 'rgba(148, 163, 184, 0.18)'}
            />
            <circle
              cx={lastPoint.x}
              cy={lastPoint.y}
              r="3"
              fill={hasData ? 'var(--pf-spark-stroke, #ff9e00)' : 'var(--pf-text-muted)'}
            />
          </>
        ) : null}
      </svg>

      <div className="flex items-center justify-between px-0.5 text-[10px] font-semibold" style={{ color: 'var(--pf-text-muted)' }}>
        {days.map((bar) => (
          <span key={bar.dateKey}>{bar.label}</span>
        ))}
      </div>
    </PixelCard>
  );
};
