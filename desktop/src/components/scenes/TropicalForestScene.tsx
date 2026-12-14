import React, { useEffect, useRef } from 'react';
import { SceneProps } from './NewYearScene';

interface Firefly {
  x: number;
  y: number;
  phase: number;
}

export const TropicalForestScene: React.FC<SceneProps> = ({
  colorScheme,
  isActive,
  compact = false,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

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

    const width = 160;
    const height = compact ? 48 : 68;
    canvas.width = width;
    canvas.height = height;

    const fireflies: Firefly[] = Array.from({ length: 10 }, (_, idx) => ({
      x: 16 + ((idx * 23) % (width - 32)),
      y: 12 + ((idx * 9) % (height - 24)),
      phase: idx,
    }));

    let tick = 0;

    const drawPalm = (baseX: number, groundY: number, sway: number, darkColor: string, leafColor: string) => {
      if (!ctx) return;
      // Trunk
      ctx.fillStyle = darkColor;
      for (let i = 0; i < 20; i += 2) {
        const offsetX = Math.round((i / 20) * sway);
        ctx.fillRect(baseX + offsetX, groundY - i - 2, 2, 2);
      }
      const topX = baseX + sway;
      const topY = groundY - 21;
      ctx.fillStyle = leafColor;
      // Fronds
      ctx.fillRect(topX - 10, topY, 10, 2);
      ctx.fillRect(topX - 12, topY + 2, 6, 2);
      ctx.fillRect(topX + 2, topY, 10, 2);
      ctx.fillRect(topX + 7, topY + 2, 6, 2);
      ctx.fillRect(topX - 4, topY - 3, 9, 2);
    };

    const drawFrame = () => {
      if (!ctx) return;
      const isDark = colorScheme === 'dark';
      const skyTop = isDark ? '#283618' : '#fefae0';
      const skyMid = isDark ? '#354720' : '#dda15e';
      const foliageBack = isDark ? '#354720' : '#606c38';
      const foliageFront = '#283618';
      const groundColor = isDark ? '#1e2912' : '#606c38';
      const sway = Math.round(Math.sin(tick / 6) * (isActive ? 1 : 0.6));

      ctx.fillStyle = skyTop;
      ctx.fillRect(0, 0, width, Math.floor(height * 0.55));
      ctx.fillStyle = skyMid;
      ctx.fillRect(0, Math.floor(height * 0.55), width, height);

      // Sun or Moon
      ctx.fillStyle = isDark ? '#fefae0' : '#bc6c25';
      ctx.fillRect(126, 8, 8, 8);

      const groundY = height - 11;

      // Distant canopy silhouettes
      ctx.fillStyle = foliageBack;
      ctx.fillRect(0, groundY - 10, 38, 10);
      ctx.fillRect(118, groundY - 12, 42, 12);

      // Palms
      drawPalm(22, groundY, sway, '#283618', '#606c38');
      drawPalm(136, groundY, -sway, '#283618', '#606c38');

      // Forest ground
      ctx.fillStyle = groundColor;
      ctx.fillRect(0, groundY, width, 11);
      ctx.fillStyle = foliageFront;
      ctx.fillRect(0, groundY, width, 1);

      // Cozy clearing stones & campfire
      const fx = 78;
      const fy = groundY;
      ctx.fillStyle = '#283618';
      ctx.fillRect(fx - 7, fy - 2, 14, 3);
      ctx.fillStyle = '#bc6c25';
      ctx.fillRect(fx - 4, fy - 3, 8, 2);

      // Flickering flame
      const flameH = isActive ? 7 + (tick % 3) : 4 + (tick % 2);
      ctx.fillStyle = '#bc6c25';
      ctx.fillRect(fx - 3, fy - 3 - flameH, 6, flameH);
      ctx.fillStyle = '#dda15e';
      ctx.fillRect(fx - 2, fy - 2 - Math.max(2, flameH - 2), 4, Math.max(2, flameH - 2));
      ctx.fillStyle = '#fefae0';
      ctx.fillRect(fx - 1, fy - 4, 2, 2);

      // Embers / fireflies
      for (const ff of fireflies) {
        const visible = (tick + ff.phase) % 8 < 5;
        if (visible && (isDark || isActive)) {
          ctx.fillStyle = isDark ? '#fefae0' : '#bc6c25';
          const dy = Math.round(Math.sin((tick + ff.phase) / 3));
          ctx.fillRect(ff.x, ff.y + dy, 1, 1);
        }
      }

      tick += 1;
    };

    drawFrame();
    const timer = window.setInterval(drawFrame, 130);
    return () => window.clearInterval(timer);
  }, [colorScheme, isActive, compact]);

  return (
    <canvas
      ref={canvasRef}
      className="pixel-canvas block w-full border-2"
      style={{
        borderColor: 'var(--pf-border)',
        height: compact ? '68px' : '124px',
      }}
      aria-label="Пиксельная сцена: Тропический лес"
    />
  );
};
