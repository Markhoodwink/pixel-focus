import React, { useEffect } from 'react';
import { ColorScheme, ThemeId, ThemeTokens } from '@pixel-focus/shared';

interface ThemeProviderProps {
  themeId: ThemeId;
  colorScheme: ColorScheme;
  children: React.ReactNode;
}

interface GlassCssExtra {
  accent2: string;
  accentRgb: string;
  btnPrimaryBg: string;
  btnPrimaryText: string;
  ringStart: string;
  ringEnd: string;
  sparkStroke: string;
  chipActiveText: string;
}

function getGlassThemeTokens(
  themeId: ThemeId,
  colorScheme: ColorScheme,
): ThemeTokens & GlassCssExtra {
  const isLight = colorScheme === 'light';
  const isForest = themeId === 'tropical-forest';
  const isAurora = themeId === 'midnight-aurora';

  if (isLight) {
    if (isForest) {
      return {
        bg: '#fefae0',
        bgAlt: 'rgba(255, 252, 235, 0.70)',
        surface: 'rgba(255, 253, 242, 0.80)',
        surfaceHover: 'rgba(255, 254, 247, 0.92)',
        headerBg: 'rgba(254, 250, 224, 0.82)',
        bevel: 'rgba(255, 255, 255, 0.94)',
        border: 'rgba(40, 54, 24, 0.12)',
        shadow: 'rgba(40, 54, 24, 0.10)',
        text: '#283618',
        textMuted: '#4d5d2b',
        accent: '#bc6c25',
        accentHover: '#9e571b',
        accentText: '#fefae0',
        secondary: 'rgba(96, 108, 56, 0.14)',
        secondaryText: '#283618',
        success: '#4e6b2b',
        warning: '#b45309',
        danger: '#a63a24',
        heatmap0: 'rgba(40, 54, 24, 0.08)',
        heatmap1: 'rgba(221, 161, 94, 0.35)',
        heatmap2: 'rgba(188, 108, 37, 0.52)',
        heatmap3: 'rgba(96, 108, 56, 0.72)',
        heatmap4: '#bc6c25',
        accent2: '#606c38',
        accentRgb: '188, 108, 37',
        btnPrimaryBg: 'linear-gradient(135deg, #dda15e 0%, #bc6c25 100%)',
        btnPrimaryText: '#fefae0',
        ringStart: '#bc6c25',
        ringEnd: '#606c38',
        sparkStroke: '#bc6c25',
        chipActiveText: '#7c4312',
      };
    }

    if (isAurora) {
      return {
        bg: '#eef5ff',
        bgAlt: 'rgba(248, 251, 255, 0.70)',
        surface: 'rgba(248, 251, 255, 0.78)',
        surfaceHover: 'rgba(255, 255, 255, 0.92)',
        headerBg: 'rgba(240, 246, 255, 0.82)',
        bevel: 'rgba(255, 255, 255, 0.96)',
        border: 'rgba(30, 41, 82, 0.11)',
        shadow: 'rgba(30, 41, 82, 0.09)',
        text: '#0f172a',
        textMuted: '#3b4a73',
        accent: '#7c3aed',
        accentHover: '#6d28d9',
        accentText: '#f8fbff',
        secondary: 'rgba(13, 148, 136, 0.12)',
        secondaryText: '#0f172a',
        success: '#0d9488',
        warning: '#b45309',
        danger: '#dc2626',
        heatmap0: 'rgba(15, 23, 42, 0.07)',
        heatmap1: 'rgba(124, 58, 237, 0.22)',
        heatmap2: 'rgba(124, 58, 237, 0.44)',
        heatmap3: 'rgba(13, 148, 136, 0.68)',
        heatmap4: '#7c3aed',
        accent2: '#0d9488',
        accentRgb: '124, 58, 237',
        btnPrimaryBg: 'linear-gradient(135deg, #7c3aed 0%, #0d9488 100%)',
        btnPrimaryText: '#f8fbff',
        ringStart: '#7c3aed',
        ringEnd: '#0d9488',
        sparkStroke: '#7c3aed',
        chipActiveText: '#5b21b6',
      };
    }

    // Зимняя (new-year) Light: Punch Red #e63946 + Cerulean #457b9d + Frosted Blue #a8dadc
    return {
      bg: '#f1faee',
      bgAlt: 'rgba(241, 250, 238, 0.72)',
      surface: 'rgba(249, 253, 248, 0.78)',
      surfaceHover: 'rgba(255, 255, 255, 0.92)',
      headerBg: 'rgba(168, 218, 220, 0.46)',
      bevel: 'rgba(255, 255, 255, 0.94)',
      border: 'rgba(29, 53, 87, 0.12)',
      shadow: 'rgba(29, 53, 87, 0.09)',
      text: '#1d3557',
      textMuted: '#3b5c80',
      accent: '#e63946',
      accentHover: '#c82836',
      accentText: '#f1faee',
      secondary: 'rgba(69, 123, 157, 0.14)',
      secondaryText: '#1d3557',
      success: '#2a7f62',
      warning: '#c97a16',
      danger: '#e63946',
      heatmap0: 'rgba(29, 53, 87, 0.08)',
      heatmap1: 'rgba(168, 218, 220, 0.65)',
      heatmap2: 'rgba(69, 123, 157, 0.55)',
      heatmap3: 'rgba(69, 123, 157, 0.85)',
      heatmap4: '#e63946',
      accent2: '#457b9d',
      accentRgb: '230, 57, 70',
      btnPrimaryBg: 'linear-gradient(135deg, #e63946 0%, #c82836 100%)',
      btnPrimaryText: '#f1faee',
      ringStart: '#e63946',
      ringEnd: '#457b9d',
      sparkStroke: '#e63946',
      chipActiveText: '#9e1c27',
    };
  }

  if (isForest) {
    // Лесная Dark: Sunlit Clay #dda15e + Copperwood #bc6c25 + Olive Leaf #606c38
    return {
      bg: '#1e2912',
      bgAlt: 'rgba(40, 54, 24, 0.56)',
      surface: 'rgba(49, 66, 30, 0.58)',
      surfaceHover: 'rgba(61, 82, 38, 0.74)',
      headerBg: 'rgba(30, 41, 18, 0.78)',
      bevel: 'rgba(254, 250, 224, 0.14)',
      border: 'rgba(221, 161, 94, 0.18)',
      shadow: 'rgba(12, 18, 7, 0.50)',
      text: '#fefae0',
      textMuted: '#e2b980',
      accent: '#dda15e',
      accentHover: '#bc6c25',
      accentText: '#283618',
      secondary: 'rgba(96, 108, 56, 0.28)',
      secondaryText: '#fefae0',
      success: '#8ab152',
      warning: '#dda15e',
      danger: '#d95d39',
      heatmap0: 'rgba(254, 250, 224, 0.08)',
      heatmap1: 'rgba(96, 108, 56, 0.45)',
      heatmap2: 'rgba(188, 108, 37, 0.65)',
      heatmap3: 'rgba(221, 161, 94, 0.85)',
      heatmap4: '#fefae0',
      accent2: '#606c38',
      accentRgb: '221, 161, 94',
      btnPrimaryBg: 'linear-gradient(135deg, #dda15e 0%, #bc6c25 100%)',
      btnPrimaryText: '#283618',
      ringStart: '#dda15e',
      ringEnd: '#606c38',
      sparkStroke: '#dda15e',
      chipActiveText: '#fefae0',
    };
  }

  if (isAurora) {
    // Северное сияние Dark: Aurora Lavender #a78bfa + Aurora Teal #2dd4bf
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
      accent: '#a78bfa',
      accentHover: '#c4b5fd',
      accentText: '#090d1f',
      secondary: 'rgba(45, 212, 191, 0.16)',
      secondaryText: '#e2f1ff',
      success: '#2dd4bf',
      warning: '#f59e0b',
      danger: '#fb7185',
      heatmap0: 'rgba(226, 241, 255, 0.07)',
      heatmap1: 'rgba(167, 139, 250, 0.24)',
      heatmap2: 'rgba(167, 139, 250, 0.48)',
      heatmap3: 'rgba(45, 212, 191, 0.72)',
      heatmap4: '#a78bfa',
      accent2: '#2dd4bf',
      accentRgb: '167, 139, 250',
      btnPrimaryBg: 'linear-gradient(135deg, #a78bfa 0%, #2dd4bf 100%)',
      btnPrimaryText: '#090d1f',
      ringStart: '#a78bfa',
      ringEnd: '#2dd4bf',
      sparkStroke: '#a78bfa',
      chipActiveText: '#e2f1ff',
    };
  }

  // Зимняя (new-year) Dark: Punch Red #e63946 + Frosted Blue #a8dadc + Oxford Navy #1d3557
  return {
    bg: '#162944',
    bgAlt: 'rgba(29, 53, 87, 0.58)',
    surface: 'rgba(34, 61, 99, 0.58)',
    surfaceHover: 'rgba(43, 76, 122, 0.74)',
    headerBg: 'rgba(22, 41, 68, 0.78)',
    bevel: 'rgba(168, 218, 220, 0.16)',
    border: 'rgba(168, 218, 220, 0.18)',
    shadow: 'rgba(9, 18, 34, 0.50)',
    text: '#f1faee',
    textMuted: '#b5dce0',
    accent: '#e63946',
    accentHover: '#f04b57',
    accentText: '#f1faee',
    secondary: 'rgba(168, 218, 220, 0.16)',
    secondaryText: '#f1faee',
    success: '#52b788',
    warning: '#f4a261',
    danger: '#e63946',
    heatmap0: 'rgba(241, 250, 238, 0.08)',
    heatmap1: 'rgba(69, 123, 157, 0.40)',
    heatmap2: 'rgba(168, 218, 220, 0.55)',
    heatmap3: 'rgba(230, 57, 70, 0.72)',
    heatmap4: '#e63946',
    accent2: '#a8dadc',
    accentRgb: '230, 57, 70',
    btnPrimaryBg: 'linear-gradient(135deg, #e63946 0%, #c82836 100%)',
    btnPrimaryText: '#f1faee',
    ringStart: '#e63946',
    ringEnd: '#a8dadc',
    sparkStroke: '#e63946',
    chipActiveText: '#f1faee',
  };
}

