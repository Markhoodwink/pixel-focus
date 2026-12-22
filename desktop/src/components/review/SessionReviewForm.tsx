import React, { useState } from 'react';
import {
  BREAK_CONTEXT_OPTIONS,
  BreakContext,
  canSaveSessionReview,
  CHECK_FORMAT_OPTIONS,
  CheckFormat,
  FATIGUE_AFTER_OPTIONS,
  FatigueLevel,
  FOCUS_QUALITY_OPTIONS,
  FocusMode,
  FocusQuality,
  FocusSession,
  isPhysicsMode,
  isVariantPhysicsMode,
  MAX_NEXT_STEP_LENGTH,
  MAX_TOPIC_LENGTH,
  OLYMPIAD_NAMES,
  OlympiadMeta,
  OlympiadName,
  SessionProblemEntry,
  SessionReviewPayload,
  supportsPerProblemInput,
} from '@pixel-focus/shared';
import { PixelButton } from '../PixelUI';
import { ProblemRowsEditor } from './ProblemRowsEditor';

interface SessionReviewFormProps {
  mode?: Partial<Pick<FocusMode, 'name' | 'workType' | 'physicsSubkind' | 'perProblemEnabled'>> | null;
  initial?: Partial<
    Pick<
      FocusSession,
      | 'topic'
      | 'olympiadMeta'
      | 'checkFormat'
      | 'focusQuality'
      | 'fatigueAfter'
      | 'breakContext'
      | 'nextStep'
      | 'note'
      | 'problems'
      | 'isDraft'
    >
  >;
  modeLabel?: string;
  submitLabel?: string;
  secondaryLabel?: string;
  onSave: (review: Omit<SessionReviewPayload, 'sessionId'>) => void;
  onSaveDraft: (partial: Omit<SessionReviewPayload, 'sessionId'>) => void;
  onCancel?: () => void;
}

