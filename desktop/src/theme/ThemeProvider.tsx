import React, { useEffect } from 'react';
import { ColorScheme, ThemeId, ThemeTokens } from '@pixel-focus/shared';

interface ThemeProviderProps {
  themeId: ThemeId;
  colorScheme: ColorScheme;
  children: React.ReactNode;
}

interface UnslopCssExtra {
  bgSidebar: string;
  surfaceRaised: string;
  textSecondary: string;
  hairline: string;
  hairlineStrong: string;
  accent2: string;
  accentRgb: string;
  btnPrimaryBg: string;
  btnPrimaryHoverBg: string;
  btnPrimaryText: string;
  ringStart: string;
  ringEnd: string;
  sparkStroke: string;
  chipActiveBg: string;
  chipActiveBorder: string;
  chipActiveText: string;
  ringTrack: string;
  tickMajor: string;
  tickMinor: string;
  overlayBg: string;
  panelShadow: string;
}

function getThemeTokens(
  themeId: ThemeId,
  colorScheme: ColorScheme,
): ThemeTokens & UnslopCssExtra {
  const isLight = colorScheme === 'light';
  const isForest = themeId === 'tropical-forest';
  const isAurora = themeId === 'midnight-aurora';

  if (isLight) {
    if (isForest) {
      return {
        bgSidebar: '#f1ede4',
        bg: '#f7f4ee',
        bgAlt: '#f7f4ee',
        surface: '#fdfbf7',
        surfaceHover: '#f5f1e7',
        surfaceRaised: '#eee9de',
        headerBg: '#f1ede4',
        bevel: 'rgba(31, 27, 22, 0.06)',
        border: 'rgba(31, 27, 22, 0.09)',
        hairline: 'rgba(31, 27, 22, 0.09)',
        hairlineStrong: 'rgba(31, 27, 22, 0.16)',
        shadow: 'rgba(31, 27, 22, 0.06)',
        panelShadow: '0 1px 2px rgba(31, 27, 22, 0.05)',
        text: '#1f1b16',
        textSecondary: '#5a5247',
        textMuted: '#766e62',
        accent: '#bc6c25',
        accentHover: '#9f581c',
        accentText: '#fdfbf7',
        secondary: '#eee9de',
        secondaryText: '#1f1b16',
        success: '#3d6b2e',
        warning: '#a85d17',
        danger: '#b53c28',
        heatmap0: 'rgba(31, 27, 22, 0.05)',
        heatmap1: 'rgba(188, 108, 37, 0.22)',
        heatmap2: 'rgba(188, 108, 37, 0.44)',
        heatmap3: 'rgba(188, 108, 37, 0.70)',
        heatmap4: 'rgba(188, 108, 37, 0.96)',
        accent2: '#3d6b2e',
        accentRgb: '188, 108, 37',
        btnPrimaryBg: '#bc6c25',
        btnPrimaryHoverBg: '#9f581c',
        btnPrimaryText: '#fdfbf7',
        ringStart: '#bc6c25',
        ringEnd: '#bc6c25',
        sparkStroke: '#bc6c25',
        chipActiveBg: 'rgba(188, 108, 37, 0.12)',
        chipActiveBorder: 'rgba(188, 108, 37, 0.40)',
        chipActiveText: '#7c4312',
        ringTrack: 'rgba(31, 27, 22, 0.08)',
        tickMajor: 'rgba(31, 27, 22, 0.28)',
        tickMinor: 'rgba(31, 27, 22, 0.10)',
        overlayBg: 'rgba(20, 17, 14, 0.54)',
      };
    }

    if (isAurora) {
      return {
        bgSidebar: '#eff1f7',
        bg: '#f5f6fa',
        bgAlt: '#f5f6fa',
        surface: '#ffffff',
        surfaceHover: '#f5f6fa',
        surfaceRaised: '#ebedf5',
        headerBg: '#eff1f7',
        bevel: 'rgba(19, 22, 36, 0.06)',
        border: 'rgba(19, 22, 36, 0.09)',
        hairline: 'rgba(19, 22, 36, 0.09)',
        hairlineStrong: 'rgba(19, 22, 36, 0.16)',
        shadow: 'rgba(19, 22, 36, 0.06)',
        panelShadow: '0 1px 2px rgba(19, 22, 36, 0.05)',
        text: '#131624',
        textSecondary: '#4a5068',
        textMuted: '#6b728a',
        accent: '#7c3aed',
        accentHover: '#6d28d9',
        accentText: '#ffffff',
        secondary: '#ebedf5',
        secondaryText: '#131624',
        success: '#0f766e',
        warning: '#b45309',
        danger: '#dc2626',
        heatmap0: 'rgba(19, 22, 36, 0.05)',
        heatmap1: 'rgba(124, 58, 237, 0.22)',
        heatmap2: 'rgba(124, 58, 237, 0.44)',
        heatmap3: 'rgba(124, 58, 237, 0.70)',
        heatmap4: 'rgba(124, 58, 237, 0.96)',
        accent2: '#0f766e',
        accentRgb: '124, 58, 237',
        btnPrimaryBg: '#7c3aed',
        btnPrimaryHoverBg: '#6d28d9',
        btnPrimaryText: '#ffffff',
        ringStart: '#7c3aed',
        ringEnd: '#7c3aed',
        sparkStroke: '#7c3aed',
        chipActiveBg: 'rgba(124, 58, 237, 0.11)',
        chipActiveBorder: 'rgba(124, 58, 237, 0.38)',
        chipActiveText: '#5b21b6',
        ringTrack: 'rgba(19, 22, 36, 0.08)',
        tickMajor: 'rgba(19, 22, 36, 0.28)',
        tickMinor: 'rgba(19, 22, 36, 0.10)',
        overlayBg: 'rgba(13, 16, 26, 0.56)',
      };
    }

    // Зимняя (new-year) Light: cool slate-graphite + Punch Red #e63946
    return {
      bgSidebar: '#f1f3f6',
      bg: '#f7f8fa',
      bgAlt: '#f7f8fa',
      surface: '#ffffff',
      surfaceHover: '#f4f6f9',
      surfaceRaised: '#eef1f5',
      headerBg: '#f1f3f6',
      bevel: 'rgba(20, 25, 35, 0.06)',
      border: 'rgba(20, 25, 35, 0.09)',
      hairline: 'rgba(20, 25, 35, 0.09)',
      hairlineStrong: 'rgba(20, 25, 35, 0.16)',
      shadow: 'rgba(20, 25, 35, 0.06)',
      panelShadow: '0 1px 2px rgba(20, 25, 35, 0.05)',
      text: '#141923',
      textSecondary: '#4a5568',
      textMuted: '#6b7688',
      accent: '#e63946',
      accentHover: '#c82836',
      accentText: '#ffffff',
      secondary: '#eef1f5',
      secondaryText: '#141923',
      success: '#15803d',
      warning: '#b45309',
      danger: '#dc2626',
      heatmap0: 'rgba(20, 25, 35, 0.05)',
      heatmap1: 'rgba(230, 57, 70, 0.22)',
      heatmap2: 'rgba(230, 57, 70, 0.44)',
      heatmap3: 'rgba(230, 57, 70, 0.70)',
      heatmap4: 'rgba(230, 57, 70, 0.96)',
      accent2: '#457b9d',
      accentRgb: '230, 57, 70',
      btnPrimaryBg: '#e63946',
      btnPrimaryHoverBg: '#c82836',
      btnPrimaryText: '#ffffff',
      ringStart: '#e63946',
      ringEnd: '#e63946',
      sparkStroke: '#e63946',
      chipActiveBg: 'rgba(230, 57, 70, 0.10)',
      chipActiveBorder: 'rgba(230, 57, 70, 0.38)',
      chipActiveText: '#9e1c27',
      ringTrack: 'rgba(20, 25, 35, 0.08)',
      tickMajor: 'rgba(20, 25, 35, 0.28)',
      tickMinor: 'rgba(20, 25, 35, 0.10)',
      overlayBg: 'rgba(15, 20, 30, 0.56)',
    };
  }

  if (isForest) {
    // Лесная Dark: warm stone-paper + Sunlit Clay #dda15e
    return {
      bgSidebar: '#10100e',
      bg: '#151412',
      bgAlt: '#151412',
      surface: '#1c1b18',
      surfaceHover: '#22201c',
      surfaceRaised: '#252420',
      headerBg: '#10100e',
      bevel: 'rgba(239, 234, 224, 0.06)',
      border: 'rgba(239, 234, 224, 0.08)',
      hairline: 'rgba(239, 234, 224, 0.08)',
      hairlineStrong: 'rgba(239, 234, 224, 0.15)',
      shadow: 'rgba(0, 0, 0, 0.32)',
      panelShadow: 'none',
      text: '#efeae0',
      textSecondary: '#aba497',
      textMuted: '#857f73',
      accent: '#dda15e',
      accentHover: '#c98d4a',
      accentText: '#1c1710',
      secondary: '#252420',
      secondaryText: '#efeae0',
      success: '#6ea862',
      warning: '#dda15e',
      danger: '#d96348',
      heatmap0: 'rgba(239, 234, 224, 0.05)',
      heatmap1: 'rgba(221, 161, 94, 0.22)',
      heatmap2: 'rgba(221, 161, 94, 0.44)',
      heatmap3: 'rgba(221, 161, 94, 0.70)',
      heatmap4: 'rgba(221, 161, 94, 0.96)',
      accent2: '#6ea862',
      accentRgb: '221, 161, 94',
      btnPrimaryBg: '#dda15e',
      btnPrimaryHoverBg: '#c98d4a',
      btnPrimaryText: '#1c1710',
      ringStart: '#dda15e',
      ringEnd: '#dda15e',
      sparkStroke: '#dda15e',
      chipActiveBg: 'rgba(221, 161, 94, 0.15)',
      chipActiveBorder: 'rgba(221, 161, 94, 0.42)',
      chipActiveText: '#f5d7b0',
      ringTrack: 'rgba(239, 234, 224, 0.09)',
      tickMajor: 'rgba(239, 234, 224, 0.28)',
      tickMinor: 'rgba(239, 234, 224, 0.10)',
      overlayBg: 'rgba(10, 10, 9, 0.74)',
    };
  }

  if (isAurora) {
    // Северное сияние Dark: deep quiet ink + Lavender #a78bfa
    return {
      bgSidebar: '#0a0c12',
      bg: '#0f1118',
      bgAlt: '#0f1118',
      surface: '#151822',
      surfaceHover: '#1a1e2b',
      surfaceRaised: '#1e2230',
      headerBg: '#0a0c12',
      bevel: 'rgba(238, 240, 246, 0.06)',
      border: 'rgba(238, 240, 246, 0.08)',
      hairline: 'rgba(238, 240, 246, 0.08)',
      hairlineStrong: 'rgba(238, 240, 246, 0.15)',
      shadow: 'rgba(0, 0, 0, 0.36)',
      panelShadow: 'none',
      text: '#eef0f6',
      textSecondary: '#9fa7ba',
      textMuted: '#788196',
      accent: '#a78bfa',
      accentHover: '#9575f7',
      accentText: '#0f1118',
      secondary: '#1e2230',
      secondaryText: '#eef0f6',
      success: '#2eb89c',
      warning: '#e5a042',
      danger: '#e8627a',
      heatmap0: 'rgba(238, 240, 246, 0.05)',
      heatmap1: 'rgba(167, 139, 250, 0.22)',
      heatmap2: 'rgba(167, 139, 250, 0.44)',
      heatmap3: 'rgba(167, 139, 250, 0.70)',
      heatmap4: 'rgba(167, 139, 250, 0.96)',
      accent2: '#2eb89c',
      accentRgb: '167, 139, 250',
      btnPrimaryBg: '#a78bfa',
      btnPrimaryHoverBg: '#9575f7',
      btnPrimaryText: '#0f1118',
      ringStart: '#a78bfa',
      ringEnd: '#a78bfa',
      sparkStroke: '#a78bfa',
      chipActiveBg: 'rgba(167, 139, 250, 0.15)',
      chipActiveBorder: 'rgba(167, 139, 250, 0.42)',
      chipActiveText: '#ddd6fe',
      ringTrack: 'rgba(238, 240, 246, 0.09)',
      tickMajor: 'rgba(238, 240, 246, 0.28)',
      tickMinor: 'rgba(238, 240, 246, 0.10)',
      overlayBg: 'rgba(7, 9, 14, 0.76)',
    };
  }

  // Зимняя (new-year) Dark: cool slate-graphite + Punch Red #e63946
  return {
    bgSidebar: '#0e1014',
    bg: '#13161b',
    bgAlt: '#13161b',
    surface: '#181c22',
    surfaceHover: '#1e232b',
    surfaceRaised: '#21262e',
    headerBg: '#0e1014',
    bevel: 'rgba(237, 240, 245, 0.06)',
    border: 'rgba(237, 240, 245, 0.08)',
    hairline: 'rgba(237, 240, 245, 0.08)',
    hairlineStrong: 'rgba(237, 240, 245, 0.15)',
    shadow: 'rgba(0, 0, 0, 0.34)',
    panelShadow: 'none',
    text: '#edf0f5',
    textSecondary: '#a3acb9',
    textMuted: '#7d8796',
    accent: '#e63946',
    accentHover: '#d12c39',
    accentText: '#ffffff',
    secondary: '#21262e',
    secondaryText: '#edf0f5',
    success: '#3eb47f',
    warning: '#e59b49',
    danger: '#e63946',
    heatmap0: 'rgba(237, 240, 245, 0.05)',
    heatmap1: 'rgba(230, 57, 70, 0.22)',
    heatmap2: 'rgba(230, 57, 70, 0.44)',
    heatmap3: 'rgba(230, 57, 70, 0.70)',
    heatmap4: 'rgba(230, 57, 70, 0.96)',
    accent2: '#7ca8c4',
    accentRgb: '230, 57, 70',
    btnPrimaryBg: '#e63946',
    btnPrimaryHoverBg: '#d12c39',
    btnPrimaryText: '#ffffff',
    ringStart: '#e63946',
    ringEnd: '#e63946',
    sparkStroke: '#e63946',
    chipActiveBg: 'rgba(230, 57, 70, 0.15)',
    chipActiveBorder: 'rgba(230, 57, 70, 0.42)',
    chipActiveText: '#fda4af',
    ringTrack: 'rgba(237, 240, 245, 0.09)',
    tickMajor: 'rgba(237, 240, 245, 0.28)',
    tickMinor: 'rgba(237, 240, 245, 0.10)',
    overlayBg: 'rgba(9, 11, 15, 0.74)',
  };
}

