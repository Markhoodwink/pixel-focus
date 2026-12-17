import React, { useState } from 'react';
import { FocusQuality, MAX_SESSION_NOTE_LENGTH } from '@pixel-focus/shared';
import { PixelButton } from '../PixelUI';

interface SessionNotePromptProps {
  onSave: (note?: string, focusQuality?: FocusQuality) => void;
  onCancelPrompt: () => void;
}

const QUALITY_OPTIONS: ReadonlyArray<{ value: FocusQuality; label: string }> = [
  { value: 1, label: 'Рассеянно' },
  { value: 2, label: 'Норм' },
  { value: 3, label: 'Глубокий поток' },
];

export const SessionNotePrompt: React.FC<SessionNotePromptProps> = ({
  onSave,
  onCancelPrompt,
}) => {
  const [note, setNote] = useState('');
  const [quality, setQuality] = useState<FocusQuality | undefined>(undefined);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(note.trim() || undefined, quality);
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-2.5 rounded-2xl border p-3"
      style={{
        backgroundColor: 'var(--pf-glass-inset-bg)',
        borderColor: 'var(--pf-glass-chip-active-border)',
      }}
    >
      <div className="flex items-center justify-between gap-2">
        <label
          htmlFor="session-journal-note-input"
          className="text-[13px] font-bold"
          style={{ color: 'var(--pf-text)' }}
        >
          Оценка фокуса и заметка
        </label>
        <button
          type="button"
          onClick={onCancelPrompt}
          className="text-[12px] font-semibold"
          style={{ color: 'var(--pf-text-muted)' }}
        >
          Назад
        </button>
      </div>

      <div className="grid grid-cols-3 gap-1.5" role="group" aria-label="Оценка качества фокуса">
        {QUALITY_OPTIONS.map((opt) => {
          const selected = quality === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => setQuality(selected ? undefined : opt.value)}
              className="pf-glass-btn rounded-xl px-2 py-1.5 text-[12px] font-semibold"
              style={{
                background: selected
                  ? 'var(--pf-glass-chip-active-bg)'
                  : 'var(--pf-glass-inset-bg)',
                borderColor: selected
                  ? 'var(--pf-glass-chip-active-border)'
                  : 'var(--pf-glass-border)',
                color: selected ? 'var(--pf-glass-chip-active-text)' : 'var(--pf-text)',
              }}
            >
              {opt.label}
            </button>
          );
        })}
      </div>

      <input
        id="session-journal-note-input"
        type="text"
        maxLength={MAX_SESSION_NOTE_LENGTH}
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder="Что изучили? Например: решил 8 задач по физике"
        className="glass-input w-full px-3 py-1.5 text-[13px] font-medium"
        autoFocus
      />

      <div className="grid grid-cols-2 gap-2">
        <PixelButton type="submit" size="sm" variant="primary">
          Сохранить
        </PixelButton>
        <PixelButton
          type="button"
          size="sm"
          variant="neutral"
          onClick={() => onSave(undefined, quality)}
        >
          Пропустить
        </PixelButton>
      </div>
    </form>
  );
};
