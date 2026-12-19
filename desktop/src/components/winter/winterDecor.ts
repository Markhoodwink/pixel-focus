import { ThemeId } from '@pixel-focus/shared';

export function isWinterDecorActive(
  themeId: ThemeId,
  winterDecorEnabled?: boolean,
): boolean {
  return themeId === 'new-year' && winterDecorEnabled !== false;
}
