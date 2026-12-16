import { ColorScheme, ThemeId } from './types.js';

export interface ThemeTokens {
  bg: string;
  bgAlt: string;
  surface: string;
  surfaceHover: string;
  headerBg: string;
  bevel: string;
  border: string;
  shadow: string;
  text: string;
  textMuted: string;
  accent: string;
  accentHover: string;
  accentText: string;
  secondary: string;
  secondaryText: string;
  success: string;
  warning: string;
  danger: string;
  heatmap0: string;
  heatmap1: string;
  heatmap2: string;
  heatmap3: string;
  heatmap4: string;
}

export interface ThemeDescriptor {
  id: ThemeId;
  name: string;
  description: string;
  swatches: [string, string, string, string, string];
  tokens: Record<ColorScheme, ThemeTokens>;
}

export const THEME_REGISTRY: Record<ThemeId, ThemeDescriptor> = {
  'new-year': {
    id: 'new-year',
    name: 'Зимняя',
    description: 'Зимняя палитра с насыщенным красным акцентом и морозным синим',
    swatches: ['#e63946', '#f1faee', '#a8dadc', '#457b9d', '#1d3557'],
    tokens: {
      light: {
        bg: '#f1faee',
        bgAlt: '#e4f3ee',
        surface: '#f9fdf8',
        surfaceHover: '#edf8f4',
        headerBg: '#a8dadc',
        bevel: 'rgba(255, 255, 255, 0.55)',
        border: '#2c4d73',
        shadow: '#8eb8c6',
        text: '#1d3557',
        textMuted: '#3b5c80',
        accent: '#e63946',
        accentHover: '#c82836',
        accentText: '#f1faee',
        secondary: '#457b9d',
        secondaryText: '#f1faee',
        success: '#2a7f62',
        warning: '#c97a16',
        danger: '#e63946',
        heatmap0: '#e2f0ea',
        heatmap1: '#a8dadc',
        heatmap2: '#66a0b8',
        heatmap3: '#457b9d',
        heatmap4: '#e63946',
      },
      dark: {
        bg: '#162944',
        bgAlt: '#1d3557',
        surface: '#223d63',
        surfaceHover: '#2b4c7a',
        headerBg: '#1d3557',
        bevel: 'rgba(168, 218, 220, 0.16)',
        border: '#6ea8bd',
        shadow: '#0d1a2e',
        text: '#f1faee',
        textMuted: '#b5dce0',
        accent: '#e63946',
        accentHover: '#f04b57',
        accentText: '#f1faee',
        secondary: '#a8dadc',
        secondaryText: '#1d3557',
        success: '#52b788',
        warning: '#f4a261',
        danger: '#e63946',
        heatmap0: '#1d3557',
        heatmap1: '#355f87',
        heatmap2: '#5f99b3',
        heatmap3: '#a8dadc',
        heatmap4: '#e63946',
      },
    },
  },
  'tropical-forest': {
    id: 'tropical-forest',
    name: 'Лесная',
    description: 'Тёплая лесная палитра с оливковыми и медно-древесными акцентами',
    swatches: ['#606c38', '#283618', '#fefae0', '#dda15e', '#bc6c25'],
    tokens: {
      light: {
        bg: '#fefae0',
        bgAlt: '#f5edd0',
        surface: '#fffdf2',
        surfaceHover: '#f8f0d4',
        headerBg: '#ebd0a3',
        bevel: 'rgba(255, 255, 255, 0.55)',
        border: '#3f5024',
        shadow: '#c8a675',
        text: '#283618',
        textMuted: '#4d5d2b',
        accent: '#bc6c25',
        accentHover: '#9e571b',
        accentText: '#fefae0',
        secondary: '#606c38',
        secondaryText: '#fefae0',
        success: '#4e6b2b',
        warning: '#bc6c25',
        danger: '#a63a24',
        heatmap0: '#ede4be',
        heatmap1: '#dda15e',
        heatmap2: '#bc6c25',
        heatmap3: '#606c38',
        heatmap4: '#283618',
      },
      dark: {
        bg: '#1e2912',
        bgAlt: '#283618',
        surface: '#31421e',
        surfaceHover: '#3d5226',
        headerBg: '#283618',
        bevel: 'rgba(254, 250, 224, 0.14)',
        border: '#b8894f',
        shadow: '#111809',
        text: '#fefae0',
        textMuted: '#e2b980',
        accent: '#dda15e',
        accentHover: '#bc6c25',
        accentText: '#283618',
        secondary: '#606c38',
        secondaryText: '#fefae0',
        success: '#8ab152',
        warning: '#dda15e',
        danger: '#d95d39',
        heatmap0: '#283618',
        heatmap1: '#4d5b2b',
        heatmap2: '#9a5f24',
        heatmap3: '#dda15e',
        heatmap4: '#fefae0',
      },
    },
  },
  'midnight-aurora': {
    id: 'midnight-aurora',
    name: 'Северное сияние',
    description: 'Арктическая палитра с фиолетовым сиянием и бирюзовыми акцентами',
    swatches: ['#090d1f', '#7c3aed', '#a78bfa', '#2dd4bf', '#e2f1ff'],
    tokens: {
      light: {
        bg: '#eef5ff',
        bgAlt: '#e2ecfb',
        surface: '#f8fbff',
        surfaceHover: '#e8f1fd',
        headerBg: '#d8e6fb',
        bevel: 'rgba(255, 255, 255, 0.65)',
        border: '#445282',
        shadow: '#9ab0d6',
        text: '#0f172a',
        textMuted: '#3b4a73',
        accent: '#7c3aed',
        accentHover: '#6d28d9',
        accentText: '#f8fbff',
        secondary: '#0d9488',
        secondaryText: '#f8fbff',
        success: '#0f766e',
        warning: '#d97706',
        danger: '#dc2626',
        heatmap0: '#dce7f7',
        heatmap1: '#c4b5fd',
        heatmap2: '#a78bfa',
        heatmap3: '#0d9488',
        heatmap4: '#7c3aed',
      },
      dark: {
        bg: '#090d1f',
        bgAlt: '#111834',
        surface: '#161f42',
        surfaceHover: '#1f2b57',
        headerBg: '#101733',
        bevel: 'rgba(167, 139, 250, 0.18)',
        border: '#4f5d96',
        shadow: '#050712',
        text: '#e2f1ff',
        textMuted: '#a5b9d9',
        accent: '#a78bfa',
        accentHover: '#c4b5fd',
        accentText: '#090d1f',
        secondary: '#2dd4bf',
        secondaryText: '#090d1f',
        success: '#34d399',
        warning: '#f59e0b',
        danger: '#fb7185',
        heatmap0: '#141c3b',
        heatmap1: '#2b3269',
        heatmap2: '#5b44a8',
        heatmap3: '#2dd4bf',
        heatmap4: '#a78bfa',
      },
    },
  },
};

export const THEME_LIST: ThemeDescriptor[] = Object.values(THEME_REGISTRY);

export function getThemeDescriptor(themeId: ThemeId): ThemeDescriptor {
  return THEME_REGISTRY[themeId] ?? THEME_REGISTRY['new-year'];
}

export function getThemeTokens(themeId: ThemeId, colorScheme: ColorScheme): ThemeTokens {
  const descriptor = getThemeDescriptor(themeId);
  return descriptor.tokens[colorScheme] ?? descriptor.tokens.light;
}

function channelLuminance(channel255: number): number {
  const normalized = channel255 / 255;
  return normalized <= 0.03928
    ? normalized / 12.92
    : Math.pow((normalized + 0.055) / 1.055, 2.4);
}

export function getRelativeLuminance(hex: string): number {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return (
    0.2126 * channelLuminance(r) +
    0.7152 * channelLuminance(g) +
    0.0722 * channelLuminance(b)
  );
}

export function getContrastRatio(hexA: string, hexB: string): number {
  const lumA = getRelativeLuminance(hexA);
  const lumB = getRelativeLuminance(hexB);
  const lighter = Math.max(lumA, lumB);
  const darker = Math.min(lumA, lumB);
  return (lighter + 0.05) / (darker + 0.05);
}
