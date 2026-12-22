import React, { useEffect, useState } from 'react';
import {
  CustomCycleConfig,
  DEFAULT_CUSTOM_CYCLE,
  FOCUS_ICON_CATALOG,
  FocusIconId,
  FocusMode,
  getStudyProtocolPreset,
  inferWorkType,
  normalizeCustomCycleConfig,
  PhysicsSubkind,
  resolveCycleConfig,
  resolveProtocolFromMode,
  StudyProtocolId,
  supportsPerProblemInput,
  TimerKind,
  WORK_TYPE_OPTIONS,
  WorkType,
} from '@pixel-focus/shared';
import { FocusIcon } from './Icons';
import { PixelButton, PixelModal, PixelToggle } from './PixelUI';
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
    workType?: WorkType;
    physicsSubkind?: PhysicsSubkind | null;
    perProblemEnabled?: boolean;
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
  const [workType, setWorkType] = useState<WorkType>('active');
  const [perProblemEnabled, setPerProblemEnabled] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    if (editingMode) {
      setName(editingMode.name);
      setIcon(editingMode.icon);
      const resolved = resolveProtocolFromMode(editingMode);
      setProtocol(resolved.protocol);
      setCustomCycle(resolved.customCycle);
      setWorkType(inferWorkType(editingMode));
      setPerProblemEnabled(supportsPerProblemInput(editingMode));
    } else {
      setName('');
      setIcon('book');
      setProtocol('pomodoro_25_5');
      setCustomCycle({ ...DEFAULT_CUSTOM_CYCLE });
      setWorkType('active');
      setPerProblemEnabled(false);
    }
    setError(null);
  }, [open, editingMode]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Введи название режима');
      return;
    }
    if (trimmed.length > 32) {
      setError('Название не должно превышать 32 символа');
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
      workType,
      ...(editingMode?.physicsSubkind !== undefined
        ? { physicsSubkind: editingMode.physicsSubkind }
        : {}),
      perProblemEnabled,
    });
    onClose();
  };

  return (
    <PixelModal
      open={open}
      onClose={onClose}
      title={editingMode ? 'Редактировать режим' : 'Создать новый режим'}
    >
      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
        <div>
          <label className="mb-1.5 block text-[13px] font-medium" htmlFor="mode-name-input">
            Название режима
          </label>
          <input
            id="mode-name-input"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Например: Алгоритмы, Чтение, Диплом"
            className="glass-input h-9 w-full px-3 text-[14px]"
            autoFocus
          />
        </div>

        <div>
          <div className="mb-1.5 text-[13px] font-medium">Иконка режима</div>
          <div className="grid grid-cols-6 gap-1.5">
            {FOCUS_ICON_CATALOG.map((item) => {
              const selected = item.id === icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setIcon(item.id)}
                  title={item.label}
                  className="pf-glass-btn flex h-10 items-center justify-center rounded-[8px]"
                  style={{
                    backgroundColor: selected ? 'var(--pf-surface-raised)' : 'transparent',
                    borderColor: selected ? 'var(--pf-accent)' : 'var(--pf-hairline)',
                    color: selected ? 'var(--pf-accent)' : 'var(--pf-text-secondary)',
                  }}
                >
                  <FocusIcon id={item.id} size={18} />
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <div className="mb-1.5 text-[13px] font-medium">Тип нагрузки</div>
          <div className="grid grid-cols-3 gap-1.5" role="group" aria-label="Тип нагрузки">
            {WORK_TYPE_OPTIONS.map((opt) => {
              const selected = workType === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setWorkType(opt.id)}
                  title={opt.hint}
                  className="pf-glass-btn h-8 rounded-[8px] px-2 text-[12px] font-medium"
                  style={{
                    backgroundColor: selected ? 'var(--pf-surface-raised)' : 'transparent',
                    borderColor: selected ? 'var(--pf-accent)' : 'var(--pf-hairline)',
                    color: selected ? 'var(--pf-text)' : 'var(--pf-text-secondary)',
                  }}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        <PixelToggle
          checked={perProblemEnabled}
          onChange={setPerProblemEnabled}
          label="Позадачный ввод физики"
          description="Показывать таблицу задач варианта при завершении сессии"
        />

        <div>
          <div className="mb-1.5 text-[13px] font-medium">Учебный цикл по умолчанию</div>
          <StudyProtocolPicker
            protocol={protocol}
            customCycle={customCycle}
            onChangeProtocol={setProtocol}
            onChangeCustomCycle={setCustomCycle}
            showGoalInput={false}
          />
        </div>

        {error ? (
          <div className="text-[13px] font-medium" style={{ color: 'var(--pf-danger)' }}>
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
