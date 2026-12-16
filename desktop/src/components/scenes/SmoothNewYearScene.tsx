import React, { useEffect, useRef, useState } from 'react';
import { drawSmoothFlame } from '../mascot/smoothFlameRenderer';
import { SceneMascotConfig, SceneProps } from './sceneTypes';

interface SmoothSnowflake {
  x: number;
  y: number;
  speed: number;
  phase: number;
  radius: number;
  alpha: number;
}

interface SmoothSteamPuff {
  x: number;
  y: number;
  life: number;
}

function drawSmoothPine(
  ctx: CanvasRenderingContext2D,
  x: number,
  baseY: number,
  h: number,
  color: string,
  snowTint?: string,
): void {
  const halfW = h * 0.42;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, baseY - h);
  ctx.quadraticCurveTo(x + halfW * 0.65, baseY - h * 0.35, x + halfW, baseY);
  ctx.lineTo(x - halfW, baseY);
  ctx.quadraticCurveTo(x - halfW * 0.65, baseY - h * 0.35, x, baseY - h);
  ctx.closePath();
  ctx.fill();

  if (snowTint) {
    ctx.fillStyle = snowTint;
    ctx.beginPath();
    ctx.moveTo(x, baseY - h);
    ctx.quadraticCurveTo(x - halfW * 0.28, baseY - h * 0.55, x - halfW * 0.52, baseY - h * 0.34);
    ctx.quadraticCurveTo(x - halfW * 0.1, baseY - h * 0.42, x + halfW * 0.12, baseY - h * 0.52);
    ctx.closePath();
    ctx.fill();
  }
}

