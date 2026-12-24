import React, { useMemo, useState } from 'react';
import {
  AuditExportPeriod,
  buildAuditMarkdownExport,
  buildNotebookExport,
  DailyWrapUp,
  DistractionEvent,
  FocusMode,
  FocusSession,
  HonestGoalSettings,
  ResolveQueueItem,
  toLocalDateKey,
} from '@pixel-focus/shared';
import type { SaveExportFileInput, SaveExportFileResult } from '../../../electron/ipcChannels';
import { formatDateRu } from '../../utils/formatters';
import { PixelBadge, PixelButton, PixelCard } from '../PixelUI';

interface AiExportCardProps {
  sessions: FocusSession[];
  distractionEvents: DistractionEvent[];
  modes: FocusMode[];
  resolveQueue: ResolveQueueItem[];
  dailyWrapUps?: Record<string, DailyWrapUp>;
  settings: HonestGoalSettings;
  lastAuditExportAt?: string | null;
  lastNotebookExportAt?: string | null;
  onMarkExportTimestamp: (kind: 'audit' | 'notebook', exportedAt?: string) => Promise<void>;
  onSaveFile: (input: SaveExportFileInput) => Promise<SaveExportFileResult>;
}

const PERIOD_OPTIONS: ReadonlyArray<{ id: AuditExportPeriod; label: string }> = [
  { id: 'today', label: 'Сегодня' },
  { id: '7d', label: '7 дней' },
  { id: 'since_last_export', label: 'С последнего экспорта' },
];

async function copyTextToClipboard(text: string): Promise<void> {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return;
  }
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  document.execCommand('copy');
  document.body.removeChild(ta);
}

function formatExportDateHint(iso?: string | null): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return formatDateRu(toLocalDateKey(d));
}

export const AiExportCard: React.FC<AiExportCardProps> = ({
  sessions,
  distractionEvents,
  modes,
  resolveQueue,
  dailyWrapUps,
  settings,
  lastAuditExportAt,
  lastNotebookExportAt,
  onMarkExportTimestamp,
  onSaveFile,
}) => {
  const [period, setPeriod] = useState<AuditExportPeriod>('7d');
  const [feedback, setFeedback] = useState<string | null>(null);

  const notebookExport = useMemo(
    () =>
      buildNotebookExport({
        sessions,
        resolveQueue,
        lastNotebookExportAt,
      }),
    [sessions, resolveQueue, lastNotebookExportAt],
  );

  const lastAuditDateLabel = formatExportDateHint(lastAuditExportAt);

  const showToast = (msg: string) => {
    setFeedback(msg);
    window.setTimeout(() => {
      setFeedback((prev) => (prev === msg ? null : prev));
    }, 2600);
  };

  const buildCurrentAuditMd = () =>
    buildAuditMarkdownExport({
      sessions,
      distractionEvents,
      modes,
      resolveQueue,
      dailyWrapUps,
      settings,
      period,
      lastAuditExportAt,
    });

  const handleCopyAudit = async () => {
    const md = buildCurrentAuditMd();
    try {
      await copyTextToClipboard(md);
      await onMarkExportTimestamp('audit', new Date().toISOString());
      showToast('Скопировано!');
    } catch {
      showToast('Не удалось скопировать в буфер обмена');
    }
  };

  const handleDownloadMd = async () => {
    const dateSlug = toLocalDateKey(new Date());
    const content = buildCurrentAuditMd();
    const res = await onSaveFile({
      defaultFileName: `pixelfocus-audit-${period}-${dateSlug}.md`,
      content,
      format: 'md',
    });
    if (res.saved) {
      await onMarkExportTimestamp('audit', new Date().toISOString());
      showToast('Отчёт .md сохранён');
    }
  };

  const handleCopyNotebook = async () => {
    if (notebookExport.count === 0) {
      showToast('Новых записей нет');
      return;
    }
    try {
      await copyTextToClipboard(notebookExport.text);
      await onMarkExportTimestamp('notebook', new Date().toISOString());
      showToast(`Скопировано записей: ${notebookExport.count}`);
    } catch {
      showToast('Не удалось скопировать в буфер обмена');
    }
  };

  return (
    <PixelCard alt className="space-y-4 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-[16px] font-medium leading-snug">Экспорт для ИИ-аудита</h3>
            {feedback ? <PixelBadge tone="success">{feedback}</PixelBadge> : null}
          </div>
          <p className="mt-0.5 text-[13px] leading-relaxed" style={{ color: 'var(--pf-text-muted)' }}>
            7 фактических таблиц Markdown (Δ к прошлому периоду, задачи, ошибки, очередь, журнал и итоги дня)
            {lastAuditDateLabel ? ` · прошлый экспорт: ${lastAuditDateLabel}` : ' · экспорта ещё не было (7 дн.)'}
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

      <div className="flex flex-wrap items-center gap-2">
        <PixelButton variant="primary" size="sm" onClick={() => void handleCopyAudit()}>
          Скопировать для ИИ-аудита
        </PixelButton>
        <PixelButton variant="secondary" size="sm" onClick={() => void handleDownloadMd()}>
          Скачать .md
        </PixelButton>
      </div>

      <div
        className="flex flex-wrap items-center justify-between gap-3 rounded-[10px] border px-3.5 py-2.5"
        style={{ borderColor: 'var(--pf-hairline)', backgroundColor: 'var(--pf-bg)' }}
      >
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-[13px] font-medium">
            <span>Новые задачи для блокнота</span>
            <PixelBadge tone={notebookExport.count > 0 ? 'accent' : 'neutral'}>
              Новых записей: {notebookExport.count}
            </PixelBadge>
          </div>
          <div className="mt-0.5 text-[12px]" style={{ color: 'var(--pf-text-muted)' }}>
            Только новые или обновлённые задачи и повторные попытки с прошлого экспорта
          </div>
        </div>
        <PixelButton
          variant="secondary"
          size="sm"
          disabled={notebookExport.count === 0}
          onClick={() => void handleCopyNotebook()}
        >
          Экспорт новых задач для блокнота
        </PixelButton>
      </div>
    </PixelCard>
  );
};
