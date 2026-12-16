import React, { useEffect } from 'react';
import {
  ColorScheme,
  getThemeTokens,
  InterfaceStyle,
  normalizeInterfaceStyle,
  ThemeId,
  ThemeTokens,
} from '@pixel-focus/shared';
import { InterfaceStyleContext } from './interfaceStyleContext';

interface ThemeProviderProps {
  themeId: ThemeId;
  colorScheme: ColorScheme;
  interfaceStyle?: InterfaceStyle;
  children: React.ReactNode;
}

function getGlassThemeTokens(themeId: ThemeId, colorScheme: ColorScheme): ThemeTokens {
  const isLight = colorScheme === 'light';
  const isForest = themeId === 'tropical-forest';
  const isAurora = themeId === 'midnight-aurora';

  if (isLight) {
    if (isForest) {
      return {
        bg: '#f4f1e8',
        bgAlt: 'rgba(255, 252, 245, 0.66)',
        surface: 'rgba(255, 255, 255, 0.76)',
        surfaceHover: 'rgba(255, 255, 255, 0.90)',
        headerBg: 'rgba(255, 252, 245, 0.78)',
        bevel: 'rgba(255, 255, 255, 0.95)',
        border: 'rgba(20, 40, 32, 0.11)',
        shadow: 'rgba(20, 40, 32, 0.09)',
        text: '#0f172a',
        textMuted: '#475569',
        accent: '#d97706',
        accentHover: '#b45309',
        accentText: '#ffffff',
        secondary: 'rgba(15, 23, 42, 0.06)',
        secondaryText: '#0f172a',
        success: '#059669',
        warning: '#d97706',
        danger: '#e11d48',
        heatmap0: 'rgba(20, 40, 32, 0.07)',
        heatmap1: 'rgba(217, 119, 6, 0.22)',
        heatmap2: 'rgba(217, 119, 6, 0.44)',
        heatmap3: 'rgba(217, 119, 6, 0.72)',
        heatmap4: '#d97706',
      };
    }

    if (isAurora) {
      return {
        bg: '#edf4ff',
        bgAlt: 'rgba(248, 251, 255, 0.68)',
        surface: 'rgba(255, 255, 255, 0.76)',
        surfaceHover: 'rgba(255, 255, 255, 0.92)',
        headerBg: 'rgba(248, 251, 255, 0.80)',
        bevel: 'rgba(255, 255, 255, 0.96)',
        border: 'rgba(30, 41, 82, 0.11)',
        shadow: 'rgba(30, 41, 82, 0.09)',
        text: '#0f172a',
        textMuted: '#475569',
        accent: '#0d9488',
        accentHover: '#0f766e',
        accentText: '#ffffff',
        secondary: 'rgba(109, 40, 217, 0.09)',
        secondaryText: '#0f172a',
        success: '#0d9488',
        warning: '#d97706',
        danger: '#e11d48',
        heatmap0: 'rgba(15, 23, 42, 0.07)',
        heatmap1: 'rgba(13, 148, 136, 0.22)',
        heatmap2: 'rgba(13, 148, 136, 0.44)',
        heatmap3: 'rgba(124, 58, 237, 0.65)',
        heatmap4: '#0d9488',
      };
    }

    return {
      bg: '#eef4f8',
      bgAlt: 'rgba(255, 255, 255, 0.60)',
      surface: 'rgba(255, 255, 255, 0.72)',
      surfaceHover: 'rgba(255, 255, 255, 0.88)',
      headerBg: 'rgba(255, 255, 255, 0.74)',
      bevel: 'rgba(255, 255, 255, 0.94)',
      border: 'rgba(15, 23, 42, 0.10)',
      shadow: 'rgba(15, 23, 42, 0.09)',
      text: '#0f172a',
      textMuted: '#475569',
      accent: '#ea580c',
      accentHover: '#c2410c',
      accentText: '#ffffff',
      secondary: 'rgba(15, 23, 42, 0.06)',
      secondaryText: '#0f172a',
      success: '#0d9488',
      warning: '#d97706',
      danger: '#e11d48',
      heatmap0: 'rgba(15, 23, 42, 0.07)',
      heatmap1: 'rgba(234, 88, 12, 0.22)',
      heatmap2: 'rgba(234, 88, 12, 0.44)',
      heatmap3: 'rgba(234, 88, 12, 0.72)',
      heatmap4: '#ea580c',
    };
  }

  if (isForest) {
    return {
      bg: '#040e12',
      bgAlt: 'rgba(8, 24, 29, 0.54)',
      surface: 'rgba(10, 28, 34, 0.56)',
      surfaceHover: 'rgba(18, 44, 52, 0.72)',
      headerBg: 'rgba(7, 20, 24, 0.74)',
      bevel: 'rgba(255, 255, 255, 0.14)',
      border: 'rgba(255, 255, 255, 0.11)',
      shadow: 'rgba(0, 0, 0, 0.45)',
      text: '#f8fafc',
      textMuted: '#94a3b8',
      accent: '#ff9e00',
      accentHover: '#ff6b00',
      accentText: '#0a0f24',
      secondary: 'rgba(148, 163, 184, 0.16)',
      secondaryText: '#f8fafc',
      success: '#00f0ff',
      warning: '#ff9e00',
      danger: '#ff4d6d',
      heatmap0: 'rgba(255, 255, 255, 0.07)',
      heatmap1: 'rgba(255, 158, 0, 0.24)',
      heatmap2: 'rgba(255, 158, 0, 0.48)',
      heatmap3: 'rgba(255, 107, 0, 0.76)',
      heatmap4: '#ff9e00',
    };
  }

  if (isAurora) {
    return {
      bg: '#090d1f',
      bgAlt: 'rgba(14, 20, 48, 0.56)',
      surface: 'rgba(17, 25, 58, 0.58)',
      surfaceHover: 'rgba(28, 39, 86, 0.72)',
      headerBg: 'rgba(10, 15, 36, 0.76)',
      bevel: 'rgba(167, 139, 250, 0.18)',
      border: 'rgba(167, 139, 250, 0.16)',
      shadow: 'rgba(3, 5, 16, 0.52)',
      text: '#e2f1ff',
      textMuted: '#9db4d8',
      accent: '#2dd4bf',
      accentHover: '#5eead4',
      accentText: '#090d1f',
      secondary: 'rgba(167, 139, 250, 0.16)',
      secondaryText: '#e2f1ff',
      success: '#2dd4bf',
      warning: '#f59e0b',
      danger: '#fb7185',
      heatmap0: 'rgba(226, 241, 255, 0.07)',
      heatmap1: 'rgba(45, 212, 191, 0.24)',
      heatmap2: 'rgba(45, 212, 191, 0.48)',
      heatmap3: 'rgba(167, 139, 250, 0.74)',
      heatmap4: '#2dd4bf',
    };
  }

  return {
    bg: '#060b1c',
    bgAlt: 'rgba(13, 20, 46, 0.52)',
    surface: 'rgba(15, 23, 52, 0.54)',
    surfaceHover: 'rgba(28, 40, 80, 0.68)',
    headerBg: 'rgba(10, 16, 38, 0.74)',
    bevel: 'rgba(255, 255, 255, 0.15)',
    border: 'rgba(255, 255, 255, 0.11)',
    shadow: 'rgba(0, 0, 0, 0.45)',
    text: '#f8fafc',
    textMuted: '#94a3b8',
    accent: '#ff9e00',
    accentHover: '#ff6b00',
    accentText: '#0a0f24',
    secondary: 'rgba(148, 163, 184, 0.16)',
    secondaryText: '#f8fafc',
    success: '#00f0ff',
    warning: '#ff9e00',
    danger: '#ff4d6d',
    heatmap0: 'rgba(255, 255, 255, 0.07)',
    heatmap1: 'rgba(255, 158, 0, 0.24)',
    heatmap2: 'rgba(255, 158, 0, 0.48)',
    heatmap3: 'rgba(255, 107, 0, 0.76)',
    heatmap4: '#ff9e00',
  };
}