export const ThemeProvider: React.FC<ThemeProviderProps> = ({
  themeId,
  colorScheme,
  children,
}) => {
  useEffect(() => {
    const tokens = getThemeTokens(themeId, colorScheme);
    const root = document.documentElement;
    root.style.setProperty('--pf-bg-sidebar', tokens.bgSidebar);
    root.style.setProperty('--pf-bg', tokens.bg);
    root.style.setProperty('--pf-bg-alt', tokens.bgAlt);
    root.style.setProperty('--pf-surface', tokens.surface);
    root.style.setProperty('--pf-surface-hover', tokens.surfaceHover);
    root.style.setProperty('--pf-surface-raised', tokens.surfaceRaised);
    root.style.setProperty('--pf-header-bg', tokens.headerBg);
    root.style.setProperty('--pf-bevel', tokens.bevel);
    root.style.setProperty('--pf-border', tokens.border);
    root.style.setProperty('--pf-hairline', tokens.hairline);
    root.style.setProperty('--pf-hairline-strong', tokens.hairlineStrong);
    root.style.setProperty('--pf-shadow', tokens.shadow);
    root.style.setProperty('--pf-text', tokens.text);
    root.style.setProperty('--pf-text-secondary', tokens.textSecondary);
    root.style.setProperty('--pf-text-muted', tokens.textMuted);
    root.style.setProperty('--pf-accent', tokens.accent);
    root.style.setProperty('--pf-accent-hover', tokens.accentHover);
    root.style.setProperty('--pf-accent-text', tokens.accentText);
    root.style.setProperty('--pf-accent-2', tokens.accent2);
    root.style.setProperty('--pf-accent-rgb', tokens.accentRgb);
    root.style.setProperty('--pf-accent-soft', `rgba(${tokens.accentRgb}, 0.12)`);
    root.style.setProperty('--pf-accent-border', `rgba(${tokens.accentRgb}, 0.36)`);
    root.style.setProperty('--pf-accent-glow', 'none');
    root.style.setProperty('--pf-btn-primary-bg', tokens.btnPrimaryBg);
    root.style.setProperty('--pf-btn-primary-hover-bg', tokens.btnPrimaryHoverBg);
    root.style.setProperty('--pf-btn-primary-text', tokens.btnPrimaryText);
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
    root.style.setProperty('--pf-ring-start', tokens.ringStart);
    root.style.setProperty('--pf-ring-end', tokens.ringEnd);
    root.style.setProperty('--pf-spark-stroke', tokens.sparkStroke);
    root.style.setProperty('--pf-glass-panel-bg', tokens.surface);
    root.style.setProperty('--pf-glass-panel-active-bg', tokens.surface);
    root.style.setProperty('--pf-glass-border', tokens.hairline);
    root.style.setProperty('--pf-glass-border-hover', tokens.hairlineStrong);
    root.style.setProperty('--pf-glass-shadow', tokens.panelShadow);
    root.style.setProperty('--pf-glass-inset-bg', tokens.surfaceRaised);
    root.style.setProperty('--pf-glass-inset-hover', tokens.surfaceHover);
    root.style.setProperty('--pf-glass-rail-bg', tokens.bgSidebar);
    root.style.setProperty('--pf-glass-input-bg', tokens.surfaceRaised);
    root.style.setProperty('--pf-glass-modal-bg', tokens.surface);
    root.style.setProperty('--pf-glass-ring-inner', tokens.bg);
    root.style.setProperty('--pf-glass-ring-track', tokens.ringTrack);
    root.style.setProperty('--pf-glass-tick-major', tokens.tickMajor);
    root.style.setProperty('--pf-glass-tick-minor', tokens.tickMinor);
    root.style.setProperty('--pf-glass-chip-active-bg', tokens.chipActiveBg);
    root.style.setProperty('--pf-glass-chip-active-border', tokens.chipActiveBorder);
    root.style.setProperty('--pf-glass-chip-active-text', tokens.chipActiveText);
    root.style.setProperty('--pf-glass-overlay-bg', tokens.overlayBg);
    root.style.setProperty(
      '--pf-mono-font',
      "'Cascadia Mono', 'JetBrains Mono', 'Consolas', ui-monospace, monospace",
    );
    root.style.colorScheme = colorScheme;

    root.dataset.theme = themeId;
    root.dataset.scheme = colorScheme;
  }, [themeId, colorScheme]);

  return <>{children}</>;
};
