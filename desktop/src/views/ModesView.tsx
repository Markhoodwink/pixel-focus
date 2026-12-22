import React, { useState } from 'react';
import {
  FocusMode,
  formatProtocolFullLabel,
  formatWorkTypeLabel,
  getMissingPhysicsTemplates,
  inferWorkType,
  resolveProtocolFromMode,
} from '@pixel-focus/shared';
import { ArrowDownIcon, ArrowUpIcon, FocusIcon } from '../components/Icons';
import { ModeFormModal } from '../components/ModeFormModal';
import { PixelBadge, PixelButton, PixelCard } from '../components/PixelUI';
import { usePixelFocus } from '../hooks/usePixelFocus';

interface ModesViewProps {
  controller: ReturnType<typeof usePixelFocus>;
}

export const ModesView: React.FC<ModesViewProps> = ({ controller }) => {
  const { modes, activeSession } = controller.snapshot.state;
  const [modalOpen, setModalOpen] = useState(false);
  const [editingMode, setEditingMode] = useState<FocusMode | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const missingPhysicsTemplates = getMissingPhysicsTemplates(modes);

  const handleMove = async (index: number, delta: -1 | 1) => {
    const targetIdx = index + delta;
    if (targetIdx < 0 || targetIdx >= modes.length) return;
    const ids = modes.map((m) => m.id);
    const [moved] = ids.splice(index, 1);
    ids.splice(targetIdx, 0, moved);
    await controller.reorderModes(ids);
  };

  return (
    <div className="space-y-4">
      <div
        className="flex flex-wrap items-center justify-between gap-3 border-b pb-4"
        style={{ borderColor: 'var(--pf-hairline)' }}
      >
        <div className="min-w-0">
          <h2 className="text-[20px] font-medium leading-snug">Режимы фокуса</h2>
          <p className="mt-0.5 text-[13px] leading-relaxed" style={{ color: 'var(--pf-text-muted)' }}>
            Создавай, настраивай и меняй порядок режимов под свои задачи
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <PixelButton
            variant="secondary"
            size="sm"
            disabled={missingPhysicsTemplates.length === 0}
            title={
              missingPhysicsTemplates.length === 0
                ? 'Все 4 шаблона физики уже добавлены'
                : `Добавить недостающие шаблоны (${missingPhysicsTemplates.length})`
            }
            onClick={() => void controller.addMissingPhysicsTemplates()}
          >
            Добавить шаблоны физики
          </PixelButton>
          <PixelButton
            variant="primary"
            size="sm"
            onClick={() => {
              setEditingMode(null);
              setModalOpen(true);
            }}
          >
            + Создать режим
          </PixelButton>
        </div>
      </div>

      {modes.length === 0 ? (
        <PixelCard className="p-8 text-center">
          <h3 className="mb-2 text-[17px] font-medium leading-snug">Список режимов пока пуст</h3>
          <p
            className="mx-auto mb-4 max-w-md text-[13px] leading-relaxed"
            style={{ color: 'var(--pf-text-muted)' }}
          >
            Мы не навязываем стандартные пресеты — добавь именно те направления, над которыми работаешь.
          </p>
          <PixelButton
            variant="primary"
            size="sm"
            onClick={() => {
              setEditingMode(null);
              setModalOpen(true);
            }}
          >
            + Создать режим
          </PixelButton>
        </PixelCard>
      ) : (
        <div className="grid grid-cols-1 gap-3 min-[760px]:grid-cols-2">
          {modes.map((mode, idx) => {
            const isActiveMode = activeSession?.modeId === mode.id;
            return (
              <PixelCard
                key={mode.id}
                alt
                active={isActiveMode}
                className="flex flex-wrap items-center justify-between gap-3 p-4"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] border"
                    style={{
                      borderColor: isActiveMode ? 'var(--pf-accent)' : 'var(--pf-hairline)',
                      backgroundColor: 'var(--pf-bg)',
                      color: isActiveMode ? 'var(--pf-accent)' : 'var(--pf-text-secondary)',
                    }}
                  >
                    <FocusIcon id={mode.icon} size={18} />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="truncate text-[15px] font-medium leading-snug">
                        {mode.name}
                      </span>
                      {isActiveMode ? <PixelBadge tone="accent">Сейчас активен</PixelBadge> : null}
                    </div>
                    <div className="font-mono-meta mt-0.5 text-[12px]" style={{ color: 'var(--pf-text-muted)' }}>
                      {(() => {
                        const resolved = resolveProtocolFromMode(mode);
                        const base =
                          resolved.protocol === 'stopwatch' || resolved.protocol === 'flowmodoro'
                            ? formatProtocolFullLabel(resolved.protocol)
                            : `${formatProtocolFullLabel(resolved.protocol)} · ${resolved.durationMinutes} мин`;
                        return `${formatWorkTypeLabel(inferWorkType(mode))} · ${base}`;
                      })()}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <PixelButton
                    size="xs"
                    disabled={idx === 0}
                    title="Поднять выше"
                    aria-label="Поднять выше"
                    className="w-7 px-0"
                    onClick={() => void handleMove(idx, -1)}
                  >
                    <ArrowUpIcon size={14} />
                  </PixelButton>
                  <PixelButton
                    size="xs"
                    disabled={idx === modes.length - 1}
                    title="Опустить ниже"
                    aria-label="Опустить ниже"
                    className="w-7 px-0"
                    onClick={() => void handleMove(idx, 1)}
                  >
                    <ArrowDownIcon size={14} />
                  </PixelButton>
                  <PixelButton
                    size="xs"
                    variant="secondary"
                    onClick={() => {
                      setEditingMode(mode);
                      setModalOpen(true);
                    }}
                  >
                    Изменить
                  </PixelButton>

                  {confirmDeleteId === mode.id ? (
                    <>
                      <PixelButton
                        size="xs"
                        variant="danger"
                        disabled={isActiveMode}
                        onClick={() => {
                          void controller.deleteMode(mode.id);
                          setConfirmDeleteId(null);
                        }}
                      >
                        Точно удалить
                      </PixelButton>
                      <PixelButton size="xs" onClick={() => setConfirmDeleteId(null)}>
                        Отмена
                      </PixelButton>
                    </>
                  ) : (
                    <PixelButton
                      size="xs"
                      variant="danger"
                      disabled={isActiveMode}
                      title={
                        isActiveMode
                          ? 'Нельзя удалить режим во время активной сессии'
                          : 'Удалить режим'
                      }
                      onClick={() => setConfirmDeleteId(mode.id)}
                    >
                      Удалить
                    </PixelButton>
                  )}
                </div>
              </PixelCard>
            );
          })}
        </div>
      )}

      <ModeFormModal
        open={modalOpen}
        editingMode={editingMode}
        onClose={() => setModalOpen(false)}
        onSave={async (data) => {
          if (editingMode) {
            await controller.updateMode({ id: editingMode.id, ...data });
          } else {
            await controller.createMode(data);
          }
        }}
      />
    </div>
  );
};
