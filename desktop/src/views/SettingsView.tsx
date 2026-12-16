import React, { useEffect, useState } from 'react';
import {
  AmbientSoundId,
  APP_VERSION,
  DistractionMatchTarget,
  DistractionRule,
  InterfaceStyle,
  MAX_DAILY_GOAL_MINUTES,
  MIN_DAILY_GOAL_MINUTES,
  normalizeInterfaceStyle,
  SyncConnectionStatus,
  THEME_LIST,
} from '@pixel-focus/shared';
import { AMBIENT_SOUND_LABELS } from '../audio/ambientAudioEngine';
import { CHANGELOG } from '../changelog';
import {
  PixelBadge,
  PixelButton,
  PixelCard,
  PixelToggle,
  SchemeToggleButton,
} from '../components/PixelUI';
import { usePixelFocus } from '../hooks/usePixelFocus';
import { useInterfaceStyle } from '../theme/interfaceStyleContext';

interface SettingsViewProps {
  controller: ReturnType<typeof usePixelFocus>;
}

const SYNC_STATUS_LABEL: Record<
  SyncConnectionStatus,
  { text: string; tone: 'success' | 'warning' | 'accent' | 'neutral' }
> = {
  connected: { text: 'Подключено (Live)', tone: 'success' },
  connecting: { text: 'Подключение...', tone: 'warning' },
  disconnected: { text: 'Офлайн', tone: 'neutral' },
  auth_error: { text: 'Ошибка токена (401)', tone: 'accent' },
  error: { text: 'Нет связи', tone: 'warning' },
};

const MATCH_TARGET_LABEL: Record<DistractionMatchTarget, string> = {
  process: 'Процесс (.exe)',
  title: 'Заголовок окна',
  both: 'Процесс или заголовок',
};

const STYLE_OPTIONS: ReadonlyArray<{
  id: InterfaceStyle;
  title: string;
  description: string;
}> = [
  {
    id: 'glass',
    title: 'Стекло (Glassmorphism)',
    description: 'Матовое тёмное и светлое стекло, плавный светящийся Огонёк и Bento-компоновка',
  },
  {
    id: 'pixel',
    title: 'Пиксельный (Ретро)',
    description: 'Классическая пиксельная графика, чёткие грани и ретро-сцены',
  },
];