export const SessionReviewForm: React.FC<SessionReviewFormProps> = ({
  mode,
  initial,
  modeLabel,
  submitLabel = 'Сохранить',
  secondaryLabel = 'Отложить в черновик',
  onSave,
  onSaveDraft,
  onCancel,
}) => {
  const isPhysics = isPhysicsMode(mode);
  const isVariant = isVariantPhysicsMode(mode);
  const canLogProblems = supportsPerProblemInput(mode);

  const [topic, setTopic] = useState(initial?.topic ?? initial?.note ?? '');
  const [olympiad, setOlympiad] = useState<OlympiadName | null>(
    initial?.olympiadMeta?.olympiad ?? null,
  );
  const [yearStage, setYearStage] = useState(initial?.olympiadMeta?.yearStage ?? '');
  const [variant, setVariant] = useState(initial?.olympiadMeta?.variant ?? '');
  const [checkFormat, setCheckFormat] = useState<CheckFormat | null>(
    initial?.checkFormat ?? null,
  );
  const [focusQuality, setFocusQuality] = useState<FocusQuality | null>(
    initial?.focusQuality ?? null,
  );
  const [fatigueAfter, setFatigueAfter] = useState<FatigueLevel | null>(
    initial?.fatigueAfter ?? null,
  );
  const [breakContext, setBreakContext] = useState<BreakContext | null>(
    initial?.breakContext ?? null,
  );
  const [nextStep, setNextStep] = useState(initial?.nextStep ?? '');
  const [problems, setProblems] = useState<SessionProblemEntry[]>(initial?.problems ?? []);
  const [showProblems, setShowProblems] = useState(
    Boolean(initial?.problems && initial.problems.length > 0),
  );

  const olympiadMeta: OlympiadMeta | null =
    isVariant && olympiad
      ? {
          olympiad,
          ...(yearStage.trim() ? { yearStage: yearStage.trim() } : {}),
          ...(variant.trim() ? { variant: variant.trim() } : {}),
        }
      : null;

  const canSave = canSaveSessionReview({
    focusQuality,
    topic,
    olympiadMeta,
    nextStep,
    note: topic,
  });

  const buildPayload = (isDraft: boolean): Omit<SessionReviewPayload, 'sessionId'> => ({
    topic: topic.trim() || null,
    note: topic.trim() || nextStep.trim() || null,
    olympiadMeta,
    checkFormat: isPhysics ? checkFormat : null,
    focusQuality,
    fatigueAfter,
    breakContext,
    nextStep: nextStep.trim() || null,
    problems: canLogProblems ? problems : undefined,
    isDraft,
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSave) return;
    onSave(buildPayload(false));
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-3 rounded-[10px] border p-3.5"
      style={{
        backgroundColor: 'var(--pf-bg)',
        borderColor: 'var(--pf-hairline-strong)',
      }}
      data-testid="session-review-form"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="text-[13px] font-medium" style={{ color: 'var(--pf-text)' }}>
            Итог сессии (20–30 сек)
          </div>
          {modeLabel ? (
            <div className="truncate text-[11px]" style={{ color: 'var(--pf-text-muted)' }}>
              {modeLabel}
            </div>
          ) : null}
        </div>
        {onCancel ? (
          <button
            type="button"
            onClick={onCancel}
            className="text-[12px] font-medium transition-colors hover:opacity-80"
            style={{ color: 'var(--pf-text-muted)' }}
          >
            Назад
          </button>
        ) : null}
      </div>

      {isVariant ? (
        <div className="space-y-2">
          <div className="text-[12px] font-medium" style={{ color: 'var(--pf-text-secondary)' }}>
            Олимпиада
          </div>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Выбор олимпиады">
            {OLYMPIAD_NAMES.map((name) => {
              const selected = olympiad === name;
              return (
                <button
                  key={name}
                  type="button"
                  onClick={() => setOlympiad(selected ? null : name)}
                  className="pf-glass-btn h-7 rounded-[7px] px-2.5 text-[12px] font-medium"
                  style={{
                    backgroundColor: selected ? 'var(--pf-surface-raised)' : 'transparent',
                    borderColor: selected ? 'var(--pf-accent)' : 'var(--pf-hairline)',
                    color: selected ? 'var(--pf-text)' : 'var(--pf-text-secondary)',
                  }}
                >
                  {name}
                </button>
              );
            })}
          </div>
          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              value={yearStage}
              onChange={(e) => setYearStage(e.target.value.slice(0, 40))}
              placeholder="Год / этап (2025 закл)"
              aria-label="Год и этап"
              className="glass-input h-8 px-2.5 text-[12px]"
            />
            <input
              type="text"
              value={variant}
              onChange={(e) => setVariant(e.target.value.slice(0, 24))}
              placeholder="Вариант (В2)"
              aria-label="Вариант"
              className="glass-input h-8 px-2.5 text-[12px]"
            />
          </div>
        </div>
      ) : (
        <div>
          <label
            htmlFor="review-topic-input"
            className="mb-1 block text-[12px] font-medium"
            style={{ color: 'var(--pf-text-secondary)' }}
          >
            Объект / тема
          </label>
          <input
            id="review-topic-input"
            type="text"
            maxLength={MAX_TOPIC_LENGTH}
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="Например: электростатика, задачи на диполи"
            className="glass-input h-8 w-full px-2.5 text-[13px]"
            autoFocus
          />
        </div>
      )}

      {isPhysics ? (
        <div>
          <div className="mb-1 text-[12px] font-medium" style={{ color: 'var(--pf-text-secondary)' }}>
            Формат проверки
          </div>
          <div className="grid grid-cols-3 gap-1.5" role="group" aria-label="Формат проверки">
            {CHECK_FORMAT_OPTIONS.map((opt) => {
              const selected = checkFormat === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setCheckFormat(selected ? null : opt.id)}
                  className="pf-glass-btn h-8 rounded-[7px] px-2 text-[12px] font-medium"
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
      ) : null}

      <div>
        <div className="mb-1 flex items-center justify-between text-[12px] font-medium">
          <span style={{ color: 'var(--pf-text-secondary)' }}>Качество фокуса *</span>
        </div>
        <div className="grid grid-cols-3 gap-1.5" role="group" aria-label="Качество фокуса">
          {FOCUS_QUALITY_OPTIONS.map((opt) => {
            const selected = focusQuality === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => setFocusQuality(selected ? null : opt.value)}
                className="pf-glass-btn h-8 rounded-[7px] px-2 text-[12px] font-medium"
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

      <div className="grid grid-cols-1 gap-3 min-[500px]:grid-cols-2">
        <div>
          <div className="mb-1 text-[12px] font-medium" style={{ color: 'var(--pf-text-secondary)' }}>
            Усталость после
          </div>
          <div className="grid grid-cols-3 gap-1.5" role="group" aria-label="Усталость после">
            {FATIGUE_AFTER_OPTIONS.map((opt) => {
              const selected = fatigueAfter === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setFatigueAfter(selected ? null : opt.value)}
                  className="pf-glass-btn h-8 rounded-[7px] px-1.5 text-[11px] font-medium"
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

        <div>
          <div className="mb-1 text-[12px] font-medium" style={{ color: 'var(--pf-text-secondary)' }}>
            Перерыв до/после
          </div>
          <div className="grid grid-cols-2 gap-1.5" role="group" aria-label="Тип перерыва">
            {BREAK_CONTEXT_OPTIONS.map((opt) => {
              const selected = breakContext === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setBreakContext(selected ? null : opt.id)}
                  className="pf-glass-btn h-7 rounded-[7px] px-2 text-[11px] font-medium"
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
      </div>

      <div>
        <label
          htmlFor="review-next-step-input"
          className="mb-1 block text-[12px] font-medium"
          style={{ color: 'var(--pf-text-secondary)' }}
        >
          Что не вышло / следующий шаг
        </label>
        <input
          id="review-next-step-input"
          type="text"
          maxLength={MAX_NEXT_STEP_LENGTH}
          value={nextStep}
          onChange={(e) => setNextStep(e.target.value)}
          placeholder="1 строка: куда двигаться дальше"
          className="glass-input h-8 w-full px-2.5 text-[13px]"
        />
      </div>

      {canLogProblems ? (
        <div className="space-y-2 border-t pt-2.5" style={{ borderColor: 'var(--pf-hairline)' }}>
          {!showProblems ? (
            <PixelButton
              size="xs"
              variant="secondary"
              onClick={() => setShowProblems(true)}
            >
              + Добавить задачи
            </PixelButton>
          ) : (
            <ProblemRowsEditor
              problems={problems}
              checkFormat={checkFormat}
              onChange={setProblems}
            />
          )}
        </div>
      ) : null}

      {!canSave ? (
        <div className="text-[11px]" style={{ color: 'var(--pf-text-muted)' }}>
          Выбери качество фокуса и укажи тему/олимпиаду или следующий шаг — либо отложи в черновик.
        </div>
      ) : null}

      <div className="grid grid-cols-2 gap-2 pt-0.5">
        <PixelButton type="submit" size="sm" variant="primary" disabled={!canSave}>
          {submitLabel}
        </PixelButton>
        <PixelButton
          type="button"
          size="sm"
          variant="neutral"
          onClick={() => onSaveDraft(buildPayload(true))}
        >
          {secondaryLabel}
        </PixelButton>
      </div>
    </form>
  );
};
