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
  const isDeepDark = colorScheme === 'dark';
  const isForest = themeId === 'tropical-forest';

  if (isForest) {
    return {
      bg: isDeepDark ? '#050e10' : '#071417',
      bgAlt: isDeepDark ? 'rgba(9, 24, 28, 0.56)' : 'rgba(11, 27, 32, 0.54)',
      surface: isDeepDark ? 'rgba(12, 30, 35, 0.60)' : 'rgba(14, 33, 38, 0.56)',
      surfaceHover: 'rgba(20, 46, 52, 0.72)',
      headerBg: 'rgba(8, 20, 24, 0.74)',
      bevel: 'rgba(255, 255, 255, 0.08)',
      border: 'rgba(255, 255, 255, 0.10)',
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
      heatmap0: 'rgba(255, 255, 255, 0.06)',
      heatmap1: 'rgba(255, 158, 0, 0.24)',
      heatmap2: 'rgba(255, 158, 0, 0.48)',
      heatmap3: 'rgba(255, 107, 0, 0.76)',
      heatmap4: '#ff9e00',
    };
  }

  return {
    bg: isDeepDark ? '#060a18' : '#0a0f24',
    bgAlt: isDeepDark ? 'rgba(14, 20, 42, 0.56)' : 'rgba(16, 22, 46, 0.54)',
    surface: isDeepDark ? 'rgba(18, 25, 50, 0.60)' : 'rgba(20, 27, 54, 0.55)',
    surfaceHover: 'rgba(30, 40, 76, 0.68)',
    headerBg: 'rgba(12, 18, 40, 0.74)',
    bevel: 'rgba(255, 255, 255, 0.09)',
    border: 'rgba(255, 255, 255, 0.10)',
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
    heatmap0: 'rgba(255, 255, 255, 0.06)',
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