export const SettingsView: React.FC<SettingsViewProps> = ({ controller }) => {
  const isGlass = useInterfaceStyle() === 'glass';
  const { state, localConfig, syncStatus, syncError, pendingCount, watcherStatus, isPackaged } =
    controller.snapshot;
  const { settings } = state;
  const currentInterfaceStyle = normalizeInterfaceStyle(settings.interfaceStyle);

  const [serverUrl, setServerUrl] = useState(localConfig.serverUrl);
  const [syncToken, setSyncToken] = useState(localConfig.syncToken);
  const [syncSavedMsg, setSyncSavedMsg] = useState<string | null>(null);

  const [newRuleLabel, setNewRuleLabel] = useState('');
  const [newRulePattern, setNewRulePattern] = useState('');
  const [newRuleTarget, setNewRuleTarget] = useState<DistractionMatchTarget>('process');
  const [ruleError, setRuleError] = useState<string | null>(null);

  useEffect(() => {
    setServerUrl(localConfig.serverUrl);
    setSyncToken(localConfig.syncToken);
  }, [localConfig.serverUrl, localConfig.syncToken]);

  const handleSaveSync = async (e: React.FormEvent) => {
    e.preventDefault();
    await controller.updateLocalConfig({
      serverUrl: serverUrl.trim(),
      syncToken: syncToken.trim(),
    });
    setSyncSavedMsg('Настройки синхронизации сохранены.');
    window.setTimeout(() => setSyncSavedMsg(null), 2500);
  };

  const handleAddRule = async (e: React.FormEvent) => {
    e.preventDefault();
    const pattern = newRulePattern.trim();
    if (!pattern) {
      setRuleError('Укажите ключевое слово или имя процесса.');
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
    await controller.updateDistractionRules([...settings.distractionRules, rule]);
    setNewRuleLabel('');
    setNewRulePattern('');
    setRuleError(null);
  };

  const handleToggleRule = async (ruleId: string) => {
    const next = settings.distractionRules.map((r) =>
      r.id === ruleId ? { ...r, enabled: !r.enabled } : r,
    );
    await controller.updateDistractionRules(next);
  };

  const handleDeleteRule = async (ruleId: string) => {
    const next = settings.distractionRules.filter((r) => r.id !== ruleId);
    await controller.updateDistractionRules(next);
  };

  const statusMeta = SYNC_STATUS_LABEL[syncStatus];

  return (
    <div className="space-y-4">
      <PixelCard alt className="p-4 sm:p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0">
            <h3 className={isGlass ? 'text-[18px] font-semibold leading-snug' : 'text-[19px] font-bold leading-snug'}>
              Стиль интерфейса и тема
            </h3>
            <p className="text-[14px] leading-relaxed" style={{ color: 'var(--pf-text-muted)' }}>
              Переключайте современный Glassmorphism или классический пиксельный стиль, сцену и палитру.
            </p>
          </div>
          <SchemeToggleButton
            colorScheme={settings.colorScheme}
            onToggle={() => void controller.toggleColorScheme()}
          />
        </div>

        <div className="mb-4">
          <div className="mb-2 text-[14px] font-bold">Стиль интерфейса</div>
          <div className="grid grid-cols-1 gap-3 min-[680px]:grid-cols-3">
            {STYLE_OPTIONS.map((option) => {
              const active = currentInterfaceStyle === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => void controller.updateSettings({ interfaceStyle: option.id })}
                  className={`${
                    isGlass ? 'pf-glass-btn rounded-2xl' : 'pixel-btn'
                  } flex flex-col items-start gap-1.5 p-3.5 text-left`}
                  style={
                    isGlass
                      ? {
                          background: active
                            ? 'var(--pf-glass-chip-active-bg)'
                            : 'var(--pf-glass-inset-bg)',
                          borderColor: active
                            ? 'var(--pf-glass-chip-active-border)'
                            : 'var(--pf-glass-border)',
                          color: 'var(--pf-text)',
                          boxShadow: active ? '0 0 18px rgba(255, 158, 0, 0.14)' : 'none',
                        }
                      : {
                          backgroundColor: active ? 'var(--pf-header-bg)' : 'var(--pf-surface)',
                          color: 'var(--pf-text)',
                        }
                  }
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <span className="text-[15px] font-bold leading-snug">{option.title}</span>
                    {active ? <PixelBadge tone="accent">Активен</PixelBadge> : null}
                  </div>
                  <p className="text-[13px] leading-relaxed" style={{ color: 'var(--pf-text-muted)' }}>
                    {option.description}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 min-[680px]:grid-cols-3">
          {THEME_LIST.map((theme) => {
            const active = settings.themeId === theme.id;
            return (
              <button
                key={theme.id}
                type="button"
                onClick={() => void controller.updateSettings({ themeId: theme.id })}
                className={`${
                  isGlass ? 'pf-glass-btn rounded-2xl' : 'pixel-btn'
                } flex flex-col items-start gap-2 p-3.5 text-left`}
                style={
                  isGlass
                    ? {
                        background: active
                          ? 'var(--pf-glass-chip-active-bg)'
                          : 'var(--pf-glass-inset-bg)',
                        borderColor: active
                          ? 'var(--pf-glass-chip-active-border)'
                          : 'var(--pf-glass-border)',
                        color: 'var(--pf-text)',
                      }
                    : {
                        backgroundColor: active ? 'var(--pf-header-bg)' : 'var(--pf-surface)',
                        color: 'var(--pf-text)',
                      }
                }
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <span className="text-[16px] font-bold leading-snug">{theme.name}</span>
                  {active ? <PixelBadge tone="accent">Выбрана</PixelBadge> : null}
                </div>
                <p className="text-[14px] leading-relaxed" style={{ color: 'var(--pf-text-muted)' }}>
                  {theme.description}
                </p>
                <div className="flex gap-1.5">
                  {theme.swatches.map((hex) => (
                    <span
                      key={hex}
                      className={`inline-block h-4 w-4 border ${isGlass ? 'rounded-full' : ''}`}
                      style={{ borderColor: 'var(--pf-border)', backgroundColor: hex }}
                    />
                  ))}
                </div>
              </button>
            );
          })}
        </div>

        <div className={`mt-4 space-y-4 pt-3 ${isGlass ? 'border-t' : 'border-t-2'}`} style={{ borderColor: 'var(--pf-border)' }}>
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-[15px] font-bold leading-snug">Цель дня (минут)</div>
                <div className="text-[13px]" style={{ color: 'var(--pf-text-muted)' }}>
                  Дневной ориентир фокуса для прогресс-кольца и достижения «Цель дня».
                </div>
              </div>
              <span className="text-[15px] font-bold tabular-nums" style={{ color: 'var(--pf-accent)' }}>
                {settings.dailyGoalMinutes} мин
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="range"
                aria-label="Цель дня в минутах"
                min={MIN_DAILY_GOAL_MINUTES}
                max={MAX_DAILY_GOAL_MINUTES}
                step={15}
                value={settings.dailyGoalMinutes}
                onChange={(e) =>
                  void controller.updateSettings({
                    dailyGoalMinutes: Number(e.target.value),
                  })
                }
                className="min-w-[160px] flex-1 cursor-pointer accent-amber-500"
              />
              {[60, 120, 180, 240].map((preset) => (
                <PixelButton
                  key={preset}
                  size="xs"
                  variant={settings.dailyGoalMinutes === preset ? 'primary' : 'neutral'}
                  onClick={() => void controller.updateSettings({ dailyGoalMinutes: preset })}
                >
                  {preset}м
                </PixelButton>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-[15px] font-bold leading-snug">Фоновый звук фокуса</div>
                <div className="text-[13px]" style={{ color: 'var(--pf-text-muted)' }}>
                  Офлайн-генерация Web Audio: работает только во время активной сессии.
                </div>
              </div>
              <span className="text-[13px] font-bold tabular-nums" style={{ color: 'var(--pf-text-muted)' }}>
                Громкость: {Math.round(settings.ambientVolume * 100)}%
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'off' as AmbientSoundId, label: 'Выкл' },
                  ...AMBIENT_SOUND_LABELS,
                ]
              ).map((item) => (
                <PixelButton
                  key={item.id}
                  size="xs"
                  variant={settings.ambientSound === item.id ? 'primary' : 'neutral'}
                  onClick={() => void controller.updateSettings({ ambientSound: item.id })}
                >
                  {item.label}
                </PixelButton>
              ))}
              <input
                type="range"
                aria-label="Громкость звука в настройках"
                min={0}
                max={100}
                value={Math.round(settings.ambientVolume * 100)}
                onChange={(e) =>
                  void controller.updateSettings({
                    ambientVolume: Number(e.target.value) / 100,
                  })
                }
                className="ml-auto w-28 cursor-pointer accent-amber-500"
              />
            </div>
          </div>
        </div>

        <div className={`mt-4 pt-3 ${isGlass ? 'border-t' : 'border-t-2'}`} style={{ borderColor: 'var(--pf-border)' }}>
          <PixelToggle
            checked={localConfig.autostart}
            onChange={(checked) => void controller.updateLocalConfig({ autostart: checked })}
            label="Автозапуск с Windows"
            description="Запускать PixelFocus автоматически в системном трее при входе в систему."
          />
          {isPackaged === false ? (
            <p className="mt-1.5 text-[13px] font-semibold" style={{ color: 'var(--pf-text-muted)' }}>
              Режим разработки: автозапуск с Windows активируется автоматически после запуска из собранного .exe.
            </p>
          ) : null}
        </div>
      </PixelCard>

      <PixelCard alt className="p-4 sm:p-5">
        <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-[19px] font-bold leading-snug">
            Список отвлечений (анти-деградация)
          </h3>
          <PixelButton
            size="sm"
            variant="secondary"
            onClick={() => void controller.windowAction('test-overlay')}
          >
            Проверить шторку
          </PixelButton>
        </div>
        <p className="mb-2 text-[15px] leading-relaxed" style={{ color: 'var(--pf-text-muted)' }}>
          Во время активной фокус-сессии PixelFocus отслеживает активное окно Windows и мягко
          напоминает вернуться к задаче.
        </p>
        <div
          className={`mb-3 flex flex-wrap items-center gap-2 px-3 py-1.5 text-[14px] ${
            isGlass ? 'rounded-xl border' : 'border-2'
          }`}
          style={{
            borderColor: isGlass ? 'var(--pf-glass-border)' : 'var(--pf-border)',
            backgroundColor: isGlass ? 'var(--pf-glass-inset-bg)' : 'var(--pf-surface)',
          }}
        >
          <span className="font-bold">Статус наблюдателя:</span>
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

        <div className={`space-y-2.5 pb-3 ${isGlass ? 'border-b' : 'border-b-2'}`} style={{ borderColor: 'var(--pf-border)' }}>
          <PixelToggle
            checked={settings.antiDistractionEnabled}
            onChange={(checked) =>
              void controller.updateSettings({ antiDistractionEnabled: checked })
            }
            label="Включить защиту от отвлечений"
            description="Наблюдатель работает только во время активного фокуса (проверка каждые 250 мс и полупрозрачная шторка)."
          />
          <PixelToggle
            checked={settings.minimizeOnReturn}
            onChange={(checked) =>
              void controller.updateSettings({ minimizeOnReturn: checked })
            }
            label="Сворачивать отвлекающее окно при возврате"
            description="При нажатии «Вернуться к делу» автоматически сворачивать окно."
          />
          <div className="flex flex-wrap items-center justify-between gap-3 py-1">
            <div className="min-w-0">
              <div className="text-[15px] font-bold leading-snug">
                Отсрочка напоминания (мин)
              </div>
              <div
                className="text-[14px] leading-relaxed"
                style={{ color: 'var(--pf-text-muted)' }}
              >
                Сколько минут не тревожить после кнопки «Ещё N мин».
              </div>
            </div>
            <input
              type="number"
              min={1}
              max={60}
              aria-label="Минуты отсрочки"
              value={settings.snoozeMinutes}
              onChange={(e) =>
                void controller.updateSettings({
                  snoozeMinutes: Math.max(1, Math.min(60, Number(e.target.value) || 5)),
                })
              }
              className="pixel-input w-20 px-2 py-1 text-center text-[15px] font-bold"
            />
          </div>
        </div>

        <div className="mt-3 space-y-2">
          {settings.distractionRules.map((rule) => (
            <div
              key={rule.id}
              className={`flex flex-wrap items-center justify-between gap-2 px-3 py-2 ${
                isGlass ? 'rounded-xl border' : 'border-2'
              }`}
              style={{
                borderColor: isGlass ? 'var(--pf-glass-border)' : 'var(--pf-border)',
                backgroundColor: isGlass ? 'var(--pf-glass-inset-bg)' : 'var(--pf-surface)',
              }}
            >
              <div className="flex min-w-0 flex-wrap items-center gap-2">
                <input
                  type="checkbox"
                  checked={rule.enabled}
                  onChange={() => void handleToggleRule(rule.id)}
                  aria-label={`Включить правило ${rule.label}`}
                />
                <span className="text-[15px] font-bold">{rule.label}</span>
                <span className="break-all text-[14px]" style={{ color: 'var(--pf-text-muted)' }}>
                  ({rule.pattern} · {MATCH_TARGET_LABEL[rule.matchTarget]})
                </span>
              </div>
              <PixelButton
                size="sm"
                variant="danger"
                onClick={() => void handleDeleteRule(rule.id)}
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
            className="pixel-input px-2.5 py-1.5 text-[14px] font-bold"
          />
          <input
            type="text"
            value={newRulePattern}
            onChange={(e) => setNewRulePattern(e.target.value)}
            placeholder="Ключевое слово / процесс"
            className="pixel-input px-2.5 py-1.5 text-[14px] font-bold"
          />
          <select
            aria-label="Где искать совпадение"
            value={newRuleTarget}
            onChange={(e) => setNewRuleTarget(e.target.value as DistractionMatchTarget)}
            className="pixel-input px-2.5 py-1.5 text-[14px] font-bold"
          >
            <option value="process">Процесс (.exe)</option>
            <option value="title">Заголовок окна</option>
            <option value="both">Процесс или заголовок</option>
          </select>
          <PixelButton type="submit" size="sm" variant="primary">
            + Добавить правило
          </PixelButton>
        </form>
        {ruleError ? (
          <div className="mt-1.5 text-[14px] font-bold" style={{ color: 'var(--pf-danger)' }}>
            {ruleError}
          </div>
        ) : null}
      </PixelCard>

      <PixelCard alt className="p-4 sm:p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0">
            <h3 className="text-[19px] font-bold leading-snug">Синхронизация с сервером</h3>
            <p className="text-[15px] leading-relaxed" style={{ color: 'var(--pf-text-muted)' }}>
              Неотправленных событий в очереди: {pendingCount}
            </p>
          </div>
          <PixelBadge tone={statusMeta.tone}>{statusMeta.text}</PixelBadge>
        </div>

        <form onSubmit={(e) => void handleSaveSync(e)} className="space-y-3">
          <div>
            <label className="mb-1 block text-[14px] font-bold" htmlFor="sync-server-url">
              Адрес сервера
            </label>
            <input
              id="sync-server-url"
              type="url"
              value={serverUrl}
              onChange={(e) => setServerUrl(e.target.value)}
              placeholder="https://focus.mark-kun.ru"
              className="pixel-input w-full px-3 py-1.5 text-[15px] font-bold"
            />
          </div>

          <div>
            <label className="mb-1 block text-[14px] font-bold" htmlFor="sync-token-input">
              Токен синхронизации (SYNC_TOKEN)
            </label>
            <input
              id="sync-token-input"
              type="password"
              value={syncToken}
              onChange={(e) => setSyncToken(e.target.value)}
              placeholder="Введите ваш секретный токен"
              className="pixel-input w-full px-3 py-1.5 text-[15px] font-bold"
            />
          </div>

          {syncError ? (
            <div className="text-[14px] font-bold" style={{ color: 'var(--pf-warning)' }}>
              {syncError}
            </div>
          ) : null}
          {syncSavedMsg ? (
            <div className="text-[14px] font-bold" style={{ color: 'var(--pf-success)' }}>
              {syncSavedMsg}
            </div>
          ) : null}

          <div className="flex flex-wrap gap-2 pt-1">
            <PixelButton type="submit" size="sm" variant="secondary">
              Сохранить настройки
            </PixelButton>
            <PixelButton size="sm" variant="primary" onClick={() => void controller.syncNow()}>
              Синхронизировать сейчас
            </PixelButton>
          </div>
        </form>
      </PixelCard>

      <PixelCard alt className="p-4 sm:p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-[19px] font-bold leading-snug">О программе PixelFocus</h3>
          <PixelBadge tone="secondary">v{APP_VERSION}</PixelBadge>
        </div>
        <div className="space-y-4">
          {CHANGELOG.map((entry) => (
            <div key={entry.version} className="space-y-1.5">
              <div className="text-[15px] font-bold leading-snug">
                Версия {entry.version} ({entry.date}) — {entry.title}
              </div>
              <ul
                className="list-disc space-y-1 pl-5 text-[15px] leading-relaxed"
                style={{ color: 'var(--pf-text-muted)' }}
              >
                {entry.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </PixelCard>
    </div>
  );
};
