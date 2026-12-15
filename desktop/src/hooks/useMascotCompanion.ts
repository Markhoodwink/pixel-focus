import { useCallback, useEffect, useRef, useState } from 'react';
import {
  getTimeOfDayCategory,
  MascotHeatTierId,
  pickMascotDialogue,
  PublicSyncState,
} from '@pixel-focus/shared';
import { MascotMicroScene, MascotMood } from '../components/mascot/flameTypes';

const POKE_SPAM_WINDOW_MS = 2200;
const POKE_SPAM_THRESHOLD = 5;
const MICRO_SCENES: ReadonlyArray<Exclude<MascotMicroScene, 'none'>> = [
  'book',
  'marshmallow',
  'spark_catch',
  'wink',
];

export function useMascotCompanion(
  state: PublicSyncState,
  heatTier: MascotHeatTierId,
) {
  const { activeSession, sessions, distractionEvents } = state;
  const [speechText, setSpeechText] = useState<string | null>(null);
  const [moodOverride, setMoodOverride] = useState<MascotMood | null>(null);
  const [microScene, setMicroScene] = useState<MascotMicroScene>('none');
  const [pokeTick, setPokeTick] = useState(0);

  const clickTimestampsRef = useRef<number[]>([]);
  const speechTimerRef = useRef<number | null>(null);
  const moodTimerRef = useRef<number | null>(null);
  const prevSessionsCountRef = useRef<number>(sessions.length);
  const prevResistedCountRef = useRef<number>(
    distractionEvents.filter((e) => e.action === 'resisted').length,
  );
  const dialogueSeedRef = useRef(0);

  const nextSeed = () => {
    dialogueSeedRef.current += 1;
    return dialogueSeedRef.current;
  };

  const showBubble = useCallback((text: string, durationMs = 4500) => {
    setSpeechText(text);
    if (speechTimerRef.current !== null) {
      window.clearTimeout(speechTimerRef.current);
    }
    speechTimerRef.current = window.setTimeout(() => {
      setSpeechText(null);
      speechTimerRef.current = null;
    }, durationMs);
  }, []);

  const triggerMood = useCallback((mood: MascotMood, durationMs = 2200) => {
    setMoodOverride(mood);
    if (moodTimerRef.current !== null) {
      window.clearTimeout(moodTimerRef.current);
    }
    moodTimerRef.current = window.setTimeout(() => {
      setMoodOverride(null);
      moodTimerRef.current = null;
    }, durationMs);
  }, []);

  useEffect(() => {
    return () => {
      if (speechTimerRef.current !== null) {
        window.clearTimeout(speechTimerRef.current);
      }
      if (moodTimerRef.current !== null) {
        window.clearTimeout(moodTimerRef.current);
      }
    };
  }, []);

  // Celebrate newly completed focus sessions
  useEffect(() => {
    if (sessions.length > prevSessionsCountRef.current) {
      const latest = sessions[0];
      if (latest && latest.status !== 'cancelled' && latest.status !== 'broken') {
        triggerMood('celebrating', 3200);
        showBubble(pickMascotDialogue('session_complete', nextSeed()), 5000);
      }
    }
    prevSessionsCountRef.current = sessions.length;
  }, [sessions, showBubble, triggerMood]);

  // Cheer when user resists a distraction
  useEffect(() => {
    const resistedCount = distractionEvents.filter((e) => e.action === 'resisted').length;
    if (resistedCount > prevResistedCountRef.current) {
      showBubble(pickMascotDialogue('distraction_resisted', nextSeed()), 4000);
    }
    prevResistedCountRef.current = resistedCount;
  }, [distractionEvents, showBubble]);

  // Random focus micro-scenes every 60-120s while actively focusing (pauses when hidden)
  const isRunning = activeSession?.status === 'running';
  useEffect(() => {
    if (!isRunning) {
      setMicroScene('none');
      return;
    }

    let spawnTimer: number | null = null;
    let clearTimer: number | null = null;

    const clearTimers = () => {
      if (spawnTimer !== null) {
        window.clearTimeout(spawnTimer);
        spawnTimer = null;
      }
      if (clearTimer !== null) {
        window.clearTimeout(clearTimer);
        clearTimer = null;
      }
    };

    const scheduleNext = () => {
      if (document.hidden) return;
      const delayMs = 60_000 + Math.floor(Math.random() * 60_000);
      spawnTimer = window.setTimeout(() => {
        if (document.hidden) return;
        const picked =
          MICRO_SCENES[Math.floor(Math.random() * MICRO_SCENES.length)];
        setMicroScene(picked);
        clearTimer = window.setTimeout(() => {
          setMicroScene('none');
          scheduleNext();
        }, 14_000);
      }, delayMs);
    };

    const handleVisibility = () => {
      if (document.hidden) {
        clearTimers();
        setMicroScene('none');
      } else {
        scheduleNext();
      }
    };

    scheduleNext();
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      clearTimers();
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [isRunning]);

  const handlePoke = useCallback(() => {
    const now = Date.now();
    clickTimestampsRef.current = clickTimestampsRef.current
      .filter((ts) => now - ts <= POKE_SPAM_WINDOW_MS)
      .concat(now);

    setPokeTick((prev) => prev + 1);

    if (clickTimestampsRef.current.length >= POKE_SPAM_THRESHOLD) {
      clickTimestampsRef.current = [];
      triggerMood('tickled', 2600);
      showBubble(pickMascotDialogue('poke_spam', nextSeed()), 5000);
      return;
    }

    if (isRunning) {
      const cat =
        heatTier === 'hyperfocus'
          ? 'focus_hyper'
          : heatTier === 'steady'
            ? 'focus_steady'
            : 'focus_warmup';
      const line =
        nextSeed() % 2 === 0
          ? pickMascotDialogue('poke_single', nextSeed())
          : pickMascotDialogue(cat, nextSeed());
      showBubble(line);
      return;
    }

    const timeCat = getTimeOfDayCategory();
    const line =
      nextSeed() % 3 === 0
        ? pickMascotDialogue(timeCat, nextSeed())
        : pickMascotDialogue('poke_single', nextSeed());
    showBubble(line);
  }, [heatTier, isRunning, showBubble, triggerMood]);

  const handleFedAnimation = useCallback(() => {
    triggerMood('eating', 2600);
    showBubble(pickMascotDialogue('feed', nextSeed()), 5000);
  }, [showBubble, triggerMood]);

  const baseMood: MascotMood = activeSession
    ? activeSession.status === 'paused'
      ? 'paused'
      : 'focus'
    : getTimeOfDayCategory() === 'night_time'
      ? 'sleeping'
      : 'idle';

  const mood: MascotMood = moodOverride ?? baseMood;

  return {
    mood,
    microScene: mood === 'focus' ? microScene : 'none',
    speechText,
    pokeTick,
    handlePoke,
    handleFedAnimation,
    showBubble,
  };
}
