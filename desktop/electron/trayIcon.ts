import zlib from 'node:zlib';
import { nativeImage, type NativeImage } from 'electron';
import { ActiveSession, computeActiveElapsedSec, computeRemainingSec } from '@pixel-focus/shared';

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
    raw[rowStart] = 0; // filter None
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
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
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

// 16x16 pixel hourglass / badge sprite: '.' transparent, '#' border, 'F' fill, 'H' highlight
const TRAY_SPRITE: string[] = [
  '................',
  '..############..',
  '..#HHHHHHHHHH#..',
  '..#FFFFFFFFFF#..',
  '...#FFFFFFFF#...',
  '....#FFFFFF#....',
  '.....#FFFF#.....',
  '......####......',
  '......#FF#......',
  '.....#FFFF#.....',
  '....#FFFFFF#....',
  '...#FFFFFFFF#...',
  '..#FFHHHHHHFF#..',
  '..#FFFFFFFFFF#..',
  '..############..',
  '................',
];

const STATE_COLORS: Record<
  TrayVisualState,
  { border: string; fill: string; highlight: string }
> = {
  idle: { border: '#1d3557', fill: '#a8dadc', highlight: '#f1faee' },
  running: { border: '#1d3557', fill: '#e63946', highlight: '#fefae0' },
  paused: { border: '#283618', fill: '#dda15e', highlight: '#fefae0' },
};

const iconCache = new Map<TrayVisualState, NativeImage>();

export function getTrayIcon(state: TrayVisualState): NativeImage {
  const cached = iconCache.get(state);
  if (cached) {
    return cached;
  }

  const palette = STATE_COLORS[state];
  const border = parseHexRgba(palette.border);
  const fill = parseHexRgba(palette.fill);
  const highlight = parseHexRgba(palette.highlight);
  const rgba = new Uint8Array(16 * 16 * 4);

  for (let y = 0; y < 16; y += 1) {
    const row = TRAY_SPRITE[y];
    for (let x = 0; x < 16; x += 1) {
      const ch = row[x];
      const idx = (y * 16 + x) * 4;
      if (ch === '#') rgba.set(border, idx);
      else if (ch === 'F') rgba.set(fill, idx);
      else if (ch === 'H') rgba.set(highlight, idx);
    }
  }

  const img = nativeImage.createFromBuffer(encodePng16x16(rgba));
  iconCache.set(state, img);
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
    return 'PixelFocus — Режим покоя (минимум нагрузки)';
  }
  const timeSec =
    activeSession.timerKind === 'timer'
      ? (computeRemainingSec(activeSession, nowMs) ?? 0)
      : computeActiveElapsedSec(activeSession, nowMs);
  const stateLabel = activeSession.status === 'paused' ? 'Пауза' : 'Фокус';
  return `PixelFocus — ${stateLabel}: ${activeSession.modeName} (${formatClockBrief(timeSec)})`;
}
