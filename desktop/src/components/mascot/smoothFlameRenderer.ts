import {
  MascotAccessory,
  MascotFlameColor,
  MascotHeatTierId,
  MascotStageId,
} from '@pixel-focus/shared';
import { FLAME_PALETTES, MascotMicroScene, MascotMood } from './flameTypes';

export interface DrawSmoothFlameOptions {
  ctx: CanvasRenderingContext2D;
  anchorX: number;
  anchorY: number;
  size?: number;
  phase: number;
  stageId: MascotStageId;
  heatTier: MascotHeatTierId;
  flameColor: MascotFlameColor;
  accessory: MascotAccessory;
  mood: MascotMood;
  microScene?: MascotMicroScene;
  eyeLookOffset?: { x: number; y: number };
  jumpOffsetPx?: number;
  showHalo?: boolean;
  showGroundPool?: boolean;
}

interface SmoothStageSpec {
  widthRatio: number;
  heightRatio: number;
  hasLogs: boolean;
  hasTorchBase: boolean;
  hasSideWisps: boolean;
  hasWings: boolean;
}

const STAGE_SPEC: Record<MascotStageId, SmoothStageSpec> = {
  spark: {
    widthRatio: 0.94,
    heightRatio: 0.92,
    hasLogs: false,
    hasTorchBase: false,
    hasSideWisps: false,
    hasWings: false,
  },
  ember: {
    widthRatio: 1.0,
    heightRatio: 0.98,
    hasLogs: false,
    hasTorchBase: false,
    hasSideWisps: false,
    hasWings: false,
  },
  torch: {
    widthRatio: 1.0,
    heightRatio: 1.0,
    hasLogs: false,
    hasTorchBase: true,
    hasSideWisps: false,
    hasWings: false,
  },
  campfire: {
    widthRatio: 1.06,
    heightRatio: 1.04,
    hasLogs: true,
    hasTorchBase: false,
    hasSideWisps: false,
    hasWings: false,
  },
  keeper: {
    widthRatio: 1.1,
    heightRatio: 1.08,
    hasLogs: true,
    hasTorchBase: false,
    hasSideWisps: true,
    hasWings: false,
  },
  solar_spirit: {
    widthRatio: 1.14,
    heightRatio: 1.14,
    hasLogs: true,
    hasTorchBase: false,
    hasSideWisps: true,
    hasWings: true,
  },
};

function drawFlamePath(
  ctx: CanvasRenderingContext2D,
  cx: number,
  baseY: number,
  halfW: number,
  height: number,
  tipSwayX: number,
  lickL: number,
  lickR: number,
): void {
  const tipX = cx + tipSwayX;
  const tipY = baseY - height;
  ctx.beginPath();
  ctx.moveTo(cx, baseY);
  // Right plump base curving up to right lick and tip
  ctx.bezierCurveTo(
    cx + halfW * 0.92,
    baseY,
    cx + halfW * (1.16 + lickR * 0.16),
    baseY - height * 0.34,
    cx + halfW * (0.76 + lickR * 0.2),
    baseY - height * 0.62,
  );
  ctx.bezierCurveTo(
    cx + halfW * 0.44 + tipSwayX * 0.4,
    baseY - height * 0.8,
    tipX + halfW * 0.14,
    tipY + height * 0.12,
    tipX,
    tipY,
  );
  // Left side descending from tip through left lick to plump base
  ctx.bezierCurveTo(
    tipX - halfW * 0.16,
    tipY + height * 0.14,
    cx - halfW * 0.46 + tipSwayX * 0.3,
    baseY - height * 0.78,
    cx - halfW * (0.78 + lickL * 0.2),
    baseY - height * 0.6,
  );
  ctx.bezierCurveTo(
    cx - halfW * (1.16 + lickL * 0.16),
    baseY - height * 0.32,
    cx - halfW * 0.92,
    baseY,
    cx,
    baseY,
  );
  ctx.closePath();
}

