import { MascotFlameColor } from '@pixel-focus/shared';

export type MascotMood =
  | 'sleeping'
  | 'idle'
  | 'focus'
  | 'paused'
  | 'eating'
  | 'celebrating'
  | 'glaring'
  | 'shivering'
  | 'tickled';

export type MascotMicroScene =
  | 'none'
  | 'book'
  | 'marshmallow'
  | 'spark_catch'
  | 'wink';

export interface FlamePalette {
  outline: string;
  outer: string;
  mid: string;
  core: string;
  glow: string;
  glowOuter: string;
  glowMid: string;
  glowInner: string;
  poolOuter: string;
  poolInner: string;
  showcaseTint: string;
  spark: string;
  eye: string;
}

export const FLAME_PALETTES: Record<MascotFlameColor, FlamePalette> = {
  classic: {
    outline: '#1b1224',
    outer: '#ff4d1a',
    mid: '#ffb703',
    core: '#fff7d6',
    glow: 'rgba(255, 166, 38, 0.28)',
    glowOuter: 'rgba(255, 94, 26, 0.16)',
    glowMid: 'rgba(255, 166, 38, 0.24)',
    glowInner: 'rgba(255, 226, 122, 0.30)',
    poolOuter: 'rgba(255, 140, 42, 0.24)',
    poolInner: 'rgba(255, 214, 110, 0.38)',
    showcaseTint: 'rgba(255, 115, 36, 0.42)',
    spark: '#ffe066',
    eye: '#151226',
  },
  ice: {
    outline: '#0f172a',
    outer: '#2563eb',
    mid: '#60a5fa',
    core: '#ecfeff',
    glow: 'rgba(96, 165, 250, 0.30)',
    glowOuter: 'rgba(37, 99, 235, 0.16)',
    glowMid: 'rgba(96, 165, 250, 0.24)',
    glowInner: 'rgba(186, 230, 253, 0.32)',
    poolOuter: 'rgba(59, 130, 246, 0.22)',
    poolInner: 'rgba(147, 197, 253, 0.36)',
    showcaseTint: 'rgba(56, 189, 248, 0.40)',
    spark: '#bae6fd',
    eye: '#09111f',
  },
  emerald: {
    outline: '#0b1f17',
    outer: '#059669',
    mid: '#34d399',
    core: '#ecfdf5',
    glow: 'rgba(52, 211, 153, 0.28)',
    glowOuter: 'rgba(5, 150, 105, 0.16)',
    glowMid: 'rgba(52, 211, 153, 0.24)',
    glowInner: 'rgba(167, 243, 208, 0.30)',
    poolOuter: 'rgba(16, 185, 129, 0.22)',
    poolInner: 'rgba(110, 231, 183, 0.36)',
    showcaseTint: 'rgba(16, 185, 129, 0.38)',
    spark: '#a7f3d0',
    eye: '#062016',
  },
  neon: {
    outline: '#180b29',
    outer: '#9333ea',
    mid: '#e879f9',
    core: '#fdf4ff',
    glow: 'rgba(232, 121, 249, 0.30)',
    glowOuter: 'rgba(147, 51, 234, 0.18)',
    glowMid: 'rgba(232, 121, 249, 0.25)',
    glowInner: 'rgba(250, 204, 255, 0.32)',
    poolOuter: 'rgba(192, 38, 211, 0.24)',
    poolInner: 'rgba(240, 171, 252, 0.36)',
    showcaseTint: 'rgba(217, 70, 239, 0.42)',
    spark: '#f9a8d4',
    eye: '#160726',
  },
  solar: {
    outline: '#241705',
    outer: '#f59e0b',
    mid: '#fde047',
    core: '#ffffff',
    glow: 'rgba(253, 224, 71, 0.34)',
    glowOuter: 'rgba(245, 158, 11, 0.18)',
    glowMid: 'rgba(253, 224, 71, 0.28)',
    glowInner: 'rgba(255, 255, 255, 0.36)',
    poolOuter: 'rgba(251, 191, 36, 0.25)',
    poolInner: 'rgba(254, 240, 138, 0.42)',
    showcaseTint: 'rgba(250, 204, 21, 0.45)',
    spark: '#ffffff',
    eye: '#1e1b2e',
  },
};
