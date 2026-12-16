import { useEffect, useRef } from 'react';
import { AmbientSoundId } from '@pixel-focus/shared';
import { AmbientAudioEngine } from '../audio/ambientAudioEngine';

interface UseAmbientAudioParams {
  sound: AmbientSoundId;
  volume: number;
  isSessionRunning: boolean;
  previewActive?: boolean;
}

export function useAmbientAudio({
  sound,
  volume,
  isSessionRunning,
  previewActive = false,
}: UseAmbientAudioParams): void {
  const engineRef = useRef<AmbientAudioEngine | null>(null);

  if (!engineRef.current) {
    engineRef.current = new AmbientAudioEngine();
  }

  const shouldPlay = sound !== 'off' && (isSessionRunning || previewActive);

  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;
    if (shouldPlay) {
      engine.start(sound, volume);
    } else {
      engine.stop();
    }
  }, [shouldPlay, sound, volume]);

  useEffect(() => {
    return () => {
      engineRef.current?.stop();
    };
  }, []);
}
