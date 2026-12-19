import React, { useState } from 'react';
import { MAX_SESSION_NOTE_LENGTH } from '@pixel-focus/shared';
import { PixelButton } from '../PixelUI';

interface PopoverSessionNoteCardProps {
  modeName: string;
  elapsedSec: number;
  onSave: (note: string) => void;
  onSkip: () => void;
}

export const PopoverSessionNoteCard: React.FC<PopoverSessionNoteCardProps> = ({
  modeName,
  elapsedSec,
  onSave,
  onSkip,
}) => {
  const [note, setNote] = useState('');
  const minutes = Math.max(1, Math.round(elapsedSec / 60));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(note.trim());
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-2 rounded-[10px] border p-2.5"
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
          Что успел сделать?
        </label>
        <span
          className="font-mono-meta shrink-0 text-[11px]"
          style={{ color: 'var(--pf-text-muted)' }}
        >
          {modeName} · {minutes}м
        </span>
      </div>

      <input
        id="popover-session-note-input"
        type="text"
        maxLength={MAX_SESSION_NOTE_LENGTH}
        value={note}
        onChange={(e) => setNote(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            e.preventDefault();
            onSkip();
          }
        }}
        placeholder="Короткая заметка о сессии…"
        className="glass-input h-8 w-full px-2.5 text-[12px]"
        autoFocus
      />

      <div className="grid grid-cols-2 gap-1.5">
        <PixelButton type="submit" size="xs" variant="primary">
          Сохранить
        </PixelButton>
        <PixelButton type="button" size="xs" variant="neutral" onClick={onSkip}>
          Пропустить
        </PixelButton>
      </div>
    </form>
  );
};
