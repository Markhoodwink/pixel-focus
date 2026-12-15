import React, { useEffect, useRef } from 'react';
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
  maxLife: number;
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

    const flakeCount = compact ? 26 : 52;
    const flakes: SmoothSnowflake[] = Array.from({ length: flakeCount }, (_, idx) => ({
      x: (idx * 37 + 11) % width,
      y: (idx * 23) % height,
      speed: 0.45 + (idx % 4) * 0.22,
      phase: idx * 0.7,
      radius: idx % 5 === 0 ? 2.4 : idx % 3 === 0 ? 1.7 : 1.2,
      alpha: 0.45 + (idx % 4) * 0.14,
    }));
    const steamPuffs: SmoothSteamPuff[] = [];

    let phase = 0;

    const drawFrame = () => {
      if (!ctx) return;
      ctx.save();
      ctx.scale(dpr, dpr);

      const isDeepDark = colorScheme === 'dark';

      // Deep winter twilight gradient sky
      const skyGrad = ctx.createLinearGradient(0, 0, 0, height);
      skyGrad.addColorStop(0, isDeepDark ? '#050919' : '#0a122e');
      skyGrad.addColorStop(0.55, isDeepDark ? '#0e1938' : '#162552');
      skyGrad.addColorStop(1, isDeepDark ? '#182b54' : '#243a73');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, width, height);

      // Soft northern aurora shimmer
      const auroraGrad = ctx.createRadialGradient(
        width * 0.48,
        height * 0.16,
        10,
        width * 0.48,
        height * 0.16,
        width * 0.55,
      );
      auroraGrad.addColorStop(0, isActive ? 'rgba(0, 240, 255, 0.14)' : 'rgba(56, 189, 248, 0.10)');
      auroraGrad.addColorStop(0.5, 'rgba(99, 102, 241, 0.06)');
      auroraGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = auroraGrad;
      ctx.fillRect(0, 0, width, height * 0.75);

      // Luminous crescent moon with soft halo
      const moonX = compact ? 314 : 504;
      const moonY = compact ? 20 : 30;
      const moonGlow = ctx.createRadialGradient(moonX, moonY, 4, moonX, moonY, compact ? 26 : 42);
      moonGlow.addColorStop(0, 'rgba(255, 246, 209, 0.35)');
      moonGlow.addColorStop(1, 'rgba(255, 246, 209, 0)');
      ctx.fillStyle = moonGlow;
      ctx.beginPath();
      ctx.arc(moonX, moonY, compact ? 26 : 42, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#fff9e6';
      ctx.beginPath();
      ctx.arc(moonX, moonY, compact ? 8 : 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = isDeepDark ? '#060c20' : '#0c1638';
      ctx.beginPath();
      ctx.arc(moonX + (compact ? 3.5 : 5.5), moonY - (compact ? 1.5 : 2.5), compact ? 7 : 11, 0, Math.PI * 2);
      ctx.fill();

      // Twinkling soft stars
      const stars: Array<[number, number, number]> = compact
        ? [
            [36, 16, 1.1],
            [94, 24, 1.3],
            [176, 14, 1.0],
            [248, 22, 1.2],
          ]
        : [
            [52, 22, 1.3],
            [128, 34, 1.5],
            [212, 18, 1.1],
            [298, 28, 1.4],
            [374, 16, 1.2],
            [438, 32, 1.5],
            [576, 24, 1.3],
          ];
      for (const [sx, sy, sr] of stars) {
        const twinkle = 0.45 + 0.55 * Math.sin(phase * 1.4 + sx * 0.1);
        ctx.fillStyle = `rgba(248, 250, 252, ${twinkle})`;
        ctx.beginPath();
        ctx.arc(sx, sy, sr, 0, Math.PI * 2);
        ctx.fill();
      }

      const groundY = compact ? height - 22 : height - 40;

      // Parallax distant snowy hills
      ctx.fillStyle = 'rgba(28, 46, 92, 0.72)';
      ctx.beginPath();
      ctx.moveTo(0, groundY);
      ctx.quadraticCurveTo(width * 0.2, groundY - (compact ? 22 : 38), width * 0.44, groundY - 4);
      ctx.quadraticCurveTo(width * 0.74, groundY - (compact ? 26 : 44), width, groundY - 6);
      ctx.lineTo(width, height);
      ctx.lineTo(0, height);
      ctx.closePath();
      ctx.fill();

      // Distant pines
      const farPines = compact ? [18, 42, 326, 350] : [26, 56, 88, 536, 574, 608];
      farPines.forEach((px, idx) => {
        drawSmoothPine(
          ctx!,
          px,
          groundY + 2,
          (compact ? 18 : 30) + (idx % 3) * (compact ? 5 : 9),
          '#162850',
        );
      });

      // Midground snow-dusted pines on edges
      const midPines = compact ? [24, 344] : [38, 74, 564, 602];
      midPines.forEach((px, idx) => {
        drawSmoothPine(
          ctx!,
          px,
          groundY + 4,
          (compact ? 24 : 42) + (idx % 2) * (compact ? 6 : 12),
          '#1b365d',
          'rgba(226, 232, 240, 0.35)',
        );
      });

      // Smooth snowground with subtle moonlight tint
      const snowGrad = ctx.createLinearGradient(0, groundY - 4, 0, height);
      snowGrad.addColorStop(0, '#cbd5e1');
      snowGrad.addColorStop(0.35, '#94a3b8');
      snowGrad.addColorStop(1, '#334155');
      ctx.fillStyle = snowGrad;
      ctx.beginPath();
      ctx.moveTo(0, groundY + 2);
      ctx.quadraticCurveTo(width * 0.28, groundY - 6, width * 0.56, groundY + 1);
      ctx.quadraticCurveTo(width * 0.82, groundY + 5, width, groundY - 2);
      ctx.lineTo(width, height);
      ctx.lineTo(0, height);
      ctx.closePath();
      ctx.fill();

      // Cozy vector cabin on the left
      const cx = compact ? 42 : 120;
      const cy = groundY - (compact ? 38 : 66);
      const cw = compact ? 66 : 94;
      const ch = compact ? 28 : 44;

      // Chimney & curling translucent smoke
      const chimX = cx + cw * 0.72;
      const chimY = cy - (compact ? 8 : 14);
      ctx.fillStyle = '#334155';
      ctx.fillRect(chimX, chimY, compact ? 9 : 13, compact ? 18 : 26);

      const puffCount = isActive ? 5 : 3;
      for (let p = 0; p < puffCount; p += 1) {
        const life = (phase * 0.25 + p / puffCount) % 1;
        const py = chimY - 4 - life * (compact ? 24 : 44);
        const px = chimX + 5 + Math.sin(phase * 1.4 + p * 2) * (compact ? 4 : 7) + life * 8;
        const pr = (compact ? 3 : 4.5) + life * (compact ? 4 : 7);
        ctx.fillStyle = `rgba(226, 232, 240, ${(1 - life) * 0.38})`;
        ctx.beginPath();
        ctx.arc(px, py, pr, 0, Math.PI * 2);
        ctx.fill();
      }

      // Cabin body
      const wallGrad = ctx.createLinearGradient(cx, cy, cx, groundY);
      wallGrad.addColorStop(0, '#3e5478');
      wallGrad.addColorStop(1, '#243554');
      ctx.fillStyle = wallGrad;
      ctx.fillRect(cx + 4, cy + ch * 0.32, cw - 8, ch * 0.74);

      // Pitched cozy roof with thick smooth snow cap
      ctx.fillStyle = '#b91c1c';
      ctx.beginPath();
      ctx.moveTo(cx - 4, cy + ch * 0.36);
      ctx.lineTo(cx + cw / 2, cy - ch * 0.18);
      ctx.lineTo(cx + cw + 4, cy + ch * 0.36);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = compact ? 3 : 5;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(cx - 4, cy + ch * 0.34);
      ctx.lineTo(cx + cw / 2, cy - ch * 0.2);
      ctx.lineTo(cx + cw + 4, cy + ch * 0.34);
      ctx.stroke();

      // Warm glowing cabin window & snow reflection pool
      const winX = cx + (compact ? 12 : 18);
      const winY = cy + (compact ? 16 : 26);
      const winW = compact ? 15 : 22;
      const winH = compact ? 12 : 18;
      const winGlow = ctx.createRadialGradient(
        winX + winW / 2,
        winY + winH / 2,
        2,
        winX + winW / 2,
        winY + winH / 2,
        compact ? 24 : 38,
      );
      winGlow.addColorStop(0, isActive ? 'rgba(255, 190, 64, 0.55)' : 'rgba(255, 209, 102, 0.36)');
      winGlow.addColorStop(1, 'rgba(255, 158, 0, 0)');
      ctx.fillStyle = winGlow;
      ctx.beginPath();
      ctx.arc(winX + winW / 2, winY + winH / 2, compact ? 24 : 38, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = isActive ? '#ffd166' : '#f4b942';
      ctx.fillRect(winX, winY, winW, winH);
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = compact ? 1.5 : 2;
      ctx.strokeRect(winX, winY, winW, winH);
      ctx.beginPath();
      ctx.moveTo(winX + winW / 2, winY);
      ctx.lineTo(winX + winW / 2, winY + winH);
      ctx.moveTo(winX, winY + winH / 2);
      ctx.lineTo(winX + winW, winY + winH / 2);
      ctx.stroke();

      // Warm snow reflection below window
      const snowPool = ctx.createRadialGradient(
        winX + winW / 2,
        groundY + 5,
        2,
        winX + winW / 2,
        groundY + 5,
        compact ? 24 : 42,
      );
      snowPool.addColorStop(0, isActive ? 'rgba(255, 190, 64, 0.35)' : 'rgba(255, 190, 64, 0.20)');
      snowPool.addColorStop(1, 'rgba(255, 190, 64, 0)');
      ctx.fillStyle = snowPool;
      ctx.beginPath();
      ctx.ellipse(winX + winW / 2, groundY + 5, compact ? 24 : 42, compact ? 5 : 8, 0, 0, Math.PI * 2);
      ctx.fill();

      // Door
      ctx.fillStyle = '#7f1d1d';
      ctx.fillRect(cx + cw - (compact ? 20 : 28), groundY - (compact ? 16 : 26), compact ? 11 : 16, compact ? 16 : 26);

      // Cozy lantern post
      const lx = compact ? 132 : 244;
      const ly = groundY - (compact ? 20 : 34);
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = compact ? 1.5 : 2.5;
      ctx.beginPath();
      ctx.moveTo(lx, groundY + 2);
      ctx.lineTo(lx, ly);
      ctx.stroke();
      const lanGlow = ctx.createRadialGradient(lx, ly, 1, lx, ly, compact ? 14 : 24);
      lanGlow.addColorStop(0, 'rgba(255, 224, 102, 0.72)');
      lanGlow.addColorStop(1, 'rgba(255, 158, 0, 0)');
      ctx.fillStyle = lanGlow;
      ctx.beginPath();
      ctx.arc(lx, ly, compact ? 14 : 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(lx, ly, compact ? 2.5 : 3.8, 0, Math.PI * 2);
      ctx.fill();

      // Decorated vector Christmas tree on the right
      const tx = compact ? 292 : 486;
      const ty = groundY + 2;
      ctx.fillStyle = '#452719';
      ctx.fillRect(tx - (compact ? 4 : 6), ty - (compact ? 10 : 16), compact ? 8 : 12, compact ? 10 : 16);

      const treeTiers = compact
        ? [
            { w: 46, h: 16, y: ty - 8 },
            { w: 36, h: 15, y: ty - 20 },
            { w: 26, h: 14, y: ty - 31 },
            { w: 15, h: 12, y: ty - 41 },
          ]
        : [
            { w: 74, h: 26, y: ty - 14 },
            { w: 58, h: 24, y: ty - 34 },
            { w: 42, h: 22, y: ty - 52 },
            { w: 26, h: 19, y: ty - 68 },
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

      // Glowing golden star topper
      const starY = treeTiers[treeTiers.length - 1].y - treeTiers[treeTiers.length - 1].h - 2;
      const starPulse = 0.75 + 0.25 * Math.sin(phase * 2.5);
      const starGlow = ctx.createRadialGradient(tx, starY, 1, tx, starY, compact ? 12 : 20);
      starGlow.addColorStop(0, `rgba(255, 224, 102, ${0.8 * starPulse})`);
      starGlow.addColorStop(1, 'rgba(255, 158, 0, 0)');
      ctx.fillStyle = starGlow;
      ctx.beginPath();
      ctx.arc(tx, starY, compact ? 12 : 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(tx, starY, compact ? 3 : 4.5, 0, Math.PI * 2);
      ctx.fill();

      // Twinkling glowing fairy lights
      const fairyLights: Array<[number, number, string, number]> = compact
        ? [
            [tx - 11, ty - 14, '#ff6b6b', 0],
            [tx + 10, ty - 13, '#ffd166', 1.2],
            [tx - 6, ty - 25, '#00f0ff', 2.4],
            [tx + 6, ty - 26, '#ff9e00', 3.6],
            [tx, ty - 36, '#ffd166', 4.8],
          ]
        : [
            [tx - 18, ty - 22, '#ff6b6b', 0],
            [tx + 16, ty - 21, '#ffd166', 1.1],
            [tx - 2, ty - 25, '#00f0ff', 2.2],
            [tx - 13, ty - 41, '#ff9e00', 3.3],
            [tx + 12, ty - 39, '#ff6b6b', 4.4],
            [tx - 7, ty - 56, '#ffd166', 1.7],
            [tx + 7, ty - 54, '#00f0ff', 2.9],
            [tx, ty - 68, '#ff9e00', 0.6],
          ];

      for (const [ox, oy, color, pOffset] of fairyLights) {
        const glowAlpha = 0.45 + 0.55 * Math.sin(phase * (isActive ? 3.2 : 1.8) + pOffset);
        ctx.save();
        ctx.globalAlpha = glowAlpha;
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(ox, oy, compact ? 3.4 : 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(ox, oy, compact ? 1.2 : 1.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Large luminous vector Flame Mascot standing in foreground snow clearing
      const mx = compact ? width * 0.522 : width * 0.538;
      const my = groundY + (compact ? 11 : 18);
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
          size: compact ? 52 : 96,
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

      // Soft drifting snowflakes that melt into rising steam puffs above the flame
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
          Math.abs(flake.x - mx) <= (compact ? 22 : 42) &&
          flake.y >= my - (compact ? 48 : 88) &&
          flake.y <= my - (compact ? 8 : 14)
        ) {
          if (steamPuffs.length < 14) {
            steamPuffs.push({ x: flake.x, y: flake.y - 3, life: 1, maxLife: 1 });
          }
          flake.y = 0;
          flake.x = (flake.x + 89) % width;
        } else if (flake.y >= groundY + 6) {
          flake.y = 0;
          flake.x = (flake.x + 67) % width;
        }
        if (flake.x < 0) flake.x += width;
        if (flake.x >= width) flake.x -= width;
      }

      // Translucent rising steam puffs
      for (let i = steamPuffs.length - 1; i >= 0; i -= 1) {
        const puff = steamPuffs[i];
        ctx.fillStyle = `rgba(241, 245, 249, ${puff.life * 0.45})`;
        ctx.beginPath();
        ctx.arc(puff.x, puff.y, (compact ? 2 : 3.5) * (1.4 - puff.life * 0.4), 0, Math.PI * 2);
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
        aria-label="Сцена: Новогодняя"
      />
    </div>
  );
};
