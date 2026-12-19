import React, { useMemo, useState } from 'react';
import {
  computeSessionExplorerStats,
  ConcreteTimeBucket,
  DEFAULT_SESSION_EXPLORER_FILTER,
  FocusMode,
  FocusSession,
  isExplorerFilterActive,
  SessionExplorerFilter,
  SessionPeriodFilter,
  SessionTimeBucket,
  StudyProtocolId,
} from '@pixel-focus/shared';
import { formatDurationRu, formatShortDurationRu } from '../../utils/formatters';
import { PixelCard } from '../PixelUI';

interface SessionExplorerCardProps {
  sessions: FocusSession[];
  modes: FocusMode[];
}

const TIME_OPTIONS: ReadonlyArray<{ id: SessionTimeBucket; label: string; hint?: string }> = [
  { id: 'all', label: 'Любое' },
  { id: 'morning', label: 'Утро', hint: '05–11' },
  { id: 'afternoon', label: 'День', hint: '12–17' },
  { id: 'evening', label: 'Вечер', hint: '18–22' },
  { id: 'night', label: 'Ночь', hint: '23–04' },
];

const BUCKET_ORDER: ReadonlyArray<{ id: ConcreteTimeBucket; label: string }> = [
  { id: 'morning', label: 'Утро' },
  { id: 'afternoon', label: 'День' },
  { id: 'evening', label: 'Вечер' },
  { id: 'night', label: 'Ночь' },
];

const PERIOD_OPTIONS: ReadonlyArray<{ id: SessionPeriodFilter; label: string }> = [
  { id: 'all', label: 'Всё время' },
  { id: 'today', label: 'Сегодня' },
  { id: '7d', label: '7 дн.' },
  { id: '30d', label: '30 дн.' },
];

const PROTOCOL_OPTIONS: ReadonlyArray<{ id: 'all' | StudyProtocolId; label: string }> = [
  { id: 'all', label: 'Любой протокол' },
  { id: 'pomodoro_25_5', label: '25/5' },
  { id: 'deep_50_10', label: '50/10' },
  { id: 'ultradian_90_20', label: '90/20' },
  { id: 'flowmodoro', label: 'Flowmodoro' },
  { id: 'custom_cycle', label: 'Свой цикл' },
  { id: 'stopwatch', label: 'Секундомер' },
];

