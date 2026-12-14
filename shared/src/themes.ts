import { ColorScheme, ThemeId } from './types.js';

export interface ThemeTokens {
  bg: string;
  bgAlt: string;
  surface: string;
  surfaceHover: string;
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
    name: 'Новогодняя',
    description: 'Уютная зимняя хижина, ёлка и мягкий падающий снег',
    swatches: ['#e63946', '#f1faee', '#a8dadc', '#457b9d', '#1d3557'],
    tokens: {
      light: {
        bg: '#f1faee',
        bgAlt: '#e1f2eb',
        surface: '#a8dadc',
        surfaceHover: '#92cfd2',
        border: '#1d3557',
        shadow: '#1d3557',
        text: '#1d3557',
        textMuted: '#2a4d75',
        accent: '#e63946',
        accentHover: '#cc2936',
        accentText: '#f1faee',
        secondary: '#457b9d',
        secondaryText: '#f1faee',
        success: '#2a7f62',
        warning: '#c97a16',
        danger: '#e63946',
        heatmap0: '#dfece6',
        heatmap1: '#a8dadc',
        heatmap2: '#457b9d',
        heatmap3: '#1d3557',
        heatmap4: '#e63946',
      },
      dark: {
        bg: '#1d3557',
        bgAlt: '#152742',
        surface: '#24426b',
        surfaceHover: '#2e5284',
        border: '#a8dadc',
        shadow: '#0c192b',
        text: '#f1faee',
        textMuted: '#a8dadc',
        accent: '#e63946',
        accentHover: '#f04b57',
        accentText: '#f1faee',
        secondary: '#457b9d',
        secondaryText: '#f1faee',
        success: '#52b788',
        warning: '#f4a261',
        danger: '#e63946',
        heatmap0: '#24426b',
        heatmap1: '#457b9d',
        heatmap2: '#7bb5c4',
        heatmap3: '#a8dadc',
        heatmap4: '#e63946',
      },
    },
  },
  'tropical-forest': {
    id: 'tropical-forest',
    name: 'Тропический лес',
    description: 'Тёплая лесная поляна, пальмы и живой огонёк костра',
    swatches: ['#606c38', '#283618', '#fefae0', '#dda15e', '#bc6c25'],
    tokens: {
      light: {
        bg: '#fefae0',
        bgAlt: '#f5edcb',
        surface: '#dda15e',
        surfaceHover: '#d1914a',
        border: '#283618',
        shadow: '#283618',
        text: '#283618',
        textMuted: '#455423',
        accent: '#bc6c25',
        accentHover: '#9f591c',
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
        bg: '#283618',
        bgAlt: '#1e2912',
        surface: '#354720',
        surfaceHover: '#415728',
        border: '#dda15e',
        shadow: '#121a0a',
        text: '#fefae0',
        textMuted: '#dda15e',
        accent: '#bc6c25',
        accentHover: '#cf7b30',
        accentText: '#fefae0',
        secondary: '#606c38',
        secondaryText: '#fefae0',
        success: '#8ab152',
        warning: '#dda15e',
        danger: '#d95d39',
        heatmap0: '#354720',
        heatmap1: '#606c38',
        heatmap2: '#bc6c25',
        heatmap3: '#dda15e',
        heatmap4: '#fefae0',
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
