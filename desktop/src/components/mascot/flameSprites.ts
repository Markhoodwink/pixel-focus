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
  showHalo?: boolean;
  showGroundPool?: boolean;
}

interface StageGeometry {
  halfW: number;
  bodyH: number;
  hasLogs: boolean;
  hasTorchBase: boolean;
  hasSideWisps: boolean;
  hasWings: boolean;
}

const GRID_SIZE = 28;
const GRID_CX = 14;
const GRID_BASE_Y = 25;

const STAGE_GEOMETRY: Record<MascotStageId, StageGeometry> = {
  spark: {
    halfW: 7.0,
    bodyH: 17,
    hasLogs: false,
    hasTorchBase: false,
    hasSideWisps: false,
    hasWings: false,
  },
  ember: {
    halfW: 7.4,
    bodyH: 18,
    hasLogs: false,
    hasTorchBase: false,
    hasSideWisps: false,
    hasWings: false,
  },
  torch: {
    halfW: 7.4,
    bodyH: 18,
    hasLogs: false,
    hasTorchBase: true,
    hasSideWisps: false,
    hasWings: false,
  },
  campfire: {
    halfW: 7.8,
    bodyH: 18,
    hasLogs: true,
    hasTorchBase: false,
    hasSideWisps: false,
    hasWings: false,
  },
  keeper: {
    halfW: 8.2,
    bodyH: 19,
    hasLogs: true,
    hasTorchBase: false,
    hasSideWisps: true,
    hasWings: false,
  },
  solar_spirit: {
    halfW: 8.6,
    bodyH: 20,
    hasLogs: true,
    hasTorchBase: false,
    hasSideWisps: true,
    hasWings: true,
  },
};

