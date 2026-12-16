import React, { useEffect, useRef } from 'react';
import { useInterfaceStyle } from '../../theme/interfaceStyleContext';
import { drawPixelFlame } from '../mascot/flameSprites';
import { SceneMascotConfig, SceneProps } from './sceneTypes';
import { SmoothNewYearScene } from './SmoothNewYearScene';

interface Snowflake {
  x: number;
  y: number;
  speed: number;
  phase: number;
  size: 1 | 2;
}

interface SteamPuff {
  x: number;
  y: number;
  life: number;
}

function drawPineSilhouette(
  ctx: CanvasRenderingContext2D,
  x: number,
  baseY: number,
  height: number,
  color: string,
  snowCapColor?: string,
) {
  for (let row = 0; row < height; row += 1) {
    const progress = row / height;
    const halfW = Math.max(1, Math.round(progress * (height * 0.45)));
    ctx.fillStyle = color;
    ctx.fillRect(x - halfW, baseY - height + row, halfW * 2 + 1, 1);
    if (snowCapColor && row % 4 === 0 && row < height - 2) {
      ctx.fillStyle = snowCapColor;
      ctx.fillRect(x - halfW, baseY - height + row, Math.max(1, halfW), 1);
    }
  }
}

export const NewYearScene: React.FC<SceneProps> = ({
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

    const flakeCount = compact ? 22 : 46;
    const flakes: Snowflake[] = Array.from({ length: flakeCount }, (_, idx) => ({
      x: (idx * 23 + 7) % width,
      y: (idx * 13) % height,
      speed: 0.25 + (idx % 4) * 0.16,
      phase: idx * 0.8,
      size: idx % 5 === 0 ? 2 : 1,
    }));
    const steamPuffs: SteamPuff[] = [];

    let tick = 0;

    const drawFrame = () => {
      if (!ctx) return;
      const isDark = colorScheme === 'dark';

      const skyBands = isDark
        ? ['#0e1d36', '#162a49', '#1d3557', '#294a73', '#3a658f']
        : ['#4a7fa1', '#71a7be', '#a8dadc', '#d9f0ee', '#f7e6e4'];

      const farPineColor = isDark ? '#1b3252' : '#7ea9be';
      const midHillColor = isDark ? '#244166' : '#c6e4e3';
      const midPineColor = isDark ? '#27486e' : '#457b9d';
      const snowLight = '#ffffff';
      const snowMain = '#f1faee';
      const snowSoft = isDark ? '#a8dadc' : '#d6ecee';
      const snowShade = isDark ? '#457b9d' : '#b7d9de';

      const cabinWood = isDark ? '#547aa5' : '#2a4b72';
      const cabinTrim = isDark ? '#34557a' : '#1d3557';
      const roofRed = '#e63946';
      const roofRedShade = '#c62835';
      const windowGlow = isActive ? '#ffcf5c' : isDark ? '#f5c76b' : '#ffe18c';
      const windowWarmTint = isActive ? '#ff9f43' : '#f4a261';

      // 5-band twilight sky gradient
      const bandH = Math.ceil(height / skyBands.length);
      skyBands.forEach((bandColor, idx) => {
        ctx.fillStyle = bandColor;
        ctx.fillRect(0, idx * bandH, width, bandH + 1);
      });

      // Crescent moon & stars (subtle in light twilight, vivid in dark night)
      const moonX = compact ? 156 : 244;
      const moonY = compact ? 6 : 9;
      ctx.fillStyle = isDark ? '#fefae0' : '#f1faee';
      ctx.fillRect(moonX, moonY, 6, 6);
      ctx.fillStyle = skyBands[0];
      ctx.fillRect(moonX + 3, moonY, 3, 4);

      const starPositions: Array<[number, number]> = compact
        ? [
            [18, 6],
            [52, 9],
            [92, 5],
            [128, 10],
          ]
        : [
            [26, 7],
            [68, 11],
            [108, 6],
            [148, 12],
            [188, 7],
            [218, 13],
            [284, 8],
          ];
      for (const [sx, sy] of starPositions) {
        const twinkle = (tick + sx) % 14 < 10;
        if (twinkle) {
          ctx.fillStyle = isDark ? '#f1faee' : 'rgba(241, 250, 238, 0.75)';
          ctx.fillRect(sx, sy, 1, 1);
        }
      }

      const groundY = compact ? height - 12 : height - 17;

      // Far silhouette ridge & distant snow-covered pines
      ctx.fillStyle = farPineColor;
      ctx.fillRect(0, groundY - 8, width, 9);
      const farPines = compact
        ? [8, 22, 158, 174]
        : [12, 28, 46, 266, 286, 306];
      farPines.forEach((px, idx) => {
        drawPineSilhouette(ctx!, px, groundY - 4, 8 + (idx % 3) * 3, farPineColor);
      });

      // Midground snowdrifts and snow-dusted pine clusters (cleared behind mascot clearing)
      ctx.fillStyle = midHillColor;
      ctx.fillRect(0, groundY - 5, compact ? 44 : 96, 6);
      ctx.fillRect(compact ? 132 : 228, groundY - 6, compact ? 52 : 92, 7);

      const midPines = compact ? [10, 172] : [18, 36, 280, 300];
      midPines.forEach((px, idx) => {
        drawPineSilhouette(
          ctx!,
          px,
          groundY - 1,
          10 + (idx % 2) * 4,
          midPineColor,
          snowMain,
        );
      });

      // Foreground layered snowground
      ctx.fillStyle = snowSoft;
      ctx.fillRect(0, groundY, width, height - groundY);
      ctx.fillStyle = snowMain;
      ctx.fillRect(0, groundY + 1, width, height - groundY);
      ctx.fillStyle = snowLight;
      ctx.fillRect(0, groundY, width, 1);
      ctx.fillStyle = snowShade;
      ctx.fillRect(0, groundY + (compact ? 6 : 9), width, 2);

      // Cozy wooden cabin (shifted left to open foreground clearing for the mascot)
      const cx = compact ? 20 : 62;
      const cy = groundY - (compact ? 21 : 29);
      const cw = compact ? 34 : 44;
      const ch = compact ? 15 : 20;

      // Stone chimney & animated rising smoke puffs
      const chimX = cx + (compact ? 24 : 31);
      const chimY = cy - (compact ? 6 : 8);
      ctx.fillStyle = cabinTrim;
      ctx.fillRect(chimX, chimY, 5, compact ? 8 : 11);
      ctx.fillStyle = snowMain;
      ctx.fillRect(chimX - 1, chimY, 7, 1);

      const smokeStep = Math.floor(tick / 3);
      const puffCount = isActive ? 4 : 3;
      for (let p = 0; p < puffCount; p += 1) {
        const age = (smokeStep + p * 3) % 12;
        const py = chimY - 2 - age;
        const px = chimX + 1 + Math.round(Math.sin((age + tick * 0.2) * 0.5) * 2) + Math.floor(age / 4);
        const size = age < 5 ? 2 : age < 9 ? 3 : 2;
        if (py > 1) {
          ctx.fillStyle = isDark ? 'rgba(241, 250, 238, 0.72)' : 'rgba(255, 255, 255, 0.8)';
          ctx.fillRect(px, py, size, 2);
        }
      }

      // Cabin shadow on snow & warm window snow reflection
      ctx.fillStyle = snowShade;
      ctx.fillRect(cx + 1, groundY + 1, cw - 2, 2);
      ctx.fillStyle = isActive ? 'rgba(255, 207, 92, 0.35)' : 'rgba(255, 225, 140, 0.22)';
      ctx.fillRect(cx + 4, groundY + 1, compact ? 12 : 16, 3);

      // Cabin log wall
      ctx.fillStyle = cabinWood;
      ctx.fillRect(cx + 2, cy + 6, cw - 4, ch - 4);
      ctx.fillStyle = cabinTrim;
      for (let ly = cy + 9; ly < groundY; ly += 3) {
        ctx.fillRect(cx + 2, ly, cw - 4, 1);
      }

      // Pitched red roof with thick snow cap & tiny icicles
      const roofRows = compact ? 7 : 9;
      for (let r = 0; r < roofRows; r += 1) {
        const rw = cw - r * 4;
        if (rw <= 2) break;
        const rx = cx + r * 2;
        const ry = cy + 6 - r;
        ctx.fillStyle = r % 2 === 0 ? roofRed : roofRedShade;
        ctx.fillRect(rx, ry, rw, 2);
        ctx.fillStyle = snowMain;
        ctx.fillRect(rx, ry - 1, rw, 1);
      }
      // Icicles on eaves
      ctx.fillStyle = snowSoft;
      for (let ix = cx + 2; ix < cx + cw - 2; ix += 5) {
        ctx.fillRect(ix, cy + 8, 1, 2);
      }

      // Warm glowing cabin windows
      const winX = cx + (compact ? 6 : 8);
      const winY = cy + (compact ? 10 : 12);
      const winW = compact ? 7 : 10;
      const winH = compact ? 6 : 8;
      ctx.fillStyle = cabinTrim;
      ctx.fillRect(winX - 1, winY - 1, winW + 2, winH + 2);
      ctx.fillStyle = windowGlow;
      ctx.fillRect(winX, winY, winW, winH);
      ctx.fillStyle = windowWarmTint;
      ctx.fillRect(winX, winY + Math.floor(winH / 2), winW, Math.ceil(winH / 2));
      ctx.fillStyle = snowMain;
      ctx.fillRect(winX + Math.floor(winW / 2), winY, 1, winH);
      ctx.fillRect(winX, winY + Math.floor(winH / 2), winW, 1);

      // Door with holiday wreath
      const doorX = cx + cw - (compact ? 11 : 14);
      const doorY = groundY - (compact ? 9 : 12);
      ctx.fillStyle = roofRedShade;
      ctx.fillRect(doorX, doorY, compact ? 6 : 8, compact ? 9 : 12);
      ctx.fillStyle = '#2a7f62';
      ctx.fillRect(doorX + 2, doorY + 2, 3, 3);
      ctx.fillStyle = roofRed;
      ctx.fillRect(doorX + 3, doorY + 3, 1, 1);

      // Cozy lantern post between cabin & mascot clearing
      const lx = compact ? 70 : 122;
      ctx.fillStyle = cabinTrim;
      ctx.fillRect(lx, groundY - (compact ? 10 : 14), 1, compact ? 10 : 14);
      ctx.fillRect(lx - 1, groundY - (compact ? 10 : 14), 3, 1);
      ctx.fillStyle = '#ffd166';
      ctx.fillRect(lx - 1, groundY - (compact ? 9 : 13), 3, 3);

      // Fuller multi-tiered decorated Christmas tree (shifted right to frame mascot hero)
      const tx = compact ? 148 : 242;
      const ty = groundY;
      ctx.fillStyle = snowShade;
      ctx.fillRect(tx - (compact ? 10 : 14), ty + 1, compact ? 20 : 28, 2);
      ctx.fillStyle = '#5c3a21';
      ctx.fillRect(tx - 2, ty - 5, 4, 5);

      const tiers = compact
        ? [
            { w: 24, h: 6, y: ty - 10 },
            { w: 18, h: 6, y: ty - 15 },
            { w: 12, h: 5, y: ty - 19 },
            { w: 6, h: 4, y: ty - 22 },
          ]
        : [
            { w: 32, h: 8, y: ty - 12 },
            { w: 26, h: 7, y: ty - 18 },
            { w: 20, h: 7, y: ty - 24 },
            { w: 14, h: 6, y: ty - 29 },
            { w: 8, h: 5, y: ty - 33 },
          ];

      tiers.forEach((tier, idx) => {
        const left = tx - Math.floor(tier.w / 2);
        ctx.fillStyle = idx % 2 === 0 ? '#1d5b4c' : '#2a7f62';
        ctx.fillRect(left, tier.y, tier.w, tier.h);
        ctx.fillStyle = '#154237';
        ctx.fillRect(left, tier.y + tier.h - 1, tier.w, 1);
        ctx.fillStyle = snowMain;
        ctx.fillRect(left, tier.y, Math.max(2, Math.floor(tier.w * 0.7)), 1);
      });

      // Glowing golden star topper
      const starY = tiers[tiers.length - 1].y - 4;
      const starPulse = isActive || tick % 6 < 4;
      if (starPulse) {
        ctx.fillStyle = 'rgba(255, 209, 102, 0.35)';
        ctx.fillRect(tx - 3, starY - 1, 6, 5);
      }
      ctx.fillStyle = starPulse ? '#ffd166' : '#f1faee';
      ctx.fillRect(tx - 1, starY, 2, 4);
      ctx.fillRect(tx - 2, starY + 1, 4, 2);

      // Twinkling colorful ornaments
      const ornaments: Array<[number, number, string, number]> = compact
        ? [
            [tx - 7, ty - 7, '#e63946', 0],
            [tx + 5, ty - 8, '#ffd166', 1],
            [tx - 4, ty - 13, '#a8dadc', 2],
            [tx + 3, ty - 12, '#e63946', 3],
            [tx - 1, ty - 17, '#ffd166', 4],
          ]
        : [
            [tx - 10, ty - 9, '#e63946', 0],
            [tx + 8, ty - 8, '#ffd166', 1],
            [tx - 1, ty - 10, '#a8dadc', 2],
            [tx - 7, ty - 15, '#ffd166', 3],
            [tx + 5, ty - 14, '#e63946', 4],
            [tx - 4, ty - 21, '#f1faee', 1],
            [tx + 3, ty - 20, '#ffd166', 2],
            [tx - 1, ty - 26, '#e63946', 0],
          ];
      for (const [ox, oy, color, phase] of ornaments) {
        const speed = isActive ? 3 : 6;
        const lit = Math.floor((tick + phase * 2) / speed) % 2 === 0;
        ctx.fillStyle = lit ? color : '#f1faee';
        ctx.fillRect(ox, oy, 2, 2);
      }

      // Cozy gift boxes under the tree
      ctx.fillStyle = '#e63946';
      ctx.fillRect(tx - 9, ty - 3, 5, 4);
      ctx.fillStyle = '#ffd166';
      ctx.fillRect(tx - 7, ty - 3, 1, 4);
      ctx.fillStyle = '#457b9d';
      ctx.fillRect(tx + 5, ty - 3, 4, 4);
      ctx.fillStyle = '#f1faee';
      ctx.fillRect(tx + 6, ty - 3, 1, 4);

      // Living Pixel Flame Mascot hero in foreground snow clearing (~42% of scene height)
      const mx = compact ? 96 : 172;
      const my = compact ? groundY + 5 : groundY + 8;
      const mascotScale = compact ? 1 : 2;
      const currentMascot = mascotRef.current;
      if (currentMascot) {
        // Subtle contrast rim behind mascot on bright light-mode snow
        if (!isDark) {
          ctx.fillStyle = 'rgba(29, 53, 87, 0.14)';
          ctx.fillRect(
            mx - (compact ? 11 : 22),
            my - (compact ? 21 : 42),
            compact ? 22 : 44,
            compact ? 21 : 42,
          );
        }
        const jumpOffsetPx = jumpTicksRef.current > 0 ? -2 : 0;
        if (jumpTicksRef.current > 0) {
          jumpTicksRef.current -= 1;
        }
        drawPixelFlame({
          ctx,
          anchorX: mx,
          anchorY: my,
          scale: mascotScale,
          tick,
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

      // Drifting multi-size snowflakes (turn into pixel steam puffs above the flame!)
      for (const flake of flakes) {
        ctx.fillStyle = flake.size === 2 ? snowLight : snowMain;
        ctx.fillRect(Math.round(flake.x), Math.round(flake.y), flake.size, flake.size);
        flake.y += flake.speed * (isActive ? 1.2 : 0.8);
        flake.x += Math.sin(tick * 0.08 + flake.phase) * 0.22;

        if (
          currentMascot &&
          currentMascot.mood !== 'paused' &&
          Math.abs(flake.x - mx) <= (compact ? 10 : 18) &&
          flake.y >= my - (compact ? 22 : 42) &&
          flake.y <= my - (compact ? 4 : 8)
        ) {
          if (steamPuffs.length < 10) {
            steamPuffs.push({ x: flake.x, y: flake.y - 2, life: 6 });
          }
          flake.y = 0;
          flake.x = (flake.x + 53) % width;
        } else if (flake.y >= groundY + 3) {
          flake.y = 0;
          flake.x = (flake.x + 37) % width;
        }
        if (flake.x < 0) flake.x += width;
        if (flake.x >= width) flake.x -= width;
      }

      // Tiny pixel steam puffs from melted snowflakes
      for (let i = steamPuffs.length - 1; i >= 0; i -= 1) {
        const puff = steamPuffs[i];
        ctx.fillStyle =
          puff.life > 3 ? 'rgba(241, 250, 238, 0.8)' : 'rgba(241, 250, 238, 0.4)';
        ctx.fillRect(Math.round(puff.x), Math.round(puff.y), puff.life > 3 ? 2 : 1, 1);
        puff.y -= 0.45;
        puff.x += tick % 2 === 0 ? 0.2 : -0.2;
        puff.life -= 1;
        if (puff.life <= 0) {
          steamPuffs.splice(i, 1);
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
      <SmoothNewYearScene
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
          aria-label="Пиксельная сцена: Новогодняя"
        />
      </div>
    </div>
  );
};
