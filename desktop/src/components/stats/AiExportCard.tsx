import React, { useState } from 'react';
import {
  buildAiMarkdownReport,
  buildAnalyticsJsonExport,
  DistractionEvent,
  ExportPeriod,
  FocusMode,
  FocusSession,
  toLocalDateKey,
} from '@pixel-focus/shared';
import type { SaveExportFileInput, SaveExportFileResult } from '../../../electron/ipcChannels';
import { PixelBadge, PixelButton, PixelCard } from '../PixelUI';

interface AiExportCardProps {
  sessions: FocusSession[];
  distractionEvents: DistractionEvent[];
  modes: FocusMode[];
  dailyGoalMinutes: number;
  dailyFatigueMinutes: number;
  onSaveFile: (input: SaveExportFileInput) => Promise<SaveExportFileResult>;
}

const PERIOD_OPTIONS: ReadonlyArray<{ id: ExportPeriod; label: string }> = [
  { id: '7d', label: '7 дней' },
  { id: '30d', label: '30 дней' },
  { id: 'all', label: 'Всё время' },
];

export const AiExportCard: React.FC<AiExportCardProps> = ({
  sessions,
  distractionEvents,
  modes,
  dailyGoalMinutes,
  dailyFatigueMinutes,
  onSaveFile,
}) => {
  const [period, setPeriod] = useState<ExportPeriod>('30d');
  const [feedback, setFeedback] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setFeedback(msg);
    window.setTimeout(() => {
      setFeedback((prev) => (prev === msg ? null : prev));
    }, 2600);
  };

  const handleCopyAiPrompt = async () => {
    const md = buildAiMarkdownReport({
      sessions,
      distractionEvents,
      modes,
      dailyGoalMinutes,
      dailyFatigueMinutes,
      period,
    });
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(md);
      } else {
        const ta = document.createElement('textarea');
        ta.value = md;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      showToast('Скопировано!');
    } catch {
      showToast('Не удалось скопировать в буфер обмена.');
    }
  };

  const handleDownload = async (format: 'md' | 'json') => {
    const dateSlug = toLocalDateKey(new Date());
    const content =
      format === 'md'
        ? buildAiMarkdownReport({
            sessions,
            distractionEvents,
            modes,
            dailyGoalMinutes,
            dailyFatigueMinutes,
            period,
          })
        : buildAnalyticsJsonExport({
            sessions,
            distractionEvents,
            modes,
            dailyGoalMinutes,
            dailyFatigueMinutes,
            period,
          });
    const res = await onSaveFile({
      defaultFileName: `pixelfocus-stats-${period}-${dateSlug}.${format}`,
      content,
      format,
    });
    if (res.saved) {
      showToast(format === 'md' ? 'Отчёт .md сохранён!' : 'Данные .json сохранены!');
    }
  };

  return (
    <PixelCard alt className="p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-[17px] font-bold leading-snug">Экспорт для анализа в ИИ</h3>
            {feedback ? <PixelBadge tone="success">{feedback}</PixelBadge> : null}
          </div>
          <p className="mt-0.5 text-[13px] leading-relaxed" style={{ color: 'var(--pf-text-muted)' }}>
            Готовый промпт и сводка по режимам, пикам продуктивности и отвлечениям для Gemini, ChatGPT или Python.
          </p>
        </div>

        <div className="pf-glass-segmented">
          {PERIOD_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setPeriod(opt.id)}
              className={`pf-glass-segmented-btn ${
                period === opt.id ? 'pf-glass-segmented-btn-active' : ''
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <PixelButton variant="primary" size="sm" onClick={() => void handleCopyAiPrompt()}>
          Скопировать отчёт для ИИ
        </PixelButton>
        <PixelButton variant="secondary" size="sm" onClick={() => void handleDownload('md')}>
          Скачать .md
        </PixelButton>
        <PixelButton variant="neutral" size="sm" onClick={() => void handleDownload('json')}>
          Скачать .json
        </PixelButton>
      </div>
    </PixelCard>
  );
};
