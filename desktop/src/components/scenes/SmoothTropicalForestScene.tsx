import React, { useEffect, useRef } from 'react';
import { drawSmoothFlame } from '../mascot/smoothFlameRenderer';
import { SceneMascotConfig, SceneProps } from './sceneTypes';

interface SmoothFirefly {
  x: number;
  y: number;
  phase: number;
  speed: number;
}

interface SmoothEmber {
  xOffset: number;
  y: number;
  speed: number;
  phase: number;
}

function drawSmoothPalm(
  ctx: CanvasRenderingContext2D,
  baseX: number,
  groundY: number,
  height: number,
  leanX: number,
  sway: number,
  trunkColor: string,
  frondColor: string,
  highlightColor: string,
): void {
  const topX = baseX + leanX + sway;
  const topY = groundY - height;

  ctx.save();
  ctx.strokeStyle = trunkColor;
  ctx.lineWidth = Math.max(4, height * 0.08);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(baseX, groundY + 4);
  ctx.quadraticCurveTo(baseX + leanX * 0.45, groundY - height * 0.55, topX, topY);
  ctx.stroke();

  const frondAngles = [-2.6, -2.05, -1.2, -0.5, 0.35];
  frondAngles.forEach((angle, idx) => {
    const len = height * (0.44 + (idx % 2) * 0.08);
    const tipX = topX + Math.cos(angle + sway * 0.012) * len;
    const tipY = topY + Math.sin(angle + sway * 0.012) * len + len * 0.25;
    const ctrlX = (topX + tipX) / 2;
    const ctrlY = Math.min(topY, tipY) - len * 0.22;

    ctx.strokeStyle = idx % 2 === 0 ? frondColor : highlightColor;
    ctx.lineWidth = Math.max(3, height * 0.06);
    ctx.beginPath();
    ctx.moveTo(topX, topY);
    ctx.quadraticCurveTo(ctrlX, ctrlY, tipX, tipY);
    ctx.stroke();
  });

  ctx.restore();
}