export const SmoothNewYearScene: React.FC<SceneProps> = ({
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

    const flakeCount = compact ? 26 : 48;
    const flakes: SmoothSnowflake[] = Array.from({ length: flakeCount }, (_, idx) => ({
      x: (idx * 37 + 11) % width,
      y: (idx * 23) % height,
      speed: 0.45 + (idx % 4) * 0.22,
      phase: idx * 0.7,
      radius: idx % 5 === 0 ? 2.3 : idx % 3 === 0 ? 1.6 : 1.1,
      alpha: 0.45 + (idx % 4) * 0.14,
    }));
    const steamPuffs: SmoothSteamPuff[] = [];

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

      // Deep winter night in dark mode, crisp frosty alpine twilight/daylight in light mode
      const skyGrad = ctx.createLinearGradient(0, 0, 0, height);
      skyGrad.addColorStop(0, isDeepDark ? '#040818' : '#7fb3e8');
      skyGrad.addColorStop(0.54, isDeepDark ? '#0d1a3a' : '#b7d7f6');
      skyGrad.addColorStop(1, isDeepDark ? '#172b58' : '#e2effb');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, width, height);

      // Soft aurora ribbon
      const auroraGrad = ctx.createRadialGradient(
        width * 0.48,
        height * 0.18,
        10,
        width * 0.48,
        height * 0.18,
        width * 0.56,
      );
      auroraGrad.addColorStop(
        0,
        isActive ? 'rgba(0, 240, 255, 0.16)' : 'rgba(56, 189, 248, 0.11)',
      );
      auroraGrad.addColorStop(0.52, 'rgba(99, 102, 241, 0.07)');
      auroraGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = auroraGrad;
      ctx.fillRect(0, 0, width, height * 0.72);

      // Crisp crescent moon safely inside bounds
      const moonR = compact ? 7.5 : 12;
      const moonX = width * 0.82;
      const moonY = Math.max(moonR + 10, height * 0.17);
      const moonGlow = ctx.createRadialGradient(moonX, moonY, 3, moonX, moonY, moonR * 3.1);
      moonGlow.addColorStop(0, 'rgba(255, 246, 209, 0.36)');
      moonGlow.addColorStop(1, 'rgba(255, 246, 209, 0)');
      ctx.fillStyle = moonGlow;
      ctx.beginPath();
      ctx.arc(moonX, moonY, moonR * 3.1, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#fff9e6';
      ctx.beginPath();
      ctx.arc(moonX, moonY, moonR, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = isDeepDark ? '#060d23' : '#96c2ed';
      ctx.beginPath();
      ctx.arc(moonX + moonR * 0.42, moonY - moonR * 0.16, moonR * 0.84, 0, Math.PI * 2);
      ctx.fill();

      // Twinkling stars
      const starRatios: Array<[number, number, number]> = [
        [0.09, 0.12, 1.2],
        [0.21, 0.21, 1.4],
        [0.34, 0.11, 1.0],
        [0.48, 0.18, 1.3],
        [0.61, 0.10, 1.1],
        [0.71, 0.22, 1.4],
        [0.92, 0.15, 1.2],
      ];
      for (const [rx, ry, sr] of starRatios) {
        const sx = width * rx;
        const sy = Math.max(10, height * ry);
        const twinkle = 0.4 + 0.6 * Math.sin(phase * 1.4 + sx * 0.09);
        ctx.fillStyle = `rgba(248, 250, 252, ${twinkle})`;
        ctx.beginPath();
        ctx.arc(sx, sy, compact ? sr * 0.85 : sr, 0, Math.PI * 2);
        ctx.fill();
      }

      // Multi-layered snow-capped mountains with atmospheric mist
      ctx.fillStyle = isDeepDark ? 'rgba(26, 46, 94, 0.68)' : 'rgba(116, 152, 198, 0.55)';
      ctx.beginPath();
      ctx.moveTo(0, groundY);
      ctx.lineTo(width * 0.16, groundY - (compact ? 28 : 48));
      ctx.lineTo(width * 0.34, groundY - (compact ? 10 : 18));
      ctx.lineTo(width * 0.54, groundY - (compact ? 32 : 56));
      ctx.lineTo(width * 0.74, groundY - (compact ? 12 : 22));
      ctx.lineTo(width * 0.90, groundY - (compact ? 26 : 44));
      ctx.lineTo(width, groundY - 8);
      ctx.lineTo(width, height);
      ctx.lineTo(0, height);
      ctx.closePath();
      ctx.fill();

      // Atmospheric mist band along ridge
      const mistGrad = ctx.createLinearGradient(0, groundY - (compact ? 24 : 38), 0, groundY + 6);
      mistGrad.addColorStop(0, 'rgba(148, 197, 255, 0)');
      mistGrad.addColorStop(1, 'rgba(186, 214, 248, 0.14)');
      ctx.fillStyle = mistGrad;
      ctx.fillRect(0, groundY - (compact ? 24 : 38), width, compact ? 30 : 44);

      // Distant and midground frosted pines flanking clearing
      const farPineRatios = compact ? [0.05, 0.12, 0.88, 0.95] : [0.04, 0.10, 0.16, 0.84, 0.90, 0.96];
      farPineRatios.forEach((rx, idx) => {
        drawSmoothPine(
          ctx!,
          width * rx,
          groundY + 2,
          (compact ? 16 : 28) + (idx % 3) * (compact ? 4 : 8),
          '#152750',
        );
      });

      const midPineRatios = compact ? [0.06, 0.94] : [0.06, 0.13, 0.87, 0.94];
      midPineRatios.forEach((rx, idx) => {
        drawSmoothPine(
          ctx!,
          width * rx,
          groundY + 4,
          (compact ? 22 : 38) + (idx % 2) * (compact ? 5 : 10),
          '#1b365d',
          'rgba(226, 232, 240, 0.34)',
        );
      });

      // Foreground curved snowbank catching moonlight & warm mascot glow
      const snowGrad = ctx.createLinearGradient(0, groundY - 6, 0, height);
      snowGrad.addColorStop(0, '#dbe6f2');
      snowGrad.addColorStop(0.38, '#a4b8d0');
      snowGrad.addColorStop(1, '#3b4e70');
      ctx.fillStyle = snowGrad;
      ctx.beginPath();
      ctx.moveTo(0, groundY + 4);
      ctx.quadraticCurveTo(width * 0.25, groundY - 6, width * 0.5, groundY);
      ctx.quadraticCurveTo(width * 0.78, groundY + 6, width, groundY - 3);
      ctx.lineTo(width, height);
      ctx.lineTo(0, height);
      ctx.closePath();
      ctx.fill();

      // Cozy vector cabin on the left
      const cw = compact ? 52 : Math.min(84, width * 0.19);
      const ch = compact ? 22 : 38;
      const cx = Math.max(10, width * 0.065);
      const cy = groundY - ch * 0.96;

      // Stone chimney & curling smoke
      const chimX = cx + cw * 0.70;
      const chimY = cy - (compact ? 7 : 12);
      ctx.fillStyle = '#334155';
      ctx.fillRect(chimX, chimY, compact ? 7 : 11, compact ? 14 : 22);

      const puffCount = isActive ? 5 : 3;
      for (let p = 0; p < puffCount; p += 1) {
        const life = (phase * 0.24 + p / puffCount) % 1;
        const py = chimY - 4 - life * (compact ? 20 : 38);
        const px = chimX + 4 + Math.sin(phase * 1.4 + p * 2) * (compact ? 3.5 : 6) + life * 7;
        const pr = (compact ? 2.5 : 4) + life * (compact ? 3.5 : 6);
        ctx.fillStyle = `rgba(226, 232, 240, ${(1 - life) * 0.36})`;
        ctx.beginPath();
        ctx.arc(px, py, pr, 0, Math.PI * 2);
        ctx.fill();
      }

      // Cabin wall
      const wallGrad = ctx.createLinearGradient(cx, cy, cx, groundY);
      wallGrad.addColorStop(0, '#445c85');
      wallGrad.addColorStop(1, '#243554');
      ctx.fillStyle = wallGrad;
      ctx.fillRect(cx + 3, cy + ch * 0.30, cw - 6, ch * 0.72);

      // Pitched roof + thick snow cap
      ctx.fillStyle = '#b91c1c';
      ctx.beginPath();
      ctx.moveTo(cx - 3, cy + ch * 0.34);
      ctx.lineTo(cx + cw / 2, cy - ch * 0.16);
      ctx.lineTo(cx + cw + 3, cy + ch * 0.34);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = compact ? 2.6 : 4.2;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(cx - 3, cy + ch * 0.32);
      ctx.lineTo(cx + cw / 2, cy - ch * 0.18);
      ctx.lineTo(cx + cw + 3, cy + ch * 0.32);
      ctx.stroke();

      // Warm glowing 4-pane window & snow reflection
      const winX = cx + cw * 0.16;
      const winY = cy + ch * 0.48;
      const winW = cw * 0.25;
      const winH = ch * 0.32;
      const winGlow = ctx.createRadialGradient(
        winX + winW / 2,
        winY + winH / 2,
        2,
        winX + winW / 2,
        winY + winH / 2,
        compact ? 20 : 34,
      );
      winGlow.addColorStop(0, isActive ? 'rgba(255, 190, 64, 0.56)' : 'rgba(255, 209, 102, 0.38)');
      winGlow.addColorStop(1, 'rgba(255, 158, 0, 0)');
      ctx.fillStyle = winGlow;
      ctx.beginPath();
      ctx.arc(winX + winW / 2, winY + winH / 2, compact ? 20 : 34, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = isActive ? '#ffd166' : '#f4b942';
      ctx.fillRect(winX, winY, winW, winH);
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = compact ? 1.2 : 1.8;
      ctx.strokeRect(winX, winY, winW, winH);
      ctx.beginPath();
      ctx.moveTo(winX + winW / 2, winY);
      ctx.lineTo(winX + winW / 2, winY + winH);
      ctx.moveTo(winX, winY + winH / 2);
      ctx.lineTo(winX + winW, winY + winH / 2);
      ctx.stroke();

      const snowPool = ctx.createRadialGradient(
        winX + winW / 2,
        groundY + 4,
        2,
        winX + winW / 2,
        groundY + 4,
        compact ? 20 : 36,
      );
      snowPool.addColorStop(0, isActive ? 'rgba(255, 190, 64, 0.34)' : 'rgba(255, 190, 64, 0.20)');
      snowPool.addColorStop(1, 'rgba(255, 190, 64, 0)');
      ctx.fillStyle = snowPool;
      ctx.beginPath();
      ctx.ellipse(winX + winW / 2, groundY + 4, compact ? 20 : 36, compact ? 4 : 7, 0, 0, Math.PI * 2);
      ctx.fill();

      // Door
      ctx.fillStyle = '#7f1d1d';
      ctx.fillRect(cx + cw * 0.64, groundY - ch * 0.44, cw * 0.20, ch * 0.44);

      // Decorated Christmas tree on the right
      const tx = width * 0.84;
      const ty = groundY + 2;
      ctx.fillStyle = '#452719';
      ctx.fillRect(tx - (compact ? 3.5 : 5), ty - (compact ? 8 : 14), compact ? 7 : 10, compact ? 8 : 14);

      const treeTiers = compact
        ? [
            { w: 40, h: 14, y: ty - 7 },
            { w: 31, h: 13, y: ty - 17 },
            { w: 22, h: 12, y: ty - 26 },
            { w: 13, h: 10, y: ty - 35 },
          ]
        : [
            { w: 66, h: 23, y: ty - 12 },
            { w: 52, h: 21, y: ty - 29 },
            { w: 38, h: 19, y: ty - 45 },
            { w: 24, h: 17, y: ty - 59 },
          ];

      treeTiers.forEach((tier, idx) => {
        ctx!.fillStyle = idx % 2 === 0 ? '#114b3e' : '#166552';
        ctx!.beginPath();
        ctx!.moveTo(tx, tier.y - tier.h);
        ctx!.quadraticCurveTo(tx + tier.w * 0.45, tier.y - tier.h * 0.25, tx + tier.w / 2, tier.y);
        ctx!.quadraticCurveTo(tx, tier.y + 3, tx - tier.w / 2, tier.y);
        ctx!.quadraticCurveTo(tx - tier.w * 0.45, tier.y - tier.h * 0.25, tx, tier.y - tier.h);
        ctx!.closePath();
        ctx!.fill();
      });

      // Star topper & bokeh fairy lights
      const starY = treeTiers[treeTiers.length - 1].y - treeTiers[treeTiers.length - 1].h - 2;
      const starPulse = 0.75 + 0.25 * Math.sin(phase * 2.5);
      const starGlow = ctx.createRadialGradient(tx, starY, 1, tx, starY, compact ? 11 : 18);
      starGlow.addColorStop(0, `rgba(255, 224, 102, ${0.8 * starPulse})`);
      starGlow.addColorStop(1, 'rgba(255, 158, 0, 0)');
      ctx.fillStyle = starGlow;
      ctx.beginPath();
      ctx.arc(tx, starY, compact ? 11 : 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(tx, starY, compact ? 2.6 : 4, 0, Math.PI * 2);
      ctx.fill();

      const fairyLights: Array<[number, number, string, number]> = compact
        ? [
            [tx - 9, ty - 12, '#ff6b6b', 0],
            [tx + 8, ty - 11, '#ffd166', 1.2],
            [tx - 5, ty - 22, '#00f0ff', 2.4],
            [tx + 5, ty - 23, '#ff9e00', 3.6],
            [tx, ty - 31, '#ffd166', 4.8],
          ]
        : [
            [tx - 16, ty - 19, '#ff6b6b', 0],
            [tx + 14, ty - 18, '#ffd166', 1.1],
            [tx - 2, ty - 22, '#00f0ff', 2.2],
            [tx - 11, ty - 36, '#ff9e00', 3.3],
            [tx + 10, ty - 34, '#ff6b6b', 4.4],
            [tx - 6, ty - 49, '#ffd166', 1.7],
            [tx + 6, ty - 47, '#00f0ff', 2.9],
            [tx, ty - 59, '#ff9e00', 0.6],
          ];

      for (const [ox, oy, color, pOffset] of fairyLights) {
        const glowAlpha = 0.45 + 0.55 * Math.sin(phase * (isActive ? 3.2 : 1.8) + pOffset);
        ctx.save();
        ctx.globalAlpha = glowAlpha;
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(ox, oy, compact ? 3.1 : 4.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(ox, oy, compact ? 1.1 : 1.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Centered unclipped Flame Mascot hero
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

      // Drifting snowflakes turning into rising steam wisps above flame
      for (const flake of flakes) {
        ctx.fillStyle = `rgba(248, 250, 252, ${flake.alpha})`;
        ctx.beginPath();
        ctx.arc(flake.x, flake.y, flake.radius, 0, Math.PI * 2);
        ctx.fill();

        flake.y += flake.speed * (isActive ? 1.15 : 0.85);
        flake.x += Math.sin(phase * 0.9 + flake.phase) * 0.35;

        if (
          currentMascot &&
          currentMascot.mood !== 'paused' &&
          Math.abs(flake.x - mx) <= mascotSize * 0.42 &&
          flake.y >= my - mascotSize * 0.85 &&
          flake.y <= my - mascotSize * 0.14
        ) {
          if (steamPuffs.length < 14) {
            steamPuffs.push({ x: flake.x, y: flake.y - 3, life: 1 });
          }
          flake.y = 0;
          flake.x = (flake.x + 89) % width;
        } else if (flake.y >= height - 4) {
          flake.y = 0;
          flake.x = (flake.x + 67) % width;
        }
        if (flake.x < 0) flake.x += width;
        if (flake.x >= width) flake.x -= width;
      }

      for (let i = steamPuffs.length - 1; i >= 0; i -= 1) {
        const puff = steamPuffs[i];
        ctx.fillStyle = `rgba(241, 245, 249, ${puff.life * 0.45})`;
        ctx.beginPath();
        ctx.arc(puff.x, puff.y, (compact ? 2 : 3.2) * (1.4 - puff.life * 0.4), 0, Math.PI * 2);
        ctx.fill();
        puff.y -= 0.75;
        puff.x += Math.sin(phase * 2 + i) * 0.3;
        puff.life -= 0.08;
        if (puff.life <= 0) {
          steamPuffs.splice(i, 1);
        }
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
        aria-label="Сцена: Новогодняя"
      />
    </div>
  );

  if (embedded) {
    return canvasNode;
  }

  return <div className="glass-panel overflow-hidden">{canvasNode}</div>;
};
