import React, { useEffect, useRef, useState } from 'react';
import {
  MascotAccessory,
  MascotFlameColor,
  MascotHeatTierId,
  MascotStageId,
} from '@pixel-focus/shared';
import { MascotMicroScene, MascotMood } from './flameTypes';
import { drawSmoothFlame } from './smoothFlameRenderer';

interface SmoothFlameCanvasProps {
  stageId: MascotStageId;
  heatTier: MascotHeatTierId;
  flameColor: MascotFlameColor;
  accessory: MascotAccessory;
  mood: MascotMood;
  microScene?: MascotMicroScene;
  width?: number;
  height?: number;
  showHalo?: boolean;
  showGroundPool?: boolean;
  onClick?: () => void;
  ariaLabel?: string;
  className?: string;
}

export const SmoothFlameCanvas: React.FC<SmoothFlameCanvasProps> = ({
  stageId,
  heatTier,
  flameColor,
  accessory,
  mood,
  microScene = 'none',
  width = 84,
  height = 84,
  showHalo = true,
  showGroundPool = false,
  onClick,
  ariaLabel = 'Огонёк Искорка',
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [jumpOffset, setJumpOffset] = useState(0);
  const jumpRef = useRef(0);

  useEffect(() => {
    jumpRef.current = jumpOffset;
  }, [jumpOffset]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let ctx: CanvasRenderingContext2D | null = null;
    try {
      ctx = canvas.getContext('2d');
    } catch {
      return;
    }
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);

    let phase = 0;
    const drawFrame = () => {
      if (!ctx) return;
      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, width, height);
      drawSmoothFlame({
        ctx,
        anchorX: width / 2,
        anchorY: height - Math.max(10, height * 0.18),
        size: Math.min(width, height) * 0.88,
        phase,
        stageId,
        heatTier,
        flameColor,
        accessory,
        mood,
        microScene,
        jumpOffsetPx: jumpRef.current,
        showHalo,
        showGroundPool,
      });
      ctx.restore();
      phase += 0.14;
    };

    const FRAME_INTERVAL_MS = 52; // ~19 FPS smooth animation
    let rafId: number | null = null;
    let lastFrameTime = 0;

    const step = (timestamp: number) => {
      if (document.hidden) {
        rafId = null;
        return;
      }
      if (lastFrameTime === 0 || timestamp - lastFrameTime >= FRAME_INTERVAL_MS) {
        lastFrameTime = timestamp;
        drawFrame();
      }
      rafId = window.requestAnimationFrame(step);
    };

    const startLoop = () => {
      if (rafId === null && !document.hidden) {
        lastFrameTime = 0;
        rafId = window.requestAnimationFrame(step);
      }
    };

    const stopLoop = () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        stopLoop();
      } else {
        startLoop();
      }
    };

    drawFrame();
    startLoop();
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      stopLoop();
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [
    stageId,
    heatTier,
    flameColor,
    accessory,
    mood,
    microScene,
    width,
    height,
    showHalo,
    showGroundPool,
  ]);

  const handlePress = () => {
    if (!onClick) return;
    setJumpOffset(-4);
    window.setTimeout(() => setJumpOffset(0), 200);
    onClick();
  };

  if (onClick) {
    return (
      <button
        type="button"
        onClick={handlePress}
        aria-label={ariaLabel}
        className={`inline-flex cursor-pointer items-center justify-center border-0 bg-transparent p-0 focus:outline-none ${className}`}
      >
        <canvas ref={canvasRef} style={{ width, height }} className="block" />
      </button>
    );
  }

  return (
    <canvas
      ref={canvasRef}
      style={{ width, height }}
      aria-label={ariaLabel}
      className={`block ${className}`}
    />
  );
};
