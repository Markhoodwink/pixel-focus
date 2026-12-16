import React, { useEffect, useRef } from 'react';
import { useInterfaceStyle } from '../../theme/interfaceStyleContext';
import { drawPixelFlame } from '../mascot/flameSprites';
import { SceneMascotConfig, SceneProps } from './sceneTypes';
import { SmoothTropicalForestScene } from './SmoothTropicalForestScene';

interface Firefly {
  x: number;
  y: number;
  phase: number;
}

interface Ember {
  x: number;
  y: number;
  speed: number;
  phase: number;
}

export const TropicalForestScene: React.FC<SceneProps> = ({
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

    const fireflies: Firefly[] = Array.from({ length: compact ? 10 : 18 }, (_, idx) => ({
      x: 16 + ((idx * 29) % (width - 32)),
      y: 12 + ((idx * 11) % (height - 26)),
      phase: idx * 1.1,
    }));

    const embers: Ember[] = Array.from({ length: compact ? 6 : 10 }, (_, idx) => ({
      x: (idx % 5) - 2,
      y: idx * 2.5,
      speed: 0.35 + (idx % 3) * 0.14,
      phase: idx * 0.9,
    }));

    let tick = 0;

    const drawPalm = (
      baseX: number,
      groundY: number,
      trunkH: number,
      sway: number,
      trunkColor: string,
      leafDark: string,
      leafLight: string,
    ) => {
      if (!ctx) return;
      for (let i = 0; i < trunkH; i += 2) {
        const offsetX = Math.round((i / trunkH) * sway);
        ctx.fillStyle = trunkColor;
        ctx.fillRect(baseX + offsetX, groundY - i - 2, 2, 2);
      }
      const topX = baseX + sway;
      const topY = groundY - trunkH - 1;
      ctx.fillStyle = leafDark;
      ctx.fillRect(topX - 12, topY + 1, 11, 2);
      ctx.fillRect(topX - 14, topY + 3, 6, 2);
      ctx.fillRect(topX + 2, topY + 1, 11, 2);
      ctx.fillRect(topX + 8, topY + 3, 6, 2);
      ctx.fillStyle = leafLight;
      ctx.fillRect(topX - 9, topY - 1, 9, 2);
      ctx.fillRect(topX + 1, topY - 1, 9, 2);
      ctx.fillRect(topX - 4, topY - 3, 9, 2);
    };

    const drawBushCluster = (
      x: number,
      y: number,
      w: number,
      h: number,
      backColor: string,
      frontColor: string,
    ) => {
      if (!ctx) return;
      ctx.fillStyle = backColor;
      ctx.fillRect(x, y - h, w, h);
      ctx.fillRect(x + 3, y - h - 3, Math.max(4, w - 6), 3);
      ctx.fillStyle = frontColor;
      ctx.fillRect(x + 2, y - Math.floor(h * 0.65), Math.max(4, w - 4), Math.floor(h * 0.65));
    };

    const drawFrame = () => {
      if (!ctx) return;
      const isDark = colorScheme === 'dark';

      const skyBands = isDark
        ? ['#131d0c', '#1c2b12', '#283618', '#33451f', '#415727']
        : ['#d89d58', '#e8be80', '#f5dda6', '#fbf0cc', '#fefae0'];

      const farCanopy = isDark ? '#1d2a11' : '#748244';
      const midFoliage = isDark ? '#283618' : '#606c38';
      const deepFoliage = isDark ? '#151e0c' : '#283618';
      const leafHighlight = isDark ? '#606c38' : '#7b8a49';
      const groundTop = isDark ? '#354720' : '#606c38';
      const groundDeep = isDark ? '#1c2710' : '#465127';

      const bandH = Math.ceil(height / skyBands.length);
      skyBands.forEach((bandColor, idx) => {
        ctx.fillStyle = bandColor;
        ctx.fillRect(0, idx * bandH, width, bandH + 1);
      });

      // Sun / Moon + subtle clouds or stars
      if (isDark) {
        ctx.fillStyle = '#fefae0';
        ctx.fillRect(compact ? 148 : 254, 7, 6, 6);
        ctx.fillStyle = skyBands[0];
        ctx.fillRect(compact ? 151 : 257, 7, 3, 4);
        const stars = compact
          ? [
              [24, 7],
              [70, 5],
              [118, 9],
            ]
          : [
              [34, 8],
              [84, 6],
              [142, 9],
              [194, 5],
              [224, 11],
              [290, 7],
            ];
        for (const [sx, sy] of stars) {
          if ((tick + sx) % 10 < 7) {
            ctx.fillStyle = '#fefae0';
            ctx.fillRect(sx, sy, 1, 1);
          }
        }
      } else {
        const sunX = compact ? 144 : 246;
        ctx.fillStyle = 'rgba(254, 250, 224, 0.55)';
        ctx.fillRect(sunX - 2, 6, 12, 12);
        ctx.fillStyle = '#fefae0';
        ctx.fillRect(sunX, 8, 8, 8);
      }

      const groundY = compact ? height - 12 : height - 16;

      // Distant misty jungle canopy silhouettes (lowered behind center clearing so mascot pops)
      ctx.fillStyle = farCanopy;
      ctx.fillRect(0, groundY - 12, compact ? 48 : 104, 12);
      ctx.fillRect(compact ? 136 : 216, groundY - 14, compact ? 48 : 104, 14);
      ctx.fillRect(compact ? 48 : 104, groundY - 4, compact ? 88 : 112, 4);

      // Palms framing the clearing
      const sway = Math.round(Math.sin(tick / 6) * (isActive ? 1.5 : 0.8));
      if (compact) {
        drawPalm(24, groundY, 22, sway, '#283618', midFoliage, leafHighlight);
        drawPalm(156, groundY, 24, -sway, '#283618', midFoliage, leafHighlight);
      } else {
        drawPalm(28, groundY, 28, sway, '#283618', midFoliage, leafHighlight);
        drawPalm(88, groundY, 34, sway, '#283618', midFoliage, leafHighlight);
        drawPalm(232, groundY, 33, -sway, '#283618', midFoliage, leafHighlight);
        drawPalm(290, groundY, 27, -sway, '#283618', midFoliage, leafHighlight);
      }

      // Layered lush midground bushes
      drawBushCluster(0, groundY, compact ? 30 : 62, compact ? 9 : 13, deepFoliage, midFoliage);
      drawBushCluster(
        compact ? 150 : 254,
        groundY,
        compact ? 34 : 66,
        compact ? 10 : 14,
        deepFoliage,
        midFoliage,
      );

      // Mossy jungle floor
      ctx.fillStyle = groundTop;
      ctx.fillRect(0, groundY, width, height - groundY);
      ctx.fillStyle = deepFoliage;
      ctx.fillRect(0, groundY, width, 1);
      ctx.fillStyle = groundDeep;
      ctx.fillRect(0, groundY + (compact ? 6 : 9), width, height - groundY);

      // Cozy clearing campfire centered in foreground
      const fx = Math.floor(width / 2);
      const fy = groundY + (compact ? 4 : 7);

      // Warm ground light pool
      ctx.fillStyle = isActive ? 'rgba(221, 161, 94, 0.35)' : 'rgba(221, 161, 94, 0.2)';
      ctx.fillRect(fx - (compact ? 14 : 26), fy - 1, compact ? 28 : 52, compact ? 4 : 6);

      // Campfire stones & crossed logs
      ctx.fillStyle = deepFoliage;
      ctx.fillRect(fx - (compact ? 9 : 16), fy - 2, compact ? 18 : 32, 3);
      ctx.fillStyle = '#bc6c25';
      ctx.fillRect(fx - (compact ? 5 : 10), fy - 3, compact ? 10 : 20, 2);

      // Find nearest visible firefly so mascot tracks it with its eyes
      let nearestDx = 0;
      let nearestDy = 0;
      let bestDist = Infinity;
      const fireflyPositions: Array<{ x: number; y: number; visible: boolean }> = [];
      const eyeTargetY = fy - (compact ? 9 : 18);
      for (const ff of fireflies) {
        const visible = (tick + Math.floor(ff.phase)) % 9 < 6 && (isDark || isActive);
        const dy = Math.round(Math.sin(tick * 0.25 + ff.phase) * 1.5);
        const dx = Math.round(Math.cos(tick * 0.18 + ff.phase) * 1);
        const px = ff.x + dx;
        const py = ff.y + dy;
        fireflyPositions.push({ x: px, y: py, visible });
        if (visible) {
          const dist = Math.hypot(px - fx, py - eyeTargetY);
          if (dist < bestDist) {
            bestDist = dist;
            nearestDx = px - fx;
            nearestDy = py - eyeTargetY;
          }
        }
      }

      const eyeLookOffset: { x: -1 | 0 | 1; y: -1 | 0 | 1 } = {
        x: nearestDx > 10 ? 1 : nearestDx < -10 ? -1 : 0,
        y: nearestDy > 8 ? 1 : nearestDy < -8 ? -1 : 0,
      };

      const currentMascot = mascotRef.current;
      if (currentMascot) {
        const jumpOffsetPx = jumpTicksRef.current > 0 ? -2 : 0;
        if (jumpTicksRef.current > 0) {
          jumpTicksRef.current -= 1;
        }
        drawPixelFlame({
          ctx,
          anchorX: fx,
          anchorY: fy - 1,
          scale: compact ? 1 : 2,
          tick,
          stageId: currentMascot.stageId,
          heatTier: currentMascot.heatTier,
          flameColor: currentMascot.flameColor,
          accessory: currentMascot.accessory,
          mood: currentMascot.mood,
          microScene: currentMascot.microScene,
          eyeLookOffset,
          jumpOffsetPx,
          showHalo: true,
          showGroundPool: true,
        });
      } else {
        // Fallback flickering flame
        const flameH = isActive ? 8 + (tick % 4) : 5 + (tick % 2);
        ctx.fillStyle = '#bc6c25';
        ctx.fillRect(fx - 4, fy - 3 - flameH, 8, flameH);
        ctx.fillStyle = '#dda15e';
        ctx.fillRect(fx - 3, fy - 2 - Math.max(3, flameH - 2), 6, Math.max(3, flameH - 2));
        ctx.fillStyle = '#fefae0';
        ctx.fillRect(fx - 1, fy - 5, 2, 3);
      }

      // Rising campfire embers
      for (const ember of embers) {
        const ey = fy - 5 - ember.y;
        const ex = fx + ember.x + Math.round(Math.sin(tick * 0.2 + ember.phase) * 2);
        if (ey > 4) {
          ctx.fillStyle = ember.y < 10 ? '#fefae0' : '#dda15e';
          ctx.fillRect(Math.round(ex), Math.round(ey), 1, 1);
        }
        ember.y += ember.speed * (isActive ? 1.3 : 0.7);
        if (ember.y > (compact ? 22 : 34)) {
          ember.y = 0;
        }
      }

      // Foreground fern tufts on edges
      ctx.fillStyle = deepFoliage;
      ctx.fillRect(6, groundY - 3, 8, 4);
      ctx.fillRect(width - 14, groundY - 3, 8, 4);
      ctx.fillStyle = leafHighlight;
      ctx.fillRect(8, groundY - 4, 4, 2);
      ctx.fillRect(width - 12, groundY - 4, 4, 2);

      // Warm bobbing fireflies
      for (const ff of fireflyPositions) {
        if (ff.visible) {
          ctx.fillStyle = isDark ? '#fefae0' : '#dda15e';
          ctx.fillRect(ff.x, ff.y, 1, 1);
        }
      }

      tick += 1;
    };

    const FRAME_INTERVAL_MS = 84; // ~12 FPS retro pixel-art pacing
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
  }, [resolvedStyle, colorScheme, isActive, compact]);

  if (resolvedStyle === 'glass') {
    return (
      <SmoothTropicalForestScene
        colorScheme={colorScheme}
        isActive={isActive}
        compact={compact}
        embedded={embedded}
        mascot={mascot}
      />
    );
  }

  return (
    <div className="pixel-panel overflow-hidden">
      <div
        className={`relative w-full overflow-hidden ${
          compact
            ? 'h-[112px] min-h-[112px] max-h-[112px]'
            : 'h-[210px] min-h-[210px] max-h-[210px]'
        }`}
      >
        <canvas
          ref={canvasRef}
          className="pixel-canvas absolute inset-0 block h-full w-full object-cover object-center"
          aria-label="Пиксельная сцена: Тропический лес"
        />
      </div>
    </div>
  );
};
