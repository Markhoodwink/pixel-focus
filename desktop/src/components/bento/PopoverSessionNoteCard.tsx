import React, { useState } from 'react';
import {
  BREAK_CONTEXT_OPTIONS,
  BreakContext,
  canSaveSessionReview,
  FATIGUE_AFTER_OPTIONS,
  FatigueLevel,
  FOCUS_QUALITY_OPTIONS,
  FocusQuality,
  MAX_SESSION_NOTE_LENGTH,
  SessionReviewPayload,
} from '@pixel-focus/shared';
import { PixelButton } from '../PixelUI';

interface PopoverSessionNoteCardProps {
  modeName: string;
  elapsedSec: number;
  showFullWindowProblemsHint?: boolean;
  onOpenFullWindow?: () => void;
  onSave: (review: Omit<SessionReviewPayload, 'sessionId'>) => void;
  onSkip: () => void;
}

export const PopoverSessionNoteCard: React.FC<PopoverSessionNoteCardProps> = ({
  modeName,
  elapsedSec,
  showFullWindowProblemsHint = false,
  onOpenFullWindow,
  onSave,
  onSkip,
}) => {
  const [topic, setTopic] = useState('');
  const [focusQuality, setFocusQuality] = useState<FocusQuality | null>(null);
  const [fatigueAfter, setFatigueAfter] = useState<FatigueLevel | null>(null);
  const [breakContext, setBreakContext] = useState<BreakContext | null>(null);
  const minutes = Math.max(1, Math.round(elapsedSec / 60));

  const canSave = canSaveSessionReview({
    focusQuality,
    topic,
    note: topic,
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSave) return;
    onSave({
      topic: topic.trim() || null,
      note: topic.trim() || null,
      focusQuality,
      fatigueAfter,
      breakContext,
      isDraft: false,
    });
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-1.5 rounded-[10px] border p-2.5"
      style={{
        backgroundColor: 'var(--pf-bg)',
        borderColor: 'var(--pf-hairline-strong)',
      }}
      data-testid="popover-session-note-card"
    >
      <div className="flex items-center justify-between gap-2">
        <label
          htmlFor="popover-session-note-input"
          className="truncate text-[12px] font-medium"
          style={{ color: 'var(--pf-text)' }}
        >
          Итог сессии
        </label>
        <span
          className="font-mono-meta shrink-0 text-[11px]"
          style={{ color: 'var(--pf-text-muted)' }}
        >
          {modeName} · {minutes}м
        </span>
      </div>

      <div className="grid grid-cols-3 gap-1" role="group" aria-label="Качество фокуса">
        {FOCUS_QUALITY_OPTIONS.map((opt) => {
          const selected = focusQuality === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => setFocusQuality(selected ? null : opt.value)}
              className="pf-glass-btn h-6 rounded-[6px] px-1 text-[10px] font-medium"
              style={{
                backgroundColor: selected ? 'var(--pf-surface-raised)' : 'transparent',
                borderColor: selected ? 'var(--pf-accent)' : 'var(--pf-hairline)',
                color: selected ? 'var(--pf-text)' : 'var(--pf-text-secondary)',
              }}
            >
              {opt.label}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-3 gap-1" role="group" aria-label="Усталость после">
        {FATIGUE_AFTER_OPTIONS.map((opt) => {
          const selected = fatigueAfter === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => setFatigueAfter(selected ? null : opt.value)}
              className="pf-glass-btn h-6 rounded-[6px] px-1 text-[10px]"
              style={{
                backgroundColor: selected ? 'var(--pf-surface-raised)' : 'transparent',
                borderColor: selected ? 'var(--pf-accent)' : 'var(--pf-hairline)',
                color: selected ? 'var(--pf-text)' : 'var(--pf-text-muted)',
              }}
            >
              {opt.label}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-2 gap-1" role="group" aria-label="Тип перерыва">
        {BREAK_CONTEXT_OPTIONS.map((opt) => {
          const selected = breakContext === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => setBreakContext(selected ? null : opt.id)}
              className="pf-glass-btn h-6 rounded-[6px] px-1 text-[10px]"
              style={{
                backgroundColor: selected ? 'var(--pf-surface-raised)' : 'transparent',
                borderColor: selected ? 'var(--pf-accent)' : 'var(--pf-hairline)',
                color: selected ? 'var(--pf-text)' : 'var(--pf-text-muted)',
              }}
            >
              {opt.label}
            </button>
          );
        })}
      </div>

      <input
        id="popover-session-note-input"
        type="text"
        maxLength={MAX_SESSION_NOTE_LENGTH}
        value={topic}
        onChange={(e) => setTopic(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            e.preventDefault();
            onSkip();
          }
        }}
        placeholder="Тема или следующий шаг…"
        className="glass-input h-7 w-full px-2 text-[11px]"
        autoFocus
      />

      {showFullWindowProblemsHint && onOpenFullWindow ? (
        <button
          type="button"
          onClick={onOpenFullWindow}
          className="pf-glass-btn h-6 w-full rounded-[6px] px-2 text-[10px] font-medium"
          style={{
            backgroundColor: 'var(--pf-surface)',
            borderColor: 'var(--pf-hairline)',
            color: 'var(--pf-text-secondary)',
          }}
        >
          Задачи в полном окне
        </button>
      ) : null}

      <div className="grid grid-cols-2 gap-1.5">
        <PixelButton type="submit" size="xs" variant="primary" disabled={!canSave}>
          Сохранить
        </PixelButton>
        <PixelButton type="button" size="xs" variant="neutral" onClick={onSkip}>
          Черновик
        </PixelButton>
      </div>
    </form>
  );
};
