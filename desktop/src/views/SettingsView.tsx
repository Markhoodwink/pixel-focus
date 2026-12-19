import React, { useEffect, useState } from 'react';
import {
  AmbientSoundId,
  APP_VERSION,
  DistractionMatchTarget,
  DistractionRule,
  MAX_BREAK_IDEA_LENGTH,
  MAX_CUSTOM_BREAK_IDEAS,
  MAX_DAILY_FATIGUE_MINUTES,
  MAX_DAILY_GOAL_MINUTES,
  MIN_DAILY_FATIGUE_MINUTES,
  MIN_DAILY_GOAL_MINUTES,
  SyncConnectionStatus,
  THEME_LIST,
} from '@pixel-focus/shared';
import type { AppUpdateState } from '../../electron/ipcChannels';
import { AMBIENT_SOUND_LABELS } from '../audio/ambientAudioEngine';
import { CHANGELOG } from '../changelog';
import { MusicNoteIcon } from '../components/Icons';
import {
  PixelBadge,
  PixelButton,
  PixelCard,
  PixelToggle,
  SchemeToggleButton,
} from '../components/PixelUI';
import { usePixelFocus } from '../hooks/usePixelFocus';

interface SettingsViewProps {
  controller: ReturnType<typeof usePixelFocus>;
}

const SYNC_STATUS_LABEL: Record<
  SyncConnectionStatus,
  { text: string; tone: 'success' | 'warning' | 'accent' | 'neutral' }
> = {
  connected: { text: 'Подключено (Live)', tone: 'success' },
  connecting: { text: 'Подключение…', tone: 'warning' },
  disconnected: { text: 'Офлайн', tone: 'neutral' },
  auth_error: { text: 'Ошибка токена (401)', tone: 'accent' },
  error: { text: 'Нет связи', tone: 'warning' },
};

const MATCH_TARGET_LABEL: Record<DistractionMatchTarget, string> = {
  process: 'Процесс (.exe)',
  title: 'Заголовок окна',
  both: 'Процесс или заголовок',
};

function formatUpdateCheckTime(iso?: string): string | null {
  if (!iso) return null;
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
}

function getUpdateStatusSummary(updateState: AppUpdateState): {
  text: string;
  tone: 'success' | 'warning' | 'accent' | 'neutral' | 'secondary';
} {
  const checkedTime = formatUpdateCheckTime(updateState.checkedAt);
  switch (updateState.status) {
    case 'checking':
      return { text: 'Проверяем обновления…', tone: 'warning' };
    case 'available':
      return {
        text: updateState.latestVersion
          ? `Найдено обновление v${updateState.latestVersion}, подготовка загрузки…`
          : 'Найдено обновление, подготовка загрузки…',
        tone: 'accent',
      };
    case 'downloading':
      return {
        text: updateState.latestVersion
          ? `Скачивание v${updateState.latestVersion}: ${updateState.progressPercent ?? 0}%`
          : `Скачивание обновления: ${updateState.progressPercent ?? 0}%`,
        tone: 'warning',
      };
    case 'downloaded':
      return {
        text: updateState.latestVersion
          ? `Обновление v${updateState.latestVersion} готово к установке`
          : 'Обновление готово к установке',
        tone: 'success',
      };
    case 'up-to-date': {
      const ver = updateState.currentVersion || APP_VERSION;
      return {
        text: checkedTime
          ? `Установлена последняя версия (v${ver}) · проверено в ${checkedTime}`
          : `Установлена последняя версия (v${ver})`,
        tone: 'success',
      };
    }
    case 'error':
      return {
        text: updateState.errorMessage || 'Не удалось проверить обновления',
        tone: 'warning',
      };
    case 'dev':
      return {
        text: 'Режим разработки: автообновление работает в установленной версии',
        tone: 'neutral',
      };
    default:
      return { text: 'Автообновления включены (GitHub Releases)', tone: 'secondary' };
  }
}

