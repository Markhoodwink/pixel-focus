import React from 'react';
import {
  CustomCycleConfig,
  getStudyProtocolPreset,
  MAX_CYCLE_GOAL_LENGTH,
  normalizeCustomCycleConfig,
  STUDY_PROTOCOL_PRESETS,
  StudyProtocolId,
} from '@pixel-focus/shared';

interface StudyProtocolPickerProps {
  protocol: StudyProtocolId;
  customCycle: CustomCycleConfig;
  cycleGoal?: string;
  onChangeProtocol: (protocol: StudyProtocolId) => void;
  onChangeCustomCycle: (config: CustomCycleConfig) => void;
  onChangeCycleGoal?: (goal: string) => void;
  showGoalInput?: boolean;
  compact?: boolean;
}

export const StudyProtocolPicker: React.FC<StudyProtocolPickerProps> = ({
  protocol,
  customCycle,
  cycleGoal = '',
  onChangeProtocol,
  onChangeCustomCycle,
  onChangeCycleGoal,
  showGoalInput = true,
  compact = false,
}) => {
  const activePreset = getStudyProtocolPreset(protocol);
  const safeCustom = normalizeCustomCycleConfig(customCycle);

  const updateCustomField = (field: keyof CustomCycleConfig, rawValue: number) => {
    const next = normalizeCustomCycleConfig({
      ...safeCustom,
      [field]: Number.isFinite(rawValue) ? rawValue : safeCustom[field],
    });
    onChangeCustomCycle(next);
  };

  return (
    <div className={compact ? 'space-y-2' : 'space-y-2.5'}>
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Учебный протокол">
        {STUDY_PROTOCOL_PRESETS.map((preset) => {
          const selected = preset.id === protocol;
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => onChangeProtocol(preset.id)}
              title={preset.name}
              className={`pf-glass-btn rounded-[8px] font-medium ${
                compact ? 'h-7 px-2 text-[11px]' : 'h-8 px-2.5 text-[12px]'
              }`}
              style={{
                backgroundColor: selected ? 'var(--pf-surface-raised)' : 'transparent',
                borderColor: selected ? 'var(--pf-accent)' : 'var(--pf-hairline)',
                color: selected ? 'var(--pf-text)' : 'var(--pf-text-muted)',
              }}
            >
              {preset.shortLabel}
            </button>
          );
        })}
      </div>

      {!compact ? (
        <div className="text-[12px] leading-snug" style={{ color: 'var(--pf-text-muted)' }}>
          {activePreset.hint}
        </div>
      ) : null}

      {protocol === 'custom_cycle' ? (
        <div
          className={`grid grid-cols-2 gap-2 rounded-[10px] border ${compact ? 'p-2' : 'grid-cols-4 p-3'}`}
          style={{
            backgroundColor: 'var(--pf-bg)',
            borderColor: 'var(--pf-hairline)',
          }}
        >
          <label className="flex flex-col gap-1 text-[11px] font-medium" style={{ color: 'var(--pf-text-muted)' }}>
            <span>Фокус (м)</span>
            <input
              type="number"
              min={1}
              max={240}
              aria-label="Минуты фокуса"
              value={safeCustom.focusMin}
              onChange={(e) => updateCustomField('focusMin', Number(e.target.value))}
              className="glass-input h-8 px-2 text-center text-[13px] font-medium tabular-nums"
            />
          </label>
          <label className="flex flex-col gap-1 text-[11px] font-medium" style={{ color: 'var(--pf-text-muted)' }}>
            <span>Короткий (м)</span>
            <input
              type="number"
              min={1}
              max={60}
              aria-label="Минуты короткого перерыва"
              value={safeCustom.shortBreakMin}
              onChange={(e) => updateCustomField('shortBreakMin', Number(e.target.value))}
              className="glass-input h-8 px-2 text-center text-[13px] font-medium tabular-nums"
            />
          </label>
          <label className="flex flex-col gap-1 text-[11px] font-medium" style={{ color: 'var(--pf-text-muted)' }}>
            <span>Длинный (м)</span>
            <input
              type="number"
              min={1}
              max={90}
              aria-label="Минуты длинного перерыва"
              value={safeCustom.longBreakMin}
              onChange={(e) => updateCustomField('longBreakMin', Number(e.target.value))}
              className="glass-input h-8 px-2 text-center text-[13px] font-medium tabular-nums"
            />
          </label>
          <label className="flex flex-col gap-1 text-[11px] font-medium" style={{ color: 'var(--pf-text-muted)' }}>
            <span>Раундов</span>
            <input
              type="number"
              min={1}
              max={12}
              aria-label="Раундов до длинного перерыва"
              value={safeCustom.roundsBeforeLongBreak}
              onChange={(e) => updateCustomField('roundsBeforeLongBreak', Number(e.target.value))}
              className="glass-input h-8 px-2 text-center text-[13px] font-medium tabular-nums"
            />
          </label>
        </div>
      ) : null}

      {showGoalInput && onChangeCycleGoal ? (
        <input
          type="text"
          maxLength={MAX_CYCLE_GOAL_LENGTH}
          value={cycleGoal}
          onChange={(e) => onChangeCycleGoal(e.target.value)}
          placeholder="Цель цикла (необязательно)"
          aria-label="Цель цикла (необязательно)"
          className="glass-input h-9 w-full px-3 text-[13px]"
        />
      ) : null}
    </div>
  );
};
