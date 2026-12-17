import React, { useState } from 'react';
import {
  FocusMode,
  formatProtocolFullLabel,
  resolveProtocolFromMode,
} from '@pixel-focus/shared';
import { FocusIcon } from '../components/Icons';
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
      <PixelCard className="flex flex-wrap items-center justify-between gap-3 p-4 sm:p-5">
        <div className="min-w-0">
          <h2 className="text-[20px] font-bold leading-snug">Режимы фокуса</h2>
          <p className="text-[14px] leading-relaxed" style={{ color: 'var(--pf-text-muted)' }}>
            Создавайте, настраивайте и меняйте порядок своих режимов для любых задач.
          </p>
        </div>
        <PixelButton
          variant="primary"
          onClick={() => {
            setEditingMode(null);
            setModalOpen(true);
          }}
        >
          + Создать режим
        </PixelButton>
      </PixelCard>

      {modes.length === 0 ? (
        <PixelCard className="p-6 text-center sm:p-8">
          <h3 className="mb-2 text-[18px] font-bold leading-snug">Список режимов пока пуст</h3>
          <p
            className="mx-auto mb-4 max-w-md text-[14px] leading-relaxed"
            style={{ color: 'var(--pf-text-muted)' }}
          >
            Мы не навязываем стандартные пресеты — добавьте именно те направления, над которыми
            работаете.
          </p>
          <PixelButton
            variant="primary"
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
                className="bento-card-interactive flex flex-wrap items-center justify-between gap-3 p-3.5 sm:p-4"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border"
                    style={{
                      borderColor: 'var(--pf-glass-border)',
                      backgroundColor: 'var(--pf-glass-inset-bg)',
                    }}
                  >
                    <FocusIcon id={mode.icon} size={22} />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="truncate text-[15px] font-bold leading-snug">
                        {mode.name}
                      </span>
                      {isActiveMode ? <PixelBadge tone="accent">Сейчас активен</PixelBadge> : null}
                    </div>
                    <div className="text-[13px] tabular-nums" style={{ color: 'var(--pf-text-muted)' }}>
                      {(() => {
                        const resolved = resolveProtocolFromMode(mode);
                        return resolved.protocol === 'stopwatch' || resolved.protocol === 'flowmodoro'
                          ? formatProtocolFullLabel(resolved.protocol)
                          : `${formatProtocolFullLabel(resolved.protocol)} · ${resolved.durationMinutes} мин`;
                      })()}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <PixelButton
                    size="sm"
                    disabled={idx === 0}
                    title="Поднять выше"
                    onClick={() => void handleMove(idx, -1)}
                  >
                    ↑
                  </PixelButton>
                  <PixelButton
                    size="sm"
                    disabled={idx === modes.length - 1}
                    title="Опустить ниже"
                    onClick={() => void handleMove(idx, 1)}
                  >
                    ↓
                  </PixelButton>
                  <PixelButton
                    size="sm"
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
                        size="sm"
                        variant="danger"
                        disabled={isActiveMode}
                        onClick={() => {
                          void controller.deleteMode(mode.id);
                          setConfirmDeleteId(null);
                        }}
                      >
                        Точно удалить
                      </PixelButton>
                      <PixelButton size="sm" onClick={() => setConfirmDeleteId(null)}>
                        Отмена
                      </PixelButton>
                    </>
                  ) : (
                    <PixelButton
                      size="sm"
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