export const SettingsView: React.FC<SettingsViewProps> = ({ controller }) => {
  const { state, localConfig, syncStatus, syncError, pendingCount, watcherStatus, isPackaged } =
    controller.snapshot;
  const { updateState } = controller;
  const { settings, customSounds } = state;

  const [serverUrl, setServerUrl] = useState(localConfig.serverUrl);
  const [syncToken, setSyncToken] = useState(localConfig.syncToken);
  const [syncSavedMsg, setSyncSavedMsg] = useState<string | null>(null);

  const [newRuleLabel, setNewRuleLabel] = useState('');
  const [newRulePattern, setNewRulePattern] = useState('');
  const [newRuleTarget, setNewRuleTarget] = useState<DistractionMatchTarget>('process');
  const [ruleError, setRuleError] = useState<string | null>(null);
  const [soundError, setSoundError] = useState<string | null>(null);
  const [renamingSoundId, setRenamingSoundId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');
  const [newBreakIdea, setNewBreakIdea] = useState('');
  const [breakIdeaError, setBreakIdeaError] = useState<string | null>(null);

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
    setSyncSavedMsg('Настройки синхронизации сохранены');
    window.setTimeout(() => setSyncSavedMsg(null), 2500);
  };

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

  const handleAddBreakIdea = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newBreakIdea.trim().slice(0, MAX_BREAK_IDEA_LENGTH).trim();
    if (!trimmed) {
      setBreakIdeaError('Введи короткую идею для отдыха');
      return;
    }
    if (settings.customBreakIdeas.length >= MAX_CUSTOM_BREAK_IDEAS) {
      setBreakIdeaError(`Можно добавить не более ${MAX_CUSTOM_BREAK_IDEAS} идей`);
      return;
    }
    if (
      settings.customBreakIdeas.some(
        (item) => item.toLocaleLowerCase('ru-RU') === trimmed.toLocaleLowerCase('ru-RU'),
      )
    ) {
      setBreakIdeaError('Такая идея уже добавлена');
      return;
    }
    await controller.updateSettings({
      customBreakIdeas: [...settings.customBreakIdeas, trimmed],
    });
    setNewBreakIdea('');
    setBreakIdeaError(null);
  };

  const handleDeleteBreakIdea = async (index: number) => {
    const next = settings.customBreakIdeas.filter((_, idx) => idx !== index);
    await controller.updateSettings({ customBreakIdeas: next });
  };

  const statusMeta = SYNC_STATUS_LABEL[syncStatus];

  return (
    <div className="space-y-4">
      <PixelCard alt className="p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0">
            <h3 className="text-[16px] font-medium leading-snug">
              Оформление и палитра
            </h3>
            <p className="mt-0.5 text-[13px] leading-relaxed" style={{ color: 'var(--pf-text-muted)' }}>
              Выбери светлую или тёмную тему и одну из трёх цветовых палитр
            </p>
          </div>
          <SchemeToggleButton
            colorScheme={settings.colorScheme}
            onToggle={() => void controller.toggleColorScheme()}
          />
        </div>

        <div className="grid grid-cols-1 gap-3 min-[680px]:grid-cols-3">
          {THEME_LIST.map((theme) => {
            const active = settings.themeId === theme.id;
            return (
              <button
                key={theme.id}
                type="button"
                onClick={() => void controller.updateSettings({ themeId: theme.id })}
                className="pf-glass-btn flex flex-col items-start gap-2 rounded-[10px] p-3.5 text-left"
                style={{
                  backgroundColor: active ? 'var(--pf-surface-raised)' : 'var(--pf-bg)',
                  borderColor: active ? 'var(--pf-accent)' : 'var(--pf-hairline)',
                  color: 'var(--pf-text)',
                }}
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <span className="text-[15px] font-medium leading-snug">{theme.name}</span>
                  {active ? (
                    <span className="text-[11px] font-medium" style={{ color: 'var(--pf-accent)' }}>
                      Выбрана
                    </span>
                  ) : null}
                </div>
                <p className="text-[12px] leading-relaxed" style={{ color: 'var(--pf-text-muted)' }}>
                  {theme.description}
                </p>
                <div className="flex gap-1.5">
                  {theme.swatches.map((hex) => (
                    <span
                      key={hex}
                      className="inline-block h-3.5 w-3.5 rounded-full border"
                      style={{ borderColor: 'var(--pf-hairline)', backgroundColor: hex }}
                    />
                  ))}
                </div>
              </button>
            );
          })}
        </div>

        <div className="mt-4 space-y-4 border-t pt-4" style={{ borderColor: 'var(--pf-hairline)' }}>
          <PixelToggle
            checked={localConfig.winterDecorEnabled !== false}
            onChange={(checked) =>
              void controller.updateLocalConfig({ winterDecorEnabled: checked })
            }
            label="Зимний декор (снег и снежные кромки)"
            description="Применяется только в палитре «Зимняя»: мягкий снегопад, снежные кромки и акцент в заголовке"
          />

          <div className="space-y-2 border-t pt-4" style={{ borderColor: 'var(--pf-hairline)' }}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-[14px] font-medium leading-snug">Цель дня (минут)</div>
                <div className="text-[13px]" style={{ color: 'var(--pf-text-muted)' }}>
                  Дневной ориентир фокуса для прогресс-кольца и достижения «Цель дня»
                </div>
              </div>
              <span className="font-mono-meta text-[14px] font-medium" style={{ color: 'var(--pf-accent)' }}>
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
                className="pf-slider min-w-[160px] flex-1 cursor-pointer"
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

          <div className="space-y-2.5 border-t pt-4" style={{ borderColor: 'var(--pf-hairline)' }}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-[14px] font-medium leading-snug">Фоновый звук фокуса</div>
                <div className="text-[13px]" style={{ color: 'var(--pf-text-muted)' }}>
                  Встроенные сцены Web Audio и твои синхронизируемые треки (работают только во время фокуса)
                </div>
              </div>
              <span className="font-mono-meta text-[12px]" style={{ color: 'var(--pf-text-muted)' }}>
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
              <PixelButton
                size="xs"
                variant="secondary"
                onClick={() => {
                  setSoundError(null);
                  void controller.importCustomSound().then((res) => {
                    if (res.error) setSoundError(res.error);
                  });
                }}
              >
                + Добавить звук
              </PixelButton>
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
                className="pf-slider ml-auto w-28 cursor-pointer"
              />
            </div>

            {soundError ? (
              <div className="text-[13px] font-medium" style={{ color: 'var(--pf-danger)' }}>
                {soundError}
              </div>
            ) : null}

            {customSounds.length > 0 ? (
              <div className="space-y-1.5 pt-1">
                {customSounds.map((track) => {
                  const trackSoundId = `custom:${track.id}` as AmbientSoundId;
                  const isActiveTrack = settings.ambientSound === trackSoundId;
                  const isRenaming = renamingSoundId === track.id;
                  const sizeMb = (track.sizeBytes / (1024 * 1024)).toFixed(1);
                  return (
                    <div
                      key={track.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-[10px] border px-3 py-2"
                      style={{
                        borderColor: isActiveTrack
                          ? 'var(--pf-accent)'
                          : 'var(--pf-hairline)',
                        backgroundColor: isActiveTrack
                          ? 'var(--pf-surface-raised)'
                          : 'var(--pf-bg)',
                      }}
                    >
                      {isRenaming ? (
                        <form
                          className="flex flex-1 flex-wrap items-center gap-2"
                          onSubmit={(e) => {
                            e.preventDefault();
                            const nextName = renameDraft.trim();
                            if (nextName) {
                              void controller.renameCustomSound(track.id, nextName);
                            }
                            setRenamingSoundId(null);
                          }}
                        >
                          <input
                            type="text"
                            value={renameDraft}
                            onChange={(e) => setRenameDraft(e.target.value)}
                            maxLength={60}
                            aria-label="Новое название звука"
                            className="glass-input h-8 min-w-[160px] flex-1 px-2.5 text-[13px]"
                          />
                          <PixelButton type="submit" size="xs" variant="primary">
                            Сохранить
                          </PixelButton>
                          <PixelButton
                            size="xs"
                            variant="neutral"
                            onClick={() => setRenamingSoundId(null)}
                          >
                            Отмена
                          </PixelButton>
                        </form>
                      ) : (
                        <>
                          <div className="flex min-w-0 items-center gap-2">
                            <span style={{ color: 'var(--pf-text-muted)' }}>
                              <MusicNoteIcon size={14} />
                            </span>
                            <span className="truncate text-[13px] font-medium">{track.name}</span>
                            <span className="font-mono-meta text-[11px]" style={{ color: 'var(--pf-text-muted)' }}>
                              {sizeMb} МБ
                            </span>
                            {isActiveTrack ? <PixelBadge tone="accent">Активен</PixelBadge> : null}
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <PixelButton
                              size="xs"
                              variant={isActiveTrack ? 'primary' : 'neutral'}
                              onClick={() =>
                                void controller.updateSettings({
                                  ambientSound: isActiveTrack ? 'off' : trackSoundId,
                                })
                              }
                            >
                              {isActiveTrack ? 'Выбрать: вкл' : 'Выбрать'}
                            </PixelButton>
                            <PixelButton
                              size="xs"
                              variant="secondary"
                              onClick={() => {
                                setRenamingSoundId(track.id);
                                setRenameDraft(track.name);
                              }}
                            >
                              Переименовать
                            </PixelButton>
                            <PixelButton
                              size="xs"
                              variant="danger"
                              onClick={() => void controller.deleteCustomSound(track.id)}
                            >
                              Удалить
                            </PixelButton>
                          </div>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : null}
          </div>
        </div>

        <div className="mt-4 border-t pt-4" style={{ borderColor: 'var(--pf-hairline)' }}>
          <PixelToggle
            checked={localConfig.autostart}
            onChange={(checked) => void controller.updateLocalConfig({ autostart: checked })}
            label="Автозапуск с Windows"
            description="Запускать PixelFocus автоматически в системном трее при входе в систему"
          />
          {isPackaged === false ? (
            <p className="mt-1.5 text-[12px]" style={{ color: 'var(--pf-text-muted)' }}>
              Режим разработки: автозапуск с Windows активируется автоматически после запуска из собранного .exe.
            </p>
          ) : null}
        </div>
      </PixelCard>

      <PixelCard alt className="p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-[16px] font-medium leading-snug">
              Восстановление и порог усталости
            </h3>
            <p className="mt-0.5 text-[13px] leading-relaxed" style={{ color: 'var(--pf-text-muted)' }}>
              Настройка дневного лимита концентрации для предупреждений и своих идей на время перерыва
            </p>
          </div>
          <span className="font-mono-meta text-[13px] font-medium" style={{ color: 'var(--pf-text-secondary)' }}>
            {Math.floor(settings.dailyFatigueMinutes / 60)} ч
            {settings.dailyFatigueMinutes % 60 > 0 ? ` ${settings.dailyFatigueMinutes % 60} м` : ''}
          </span>
        </div>

        <div className="space-y-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-[14px] font-medium leading-snug">Порог усталости за день</div>
                <div className="text-[13px]" style={{ color: 'var(--pf-text-muted)' }}>
                  После этого времени алгоритм рекомендует завершить учёбу и отдохнуть до завтра
                </div>
              </div>
              <span className="font-mono-meta text-[14px] font-medium" style={{ color: 'var(--pf-accent)' }}>
                {settings.dailyFatigueMinutes} мин
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="range"
                aria-label="Порог усталости за день в минутах"
                min={MIN_DAILY_FATIGUE_MINUTES}
                max={MAX_DAILY_FATIGUE_MINUTES}
                step={30}
                value={settings.dailyFatigueMinutes}
                onChange={(e) =>
                  void controller.updateSettings({
                    dailyFatigueMinutes: Number(e.target.value),
                  })
                }
                className="pf-slider min-w-[160px] flex-1 cursor-pointer"
              />
              {[
                { mins: 240, label: '4 ч' },
                { mins: 300, label: '5 ч' },
                { mins: 360, label: '6 ч' },
                { mins: 480, label: '8 ч' },
              ].map((preset) => (
                <PixelButton
                  key={preset.mins}
                  size="xs"
                  variant={settings.dailyFatigueMinutes === preset.mins ? 'primary' : 'neutral'}
                  onClick={() => void controller.updateSettings({ dailyFatigueMinutes: preset.mins })}
                >
                  {preset.label}
                </PixelButton>
              ))}
            </div>
          </div>

          <div className="space-y-2.5 border-t pt-4" style={{ borderColor: 'var(--pf-hairline)' }}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-[14px] font-medium leading-snug">Свои идеи для перерыва</div>
                <div className="text-[13px]" style={{ color: 'var(--pf-text-muted)' }}>
                  Короткие офлайн-действия (до {MAX_CUSTOM_BREAK_IDEAS} шт.), синхронизируются с Android
                </div>
              </div>
              <span className="font-mono-meta text-[12px]" style={{ color: 'var(--pf-text-muted)' }}>
                {settings.customBreakIdeas.length} / {MAX_CUSTOM_BREAK_IDEAS}
              </span>
            </div>

            {settings.customBreakIdeas.length > 0 ? (
              <div className="space-y-1.5">
                {settings.customBreakIdeas.map((idea, idx) => (
                  <div
                    key={`${idea}-${idx}`}
                    className="flex items-center justify-between gap-2 rounded-[8px] border px-3 py-2"
                    style={{
                      borderColor: 'var(--pf-hairline)',
                      backgroundColor: 'var(--pf-bg)',
                    }}
                  >
                    <span className="min-w-0 flex-1 text-[13px]">{idea}</span>
                    <PixelButton
                      size="xs"
                      variant="danger"
                      onClick={() => void handleDeleteBreakIdea(idx)}
                    >
                      Удалить
                    </PixelButton>
                  </div>
                ))}
              </div>
            ) : null}

            <form
              onSubmit={(e) => void handleAddBreakIdea(e)}
              className="flex flex-wrap items-center gap-2"
            >
              <input
                type="text"
                maxLength={MAX_BREAK_IDEA_LENGTH}
                value={newBreakIdea}
                onChange={(e) => setNewBreakIdea(e.target.value)}
                placeholder="Например: Сделать 10 приседаний у окна"
                aria-label="Новая идея для перерыва"
                className="glass-input h-9 min-w-[200px] flex-1 px-3 text-[13px]"
              />
              <PixelButton
                type="submit"
                size="sm"
                variant="primary"
                disabled={settings.customBreakIdeas.length >= MAX_CUSTOM_BREAK_IDEAS}
              >
                + Добавить идею
              </PixelButton>
            </form>
            {breakIdeaError ? (
              <div className="text-[13px] font-medium" style={{ color: 'var(--pf-danger)' }}>
                {breakIdeaError}
              </div>
            ) : null}
          </div>
        </div>
      </PixelCard>

      <PixelCard alt className="p-5">
        <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-[16px] font-medium leading-snug">
            Список отвлечений (анти-отвлечение)
          </h3>
          <PixelButton
            size="sm"
            variant="secondary"
            onClick={() => void controller.windowAction('test-overlay')}
          >
            Проверить шторку
          </PixelButton>
        </div>
        <p className="mb-3 text-[13px] leading-relaxed" style={{ color: 'var(--pf-text-muted)' }}>
          Во время активной фокус-сессии PixelFocus отслеживает активное окно Windows и напоминает вернуться к задаче.
        </p>
        <div
          className="mb-3 flex flex-wrap items-center gap-2 rounded-[8px] border px-3 py-2 text-[13px]"
          style={{
            borderColor: 'var(--pf-hairline)',
            backgroundColor: 'var(--pf-bg)',
          }}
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

        <div className="space-y-2.5 border-b pb-4" style={{ borderColor: 'var(--pf-hairline)' }}>
          <PixelToggle
            checked={settings.antiDistractionEnabled}
            onChange={(checked) =>
              void controller.updateSettings({ antiDistractionEnabled: checked })
            }
            label="Включить защиту от отвлечений"
            description="Наблюдатель работает только во время активного фокуса (проверка каждые 250 мс и шторка)"
          />
          <PixelToggle
            checked={settings.minimizeOnReturn}
            onChange={(checked) =>
              void controller.updateSettings({ minimizeOnReturn: checked })
            }
            label="Сворачивать отвлекающее окно при возврате"
            description="При нажатии «Свернуть окно» автоматически сворачивать отвлекающее окно"
          />
          <div className="flex flex-wrap items-center justify-between gap-3 py-1">
            <div className="min-w-0">
              <div className="text-[14px] font-medium leading-snug">
                Отсрочка напоминания (мин)
              </div>
              <div
                className="text-[13px] leading-relaxed"
                style={{ color: 'var(--pf-text-muted)' }}
              >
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
                void controller.updateSettings({
                  snoozeMinutes: Math.max(1, Math.min(60, Number(e.target.value) || 5)),
                })
              }
              className="glass-input h-8 w-20 px-2 text-center text-[14px] font-medium tabular-nums"
            />
          </div>
        </div>

        <div className="mt-3 space-y-1.5">
          {settings.distractionRules.map((rule) => (
            <div
              key={rule.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-[8px] border px-3 py-2"
              style={{
                borderColor: 'var(--pf-hairline)',
                backgroundColor: 'var(--pf-bg)',
              }}
            >
              <div className="flex min-w-0 flex-wrap items-center gap-2">
                <input
                  type="checkbox"
                  checked={rule.enabled}
                  onChange={() => void handleToggleRule(rule.id)}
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

      <PixelCard alt className="p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0">
            <h3 className="text-[16px] font-medium leading-snug">Синхронизация с сервером</h3>
            <p className="font-mono-meta mt-0.5 text-[12px]" style={{ color: 'var(--pf-text-muted)' }}>
              Неотправленных событий в очереди: {pendingCount}
            </p>
          </div>
          <PixelBadge tone={statusMeta.tone}>{statusMeta.text}</PixelBadge>
        </div>

        <form onSubmit={(e) => void handleSaveSync(e)} className="space-y-3">
          <div>
            <label className="mb-1 block text-[13px] font-medium" htmlFor="sync-server-url">
              Адрес сервера
            </label>
            <input
              id="sync-server-url"
              type="url"
              value={serverUrl}
              onChange={(e) => setServerUrl(e.target.value)}
              placeholder="https://focus.mark-kun.ru"
              className="glass-input h-9 w-full px-3 text-[14px]"
            />
          </div>

          <div>
            <label className="mb-1 block text-[13px] font-medium" htmlFor="sync-token-input">
              Токен синхронизации (SYNC_TOKEN)
            </label>
            <input
              id="sync-token-input"
              type="password"
              value={syncToken}
              onChange={(e) => setSyncToken(e.target.value)}
              placeholder="Введи секретный токен"
              className="glass-input h-9 w-full px-3 text-[14px]"
            />
          </div>

          {syncError ? (
            <div className="text-[13px] font-medium" style={{ color: 'var(--pf-warning)' }}>
              {syncError}
            </div>
          ) : null}
          {syncSavedMsg ? (
            <div className="text-[13px] font-medium" style={{ color: 'var(--pf-success)' }}>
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

      <PixelCard alt className="p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-[16px] font-medium leading-snug">О программе PixelFocus</h3>
          <span className="font-mono-meta text-[13px]" style={{ color: 'var(--pf-text-muted)' }}>
            v{APP_VERSION}
          </span>
        </div>

        {(() => {
          const updateMeta = getUpdateStatusSummary(updateState);
          const isBusy =
            updateState.status === 'checking' ||
            updateState.status === 'available' ||
            updateState.status === 'downloading';
          const showProgress =
            updateState.status === 'available' || updateState.status === 'downloading';
          return (
            <div
              className="mb-4 space-y-2.5 rounded-[10px] border p-3.5"
              style={{
                borderColor: 'var(--pf-hairline)',
                backgroundColor: 'var(--pf-bg)',
              }}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0 space-y-0.5">
                  <div className="text-[14px] font-medium">Обновления приложения</div>
                  <div className="text-[13px]" style={{ color: 'var(--pf-text-muted)' }}>
                    {updateMeta.text}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {updateState.status === 'downloaded' ? (
                    <PixelButton
                      size="sm"
                      variant="primary"
                      onClick={() => void controller.installUpdate()}
                    >
                      Перезапустить и обновить
                    </PixelButton>
                  ) : null}
                  {updateState.status === 'error' && updateState.releaseUrl ? (
                    <PixelButton
                      size="sm"
                      variant="primary"
                      onClick={() => void controller.openReleaseUrl(updateState.releaseUrl)}
                    >
                      Открыть релиз
                    </PixelButton>
                  ) : null}
                  <PixelButton
                    size="sm"
                    variant="secondary"
                    disabled={isBusy}
                    onClick={() => void controller.checkForUpdates()}
                  >
                    {updateState.status === 'checking'
                      ? 'Проверяем обновления…'
                      : 'Проверить обновления'}
                  </PixelButton>
                </div>
              </div>

              {showProgress ? (
                <div
                  className="h-1.5 w-full overflow-hidden rounded-full"
                  style={{ backgroundColor: 'var(--pf-glass-ring-track)' }}
                >
                  <div
                    className="h-full rounded-full transition-[width] duration-200"
                    style={{
                      width: `${updateState.progressPercent ?? 0}%`,
                      backgroundColor: 'var(--pf-accent)',
                    }}
                  />
                </div>
              ) : null}
            </div>
          );
        })()}

        <div className="space-y-4">
          {CHANGELOG.map((entry) => (
            <div key={entry.version} className="space-y-1.5">
              <div className="text-[14px] font-medium leading-snug">
                Версия {entry.version} ({entry.date}) — {entry.title}
              </div>
              <ul
                className="list-disc space-y-1 pl-5 text-[13px] leading-relaxed"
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
