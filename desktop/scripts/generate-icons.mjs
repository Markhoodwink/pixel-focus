import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import zlib from 'node:zlib';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BUILD_DIR = path.resolve(__dirname, '../build');
const ICO_SIZES = [16, 24, 32, 48, 64, 128, 256];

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

function crc32(buffer) {
  let c = 0xffffffff;
  for (let i = 0; i < buffer.length; i += 1) {
    c = CRC_TABLE[(c ^ buffer[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function makePngChunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii');
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const crcInput = Buffer.concat([typeBuf, data]);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(crcInput), 0);
  return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
}

function encodePngRgba(width, height, rgba) {
  const stride = 1 + width * 4;
  const raw = Buffer.alloc(height * stride);
  for (let y = 0; y < height; y += 1) {
    const rowStart = y * stride;
    raw[rowStart] = 0;
    const srcStart = y * width * 4;
    raw.set(rgba.subarray(srcStart, srcStart + width * 4), rowStart + 1);
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const compressed = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    makePngChunk('IHDR', ihdr),
    makePngChunk('IDAT', compressed),
    makePngChunk('IEND', Buffer.alloc(0)),
  ]);
}

function clamp01(v) {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function smoothstep(edge0, edge1, x) {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

function mixRgb(a, b, t) {
  const k = clamp01(t);
  return [
    a[0] + (b[0] - a[0]) * k,
    a[1] + (b[1] - a[1]) * k,
    a[2] + (b[2] - a[2]) * k,
  ];
}

function compositeOver(dstRgb, dstA, srcRgb, srcA) {
  const a = clamp01(srcA);
  if (a <= 0) return [dstRgb, dstA];
  const outA = a + dstA * (1 - a);
  if (outA <= 0) return [[0, 0, 0], 0];
  return [
    [
      (srcRgb[0] * a + dstRgb[0] * dstA * (1 - a)) / outA,
      (srcRgb[1] * a + dstRgb[1] * dstA * (1 - a)) / outA,
      (srcRgb[2] * a + dstRgb[2] * dstA * (1 - a)) / outA,
    ],
    outA,
  ];
}

function signedDistRoundedBox(px, py, halfSize, radius) {
  const qx = Math.abs(px) - (halfSize - radius);
  const qy = Math.abs(py) - (halfSize - radius);
  const outDist = Math.hypot(Math.max(qx, 0), Math.max(qy, 0));
  const inDist = Math.min(Math.max(qx, qy), 0);
  return outDist + inDist - radius;
}

/**
 * Renders a crisp 4x4 supersampled PixelFocus brand icon at `size x size`.
 */
function renderIconRgba(size) {
  const rgba = new Uint8Array(size * size * 4);
  const sub = 4;
  const invSub = 1 / sub;
  const invCount = 1 / (sub * sub);
  const half = size * 0.5;
  const pad = size <= 24 ? size * 0.04 : size * 0.06;
  const boxHalf = half - pad;
  const cornerRadius = boxHalf * 0.44;
  const aaWidth = Math.max(0.7, size * 0.018);

  const ringRadius = size * (size <= 24 ? 0.255 : 0.25);
  const ringHalfWidth = size * (size <= 24 ? 0.062 : size <= 32 ? 0.056 : 0.048);
  const dotRadius = size * (size <= 24 ? 0.105 : 0.095);

  const bgTopLeft = [11, 17, 38];
  const bgBottomRight = [22, 32, 68];
  const violet = [167, 139, 250];
  const deepViolet = [124, 58, 237];
  const teal = [45, 212, 191];
  const iceWhite = [248, 250, 252];

  for (let py = 0; py < size; py += 1) {
    for (let px = 0; px < size; px += 1) {
      let accR = 0;
      let accG = 0;
      let accB = 0;
      let accA = 0;

      for (let sy = 0; sy < sub; sy += 1) {
        for (let sx = 0; sx < sub; sx += 1) {
          const sampleX = px + (sx + 0.5) * invSub - half;
          const sampleY = py + (sy + 0.5) * invSub - half;
          const sdf = signedDistRoundedBox(sampleX, sampleY, boxHalf, cornerRadius);
          const tileAlpha = clamp01(0.5 - sdf / aaWidth);

          if (tileAlpha <= 0) {
            continue;
          }

          const nx = sampleX / boxHalf;
          const ny = sampleY / boxHalf;
          const diagT = clamp01((nx + ny + 2) * 0.25);
          let rgb = mixRgb(bgTopLeft, bgBottomRight, diagT);
          let alpha = tileAlpha;

          // Soft ambient nebula glow inside the dark obsidian glass tile
          const glowViolet = Math.exp(-((nx + 0.28) ** 2 + (ny + 0.28) ** 2) * 2.1);
          const glowTeal = Math.exp(-((nx - 0.30) ** 2 + (ny - 0.30) ** 2) * 2.3);
          rgb = mixRgb(rgb, deepViolet, glowViolet * 0.30);
          rgb = mixRgb(rgb, teal, glowTeal * 0.22);

          // Top specular sheen for glassmorphism depth
          const topSheen = Math.exp(-((ny + 0.72) ** 2) * 14) * (1 - Math.abs(nx) * 0.45);
          rgb = mixRgb(rgb, [255, 255, 255], clamp01(topSheen) * 0.14);

          // Crisp glass border around inner tile edge
          const borderDist = Math.abs(sdf + aaWidth * 0.85);
          const borderBand = 1 - smoothstep(0, Math.max(0.9, size * 0.025), borderDist);
          const borderTint = mixRgb([167, 139, 250], [226, 232, 240], clamp01(0.5 - ny * 0.5));
          [rgb, alpha] = compositeOver(rgb, alpha, borderTint, borderBand * 0.42 * tileAlpha);

          // Concentric focus ring + subtle halo
          const rDist = Math.hypot(sampleX, sampleY);
          const ringDelta = Math.abs(rDist - ringRadius);
          const ringGradT = clamp01((sampleX / (ringRadius * 2) + sampleY / (ringRadius * 2) + 1) * 0.5);
          const ringColor = mixRgb(violet, teal, ringGradT);

          const haloStrength = Math.exp(-(ringDelta ** 2) / Math.max(1.5, (size * 0.075) ** 2));
          [rgb, alpha] = compositeOver(rgb, alpha, ringColor, haloStrength * 0.32 * tileAlpha);

          const ringAlpha = clamp01(0.5 + (ringHalfWidth - ringDelta) / aaWidth);
          [rgb, alpha] = compositeOver(rgb, alpha, ringColor, ringAlpha * tileAlpha);

          // Luminous center focus dot with teal-white core
          const dotHalo = Math.exp(-(rDist ** 2) / Math.max(1.5, (dotRadius * 2.1) ** 2));
          [rgb, alpha] = compositeOver(rgb, alpha, teal, dotHalo * 0.45 * tileAlpha);

          const dotAlpha = clamp01(0.5 + (dotRadius - rDist) / aaWidth);
          const dotTint = mixRgb(iceWhite, teal, clamp01(rDist / Math.max(1, dotRadius)) * 0.55);
          [rgb, alpha] = compositeOver(rgb, alpha, dotTint, dotAlpha * tileAlpha);

          accR += rgb[0] * alpha;
          accG += rgb[1] * alpha;
          accB += rgb[2] * alpha;
          accA += alpha;
        }
      }

      const outA = accA * invCount;
      const idx = (py * size + px) * 4;
      if (outA > 0) {
        rgba[idx] = Math.round(clamp01(accR * invCount / outA / 255) * 255);
        rgba[idx + 1] = Math.round(clamp01(accG * invCount / outA / 255) * 255);
        rgba[idx + 2] = Math.round(clamp01(accB * invCount / outA / 255) * 255);
        rgba[idx + 3] = Math.round(clamp01(outA) * 255);
      }
    }
  }

  return rgba;
}

/**
 * Packs PNG frames into a valid multi-resolution Windows .ico container.
 */
function encodeIcoFromPngs(entries) {
  const headerSize = 6;
  const dirEntrySize = 16;
  const dirSize = entries.length * dirEntrySize;
  const totalPngBytes = entries.reduce((sum, item) => sum + item.png.length, 0);
  const out = Buffer.alloc(headerSize + dirSize + totalPngBytes);

  out.writeUInt16LE(0, 0); // reserved
  out.writeUInt16LE(1, 2); // type: ICO
  out.writeUInt16LE(entries.length, 4);

  let dataOffset = headerSize + dirSize;
  entries.forEach((entry, index) => {
    const pos = headerSize + index * dirEntrySize;
    const dim = entry.size >= 256 ? 0 : entry.size;
    out[pos] = dim;
    out[pos + 1] = dim;
    out[pos + 2] = 0; // color palette count
    out[pos + 3] = 0; // reserved
    out.writeUInt16LE(1, pos + 4); // planes
    out.writeUInt16LE(32, pos + 6); // bpp
    out.writeUInt32LE(entry.png.length, pos + 8);
    out.writeUInt32LE(dataOffset, pos + 12);

    entry.png.copy(out, dataOffset);
    dataOffset += entry.png.length;
  });

  return out;
}

fs.mkdirSync(BUILD_DIR, { recursive: true });

const pngFrames = ICO_SIZES.map((size) => ({
  size,
  png: encodePngRgba(size, size, renderIconRgba(size)),
}));

const png256 = pngFrames.find((item) => item.size === 256);
if (!png256) {
  throw new Error('Missing 256x256 icon frame');
}

const iconPngPath = path.join(BUILD_DIR, 'icon.png');
const iconIcoPath = path.join(BUILD_DIR, 'icon.ico');

fs.writeFileSync(iconPngPath, png256.png);
fs.writeFileSync(iconIcoPath, encodeIcoFromPngs(pngFrames));

console.log(
  `[generate-icons] Созданы ${path.relative(process.cwd(), iconPngPath)} (${png256.png.length} байт) и ${path.relative(process.cwd(), iconIcoPath)} (${ICO_SIZES.join(', ')} px).`,
);
