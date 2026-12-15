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

  if (isLight) {
    if (isForest) {
      return {
        bg: '#f6f3ec',
        bgAlt: 'rgba(255, 252, 245, 0.62)',
        surface: 'rgba(255, 255, 255, 0.74)',
        surfaceHover: 'rgba(255, 255, 255, 0.88)',
        headerBg: 'rgba(255, 252, 245, 0.76)',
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
