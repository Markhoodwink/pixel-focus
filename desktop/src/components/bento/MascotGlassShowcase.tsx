import React from 'react';
import {
  ColorScheme,
  MascotProgressSummary,
  MascotState,
  ThemeId,
} from '@pixel-focus/shared';
import { PixelBadge, PixelButton, PixelCard } from '../PixelUI';
import { MascotMicroScene, MascotMood } from '../mascot/flameTypes';
import { SmoothAuroraScene } from '../scenes/SmoothAuroraScene';
import { SmoothNewYearScene } from '../scenes/SmoothNewYearScene';
import { SmoothTropicalForestScene } from '../scenes/SmoothTropicalForestScene';

interface MascotGlassShowcaseProps {
  themeId: ThemeId;
  colorScheme: ColorScheme;
  mascot: MascotState;
  progress: MascotProgressSummary;
  mood: MascotMood;
  microScene: MascotMicroScene;
  isFocusing: boolean;
  speechText: string | null;
  pokeTick: number;
  onPoke: () => void;
  onFeed: () => void;
  onOpenWardrobe: () => void;
  compact?: boolean;
}

export const MascotGlassShowcase: React.FC<MascotGlassShowcaseProps> = ({
  themeId,
  colorScheme,
  mascot,
  progress,
  mood,
  microScene,
  isFocusing,
  speechText,
  pokeTick,
  onPoke,
  onFeed,
  onOpenWardrobe,
  compact = false,
}) => {
  const nextStageLabel = progress.nextStage
    ? `До «${progress.nextStage.label}» (${progress.nextStageHours} ч)`
    : 'Максимальная ступень';

  const sceneConfig = {
    name: mascot.name,
    stageId: progress.stage.id,
    heatTier: progress.heatTier.id,
    flameColor: mascot.flameColor,
    accessory: mascot.accessory,
    mood,
    microScene,
    speechText,
    pokeTick,
    onPoke,
  };

  const terrariumHeightPx = compact ? 156 : 210;

  return (
    <PixelCard active={isFocusing} className="flex flex-col gap-3 p-3.5 sm:p-4">
      {/* Framed Living Glass Terrarium */}
      <div
        className="relative overflow-hidden rounded-2xl border"
        style={{
          height: `${terrariumHeightPx}px`,
          minHeight: `${terrariumHeightPx}px`,
          maxHeight: `${terrariumHeightPx}px`,
          borderColor: isFocusing ? 'rgba(255, 158, 0, 0.34)' : 'var(--pf-glass-border)',
          boxShadow:
            'inset 0 1px 0 rgba(255, 255, 255, 0.22), inset 0 -18px 28px rgba(0, 0, 0, 0.28)',
        }}
      >
        {themeId === 'tropical-forest' ? (
          <SmoothTropicalForestScene
            colorScheme={colorScheme}
            isActive={isFocusing}
            compact={compact}
            embedded
            mascot={sceneConfig}
          />
        ) : themeId === 'midnight-aurora' ? (
          <SmoothAuroraScene
            colorScheme={colorScheme}
            isActive={isFocusing}
            compact={compact}
            embedded
            mascot={sceneConfig}
          />
        ) : (
          <SmoothNewYearScene
            colorScheme={colorScheme}
            isActive={isFocusing}
            compact={compact}
            embedded
            mascot={sceneConfig}
          />
        )}

        {/* Specular glass rim & subtle edge vignette */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-2xl"
          style={{
            boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.24), inset 0 0 26px rgba(0, 0, 0, 0.22)',
          }}
        />

        {/* Interactive poke target centered on unclipped Искорка */}
        <button
          type="button"
          onClick={onPoke}
          aria-label={`Огонёк ${mascot.name}`}
          title={`Нажми на «${mascot.name}»`}
          className="absolute inset-0 z-10 cursor-pointer border-0 bg-transparent focus:outline-none"
        />

        {/* Live sarcastic speech bubble */}
        {speechText ? (
          <div
            role="status"
            aria-live="polite"
            className="pointer-events-none absolute left-1/2 top-2.5 z-20 max-w-[90%] -translate-x-1/2 rounded-full border px-3.5 py-1 text-center text-[12px] font-semibold leading-snug shadow-lg backdrop-blur-md"
            style={{
              background: 'var(--pf-glass-speech-bg)',
              borderColor: 'rgba(255, 158, 0, 0.42)',
              color: 'var(--pf-text)',
            }}
          >
            <span className="mr-1 font-bold" style={{ color: 'var(--pf-accent)' }}>
              {mascot.name}:
            </span>
            <span>{speechText}</span>
          </div>
        ) : null}
      </div>

      {/* Integrated Mascot Status & Controls */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-1.5">
          <div className="flex min-w-0 items-center gap-1.5">
            <span className="truncate text-[16px] font-bold leading-snug">{mascot.name}</span>
            <PixelBadge tone="secondary">{progress.stage.label}</PixelBadge>
          </div>
          {isFocusing ? (
            <PixelBadge tone="accent">{progress.heatTier.label}</PixelBadge>
          ) : (
            <span className="text-[12px] font-semibold tabular-nums" style={{ color: 'var(--pf-text-muted)' }}>
              {progress.effectiveXp} XP
            </span>
          )}
        </div>

        <div className="space-y-1">
          <div
            className="h-2 w-full overflow-hidden rounded-full border"
            style={{
              backgroundColor: 'var(--pf-glass-inset-bg)',
              borderColor: 'var(--pf-glass-border)',
            }}
          >
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{
                width: `${progress.stageProgressPercent}%`,
                background:
                  'linear-gradient(90deg, var(--pf-ring-start, #fbbf24) 0%, var(--pf-ring-end, #ff6b00) 100%)',
                boxShadow: '0 0 12px rgba(255, 158, 0, 0.35)',
              }}
            />
          </div>
          <div className="flex items-center justify-between gap-2 text-[12px]" style={{ color: 'var(--pf-text-muted)' }}>
            <span className="truncate">{nextStageLabel}</span>
            {isFocusing ? (
              <span className="shrink-0 font-semibold tabular-nums">{progress.effectiveXp} XP</span>
            ) : null}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <PixelButton
            size="sm"
            variant={mascot.treats > 0 ? 'primary' : 'neutral'}
            disabled={mascot.treats < 1}
            title={
              mascot.treats > 0
                ? 'Угостить Огонька зефиркой (+15 XP)'
                : 'Завершите сессию от 15 мин или отбейте 5 отвлечений подряд'
            }
            onClick={onFeed}
          >
            Покормить ({mascot.treats})
          </PixelButton>
          <PixelButton size="sm" variant="secondary" onClick={onOpenWardrobe}>
            Гардероб
          </PixelButton>
        </div>
      </div>
    </PixelCard>
  );
};
