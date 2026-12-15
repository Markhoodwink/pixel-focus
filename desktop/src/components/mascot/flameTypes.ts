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
  spark: string;
  eye: string;
}

export const FLAME_PALETTES: Record<MascotFlameColor, FlamePalette> = {
  classic: {
    outline: '#1d1b26',
    outer: '#e63946',
    mid: '#ff9f43',
    core: '#fefae0',
    glow: 'rgba(255, 159, 67, 0.28)',
    spark: '#ffd166',
    eye: '#1d3557',
  },
  ice: {
    outline: '#14243b',
    outer: '#2b6cb0',
    mid: '#63b3ed',
    core: '#e6fffa',
    glow: 'rgba(99, 179, 237, 0.3)',
    spark: '#90cdf4',
    eye: '#0f172a',
  },
  emerald: {
    outline: '#11291e',
    outer: '#1d6b4c',
    mid: '#38b27b',
    core: '#ecfdf5',
    glow: 'rgba(56, 178, 123, 0.28)',
    spark: '#6ee7b7',
    eye: '#0d261b',
  },
  neon: {
    outline: '#1e1035',
    outer: '#7b2cbf',
    mid: '#e040fb',
    core: '#fdf2ff',
    glow: 'rgba(224, 64, 251, 0.3)',
    spark: '#f472b6',
    eye: '#1f0c3d',
  },
  solar: {
    outline: '#2b2009',
    outer: '#d97706',
    mid: '#fde047',
    core: '#ffffff',
    glow: 'rgba(253, 224, 71, 0.34)',
    spark: '#ffffff',
    eye: '#1e293b',
  },
};
