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
      className="space-y-3 rounded-[10px] border p-3"
      style={{
        backgroundColor: 'var(--pf-bg)',
        borderColor: 'var(--pf-hairline-strong)',
      }}
    >
      <div className="flex items-center justify-between gap-2">
        <label
          htmlFor="session-journal-note-input"
          className="text-[13px] font-medium"
          style={{ color: 'var(--pf-text)' }}
        >
          Оценка фокуса и заметка
        </label>
        <button
          type="button"
          onClick={onCancelPrompt}
          className="text-[12px] font-medium transition-colors hover:opacity-80"
          style={{ color: 'var(--pf-text-muted)' }}
        >
          Назад
        </button>
      </div>

      <div className="grid grid-cols-3 gap-2" role="group" aria-label="Оценка качества фокуса">
        {QUALITY_OPTIONS.map((opt) => {
          const selected = quality === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => setQuality(selected ? undefined : opt.value)}
              className="pf-glass-btn h-8 rounded-[8px] px-2 text-[12px] font-medium"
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

      <input
        id="session-journal-note-input"
        type="text"
        maxLength={MAX_SESSION_NOTE_LENGTH}
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder="Что изучил? Например: решил 8 задач по физике"
        className="glass-input h-9 w-full px-3 text-[13px]"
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