export const SessionExplorerCard: React.FC<SessionExplorerCardProps> = ({ sessions, modes }) => {
  const [filter, setFilter] = useState<SessionExplorerFilter>(DEFAULT_SESSION_EXPLORER_FILTER);

  const explorerStats = useMemo(
    () => computeSessionExplorerStats(sessions, filter),
    [sessions, filter],
  );

  const hasActiveFilter = isExplorerFilterActive(filter);

  const chipStyle = (active: boolean): React.CSSProperties => ({
    borderColor: active ? 'var(--pf-glass-chip-active-border)' : 'var(--pf-hairline)',
    backgroundColor: active ? 'var(--pf-glass-chip-active-bg)' : 'var(--pf-bg)',
    color: active ? 'var(--pf-accent)' : 'var(--pf-text-secondary)',
  });

  return (
    <PixelCard alt className="p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-[16px] font-medium leading-snug">Счётчик сессий</h3>
        {hasActiveFilter ? (
          <button
            type="button"
            onClick={() => setFilter(DEFAULT_SESSION_EXPLORER_FILTER)}
            className="rounded-[7px] border px-2.5 py-1 text-[12px] font-medium transition-colors"
            style={{
              borderColor: 'var(--pf-hairline)',
              backgroundColor: 'var(--pf-bg)',
              color: 'var(--pf-text-muted)',
            }}
          >
            Сбросить
          </button>
        ) : null}
      </div>

      {/* Filter Rows */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-[12px]" style={{ color: 'var(--pf-text-muted)' }}>
            Режим:
          </span>
          <button
            type="button"
            onClick={() => setFilter((f) => ({ ...f, modeId: 'all' }))}
            className="rounded-[7px] border px-2.5 py-1 text-[12px] font-medium transition-colors"
            style={chipStyle(filter.modeId === 'all')}
          >
            Все
          </button>
          {modes.map((mode) => (
            <button
              key={mode.id}
              type="button"
              onClick={() => setFilter((f) => ({ ...f, modeId: mode.id }))}
              className="max-w-[160px] truncate rounded-[7px] border px-2.5 py-1 text-[12px] font-medium transition-colors"
              style={chipStyle(filter.modeId === mode.id)}
            >
              {mode.name}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-[12px]" style={{ color: 'var(--pf-text-muted)' }}>
            Время старта:
          </span>
          {TIME_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setFilter((f) => ({ ...f, timeBucket: opt.id }))}
              className="rounded-[7px] border px-2.5 py-1 text-[12px] font-medium transition-colors"
              style={chipStyle(filter.timeBucket === opt.id)}
              title={opt.hint ? `${opt.label} (${opt.hint})` : opt.label}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-[12px]" style={{ color: 'var(--pf-text-muted)' }}>
            Период:
          </span>
          {PERIOD_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setFilter((f) => ({ ...f, period: opt.id }))}
              className="rounded-[7px] border px-2.5 py-1 text-[12px] font-medium transition-colors"
              style={chipStyle(filter.period === opt.id)}
            >
              {opt.label}
            </button>
          ))}

          <span className="mx-1 hidden h-4 w-px sm:inline-block" style={{ backgroundColor: 'var(--pf-hairline)' }} />

          <button
            type="button"
            onClick={() => setFilter((f) => ({ ...f, onlyClean: !f.onlyClean }))}
            className="rounded-[7px] border px-2.5 py-1 text-[12px] font-medium transition-colors"
            style={chipStyle(filter.onlyClean)}
          >
            Только чистые
          </button>
          <button
            type="button"
            onClick={() => setFilter((f) => ({ ...f, onlyWithNote: !f.onlyWithNote }))}
            className="rounded-[7px] border px-2.5 py-1 text-[12px] font-medium transition-colors"
            style={chipStyle(filter.onlyWithNote)}
          >
            С заметкой
          </button>

          <select
            aria-label="Фильтр протокола"
            value={filter.protocol}
            onChange={(e) =>
              setFilter((f) => ({ ...f, protocol: e.target.value as 'all' | StudyProtocolId }))
            }
            className="rounded-[7px] border px-2 py-1 text-[12px] font-medium outline-none"
            style={{
              borderColor: filter.protocol !== 'all' ? 'var(--pf-glass-chip-active-border)' : 'var(--pf-hairline)',
              backgroundColor: 'var(--pf-bg)',
              color: 'var(--pf-text-secondary)',
            }}
          >
            {PROTOCOL_OPTIONS.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Tabular Readout Strip */}
      <div className="mt-4 grid grid-cols-2 gap-2.5 min-[640px]:grid-cols-4">
        {[
          { label: 'Сессий', value: String(explorerStats.count) },
          { label: 'Всего', value: formatDurationRu(explorerStats.totalDurationSec) },
          { label: 'В среднем', value: formatDurationRu(explorerStats.avgDurationSec) },
          { label: 'Чистых', value: explorerStats.count > 0 ? `${explorerStats.cleanRatePct}%` : '—' },
        ].map((item) => (
          <div
            key={item.label}
            className="rounded-[10px] border p-3"
            style={{ borderColor: 'var(--pf-hairline)', backgroundColor: 'var(--pf-bg)' }}
          >
            <div className="text-[11px]" style={{ color: 'var(--pf-text-muted)' }}>
              {item.label}
            </div>
            <div className="mt-1 text-[19px] font-medium leading-tight tabular-nums">
              {item.value}
            </div>
          </div>
        ))}
      </div>

      {/* Interactive Time-of-Day Micro-Breakdown */}
      <div
        className="mt-3 grid grid-cols-2 gap-2 border-t pt-3 min-[560px]:grid-cols-4"
        style={{ borderColor: 'var(--pf-hairline)' }}
      >
        {BUCKET_ORDER.map((b) => {
          const stat = explorerStats.byTimeBucket[b.id];
          const active = filter.timeBucket === b.id;
          return (
            <button
              key={b.id}
              type="button"
              onClick={() =>
                setFilter((f) => ({
                  ...f,
                  timeBucket: f.timeBucket === b.id ? 'all' : b.id,
                }))
              }
              className="flex items-center justify-between rounded-[8px] border px-2.5 py-2 text-left text-[12px] transition-colors"
              style={{
                borderColor: active ? 'var(--pf-glass-chip-active-border)' : 'var(--pf-hairline)',
                backgroundColor: active ? 'var(--pf-glass-chip-active-bg)' : 'var(--pf-surface)',
              }}
            >
              <span style={{ color: active ? 'var(--pf-accent)' : 'var(--pf-text-secondary)' }}>
                {b.label}
              </span>
              <span className="font-mono-meta tabular-nums" style={{ color: 'var(--pf-text)' }}>
                {stat.count}
                {stat.totalDurationSec > 0 ? (
                  <span className="ml-1 text-[11px]" style={{ color: 'var(--pf-text-muted)' }}>
                    · {formatShortDurationRu(stat.totalDurationSec)}
                  </span>
                ) : null}
              </span>
            </button>
          );
        })}
      </div>
    </PixelCard>
  );
};
