import React, { useEffect, useState } from 'react';
import {
  CustomCycleConfig,
  DEFAULT_CUSTOM_CYCLE,
  FOCUS_ICON_CATALOG,
  FocusIconId,
  FocusMode,
  getStudyProtocolPreset,
  normalizeCustomCycleConfig,
  resolveCycleConfig,
  resolveProtocolFromMode,
  StudyProtocolId,
  TimerKind,
} from '@pixel-focus/shared';
import { FocusIcon } from './Icons';
import { PixelButton, PixelModal } from './PixelUI';
import { StudyProtocolPicker } from './StudyProtocolPicker';

interface ModeFormModalProps {
  open: boolean;
  editingMode: FocusMode | null;
  onClose: () => void;
  onSave: (data: {
    name: string;
    icon: FocusIconId;
    defaultTimerKind: TimerKind;
    defaultDurationMinutes: number;
    defaultProtocol?: StudyProtocolId;
    customCycle?: CustomCycleConfig;
  }) => Promise<void> | void;
}

export const ModeFormModal: React.FC<ModeFormModalProps> = ({
  open,
  editingMode,
  onClose,
  onSave,
}) => {
  const [name, setName] = useState('');
  const [icon, setIcon] = useState<FocusIconId>('book');
  const [protocol, setProtocol] = useState<StudyProtocolId>('pomodoro_25_5');
  const [customCycle, setCustomCycle] = useState<CustomCycleConfig>({ ...DEFAULT_CUSTOM_CYCLE });
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    if (editingMode) {
      setName(editingMode.name);
      setIcon(editingMode.icon);
      const resolved = resolveProtocolFromMode(editingMode);
      setProtocol(resolved.protocol);
      setCustomCycle(resolved.customCycle);
    } else {
      setName('');
      setIcon('book');
      setProtocol('pomodoro_25_5');
      setCustomCycle({ ...DEFAULT_CUSTOM_CYCLE });
    }
    setError(null);
  }, [open, editingMode]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Введите название режима.');
      return;
    }
    if (trimmed.length > 32) {
      setError('Название не должно превышать 32 символа.');
      return;
    }

    const preset = getStudyProtocolPreset(protocol);
    const normalizedCustom = normalizeCustomCycleConfig(customCycle);
    const cfg = resolveCycleConfig(protocol, normalizedCustom);
    const durationMinutes = cfg ? cfg.focusMin : 25;

    await onSave({
      name: trimmed,
      icon,
      defaultTimerKind: preset.timerKind,
      defaultDurationMinutes: durationMinutes,
      defaultProtocol: protocol,
      ...(protocol === 'custom_cycle' ? { customCycle: normalizedCustom } : {}),
    });
    onClose();
  };

  return (
    <PixelModal
      open={open}
      onClose={onClose}
      title={editingMode ? 'Редактировать режим' : 'Создать новый режим'}
    >
      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3.5">
        <div>
          <label className="mb-1 block text-[14px] font-bold" htmlFor="mode-name-input">
            Название режима
          </label>
          <input
            id="mode-name-input"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Например: Алгоритмы, Чтение, Диплом"
            className="glass-input w-full px-3 py-1.5 text-[15px] font-bold"
            autoFocus
          />
        </div>

        <div>
          <div className="mb-1.5 text-[14px] font-bold">Иконка режима</div>
          <div className="grid grid-cols-6 gap-1.5">
            {FOCUS_ICON_CATALOG.map((item) => {
              const selected = item.id === icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setIcon(item.id)}
                  title={item.label}
                  className="pf-glass-btn flex flex-col items-center justify-center rounded-xl p-2"
                  style={{
                    background: selected
                      ? 'var(--pf-glass-chip-active-bg)'
                      : 'var(--pf-glass-inset-bg)',
                    borderColor: selected
                      ? 'var(--pf-glass-chip-active-border)'
                      : 'var(--pf-glass-border)',
                    color: selected ? 'var(--pf-glass-chip-active-text)' : 'var(--pf-text)',
                  }}
                >
                  <FocusIcon id={item.id} size={18} />
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <div className="mb-1.5 text-[14px] font-bold">Учебный цикл по умолчанию</div>
          <StudyProtocolPicker
            protocol={protocol}
            customCycle={customCycle}
            onChangeProtocol={setProtocol}
            onChangeCustomCycle={setCustomCycle}
            showGoalInput={false}
          />
        </div>

        {error ? (
          <div className="text-[14px] font-bold" style={{ color: 'var(--pf-danger)' }}>
            {error}
          </div>
        ) : null}

        <div className="flex flex-wrap justify-end gap-2 pt-2">
          <PixelButton size="sm" onClick={onClose}>
            Отмена
          </PixelButton>
          <PixelButton type="submit" size="sm" variant="primary">
            {editingMode ? 'Сохранить' : 'Создать режим'}
          </PixelButton>
        </div>
      </form>
    </PixelModal>
  );
};