export const ThemeProvider: React.FC<ThemeProviderProps> = ({
  themeId,
  colorScheme,
  interfaceStyle = 'glass',
  children,
}) => {
  const style = normalizeInterfaceStyle(interfaceStyle);

  useEffect(() => {
    const tokens =
      style === 'glass'
        ? getGlassThemeTokens(themeId, colorScheme)
        : getThemeTokens(themeId, colorScheme);
    const root = document.documentElement;
    root.style.setProperty('--pf-bg', tokens.bg);
    root.style.setProperty('--pf-bg-alt', tokens.bgAlt);
    root.style.setProperty('--pf-surface', tokens.surface);
    root.style.setProperty('--pf-surface-hover', tokens.surfaceHover);
    root.style.setProperty('--pf-header-bg', tokens.headerBg);
    root.style.setProperty('--pf-bevel', tokens.bevel);
    root.style.setProperty('--pf-border', tokens.border);
    root.style.setProperty('--pf-shadow', tokens.shadow);
    root.style.setProperty('--pf-text', tokens.text);
    root.style.setProperty('--pf-text-muted', tokens.textMuted);
    root.style.setProperty('--pf-accent', tokens.accent);
    root.style.setProperty('--pf-accent-hover', tokens.accentHover);
    root.style.setProperty('--pf-accent-text', tokens.accentText);
    root.style.setProperty('--pf-secondary', tokens.secondary);
    root.style.setProperty('--pf-secondary-text', tokens.secondaryText);
    root.style.setProperty('--pf-success', tokens.success);
    root.style.setProperty('--pf-warning', tokens.warning);
    root.style.setProperty('--pf-danger', tokens.danger);
    root.style.setProperty('--pf-heatmap-0', tokens.heatmap0);
    root.style.setProperty('--pf-heatmap-1', tokens.heatmap1);
    root.style.setProperty('--pf-heatmap-2', tokens.heatmap2);
    root.style.setProperty('--pf-heatmap-3', tokens.heatmap3);
    root.style.setProperty('--pf-heatmap-4', tokens.heatmap4);
    root.style.colorScheme = colorScheme;
    if (themeId === 'midnight-aurora') {
      root.style.setProperty('--pf-ring-start', colorScheme === 'light' ? '#0d9488' : '#2dd4bf');
      root.style.setProperty('--pf-ring-end', colorScheme === 'light' ? '#7c3aed' : '#a78bfa');
      root.style.setProperty('--pf-spark-stroke', colorScheme === 'light' ? '#0d9488' : '#2dd4bf');
    } else if (themeId === 'tropical-forest') {
      root.style.setProperty('--pf-ring-start', colorScheme === 'light' ? '#d97706' : '#fbbf24');
      root.style.setProperty('--pf-ring-end', colorScheme === 'light' ? '#059669' : '#ff6b00');
      root.style.setProperty('--pf-spark-stroke', colorScheme === 'light' ? '#d97706' : '#ff9e00');
    } else {
      root.style.setProperty('--pf-ring-start', colorScheme === 'light' ? '#f97316' : '#fbbf24');
      root.style.setProperty('--pf-ring-end', colorScheme === 'light' ? '#ea580c' : '#ff5500');
      root.style.setProperty('--pf-spark-stroke', colorScheme === 'light' ? '#ea580c' : '#ff9e00');
    }
    root.dataset.style = style;
    root.dataset.theme = themeId;
    root.dataset.scheme = colorScheme;
  }, [style, themeId, colorScheme]);

  return (
    <InterfaceStyleContext.Provider value={style}>
      {children}
    </InterfaceStyleContext.Provider>
  );
};
