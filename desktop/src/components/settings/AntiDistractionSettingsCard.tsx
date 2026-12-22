import React, { useState } from 'react';
import {
  DistractionMatchTarget,
  DistractionRule,
  MAX_MUSIC_PATTERN_LENGTH,
  MAX_MUSIC_WHITELIST_PATTERNS,
  MAX_SHIELD_START_GRACE_SEC,
  normalizeMessengerSnoozeLimit,
  normalizeMusicWhitelistPatterns,
  normalizeShieldStartGraceSec,
  SyncedSettings,
} from '@pixel-focus/shared';
import type { WatcherStatusInfo } from '../../../electron/windowsWatcher';
import { PixelBadge, PixelButton, PixelCard, PixelToggle } from '../PixelUI';

interface AntiDistractionSettingsCardProps {
  settings: SyncedSettings;
  watcherStatus: WatcherStatusInfo;
  onUpdateSettings: (patch: Partial<Omit<SyncedSettings, 'updatedAt'>>) => Promise<void>;
  onUpdateRules: (rules: DistractionRule[]) => Promise<void>;
  onTestOverlay: () => void;
}

const MATCH_TARGET_LABEL: Record<DistractionMatchTarget, string> = {
  process: 'Процесс (.exe)',
  title: 'Заголовок окна',
  both: 'Процесс или заголовок',
};

