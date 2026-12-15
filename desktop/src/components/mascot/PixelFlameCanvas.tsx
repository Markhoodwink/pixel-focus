import React, { useEffect, useRef, useState } from 'react';
import {
  MascotAccessory,
  MascotFlameColor,
  MascotHeatTierId,
  MascotStageId,
} from '@pixel-focus/shared';
import { drawPixelFlame } from './flameSprites';
import { MascotMicroScene, MascotMood } from './flameTypes';

interface PixelFlameCanvasProps {
  stageId: MascotStageId;
  heatTier: MascotHeatTierId;
  flameColor: MascotFlameColor;
  accessory: MascotAccessory;
  mood: MascotMood;
  microScene?: MascotMicroScene;
  width?: number;
  height?: number;
  scale?: number;
  showHalo?: boolean;
  showGroundPool?: boolean;
  onClick?: () => void;
  ariaLabel?: string;
  className?: string;
}

export const PixelFlameCanvas: React.FC<PixelFlameCanvasProps> = ({
  stageId,
  heatTier,
  flameColor,
  accessory,
  mood,
  microScene = 'none',
  width = 84,
  height = 84,
  scale = 3,
  showHalo = true,
  showGroundPool = false,
  onClick,
  ariaLabel = 'Пиксельный маскот Огонёк',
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

    canvas.width = width;
    canvas.height = height;

    let tick = 0;
    const drawFrame = () => {
      if (!ctx) return;
      ctx.clearRect(0, 0, width, height);
      drawPixelFlame({
        ctx,
        anchorX: Math.floor(width / 2),
        anchorY: height - Math.max(4, Math.round(scale * 2.5)),
        scale,
        tick,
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
      tick += 1;
    };

    const FRAME_INTERVAL_MS = 78; // ~13 FPS crisp pixel animation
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
    scale,
    showHalo,
    showGroundPool,
  ]);

  const handlePress = () => {
    if (!onClick) return;
    setJumpOffset(-2);
    window.setTimeout(() => setJumpOffset(0), 180);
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
        <canvas
          ref={canvasRef}
          style={{ width, height }}
          className="pixel-canvas block"
        />
      </button>
    );
  }

  return (
    <canvas
      ref={canvasRef}
      style={{ width, height }}
      aria-label={ariaLabel}
      className={`pixel-canvas block ${className}`}
    />
  );
};
