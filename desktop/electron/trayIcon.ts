import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { nativeImage, type NativeImage } from 'electron';
import {
  ActiveSession,
  computeActiveElapsedSec,
  computePhaseRemainingSec,
  resolveSessionPhase,
  ThemeId,
} from '@pixel-focus/shared';

export type TrayVisualState = 'idle' | 'running' | 'paused';

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buffer: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buffer.length; i += 1) {
    c = CRC_TABLE[(c ^ buffer[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function makeChunk(type: string, data: Buffer): Buffer {
  const typeBuf = Buffer.from(type, 'ascii');
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const crcInput = Buffer.concat([typeBuf, data]);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(crcInput), 0);
  return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
}

function encodePng16x16(rgba: Uint8Array): Buffer {
  const width = 16;
  const height = 16;
  const raw = Buffer.alloc(height * (1 + width * 4));
  for (let y = 0; y < height; y += 1) {
    const rowStart = y * (1 + width * 4);
    raw[rowStart] = 0;
    for (let x = 0; x < width; x += 1) {
      const srcIdx = (y * width + x) * 4;
      const dstIdx = rowStart + 1 + x * 4;
      raw[dstIdx] = rgba[srcIdx];
      raw[dstIdx + 1] = rgba[srcIdx + 1];
      raw[dstIdx + 2] = rgba[srcIdx + 2];
      raw[dstIdx + 3] = rgba[srcIdx + 3];
    }
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const compressed = zlib.deflateSync(raw);
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    makeChunk('IHDR', ihdr),
    makeChunk('IDAT', compressed),
    makeChunk('IEND', Buffer.alloc(0)),
  ]);
}

function parseHexRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

const RUNNING_THEME_COLORS: Record<ThemeId, { ring: string; dot: string }> = {
  'new-year': { ring: '#e63946', dot: '#f3f4f6' },
  'tropical-forest': { ring: '#dda15e', dot: '#f3f4f6' },
  'midnight-aurora': { ring: '#818cf8', dot: '#f3f4f6' },
};

const iconCache = new Map<string, NativeImage>();

function blendPixel(
  rgba: Uint8Array,
  idx: number,
  rgb: [number, number, number],
  alpha: number,
): void {
  const clamped = Math.max(0, Math.min(1, alpha));
  if (clamped <= 0) return;
  const existingA = rgba[idx + 3] / 255;
  const outA = clamped + existingA * (1 - clamped);
  if (outA <= 0) return;
  rgba[idx] = Math.round((rgb[0] * clamped + rgba[idx] * existingA * (1 - clamped)) / outA);
  rgba[idx + 1] = Math.round((rgb[1] * clamped + rgba[idx + 1] * existingA * (1 - clamped)) / outA);
  rgba[idx + 2] = Math.round((rgb[2] * clamped + rgba[idx + 2] * existingA * (1 - clamped)) / outA);
  rgba[idx + 3] = Math.round(outA * 255);
}

/**
 * Renders an anti-aliased 16x16 minimalist geometric focus ring/dot tray icon.
 */
export function renderTrayIconRgba(
  state: TrayVisualState,
  themeId: ThemeId = 'new-year',
): Uint8Array {
  const rgba = new Uint8Array(16 * 16 * 4);
  const cx = 7.5;
  const cy = 7.5;
  const ringRadius = 5.4;
  const ringHalfThickness = 1.25;

  const runningColors = RUNNING_THEME_COLORS[themeId] ?? RUNNING_THEME_COLORS['new-year'];
  const ringRgb =
    state === 'running'
      ? parseHexRgb(runningColors.ring)
      : state === 'paused'
        ? parseHexRgb('#d97706')
        : parseHexRgb('#94a3b8');

  const dotRgb =
    state === 'running'
      ? parseHexRgb(runningColors.dot)
      : state === 'paused'
        ? parseHexRgb('#fbbf24')
        : parseHexRgb('#cbd5e1');

  const ringBaseAlpha = state === 'idle' ? 0.78 : 1;
  const dotRadius = state === 'running' ? 2.25 : state === 'paused' ? 1.75 : 0;

  for (let y = 0; y < 16; y += 1) {
    for (let x = 0; x < 16; x += 1) {
      const dist = Math.hypot(x - cx, y - cy);
      const idx = (y * 16 + x) * 4;

      const ringDist = Math.abs(dist - ringRadius);
      if (ringDist < ringHalfThickness + 0.85) {
        const coverage = Math.max(0, Math.min(1, ringHalfThickness + 0.45 - ringDist));
        blendPixel(rgba, idx, ringRgb, coverage * ringBaseAlpha);
      }

      if (dotRadius > 0 && dist < dotRadius + 0.85) {
        const dotCoverage = Math.max(0, Math.min(1, dotRadius + 0.45 - dist));
        blendPixel(rgba, idx, dotRgb, dotCoverage);
      }
    }
  }

  return rgba;
}

function loadFallbackTrayIcon(): NativeImage | null {
  if (typeof nativeImage.createFromPath !== 'function') {
    return null;
  }
  const candidates: string[] = [];
  if (typeof process.resourcesPath === 'string' && process.resourcesPath.length > 0) {
    candidates.push(path.join(process.resourcesPath, 'icon.ico'));
    candidates.push(path.join(process.resourcesPath, 'icon.png'));
  }
  candidates.push(path.join(__dirname, '../build/icon.ico'));
  candidates.push(path.join(__dirname, '../build/icon.png'));

  for (const candidate of candidates) {
    if (!fs.existsSync(candidate)) {
      continue;
    }
    const loaded = nativeImage.createFromPath(candidate);
    if (loaded && typeof loaded.isEmpty === 'function' && !loaded.isEmpty()) {
      return typeof loaded.resize === 'function'
        ? loaded.resize({ width: 16, height: 16 })
        : loaded;
    }
  }
  return null;
}

export function getTrayIcon(
  state: TrayVisualState,
  themeId: ThemeId = 'new-year',
): NativeImage {
  const cacheKey = `${state}:${themeId}`;
  const cached = iconCache.get(cacheKey);
  if (cached) {
    return cached;
  }

  const rgba = renderTrayIconRgba(state, themeId);
  const generated = nativeImage.createFromBuffer(encodePng16x16(rgba));
  const isGeneratedEmpty =
    typeof generated?.isEmpty === 'function' ? generated.isEmpty() : false;
  const img = isGeneratedEmpty ? (loadFallbackTrayIcon() ?? generated) : generated;
  iconCache.set(cacheKey, img);
  return img;
}

function formatClockBrief(totalSec: number): string {
  const safe = Math.max(0, Math.floor(totalSec));
  const hours = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hours > 0) {
    return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatTrayTooltip(
  activeSession: ActiveSession | null,
  nowMs = Date.now(),
): string {
  if (!activeSession) {
    return 'PixelFocus — Режим покоя (0% нагрузки)';
  }
  const phase = resolveSessionPhase(activeSession);
  if (phase === 'awaiting_break') {
    return `PixelFocus — Раунд завершён: ${activeSession.modeName}`;
  }
  if (phase === 'awaiting_next_focus') {
    return `PixelFocus — Перерыв окончен: ${activeSession.modeName}`;
  }
  const remaining = computePhaseRemainingSec(activeSession, nowMs);
  const timeSec = remaining !== null ? remaining : computeActiveElapsedSec(activeSession, nowMs);
  if (activeSession.isStandaloneBreak) {
    const breakLabel = activeSession.status === 'paused' ? 'Пауза отдыха' : 'Свободный отдых';
    return `PixelFocus — ${breakLabel} (${formatClockBrief(timeSec)})`;
  }
  const stateLabel =
    phase === 'break'
      ? activeSession.status === 'paused'
        ? 'Пауза перерыва'
        : 'Перерыв'
      : activeSession.status === 'paused'
        ? 'Пауза'
        : 'Фокус';
  return `PixelFocus — ${stateLabel}: ${activeSession.modeName} (${formatClockBrief(timeSec)})`;
}