export const AntiDistractionSettingsCard: React.FC<AntiDistractionSettingsCardProps> = ({
  settings,
  watcherStatus,
  onUpdateSettings,
  onUpdateRules,
  onTestOverlay,
}) => {
  const [newRuleLabel, setNewRuleLabel] = useState('');
  const [newRulePattern, setNewRulePattern] = useState('');
  const [newRuleTarget, setNewRuleTarget] = useState<DistractionMatchTarget>('process');
  const [ruleError, setRuleError] = useState<string | null>(null);
  const [musicInput, setMusicInput] = useState('');
  const [musicError, setMusicError] = useState<string | null>(null);

  const graceSec = normalizeShieldStartGraceSec(settings.shieldStartGraceSec);
  const messengerLimit = normalizeMessengerSnoozeLimit(settings.messengerSnoozeLimitPerBlock);
  const musicPatterns = normalizeMusicWhitelistPatterns(settings.musicWhitelistPatterns);

  const handleAddRule = async (e: React.FormEvent) => {
    e.preventDefault();
    const pattern = newRulePattern.trim();
    if (!pattern) {
      setRuleError('Укажи ключевое слово или имя процесса');
      return;
    }
    const label = newRuleLabel.trim() || pattern;
    const rule: DistractionRule = {
      id: `rule-${Date.now()}`,
      label,
      pattern,
      matchTarget: newRuleTarget,
      enabled: true,
    };
    await onUpdateRules([...settings.distractionRules, rule]);
    setNewRuleLabel('');
    setNewRulePattern('');
    setRuleError(null);
  };

  const handleAddMusicPattern = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = musicInput.trim().slice(0, MAX_MUSIC_PATTERN_LENGTH).trim();
    if (!trimmed) {
      setMusicError('Введи часть заголовка видео, канала или URL');
      return;
    }
    if (musicPatterns.length >= MAX_MUSIC_WHITELIST_PATTERNS) {
      setMusicError(`Можно добавить не более ${MAX_MUSIC_WHITELIST_PATTERNS} шаблонов`);
      return;
    }
    const next = normalizeMusicWhitelistPatterns([...musicPatterns, trimmed]);
    await onUpdateSettings({ musicWhitelistPatterns: next });
    setMusicInput('');
    setMusicError(null);
  };

  const handleRemoveMusicPattern = async (pattern: string) => {
    const next = musicPatterns.filter((item) => item !== pattern);
    await onUpdateSettings({ musicWhitelistPatterns: next });
  };

  return (
    <PixelCard alt className="p-5">
      <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-[16px] font-medium leading-snug">
          Список отвлечений (анти-отвлечение)
        </h3>
        <PixelButton size="sm" variant="secondary" onClick={onTestOverlay}>
          Проверить шторку
        </PixelButton>
      </div>
      <p className="mb-3 text-[13px] leading-relaxed" style={{ color: 'var(--pf-text-muted)' }}>
        Во время активной фокус-сессии PixelFocus отслеживает активное окно Windows и напоминает вернуться к задаче.
      </p>
      <div
        className="mb-3 flex flex-wrap items-center gap-2 rounded-[8px] border px-3 py-2 text-[13px]"
        style={{ borderColor: 'var(--pf-hairline)', backgroundColor: 'var(--pf-bg)' }}
      >
        <span className="font-medium">Статус наблюдателя:</span>
        {watcherStatus.state === 'active' ? (
          <PixelBadge tone="success">Активен</PixelBadge>
        ) : watcherStatus.state === 'error' ? (
          <PixelBadge tone="accent">
            Ошибка ({watcherStatus.error || 'сбой наблюдателя'})
          </PixelBadge>
        ) : (
          <PixelBadge tone="neutral">Ожидание фокуса</PixelBadge>
        )}
      </div>

      <div className="space-y-3 border-b pb-4" style={{ borderColor: 'var(--pf-hairline)' }}>
        <PixelToggle
          checked={settings.antiDistractionEnabled}
          onChange={(checked) => void onUpdateSettings({ antiDistractionEnabled: checked })}
          label="Включить защиту от отвлечений"
          description="Наблюдатель работает только во время активного фокуса (проверка каждые 250 мс и шторка)"
        />
        <PixelToggle
          checked={settings.minimizeOnReturn}
          onChange={(checked) => void onUpdateSettings({ minimizeOnReturn: checked })}
          label="Сворачивать отвлекающее окно при возврате"
          description="При нажатии «Свернуть окно» автоматически сворачивать отвлекающее окно"
        />

        <div className="flex flex-wrap items-center justify-between gap-3 py-1">
          <div className="min-w-0">
            <div className="text-[14px] font-medium leading-snug">Буфер старта щита (сек)</div>
            <div className="text-[13px]" style={{ color: 'var(--pf-text-muted)' }}>
              Первые N секунд после старта блока щит не блокирует и не логирует отвлечения
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            {[0, 30, 60, 120].map((preset) => (
              <PixelButton
                key={preset}
                size="xs"
                variant={graceSec === preset ? 'primary' : 'neutral'}
                onClick={() => void onUpdateSettings({ shieldStartGraceSec: preset })}
              >
                {preset}с
              </PixelButton>
            ))}
            <input
              type="number"
              min={0}
              max={MAX_SHIELD_START_GRACE_SEC}
              aria-label="Буфер старта щита в секундах"
              value={graceSec}
              onChange={(e) =>
                void onUpdateSettings({
                  shieldStartGraceSec: normalizeShieldStartGraceSec(Number(e.target.value)),
                })
              }
              className="glass-input h-8 w-20 px-2 text-center text-[13px] font-medium tabular-nums"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 py-1">
          <div className="min-w-0">
            <div className="text-[14px] font-medium leading-snug">
              Лимит «Отложить» для мессенджеров за блок
            </div>
            <div className="text-[13px]" style={{ color: 'var(--pf-text-muted)' }}>
              Telegram, WhatsApp, Discord, VK Messenger (0 — полностью убрать откладывание)
            </div>
          </div>
          <div className="flex items-center gap-1.5" role="group" aria-label="Лимит откладывания мессенджеров">
            {[0, 1, 2].map((val) => (
              <PixelButton
                key={val}
                size="xs"
                variant={messengerLimit === val ? 'primary' : 'neutral'}
                onClick={() => void onUpdateSettings({ messengerSnoozeLimitPerBlock: val })}
              >
                {val}
              </PixelButton>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 py-1">
          <div className="min-w-0">
            <div className="text-[14px] font-medium leading-snug">Отсрочка напоминания (мин)</div>
            <div className="text-[13px]" style={{ color: 'var(--pf-text-muted)' }}>
              Сколько минут не тревожить после кнопки «Ещё N мин»
            </div>
          </div>
          <input
            type="number"
            min={1}
            max={60}
            aria-label="Минуты отсрочки"
            value={settings.snoozeMinutes}
            onChange={(e) =>
              void onUpdateSettings({
                snoozeMinutes: Math.max(1, Math.min(60, Number(e.target.value) || 5)),
              })
            }
            className="glass-input h-8 w-20 px-2 text-center text-[14px] font-medium tabular-nums"
          />
        </div>

        {/* Music whitelist slot */}
        <div className="space-y-2 border-t pt-3" style={{ borderColor: 'var(--pf-hairline)' }}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-[14px] font-medium leading-snug">
                Слот фоновой музыки / белый список (заголовок или URL)
              </div>
              <div className="text-[13px]" style={{ color: 'var(--pf-text-muted)' }}>
                Совпадающие окна YouTube и браузера не блокируются и не попадают в отвлечения
              </div>
            </div>
            <span className="font-mono-meta text-[12px]" style={{ color: 'var(--pf-text-muted)' }}>
              {musicPatterns.length} / {MAX_MUSIC_WHITELIST_PATTERNS}
            </span>
          </div>

          {musicPatterns.length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              {musicPatterns.map((pattern) => (
                <span
                  key={pattern}
                  className="inline-flex items-center gap-1.5 rounded-[8px] border px-2.5 py-1 text-[12px]"
                  style={{ borderColor: 'var(--pf-hairline)', backgroundColor: 'var(--pf-bg)' }}
                >
                  <span className="max-w-[260px] truncate">{pattern}</span>
                  <button
                    type="button"
                    aria-label={`Удалить ${pattern} из белого списка музыки`}
                    onClick={() => void handleRemoveMusicPattern(pattern)}
                    className="font-medium opacity-70 hover:opacity-100"
                    style={{ color: 'var(--pf-danger)' }}
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          ) : null}

          <form onSubmit={(e) => void handleAddMusicPattern(e)} className="flex flex-wrap gap-2">
            <input
              type="text"
              value={musicInput}
              maxLength={MAX_MUSIC_PATTERN_LENGTH}
              onChange={(e) => setMusicInput(e.target.value)}
              placeholder="Например: lofi hip hop radio, ambient study"
              aria-label="Добавить в белый список музыки"
              className="glass-input h-9 min-w-[200px] flex-1 px-3 text-[13px]"
            />
            <PixelButton
              type="submit"
              size="sm"
              variant="secondary"
              disabled={musicPatterns.length >= MAX_MUSIC_WHITELIST_PATTERNS}
            >
              + В белый список
            </PixelButton>
          </form>
          {musicError ? (
            <div className="text-[12px] font-medium" style={{ color: 'var(--pf-danger)' }}>
              {musicError}
            </div>
          ) : null}
        </div>
      </div>

      <div className="mt-3 space-y-1.5">
        {settings.distractionRules.map((rule) => (
          <div
            key={rule.id}
            className="flex flex-wrap items-center justify-between gap-2 rounded-[8px] border px-3 py-2"
            style={{ borderColor: 'var(--pf-hairline)', backgroundColor: 'var(--pf-bg)' }}
          >
            <div className="flex min-w-0 flex-wrap items-center gap-2">
              <input
                type="checkbox"
                checked={rule.enabled}
                onChange={() =>
                  void onUpdateRules(
                    settings.distractionRules.map((r) =>
                      r.id === rule.id ? { ...r, enabled: !r.enabled } : r,
                    ),
                  )
                }
                aria-label={`Включить правило ${rule.label}`}
              />
              <span className="text-[14px] font-medium">{rule.label}</span>
              <span className="font-mono-meta break-all text-[12px]" style={{ color: 'var(--pf-text-muted)' }}>
                ({rule.pattern} · {MATCH_TARGET_LABEL[rule.matchTarget]})
              </span>
            </div>
            <PixelButton
              size="xs"
              variant="danger"
              onClick={() =>
                void onUpdateRules(settings.distractionRules.filter((r) => r.id !== rule.id))
              }
            >
              Удалить
            </PixelButton>
          </div>
        ))}
      </div>

      <form
        onSubmit={(e) => void handleAddRule(e)}
        className="mt-3 grid grid-cols-1 gap-2 min-[540px]:grid-cols-2 min-[760px]:grid-cols-4"
      >
        <input
          type="text"
          value={newRuleLabel}
          onChange={(e) => setNewRuleLabel(e.target.value)}
          placeholder="Название (напр. Reddit)"
          className="glass-input h-9 px-3 text-[13px]"
        />
        <input
          type="text"
          value={newRulePattern}
          onChange={(e) => setNewRulePattern(e.target.value)}
          placeholder="Ключевое слово / процесс"
          className="glass-input h-9 px-3 text-[13px]"
        />
        <select
          aria-label="Где искать совпадение"
          value={newRuleTarget}
          onChange={(e) => setNewRuleTarget(e.target.value as DistractionMatchTarget)}
          className="glass-input h-9 px-2.5 text-[13px]"
        >
          <option value="process">Процесс (.exe)</option>
          <option value="title">Заголовок окна</option>
          <option value="both">Процесс или заголовок</option>
        </select>
        <PixelButton type="submit" size="sm" variant="primary" className="h-9">
          + Добавить правило
        </PixelButton>
      </form>
      {ruleError ? (
        <div className="mt-1.5 text-[13px] font-medium" style={{ color: 'var(--pf-danger)' }}>
          {ruleError}
        </div>
      ) : null}
    </PixelCard>
  );
};
