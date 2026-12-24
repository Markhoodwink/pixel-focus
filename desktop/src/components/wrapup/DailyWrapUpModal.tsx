import React, { useEffect, useMemo, useState } from 'react';
import {
  canSaveDailyWrapUp,
  computeDayTimerAnchor,
  DAILY_WRAPUP_BLOCKER_OPTIONS,
  DAILY_WRAPUP_ENERGY_OPTIONS,
  DAILY_WRAPUP_OUTCOME_OPTIONS,
  DailyWrapUp,
  DailyWrapUpBlocker,
  DailyWrapUpEnergy,
  DailyWrapUpOutcome,
  DailyWrapUpUpsertPayload,
  FocusMode,
  FocusSession,
  inferWorkType,
  MAX_OFF_TIMER_ARTIFACT_LENGTH,
  MAX_OFF_TIMER_DURATION_MIN,
  MAX_WRAPUP_MAIN_RESULT_LENGTH,
  MAX_WRAPUP_NEXT_STEP_LENGTH,
  MIN_OFF_TIMER_DURATION_MIN,
  OFF_TIMER_QUICK_MINUTES,
  OffTimerLogEntry,
  toLocalDateKey,
  WORK_TYPE_OPTIONS,
  WorkType,
} from '@pixel-focus/shared';
import { formatDateRu, formatShortDurationRu } from '../../utils/formatters';
import { CloseIcon } from '../Icons';
import { PixelButton, PixelModal } from '../PixelUI';

interface DailyWrapUpModalProps {
  open: boolean;
  initialDateKey: string;
  modes: FocusMode[];
  sessions: FocusSession[];
  dailyWrapUps?: Record<string, DailyWrapUp>;
  onClose: () => void;
  onSave: (payload: DailyWrapUpUpsertPayload) => Promise<void>;
  onEditDraftSession?: (sessionId: string) => void;
}

