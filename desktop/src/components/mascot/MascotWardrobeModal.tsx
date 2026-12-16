import React, { useEffect, useState } from 'react';
import {
  MASCOT_ACCESSORIES,
  MASCOT_FLAME_COLORS,
  MASCOT_STAGES,
  MascotAccessory,
  MascotFlameColor,
  MascotProgressSummary,
  MascotState,
} from '@pixel-focus/shared';
import { useInterfaceStyle } from '../../theme/interfaceStyleContext';
import { PixelBadge, PixelButton, PixelModal } from '../PixelUI';
import { FLAME_PALETTES, MascotMood } from './flameTypes';
import { PixelFlameCanvas } from './PixelFlameCanvas';
import { SmoothFlameCanvas } from './SmoothFlameCanvas';

interface MascotWardrobeModalProps {
  open: boolean;
  mascot: MascotState;
  progress: MascotProgressSummary;
  mood: MascotMood;
  onClose: () => void;
  onRename: (name: string) => Promise<void>;
  onCustomize: (patch: {
    flameColor?: MascotFlameColor;
    accessory?: MascotAccessory;
  }) => Promise<void>;
}

export const MascotWardrobeModal: React.FC<MascotWardrobeModalProps> = ({
  open,
  mascot,
  progress,
  mood,
  onClose,
  onRename,
  onCustomize,
}) => {
  const interfaceStyle = useInterfaceStyle();
  const isGlass = interfaceStyle === 'glass';
  const [nameDraft, setNameDraft] = useState(mascot.name);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    if (open) {
      setNameDraft(mascot.name);
      setSavedNotice(false);
    }
  }, [open, mascot.name]);

  const handleRenameSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = nameDraft.trim();
    if (!trimmed) return;
    await onRename(trimmed);
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 1800);
  };

  return (
    <PixelModal
      open={open}
      title={`Гардероб Огонька — ${mascot.name}`}
      onClose={onClose}
    >
      <div className="space-y-4">
        <div
          className={`flex items-center gap-3 p-3 ${
            isGlass ? 'rounded-2xl border' : 'border-2'
          }`}
          style={{
            borderColor: isGlass ? 'var(--pf-glass-border)' : 'var(--pf-border)',
            backgroundColor: isGlass ? 'var(--pf-glass-inset-bg)' : 'var(--pf-bg-alt)',
          }}
        >
          <div
            className={`shrink-0 overflow-hidden ${
              isGlass ? 'rounded-full border' : 'border-2'
            }`}
            style={{
              borderColor: isGlass ? 'var(--pf-glass-border)' : 'var(--pf-border)',
              background: `radial-gradient(circle at 50% 60%, ${
                FLAME_PALETTES[mascot.flameColor]?.showcaseTint ?? FLAME_PALETTES.classic.showcaseTint
              }, ${isGlass ? 'var(--pf-glass-portrait-base, #141934)' : '#141934'} 76%)`,
            }}
          >
            {isGlass ? (
              <SmoothFlameCanvas
                stageId={progress.stage.id}
                heatTier={progress.heatTier.id}
                flameColor={mascot.flameColor}
                accessory={mascot.accessory}
                mood={mood === 'paused' ? 'idle' : mood}
                width={84}
                height={84}
              />
            ) : (
              <PixelFlameCanvas
                stageId={progress.stage.id}
                heatTier={progress.heatTier.id}
                flameColor={mascot.flameColor}
                accessory={mascot.accessory}
                mood={mood === 'paused' ? 'idle' : mood}
                width={84}
                height={84}
                scale={3}
              />
            )}
          </div>
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[17px] font-bold">{mascot.name}</span>
              <PixelBadge tone="secondary">{progress.stage.label}</PixelBadge>
            </div>
            <p className="text-[13px] leading-snug" style={{ color: 'var(--pf-text-muted)' }}>
              {progress.stage.description}
            </p>
            <div className="text-[13px] font-bold" style={{ color: 'var(--pf-text-muted)' }}>
              Угощений: {mascot.treats} · Покормлен раз: {mascot.totalFeeds} · {progress.effectiveXp} XP
            </div>
          </div>
        </div>

        <form onSubmit={(e) => void handleRenameSubmit(e)} className="space-y-1.5">
          <label
            htmlFor="mascot-name-input"
            className="block text-[14px] font-bold"
          >
            Имя маскота
          </label>
          <div className="flex gap-2">
            <input
              id="mascot-name-input"
              type="text"
              maxLength={24}
              value={nameDraft}
              onChange={(e) => setNameDraft(e.target.value)}
              placeholder="Искорка"
              className="pixel-input min-w-0 flex-1 px-2.5 py-1.5 text-[14px] font-bold"
            />
            <PixelButton type="submit" size="sm" variant="primary">
              Сохранить имя
            </PixelButton>
          </div>
          {savedNotice ? (
            <div className="text-[13px] font-bold" style={{ color: 'var(--pf-success)' }}>
              Имя обновлено!
            </div>
          ) : null}
        </form>

        <div>
          <div className="mb-2 text-[15px] font-bold">Цвет пламени</div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {MASCOT_FLAME_COLORS.map((item) => {
              const unlocked = progress.unlocks.colors[item.id];
              const selected = mascot.flameColor === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  disabled={!unlocked}
                  onClick={() => void onCustomize({ flameColor: item.id })}
                  className={`${
                    isGlass ? 'pf-glass-btn rounded-xl' : 'pixel-btn'
                  } flex flex-col items-start gap-1 p-2.5 text-left`}
                  style={
                    isGlass
                      ? {
                          background: selected
                            ? 'var(--pf-glass-chip-active-bg)'
                            : 'var(--pf-glass-inset-bg)',
                          borderColor: selected
                            ? 'var(--pf-glass-chip-active-border)'
                            : 'var(--pf-glass-border)',
                          color: 'var(--pf-text)',
                        }
                      : {
                          backgroundColor: selected
                            ? 'var(--pf-header-bg)'
                            : 'var(--pf-surface)',
                          color: 'var(--pf-text)',
                        }
                  }
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <span className="text-[14px] font-bold">{item.label}</span>
                    <div className="flex gap-1">
                      {item.swatches.map((hex) => (
                        <span
                          key={hex}
                          className={`inline-block h-3 w-3 border ${isGlass ? 'rounded-full' : ''}`}
                          style={{ borderColor: 'var(--pf-border)', backgroundColor: hex }}
                        />
                      ))}
                    </div>
                  </div>
                  <span
                    className="text-[12px] leading-snug"
                    style={{ color: 'var(--pf-text-muted)' }}
                  >
                    {selected
                      ? 'Выбран сейчас'
                      : unlocked
                        ? 'Открыт'
                        : `Открывается: ${item.requirement}`}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <div className="mb-2 text-[15px] font-bold">Аксессуары</div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {MASCOT_ACCESSORIES.map((item) => {
              const unlocked = progress.unlocks.accessories[item.id];
              const selected = mascot.accessory === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  disabled={!unlocked}
                  onClick={() => void onCustomize({ accessory: item.id })}
                  className={`${
                    isGlass ? 'pf-glass-btn rounded-xl' : 'pixel-btn'
                  } flex flex-col items-start gap-1 p-2.5 text-left`}
                  style={
                    isGlass
                      ? {
                          background: selected
                            ? 'var(--pf-glass-chip-active-bg)'
                            : 'var(--pf-glass-inset-bg)',
                          borderColor: selected
                            ? 'var(--pf-glass-chip-active-border)'
                            : 'var(--pf-glass-border)',
                          color: 'var(--pf-text)',
                        }
                      : {
                          backgroundColor: selected
                            ? 'var(--pf-header-bg)'
                            : 'var(--pf-surface)',
                          color: 'var(--pf-text)',
                        }
                  }
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <span className="text-[14px] font-bold">{item.label}</span>
                    {selected ? <PixelBadge tone="accent">Надето</PixelBadge> : null}
                  </div>
                  <span
                    className="text-[12px] leading-snug"
                    style={{ color: 'var(--pf-text-muted)' }}
                  >
                    {unlocked ? 'Доступно' : `Открывается: ${item.requirement}`}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div
          className={`${isGlass ? 'border-t' : 'border-t-2'} pt-3`}
          style={{ borderColor: 'var(--pf-border)' }}
        >
          <div className="mb-1.5 text-[14px] font-bold">Ступени эволюции</div>
          <div className="flex flex-wrap gap-1.5">
            {MASCOT_STAGES.map((stage, idx) => {
              const reached = idx <= progress.stageIndex;
              return (
                <PixelBadge
                  key={stage.id}
                  tone={
                    idx === progress.stageIndex
                      ? 'accent'
                      : reached
                        ? 'success'
                        : 'neutral'
                  }
                >
                  {stage.label} ({stage.minHours}ч)
                </PixelBadge>
              );
            })}
          </div>
        </div>
      </div>
    </PixelModal>
  );
};
