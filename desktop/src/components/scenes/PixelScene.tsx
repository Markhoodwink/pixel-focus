import React from 'react';
import { ColorScheme, ThemeId } from '@pixel-focus/shared';
import { useInterfaceStyle } from '../../theme/interfaceStyleContext';
import { AuroraScene } from './AuroraScene';
import { NewYearScene } from './NewYearScene';
import { SceneMascotConfig, SceneProps } from './sceneTypes';
import { TropicalForestScene } from './TropicalForestScene';

const SCENE_REGISTRY: Record<ThemeId, React.FC<SceneProps>> = {
  'new-year': NewYearScene,
  'tropical-forest': TropicalForestScene,
  'midnight-aurora': AuroraScene,
};

interface PixelSceneProps {
  themeId: ThemeId;
  colorScheme: ColorScheme;
  isActive: boolean;
  compact?: boolean;
  embedded?: boolean;
  mascot?: SceneMascotConfig;
}

export const PixelScene: React.FC<PixelSceneProps> = ({
  themeId,
  colorScheme,
  isActive,
  compact = false,
  embedded = false,
  mascot,
}) => {
  const interfaceStyle = useInterfaceStyle();
  const SceneComponent = SCENE_REGISTRY[themeId] ?? NewYearScene;
  const mascotLeftPercent =
    interfaceStyle === 'glass'
      ? '50%'
      : themeId === 'new-year'
        ? compact
          ? '52.2%'
          : '53.8%'
        : '50%';

  return (
    <div
      className={
        embedded
          ? 'relative h-full w-full overflow-hidden'
          : 'relative w-full overflow-hidden'
      }
    >
      <SceneComponent
        colorScheme={colorScheme}
        interfaceStyle={interfaceStyle}
        isActive={isActive}
        compact={compact}
        embedded={embedded}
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
          className={
            interfaceStyle === 'glass'
              ? 'glass-panel-active pointer-events-none absolute left-1/2 top-3 z-20 max-w-[85%] -translate-x-1/2 rounded-full px-4 py-1.5 text-center text-[13px] font-semibold leading-snug sm:text-[14px]'
              : 'pixel-panel pointer-events-none absolute left-1/2 top-2 z-20 max-w-[85%] -translate-x-1/2 px-3 py-1.5 text-center text-[13px] font-bold leading-snug sm:text-[14px]'
          }
          style={
            interfaceStyle === 'glass'
              ? { backgroundColor: 'var(--pf-glass-speech-bg)', color: 'var(--pf-text)' }
              : {
                  backgroundColor: 'var(--pf-surface)',
                  color: 'var(--pf-text)',
                }
          }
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