function makeEntryId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `off-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `off-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`;
}

function getYesterdayKey(base = new Date()): string {
  const y = new Date(base.getFullYear(), base.getMonth(), base.getDate() - 1);
  return toLocalDateKey(y);
}

export const DailyWrapUpModal: React.FC<DailyWrapUpModalProps> = ({
  open,
  initialDateKey,
  modes,
  sessions,
  dailyWrapUps,
  onClose,
  onSave,
  onEditDraftSession,
}) => {
  const now = new Date();
  const todayKey = toLocalDateKey(now);
  const yesterdayKey = getYesterdayKey(now);
  const canOfferYesterday = now.getHours() < 12 && !dailyWrapUps?.[yesterdayKey];

  const [dateKey, setDateKey] = useState(initialDateKey);
  const [dayOutcome, setDayOutcome] = useState<DailyWrapUpOutcome | null>(null);
  const [energyEvening, setEnergyEvening] = useState<DailyWrapUpEnergy | null>(null);
  const [blockers, setBlockers] = useState<DailyWrapUpBlocker[]>(['none']);
  const [offTimerEntries, setOffTimerEntries] = useState<OffTimerLogEntry[]>([]);
  const [mainResult, setMainResult] = useState('');
  const [nextDayFirstStep, setNextDayFirstStep] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setDateKey(initialDateKey);
  }, [open, initialDateKey]);

  useEffect(() => {
    if (!open) return;
    const existing = dailyWrapUps?.[dateKey];
    if (existing) {
      setDayOutcome(existing.dayOutcome);
      setEnergyEvening(existing.energyEvening);
      setBlockers(existing.blockers.length > 0 ? existing.blockers : ['none']);
      setOffTimerEntries(existing.offTimerEntries.map((e) => ({ ...e })));
      setMainResult(existing.mainResult);
      setNextDayFirstStep(existing.nextDayFirstStep ?? '');
    } else {
      setDayOutcome(null);
      setEnergyEvening(null);
      setBlockers(['none']);
      setOffTimerEntries([]);
      setMainResult('');
      setNextDayFirstStep('');
    }
  }, [open, dateKey, dailyWrapUps]);

  const anchor = useMemo(
    () => computeDayTimerAnchor(sessions, modes, dateKey),
    [sessions, modes, dateKey],
  );

  const toggleBlocker = (id: DailyWrapUpBlocker) => {
    setBlockers((prev) => {
      if (id === 'none') {
        return ['none'];
      }
      const withoutNone = prev.filter((b) => b !== 'none');
      if (withoutNone.includes(id)) {
        const next = withoutNone.filter((b) => b !== id);
        return next.length > 0 ? next : ['none'];
      }
      return [...withoutNone, id];
    });
  };

  const handleAddOffTimer = () => {
    const firstMode = modes[0];
    const modeId = firstMode?.id ?? 'custom';
    const modeName = firstMode?.name ?? 'Занятие вне таймера';
    const workType: WorkType = firstMode ? inferWorkType(firstMode) : 'active';
    setOffTimerEntries((prev) => [
      ...prev,
      {
        id: makeEntryId(),
        modeId,
        modeName,
        workType,
        durationMin: 25,
        artifact: '',
      },
    ]);
  };

  const updateOffTimer = (id: string, patch: Partial<OffTimerLogEntry>) => {
    setOffTimerEntries((prev) =>
      prev.map((row) => (row.id === id ? { ...row, ...patch } : row)),
    );
  };

  const removeOffTimer = (id: string) => {
    setOffTimerEntries((prev) => prev.filter((row) => row.id !== id));
  };

  const hasEmptyArtifact = offTimerEntries.some((row) => row.artifact.trim().length === 0);
  const canSave = canSaveDailyWrapUp({
    dayOutcome,
    energyEvening,
    mainResult,
    offTimerEntries,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSave || !dayOutcome || !energyEvening || saving) return;
    setSaving(true);
    try {
      await onSave({
        dateKey,
        dayOutcome,
        energyEvening,
        blockers,
        offTimerEntries: offTimerEntries.map((row) => ({
          ...row,
          durationMin: Math.max(
            MIN_OFF_TIMER_DURATION_MIN,
            Math.min(MAX_OFF_TIMER_DURATION_MIN, Math.round(row.durationMin || 25)),
          ),
          artifact: row.artifact.trim(),
        })),
        mainResult: mainResult.trim(),
        nextDayFirstStep: nextDayFirstStep.trim() || null,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const anchorSummary =
    anchor.byMode.length > 0
      ? anchor.byMode
          .map((item) => `${item.modeName} ${formatShortDurationRu(item.totalSec)}`)
          .join(', ')
      : 'сессий по таймеру пока нет';

  const resultRequired = dayOutcome === 'done' || dayOutcome === 'partial';

  return (
    <PixelModal
      open={open}
      size="lg"
      title={`Итоги дня · ${formatDateRu(dateKey)}`}
      onClose={onClose}
    >
      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
        {canOfferYesterday && (initialDateKey === todayKey || initialDateKey === yesterdayKey) ? (
          <div className="flex items-center justify-between gap-2">
            <span className="text-[12px]" style={{ color: 'var(--pf-text-muted)' }}>
              Можно закрыть вчерашний день до полудня
            </span>
            <div className="pf-glass-segmented">
              <button
                type="button"
                onClick={() => setDateKey(todayKey)}
                className={`pf-glass-segmented-btn ${
                  dateKey === todayKey ? 'pf-glass-segmented-btn-active' : ''
                }`}
              >
                Сегодня
              </button>
              <button
                type="button"
                onClick={() => setDateKey(yesterdayKey)}
                className={`pf-glass-segmented-btn ${
                  dateKey === yesterdayKey ? 'pf-glass-segmented-btn-active' : ''
                }`}
              >
                Вчера
              </button>
            </div>
          </div>
        ) : null}

        {/* 1. Fact Anchor Strip */}
        <div
          className="space-y-1.5 rounded-[10px] border px-3.5 py-2.5"
          style={{ borderColor: 'var(--pf-hairline)', backgroundColor: 'var(--pf-bg)' }}
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <span className="text-[13px] font-medium">
              По таймеру за день:{' '}
              <span className="font-mono-meta tabular-nums">
                {formatShortDurationRu(anchor.totalTimerSec)}
              </span>
            </span>
            <span className="text-[12px]" style={{ color: 'var(--pf-text-muted)' }}>
              {anchorSummary}
            </span>
          </div>
          {anchor.draftSessions.length > 0 ? (
            <div className="flex flex-wrap items-center justify-between gap-2 text-[12px]">
              <span style={{ color: 'var(--pf-text-muted)' }}>
                Незаполненных черновиков: {anchor.draftSessions.length}
              </span>
              {onEditDraftSession ? (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onEditDraftSession(anchor.draftSessions[0].id);
                  }}
                  className="font-medium underline-offset-2 hover:underline"
                  style={{ color: 'var(--pf-accent)' }}
                >
                  Открыть первый черновик
                </button>
              ) : null}
            </div>
          ) : null}
        </div>

        {/* 2. Off-Timer Approaches (Collapsible / compact) */}
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[13px] font-medium">Вне таймера (по памяти)</span>
            <PixelButton size="xs" variant="secondary" onClick={handleAddOffTimer}>
              + Добавить подход вне таймера
            </PixelButton>
          </div>

          {offTimerEntries.length > 0 ? (
            <div className="space-y-2.5">
              {offTimerEntries.map((row, idx) => {
                const isMissingArtifact = row.artifact.trim().length === 0;
                return (
                  <div
                    key={row.id}
                    className="space-y-2 rounded-[10px] border p-3"
                    style={{
                      borderColor: isMissingArtifact
                        ? 'var(--pf-warning)'
                        : 'var(--pf-hairline)',
                      backgroundColor: 'var(--pf-bg)',
                    }}
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        aria-label={`Режим подхода ${idx + 1}`}
                        value={row.modeId}
                        onChange={(e) => {
                          const nextModeId = e.target.value;
                          const matched = modes.find((m) => m.id === nextModeId);
                          updateOffTimer(row.id, {
                            modeId: nextModeId,
                            modeName: matched?.name ?? 'Занятие вне таймера',
                            workType: matched ? inferWorkType(matched) : row.workType,
                          });
                        }}
                        className="glass-input h-8 min-w-[140px] flex-1 px-2 text-[13px]"
                      >
                        {modes.map((mode) => (
                          <option key={mode.id} value={mode.id}>
                            {mode.name}
                          </option>
                        ))}
                        <option value="custom">Другое занятие</option>
                      </select>

                      <select
                        aria-label={`Тип нагрузки подхода ${idx + 1}`}
                        value={row.workType}
                        onChange={(e) =>
                          updateOffTimer(row.id, { workType: e.target.value as WorkType })
                        }
                        className="glass-input h-8 px-2 text-[12px]"
                      >
                        {WORK_TYPE_OPTIONS.map((opt) => (
                          <option key={opt.id} value={opt.id}>
                            {opt.label}
                          </option>
                        ))}
                      </select>

                      <button
                        type="button"
                        onClick={() => removeOffTimer(row.id)}
                        aria-label={`Удалить подход ${idx + 1}`}
                        className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[6px] border transition-colors hover:bg-[var(--pf-surface-raised)]"
                        style={{
                          borderColor: 'var(--pf-hairline)',
                          color: 'var(--pf-text-muted)',
                        }}
                      >
                        <CloseIcon size={14} />
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      {OFF_TIMER_QUICK_MINUTES.map((mins) => (
                        <PixelButton
                          key={mins}
                          size="xs"
                          variant={row.durationMin === mins ? 'primary' : 'neutral'}
                          onClick={() => updateOffTimer(row.id, { durationMin: mins })}
                        >
                          {mins}м
                        </PixelButton>
                      ))}
                      <div className="ml-auto flex items-center gap-1.5">
                        <input
                          type="number"
                          aria-label={`Минуты подхода ${idx + 1}`}
                          min={MIN_OFF_TIMER_DURATION_MIN}
                          max={MAX_OFF_TIMER_DURATION_MIN}
                          value={row.durationMin}
                          onChange={(e) => {
                            const parsed = Number(e.target.value);
                            if (Number.isFinite(parsed)) {
                              updateOffTimer(row.id, {
                                durationMin: Math.max(
                                  MIN_OFF_TIMER_DURATION_MIN,
                                  Math.min(MAX_OFF_TIMER_DURATION_MIN, Math.round(parsed)),
                                ),
                              });
                            }
                          }}
                          className="glass-input font-mono-meta h-7 w-16 px-2 text-right text-[12px] tabular-nums"
                        />
                        <span className="text-[12px]" style={{ color: 'var(--pf-text-muted)' }}>
                          мин
                        </span>
                      </div>
                    </div>

                    <input
                      type="text"
                      aria-label={`Результат подхода ${idx + 1}`}
                      maxLength={MAX_OFF_TIMER_ARTIFACT_LENGTH}
                      value={row.artifact}
                      onChange={(e) => updateOffTimer(row.id, { artifact: e.target.value })}
                      placeholder="Конкретно что сделано? Напр.: 2 задачи на динамику / 25 карточек"
                      className="glass-input h-8 w-full px-2.5 text-[13px]"
                    />
                  </div>
                );
              })}
              <p className="text-[11px]" style={{ color: 'var(--pf-text-muted)' }}>
                Хранится отдельно от таймера, чтобы не искажать точную статистику.
              </p>
            </div>
          ) : null}
        </div>

        {/* 3. 1-Tap Day Evaluation */}
        <div className="space-y-3 border-t pt-3" style={{ borderColor: 'var(--pf-hairline)' }}>
          <div className="space-y-1.5">
            <div className="text-[13px] font-medium">Итог дня</div>
            <div className="grid grid-cols-1 gap-1.5 min-[460px]:grid-cols-3">
              {DAILY_WRAPUP_OUTCOME_OPTIONS.map((opt) => (
                <PixelButton
                  key={opt.id}
                  size="sm"
                  variant={dayOutcome === opt.id ? 'primary' : 'neutral'}
                  onClick={() => setDayOutcome(opt.id)}
                >
                  {opt.label}
                </PixelButton>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="text-[13px] font-medium">Энергия вечером</div>
            <div className="grid grid-cols-3 gap-1.5">
              {DAILY_WRAPUP_ENERGY_OPTIONS.map((opt) => (
                <PixelButton
                  key={opt.value}
                  size="sm"
                  variant={energyEvening === opt.value ? 'primary' : 'neutral'}
                  onClick={() => setEnergyEvening(opt.value)}
                >
                  {opt.label}
                </PixelButton>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="text-[13px] font-medium">Главный затык</div>
            <div className="flex flex-wrap gap-1.5">
              {DAILY_WRAPUP_BLOCKER_OPTIONS.map((opt) => {
                const active = blockers.includes(opt.id);
                return (
                  <PixelButton
                    key={opt.id}
                    size="xs"
                    variant={active ? 'primary' : 'neutral'}
                    onClick={() => toggleBlocker(opt.id)}
                  >
                    {opt.label}
                  </PixelButton>
                );
              })}
            </div>
          </div>
        </div>

        {/* 4. Two Crisp 1-Line Anchors */}
        <div className="space-y-3 border-t pt-3" style={{ borderColor: 'var(--pf-hairline)' }}>
          <div>
            <label htmlFor="wrapup-main-result" className="mb-1 block text-[13px] font-medium">
              Главный факт дня{resultRequired ? '' : ' (опционально)'}
            </label>
            <input
              id="wrapup-main-result"
              type="text"
              maxLength={MAX_WRAPUP_MAIN_RESULT_LENGTH}
              value={mainResult}
              onChange={(e) => setMainResult(e.target.value)}
              placeholder="Конкретный результат, без «просто поботал»"
              className="glass-input h-9 w-full px-3 text-[13px]"
            />
          </div>

          <div>
            <label htmlFor="wrapup-next-step" className="mb-1 block text-[13px] font-medium">
              Первый шаг на завтра (опционально)
            </label>
            <input
              id="wrapup-next-step"
              type="text"
              maxLength={MAX_WRAPUP_NEXT_STEP_LENGTH}
              value={nextDayFirstStep}
              onChange={(e) => setNextDayFirstStep(e.target.value)}
              placeholder="С чего начнёшь завтра (покажется утром на экране фокуса)"
              className="glass-input h-9 w-full px-3 text-[13px]"
            />
          </div>
        </div>

        {hasEmptyArtifact ? (
          <div className="text-[12px] font-medium" style={{ color: 'var(--pf-warning)' }}>
            Укажи конкретный результат для каждого подхода вне таймера или удали пустую строку.
          </div>
        ) : null}

        <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
          <PixelButton size="sm" variant="neutral" onClick={onClose}>
            Отмена
          </PixelButton>
          <PixelButton
            type="submit"
            size="sm"
            variant="primary"
            disabled={!canSave || saving}
          >
            {saving ? 'Сохранение…' : 'Сохранить итоги дня'}
          </PixelButton>
        </div>
      </form>
    </PixelModal>
  );
};