function drawGroundAndHalo(
  ctx: CanvasRenderingContext2D,
  cx: number,
  baseY: number,
  bodyW: number,
  bodyH: number,
  phase: number,
  palette: (typeof FLAME_PALETTES)[MascotFlameColor],
  isPaused: boolean,
  isSleeping: boolean,
  isHyper: boolean,
  showHalo: boolean,
  showGroundPool: boolean,
): void {
  const pulse = 1 + Math.sin(phase * 1.4) * 0.06;

  if (showGroundPool) {
    const poolRx = bodyW * (isPaused ? 0.72 : 1.35) * pulse;
    const poolRy = bodyW * 0.32;
    ctx.save();
    ctx.translate(cx, baseY + bodyW * 0.08);
    ctx.scale(1, poolRy / Math.max(1, poolRx));
    const poolGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, poolRx);
    poolGrad.addColorStop(0, palette.poolInner);
    poolGrad.addColorStop(0.55, palette.poolOuter);
    poolGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = poolGrad;
    ctx.beginPath();
    ctx.arc(0, 0, poolRx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  if (showHalo && !isPaused) {
    const haloBoost = isHyper ? 1.24 : isSleeping ? 0.8 : 1.04;
    const haloR = Math.max(bodyW, bodyH) * 0.98 * haloBoost * pulse;
    const haloCy = baseY - bodyH * 0.44;
    const haloGrad = ctx.createRadialGradient(cx, haloCy, bodyW * 0.1, cx, haloCy, haloR);
    haloGrad.addColorStop(0, palette.glowInner);
    haloGrad.addColorStop(0.42, palette.glowMid);
    haloGrad.addColorStop(0.74, palette.glowOuter);
    haloGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = haloGrad;
    ctx.beginPath();
    ctx.arc(cx, haloCy, haloR, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawStageBase(
  ctx: CanvasRenderingContext2D,
  cx: number,
  anchorY: number,
  u: number,
  spec: SmoothStageSpec,
): void {
  if (spec.hasLogs) {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#3c1e0e';
    ctx.lineWidth = u * 3.8;
    ctx.beginPath();
    ctx.moveTo(cx - u * 11, anchorY - u * 0.5);
    ctx.lineTo(cx + u * 11, anchorY - u * 3.2);
    ctx.moveTo(cx + u * 11, anchorY - u * 0.5);
    ctx.lineTo(cx - u * 11, anchorY - u * 3.2);
    ctx.stroke();

    ctx.strokeStyle = '#8b4d24';
    ctx.lineWidth = u * 2.4;
    ctx.beginPath();
    ctx.moveTo(cx - u * 10.6, anchorY - u * 0.7);
    ctx.lineTo(cx + u * 10.6, anchorY - u * 3.1);
    ctx.moveTo(cx + u * 10.6, anchorY - u * 0.7);
    ctx.lineTo(cx - u * 10.6, anchorY - u * 3.1);
    ctx.stroke();
    ctx.restore();
  } else if (spec.hasTorchBase) {
    ctx.save();
    const cupGrad = ctx.createLinearGradient(cx - u * 8, anchorY - u * 5, cx + u * 8, anchorY);
    cupGrad.addColorStop(0, '#64748b');
    cupGrad.addColorStop(0.5, '#94a3b8');
    cupGrad.addColorStop(1, '#334155');
    ctx.fillStyle = cupGrad;
    ctx.beginPath();
    ctx.moveTo(cx - u * 8.5, anchorY - u * 4.5);
    ctx.lineTo(cx + u * 8.5, anchorY - u * 4.5);
    ctx.quadraticCurveTo(cx + u * 6.5, anchorY, cx, anchorY);
    ctx.quadraticCurveTo(cx - u * 6.5, anchorY, cx - u * 8.5, anchorY - u * 4.5);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.lineWidth = Math.max(1, u * 0.5);
    ctx.stroke();
    ctx.restore();
  }
}

function drawSmoothEyesAndMouth(
  ctx: CanvasRenderingContext2D,
  cx: number,
  eyeY: number,
  u: number,
  phase: number,
  mood: MascotMood,
  microScene: MascotMicroScene,
  eyeColor: string,
  outlineColor: string,
  lookX: number,
  lookY: number,
): void {
  const eyeSpread = u * 5.2;
  const lx = cx - eyeSpread + lookX;
  const rx = cx + eyeSpread + lookX;
  const ey = eyeY + lookY;

  const isSleeping = mood === 'sleeping';
  const isEating = mood === 'eating';
  const isCelebrating = mood === 'celebrating';
  const isTickled = mood === 'tickled';
  const isGlaring = mood === 'glaring';
  const isShivering = mood === 'shivering';
  const blinkCycle = phase % 5.5;
  const isBlink = !isSleeping && !isEating && !isCelebrating && !isTickled && blinkCycle > 5.32;

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (isSleeping || isBlink) {
    ctx.strokeStyle = eyeColor;
    ctx.lineWidth = Math.max(1.5, u * 1.1);
    for (const ex of [lx, rx]) {
      ctx.beginPath();
      ctx.arc(ex, ey, u * 2.1, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    }
  } else if (isCelebrating || isEating) {
    ctx.strokeStyle = eyeColor;
    ctx.lineWidth = Math.max(1.6, u * 1.25);
    for (const ex of [lx, rx]) {
      ctx.beginPath();
      ctx.arc(ex, ey + u * 1.1, u * 2.2, 1.12 * Math.PI, 1.88 * Math.PI);
      ctx.stroke();
    }
  } else if (isTickled) {
    ctx.strokeStyle = eyeColor;
    ctx.lineWidth = Math.max(1.6, u * 1.25);
    // > < squeezed eyes
    ctx.beginPath();
    ctx.moveTo(lx - u * 1.9, ey - u * 1.5);
    ctx.lineTo(lx + u * 1.5, ey);
    ctx.lineTo(lx - u * 1.9, ey + u * 1.5);
    ctx.moveTo(rx + u * 1.9, ey - u * 1.5);
    ctx.lineTo(rx - u * 1.5, ey);
    ctx.lineTo(rx + u * 1.9, ey + u * 1.5);
    ctx.stroke();
  } else if (isGlaring) {
    // Angry V-brows + narrowed fierce eyes with specular catchlight
    for (const [idx, ex] of [lx, rx].entries()) {
      const dir = idx === 0 ? 1 : -1;
      ctx.fillStyle = eyeColor;
      ctx.beginPath();
      ctx.ellipse(ex, ey + u * 0.4, u * 2.35, u * 1.7, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(ex - u * 0.65, ey - u * 0.15, u * 0.72, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = outlineColor;
      ctx.lineWidth = Math.max(1.8, u * 1.35);
      ctx.beginPath();
      ctx.moveTo(ex - dir * u * 2.6, ey - u * 2.6);
      ctx.lineTo(ex + dir * u * 2.3, ey - u * 1.1);
      ctx.stroke();
    }
    // Grumpy frown
    ctx.strokeStyle = outlineColor;
    ctx.lineWidth = Math.max(1.5, u * 1.1);
    ctx.beginPath();
    ctx.arc(cx, ey + u * 5.2, u * 2.3, 1.2 * Math.PI, 1.8 * Math.PI);
    ctx.stroke();
  } else {
    // Glossy indie-game eyes with soft lower crescent reflection & dual catchlights
    const drawFullEye = (ex: number) => {
      ctx.fillStyle = eyeColor;
      ctx.beginPath();
      ctx.ellipse(ex, ey, u * 2.25, u * 2.95, 0, 0, Math.PI * 2);
      ctx.fill();

      // Subtle lower crescent sheen
      ctx.fillStyle = 'rgba(186, 230, 253, 0.24)';
      ctx.beginPath();
      ctx.arc(ex, ey + u * 1.15, u * 1.4, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.fill();

      // Primary top-left catchlight
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(ex - u * 0.68, ey - u * 1.05, u * 0.94, 0, Math.PI * 2);
      ctx.fill();

      // Secondary lower-right micro sparkle
      ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
      ctx.beginPath();
      ctx.arc(ex + u * 0.72, ey + u * 0.95, u * 0.44, 0, Math.PI * 2);
      ctx.fill();
    };

    drawFullEye(lx);
    if (microScene === 'wink') {
      ctx.strokeStyle = eyeColor;
      ctx.lineWidth = Math.max(1.6, u * 1.25);
      ctx.beginPath();
      ctx.arc(rx, ey + u * 0.6, u * 2.1, 1.15 * Math.PI, 1.85 * Math.PI);
      ctx.stroke();
    } else {
      drawFullEye(rx);
    }

    if (mood === 'focus') {
      ctx.strokeStyle = eyeColor;
      ctx.lineWidth = Math.max(1.5, u * 1.15);
      ctx.beginPath();
      ctx.moveTo(lx - u * 2.3, ey - u * 3.8);
      ctx.lineTo(lx + u * 2.0, ey - u * 3.1);
      ctx.moveTo(rx + u * 2.3, ey - u * 3.8);
      ctx.lineTo(rx - u * 2.0, ey - u * 3.1);
      ctx.stroke();
    }

    if (isShivering) {
      ctx.strokeStyle = eyeColor;
      ctx.lineWidth = Math.max(1.4, u * 1.0);
      ctx.beginPath();
      ctx.moveTo(cx - u * 2.6, ey + u * 4.8);
      ctx.quadraticCurveTo(cx - u * 1.3, ey + u * 3.9, cx, ey + u * 4.8);
      ctx.quadraticCurveTo(cx + u * 1.3, ey + u * 5.7, cx + u * 2.6, ey + u * 4.8);
      ctx.stroke();
    }
  }

  // Eating marshmallow & happy mouth
  if (isEating) {
    const chomp = 0.75 + Math.abs(Math.sin(phase * 3.6)) * 1.25;
    ctx.fillStyle = outlineColor;
    ctx.beginPath();
    ctx.ellipse(cx, ey + u * 4.1, u * 1.9, u * chomp, 0, 0, Math.PI * 2);
    ctx.fill();

    const treatX = cx + u * (5.2 + Math.sin(phase * 3.6) * 0.9);
    const treatY = ey + u * 3.5;
    ctx.strokeStyle = '#9c5a2c';
    ctx.lineWidth = Math.max(1.5, u * 0.9);
    ctx.beginPath();
    ctx.moveTo(treatX + u * 2.4, treatY);
    ctx.lineTo(treatX + u * 8.2, treatY + u * 1.4);
    ctx.stroke();

    ctx.fillStyle = '#fff9f0';
    ctx.strokeStyle = 'rgba(255, 190, 120, 0.85)';
    ctx.lineWidth = Math.max(1, u * 0.55);
    ctx.beginPath();
    ctx.ellipse(treatX, treatY, u * 2.5, u * 1.9, -0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (isCelebrating || isTickled) {
    ctx.fillStyle = eyeColor;
    ctx.beginPath();
    ctx.arc(cx, ey + u * 3.8, u * 2.1, 0, Math.PI);
    ctx.fill();
  }
  ctx.restore();
}

function drawSmoothAccessories(
  ctx: CanvasRenderingContext2D,
  cx: number,
  baseY: number,
  eyeY: number,
  topY: number,
  u: number,
  accessory: MascotAccessory,
  eyeSpread: number,
): void {
  if (accessory === 'none') return;
  ctx.save();

  if (accessory === 'scarf') {
    const sy = baseY - u * 1.8;
    ctx.lineCap = 'round';
    ctx.fillStyle = '#e63946';
    ctx.beginPath();
    ctx.ellipse(cx, sy, u * 9.5, u * 2.7, 0, 0, Math.PI * 2);
    ctx.fill();

    // Cream stripes
    ctx.fillStyle = '#fff5eb';
    ctx.fillRect(cx - u * 4.8, sy - u * 1.7, u * 2.1, u * 3.4);
    ctx.fillRect(cx + u * 1.4, sy - u * 1.7, u * 2.1, u * 3.4);

    // Trailing scarf tail
    ctx.fillStyle = '#c92a37';
    ctx.beginPath();
    ctx.moveTo(cx + u * 3.2, sy + u * 0.6);
    ctx.quadraticCurveTo(cx + u * 8.4, sy + u * 2.8, cx + u * 6.8, sy + u * 6.0);
    ctx.lineTo(cx + u * 3.6, sy + u * 5.2);
    ctx.closePath();
    ctx.fill();
  } else if (accessory === 'glasses') {
    const lx = cx - eyeSpread;
    const rx = cx + eyeSpread;
    for (const ex of [lx, rx]) {
      ctx.fillStyle = 'rgba(56, 189, 248, 0.28)';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = Math.max(1.5, u * 1.05);
      ctx.beginPath();
      ctx.ellipse(ex, eyeY, u * 3.6, u * 3.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = 'rgba(224, 242, 254, 0.72)';
      ctx.lineWidth = Math.max(1, u * 0.55);
      ctx.beginPath();
      ctx.moveTo(ex - u * 2.0, eyeY - u * 1.4);
      ctx.lineTo(ex - u * 0.4, eyeY - u * 2.2);
      ctx.stroke();
    }
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = Math.max(1.4, u * 0.95);
    ctx.beginPath();
    ctx.moveTo(lx + u * 3.5, eyeY - u * 0.4);
    ctx.lineTo(rx - u * 3.5, eyeY - u * 0.4);
    ctx.stroke();
  } else if (accessory === 'headphones') {
    const bandY = Math.max(topY + u * 2.5, eyeY - u * 6.8);
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = Math.max(2, u * 1.5);
    ctx.beginPath();
    ctx.arc(cx, eyeY - u * 0.5, u * 10.6, Math.PI * 1.08, Math.PI * 1.92);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.lineWidth = Math.max(1, u * 0.6);
    ctx.beginPath();
    ctx.arc(cx, bandY + u * 6.1, u * 10.7, Math.PI * 1.25, Math.PI * 1.75);
    ctx.stroke();

    for (const dir of [-1, 1]) {
      const ex = cx + dir * u * 10.8;
      ctx.fillStyle = '#1e293b';
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = Math.max(1.4, u * 0.85);
      ctx.beginPath();
      ctx.ellipse(ex, eyeY + u * 0.4, u * 2.3, u * 4.1, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  } else if (accessory === 'crown') {
    const cy = topY + u * 3.2;
    const crownGrad = ctx.createLinearGradient(cx - u * 5.5, cy - u * 6, cx + u * 5.5, cy);
    crownGrad.addColorStop(0, '#fef08a');
    crownGrad.addColorStop(0.5, '#facc15');
    crownGrad.addColorStop(1, '#d97706');
    ctx.fillStyle = crownGrad;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
    ctx.lineWidth = Math.max(1, u * 0.5);
    ctx.beginPath();
    ctx.moveTo(cx - u * 6.2, cy);
    ctx.lineTo(cx - u * 6.8, cy - u * 5.2);
    ctx.lineTo(cx - u * 2.8, cy - u * 2.2);
    ctx.lineTo(cx, cy - u * 6.8);
    ctx.lineTo(cx + u * 2.8, cy - u * 2.2);
    ctx.lineTo(cx + u * 6.8, cy - u * 5.2);
    ctx.lineTo(cx + u * 6.2, cy);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (accessory === 'helmet') {
    const hy = Math.max(topY + u * 2.6, eyeY - u * 4.5);
    const helmGrad = ctx.createLinearGradient(cx, hy - u * 6.5, cx, hy + u * 1.5);
    helmGrad.addColorStop(0, '#cbd5e1');
    helmGrad.addColorStop(1, '#475569');
    ctx.fillStyle = helmGrad;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.lineWidth = Math.max(1, u * 0.6);
    ctx.beginPath();
    ctx.arc(cx, hy + u * 0.5, u * 8.6, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Glowing crest gem
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.ellipse(cx, hy - u * 7.8, u * 1.4, u * 2.1, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

export function drawSmoothFlame({
  ctx,
  anchorX,
  anchorY,
  size = 84,
  phase,
  stageId,
  heatTier,
  flameColor,
  accessory,
  mood,
  microScene = 'none',
  eyeLookOffset = { x: 0, y: 0 },
  jumpOffsetPx = 0,
  showHalo = true,
  showGroundPool = false,
}: DrawSmoothFlameOptions): void {
  const palette = FLAME_PALETTES[flameColor] ?? FLAME_PALETTES.classic;
  const spec = STAGE_SPEC[stageId] ?? STAGE_SPEC.spark;

  const isPaused = mood === 'paused';
  const isSleeping = mood === 'sleeping';
  const isGlaring = mood === 'glaring';
  const isTickled = mood === 'tickled';
  const isCelebrating = mood === 'celebrating';
  const isShivering = mood === 'shivering';
  const isHyper = !isPaused && !isSleeping && heatTier === 'hyperfocus';
  const isSteady = !isPaused && !isSleeping && heatTier === 'steady';

  const u = size / 32;
  const shiverDx = isShivering
    ? Math.sin(phase * 14) * u * 1.0
    : isGlaring
      ? Math.sin(phase * 9) * u * 0.5
      : 0;
  const hopDy = isCelebrating
    ? -Math.abs(Math.sin(phase * 3.4)) * u * 3.2
    : isTickled
      ? -Math.abs(Math.sin(phase * 5)) * u * 1.4
      : 0;

  const cx = anchorX + shiverDx;
  const baseLift = spec.hasLogs || spec.hasTorchBase ? -u * 2.4 : 0;
  const baseY = anchorY + baseLift + hopDy + jumpOffsetPx;

  const tierW = isHyper ? 1.12 : isSteady ? 1.05 : 1.0;
  const tierH = isHyper ? 1.12 : isSteady ? 1.05 : 1.0;
  const moodScale = isSleeping ? 0.88 : isTickled ? 1.06 : 1.0;

  const halfW = u * 9.5 * spec.widthRatio * tierW * moodScale;
  const bodyH =
    u *
    21.5 *
    spec.heightRatio *
    tierH *
    moodScale *
    (1 + Math.sin(phase * 2.2) * 0.03);

  drawGroundAndHalo(
    ctx,
    cx,
    anchorY + hopDy + jumpOffsetPx,
    halfW * 2,
    bodyH,
    phase,
    palette,
    isPaused,
    isSleeping,
    isHyper,
    showHalo,
    showGroundPool,
  );

  drawStageBase(ctx, cx, anchorY + hopDy + jumpOffsetPx, u, spec);

  // Paused dim ember state
  if (isPaused) {
    const emberH = bodyH * 0.44;
    const emberW = halfW * 0.82;
    const emberGrad = ctx.createRadialGradient(
      cx,
      baseY - emberH * 0.35,
      u * 1,
      cx,
      baseY - emberH * 0.45,
      emberW * 1.2,
    );
    emberGrad.addColorStop(0, palette.core);
    emberGrad.addColorStop(0.5, palette.mid);
    emberGrad.addColorStop(1, palette.outer);
    ctx.fillStyle = emberGrad;
    drawFlamePath(ctx, cx, baseY, emberW, emberH, 0, 0, 0);
    ctx.fill();

    // Sleepy closed lines + curling smoke wisp
    ctx.strokeStyle = palette.eye;
    ctx.lineWidth = Math.max(1.4, u * 1.0);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - u * 4.4, baseY - emberH * 0.48);
    ctx.lineTo(cx - u * 1.6, baseY - emberH * 0.48);
    ctx.moveTo(cx + u * 1.6, baseY - emberH * 0.48);
    ctx.lineTo(cx + u * 4.4, baseY - emberH * 0.48);
    ctx.stroke();

    const smokeProg = (phase * 0.45) % 1;
    const sx = cx + Math.sin(phase * 1.8) * u * 2.2;
    const sy = baseY - emberH - u * (2 + smokeProg * 9);
    ctx.fillStyle = `rgba(226, 232, 240, ${(1 - smokeProg) * 0.65})`;
    ctx.beginPath();
    ctx.arc(sx, sy, u * (1.2 + smokeProg * 1.4), 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  // Optional flame wings for solar_spirit
  if (spec.hasWings) {
    ctx.save();
    const wingY = baseY - bodyH * 0.45 + Math.sin(phase * 2.8) * u * 1.2;
    for (const dir of [-1, 1]) {
      ctx.fillStyle = palette.glowMid;
      ctx.beginPath();
      ctx.moveTo(cx + dir * halfW * 0.65, wingY);
      ctx.quadraticCurveTo(
        cx + dir * halfW * 1.65,
        wingY - u * 6.5,
        cx + dir * halfW * 1.45,
        wingY + u * 3.4,
      );
      ctx.quadraticCurveTo(
        cx + dir * halfW * 1.0,
        wingY + u * 4.2,
        cx + dir * halfW * 0.65,
        wingY + u * 2.2,
      );
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  const tipSway = isSleeping ? 0 : Math.sin(phase * 1.8) * u * 2.2;
  const lickL = isSleeping ? 0 : Math.max(0, Math.sin(phase * 2.6)) * (isGlaring || isTickled ? 1.4 : 0.9);
  const lickR = isSleeping ? 0 : Math.max(0, Math.cos(phase * 2.3)) * (isGlaring || isTickled ? 1.4 : 0.9);

  // Outer flame contour with multi-stop silky gradient
  const outerGrad = ctx.createLinearGradient(cx, baseY - bodyH, cx, baseY);
  outerGrad.addColorStop(0, palette.spark);
  outerGrad.addColorStop(0.28, palette.mid);
  outerGrad.addColorStop(0.66, palette.outer);
  outerGrad.addColorStop(1, palette.outer);
  ctx.save();
  ctx.fillStyle = outerGrad;
  ctx.shadowColor = palette.outer;
  ctx.shadowBlur = u * 2.6;
  drawFlamePath(ctx, cx, baseY, halfW, bodyH, tipSway, lickL, lickR);
  ctx.fill();
  ctx.restore();

  // Mid bright amber layer
  const midGrad = ctx.createLinearGradient(cx, baseY - bodyH * 0.82, cx, baseY);
  midGrad.addColorStop(0, palette.core);
  midGrad.addColorStop(0.45, palette.mid);
  midGrad.addColorStop(0.85, palette.mid);
  midGrad.addColorStop(1, palette.outer);
  ctx.fillStyle = midGrad;
  drawFlamePath(
    ctx,
    cx,
    baseY - u * 0.5,
    halfW * 0.78,
    bodyH * 0.82,
    tipSway * 0.7,
    lickL * 0.45,
    lickR * 0.45,
  );
  ctx.fill();

  // Silky luminous white-gold radial inner core
  const coreGrad = ctx.createRadialGradient(
    cx,
    baseY - bodyH * 0.28,
    u * 0.4,
    cx,
    baseY - bodyH * 0.34,
    halfW * 0.68,
  );
  coreGrad.addColorStop(0, isHyper ? '#ffffff' : palette.core);
  coreGrad.addColorStop(0.55, palette.core);
  coreGrad.addColorStop(0.85, palette.glowInner);
  coreGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = coreGrad;
  drawFlamePath(
    ctx,
    cx,
    baseY - u * 1.1,
    halfW * 0.54,
    bodyH * 0.58,
    tipSway * 0.35,
    0,
    0,
  );
  ctx.fill();

  // Subtle translucent inner rim highlight
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
  ctx.lineWidth = Math.max(0.8, u * 0.48);
  drawFlamePath(
    ctx,
    cx,
    baseY - u * 0.7,
    halfW * 0.88,
    bodyH * 0.90,
    tipSway * 0.85,
    lickL * 0.7,
    lickR * 0.7,
  );
  ctx.stroke();
  ctx.restore();

  // Side wisps for keeper / solar_spirit
  if (spec.hasSideWisps) {
    for (const [idx, dir] of [-1, 1].entries()) {
      const wx = cx + dir * (halfW + u * 2.8);
      const wy = baseY - bodyH * 0.52 + Math.sin(phase * 2.4 + idx * 2) * u * 2.4;
      ctx.fillStyle = palette.spark;
      ctx.beginPath();
      ctx.arc(wx, wy, u * 1.1, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Expressive glossy eyes & mouth
  const eyeY = baseY - bodyH * 0.4;
  drawSmoothEyesAndMouth(
    ctx,
    cx,
    eyeY,
    u,
    phase,
    mood,
    microScene,
    palette.eye,
    palette.outline,
    eyeLookOffset.x * u * 1.4,
    eyeLookOffset.y * u * 1.4,
  );

  // Accessories
  drawSmoothAccessories(
    ctx,
    cx,
    baseY,
    eyeY,
    baseY - bodyH,
    u,
    accessory,
    u * 5.2,
  );

  // Micro-scenes
  if (microScene === 'book') {
    ctx.save();
    ctx.fillStyle = '#f8fafc';
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = Math.max(1, u * 0.6);
    ctx.beginPath();
    ctx.rect(cx - u * 13.5, eyeY + u * 1.2, u * 6.2, u * 4.8);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  } else if (microScene === 'marshmallow') {
    ctx.save();
    ctx.strokeStyle = '#9c5a2c';
    ctx.lineWidth = Math.max(1.2, u * 0.8);
    ctx.beginPath();
    ctx.moveTo(cx + u * 6.2, eyeY + u * 4.2);
    ctx.lineTo(cx + u * 12.2, eyeY + u * 2.4);
    ctx.stroke();
    ctx.fillStyle = '#fff9f0';
    ctx.beginPath();
    ctx.ellipse(cx + u * 12.5, eyeY + u * 2.2, u * 2.2, u * 1.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else if (microScene === 'spark_catch') {
    const sy = eyeY - u * 2.5 + Math.sin(phase * 3) * u * 1.4;
    ctx.fillStyle = palette.spark;
    ctx.beginPath();
    ctx.arc(cx + u * 11, sy, u * 1.3, 0, Math.PI * 2);
    ctx.fill();
  }

  // Sleeping Zzz
  if (isSleeping) {
    const zProg = (phase * 0.45) % 1;
    const zx = cx + u * 8.2 + zProg * u * 2.4;
    const zy = baseY - bodyH * 0.75 - zProg * u * 6;
    ctx.save();
    ctx.fillStyle = `rgba(186, 230, 253, ${(1 - zProg) * 0.92})`;
    ctx.font = `700 ${Math.max(9, Math.round(u * 4.2))}px Inter, sans-serif`;
    ctx.fillText('Z', zx, zy);
    ctx.restore();
  }

  // Softer animated floating ember sparks with warm radial halos
  const sparkCount =
    isTickled || isCelebrating || isHyper ? 7 : mood === 'eating' || isSteady ? 5 : isSleeping ? 2 : 3;
  for (let i = 0; i < sparkCount; i += 1) {
    const life = (phase * 0.65 + i * 0.37) % 1;
    const sy = baseY - bodyH * (0.45 + life * 0.72);
    const sx =
      cx +
      Math.sin(phase * 1.6 + i * 1.9) * (halfW * 0.75) +
      (i % 2 === 0 ? -1 : 1) * u * 2;
    const r = Math.max(0.8, u * (1.15 - life * 0.65));
    const emberColor = isCelebrating && i % 2 === 0 ? '#00f0ff' : palette.spark;

    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - life);
    const haloGrad = ctx.createRadialGradient(sx, sy, 0, sx, sy, r * 2.8);
    haloGrad.addColorStop(0, emberColor);
    haloGrad.addColorStop(0.5, palette.glowMid);
    haloGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = haloGrad;
    ctx.beginPath();
    ctx.arc(sx, sy, r * 2.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = emberColor;
    ctx.beginPath();
    ctx.arc(sx, sy, r * 0.85, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}
