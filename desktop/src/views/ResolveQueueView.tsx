import React, { useMemo, useState } from 'react';
import {
  addDaysIso,
  formatErrorTagLabel,
  formatProblemStatusShortLabel,
  getResolveOverdueState,
  MAX_PROBLEM_NOTE_LENGTH,
  PROBLEM_ERROR_TAG_OPTIONS,
  PROBLEM_STATUS_OPTIONS,
  ProblemErrorTag,
  ProblemStatus,
  ResolveQueueItem,
} from '@pixel-focus/shared';
import { usePixelFocus } from '../hooks/usePixelFocus';
import { formatDateRu } from '../utils/formatters';
import { CloseIcon } from '../components/Icons';
import { PixelBadge, PixelButton, PixelCard, PixelModal } from '../components/PixelUI';

interface ResolveQueueViewProps {
  controller: ReturnType<typeof usePixelFocus>;
}

function makeManualId(): string {
  return `rq-manual-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export const ResolveQueueView: React.FC<ResolveQueueViewProps> = ({ controller }) => {
  const { resolveQueue = [] } = controller.snapshot.state;
  const nowMs = controller.nowMs;

  const [filter, setFilter] = useState<'pending' | 'resolved'>('pending');
  const [addOpen, setAddOpen] = useState(false);
  const [olympiadLabel, setOlympiadLabel] = useState('');
  const [problemNumber, setProblemNumber] = useState('');
  const [originalStatus, setOriginalStatus] = useState<ProblemStatus>('unsolved');
  const [errorTags, setErrorTags] = useState<ProblemErrorTag[]>([]);
  const [note, setNote] = useState('');
  const [delayDays, setDelayDays] = useState<7 | 14>(7);

  const pendingItems = useMemo(
    () =>
      resolveQueue
        .filter((item) => item.status === 'pending')
        .slice()
        .sort((a, b) => (Date.parse(a.dueAt) || 0) - (Date.parse(b.dueAt) || 0)),
    [resolveQueue],
  );

  const resolvedItems = useMemo(
    () =>
      resolveQueue
        .filter((item) => item.status === 'resolved')
        .slice()
        .sort((a, b) => (Date.parse(b.updatedAt) || 0) - (Date.parse(a.updatedAt) || 0)),
    [resolveQueue],
  );

  const overdueCount = useMemo(
    () => pendingItems.filter((item) => getResolveOverdueState(item, nowMs).isOverdue).length,
    [pendingItems, nowMs],
  );

  const visibleItems = filter === 'pending' ? pendingItems : resolvedItems;

  const handleToggleTag = (tag: ProblemErrorTag) => {
    setErrorTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag],
    );
  };

  const handleAddManual = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!olympiadLabel.trim() || !problemNumber.trim()) return;
    const nowIso = new Date().toISOString();
    const item: ResolveQueueItem = {
      id: makeManualId(),
      sourceSessionId: '',
      createdAt: nowIso,
      updatedAt: nowIso,
      olympiadLabel: olympiadLabel.trim().slice(0, 120),
      problemNumber: problemNumber.trim().slice(0, 24),
      originalStatus,
      errorTags,
      ...(note.trim() ? { note: note.trim().slice(0, MAX_PROBLEM_NOTE_LENGTH) } : {}),
      dueAt: addDaysIso(nowIso, delayDays),
      status: 'pending',
      attempts: [],
    };
    await controller.addResolveQueueItem(item);
    setOlympiadLabel('');
    setProblemNumber('');
    setOriginalStatus('unsolved');
    setErrorTags([]);
    setNote('');
    setDelayDays(7);
    setAddOpen(false);
  };

  return (
    <div className="space-y-4">
      <div
        className="flex flex-wrap items-center justify-between gap-3 border-b pb-4"
        style={{ borderColor: 'var(--pf-hairline)' }}
      >
        <div className="min-w-0">
          <h2 className="text-[20px] font-medium leading-snug">Очередь перерешивания</h2>
          <p className="mt-0.5 text-[13px] leading-relaxed" style={{ color: 'var(--pf-text-muted)' }}>
            Задачи из вариантов и разборов, которые нужно решить заново с чистого листа без подсказок
          </p>
        </div>
        <PixelButton variant="primary" size="sm" onClick={() => setAddOpen(true)}>
          + Добавить задачу вручную
        </PixelButton>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex items-center gap-1.5" role="group" aria-label="Фильтр очереди">
          <PixelButton
            size="xs"
            variant={filter === 'pending' ? 'secondary' : 'neutral'}
            onClick={() => setFilter('pending')}
          >
            Ожидают ({pendingItems.length})
          </PixelButton>
          <PixelButton
            size="xs"
            variant={filter === 'resolved' ? 'secondary' : 'neutral'}
            onClick={() => setFilter('resolved')}
          >
            Решённые ({resolvedItems.length})
          </PixelButton>
        </div>
        {overdueCount > 0 ? (
          <span className="font-mono-meta text-[12px] font-medium" style={{ color: 'var(--pf-warning)' }}>
            Просрочено: {overdueCount}
          </span>
        ) : null}
      </div>

      {visibleItems.length === 0 ? (
        <PixelCard className="p-8 text-center">
          <h3 className="mb-1 text-[16px] font-medium">
            {filter === 'pending' ? 'Очередь пуста' : 'Решённых задач пока нет'}
          </h3>
          <p className="mx-auto max-w-md text-[13px]" style={{ color: 'var(--pf-text-muted)' }}>
            {filter === 'pending'
              ? 'Нерешённые и самоисправленные задачи из итогов сессии попадают сюда автоматически. Можно также добавить задачу вручную.'
              : 'Когда отметишь «Перерешал сам», задача появится здесь вместе с историей попыток.'}
          </p>
        </PixelCard>
      ) : (
        <div className="space-y-3">
          {visibleItems.map((item) => {
            const overdue = getResolveOverdueState(item, nowMs);
            const dueKey = item.dueAt.slice(0, 10);
            return (
              <PixelCard
                key={item.id}
                alt
                active={overdue.isOver14Days}
                className="flex flex-col gap-3 p-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[15px] font-medium">
                        {item.olympiadLabel} · №{item.problemNumber}
                      </span>
                      <PixelBadge
                        tone={
                          item.status === 'resolved'
                            ? 'success'
                            : item.originalStatus === 'unsolved'
                              ? 'warning'
                              : 'neutral'
                        }
                      >
                        {item.status === 'resolved'
                          ? 'Перерешана'
                          : formatProblemStatusShortLabel(item.originalStatus)}
                      </PixelBadge>
                      {overdue.isOver14Days ? (
                        <PixelBadge tone="warning">Просрочено &gt;14 дн</PixelBadge>
                      ) : overdue.isOverdue ? (
                        <PixelBadge tone="warning">Просрочено ({overdue.overdueDays} дн)</PixelBadge>
                      ) : null}
                    </div>

                    <div className="font-mono-meta text-[12px]" style={{ color: 'var(--pf-text-muted)' }}>
                      {item.status === 'pending'
                        ? `Срок: ${formatDateRu(dueKey)}`
                        : `Решена: ${formatDateRu(item.updatedAt.slice(0, 10))}`}
                      {item.attempts.length > 0 ? ` · Попыток: ${item.attempts.length}` : ''}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => void controller.deleteResolveQueueItem(item.id)}
                    aria-label={`Удалить задачу №${item.problemNumber}`}
                    title="Удалить из очереди"
                    className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-[6px] transition-colors hover:bg-[var(--pf-surface-raised)]"
                    style={{ color: 'var(--pf-text-muted)' }}
                  >
                    <CloseIcon size={14} />
                  </button>
                </div>

                {item.errorTags.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {item.errorTags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-[6px] border px-2 py-0.5 text-[11px]"
                        style={{
                          borderColor: 'var(--pf-hairline)',
                          backgroundColor: 'var(--pf-bg)',
                          color: 'var(--pf-text-secondary)',
                        }}
                      >
                        {formatErrorTagLabel(tag)}
                      </span>
                    ))}
                  </div>
                ) : null}

                {item.note ? (
                  <p className="text-[13px] leading-snug" style={{ color: 'var(--pf-text-secondary)' }}>
                    {item.note}
                  </p>
                ) : null}

                {item.status === 'pending' ? (
                  <div className="flex flex-wrap gap-2 pt-0.5">
                    <PixelButton
                      size="xs"
                      variant="primary"
                      onClick={() =>
                        void controller.attemptResolveQueueItem({
                          itemId: item.id,
                          result: 'solved_self',
                        })
                      }
                    >
                      Перерешал сам
                    </PixelButton>
                    <PixelButton
                      size="xs"
                      variant="neutral"
                      onClick={() =>
                        void controller.attemptResolveQueueItem({
                          itemId: item.id,
                          result: 'failed',
                          nextDelayDays: 7,
                        })
                      }
                    >
                      Снова не вышло (+7 дн)
                    </PixelButton>
                  </div>
                ) : null}
              </PixelCard>
            );
          })}
        </div>
      )}

      <PixelModal open={addOpen} title="Добавить задачу вручную" onClose={() => setAddOpen(false)}>
        <form onSubmit={(e) => void handleAddManual(e)} className="space-y-3">
          <div>
            <label htmlFor="rq-olympiad" className="mb-1 block text-[12px] font-medium">
              Олимпиада / тема
            </label>
            <input
              id="rq-olympiad"
              type="text"
              value={olympiadLabel}
              onChange={(e) => setOlympiadLabel(e.target.value)}
              placeholder="Например: Физтех 2025 закл · В2"
              className="glass-input h-9 w-full px-3 text-[13px]"
              autoFocus
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label htmlFor="rq-number" className="mb-1 block text-[12px] font-medium">
                № задачи
              </label>
              <input
                id="rq-number"
                type="text"
                value={problemNumber}
                onChange={(e) => setProblemNumber(e.target.value)}
                placeholder="4"
                className="glass-input h-9 w-full px-3 text-[13px]"
              />
            </div>
            <div>
              <div className="mb-1 text-[12px] font-medium">Через сколько вернуть</div>
              <div className="grid grid-cols-2 gap-1.5">
                {([7, 14] as const).map((days) => (
                  <PixelButton
                    key={days}
                    size="sm"
                    variant={delayDays === days ? 'secondary' : 'neutral'}
                    onClick={() => setDelayDays(days)}
                  >
                    +{days} дн
                  </PixelButton>
                ))}
              </div>
            </div>
          </div>

          <div>
            <div className="mb-1 text-[12px] font-medium">Исходный статус</div>
            <div className="grid grid-cols-2 gap-1.5">
              {PROBLEM_STATUS_OPTIONS.filter((o) => o.id !== 'solved_clean').map((opt) => (
                <PixelButton
                  key={opt.id}
                  size="xs"
                  variant={originalStatus === opt.id ? 'secondary' : 'neutral'}
                  onClick={() => setOriginalStatus(opt.id)}
                >
                  {opt.shortLabel}
                </PixelButton>
              ))}
            </div>
          </div>

          <div>
            <div className="mb-1 text-[12px] font-medium">Теги ошибок</div>
            <div className="flex flex-wrap gap-1.5">
              {PROBLEM_ERROR_TAG_OPTIONS.map((tag) => {
                const active = errorTags.includes(tag.id);
                return (
                  <button
                    key={tag.id}
                    type="button"
                    onClick={() => handleToggleTag(tag.id)}
                    className="pf-glass-btn h-7 rounded-[6px] px-2 text-[11px]"
                    style={{
                      backgroundColor: active ? 'var(--pf-surface-raised)' : 'transparent',
                      borderColor: active ? 'var(--pf-accent)' : 'var(--pf-hairline)',
                      color: active ? 'var(--pf-text)' : 'var(--pf-text-muted)',
                    }}
                  >
                    {tag.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label htmlFor="rq-note" className="mb-1 block text-[12px] font-medium">
              Заметка (необязательно)
            </label>
            <input
              id="rq-note"
              type="text"
              maxLength={MAX_PROBLEM_NOTE_LENGTH}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Что именно пошло не так"
              className="glass-input h-9 w-full px-3 text-[13px]"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <PixelButton size="sm" onClick={() => setAddOpen(false)}>
              Отмена
            </PixelButton>
            <PixelButton
              type="submit"
              size="sm"
              variant="primary"
              disabled={!olympiadLabel.trim() || !problemNumber.trim()}
            >
              Добавить
            </PixelButton>
          </div>
        </form>
      </PixelModal>
    </div>
  );
};
