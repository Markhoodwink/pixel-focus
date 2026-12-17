import React, { useEffect, useRef, useState } from 'react';
import { playBreathCueTone } from '../../audio/ambientAudioEngine';
import { PixelButton } from '../PixelUI';

interface PhysiologicalSighWidgetProps {
  compact?: boolean;
  soundVolume?: number;
  onClose?: () => void;
}

type SighPhaseId = 'inhale1' | 'inhale2' | 'exhale';

const INHALE1_MS = 2500;
const INHALE2_MS = 1000;
const EXHALE_MS = 5500;
const CYCLE_MS = INHALE1_MS + INHALE2_MS + EXHALE_MS;

function resolvePhaseState(elapsedInCycleMs: number): {
  phase: SighPhaseId;
  label: string;
  subLabel: string;
  scale: number;
} {
  if (elapsedInCycleMs < INHALE1_MS) {
    const t = elapsedInCycleMs / INHALE1_MS;
    const eased = 0.5 - 0.5 * Math.cos(Math.PI * t);
    return {
      phase: 'inhale1',
      label: 'Вдох носом',
      subLabel: '2.5 сек · глубоко',
      scale: 0.62 + eased * 0.26,
    };
  }
  if (elapsedInCycleMs < INHALE1_MS + INHALE2_MS) {
    const t = (elapsedInCycleMs - INHALE1_MS) / INHALE2_MS;
    const eased = 0.5 - 0.5 * Math.cos(Math.PI * t);
    return {
      phase: 'inhale2',
      label: 'Короткий довдох',
      subLabel: '1.0 сек · до конца',
      scale: 0.88 + eased * 0.12,
    };
  }
  const t = (elapsedInCycleMs - INHALE1_MS - INHALE2_MS) / EXHALE_MS;
  const eased = 0.5 - 0.5 * Math.cos(Math.PI * t);
  return {
    phase: 'exhale',
    label: 'Длинный спокойный выдох',
    subLabel: '5.5 сек · мягко через рот',
    scale: 1.0 - eased * 0.38,
  };
}

export const PhysiologicalSighWidget: React.FC<PhysiologicalSighWidgetProps> = ({
  compact = false,
  soundVolume = 0.4,
  onClose,
}) => {
  const [totalCycles, setTotalCycles] = useState<number>(6);
  const [running, setRunning] = useState<boolean>(true);
  const [soundCue, setSoundCue] = useState<boolean>(false);
  const [elapsedMs, setElapsedMs] = useState<number>(0);
  const lastPhaseRef = useRef<string | null>(null);
  const startRef = useRef<number>(Date.now());

  const totalTargetMs = totalCycles * CYCLE_MS;
  const completed = elapsedMs >= totalTargetMs;

  useEffect(() => {
    if (!running || completed) {
      return;
    }
    startRef.current = Date.now() - elapsedMs;
    let rafId = 0;
    let active = true;

    const tick = () => {
      if (!active) return;
      const nextElapsed = Math.min(totalTargetMs, Date.now() - startRef.current);
      setElapsedMs(nextElapsed);
      if (nextElapsed < totalTargetMs) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        setRunning(false);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      active = false;
      window.cancelAnimationFrame(rafId);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, totalTargetMs]);

  const currentCycleIndex = Math.min(totalCycles, Math.floor(elapsedMs / CYCLE_MS) + 1);
  const inCycleMs = completed ? 0 : elapsedMs % CYCLE_MS;
  const phaseState = completed
    ? { phase: 'exhale' as SighPhaseId, label: 'Готово', subLabel: 'Пульс и фокус выровнены', scale: 0.7 }
    : resolvePhaseState(inCycleMs);

  useEffect(() => {
    if (!running || completed || !soundCue) {
      lastPhaseRef.current = null;
      return;
    }
    const token = `${currentCycleIndex}:${phaseState.phase}`;
    if (lastPhaseRef.current !== token) {
      lastPhaseRef.current = token;
      playBreathCueTone(phaseState.phase, soundVolume);
    }
  }, [running, completed, soundCue, currentCycleIndex, phaseState.phase, soundVolume]);

  const handleRestart = (nextCycles = totalCycles) => {
    setTotalCycles(nextCycles);
    setElapsedMs(0);
    lastPhaseRef.current = null;
    startRef.current = Date.now();
    setRunning(true);
  };

  const ringSize = compact ? 132 : 176;

  return (
    <div className={`flex flex-col items-center ${compact ? 'gap-2 py-1' : 'gap-4 py-1'}`}>
      {!compact ? (
        <div className="flex flex-wrap items-center justify-center gap-1.5">
          {[6, 12, 18].map((count) => (
            <PixelButton
              key={count}
              size="xs"
              variant={totalCycles === count ? 'primary' : 'neutral'}
              onClick={() => handleRestart(count)}
            >
              {count} циклов (~{Math.round((count * 9) / 60)} мин)
            </PixelButton>
          ))}
        </div>
      ) : null}

      <div
        className="relative flex items-center justify-center"
        style={{ width: ringSize, height: ringSize }}
      >
        <div
          aria-hidden="true"
          className="rounded-full border transition-transform duration-150"
          style={{
            width: ringSize,
            height: ringSize,
            transform: `scale(${phaseState.scale.toFixed(3)})`,
            background:
              'radial-gradient(circle, rgba(var(--pf-accent-rgb), 0.24) 0%, rgba(82, 183, 136, 0.14) 64%, transparent 100%)',
            borderColor: 'var(--pf-glass-chip-active-border)',
            boxShadow: '0 0 28px rgba(var(--pf-accent-rgb), 0.22)',
          }}
        />
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-3 text-center">
          <span
            className="text-[11px] font-semibold tabular-nums"
            style={{ color: 'var(--pf-text-muted)' }}
          >
            Цикл {currentCycleIndex} из {totalCycles}
          </span>
          <span
            className={`mt-1 font-bold leading-tight ${compact ? 'text-[13px]' : 'text-[15px]'}`}
            style={{ color: 'var(--pf-text)' }}
          >
            {phaseState.label}
          </span>
          {!compact ? (
            <span className="mt-1 text-[11px]" style={{ color: 'var(--pf-text-muted)' }}>
              {phaseState.subLabel}
            </span>
          ) : null}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-2">
        {completed ? (
          <PixelButton size={compact ? 'xs' : 'sm'} variant="primary" onClick={() => handleRestart()}>
            Повторить
          </PixelButton>
        ) : (
          <PixelButton
            size={compact ? 'xs' : 'sm'}
            variant={running ? 'secondary' : 'primary'}
            onClick={() => setRunning((prev) => !prev)}
          >
            {running ? 'Пауза' : 'Продолжить'}
          </PixelButton>
        )}

        <PixelButton
          size={compact ? 'xs' : 'sm'}
          variant={soundCue ? 'secondary' : 'neutral'}
          onClick={() => setSoundCue((prev) => !prev)}
          title="Мягкий звуковой сигнал смены фазы для дыхания с закрытыми глазами"
        >
          {soundCue ? 'Сигнал: вкл' : 'Сигнал: выкл'}
        </PixelButton>

        {onClose ? (
          <PixelButton size={compact ? 'xs' : 'sm'} variant="neutral" onClick={onClose}>
            {compact ? 'Назад' : 'Закрыть'}
          </PixelButton>
        ) : null}
      </div>
    </div>
  );
};
