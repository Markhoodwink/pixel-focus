import React, { useEffect, useRef } from 'react';
import { useInterfaceStyle } from '../../theme/interfaceStyleContext';
import { drawPixelFlame } from '../mascot/flameSprites';
import { SceneMascotConfig, SceneProps } from './sceneTypes';
import { SmoothAuroraScene } from './SmoothAuroraScene';

export const AuroraScene: React.FC<SceneProps> = ({
  colorScheme,
  interfaceStyle,
  isActive,
  compact = false,
  embedded = false,
  mascot,
}) => {
  const activeStyle = useInterfaceStyle();
  const resolvedStyle = interfaceStyle ?? activeStyle;
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const mascotRef = useRef<SceneMascotConfig | undefined>(mascot);
  const jumpTicksRef = useRef(0);

  useEffect(() => {
    mascotRef.current = mascot;
  }, [mascot]);

  useEffect(() => {
    if (mascot?.pokeTick) {
      jumpTicksRef.current = 3;
    }
  }, [mascot?.pokeTick]);

  useEffect(() => {
    if (resolvedStyle !== 'pixel') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    let ctx: CanvasRenderingContext2D | null = null;
    try {
      ctx = canvas.getContext('2d');
    } catch {
      return;
    }
    if (!ctx) return;

    const width = compact ? 184 : 320;
    const height = compact ? 52 : 80;
    canvas.width = width;
    canvas.height = height;

    let tick = 0;

    const drawFrame = () => {
      if (!ctx) return;
      const isDark = colorScheme === 'dark';

      // Arctic sky
      ctx.fillStyle = isDark ? '#090d1f' : '#93c5fd';
      ctx.fillRect(0, 0, width, height);
      ctx.fillStyle = isDark ? '#121a3a' : '#bfdbfe';
      ctx.fillRect(0, Math.floor(height * 0.45), width, Math.ceil(height * 0.55));

      // Pixel aurora bands
      for (let x = 0; x < width; x += 2) {
        const wave = Math.round(Math.sin(tick * 0.18 + x * 0.06) * (compact ? 3 : 5));
        const bandY = Math.floor(height * 0.22) + wave;
        ctx.fillStyle = isDark ? 'rgba(45, 212, 191, 0.55)' : 'rgba(13, 148, 136, 0.45)';
        ctx.fillRect(x, bandY, 2, compact ? 4 : 7);
        ctx.fillStyle = isDark ? 'rgba(167, 139, 250, 0.40)' : 'rgba(124, 58, 237, 0.30)';
        ctx.fillRect(x, bandY + (compact ? 4 : 6), 2, compact ? 3 : 5);
      }

      // Pixel stars
      const stars: Array<[number, number]> = [
        [22, 9],
        [68, 14],
        [118, 8],
        [164, 15],
        [220, 10],
        [278, 13],
      ];
      for (const [sx, sy] of stars) {
        if (sx >= width) continue;
        const on = (tick + sx) % 7 !== 0;
        ctx.fillStyle = on ? '#e2f1ff' : '#94a3b8';
        ctx.fillRect(sx, sy, 1, 1);
      }

      const groundY = compact ? 38 : 58;

      // Pixel mountain silhouette
      ctx.fillStyle = isDark ? '#1c2754' : '#6488c7';
      for (let i = 0; i < (compact ? 18 : 28); i += 1) {
        ctx.fillRect(Math.floor(width * 0.14) - i, groundY - (compact ? 18 : 28) + i, i * 2 + 1, 1);
        ctx.fillRect(Math.floor(width * 0.82) - i, groundY - (compact ? 16 : 24) + i, i * 2 + 1, 1);
      }

      // Snow floor
      ctx.fillStyle = isDark ? '#bfd7ff' : '#eff6ff';
      ctx.fillRect(0, groundY, width, height - groundY);
      ctx.fillStyle = isDark ? '#7090c8' : '#bfdbfe';
      ctx.fillRect(0, groundY + 4, width, height - groundY - 4);

      // Mascot
      const currentMascot = mascotRef.current;
      if (currentMascot) {
        const jumpOffset = jumpTicksRef.current > 0 ? -2 : 0;
        if (jumpTicksRef.current > 0) jumpTicksRef.current -= 1;
        drawPixelFlame({
          ctx,
          anchorX: Math.floor(width / 2),
          anchorY: compact ? 42 : 66,
          scale: compact ? 1 : 2,
          tick,
          stageId: currentMascot.stageId,
          heatTier: currentMascot.heatTier,
          flameColor: currentMascot.flameColor,
          accessory: currentMascot.accessory,
          mood: currentMascot.mood,
          microScene: currentMascot.microScene,
          jumpOffsetPx: jumpOffset,
          showHalo: true,
          showGroundPool: true,
        });
      }

      tick += 1;
    };

    drawFrame();
    let timerId: number | null = null;
    const startLoop = () => {
      if (timerId === null && !document.hidden) {
        timerId = window.setInterval(drawFrame, 125);
      }
    };
    const stopLoop = () => {
      if (timerId !== null) {
        window.clearInterval(timerId);
        timerId = null;
      }
    };
    const handleVisibility = () => {
      if (document.hidden) stopLoop();
      else startLoop();
    };
    startLoop();
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      stopLoop();
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [colorScheme, isActive, compact, resolvedStyle]);

  if (resolvedStyle === 'glass') {
    return (
      <SmoothAuroraScene
        colorScheme={colorScheme}
        interfaceStyle="glass"
        isActive={isActive}
        compact={compact}
        embedded={embedded}
        mascot={mascot}
      />
    );
  }

  return (
    <div
      className={embedded ? 'h-full w-full overflow-hidden' : 'overflow-hidden border-2'}
      style={embedded ? undefined : { borderColor: 'var(--pf-border)' }}
    >
      <div
        className={`relative w-full overflow-hidden ${
          embedded
            ? 'h-full'
            : compact
              ? 'h-[112px] min-h-[112px] max-h-[112px]'
              : 'h-[210px] min-h-[210px] max-h-[210px]'
        }`}
      >
        <canvas
          ref={canvasRef}
          className="pixel-canvas absolute inset-0 block h-full w-full object-cover object-center"
          aria-label="Сцена: Северное сияние"
        />
      </div>
    </div>
  );
};
