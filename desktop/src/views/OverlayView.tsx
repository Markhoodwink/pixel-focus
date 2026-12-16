import React, { useMemo } from 'react';
import {
  computeActiveElapsedSec,
  computeMascotProgress,
  computeRemainingSec,
  pickDistractionDialogue,
} from '@pixel-focus/shared';
import { FLAME_PALETTES } from '../components/mascot/flameTypes';
import { PixelFlameCanvas } from '../components/mascot/PixelFlameCanvas';
import { SmoothFlameCanvas } from '../components/mascot/SmoothFlameCanvas';
import { PixelIcon } from '../components/PixelIcons';
import { PixelBadge, PixelButton, PixelCard } from '../components/PixelUI';
import { usePixelFocus } from '../hooks/usePixelFocus';
import { useInterfaceStyle } from '../theme/interfaceStyleContext';
import { formatClock } from '../utils/formatters';

interface OverlayViewProps {
  controller: ReturnType<typeof usePixelFocus>;
}

function hashSeed(text: string): number {
  let acc = 0;
  for (let i = 0; i < text.length; i += 1) {
    acc = (acc * 31 + text.charCodeAt(i)) | 0;
  }
  return Math.abs(acc);
}

export const OverlayView: React.FC<OverlayViewProps> = ({ controller }) => {
  const isGlass = useInterfaceStyle() === 'glass';
  const { activeAlert, state } = controller.snapshot;
  const activeSession = state.activeSession;

  const modeName = activeAlert?.modeName ?? activeSession?.modeName ?? 'Фокус';
  const modeIcon = activeSession?.modeIcon ?? 'target';
  const targetLabel =
    activeAlert?.ruleLabel || activeAlert?.processName || 'Отвлекающее приложение';
  const snoozeMinutes = activeAlert?.snoozeMinutes ?? state.settings.snoozeMinutes;

  const displaySec = activeSession
    ? activeSession.timerKind === 'timer'
      ? (computeRemainingSec(activeSession, controller.nowMs) ?? 0)
      : computeActiveElapsedSec(activeSession, controller.nowMs)
    : 0;

  const isPreview = Boolean(activeAlert?.isPreview);
  const isBrowserTab = Boolean(activeAlert?.isBrowserTab);
  const mascotProgress = useMemo(
    () => computeMascotProgress(state, controller.nowMs),
    [state, controller.nowMs],
  );

  const sarcasticLine = useMemo(() => {
    const seed = hashSeed(
      `${activeAlert?.sessionId ?? ''}:${activeAlert?.ruleId ?? ''}:${activeAlert?.windowTitle ?? ''}`,
    );
    return pickDistractionDialogue(
      targetLabel,
      activeAlert?.processName ?? '',
      activeAlert?.windowTitle ?? '',
      seed,
    );
  }, [
    activeAlert?.sessionId,
    activeAlert?.ruleId,
    activeAlert?.windowTitle,
    activeAlert?.processName,
    targetLabel,
  ]);

  const flamePalette = FLAME_PALETTES[state.mascot.flameColor] ?? FLAME_PALETTES.classic;

  return (
    <div
      className="pf-overlay-veil flex h-full w-full select-none items-center justify-center p-4"
      onMouseDown={(e) => e.stopPropagation()}
      onWheel={(e) => e.stopPropagation()}
    >
      <PixelCard
        active={isGlass}
        className={`w-full overflow-hidden ${isGlass ? 'max-w-[520px] rounded-3xl' : 'max-w-[500px]'}`}
      >
        <div className="pixel-card-header flex flex-wrap items-center justify-between gap-2 px-5 py-3">
          <PixelBadge tone={isPreview ? 'accent' : 'warning'}>
            {isPreview ? 'Тест шторки' : 'Анти-отвлечение'}
          </PixelBadge>
          <PixelBadge tone="secondary">
            {activeAlert?.processName || targetLabel}
          </PixelBadge>
        </div>

        <div className="space-y-4 p-5">
          <div
            className={`flex items-center justify-between gap-3 px-4 py-2.5 ${
              isGlass ? 'rounded-2xl border' : 'border-2'
            }`}
            style={{
              borderColor: isGlass ? 'var(--pf-glass-border)' : 'var(--pf-border)',
              backgroundColor: isGlass ? 'var(--pf-glass-inset-bg)' : 'var(--pf-bg-alt)',
            }}
          >
            <div className="flex min-w-0 items-center gap-2">
              <PixelIcon id={modeIcon} size={18} />
              <span className="truncate text-[15px] font-bold">{modeName}</span>
            </div>
            <span className="font-digits shrink-0 text-[16px]" aria-label="Таймер фокуса">
              {formatClock(displaySec)}
            </span>
          </div>

          <div
            className={`flex items-center gap-3.5 p-3.5 ${
              isGlass ? 'rounded-2xl border' : 'border-2'
            }`}
            style={{
              borderColor: isGlass ? 'rgba(255, 107, 0, 0.34)' : 'var(--pf-border)',
              backgroundColor: isGlass ? 'rgba(255, 107, 0, 0.08)' : 'var(--pf-bg-alt)',
              boxShadow: isGlass ? '0 0 28px rgba(255, 107, 0, 0.14)' : undefined,
            }}
          >
            <div
              className={`shrink-0 overflow-hidden ${
                isGlass ? 'rounded-full border' : 'border-2'
              }`}
              style={{
                borderColor: isGlass ? 'rgba(255, 158, 0, 0.44)' : 'var(--pf-border)',
                background: `radial-gradient(circle at 50% 60%, ${flamePalette.showcaseTint}, ${
                  isGlass ? 'var(--pf-glass-portrait-base, #141934)' : '#141934'
                } 76%)`,
                boxShadow: isGlass
                  ? `0 0 34px ${flamePalette.glow}, 0 0 18px rgba(255, 77, 109, 0.25)`
                  : undefined,
              }}
            >
              {isGlass ? (
                <SmoothFlameCanvas
                  stageId={mascotProgress.stage.id}
                  heatTier={mascotProgress.heatTier.id}
                  flameColor={state.mascot.flameColor}
                  accessory={state.mascot.accessory}
                  mood={isPreview ? 'shivering' : 'glaring'}
                  width={104}
                  height={104}
                  ariaLabel={`Маскот ${state.mascot.name} недоволен отвлечением`}
                />
              ) : (
                <PixelFlameCanvas
                  stageId={mascotProgress.stage.id}
                  heatTier={mascotProgress.heatTier.id}
                  flameColor={state.mascot.flameColor}
                  accessory={state.mascot.accessory}
                  mood={isPreview ? 'shivering' : 'glaring'}
                  width={96}
                  height={96}
                  scale={3}
                  ariaLabel={`Маскот ${state.mascot.name} недоволен отвлечением`}
                />
              )}
            </div>

            <div className="min-w-0 flex-1 space-y-1">
              <div className="text-[13px] font-bold" style={{ color: 'var(--pf-accent)' }}>
                {state.mascot.name} ворчит:
              </div>
              <p className="text-[15px] font-semibold leading-snug">{sarcasticLine}</p>
            </div>
          </div>

          <div className="space-y-1">
            <h2 className="text-[17px] font-bold leading-snug">
              Идёт режим «{modeName}» — отвлечение: {targetLabel}
            </h2>
            <p
              className="truncate text-[14px] leading-relaxed"
              style={{ color: 'var(--pf-text-muted)' }}
            >
              {activeAlert?.windowTitle ||
                'Вернитесь к задаче, чтобы сохранить чистую фокус-серию.'}
            </p>
          </div>

          {isPreview ? (
            <div className="flex justify-end">
              <PixelButton
                size="md"
                variant="primary"
                className="w-full text-[15px]"
                onClick={() => void controller.windowAction('hide-overlay')}
              >
                Закрыть проверку
              </PixelButton>
            </div>
          ) : isBrowserTab ? (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <PixelButton
                size="md"
                variant="primary"
                className="w-full text-[15px]"
                onClick={() => void controller.resolveDistraction('resisted', 'close-tab')}
              >
                Закрыть вкладку
              </PixelButton>
              <PixelButton
                size="md"
                variant="secondary"
                className="w-full text-[15px]"
                onClick={() => void controller.resolveDistraction('resisted', 'minimize')}
              >
                Свернуть браузер
              </PixelButton>
              <PixelButton
                size="md"
                variant="secondary"
                className="w-full text-[15px]"
                onClick={() => void controller.resolveDistraction('snoozed')}
              >
                Ещё {snoozeMinutes} мин
              </PixelButton>
              <PixelButton
                size="md"
                variant="danger"
                className="w-full text-[15px]"
                onClick={() => void controller.resolveDistraction('broken')}
              >
                Завершить фокус
              </PixelButton>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              <PixelButton
                size="md"
                variant="primary"
                className="w-full text-[15px]"
                onClick={() => void controller.resolveDistraction('resisted', 'minimize')}
              >
                Свернуть окно
              </PixelButton>
              <PixelButton
                size="md"
                variant="secondary"
                className="w-full text-[15px]"
                onClick={() => void controller.resolveDistraction('snoozed')}
              >
                Ещё {snoozeMinutes} мин
              </PixelButton>
              <PixelButton
                size="md"
                variant="danger"
                className="w-full text-[15px]"
                onClick={() => void controller.resolveDistraction('broken')}
              >
                Завершить фокус
              </PixelButton>
            </div>
          )}
        </div>
      </PixelCard>
    </div>
  );
};
