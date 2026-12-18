import React, { useEffect, useMemo, useState } from 'react';
import { getAllBreakIdeas } from '@pixel-focus/shared';
import { RefreshIcon } from '../Icons';
import { PixelButton, PixelModal } from '../PixelUI';
import { EyeResetWidget } from './EyeResetWidget';
import { PhysiologicalSighWidget } from './PhysiologicalSighWidget';
import { QuietPauseOverlay } from './QuietPauseOverlay';

interface BreakRecoveryPanelProps {
  remainingSec: number;
  customBreakIdeas: string[];
  soundVolume: number;
}

type RecoveryModalMode = 'none' | 'quiet' | 'breathing' | 'eyes';

export const BreakRecoveryPanel: React.FC<BreakRecoveryPanelProps> = ({
  remainingSec,
  customBreakIdeas,
  soundVolume,
}) => {
  const ideas = useMemo(() => getAllBreakIdeas(customBreakIdeas), [customBreakIdeas]);
  const [ideaIndex, setIdeaIndex] = useState<number>(0);
  const [modalMode, setModalMode] = useState<RecoveryModalMode>('none');

  useEffect(() => {
    setIdeaIndex(0);
  }, [ideas.length]);

  const currentIdea = ideas[ideaIndex % Math.max(1, ideas.length)] ?? '';

  return (
    <>
      <div
        className="space-y-2.5 rounded-[10px] border p-3"
        style={{
          borderColor: 'var(--pf-hairline)',
          backgroundColor: 'var(--pf-bg)',
        }}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div
              className="text-[12px] font-medium"
              style={{ color: 'var(--pf-text-muted)' }}
            >
              Восстановление
            </div>
            <p className="mt-0.5 text-[13px] leading-snug" style={{ color: 'var(--pf-text)' }}>
              {currentIdea}
            </p>
          </div>

          {ideas.length > 1 ? (
            <PixelButton
              size="xs"
              variant="neutral"
              onClick={() => setIdeaIndex((prev) => (prev + 1) % ideas.length)}
              title="Показать другую идею для перерыва"
              aria-label="Другая идея для перерыва"
            >
              <RefreshIcon size={13} />
              <span>Другая</span>
            </PixelButton>
          ) : null}
        </div>

        <div className="flex flex-wrap gap-1.5">
          <PixelButton
            size="xs"
            variant="secondary"
            onClick={() => setModalMode('quiet')}
          >
            Тихая пауза
          </PixelButton>
          <PixelButton
            size="xs"
            variant="neutral"
            onClick={() => setModalMode('breathing')}
          >
            Дыхание
          </PixelButton>
          <PixelButton
            size="xs"
            variant="neutral"
            onClick={() => setModalMode('eyes')}
          >
            Глаза 20-20-20
          </PixelButton>
        </div>
      </div>

      <QuietPauseOverlay
        open={modalMode === 'quiet'}
        remainingSec={remainingSec}
        onClose={() => setModalMode('none')}
      />

      <PixelModal
        open={modalMode === 'breathing'}
        title="Физиологический вздох"
        onClose={() => setModalMode('none')}
      >
        <PhysiologicalSighWidget
          soundVolume={soundVolume}
          onClose={() => setModalMode('none')}
        />
      </PixelModal>

      <PixelModal
        open={modalMode === 'eyes'}
        title="Перезагрузка зрения (20-20-20)"
        onClose={() => setModalMode('none')}
      >
        <EyeResetWidget
          soundVolume={soundVolume}
          onClose={() => setModalMode('none')}
        />
      </PixelModal>
    </>
  );
};
