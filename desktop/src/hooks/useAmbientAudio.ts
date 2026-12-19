import { useEffect, useRef } from 'react';
import { AmbientSoundId, SessionPhase } from '@pixel-focus/shared';
import {
  AmbientAudioEngine,
  CustomSoundLoader,
  playPhaseCompleteChime,
} from '../audio/ambientAudioEngine';

interface UseAmbientAudioParams {
  sound: AmbientSoundId;
  volume: number;
  isSessionRunning: boolean;
  phase?: SessionPhase;
  sessionId?: string | null;
  isStandaloneBreak?: boolean;
  phaseRemainingSec?: number | null;
  previewActive?: boolean;
  customLoader?: CustomSoundLoader;
}

export function useAmbientAudio({
  sound,
  volume,
  isSessionRunning,
  phase = 'focus',
  sessionId = null,
  isStandaloneBreak = false,
  phaseRemainingSec = null,
  previewActive = false,
  customLoader,
}: UseAmbientAudioParams): void {
  const engineRef = useRef<AmbientAudioEngine | null>(null);
  const loaderRef = useRef<CustomSoundLoader | undefined>(customLoader);
  const prevStateRef = useRef<{
    sessionId: string | null;
    phase: SessionPhase;
    isStandaloneBreak: boolean;
    wasRunning: boolean;
    lastRemainingSec: number | null;
  }>({
    sessionId: null,
    phase: 'focus',
    isStandaloneBreak: false,
    wasRunning: false,
    lastRemainingSec: null,
  });
  loaderRef.current = customLoader;

  if (!engineRef.current) {
    engineRef.current = new AmbientAudioEngine();
  }

  const shouldPlay = sound !== 'off' && ((isSessionRunning && phase === 'focus') || previewActive);

  useEffect(() => {
    const prev = prevStateRef.current;
    if (sessionId && prev.sessionId === sessionId && prev.phase !== phase) {
      if (prev.phase === 'focus' && phase === 'awaiting_break') {
        playPhaseCompleteChime('focus', Math.max(0.35, volume));
      } else if (prev.phase === 'break' && phase === 'awaiting_next_focus') {
        playPhaseCompleteChime('break', Math.max(0.35, volume));
      }
    } else if (
      !sessionId &&
      prev.sessionId &&
      prev.isStandaloneBreak &&
      prev.wasRunning &&
      prev.lastRemainingSec !== null &&
      prev.lastRemainingSec <= 2
    ) {
      playPhaseCompleteChime('break', Math.max(0.35, volume));
    }
    prevStateRef.current = {
      sessionId,
      phase,
      isStandaloneBreak,
      wasRunning: isSessionRunning,
      lastRemainingSec: phaseRemainingSec,
    };
  }, [sessionId, phase, isStandaloneBreak, isSessionRunning, phaseRemainingSec, volume]);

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