export const ThemeProvider: React.FC<ThemeProviderProps> = ({
  themeId,
  colorScheme,
  children,
}) => {
  useEffect(() => {
    const tokens = getGlassThemeTokens(themeId, colorScheme);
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
    root.style.setProperty('--pf-accent-2', tokens.accent2);
    root.style.setProperty('--pf-accent-rgb', tokens.accentRgb);
    root.style.setProperty('--pf-accent-soft', `rgba(${tokens.accentRgb}, 0.14)`);
    root.style.setProperty('--pf-accent-border', `rgba(${tokens.accentRgb}, 0.46)`);
    root.style.setProperty('--pf-accent-glow', `rgba(${tokens.accentRgb}, 0.28)`);
    root.style.setProperty('--pf-btn-primary-bg', tokens.btnPrimaryBg);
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
    root.style.setProperty(
      '--pf-glass-chip-active-bg',
      `rgba(${tokens.accentRgb}, ${colorScheme === 'light' ? '0.14' : '0.22'})`,
    );
    root.style.setProperty(
      '--pf-glass-chip-active-border',
      `rgba(${tokens.accentRgb}, ${colorScheme === 'light' ? '0.46' : '0.56'})`,
    );
    root.style.setProperty('--pf-glass-chip-active-text', tokens.chipActiveText);
    root.style.colorScheme = colorScheme;

    root.dataset.theme = themeId;
    root.dataset.scheme = colorScheme;
  }, [themeId, colorScheme]);

  return <>{children}</>;
};