export const SmoothTropicalForestScene: React.FC<SceneProps> = ({
  colorScheme,
  isActive,
  compact = false,
  mascot,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const mascotRef = useRef<SceneMascotConfig | undefined>(mascot);
  const jumpRef = useRef(0);

  useEffect(() => {
    mascotRef.current = mascot;
  }, [mascot]);

  useEffect(() => {
    if (mascot?.pokeTick) {
      jumpRef.current = 4;
    }
  }, [mascot?.pokeTick]);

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

    const width = compact ? 368 : 640;
    const height = compact ? 110 : 200;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);

    const fireflies: SmoothFirefly[] = Array.from(
      { length: compact ? 12 : 22 },
      (_, idx) => ({
        x: 28 + ((idx * 57) % (width - 56)),
        y: 20 + ((idx * 23) % (height - 52)),
        phase: idx * 1.1,
        speed: 0.7 + (idx % 3) * 0.25,
      }),
    );

    const embers: SmoothEmber[] = Array.from(
      { length: compact ? 8 : 14 },
      (_, idx) => ({
        xOffset: ((idx % 7) - 3) * (compact ? 3 : 5),
        y: idx * (compact ? 4 : 6),
        speed: 0.7 + (idx % 3) * 0.28,
        phase: idx * 0.85,
      }),
    );

    let phase = 0;

    const drawFrame = () => {
      if (!ctx) return;
      ctx.save();
      ctx.scale(dpr, dpr);

      const isDeepDark = colorScheme === 'dark';

      // Deep nocturnal rainforest sky gradient
      const skyGrad = ctx.createLinearGradient(0, 0, 0, height);
      skyGrad.addColorStop(0, isDeepDark ? '#030810' : '#051019');
      skyGrad.addColorStop(0.55, isDeepDark ? '#071620' : '#0a1f2b');
      skyGrad.addColorStop(1, isDeepDark ? '#0c242b' : '#113039');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, width, height);

      // Moon & starry night sky
      const moonX = compact ? 304 : 520;
      const moonY = compact ? 20 : 32;
      const moonHalo = ctx.createRadialGradient(moonX, moonY, 3, moonX, moonY, compact ? 28 : 46);
      moonHalo.addColorStop(0, 'rgba(207, 250, 254, 0.28)');
      moonHalo.addColorStop(1, 'rgba(207, 250, 254, 0)');
      ctx.fillStyle = moonHalo;
      ctx.beginPath();
      ctx.arc(moonX, moonY, compact ? 28 : 46, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ecfeff';
      ctx.beginPath();
      ctx.arc(moonX, moonY, compact ? 7 : 12, 0, Math.PI * 2);
      ctx.fill();

      const stars = compact
        ? [
            [42, 16],
            [118, 20],
            [216, 14],
          ]
        : [
            [68, 20],
            [164, 15],
            [268, 24],
            [382, 14],
            [448, 28],
            [584, 18],
          ];
      for (const [sx, sy] of stars) {
        const alpha = 0.4 + 0.5 * Math.sin(phase * 1.5 + sx * 0.08);
        ctx.fillStyle = `rgba(236, 254, 255, ${alpha})`;
        ctx.beginPath();
        ctx.arc(sx, sy, 1.3, 0, Math.PI * 2);
        ctx.fill();
      }

      const groundY = compact ? height - 22 : height - 38;

      // Distant misty forest canopy silhouettes
      ctx.fillStyle = 'rgba(9, 28, 34, 0.85)';
      ctx.beginPath();
      ctx.moveTo(0, groundY);
      ctx.quadraticCurveTo(width * 0.16, groundY - (compact ? 28 : 48), width * 0.34, groundY - 8);
      ctx.quadraticCurveTo(width * 0.5, groundY - (compact ? 14 : 24), width * 0.68, groundY - 10);
      ctx.quadraticCurveTo(width * 0.84, groundY - (compact ? 32 : 52), width, groundY - 6);
      ctx.lineTo(width, height);
      ctx.lineTo(0, height);
      ctx.closePath();
      ctx.fill();

      // Framing tropical palm trees
      const sway = Math.sin(phase * 0.9) * (isActive ? 4.5 : 2.2);
      if (compact) {
        drawSmoothPalm(ctx, 44, groundY, 54, 12, sway, '#132a2e', '#1a4242', '#265c54');
        drawSmoothPalm(ctx, 322, groundY, 58, -14, -sway, '#132a2e', '#1a4242', '#265c54');
      } else {
        drawSmoothPalm(ctx, 56, groundY, 84, 22, sway, '#132a2e', '#193d3d', '#255a51');
        drawSmoothPalm(ctx, 168, groundY, 102, 16, sway * 0.8, '#132a2e', '#1d4845', '#2a665b');
        drawSmoothPalm(ctx, 470, groundY, 98, -16, -sway * 0.8, '#132a2e', '#1d4845', '#2a665b');
        drawSmoothPalm(ctx, 580, groundY, 80, -22, -sway, '#132a2e', '#193d3d', '#255a51');
      }

      // Lush mossy ground
      const floorGrad = ctx.createLinearGradient(0, groundY - 4, 0, height);
      floorGrad.addColorStop(0, '#163532');
      floorGrad.addColorStop(1, '#091818');
      ctx.fillStyle = floorGrad;
      ctx.fillRect(0, groundY, width, height - groundY);

      // Campfire center & warm ambient light pool
      const fx = width / 2;
      const fy = groundY + (compact ? 10 : 16);

      const firePool = ctx.createRadialGradient(fx, fy, 6, fx, fy, compact ? 75 : 140);
      firePool.addColorStop(
        0,
        isActive ? 'rgba(255, 158, 0, 0.34)' : 'rgba(255, 158, 0, 0.20)',
      );
      firePool.addColorStop(0.55, 'rgba(255, 107, 0, 0.10)');
      firePool.addColorStop(1, 'rgba(255, 107, 0, 0)');
      ctx.fillStyle = firePool;
      ctx.beginPath();
      ctx.ellipse(fx, fy, compact ? 75 : 140, compact ? 14 : 24, 0, 0, Math.PI * 2);
      ctx.fill();

      // Campfire stones
      ctx.fillStyle = '#1e293b';
      for (let i = -3; i <= 3; i += 1) {
        const sx = fx + i * (compact ? 5.5 : 9.5);
        const sy = fy + Math.abs(i) * 0.6;
        ctx.beginPath();
        ctx.ellipse(sx, sy, compact ? 4.2 : 7, compact ? 2.4 : 4, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Find nearest visible firefly so mascot tracks it with its eyes
      let nearestDx = 0;
      let nearestDy = 0;
      let bestDist = Infinity;
      const eyeRefY = fy - (compact ? 22 : 42);
      const fireflyCoords: Array<{ x: number; y: number; alpha: number }> = [];

      for (const ff of fireflies) {
        const pulse = 0.5 + 0.5 * Math.sin(phase * 1.9 + ff.phase);
        const px = ff.x + Math.cos(phase * 0.8 * ff.speed + ff.phase) * (compact ? 6 : 11);
        const py = ff.y + Math.sin(phase * 1.1 * ff.speed + ff.phase) * (compact ? 4 : 8);
        const visibleAlpha = (isDeepDark || isActive ? 0.95 : 0.65) * (0.35 + pulse * 0.65);
        fireflyCoords.push({ x: px, y: py, alpha: visibleAlpha });
        if (visibleAlpha > 0.45) {
          const dist = Math.hypot(px - fx, py - eyeRefY);
          if (dist < bestDist) {
            bestDist = dist;
            nearestDx = px - fx;
            nearestDy = py - eyeRefY;
          }
        }
      }

      const eyeLookOffset = {
        x: Math.max(-1, Math.min(1, nearestDx / 80)),
        y: Math.max(-1, Math.min(1, nearestDy / 55)),
      };

      const currentMascot = mascotRef.current;
      if (currentMascot) {
        const jumpOffsetPx = jumpRef.current > 0 ? -jumpRef.current : 0;
        if (jumpRef.current > 0) {
          jumpRef.current = Math.max(0, jumpRef.current - 0.6);
        }
        drawSmoothFlame({
          ctx,
          anchorX: fx,
          anchorY: fy - (compact ? 2 : 3),
          size: compact ? 52 : 96,
          phase,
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
      }

      // Rising glowing embers
      for (const ember of embers) {
        const maxRise = compact ? 48 : 88;
        const life = ember.y / maxRise;
        const ey = fy - 12 - ember.y;
        const ex = fx + ember.xOffset + Math.sin(phase * 1.6 + ember.phase) * (compact ? 5 : 9);
        if (ey > 6) {
          ctx.fillStyle = `rgba(255, 200, 92, ${Math.max(0, 1 - life) * 0.85})`;
          ctx.beginPath();
          ctx.arc(ex, ey, compact ? 1.4 : 2.1, 0, Math.PI * 2);
          ctx.fill();
        }
        ember.y += ember.speed * (isActive ? 1.2 : 0.75);
        if (ember.y > maxRise) {
          ember.y = 0;
        }
      }

      // Foreground fern silhouettes framing edges
      ctx.fillStyle = '#0d2624';
      ctx.beginPath();
      ctx.ellipse(compact ? 14 : 26, groundY + 4, compact ? 24 : 42, compact ? 10 : 18, -0.25, 0, Math.PI * 2);
      ctx.ellipse(width - (compact ? 14 : 26), groundY + 4, compact ? 24 : 42, compact ? 10 : 18, 0.25, 0, Math.PI * 2);
      ctx.fill();

      // Glowing bokeh fireflies
      for (const ff of fireflyCoords) {
        ctx.save();
        ctx.globalAlpha = ff.alpha;
        const glow = ctx.createRadialGradient(ff.x, ff.y, 0.5, ff.x, ff.y, compact ? 5.5 : 9);
        glow.addColorStop(0, '#fff2cc');
        glow.addColorStop(0.45, 'rgba(255, 209, 102, 0.65)');
        glow.addColorStop(1, 'rgba(255, 158, 0, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(ff.x, ff.y, compact ? 5.5 : 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      ctx.restore();
      phase += 0.11;
    };

    const FRAME_INTERVAL_MS = 55; // ~18 FPS smooth animation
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
  }, [colorScheme, isActive, compact]);

  return (
    <div className="glass-panel overflow-hidden">
      <canvas
        ref={canvasRef}
        className={`block w-full object-cover object-center ${
          compact ? 'h-[82px]' : 'h-[172px] sm:h-[204px]'
        }`}
        aria-label="Сцена: Тропический лес"
      />
    </div>
  );
};
