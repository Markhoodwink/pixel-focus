import {
  MascotAccessory,
  MascotFlameColor,
  MascotHeatTierId,
  MascotStageId,
} from '@pixel-focus/shared';
import { FLAME_PALETTES, MascotMicroScene, MascotMood } from './flameTypes';

export interface DrawFlameOptions {
  ctx: CanvasRenderingContext2D;
  anchorX: number;
  anchorY: number;
  scale?: number;
  tick: number;
  stageId: MascotStageId;
  heatTier: MascotHeatTierId;
  flameColor: MascotFlameColor;
  accessory: MascotAccessory;
  mood: MascotMood;
  microScene?: MascotMicroScene;
  eyeLookOffset?: { x: -1 | 0 | 1; y: -1 | 0 | 1 };
  jumpOffsetPx?: number;
}

interface StageGeometry {
  halfW: number;
  bodyH: number;
  tipH: number;
  hasLogs: boolean;
  hasTorchBase: boolean;
  hasSideWisps: boolean;
  hasWings: boolean;
}

const STAGE_GEOMETRY: Record<MascotStageId, StageGeometry> = {
  spark: {
    halfW: 4,
    bodyH: 7,
    tipH: 3,
    hasLogs: false,
    hasTorchBase: false,
    hasSideWisps: false,
    hasWings: false,
  },
  ember: {
    halfW: 5,
    bodyH: 8,
    tipH: 4,
    hasLogs: false,
    hasTorchBase: false,
    hasSideWisps: false,
    hasWings: false,
  },
  torch: {
    halfW: 5,
    bodyH: 10,
    tipH: 4,
    hasLogs: false,
    hasTorchBase: true,
    hasSideWisps: false,
    hasWings: false,
  },
  campfire: {
    halfW: 6,
    bodyH: 10,
    tipH: 5,
    hasLogs: true,
    hasTorchBase: false,
    hasSideWisps: false,
    hasWings: false,
  },
  keeper: {
    halfW: 6,
    bodyH: 11,
    tipH: 5,
    hasLogs: true,
    hasTorchBase: false,
    hasSideWisps: true,
    hasWings: false,
  },
  solar_spirit: {
    halfW: 7,
    bodyH: 12,
    tipH: 6,
    hasLogs: true,
    hasTorchBase: false,
    hasSideWisps: true,
    hasWings: true,
  },
};

