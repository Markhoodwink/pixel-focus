import React from 'react';
import { AmbientSoundId, CustomSoundTrack } from '@pixel-focus/shared';
import { AMBIENT_SOUND_LABELS } from '../../audio/ambientAudioEngine';
import { MusicNoteIcon, SoundIcon } from '../Icons';

interface AmbientSoundBarProps {
  sound: AmbientSoundId;
  volume: number;
  previewActive: boolean;
  customSounds?: CustomSoundTrack[];
  onSelectSound: (sound: AmbientSoundId) => void;
  onChangeVolume: (volume: number) => void;
  onTogglePreview: () => void;
  onAddCustomSound?: () => void;
}

export const AmbientSoundBar: React.FC<AmbientSoundBarProps> = ({
  sound,
  volume,
  previewActive,
  customSounds = [],
  onSelectSound,
  onChangeVolume,
  onTogglePreview,
  onAddCustomSound,
}) => {
  const isMuted = sound === 'off';

  return (
    <div
      className="flex flex-nowrap items-center gap-2 rounded-[10px] border px-2.5 py-1.5"
      style={{
        backgroundColor: 'var(--pf-bg)',
        borderColor: 'var(--pf-hairline)',
      }}
    >
      <div className="pf-sound-scroll flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto">
        <button
          type="button"
          onClick={() => onSelectSound(isMuted ? 'fireplace' : 'off')}
          aria-label={isMuted ? 'Включить звук фокуса' : 'Выключить звук фокуса'}
          title={isMuted ? 'Включить фоновый звук' : 'Выключить фоновый звук'}
          className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-[6px] border transition-colors"
          style={{
            backgroundColor: isMuted ? 'transparent' : 'var(--pf-glass-chip-active-bg)',
            borderColor: isMuted ? 'var(--pf-hairline)' : 'var(--pf-glass-chip-active-border)',
            color: isMuted ? 'var(--pf-text-muted)' : 'var(--pf-glass-chip-active-text)',
          }}
        >
          <SoundIcon active={!isMuted} size={14} />
        </button>

        {AMBIENT_SOUND_LABELS.map((item) => {
          const active = sound === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectSound(active ? 'off' : item.id)}
              className="h-7 shrink-0 whitespace-nowrap rounded-[6px] border px-2 text-[12px] font-medium transition-colors"
              style={{
                backgroundColor: active ? 'var(--pf-surface-raised)' : 'transparent',
                borderColor: active ? 'var(--pf-glass-chip-active-border)' : 'var(--pf-hairline)',
                color: active ? 'var(--pf-text)' : 'var(--pf-text-muted)',
              }}
            >
              {item.label}
            </button>
          );
        })}

        {customSounds.map((track) => {
          const id = `custom:${track.id}` as AmbientSoundId;
          const active = sound === id;
          return (
            <button
              key={track.id}
              type="button"
              onClick={() => onSelectSound(active ? 'off' : id)}
              title={`Свой звук: ${track.name}`}
              className="inline-flex h-7 max-w-[128px] shrink-0 items-center gap-1 rounded-[6px] border px-2 text-[12px] font-medium transition-colors"
              style={{
                backgroundColor: active ? 'var(--pf-surface-raised)' : 'transparent',
                borderColor: active ? 'var(--pf-glass-chip-active-border)' : 'var(--pf-hairline)',
                color: active ? 'var(--pf-text)' : 'var(--pf-text-muted)',
              }}
            >
              <MusicNoteIcon size={12} />
              <span className="truncate">{track.name}</span>
            </button>
          );
        })}

        {onAddCustomSound ? (
          <button
            type="button"
            onClick={onAddCustomSound}
            title="Добавить свой аудиофайл (.mp3, .ogg, .wav, .m4a)"
            className="h-7 shrink-0 whitespace-nowrap rounded-[6px] border border-dashed px-2 text-[12px] font-medium transition-colors hover:bg-[var(--pf-surface-raised)]"
            style={{
              borderColor: 'var(--pf-hairline-strong)',
              color: 'var(--pf-text-secondary)',
            }}
          >
            + Добавить звук
          </button>
        ) : null}
      </div>

      <span
        className="h-4 w-px shrink-0"
        style={{ backgroundColor: 'var(--pf-hairline)' }}
        aria-hidden="true"
      />

      <div className="flex shrink-0 items-center gap-2">
        {!isMuted ? (
          <button
            type="button"
            onClick={onTogglePreview}
            className="h-7 shrink-0 whitespace-nowrap rounded-[6px] border px-2 text-[11px] font-medium transition-colors"
            style={{
              backgroundColor: previewActive ? 'var(--pf-surface-raised)' : 'transparent',
              borderColor: previewActive
                ? 'var(--pf-glass-chip-active-border)'
                : 'var(--pf-hairline)',
              color: previewActive ? 'var(--pf-text)' : 'var(--pf-text-muted)',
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
          className="pf-slider h-1.5 w-20 cursor-pointer"
          disabled={isMuted}
        />
      </div>
    </div>
  );
};
