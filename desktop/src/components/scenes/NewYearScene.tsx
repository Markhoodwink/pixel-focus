import React, { useEffect, useRef } from 'react';
import { ColorScheme } from '@pixel-focus/shared';

export interface SceneProps {
  colorScheme: ColorScheme;
  isActive: boolean;
  compact?: boolean;
}

interface Snowflake {
  x: number;
  y: number;
  speed: number;
  drift: number;
}

export const NewYearScene: React.FC<SceneProps> = ({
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

    const flakes: Snowflake[] = Array.from({ length: compact ? 20 : 32 }, (_, idx) => ({
      x: (idx * 17) % width,
      y: (idx * 11) % height,
      speed: 0.35 + (idx % 3) * 0.25,
      drift: idx % 2 === 0 ? 0.15 : -0.1,
    }));

    let tick = 0;

    const drawFrame = () => {
      if (!ctx) return;
      const isDark = colorScheme === 'dark';
      const skyTop = isDark ? '#1d3557' : '#a8dadc';
      const skyBottom = isDark ? '#24426b' : '#f1faee';
      const snowColor = '#f1faee';
      const snowShade = '#a8dadc';
      const cabinWall = isDark ? '#457b9d' : '#1d3557';
      const treeDark = isDark ? '#457b9d' : '#1d3557';
      const treeLight = isDark ? '#a8dadc' : '#457b9d';
      const windowGlow = isActive ? '#e63946' : isDark ? '#a8dadc' : '#457b9d';

      // Sky gradient bands
      ctx.fillStyle = skyTop;
      ctx.fillRect(0, 0, width, Math.floor(height * 0.55));
      ctx.fillStyle = skyBottom;
      ctx.fillRect(0, Math.floor(height * 0.55), width, height);

      // Moon / stars in dark mode
      if (isDark) {
        ctx.fillStyle = '#f1faee';
        ctx.fillRect(14, 7, 5, 5);
        ctx.fillStyle = '#a8dadc';
        ctx.fillRect(17, 7, 3, 3);
        const starSpots = [
          [42, 8],
          [78, 5],
          [116, 10],
          [144, 6],
        ];
        for (const [sx, sy] of starSpots) {
          if ((tick + sx) % 12 < 9) {
            ctx.fillStyle = '#f1faee';
            ctx.fillRect(sx, sy, 1, 1);
          }
        }
      }

      const groundY = height - 12;

      // Distant hills
      ctx.fillStyle = snowShade;
      ctx.fillRect(0, groundY - 4, 48, 5);
      ctx.fillRect(96, groundY - 5, 64, 6);

      // Snow ground
      ctx.fillStyle = snowColor;
      ctx.fillRect(0, groundY, width, 12);
      ctx.fillStyle = snowShade;
      ctx.fillRect(0, groundY, width, 1);

      // Cozy cabin on the left
      const cx = 18;
      const cy = groundY - 18;
      // Chimney & smoke
      ctx.fillStyle = cabinWall;
      ctx.fillRect(cx + 22, cy - 8, 4, 8);
      if (isActive) {
        const smokeOffset = Math.floor(tick / 3) % 4;
        ctx.fillStyle = '#f1faee';
        ctx.fillRect(cx + 23, cy - 11 - smokeOffset, 2, 2);
        ctx.fillRect(cx + 25, cy - 14 - smokeOffset, 2, 2);
      }

      // Cabin body
      ctx.fillStyle = cabinWall;
      ctx.fillRect(cx + 2, cy + 5, 26, 13);
      // Snow-covered pitched roof
      for (let r = 0; r < 7; r += 1) {
        ctx.fillStyle = '#e63946';
        ctx.fillRect(cx + r * 2, cy + 5 - r, 30 - r * 4, 2);
        ctx.fillStyle = snowColor;
        ctx.fillRect(cx + r * 2, cy + 4 - r, 30 - r * 4, 1);
      }
      // Warm cabin window
      ctx.fillStyle = windowGlow;
      ctx.fillRect(cx + 7, cy + 9, 6, 5);
      ctx.fillStyle = snowColor;
      ctx.fillRect(cx + 10, cy + 9, 1, 5);
      ctx.fillRect(cx + 7, cy + 11, 6, 1);
      // Door
      ctx.fillStyle = '#e63946';
      ctx.fillRect(cx + 18, cy + 10, 5, 8);

      // Christmas tree on the right
      const tx = 114;
      const ty = groundY;
      ctx.fillStyle = '#1d3557';
      ctx.fillRect(tx - 2, ty - 5, 4, 5);

      const tiers = [
        { w: 22, h: 7, y: ty - 11 },
        { w: 16, h: 7, y: ty - 17 },
        { w: 10, h: 6, y: ty - 22 },
      ];
      tiers.forEach((tier, idx) => {
        ctx.fillStyle = idx % 2 === 0 ? treeDark : treeLight;
        ctx.fillRect(tx - Math.floor(tier.w / 2), tier.y, tier.w, tier.h);
        ctx.fillStyle = snowColor;
        ctx.fillRect(tx - Math.floor(tier.w / 2), tier.y, tier.w, 1);
      });

      // Top star
      const starOn = isActive || tick % 6 < 4;
      ctx.fillStyle = starOn ? '#e63946' : '#f1faee';
      ctx.fillRect(tx - 1, ty - 25, 2, 3);
      ctx.fillRect(tx - 2, ty - 24, 4, 1);

      // Blinking ornaments
      const ornaments: Array<[number, number, number]> = [
        [tx - 6, ty - 8, 0],
        [tx + 5, ty - 7, 1],
        [tx - 3, ty - 14, 2],
        [tx + 3, ty - 13, 3],
        [tx, ty - 19, 4],
      ];
      for (const [ox, oy, phase] of ornaments) {
        const blinkSpeed = isActive ? 4 : 8;
        const lit = Math.floor((tick + phase * 2) / blinkSpeed) % 2 === 0;
        ctx.fillStyle = lit ? '#e63946' : '#f1faee';
        ctx.fillRect(ox, oy, 2, 2);
      }

      // Falling snowflakes
      ctx.fillStyle = '#f1faee';
      for (const flake of flakes) {
        ctx.fillRect(Math.round(flake.x), Math.round(flake.y), 1, 1);
        flake.y += flake.speed * (isActive ? 1.25 : 0.8);
        flake.x += flake.drift;
        if (flake.y >= groundY) {
          flake.y = 0;
          flake.x = (flake.x + 29) % width;
        }
        if (flake.x < 0) flake.x += width;
        if (flake.x >= width) flake.x -= width;
      }

      tick += 1;
    };

    drawFrame();
    const timer = window.setInterval(drawFrame, 120);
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
      aria-label="Пиксельная сцена: Новогодняя"
    />
  );
};
