import React, { useEffect } from 'react';
import { ColorScheme, getThemeTokens, ThemeId } from '@pixel-focus/shared';

interface ThemeProviderProps {
  themeId: ThemeId;
  colorScheme: ColorScheme;
  children: React.ReactNode;
}

export const ThemeProvider: React.FC<ThemeProviderProps> = ({
  themeId,
  colorScheme,
  children,
}) => {
  useEffect(() => {
    const tokens = getThemeTokens(themeId, colorScheme);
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
    root.dataset.theme = themeId;
    root.dataset.scheme = colorScheme;
  }, [themeId, colorScheme]);

  return <>{children}</>;
};
