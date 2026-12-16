import React, { useEffect, useRef, useState } from 'react';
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
  ctx.lineWidth = Math.max(3.5, height * 0.08);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(baseX, groundY + 4);
  ctx.quadraticCurveTo(baseX + leanX * 0.45, groundY - height * 0.55, topX, topY);
  ctx.stroke();

  const frondAngles = [-2.75, -2.18, -1.5, -0.82, -0.25, 0.35];
  frondAngles.forEach((angle, idx) => {
    const len = height * (0.42 + (idx % 2) * 0.09);
    const tipX = topX + Math.cos(angle + sway * 0.012) * len;
    const tipY = topY + Math.sin(angle + sway * 0.012) * len + len * 0.26;
    const ctrlX = (topX + tipX) / 2;
    const ctrlY = Math.min(topY, tipY) - len * 0.24;

    ctx.strokeStyle = idx % 2 === 0 ? frondColor : highlightColor;
    ctx.lineWidth = Math.max(2.6, height * 0.055);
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
  embedded = false,
  mascot,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const mascotRef = useRef<SceneMascotConfig | undefined>(mascot);
  const jumpRef = useRef(0);
  const [size, setSize] = useState<{ width: number; height: number }>(() =>
    compact ? { width: 320, height: 116 } : { width: 440, height: 216 },
  );

  useEffect(() => {
    mascotRef.current = mascot;
  }, [mascot]);

  useEffect(() => {
    if (mascot?.pokeTick) {
      jumpRef.current = 4;
    }
  }, [mascot?.pokeTick]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 40 && rect.height > 40) {
        setSize({
          width: Math.round(rect.width),
          height: Math.round(rect.height),
        });
      }
    };
    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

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

    const { width, height } = size;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);

    const fireflies: SmoothFirefly[] = Array.from(
      { length: compact ? 12 : 20 },
      (_, idx) => ({
        x: 24 + ((idx * 57) % Math.max(48, width - 48)),
        y: 18 + ((idx * 23) % Math.max(36, height - 48)),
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
      const bottomMargin = Math.max(compact ? 18 : 38, height * 0.19);
      const topHeadroom = Math.max(compact ? 24 : 58, height * 0.27);
      const mascotSize = Math.min(
        compact ? 54 : 96,
        Math.max(36, (height - bottomMargin - topHeadroom) / 1.22),
      );
      const fx = width * 0.5;
      const fy = height - bottomMargin;
      const groundY = Math.min(height - (compact ? 22 : 44), fy - (compact ? 5 : 10));

      // Nocturnal emerald rainforest sky (dark) / sunlit misty canopy sky (light)
      const skyGrad = ctx.createLinearGradient(0, 0, 0, height);
      skyGrad.addColorStop(0, isDeepDark ? '#030810' : '#7bc4b6');
      skyGrad.addColorStop(0.55, isDeepDark ? '#071822' : '#b2dfd2');
      skyGrad.addColorStop(1, isDeepDark ? '#0c262d' : '#dff2e6');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, width, height);

      // Moon & starry sky safely inside bounds
      const moonR = compact ? 7 : 11.5;
      const moonX = width * 0.82;
      const moonY = Math.max(moonR + 10, height * 0.17);
      const moonHalo = ctx.createRadialGradient(moonX, moonY, 3, moonX, moonY, moonR * 3.2);
      moonHalo.addColorStop(0, 'rgba(207, 250, 254, 0.30)');
      moonHalo.addColorStop(1, 'rgba(207, 250, 254, 0)');
      ctx.fillStyle = moonHalo;
      ctx.beginPath();
      ctx.arc(moonX, moonY, moonR * 3.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ecfeff';
      ctx.beginPath();
      ctx.arc(moonX, moonY, moonR, 0, Math.PI * 2);
      ctx.fill();

      const starRatios: Array<[number, number]> = [
        [0.11, 0.14],
        [0.26, 0.10],
        [0.42, 0.17],
        [0.59, 0.11],
        [0.70, 0.21],
        [0.92, 0.14],
      ];
      for (const [rx, ry] of starRatios) {
        const sx = width * rx;
        const sy = Math.max(10, height * ry);
        const alpha = 0.4 + 0.5 * Math.sin(phase * 1.5 + sx * 0.08);
        ctx.fillStyle = `rgba(236, 254, 255, ${alpha})`;
        ctx.beginPath();
        ctx.arc(sx, sy, 1.3, 0, Math.PI * 2);
        ctx.fill();
      }

      // Misty far & mid forest canopy silhouettes
      ctx.fillStyle = isDeepDark ? 'rgba(8, 29, 34, 0.84)' : 'rgba(56, 118, 98, 0.42)';
      ctx.beginPath();
      ctx.moveTo(0, groundY);
      ctx.quadraticCurveTo(width * 0.16, groundY - (compact ? 22 : 46), width * 0.34, groundY - 8);
      ctx.quadraticCurveTo(width * 0.5, groundY - (compact ? 12 : 24), width * 0.68, groundY - 10);
      ctx.quadraticCurveTo(width * 0.84, groundY - (compact ? 24 : 50), width, groundY - 6);
      ctx.lineTo(width, height);
      ctx.lineTo(0, height);
      ctx.closePath();
      ctx.fill();

      // Framing tropical palms (proportional height so compact fronds never clip)
      const sway = Math.sin(phase * 0.9) * (isActive ? 4.2 : 2.1);
      if (compact) {
        const palmH1 = Math.max(26, groundY * 0.62);
        const palmH2 = Math.max(28, groundY * 0.68);
        drawSmoothPalm(ctx, width * 0.12, groundY, palmH1, 8, sway, '#1b3d3a', '#23574f', '#2f7265');
        drawSmoothPalm(ctx, width * 0.88, groundY, palmH2, -9, -sway, '#1b3d3a', '#23574f', '#2f7265');
      } else {
        drawSmoothPalm(ctx, width * 0.09, groundY, 74, 16, sway, '#132a2e', '#193d3d', '#255a51');
        drawSmoothPalm(ctx, width * 0.24, groundY, 92, 12, sway * 0.8, '#132a2e', '#1d4845', '#2a665b');
        drawSmoothPalm(ctx, width * 0.76, groundY, 88, -12, -sway * 0.8, '#132a2e', '#1d4845', '#2a665b');
        drawSmoothPalm(ctx, width * 0.91, groundY, 72, -16, -sway, '#132a2e', '#193d3d', '#255a51');
      }

      // Lush mossy jungle clearing
      const floorGrad = ctx.createLinearGradient(0, groundY - 4, 0, height);
      floorGrad.addColorStop(0, '#183c38');
      floorGrad.addColorStop(0.5, '#102826');
      floorGrad.addColorStop(1, '#081616');
      ctx.fillStyle = floorGrad;
      ctx.beginPath();
      ctx.moveTo(0, groundY + 3);
      ctx.quadraticCurveTo(width * 0.28, groundY - 4, width * 0.5, groundY);
      ctx.quadraticCurveTo(width * 0.75, groundY + 4, width, groundY - 2);
      ctx.lineTo(width, height);
      ctx.lineTo(0, height);
      ctx.closePath();
      ctx.fill();

      // Campfire stones & warm ground pool
      const firePool = ctx.createRadialGradient(fx, fy, 6, fx, fy, compact ? 75 : 130);
      firePool.addColorStop(
        0,
        isActive ? 'rgba(255, 158, 0, 0.36)' : 'rgba(255, 158, 0, 0.22)',
      );
      firePool.addColorStop(0.55, 'rgba(255, 107, 0, 0.10)');
      firePool.addColorStop(1, 'rgba(255, 107, 0, 0)');
      ctx.fillStyle = firePool;
      ctx.beginPath();
      ctx.ellipse(fx, fy + 2, compact ? 75 : 130, compact ? 13 : 22, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#1e293b';
      for (let i = -3; i <= 3; i += 1) {
        const sx = fx + i * (compact ? 5.5 : 8.5);
        const sy = fy + 2 + Math.abs(i) * 0.5;
        ctx.beginPath();
        ctx.ellipse(sx, sy, compact ? 4 : 6.2, compact ? 2.2 : 3.4, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Nearest visible firefly eye-tracking
      let nearestDx = 0;
      let nearestDy = 0;
      let bestDist = Infinity;
      const eyeRefY = fy - mascotSize * 0.42;
      const fireflyCoords: Array<{ x: number; y: number; prevX: number; prevY: number; alpha: number }> = [];

      for (const ff of fireflies) {
        const pulse = 0.5 + 0.5 * Math.sin(phase * 1.9 + ff.phase);
        const px = ff.x + Math.cos(phase * 0.8 * ff.speed + ff.phase) * (compact ? 6 : 11);
        const py = ff.y + Math.sin(phase * 1.1 * ff.speed + ff.phase) * (compact ? 4 : 8);
        const prevX = ff.x + Math.cos((phase - 0.35) * 0.8 * ff.speed + ff.phase) * (compact ? 6 : 11);
        const prevY = ff.y + Math.sin((phase - 0.35) * 1.1 * ff.speed + ff.phase) * (compact ? 4 : 8);
        const visibleAlpha = (isDeepDark || isActive ? 0.95 : 0.72) * (0.35 + pulse * 0.65);
        fireflyCoords.push({ x: px, y: py, prevX, prevY, alpha: visibleAlpha });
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
          anchorY: fy,
          size: mascotSize,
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
        const maxRise = mascotSize * 0.9;
        const life = ember.y / maxRise;
        const ey = fy - 12 - ember.y;
        const ex = fx + ember.xOffset + Math.sin(phase * 1.6 + ember.phase) * (compact ? 5 : 9);
        if (ey > 8) {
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

      // Foreground framing ferns
      ctx.fillStyle = '#0d2624';
      ctx.beginPath();
      ctx.ellipse(compact ? 14 : 24, groundY + 6, compact ? 22 : 38, compact ? 9 : 16, -0.25, 0, Math.PI * 2);
      ctx.ellipse(width - (compact ? 14 : 24), groundY + 6, compact ? 22 : 38, compact ? 9 : 16, 0.25, 0, Math.PI * 2);
      ctx.fill();

      // Bokeh fireflies with soft light trails
      for (const ff of fireflyCoords) {
        ctx.save();
        ctx.globalAlpha = ff.alpha * 0.4;
        ctx.strokeStyle = 'rgba(255, 224, 130, 0.7)';
        ctx.lineWidth = compact ? 1.2 : 1.8;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(ff.prevX, ff.prevY);
        ctx.lineTo(ff.x, ff.y);
        ctx.stroke();

        ctx.globalAlpha = ff.alpha;
        const glow = ctx.createRadialGradient(ff.x, ff.y, 0.5, ff.x, ff.y, compact ? 5.5 : 8.5);
        glow.addColorStop(0, '#fff2cc');
        glow.addColorStop(0.45, 'rgba(255, 209, 102, 0.65)');
        glow.addColorStop(1, 'rgba(255, 158, 0, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(ff.x, ff.y, compact ? 5.5 : 8.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      ctx.restore();
      phase += 0.11;
    };

    const FRAME_INTERVAL_MS = 66; // ~15 FPS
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
  }, [colorScheme, isActive, compact, size]);

  const canvasNode = (
    <div ref={containerRef} className={embedded ? 'h-full w-full' : 'w-full'}>
      <canvas
        ref={canvasRef}
        className={
          embedded
            ? 'block h-full w-full'
            : `block w-full ${compact ? 'h-[110px]' : 'h-[196px] sm:h-[220px]'}`
        }
        aria-label="Сцена: Тропический лес"
      />
    </div>
  );

  if (embedded) {
    return canvasNode;
  }

  return <div className="glass-panel overflow-hidden">{canvasNode}</div>;
};
