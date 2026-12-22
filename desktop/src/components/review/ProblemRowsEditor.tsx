import React from 'react';
import {
  CheckFormat,
  MAX_PROBLEM_NOTE_LENGTH,
  PROBLEM_ERROR_TAG_OPTIONS,
  PROBLEM_STATUS_OPTIONS,
  ProblemErrorTag,
  ProblemStatus,
  SessionProblemEntry,
} from '@pixel-focus/shared';
import { CloseIcon } from '../Icons';
import { PixelButton } from '../PixelUI';

interface ProblemRowsEditorProps {
  problems: SessionProblemEntry[];
  checkFormat: CheckFormat | null;
  onChange: (next: SessionProblemEntry[]) => void;
}

function makeProblemId(seed: string): string {
  return `prob-${seed}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function createEmptyProblem(number: string): SessionProblemEntry {
  return {
    id: makeProblemId(number),
    number,
    status: 'solved_clean',
    score: null,
    maxScore: null,
    errorTags: [],
    check30sPassed: false,
    addToResolveQueue: false,
    resolveDelayDays: 7,
  };
}

export const ProblemRowsEditor: React.FC<ProblemRowsEditorProps> = ({
  problems,
  checkFormat,
  onChange,
}) => {
  const showScore = checkFormat === 'criteria';

  const updateRow = (index: number, patch: Partial<SessionProblemEntry>) => {
    const next = problems.slice();
    next[index] = { ...next[index], ...patch };
    onChange(next);
  };

  const handleStatusChange = (index: number, status: ProblemStatus) => {
    const current = problems[index];
    const shouldAutoQueue = status === 'unsolved' || status === 'self_fixed';
    updateRow(index, {
      status,
      addToResolveQueue:
        status === 'solved_clean'
          ? false
          : shouldAutoQueue
            ? true
            : current.addToResolveQueue,
      errorTags: status === 'solved_clean' ? [] : current.errorTags,
    });
  };

  const toggleTag = (index: number, tag: ProblemErrorTag) => {
    const current = problems[index];
    const has = current.errorTags.includes(tag);
    updateRow(index, {
      errorTags: has ? current.errorTags.filter((t) => t !== tag) : [...current.errorTags, tag],
    });
  };

  const handleAddOne = () => {
    onChange([...problems, createEmptyProblem(String(problems.length + 1))]);
  };

  const handleAddPreset1to5 = () => {
    const existingNums = new Set(problems.map((p) => p.number.trim()));
    const added: SessionProblemEntry[] = [];
    for (let n = 1; n <= 5; n += 1) {
      const key = String(n);
      if (!existingNums.has(key)) {
        added.push(createEmptyProblem(key));
      }
    }
    if (added.length > 0) {
      onChange([...problems, ...added]);
    }
  };

  const handleRemove = (index: number) => {
    onChange(problems.filter((_, i) => i !== index));
  };

  return (
    <div className="space-y-2.5" data-testid="problem-rows-editor">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-[12px] font-medium" style={{ color: 'var(--pf-text-secondary)' }}>
          Задачи варианта ({problems.length})
        </div>
        <div className="flex items-center gap-1.5">
          <PixelButton size="xs" variant="neutral" onClick={handleAddPreset1to5}>
            1–5
          </PixelButton>
          <PixelButton size="xs" variant="secondary" onClick={handleAddOne}>
            + Задача
          </PixelButton>
        </div>
      </div>

      {problems.length === 0 ? (
        <div
          className="rounded-[8px] border px-3 py-2 text-[12px]"
          style={{
            borderColor: 'var(--pf-hairline)',
            color: 'var(--pf-text-muted)',
          }}
        >
          Нажми «1–5» или «+ Задача», чтобы быстро отметить результат по номерам
        </div>
      ) : (
        <div className="space-y-2">
          {problems.map((row, idx) => {
            const hasErrors = row.status !== 'solved_clean';
            return (
              <div
                key={row.id}
                className="space-y-2 rounded-[10px] border p-2.5"
                style={{
                  backgroundColor: 'var(--pf-surface)',
                  borderColor: 'var(--pf-hairline)',
                }}
              >
                <div className="flex flex-wrap items-center gap-1.5">
                  <input
                    type="text"
                    aria-label={`Номер задачи ${idx + 1}`}
                    value={row.number}
                    onChange={(e) => updateRow(idx, { number: e.target.value.slice(0, 12) })}
                    className="glass-input h-7 w-12 px-2 text-center text-[12px] font-medium"
                    placeholder="№"
                  />

                  <div className="flex min-w-0 flex-1 flex-wrap gap-1" role="group" aria-label={`Статус задачи ${row.number}`}>
                    {PROBLEM_STATUS_OPTIONS.map((opt) => {
                      const selected = row.status === opt.id;
                      const toneColor =
                        opt.id === 'solved_clean'
                          ? 'var(--pf-success)'
                          : opt.id === 'unsolved'
                            ? 'var(--pf-danger)'
                            : 'var(--pf-warning)';
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => handleStatusChange(idx, opt.id)}
                          className="pf-glass-btn h-7 rounded-[6px] px-2 text-[11px] font-medium"
                          style={{
                            backgroundColor: selected ? 'var(--pf-surface-raised)' : 'transparent',
                            borderColor: selected ? toneColor : 'var(--pf-hairline)',
                            color: selected ? 'var(--pf-text)' : 'var(--pf-text-secondary)',
                          }}
                          title={opt.label}
                        >
                          {opt.shortLabel}
                        </button>
                      );
                    })}
                  </div>

                  {showScore ? (
                    <div className="flex items-center gap-1">
                      <input
                        type="number"
                        step="0.5"
                        min={0}
                        max={100}
                        aria-label={`Балл задачи ${row.number}`}
                        value={row.score ?? ''}
                        onChange={(e) =>
                          updateRow(idx, {
                            score: e.target.value === '' ? null : Number(e.target.value),
                          })
                        }
                        placeholder="балл"
                        className="glass-input h-7 w-14 px-1.5 text-center text-[12px] tabular-nums"
                      />
                      <span className="text-[11px]" style={{ color: 'var(--pf-text-muted)' }}>
                        /
                      </span>
                      <input
                        type="number"
                        step="0.5"
                        min={0}
                        max={100}
                        aria-label={`Макс балл задачи ${row.number}`}
                        value={row.maxScore ?? ''}
                        onChange={(e) =>
                          updateRow(idx, {
                            maxScore: e.target.value === '' ? null : Number(e.target.value),
                          })
                        }
                        placeholder="макс"
                        className="glass-input h-7 w-14 px-1.5 text-center text-[12px] tabular-nums"
                      />
                    </div>
                  ) : null}

                  <button
                    type="button"
                    onClick={() => handleRemove(idx)}
                    aria-label={`Удалить задачу ${row.number}`}
                    className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-[6px] transition-colors hover:bg-[var(--pf-surface-raised)]"
                    style={{ color: 'var(--pf-text-muted)' }}
                  >
                    <CloseIcon size={13} />
                  </button>
                </div>

                {hasErrors ? (
                  <div className="flex flex-wrap gap-1" role="group" aria-label={`Теги ошибок задачи ${row.number}`}>
                    {PROBLEM_ERROR_TAG_OPTIONS.map((tag) => {
                      const active = row.errorTags.includes(tag.id);
                      return (
                        <button
                          key={tag.id}
                          type="button"
                          onClick={() => toggleTag(idx, tag.id)}
                          className="pf-glass-btn h-6 rounded-[6px] px-2 text-[11px]"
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
                ) : null}

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px]">
                  <label className="inline-flex cursor-pointer items-center gap-1.5" style={{ color: 'var(--pf-text-secondary)' }}>
                    <input
                      type="checkbox"
                      checked={row.check30sPassed}
                      onChange={(e) => updateRow(idx, { check30sPassed: e.target.checked })}
                      className="h-3.5 w-3.5 rounded accent-[var(--pf-accent)]"
                    />
                    <span>Чек 30 сек: знак, размерность, коэфф.</span>
                  </label>

                  <div className="inline-flex items-center gap-1.5">
                    <label className="inline-flex cursor-pointer items-center gap-1.5" style={{ color: 'var(--pf-text-secondary)' }}>
                      <input
                        type="checkbox"
                        checked={row.addToResolveQueue}
                        onChange={(e) => updateRow(idx, { addToResolveQueue: e.target.checked })}
                        className="h-3.5 w-3.5 rounded accent-[var(--pf-accent)]"
                      />
                      <span>В очередь</span>
                    </label>
                    {row.addToResolveQueue ? (
                      <div className="inline-flex items-center gap-1">
                        {([7, 14] as const).map((days) => {
                          const selected = (row.resolveDelayDays ?? 7) === days;
                          return (
                            <button
                              key={days}
                              type="button"
                              onClick={() => updateRow(idx, { resolveDelayDays: days })}
                              className="pf-glass-btn h-5 rounded-[5px] px-1.5 text-[10px] font-medium"
                              style={{
                                backgroundColor: selected ? 'var(--pf-surface-raised)' : 'transparent',
                                borderColor: selected ? 'var(--pf-accent)' : 'var(--pf-hairline)',
                                color: selected ? 'var(--pf-text)' : 'var(--pf-text-muted)',
                              }}
                            >
                              +{days}д
                            </button>
                          );
                        })}
                      </div>
                    ) : null}
                  </div>
                </div>

                {hasErrors ? (
                  <input
                    type="text"
                    maxLength={MAX_PROBLEM_NOTE_LENGTH}
                    value={row.note ?? ''}
                    onChange={(e) => updateRow(idx, { note: e.target.value })}
                    placeholder="Коротко: где затык или ключевая идея"
                    className="glass-input h-7 w-full px-2.5 text-[12px]"
                  />
                ) : null}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
