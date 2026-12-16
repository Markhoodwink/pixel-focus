import { useEffect, useRef } from 'react';
import { AmbientSoundId } from '@pixel-focus/shared';
import { AmbientAudioEngine, CustomSoundLoader } from '../audio/ambientAudioEngine';

interface UseAmbientAudioParams {
  sound: AmbientSoundId;
  volume: number;
  isSessionRunning: boolean;
  previewActive?: boolean;
  customLoader?: CustomSoundLoader;
}

export function useAmbientAudio({
  sound,
  volume,
  isSessionRunning,
  previewActive = false,
  customLoader,
}: UseAmbientAudioParams): void {
  const engineRef = useRef<AmbientAudioEngine | null>(null);
  const loaderRef = useRef<CustomSoundLoader | undefined>(customLoader);
  loaderRef.current = customLoader;

  if (!engineRef.current) {
    engineRef.current = new AmbientAudioEngine();
  }

  const shouldPlay = sound !== 'off' && (isSessionRunning || previewActive);

  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;
    if (shouldPlay) {
      engine.start(sound, volume, (id) =>
        loaderRef.current ? loaderRef.current(id) : Promise.resolve(null),
      );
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