export function drawPixelFlame({
  ctx,
  anchorX,
  anchorY,
  scale = 1,
  tick,
  stageId,
  heatTier,
  flameColor,
  accessory,
  mood,
  microScene = 'none',
  eyeLookOffset = { x: 0, y: 0 },
  jumpOffsetPx = 0,
}: DrawFlameOptions): void {
  const palette = FLAME_PALETTES[flameColor] ?? FLAME_PALETTES.classic;
  const geom = STAGE_GEOMETRY[stageId] ?? STAGE_GEOMETRY.spark;

  const isPaused = mood === 'paused';
  const isSleeping = mood === 'sleeping';
  const isHyper = !isPaused && !isSleeping && heatTier === 'hyperfocus';
  const isSteady = !isPaused && !isSleeping && heatTier === 'steady';
  const isTickled = mood === 'tickled';
  const isCelebrating = mood === 'celebrating';
  const isShivering = mood === 'shivering';

  const shiverDx = isShivering ? (tick % 2 === 0 ? -1 : 1) : 0;
  const hopDy = isCelebrating
    ? -Math.abs(Math.round(Math.sin(tick * 0.7) * 2))
    : isTickled
      ? -(tick % 2)
      : 0;
  const baseX = Math.round(anchorX + shiverDx * scale);
  const baseY = Math.round(anchorY + (hopDy + jumpOffsetPx) * scale);

  const px = (dx: number, dy: number, w: number, h: number, color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(
      Math.round(baseX + dx * scale),
      Math.round(baseY + dy * scale),
      Math.max(1, Math.round(w * scale)),
      Math.max(1, Math.round(h * scale)),
    );
  };

  // Base props (torch holder or campfire logs)
  if (geom.hasLogs) {
    px(-geom.halfW - 1, -2, geom.halfW * 2 + 2, 2, '#4a2c18');
    px(-geom.halfW, -2, geom.halfW * 2, 1, '#7f4f24');
  } else if (geom.hasTorchBase) {
    px(-2, -1, 4, 2, '#3d405b');
    px(-3, -2, 6, 1, '#6c757d');
  }

  const baseLift = geom.hasLogs || geom.hasTorchBase ? -2 : 0;

  // Compact paused smoldering ember
  if (isPaused) {
    const emberW = Math.max(4, geom.halfW);
    px(-emberW, baseLift - 4, emberW * 2, 4, palette.outline);
    px(-emberW + 1, baseLift - 3, emberW * 2 - 2, 2, palette.outer);
    px(-emberW + 2, baseLift - 3, Math.max(2, emberW * 2 - 4), 1, palette.mid);
    // Sleepy dim eyes
    px(-2, baseLift - 2, 1, 1, palette.eye);
    px(1, baseLift - 2, 1, 1, palette.eye);
    // Gentle smoke wisp
    const smokeY = baseLift - 6 - (Math.floor(tick / 3) % 5);
    const smokeX = Math.round(Math.sin(tick * 0.3) * 1);
    px(smokeX, smokeY, 1, 1, 'rgba(180, 196, 212, 0.75)');
    return;
  }

  // Compute dynamic flame dimensions from stage + heat tier + mood
  const tierBonusW = isHyper ? 2 : isSteady ? 1 : 0;
  const tierBonusH = isHyper ? 3 : isSteady ? 1 : 0;
  const halfW = geom.halfW + tierBonusW + (isTickled ? 1 : 0) - (isSleeping ? 1 : 0);
  const bodyH =
    geom.bodyH +
    tierBonusH +
    (isTickled ? 2 : 0) -
    (isSleeping ? 2 : 0) +
    (tick % 6 < 3 ? 0 : 1);
  const tipH = geom.tipH + (isHyper ? 2 : 0) + (tick % 4 < 2 ? 0 : 1);
  const sway = isSleeping ? 0 : Math.round(Math.sin(tick * 0.45) * 1);

  // Subtle aura for hyperfocus or solar_spirit
  if (isHyper || stageId === 'solar_spirit') {
    const pulse = tick % 4 < 2 ? 2 : 1;
    px(
      -halfW - pulse - 1,
      baseLift - bodyH - tipH - 1,
      (halfW + pulse + 1) * 2,
      bodyH + tipH + 2,
      palette.glow,
    );
  } else {
    px(-halfW - 1, baseLift - 2, (halfW + 1) * 2, 3, palette.glow);
  }

  // Optional side wings for solar_spirit
  if (geom.hasWings) {
    const wingFlicker = tick % 4 < 2 ? 1 : 0;
    px(-halfW - 3, baseLift - bodyH + 2 - wingFlicker, 2, 5, palette.outer);
    px(halfW + 1, baseLift - bodyH + 2 - wingFlicker, 2, 5, palette.outer);
    px(-halfW - 2, baseLift - bodyH + 3 - wingFlicker, 1, 3, palette.mid);
    px(halfW + 1, baseLift - bodyH + 3 - wingFlicker, 1, 3, palette.mid);
  }

  // Optional side wisps for keeper / solar_spirit
  if (geom.hasSideWisps) {
    const wy = baseLift - bodyH + ((tick % 6) - 2);
    px(-halfW - 2, wy, 1, 2, palette.spark);
    px(halfW + 1, wy - 1, 1, 2, palette.spark);
  }

  // Outer silhouette + dark outline
  px(-halfW, baseLift - bodyH, halfW * 2, bodyH, palette.outline);
  px(-halfW + 1, baseLift - bodyH + 1, halfW * 2 - 2, bodyH - 1, palette.outer);
  px(-halfW + 1, baseLift - 1, halfW * 2 - 2, 1, palette.outline);

  // Tapered animated flame tip
  for (let row = 0; row < tipH; row += 1) {
    const rowW = Math.max(2, (halfW - 1) * 2 - row * 2);
    const tipDx = -Math.floor(rowW / 2) + Math.round((sway * (row + 1)) / Math.max(1, tipH));
    const tipDy = baseLift - bodyH - row - 1;
    px(tipDx - 1, tipDy, rowW + 2, 1, palette.outline);
    px(tipDx, tipDy, rowW, 1, row < 2 ? palette.outer : palette.mid);
  }
  px(sway - 1, baseLift - bodyH - tipH - 1, 2, 1, palette.outline);

  // Mid flame layer
  const midHalfW = Math.max(2, halfW - 2);
  const midH = Math.max(4, bodyH - 2);
  px(-midHalfW, baseLift - midH, midHalfW * 2, midH - 1, palette.mid);
  px(-midHalfW + 1, baseLift - midH - 1, midHalfW * 2 - 2, 2, palette.mid);

  // Inner bright core
  const coreHalfW = Math.max(1, midHalfW - 1);
  const coreH = Math.max(3, midH - 2);
  px(-coreHalfW, baseLift - coreH, coreHalfW * 2, coreH - 1, isHyper ? '#ffffff' : palette.core);

  // Facial expressions
  const eyeY = baseLift - Math.max(4, Math.floor(bodyH * 0.56));
  const leftEyeX = -2 + eyeLookOffset.x;
  const rightEyeX = 1 + eyeLookOffset.x;
  const lookDy = eyeLookOffset.y;

  const isBlink = !isSleeping && !isTickled && !isCelebrating && tick % 30 === 0;

  if (isSleeping || isBlink) {
    px(-3, eyeY, 2, 1, palette.eye);
    px(1, eyeY, 2, 1, palette.eye);
  } else if (isCelebrating) {
    // Happy ^ ^ eyes
    px(-3, eyeY, 1, 1, palette.eye);
    px(-2, eyeY - 1, 1, 1, palette.eye);
    px(-1, eyeY, 1, 1, palette.eye);
    px(1, eyeY, 1, 1, palette.eye);
    px(2, eyeY - 1, 1, 1, palette.eye);
    px(3, eyeY, 1, 1, palette.eye);
  } else if (isTickled) {
    // Squeezed > < eyes
    px(-3, eyeY - 1, 1, 1, palette.eye);
    px(-2, eyeY, 1, 1, palette.eye);
    px(-3, eyeY + 1, 1, 1, palette.eye);
    px(2, eyeY - 1, 1, 1, palette.eye);
    px(1, eyeY, 1, 1, palette.eye);
    px(2, eyeY + 1, 1, 1, palette.eye);
  } else if (microScene === 'wink') {
    px(leftEyeX, eyeY + lookDy, 1, 2, palette.eye);
    px(1, eyeY + 1, 2, 1, palette.eye);
  } else {
    px(leftEyeX, eyeY + lookDy, 1, 2, palette.eye);
    px(rightEyeX, eyeY + lookDy, 1, 2, palette.eye);

    if (mood === 'glaring') {
      px(-3, eyeY - 1, 2, 1, palette.outline);
      px(1, eyeY - 1, 2, 1, palette.outline);
      px(-2, eyeY, 1, 1, palette.outline);
      px(1, eyeY, 1, 1, palette.outline);
    } else if (mood === 'focus') {
      px(-3, eyeY - 1, 2, 1, palette.eye);
      px(1, eyeY - 1, 2, 1, palette.eye);
    }
  }

  // Mouth for eating or tickled/celebrating
  if (mood === 'eating') {
    const open = tick % 4 < 2;
    px(-1, eyeY + 3, 2, open ? 2 : 1, palette.outline);
    // Marshmallow on stick being chomped
    const treatDx = tick % 4 < 2 ? 2 : 3;
    px(treatDx, eyeY + 2, 2, 2, '#ffffff');
    px(treatDx + 2, eyeY + 3, 3, 1, '#8d5524');
  } else if (isCelebrating || isTickled) {
    px(-1, eyeY + 3, 2, 1, palette.eye);
  }

  // Accessories rendered crisply on top of the flame
  if (accessory === 'scarf') {
    const scarfY = baseLift - 2;
    px(-halfW, scarfY, halfW * 2, 2, '#c62835');
    px(-halfW + 1, scarfY, 2, 2, '#f1faee');
    px(1, scarfY, 2, 2, '#f1faee');
    px(halfW - 2, scarfY + 1, 2, 2, '#e63946');
  }

  if (accessory === 'glasses') {
    px(-4, eyeY - 1, 3, 3, '#1d3557');
    px(1, eyeY - 1, 3, 3, '#1d3557');
    px(-1, eyeY, 2, 1, '#1d3557');
    px(-3, eyeY, 1, 1, '#90e0ef');
    px(2, eyeY, 1, 1, '#90e0ef');
  }

  if (accessory === 'headphones') {
    const topY = baseLift - bodyH - 1;
    px(-halfW, topY, halfW * 2, 1, '#2b2d42');
    px(-halfW - 1, topY + 1, 1, eyeY - topY, '#2b2d42');
    px(halfW, topY + 1, 1, eyeY - topY, '#2b2d42');
    px(-halfW - 2, eyeY - 1, 2, 4, '#457b9d');
    px(halfW, eyeY - 1, 2, 4, '#457b9d');
  }

  if (accessory === 'helmet') {
    const helmY = baseLift - bodyH - 2;
    px(-halfW + 1, helmY, halfW * 2 - 2, 3, '#5c6b73');
    px(-halfW + 2, helmY - 1, halfW * 2 - 4, 1, '#9db4c0');
    px(-1, helmY - 2, 2, 2, '#ffd166');
  }

  if (accessory === 'crown') {
    const crownY = baseLift - bodyH - tipH;
    px(-3, crownY, 6, 2, '#f59e0b');
    px(-3, crownY - 1, 1, 1, '#fde047');
    px(0, crownY - 2, 1, 2, '#fde047');
    px(2, crownY - 1, 1, 1, '#fde047');
  }

  // Focus micro-scenes
  if (microScene === 'book') {
    px(-halfW - 4, eyeY + 1, 4, 3, '#457b9d');
    px(-halfW - 3, eyeY + 1, 2, 2, '#f1faee');
  } else if (microScene === 'marshmallow') {
    px(halfW + 1, eyeY + 1, 3, 1, '#8d5524');
    px(halfW + 3, eyeY, 2, 2, '#ffffff');
  } else if (microScene === 'spark_catch') {
    const bob = tick % 4 < 2 ? 0 : -1;
    px(halfW + 2, eyeY - 3 + bob, 2, 2, palette.spark);
  }

  // Sleeping Zzz
  if (isSleeping) {
    const zPhase = Math.floor(tick / 4) % 4;
    px(halfW + 1, baseLift - bodyH - 2 - zPhase, 2, 1, '#a8dadc');
    px(halfW + 2, baseLift - bodyH - 1 - zPhase, 1, 1, '#a8dadc');
    px(halfW + 1, baseLift - bodyH - zPhase, 2, 1, '#a8dadc');
  }

  // Rising sparks (more intense for steady/hyperfocus/eating/celebrating/tickled)
  const sparkCount =
    isTickled || isCelebrating || isHyper
      ? 5
      : mood === 'eating' || isSteady
        ? 3
        : 1;

  for (let i = 0; i < sparkCount; i += 1) {
    const age = (tick + i * 3) % 10;
    const sy = baseLift - bodyH - 2 - age;
    const sx =
      ((i % 2 === 0 ? -1 : 1) * (1 + (i % 3))) +
      Math.round(Math.sin(tick * 0.4 + i) * 2);
    const color =
      mood === 'eating' && i % 2 === 1
        ? '#ffd166'
        : isCelebrating && i % 2 === 0
          ? '#a8dadc'
          : palette.spark;
    px(sx, sy, 1, 1, color);
  }
}