function drawPixelDisc(
  px: (gx: number, gy: number, w: number, h: number, color: string) => void,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  color: string,
) {
  const iry = Math.max(1, Math.round(ry));
  for (let dy = -iry; dy <= iry; dy += 1) {
    const norm = dy / Math.max(1, ry);
    const span = Math.round(rx * Math.sqrt(Math.max(0, 1 - norm * norm)));
    if (span > 0) {
      px(cx - span, cy + dy, span * 2 + 1, 1, color);
    }
  }
}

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
  showHalo = true,
  showGroundPool = false,
}: DrawFlameOptions): void {
  const palette = FLAME_PALETTES[flameColor] ?? FLAME_PALETTES.classic;
  const geom = STAGE_GEOMETRY[stageId] ?? STAGE_GEOMETRY.spark;

  const isPaused = mood === 'paused';
  const isSleeping = mood === 'sleeping';
  const isGlaring = mood === 'glaring';
  const isTickled = mood === 'tickled';
  const isCelebrating = mood === 'celebrating';
  const isShivering = mood === 'shivering';
  const isEating = mood === 'eating';
  const isHyper = !isPaused && !isSleeping && heatTier === 'hyperfocus';
  const isSteady = !isPaused && !isSleeping && heatTier === 'steady';

  const shiverDx = isShivering
    ? tick % 2 === 0
      ? -1
      : 1
    : isGlaring
      ? tick % 4 === 0
        ? -1
        : tick % 4 === 2
          ? 1
          : 0
      : 0;
  const hopDy = isCelebrating
    ? -Math.abs(Math.round(Math.sin(tick * 0.7) * 2))
    : isTickled
      ? -(tick % 2)
      : mood === 'idle' && tick % 16 < 8
        ? 0
        : 0;

  const baseX = Math.round(anchorX + shiverDx * scale);
  const baseY = Math.round(anchorY + (hopDy + jumpOffsetPx) * scale);

  const px = (gx: number, gy: number, w: number, h: number, color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(
      Math.round(baseX + (gx - GRID_CX) * scale),
      Math.round(baseY + (gy - GRID_BASE_Y) * scale),
      Math.max(1, Math.round(w * scale)),
      Math.max(1, Math.round(h * scale)),
    );
  };

  // Optional warm elliptical light reflection on snow/ground
  if (showGroundPool) {
    const pulse = !isPaused && !isSleeping && tick % 8 < 4 ? 1 : 0;
    const poolRx = isPaused ? 7 : Math.round(geom.halfW) + 5 + pulse;
    drawPixelDisc(px, GRID_CX, GRID_BASE_Y + 1, poolRx, 2.2, palette.poolOuter);
    drawPixelDisc(
      px,
      GRID_CX,
      GRID_BASE_Y + 1,
      Math.max(4, poolRx - 3),
      1.3,
      palette.poolInner,
    );
  }

  // Multi-ring stepped pixel glow halo behind mascot
  if (showHalo && !isPaused) {
    const pulse = tick % 8 < 4 ? 1 : 0;
    const haloBoost = isHyper || stageId === 'solar_spirit' ? 2 : isSteady ? 1 : 0;
    const shrink = isSleeping ? -2 : 0;
    const haloCy = 15;
    drawPixelDisc(
      px,
      GRID_CX,
      haloCy,
      12 + haloBoost + pulse + shrink,
      11 + haloBoost + pulse + shrink,
      palette.glowOuter,
    );
    drawPixelDisc(
      px,
      GRID_CX,
      haloCy + 1,
      9 + haloBoost + shrink,
      9 + haloBoost + shrink,
      palette.glowMid,
    );
    drawPixelDisc(
      px,
      GRID_CX,
      haloCy + 2,
      6 + Math.max(0, haloBoost + shrink),
      6 + Math.max(0, haloBoost + shrink),
      palette.glowInner,
    );
  }

  const baseLift = geom.hasLogs || geom.hasTorchBase ? -2 : 0;
  const flameBaseY = GRID_BASE_Y + baseLift;

  // Base props (torch holder or campfire logs) with crisp dark outline
  if (geom.hasLogs) {
    const logHalf = Math.round(geom.halfW);
    px(GRID_CX - logHalf - 1, GRID_BASE_Y - 3, logHalf * 2 + 2, 4, palette.outline);
    px(GRID_CX - logHalf, GRID_BASE_Y - 2, logHalf * 2, 2, '#6c3b1c');
    px(GRID_CX - logHalf + 1, GRID_BASE_Y - 2, logHalf * 2 - 2, 1, '#9c5a2c');
  } else if (geom.hasTorchBase) {
    px(GRID_CX - 5, GRID_BASE_Y - 3, 10, 4, palette.outline);
    px(GRID_CX - 4, GRID_BASE_Y - 2, 8, 1, '#6c757d');
    px(GRID_CX - 2, GRID_BASE_Y - 1, 4, 1, '#3d405b');
  }

  // Build 28x28 silhouette buffer: 0 = empty, 1 = outer, 2 = mid, 3 = core
  const grid = new Uint8Array(GRID_SIZE * GRID_SIZE);
  const setCell = (gx: number, gy: number, layer: number) => {
    if (gx >= 1 && gx < GRID_SIZE - 1 && gy >= 1 && gy < GRID_SIZE - 1) {
      const idx = gy * GRID_SIZE + gx;
      if (layer > grid[idx]) {
        grid[idx] = layer;
      }
    }
  };

  if (isPaused) {
    const emberH = 10;
    const emberHalfW = 6.2;
    for (let r = 0; r <= emberH; r += 1) {
      const t = r / emberH;
      const wFactor = t < 0.25 ? 0.72 + (t / 0.25) * 0.28 : Math.pow(1 - (t - 0.25) / 0.75, 0.78);
      const halfSpan = Math.max(0.5, emberHalfW * wFactor);
      const gy = flameBaseY - r;
      const minX = Math.round(GRID_CX - halfSpan);
      const maxX = Math.round(GRID_CX + halfSpan);
      for (let gx = minX; gx <= maxX; gx += 1) {
        const dist = Math.abs(gx - GRID_CX) / Math.max(1, halfSpan);
        const layer = dist < 0.45 && t < 0.65 ? 3 : dist < 0.75 && t < 0.85 ? 2 : 1;
        setCell(gx, gy, layer);
      }
    }
  } else {
    const tierW = isHyper ? 1.1 : isSteady ? 0.6 : 0;
    const tierH = isHyper ? 2 : isSteady ? 1 : 0;
    const halfW = geom.halfW + tierW + (isTickled ? 0.8 : 0) - (isSleeping ? 0.9 : 0);
    const totalH = Math.min(
      23,
      geom.bodyH +
        tierH +
        (isTickled ? 1 : 0) -
        (isSleeping ? 2 : 0) +
        (tick % 6 < 3 ? 0 : 1),
    );
    const swayDir = isSleeping ? 0 : Math.sin(tick * 0.42);
    const tonguePhase = tick * 0.55;

    for (let r = 0; r <= totalH; r += 1) {
      const t = r / Math.max(1, totalH);
      const gy = flameBaseY - r;

      // Plump rounded bottom + smooth teardrop taper to pointed dancing tip
      let profile: number;
      if (t < 0.26) {
        const bt = t / 0.26;
        profile = 0.66 + 0.34 * Math.sin((bt * Math.PI) / 2);
      } else {
        const tt = (t - 0.26) / 0.74;
        profile = Math.pow(Math.max(0, 1 - tt), 0.78);
      }

      // Animated side flame tongues for unmistakable organic flame silhouette
      let leftExtra = 0;
      let rightExtra = 0;
      if (t > 0.3 && t < 0.72) {
        const tongueBell = Math.sin(((t - 0.3) / 0.42) * Math.PI);
        const leftWave = Math.max(0, Math.sin(tonguePhase + t * 3.0));
        const rightWave = Math.max(0, Math.cos(tonguePhase - t * 2.5));
        const spikeBoost = isGlaring || isTickled ? 1.5 : 1.0;
        leftExtra = tongueBell * (0.8 + leftWave * 1.1) * spikeBoost;
        rightExtra = tongueBell * (0.8 + rightWave * 1.1) * spikeBoost;
      }

      const tipSway = swayDir * (1.8 * t * t);
      const rowCenter = GRID_CX + tipSway;
      const halfSpan = halfW * profile;
      const minX = Math.round(rowCenter - halfSpan - leftExtra);
      const maxX = Math.round(rowCenter + halfSpan + rightExtra);

      for (let gx = minX; gx <= maxX; gx += 1) {
        const normDist = Math.abs(gx - rowCenter) / Math.max(1, halfSpan + 0.4);
        let layer = 1;
        if (t < 0.6 && normDist < 0.54) {
          layer = 3;
        } else if (t < 0.84 && normDist < 0.76) {
          layer = 2;
        }
        setCell(gx, gy, layer);
      }
    }

    // Optional flame wings for solar_spirit
    if (geom.hasWings) {
      const wingY = flameBaseY - Math.round(totalH * 0.48) + (tick % 4 < 2 ? 0 : -1);
      for (let dy = 0; dy < 5; dy += 1) {
        setCell(GRID_CX - 10, wingY + dy, 1);
        setCell(GRID_CX - 9, wingY + dy, dy > 0 && dy < 4 ? 2 : 1);
        setCell(GRID_CX + 10, wingY + dy, 1);
        setCell(GRID_CX + 9, wingY + dy, dy > 0 && dy < 4 ? 2 : 1);
      }
    }
  }

  // 1px Crisp High-Contrast Dark Pixel Outline Pass
  for (let gy = 0; gy < GRID_SIZE; gy += 1) {
    for (let gx = 0; gx < GRID_SIZE; gx += 1) {
      if (grid[gy * GRID_SIZE + gx] !== 0) continue;
      const hasNeighbor =
        (gx > 0 && grid[gy * GRID_SIZE + gx - 1] > 0) ||
        (gx < GRID_SIZE - 1 && grid[gy * GRID_SIZE + gx + 1] > 0) ||
        (gy > 0 && grid[(gy - 1) * GRID_SIZE + gx] > 0) ||
        (gy < GRID_SIZE - 1 && grid[(gy + 1) * GRID_SIZE + gx] > 0);
      if (hasNeighbor) {
        px(gx, gy, 1, 1, palette.outline);
      }
    }
  }

  // Paint Flame Fill Layers
  const coreColor = isHyper ? '#ffffff' : palette.core;
  for (let gy = 0; gy < GRID_SIZE; gy += 1) {
    for (let gx = 0; gx < GRID_SIZE; gx += 1) {
      const val = grid[gy * GRID_SIZE + gx];
      if (val === 1) px(gx, gy, 1, 1, palette.outer);
      else if (val === 2) px(gx, gy, 1, 1, palette.mid);
      else if (val === 3) px(gx, gy, 1, 1, coreColor);
    }
  }

  // Optional side wisps for keeper / solar_spirit
  if (!isPaused && geom.hasSideWisps) {
    const wy = flameBaseY - 12 + ((tick % 6) - 2);
    px(GRID_CX - 10, wy, 1, 2, palette.outline);
    px(GRID_CX - 10, wy, 1, 1, palette.spark);
    px(GRID_CX + 10, wy - 1, 1, 2, palette.outline);
    px(GRID_CX + 10, wy - 1, 1, 1, palette.spark);
  }

  // Paused sleepy face + smoke wisp
  if (isPaused) {
    const eyeY = flameBaseY - 5;
    px(GRID_CX - 4, eyeY, 3, 1, palette.eye);
    px(GRID_CX + 1, eyeY, 3, 1, palette.eye);
    const smokeY = flameBaseY - 12 - (Math.floor(tick / 3) % 5);
    const smokeX = GRID_CX + Math.round(Math.sin(tick * 0.35) * 1.5);
    px(smokeX, smokeY, 2, 1, 'rgba(220, 232, 245, 0.85)');
    return;
  }

  // Big Expressive High-Contrast Eyes (3x4 logical pixels + 1x1 white sparkle)
  const bodyHRef = geom.bodyH + (isHyper ? 2 : isSteady ? 1 : 0) - (isSleeping ? 2 : 0);
  const eyeY = flameBaseY - Math.max(7, Math.round(bodyHRef * 0.42)) + eyeLookOffset.y;
  const leftEyeX = GRID_CX - 4 + eyeLookOffset.x;
  const rightEyeX = GRID_CX + 1 + eyeLookOffset.x;

  const isBlink = !isSleeping && !isTickled && !isCelebrating && !isEating && tick % 30 === 0;

  if (isSleeping || isBlink) {
    // Curved closed eyes
    px(leftEyeX, eyeY + 1, 3, 1, palette.eye);
    px(rightEyeX, eyeY + 1, 3, 1, palette.eye);
    if (isSleeping) {
      px(leftEyeX + 1, eyeY + 2, 1, 1, palette.eye);
      px(rightEyeX + 1, eyeY + 2, 1, 1, palette.eye);
    }
  } else if (isCelebrating || isEating) {
    // Happy ^ ^ arched eyes
    px(leftEyeX, eyeY + 1, 1, 1, palette.eye);
    px(leftEyeX + 1, eyeY, 1, 1, palette.eye);
    px(leftEyeX + 2, eyeY + 1, 1, 1, palette.eye);
    px(rightEyeX, eyeY + 1, 1, 1, palette.eye);
    px(rightEyeX + 1, eyeY, 1, 1, palette.eye);
    px(rightEyeX + 2, eyeY + 1, 1, 1, palette.eye);
  } else if (isTickled) {
    // Squeezed > < eyes
    px(leftEyeX, eyeY, 1, 1, palette.eye);
    px(leftEyeX + 1, eyeY + 1, 1, 1, palette.eye);
    px(leftEyeX, eyeY + 2, 1, 1, palette.eye);
    px(rightEyeX + 2, eyeY, 1, 1, palette.eye);
    px(rightEyeX + 1, eyeY + 1, 1, 1, palette.eye);
    px(rightEyeX + 2, eyeY + 2, 1, 1, palette.eye);
  } else if (isGlaring) {
    // Sharp angry V-brows + narrowed glaring eyes with fierce glint
    px(leftEyeX - 1, eyeY - 2, 2, 1, palette.outline);
    px(leftEyeX + 1, eyeY - 1, 2, 1, palette.outline);
    px(rightEyeX + 2, eyeY - 2, 2, 1, palette.outline);
    px(rightEyeX, eyeY - 1, 2, 1, palette.outline);

    px(leftEyeX, eyeY, 3, 2, palette.eye);
    px(rightEyeX, eyeY, 3, 2, palette.eye);
    px(leftEyeX + 1, eyeY, 1, 1, '#ffffff');
    px(rightEyeX + 1, eyeY, 1, 1, '#ffffff');
    // Grumpy frown
    px(GRID_CX - 2, eyeY + 4, 4, 1, palette.outline);
  } else if (microScene === 'wink') {
    px(leftEyeX, eyeY, 3, 4, palette.eye);
    px(leftEyeX, eyeY, 1, 1, '#ffffff');
    px(rightEyeX, eyeY + 2, 3, 1, palette.eye);
  } else {
    // Bold 3x4 eyes with bright 1x1 white specular sparkle
    px(leftEyeX, eyeY, 3, 4, palette.eye);
    px(rightEyeX, eyeY, 3, 4, palette.eye);
    px(leftEyeX, eyeY, 1, 1, '#ffffff');
    px(rightEyeX, eyeY, 1, 1, '#ffffff');

    if (mood === 'focus') {
      // Determined brows
      px(leftEyeX, eyeY - 2, 3, 1, palette.eye);
      px(rightEyeX, eyeY - 2, 3, 1, palette.eye);
    }
    if (isShivering) {
      px(GRID_CX - 2, eyeY + 5, 1, 1, palette.eye);
      px(GRID_CX - 1, eyeY + 4, 2, 1, palette.eye);
      px(GRID_CX + 1, eyeY + 5, 1, 1, palette.eye);
    }
  }

  // Mouth & eating marshmallow
  if (isEating) {
    const open = tick % 4 < 2;
    px(GRID_CX - 1, eyeY + 3, 3, open ? 2 : 1, palette.outline);
    const treatX = tick % 4 < 2 ? GRID_CX + 3 : GRID_CX + 4;
    // Outlined pixel marshmallow on a stick
    px(treatX - 1, eyeY + 1, 5, 4, palette.outline);
    px(treatX, eyeY + 2, 3, 2, '#ffffff');
    px(treatX + 3, eyeY + 3, 4, 1, '#8d5524');
  } else if (isCelebrating || isTickled) {
    px(GRID_CX - 1, eyeY + 4, 3, 1, palette.eye);
    px(GRID_CX, eyeY + 5, 1, 1, palette.eye);
  }

  // Outlined Accessories scaled cleanly to the 28x28 grid
  if (accessory === 'scarf') {
    const sy = flameBaseY - 2;
    px(GRID_CX - 6, sy - 1, 12, 4, palette.outline);
    px(GRID_CX - 5, sy, 10, 2, '#e63946');
    px(GRID_CX - 4, sy, 2, 2, '#f1faee');
    px(GRID_CX + 1, sy, 2, 2, '#f1faee');
    // Hanging tail
    px(GRID_CX + 2, sy + 2, 4, 3, palette.outline);
    px(GRID_CX + 3, sy + 2, 2, 2, '#c62835');
  }

  if (accessory === 'glasses') {
    const gy = eyeY - 1;
    px(leftEyeX - 1, gy, 5, 5, '#111827');
    px(rightEyeX - 1, gy, 5, 5, '#111827');
    px(leftEyeX + 4, gy + 1, 1, 1, '#111827');
    px(leftEyeX, gy + 1, 3, 3, '#38bdf8');
    px(rightEyeX, gy + 1, 3, 3, '#38bdf8');
    px(leftEyeX, gy + 1, 1, 1, '#e0f2fe');
    px(rightEyeX, gy + 1, 1, 1, '#e0f2fe');
  }

  if (accessory === 'headphones') {
    const bandY = Math.max(2, flameBaseY - bodyHRef + 1);
    px(GRID_CX - 8, bandY, 16, 2, palette.outline);
    px(GRID_CX - 7, bandY, 14, 1, '#64748b');
    px(GRID_CX - 8, bandY + 1, 1, Math.max(2, eyeY - bandY), palette.outline);
    px(GRID_CX + 7, bandY + 1, 1, Math.max(2, eyeY - bandY), palette.outline);
    // Earcups
    px(GRID_CX - 10, eyeY - 1, 3, 6, palette.outline);
    px(GRID_CX - 9, eyeY, 2, 4, '#38bdf8');
    px(GRID_CX + 7, eyeY - 1, 3, 6, palette.outline);
    px(GRID_CX + 7, eyeY, 2, 4, '#38bdf8');
  }

  if (accessory === 'helmet') {
    const hy = Math.max(2, flameBaseY - bodyHRef);
    px(GRID_CX - 7, hy, 14, 4, palette.outline);
    px(GRID_CX - 6, hy + 1, 12, 2, '#64748b');
    px(GRID_CX - 4, hy, 8, 1, '#cbd5e1');
    px(GRID_CX - 1, hy - 1, 2, 2, '#fbbf24');
  }

  if (accessory === 'crown') {
    const cy = Math.max(2, flameBaseY - bodyHRef - 1);
    px(GRID_CX - 5, cy, 10, 4, palette.outline);
    px(GRID_CX - 4, cy + 2, 8, 1, '#f59e0b');
    px(GRID_CX - 4, cy + 1, 2, 1, '#fde047');
    px(GRID_CX - 1, cy, 2, 2, '#fde047');
    px(GRID_CX + 2, cy + 1, 2, 1, '#fde047');
  }

  // Focus micro-scenes
  if (microScene === 'book') {
    px(GRID_CX - 12, eyeY + 1, 6, 5, palette.outline);
    px(GRID_CX - 11, eyeY + 2, 4, 3, '#f8fafc');
    px(GRID_CX - 10, eyeY + 3, 2, 1, '#94a3b8');
  } else if (microScene === 'marshmallow') {
    px(GRID_CX + 7, eyeY + 1, 5, 4, palette.outline);
    px(GRID_CX + 8, eyeY + 2, 3, 2, '#ffffff');
    px(GRID_CX + 5, eyeY + 3, 3, 1, '#8d5524');
  } else if (microScene === 'spark_catch') {
    const bob = tick % 4 < 2 ? 0 : -1;
    px(GRID_CX + 8, eyeY - 3 + bob, 3, 3, palette.outline);
    px(GRID_CX + 9, eyeY - 2 + bob, 1, 1, palette.spark);
  }

  // Sleeping Zzz with outline backing
  if (isSleeping) {
    const zPhase = Math.floor(tick / 4) % 4;
    const zx = GRID_CX + 7;
    const zy = flameBaseY - 16 - zPhase;
    px(zx - 1, zy - 1, 5, 5, palette.outline);
    px(zx, zy, 3, 1, '#bae6fd');
    px(zx + 1, zy + 1, 1, 1, '#bae6fd');
    px(zx, zy + 2, 3, 1, '#bae6fd');
  }

  // Rising luminous sparks
  const sparkCount =
    isTickled || isCelebrating || isHyper
      ? 6
      : isEating || isSteady
        ? 4
        : isSleeping
          ? 1
          : 2;

  for (let i = 0; i < sparkCount; i += 1) {
    const age = (tick + i * 3) % 10;
    const sy = Math.max(1, flameBaseY - bodyHRef + 1 - age);
    const sx =
      GRID_CX +
      (i % 2 === 0 ? -1 : 1) * (2 + (i % 4)) +
      Math.round(Math.sin(tick * 0.4 + i) * 2);
    const color =
      isEating && i % 2 === 1
        ? '#ffd166'
        : isCelebrating && i % 2 === 0
          ? '#a8dadc'
          : palette.spark;
    px(sx, sy, 1, 1, color);
  }
}
