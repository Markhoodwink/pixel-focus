import zlib from 'node:zlib';
import { nativeImage, type NativeImage } from 'electron';
import {
  ActiveSession,
  computeActiveElapsedSec,
  computeRemainingSec,
  MascotFlameColor,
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

function parseHexRgba(hex: string): [number, number, number, number] {
  const clean = hex.replace('#', '');
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
    255,
  ];
}

// 16x16 burning pixel flame mascot sprite:
// '.' transparent, '#' outline, 'O' outer flame, 'M' mid flame, 'C' bright core, 'E' eye
const FLAME_RUNNING_SPRITE: string[] = [
  '.......##.......',
  '......#OO#......',
  '.....#OOOO#.....',
  '.....#OOMO#..#..',
  '....#OOMMMO#....',
  '....#OMMMMO#....',
  '...#OMMCCMMO#...',
  '..#OOMCCCCMOO#..',
  '..#OMCCEECCMO#..',
  '..#OMCCEECCMO#..',
  '..#OMCCCCCCMO#..',
  '..#OOMCCCCMOO#..',
  '...#OOMMMMOO#...',
  '....#OOOOOO#....',
  '.....######.....',
  '................',
];

// 16x16 cozy resting / smoldering ember sprite for idle & paused
const FLAME_EMBER_SPRITE: string[] = [
  '................',
  '................',
  '.......#........',
  '................',
  '......####......',
  '.....#OOOO#.....',
  '....#OOMMOO#....',
  '....#OMCCMO#....',
  '...#OMCEECMO#...',
  '...#OMCCCCMO#...',
  '...#OOMMMMOO#...',
  '....#OOOOOO#....',
  '....########....',
  '...##########...',
  '................',
  '................',
];

interface TrayFlamePalette {
  outline: string;
  outer: string;
  mid: string;
  core: string;
  eye: string;
}

const RUNNING_PALETTES: Record<MascotFlameColor, TrayFlamePalette> = {
  classic: {
    outline: '#1d1b26',
    outer: '#e63946',
    mid: '#ff9f43',
    core: '#fefae0',
    eye: '#1d3557',
  },
  ice: {
    outline: '#14243b',
    outer: '#2b6cb0',
    mid: '#63b3ed',
    core: '#e6fffa',
    eye: '#0f172a',
  },
  emerald: {
    outline: '#11291e',
    outer: '#1d6b4c',
    mid: '#38b27b',
    core: '#ecfdf5',
    eye: '#0d261b',
  },
  neon: {
    outline: '#1e1035',
    outer: '#7b2cbf',
    mid: '#e040fb',
    core: '#fdf2ff',
    eye: '#1f0c3d',
  },
  solar: {
    outline: '#2b2009',
    outer: '#d97706',
    mid: '#fde047',
    core: '#ffffff',
    eye: '#1e293b',
  },
};

const IDLE_PALETTES: Record<MascotFlameColor, TrayFlamePalette> = {
  classic: {
    outline: '#262430',
    outer: '#9b3c46',
    mid: '#c97a3e',
    core: '#e9d8a6',
    eye: '#1d2d44',
  },
  ice: {
    outline: '#1c2b3d',
    outer: '#355c82',
    mid: '#5d8eb8',
    core: '#c5e2f2',
    eye: '#102030',
  },
  emerald: {
    outline: '#1a2e25',
    outer: '#2a614b',
    mid: '#4a8c6f',
    core: '#b8e3cd',
    eye: '#10261d',
  },
  neon: {
    outline: '#271b3d',
    outer: '#64388a',
    mid: '#9f52b8',
    core: '#e6c2f5',
    eye: '#1f1038',
  },
  solar: {
    outline: '#302818',
    outer: '#9c6e26',
    mid: '#c7a44a',
    core: '#f5e8b8',
    eye: '#262015',
  },
};

const PAUSED_PALETTE: TrayFlamePalette = {
  outline: '#283618',
  outer: '#8c6239',
  mid: '#dda15e',
  core: '#fefae0',
  eye: '#283618',
};

const iconCache = new Map<string, NativeImage>();

export function renderTrayIconRgba(
  state: TrayVisualState,
  flameColor: MascotFlameColor = 'classic',
): Uint8Array {
  const sprite = state === 'running' ? FLAME_RUNNING_SPRITE : FLAME_EMBER_SPRITE;
  const palette =
    state === 'running'
      ? (RUNNING_PALETTES[flameColor] ?? RUNNING_PALETTES.classic)
      : state === 'paused'
        ? PAUSED_PALETTE
        : (IDLE_PALETTES[flameColor] ?? IDLE_PALETTES.classic);

  const outline = parseHexRgba(palette.outline);
  const outer = parseHexRgba(palette.outer);
  const mid = parseHexRgba(palette.mid);
  const core = parseHexRgba(palette.core);
  const eye = parseHexRgba(palette.eye);
  const rgba = new Uint8Array(16 * 16 * 4);

  for (let y = 0; y < 16; y += 1) {
    const row = sprite[y];
    for (let x = 0; x < 16; x += 1) {
      const ch = row[x];
      const idx = (y * 16 + x) * 4;
      if (ch === '#') rgba.set(outline, idx);
      else if (ch === 'O') rgba.set(outer, idx);
      else if (ch === 'M') rgba.set(mid, idx);
      else if (ch === 'C') rgba.set(core, idx);
      else if (ch === 'E') rgba.set(eye, idx);
    }
  }

  return rgba;
}

export function getTrayIcon(
  state: TrayVisualState,
  flameColor: MascotFlameColor = 'classic',
): NativeImage {
  const cacheKey = `${state}:${flameColor}`;
  const cached = iconCache.get(cacheKey);
  if (cached) {
    return cached;
  }

  const rgba = renderTrayIconRgba(state, flameColor);
  const img = nativeImage.createFromBuffer(encodePng16x16(rgba));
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
  const timeSec =
    activeSession.timerKind === 'timer'
      ? (computeRemainingSec(activeSession, nowMs) ?? 0)
      : computeActiveElapsedSec(activeSession, nowMs);
  const stateLabel = activeSession.status === 'paused' ? 'Пауза' : 'Фокус';
  return `PixelFocus — ${stateLabel}: ${activeSession.modeName} (${formatClockBrief(timeSec)})`;
}
