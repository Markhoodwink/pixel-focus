import React, { useState } from 'react';
import { MAX_SESSION_NOTE_LENGTH } from '@pixel-focus/shared';
import { PixelButton } from '../PixelUI';

interface SessionNotePromptProps {
  onSave: (note?: string) => void;
  onCancelPrompt: () => void;
}

export const SessionNotePrompt: React.FC<SessionNotePromptProps> = ({
  onSave,
  onCancelPrompt,
}) => {
  const [note, setNote] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(note.trim() || undefined);
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-2 rounded-2xl border p-3"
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
          Заметка к сессии (необязательно)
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

      <input
        id="session-journal-note-input"
        type="text"
        maxLength={MAX_SESSION_NOTE_LENGTH}
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder="Что изучили? Например: решил 8 задач по физике"
        className="pixel-input w-full px-3 py-1.5 text-[13px] font-medium"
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
          onClick={() => onSave(undefined)}
        >
          Пропустить
        </PixelButton>
      </div>
    </form>
  );
};
