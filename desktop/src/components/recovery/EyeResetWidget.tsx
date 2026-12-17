import React, { useEffect, useRef, useState } from 'react';
import { playEyeResetChime } from '../../audio/ambientAudioEngine';
import { PixelButton } from '../PixelUI';

interface EyeResetWidgetProps {
  soundVolume?: number;
  onClose: () => void;
}

const EYE_RESET_SEC = 20;

export const EyeResetWidget: React.FC<EyeResetWidgetProps> = ({
  soundVolume = 0.45,
  onClose,
}) => {
  const [remainingSec, setRemainingSec] = useState<number>(EYE_RESET_SEC);
  const [running, setRunning] = useState<boolean>(true);
  const chimedRef = useRef<boolean>(false);

  useEffect(() => {
    if (!running || remainingSec <= 0) return;
    const timerId = window.setInterval(() => {
      setRemainingSec((prev) => {
        const next = Math.max(0, prev - 1);
        if (next === 0) {
          setRunning(false);
          if (!chimedRef.current) {
            chimedRef.current = true;
            playEyeResetChime(soundVolume);
          }
        }
        return next;
      });
    }, 1000);
    return () => window.clearInterval(timerId);
  }, [running, remainingSec, soundVolume]);

  const progressPct = Math.round(((EYE_RESET_SEC - remainingSec) / EYE_RESET_SEC) * 100);

  const handleRestart = () => {
    chimedRef.current = false;
    setRemainingSec(EYE_RESET_SEC);
    setRunning(true);
  };

  return (
    <div className="flex flex-col items-center gap-4 py-1 text-center">
      <div
        className="flex h-32 w-32 flex-col items-center justify-center rounded-full border"
        style={{
          background: 'var(--pf-glass-ring-inner)',
          borderColor:
            remainingSec === 0 ? 'var(--pf-success)' : 'var(--pf-glass-chip-active-border)',
          boxShadow: '0 0 24px rgba(var(--pf-accent-rgb), 0.16)',
        }}
      >
        <div className="font-digits text-[40px] font-bold leading-none tabular-nums">
          00:{String(remainingSec).padStart(2, '0')}
        </div>
        <div className="mt-1 text-[11px] font-semibold" style={{ color: 'var(--pf-text-muted)' }}>
          {remainingSec === 0 ? 'Глаза отдохнули' : '20-20-20'}
        </div>
      </div>

      <p className="max-w-xs text-[14px] leading-relaxed" style={{ color: 'var(--pf-text)' }}>
        {remainingSec === 0
          ? 'Готово! Можно вернуть взгляд к экрану или закрыть глаза ещё на минуту.'
          : 'Переведите взгляд на предмет вдали (6+ м) — по окончании прозвучит мягкий сигнал.'}
      </p>

      <div
        className="h-2 w-full overflow-hidden rounded-full border"
        style={{
          borderColor: 'var(--pf-glass-border)',
          backgroundColor: 'var(--pf-glass-inset-bg)',
        }}
      >
        <div
          className="h-full rounded-full transition-all duration-300"
          style={{
            width: `${progressPct}%`,
            background: 'linear-gradient(90deg, var(--pf-ring-start), var(--pf-success))',
          }}
        />
      </div>

      <div className="flex flex-wrap items-center justify-center gap-2">
        <PixelButton size="sm" variant="secondary" onClick={handleRestart}>
          Повторить 20 сек
        </PixelButton>
        <PixelButton size="sm" variant="primary" onClick={onClose}>
          Закрыть
        </PixelButton>
      </div>
    </div>
  );
};
