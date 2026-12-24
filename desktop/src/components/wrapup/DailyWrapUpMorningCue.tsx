import React, { useMemo, useState } from 'react';
import { DailyWrapUp, getMorningFirstStepCue } from '@pixel-focus/shared';
import { CloseIcon } from '../Icons';

const DISMISS_STORAGE_KEY = 'pf_morning_cue_dismissed_date';

interface DailyWrapUpMorningCueProps {
  dailyWrapUps?: Record<string, DailyWrapUp>;
  nowMs: number;
}

export const DailyWrapUpMorningCue: React.FC<DailyWrapUpMorningCueProps> = ({
  dailyWrapUps,
  nowMs,
}) => {
  const [dismissedDate, setDismissedDate] = useState<string | null>(() => {
    try {
      return window.localStorage.getItem(DISMISS_STORAGE_KEY);
    } catch {
      return null;
    }
  });

  const cue = useMemo(
    () => getMorningFirstStepCue(dailyWrapUps, new Date(nowMs)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [dailyWrapUps, Math.floor(nowMs / 60_000)],
  );

  if (!cue || dismissedDate === cue.todayKey) {
    return null;
  }

  const handleDismiss = () => {
    setDismissedDate(cue.todayKey);
    try {
      window.localStorage.setItem(DISMISS_STORAGE_KEY, cue.todayKey);
    } catch {
      // ignore storage failures
    }
  };

  return (
    <div
      className="flex items-center justify-between gap-3 rounded-[10px] border px-3.5 py-2"
      style={{
        backgroundColor: 'var(--pf-surface)',
        borderColor: 'var(--pf-hairline)',
      }}
      role="note"
    >
      <div className="min-w-0 truncate text-[13px]" style={{ color: 'var(--pf-text-secondary)' }}>
        <span className="font-medium" style={{ color: 'var(--pf-text)' }}>
          Первый шаг на сегодня:
        </span>{' '}
        {cue.text}
      </div>
      <button
        type="button"
        onClick={handleDismiss}
        aria-label="Скрыть первый шаг на сегодня"
        className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-[6px] transition-colors hover:bg-[var(--pf-surface-raised)]"
        style={{ color: 'var(--pf-text-muted)' }}
      >
        <CloseIcon size={13} />
      </button>
    </div>
  );
};
