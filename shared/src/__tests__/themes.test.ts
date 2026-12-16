import { describe, expect, it } from 'vitest';
import {
  getContrastRatio,
  getThemeTokens,
  THEME_LIST,
  THEME_REGISTRY,
} from '../index.js';

describe('theme registry & contrast', () => {
  it('provides new-year, tropical-forest, and midnight-aurora themes with exact palette swatches', () => {
    expect(THEME_LIST.map((t) => t.id)).toEqual([
      'new-year',
      'tropical-forest',
      'midnight-aurora',
    ]);
    expect(THEME_REGISTRY['new-year'].swatches).toEqual([
      '#e63946',
      '#f1faee',
      '#a8dadc',
      '#457b9d',
      '#1d3557',
    ]);
    expect(THEME_REGISTRY['tropical-forest'].swatches).toEqual([
      '#606c38',
      '#283618',
      '#fefae0',
      '#dda15e',
      '#bc6c25',
    ]);
    expect(THEME_REGISTRY['midnight-aurora'].swatches).toEqual([
      '#090d1f',
      '#7c3aed',
      '#a78bfa',
      '#2dd4bf',
      '#e2f1ff',
    ]);
  });

  it('uses signature accents without stray orange/amber across all themes in light & dark schemes', () => {
    expect(getThemeTokens('new-year', 'light').accent).toBe('#e63946');
    expect(getThemeTokens('new-year', 'dark').accent).toBe('#e63946');
    expect(getThemeTokens('tropical-forest', 'light').accent).toBe('#bc6c25');
    expect(getThemeTokens('tropical-forest', 'dark').accent).toBe('#dda15e');
    expect(getThemeTokens('midnight-aurora', 'light').accent).toBe('#7c3aed');
    expect(getThemeTokens('midnight-aurora', 'dark').accent).toBe('#a78bfa');
  });

  it('maintains readable contrast (>= 4.5) for primary text on bg and surface in light & dark schemes', () => {
    for (const theme of THEME_LIST) {
      for (const scheme of ['light', 'dark'] as const) {
        const tokens = getThemeTokens(theme.id, scheme);
        const bgContrast = getContrastRatio(tokens.text, tokens.bg);
        const surfaceContrast = getContrastRatio(tokens.text, tokens.surface);
        expect(bgContrast).toBeGreaterThanOrEqual(4.5);
        expect(surfaceContrast).toBeGreaterThanOrEqual(4.5);
      }
    }
  });
});
