import React from 'react';
import { MascotProgressSummary, MascotState } from '@pixel-focus/shared';
import { useInterfaceStyle } from '../../theme/interfaceStyleContext';
import { PixelBadge, PixelButton, PixelCard } from '../PixelUI';
import { FLAME_PALETTES, MascotMicroScene, MascotMood } from './flameTypes';
import { PixelFlameCanvas } from './PixelFlameCanvas';
import { SmoothFlameCanvas } from './SmoothFlameCanvas';

interface MascotPanelProps {
  mascot: MascotState;
  progress: MascotProgressSummary;
  mood: MascotMood;
  microScene: MascotMicroScene;
  isFocusing: boolean;
  speechText: string | null;
  onPoke: () => void;
  onFeed: () => void;
  onOpenWardrobe: () => void;
}

export const MascotPanel: React.FC<MascotPanelProps> = ({
  mascot,
  progress,
  mood,
  microScene,
  isFocusing,
  speechText,
  onPoke,
  onFeed,
  onOpenWardrobe,
}) => {
  const interfaceStyle = useInterfaceStyle();
  const isGlass = interfaceStyle === 'glass';

  const nextStageLabel = progress.nextStage
    ? `До «${progress.nextStage.label}» (${progress.nextStageHours} ч)`
    : 'Максимальная ступень';

  const palette = FLAME_PALETTES[mascot.flameColor] ?? FLAME_PALETTES.classic;
  const showcaseTint = palette.showcaseTint;

  if (isGlass) {
    return (
      <PixelCard active={isFocusing} className="p-4 sm:p-5">
        <div className="flex flex-col gap-4">
          <div className="flex items-center gap-3.5">
            <div
              className="relative flex h-[84px] w-[84px] shrink-0 items-center justify-center rounded-full"
              style={{
                background: `radial-gradient(circle at 50% 58%, ${showcaseTint} 0%, var(--pf-glass-portrait-base, #141934) 76%)`,
                border: '1px solid var(--pf-glass-border)',
                boxShadow: `0 0 28px ${palette.glow}`,
              }}
            >
              <SmoothFlameCanvas
                stageId={progress.stage.id}
                heatTier={progress.heatTier.id}
                flameColor={mascot.flameColor}
                accessory={mascot.accessory}
                mood={mood}
                microScene={microScene}
                width={78}
                height={78}
                onClick={onPoke}
                ariaLabel={`Огонёк ${mascot.name}`}
              />
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="truncate text-[17px] font-bold leading-snug">
                  {mascot.name}
                </span>
                <PixelBadge tone="secondary">{progress.stage.label}</PixelBadge>
                {isFocusing ? (
                  <PixelBadge tone="accent">{progress.heatTier.label}</PixelBadge>
                ) : null}
              </div>

              <div className="mt-2 flex items-center gap-2.5">
                <div
                  className="h-2 flex-1 overflow-hidden rounded-full"
                  style={{
                    backgroundColor: 'rgba(255, 255, 255, 0.08)',
                    border: '1px solid rgba(255, 255, 255, 0.08)',
                  }}
                >
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${progress.stageProgressPercent}%`,
                      background: 'linear-gradient(90deg, #ff9e00 0%, #ff6b00 100%)',
                      boxShadow: '0 0 12px rgba(255, 158, 0, 0.5)',
                    }}
                  />
                </div>
                <span
                  className="shrink-0 text-[12px] font-semibold"
                  style={{ color: 'var(--pf-text-muted)' }}
                >
                  {progress.effectiveXp} XP
                </span>
              </div>

              <div
                className="mt-1.5 truncate text-[12px]"
                style={{ color: 'var(--pf-text-muted)' }}
              >
                {speechText ? `«${speechText}»` : nextStageLabel}
              </div>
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
  }

  return (
    <PixelCard alt className="p-3 sm:p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <div
            className="shrink-0 overflow-hidden border-2"
            style={{
              borderColor: 'var(--pf-border)',
              background: `radial-gradient(circle at 50% 60%, ${showcaseTint}, #181424 76%)`,
            }}
          >
            <PixelFlameCanvas
              stageId={progress.stage.id}
              heatTier={progress.heatTier.id}
              flameColor={mascot.flameColor}
              accessory={mascot.accessory}
              mood={mood}
              microScene={microScene}
              width={80}
              height={80}
              scale={3}
              onClick={onPoke}
              ariaLabel={`Огонёк ${mascot.name}`}
            />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="truncate text-[17px] font-bold leading-snug">
                {mascot.name}
              </span>
              <PixelBadge tone="secondary">{progress.stage.label}</PixelBadge>
              {isFocusing ? (
                <PixelBadge tone="accent">{progress.heatTier.label}</PixelBadge>
              ) : null}
            </div>

            <div className="mt-1.5 flex items-center gap-2">
              <div
                className="h-2.5 flex-1 overflow-hidden border"
                style={{
                  borderColor: 'var(--pf-border)',
                  backgroundColor: 'var(--pf-surface)',
                }}
              >
                <div
                  className="h-full"
                  style={{
                    width: `${progress.stageProgressPercent}%`,
                    backgroundColor: 'var(--pf-accent)',
                  }}
                />
              </div>
              <span
                className="shrink-0 text-[12px] font-bold"
                style={{ color: 'var(--pf-text-muted)' }}
              >
                {progress.effectiveXp} XP
              </span>
            </div>

            <div
              className="mt-1 truncate text-[12px]"
              style={{ color: 'var(--pf-text-muted)' }}
            >
              {speechText ? `«${speechText}»` : nextStageLabel}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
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
