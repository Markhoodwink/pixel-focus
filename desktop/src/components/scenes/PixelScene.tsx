import React from 'react';
import { ColorScheme, ThemeId } from '@pixel-focus/shared';
import { NewYearScene, SceneProps } from './NewYearScene';
import { TropicalForestScene } from './TropicalForestScene';

const SCENE_REGISTRY: Record<ThemeId, React.FC<SceneProps>> = {
  'new-year': NewYearScene,
  'tropical-forest': TropicalForestScene,
};

interface PixelSceneProps {
  themeId: ThemeId;
  colorScheme: ColorScheme;
  isActive: boolean;
  compact?: boolean;
}

export const PixelScene: React.FC<PixelSceneProps> = ({
  themeId,
  colorScheme,
  isActive,
  compact = false,
}) => {
  const SceneComponent = SCENE_REGISTRY[themeId] ?? NewYearScene;
  return (
    <SceneComponent
      colorScheme={colorScheme}
      isActive={isActive}
      compact={compact}
    />
  );
};
