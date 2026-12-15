import React, { useEffect, useState } from 'react';
import {
  FocusMode,
  PIXEL_ICON_CATALOG,
  PixelIconId,
  TimerKind,
} from '@pixel-focus/shared';
import { useInterfaceStyle } from '../theme/interfaceStyleContext';
import { PixelIcon } from './PixelIcons';
import { PixelButton, PixelModal } from './PixelUI';

interface ModeFormModalProps {
  open: boolean;
  editingMode: FocusMode | null;
  onClose: () => void;
  onSave: (data: {
    name: string;
    icon: PixelIconId;
    defaultTimerKind: TimerKind;
    defaultDurationMinutes: number;
  }) => Promise<void> | void;
}

const DURATION_PRESETS = [15, 25, 45, 60, 90];

export const ModeFormModal: React.FC<ModeFormModalProps> = ({
  open,
  editingMode,
  onClose,
  onSave,
}) => {
  const isGlass = useInterfaceStyle() === 'glass';
  const [name, setName] = useState('');
  const [icon, setIcon] = useState<PixelIconId>('book');
  const [timerKind, setTimerKind] = useState<TimerKind>('timer');
  const [durationMinutes, setDurationMinutes] = useState(25);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    if (editingMode) {
      setName(editingMode.name);
      setIcon(editingMode.icon);
      setTimerKind(editingMode.defaultTimerKind);
      setDurationMinutes(editingMode.defaultDurationMinutes);
    } else {
      setName('');
      setIcon('book');
      setTimerKind('timer');
      setDurationMinutes(25);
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
    if (
      timerKind === 'timer' &&
      (Number.isNaN(durationMinutes) || durationMinutes < 1 || durationMinutes > 480)
    ) {
      setError('Укажите длительность от 1 до 480 минут.');
      return;
    }

    await onSave({
      name: trimmed,
      icon,
      defaultTimerKind: timerKind,
      defaultDurationMinutes: durationMinutes,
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
            className="pixel-input w-full px-3 py-1.5 text-[15px] font-bold"
            autoFocus
          />
        </div>

        <div>
          <div className="mb-1.5 text-[14px] font-bold">Иконка режима</div>
          <div className="grid grid-cols-6 gap-1.5">
            {PIXEL_ICON_CATALOG.map((item) => {
              const selected = item.id === icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setIcon(item.id)}
                  title={item.label}
                  className={`${
                    isGlass ? 'pf-glass-btn rounded-xl' : 'pixel-btn'
                  } flex flex-col items-center justify-center p-2`}
                  style={
                    isGlass
                      ? {
                          background: selected
                            ? 'var(--pf-glass-chip-active-bg)'
                            : 'var(--pf-glass-inset-bg)',
                          borderColor: selected
                            ? 'var(--pf-glass-chip-active-border)'
                            : 'var(--pf-glass-border)',
                          color: selected ? 'var(--pf-glass-chip-active-text)' : 'var(--pf-text)',
                        }
                      : {
                          backgroundColor: selected ? 'var(--pf-accent)' : 'var(--pf-bg-alt)',
                          color: selected ? 'var(--pf-accent-text)' : 'var(--pf-text)',
                        }
                  }
                >
                  <PixelIcon id={item.id} size={18} />
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <div className="mb-1.5 text-[14px] font-bold">Тип отсчёта по умолчанию</div>
          <div className="grid grid-cols-2 gap-2">
            <PixelButton
              size="sm"
              variant={timerKind === 'timer' ? 'secondary' : 'neutral'}
              onClick={() => setTimerKind('timer')}
            >
              Таймер
            </PixelButton>
            <PixelButton
              size="sm"
              variant={timerKind === 'stopwatch' ? 'secondary' : 'neutral'}
              onClick={() => setTimerKind('stopwatch')}
            >
              Секундомер
            </PixelButton>
          </div>
        </div>

        {timerKind === 'timer' ? (
          <div>
            <label className="mb-1.5 block text-[14px] font-bold" htmlFor="mode-duration-input">
              Длительность (минуты)
            </label>
            <div className="mb-2 flex flex-wrap gap-1.5">
              {DURATION_PRESETS.map((preset) => (
                <PixelButton
                  key={preset}
                  size="sm"
                  variant={durationMinutes === preset ? 'secondary' : 'neutral'}
                  onClick={() => setDurationMinutes(preset)}
                >
                  {preset} мин
                </PixelButton>
              ))}
            </div>
            <input
              id="mode-duration-input"
              type="number"
              min={1}
              max={480}
              value={durationMinutes}
              onChange={(e) => setDurationMinutes(Number(e.target.value))}
              className="pixel-input w-28 px-3 py-1.5 text-[15px] font-bold"
            />
          </div>
        ) : null}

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
