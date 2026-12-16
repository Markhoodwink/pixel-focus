import React from 'react';
import { AmbientSoundId } from '@pixel-focus/shared';
import { AMBIENT_SOUND_LABELS } from '../../audio/ambientAudioEngine';

interface AmbientSoundBarProps {
  sound: AmbientSoundId;
  volume: number;
  previewActive: boolean;
  onSelectSound: (sound: AmbientSoundId) => void;
  onChangeVolume: (volume: number) => void;
  onTogglePreview: () => void;
}

export const AmbientSoundBar: React.FC<AmbientSoundBarProps> = ({
  sound,
  volume,
  previewActive,
  onSelectSound,
  onChangeVolume,
  onTogglePreview,
}) => {
  const isMuted = sound === 'off';

  return (
    <div
      className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border px-3 py-2"
      style={{
        backgroundColor: 'var(--pf-glass-inset-bg)',
        borderColor: 'var(--pf-glass-border)',
      }}
    >
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => onSelectSound(isMuted ? 'fireplace' : 'off')}
          aria-label={isMuted ? 'Включить звук фокуса' : 'Выключить звук фокуса'}
          title={isMuted ? 'Включить фоновый звук' : 'Выключить фоновый звук'}
          className="inline-flex h-7 w-7 items-center justify-center rounded-lg border transition-colors"
          style={{
            backgroundColor: isMuted ? 'transparent' : 'var(--pf-glass-chip-active-bg)',
            borderColor: isMuted ? 'var(--pf-glass-border)' : 'var(--pf-glass-chip-active-border)',
            color: isMuted ? 'var(--pf-text-muted)' : 'var(--pf-glass-chip-active-text)',
          }}
        >
          {isMuted ? (
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
              <line x1="23" y1="9" x2="17" y2="15" />
              <line x1="17" y1="9" x2="23" y2="15" />
            </svg>
          ) : (
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
              <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
              <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
            </svg>
          )}
        </button>

        {AMBIENT_SOUND_LABELS.map((item) => {
          const active = sound === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectSound(active ? 'off' : item.id)}
              className="rounded-lg border px-2 py-0.5 text-[12px] font-semibold transition-colors"
              style={{
                background: active ? 'var(--pf-glass-chip-active-bg)' : 'transparent',
                borderColor: active ? 'var(--pf-glass-chip-active-border)' : 'var(--pf-glass-border)',
                color: active ? 'var(--pf-glass-chip-active-text)' : 'var(--pf-text-muted)',
              }}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      <div className="flex items-center gap-2">
        {!isMuted ? (
          <button
            type="button"
            onClick={onTogglePreview}
            className="rounded-lg border px-2 py-0.5 text-[11px] font-semibold transition-colors"
            style={{
              background: previewActive ? 'var(--pf-glass-chip-active-bg)' : 'transparent',
              borderColor: previewActive
                ? 'var(--pf-glass-chip-active-border)'
                : 'var(--pf-glass-border)',
              color: previewActive ? 'var(--pf-glass-chip-active-text)' : 'var(--pf-text-muted)',
            }}
            title="Прослушать звук до начала сессии"
          >
            {previewActive ? 'Пауза' : 'Тест'}
          </button>
        ) : null}

        <input
          type="range"
          min={0}
          max={100}
          value={Math.round(volume * 100)}
          onChange={(e) => onChangeVolume(Number(e.target.value) / 100)}
          aria-label="Громкость фонового звука"
          className="h-1.5 w-16 cursor-pointer accent-amber-500"
          disabled={isMuted}
        />
      </div>
    </div>
  );
};
