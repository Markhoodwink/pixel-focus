import React, { useEffect, useRef, useState } from 'react';
import { drawSmoothFlame } from '../mascot/smoothFlameRenderer';
import { SceneMascotConfig, SceneProps } from './sceneTypes';

interface AuroraFlake {
  x: number;
  y: number;
  speed: number;
  phase: number;
  alpha: number;
}

export const SmoothAuroraScene: React.FC<SceneProps> = ({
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

    const flakes: AuroraFlake[] = Array.from(
      { length: compact ? 16 : 32 },
      (_, idx) => ({
        x: (idx * 43 + 17) % width,
        y: (idx * 29) % height,
        speed: 0.32 + (idx % 4) * 0.16,
        phase: idx * 0.9,
        alpha: 0.35 + (idx % 3) * 0.16,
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
      const mx = width * 0.5;
      const my = height - bottomMargin;
      const groundY = Math.min(height - (compact ? 22 : 44), my - (compact ? 5 : 10));

      // Deep arctic cosmos (dark) / crisp polar twilight (light)
      const skyGrad = ctx.createLinearGradient(0, 0, 0, height);
      skyGrad.addColorStop(0, isDeepDark ? '#050817' : '#739ce0');
      skyGrad.addColorStop(0.55, isDeepDark ? '#090d1f' : '#a8c6f5');
      skyGrad.addColorStop(1, isDeepDark ? '#161f47' : '#dbeafe');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, width, height);

      // Undulating aurora ribbons (teal & starlight lavender)
      for (let r = 0; r < 2; r += 1) {
        const ribbonGrad = ctx.createLinearGradient(0, height * 0.05, width, height * 0.52);
        if (r === 0) {
          ribbonGrad.addColorStop(0, 'rgba(45, 212, 191, 0)');
          ribbonGrad.addColorStop(
            0.35,
            isActive ? 'rgba(45, 212, 191, 0.34)' : 'rgba(45, 212, 191, 0.24)',
          );
          ribbonGrad.addColorStop(0.7, 'rgba(167, 139, 250, 0.22)');
          ribbonGrad.addColorStop(1, 'rgba(167, 139, 250, 0)');
        } else {
          ribbonGrad.addColorStop(0, 'rgba(167, 139, 250, 0)');
          ribbonGrad.addColorStop(0.45, 'rgba(167, 139, 250, 0.22)');
          ribbonGrad.addColorStop(0.8, 'rgba(45, 212, 191, 0.18)');
          ribbonGrad.addColorStop(1, 'rgba(45, 212, 191, 0)');
        }

        const baseRibbonY = height * (r === 0 ? 0.22 : 0.32);
        const wave = Math.sin(phase * 0.7 + r * 1.9) * (compact ? 6 : 12);
        const wave2 = Math.cos(phase * 0.55 + r * 2.4) * (compact ? 5 : 10);

        ctx.fillStyle = ribbonGrad;
        ctx.beginPath();
        ctx.moveTo(0, baseRibbonY + wave);
        ctx.bezierCurveTo(
          width * 0.3,
          baseRibbonY - (compact ? 14 : 26) + wave2,
          width * 0.65,
          baseRibbonY + (compact ? 12 : 22) - wave,
          width,
          baseRibbonY - wave2,
        );
        ctx.lineTo(width, baseRibbonY + (compact ? 22 : 42));
        ctx.bezierCurveTo(
          width * 0.65,
          baseRibbonY + (compact ? 30 : 54) - wave,
          width * 0.3,
          baseRibbonY + (compact ? 10 : 18) + wave2,
          0,
          baseRibbonY + (compact ? 22 : 40) + wave,
        );
        ctx.closePath();
        ctx.fill();
      }

      // Twinkling arctic stars
      const starCoords: Array<[number, number, number]> = [
        [0.08, 0.14, 1.3],
        [0.19, 0.24, 1.0],
        [0.31, 0.11, 1.4],
        [0.44, 0.19, 1.1],
        [0.58, 0.12, 1.4],
        [0.72, 0.21, 1.1],
        [0.83, 0.14, 1.5],
        [0.92, 0.24, 1.2],
      ];
      for (const [rx, ry, sr] of starCoords) {
        const sx = width * rx;
        const sy = Math.max(8, height * ry);
        const twinkle = 0.45 + 0.55 * Math.sin(phase * 1.6 + sx * 0.11);
        ctx.fillStyle = `rgba(226, 241, 255, ${twinkle})`;
        ctx.beginPath();
        ctx.arc(sx, sy, compact ? sr * 0.85 : sr, 0, Math.PI * 2);
        ctx.fill();
      }

      // Arctic mountain ridge silhouette
      ctx.fillStyle = isDeepDark ? 'rgba(18, 28, 66, 0.84)' : 'rgba(99, 128, 186, 0.55)';
      ctx.beginPath();
      ctx.moveTo(0, groundY + 2);
      ctx.lineTo(width * 0.14, groundY - (compact ? 24 : 44));
      ctx.lineTo(width * 0.30, groundY - (compact ? 8 : 16));
      ctx.lineTo(width * 0.48, groundY - (compact ? 28 : 50));
      ctx.lineTo(width * 0.66, groundY - (compact ? 11 : 20));
      ctx.lineTo(width * 0.85, groundY - (compact ? 25 : 46));
      ctx.lineTo(width, groundY - 6);
      ctx.lineTo(width, height);
      ctx.lineTo(0, height);
      ctx.closePath();
      ctx.fill();

      // Frosted snow foreground
      const snowGrad = ctx.createLinearGradient(0, groundY - 6, 0, height);
      snowGrad.addColorStop(0, isDeepDark ? '#cfe2ff' : '#eef5ff');
      snowGrad.addColorStop(0.45, isDeepDark ? '#8ba7d9' : '#c7dbf9');
      snowGrad.addColorStop(1, isDeepDark ? '#2b3d70' : '#94b3e5');
      ctx.fillStyle = snowGrad;
      ctx.beginPath();
      ctx.moveTo(0, groundY + 4);
      ctx.quadraticCurveTo(width * 0.25, groundY - 5, width * 0.5, groundY);
      ctx.quadraticCurveTo(width * 0.78, groundY + 5, width, groundY - 2);
      ctx.lineTo(width, height);
      ctx.lineTo(0, height);
      ctx.closePath();
      ctx.fill();

      // Stargazing amber lantern on the left
      const lx = width * 0.15;
      const ly = groundY + 1;
      const postH = compact ? 18 : 30;
      ctx.strokeStyle = isDeepDark ? '#334155' : '#475569';
      ctx.lineWidth = compact ? 1.8 : 2.6;
      ctx.beginPath();
      ctx.moveTo(lx, ly);
      ctx.lineTo(lx, ly - postH);
      ctx.lineTo(lx + (compact ? 6 : 10), ly - postH);
      ctx.stroke();

      const lampX = lx + (compact ? 6 : 10);
      const lampY = ly - postH + (compact ? 4 : 6);
      const lampGlow = ctx.createRadialGradient(
        lampX,
        lampY,
        1,
        lampX,
        lampY,
        compact ? 16 : 26,
      );
      lampGlow.addColorStop(0, 'rgba(245, 158, 11, 0.75)');
      lampGlow.addColorStop(1, 'rgba(245, 158, 11, 0)');
      ctx.fillStyle = lampGlow;
      ctx.beginPath();
      ctx.arc(lampX, lampY, compact ? 16 : 26, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.arc(lampX, lampY, compact ? 2.6 : 4, 0, Math.PI * 2);
      ctx.fill();

      // Centered unclipped Flame Mascot casting warm amber glow onto snow
      const currentMascot = mascotRef.current;
      if (currentMascot) {
        const jumpOffsetPx = jumpRef.current > 0 ? -jumpRef.current : 0;
        if (jumpRef.current > 0) {
          jumpRef.current = Math.max(0, jumpRef.current - 0.6);
        }
        drawSmoothFlame({
          ctx,
          anchorX: mx,
          anchorY: my,
          size: mascotSize,
          phase,
          stageId: currentMascot.stageId,
          heatTier: currentMascot.heatTier,
          flameColor: currentMascot.flameColor,
          accessory: currentMascot.accessory,
          mood: currentMascot.mood,
          microScene: currentMascot.microScene,
          jumpOffsetPx,
          showHalo: true,
          showGroundPool: true,
        });
      }

      // Soft drifting frost motes
      for (const flake of flakes) {
        ctx.fillStyle = `rgba(226, 241, 255, ${flake.alpha})`;
        ctx.beginPath();
        ctx.arc(flake.x, flake.y, compact ? 1.1 : 1.6, 0, Math.PI * 2);
        ctx.fill();
        flake.y += flake.speed * (isActive ? 1.15 : 0.85);
        flake.x += Math.sin(phase * 0.8 + flake.phase) * 0.3;
        if (flake.y >= height - 4) {
          flake.y = 0;
          flake.x = (flake.x + 73) % width;
        }
      }

      ctx.restore();
      phase += 0.1;
    };

    const FRAME_INTERVAL_MS = 66;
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
        aria-label="Сцена: Северное сияние"
      />
    </div>
  );

  if (embedded) {
    return canvasNode;
  }

  return <div className="glass-panel overflow-hidden">{canvasNode}</div>;
};
