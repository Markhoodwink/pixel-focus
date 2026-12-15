import React from 'react';
import { ColorScheme, ThemeId } from '@pixel-focus/shared';
import { NewYearScene } from './NewYearScene';
import { SceneMascotConfig, SceneProps } from './sceneTypes';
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
  mascot?: SceneMascotConfig;
}

export const PixelScene: React.FC<PixelSceneProps> = ({
  themeId,
  colorScheme,
  isActive,
  compact = false,
  mascot,
}) => {
  const SceneComponent = SCENE_REGISTRY[themeId] ?? NewYearScene;
  const mascotLeftPercent =
    themeId === 'new-year' ? (compact ? '52.2%' : '53.8%') : '50%';

  return (
    <div className="relative">
      <SceneComponent
        colorScheme={colorScheme}
        isActive={isActive}
        compact={compact}
        mascot={mascot}
      />

      {mascot?.onPoke ? (
        <button
          type="button"
          onClick={mascot.onPoke}
          aria-label={`Погладить или ткнуть маскота ${mascot.name}`}
          title={`Нажми на «${mascot.name}»`}
          className="absolute bottom-1 z-10 -translate-x-1/2 cursor-pointer border-0 bg-transparent focus:outline-none"
          style={{
            left: mascotLeftPercent,
            width: compact ? 44 : 84,
            height: compact ? 46 : 96,
          }}
        />
      ) : null}

      {mascot?.speechText && !compact ? (
        <div
          role="status"
          aria-live="polite"
          className="pixel-panel pointer-events-none absolute left-1/2 top-2 z-20 max-w-[85%] -translate-x-1/2 px-3 py-1.5 text-center text-[13px] font-bold leading-snug sm:text-[14px]"
          style={{
            backgroundColor: 'var(--pf-surface)',
            color: 'var(--pf-text)',
          }}
        >
          <span className="mr-1.5" style={{ color: 'var(--pf-accent)' }}>
            {mascot.name}:
          </span>
          <span>{mascot.speechText}</span>
        </div>
      ) : null}
    </div>
  );
};
