import React, { useState } from 'react';
import {
  computeActiveElapsedSec,
  computeRemainingSec,
  SyncConnectionStatus,
  ThemeId,
} from '@pixel-focus/shared';
import { GlassSidebarRail, MainTab } from '../components/GlassSidebarRail';
import {
  PixelBadge,
  PixelButton,
  SchemeToggleButton,
} from '../components/PixelUI';
import { useAmbientAudio } from '../hooks/useAmbientAudio';
import { usePixelFocus } from '../hooks/usePixelFocus';
import { useInterfaceStyle } from '../theme/interfaceStyleContext';
import { formatClock } from '../utils/formatters';
import { FocusView } from './FocusView';
import { ModesView } from './ModesView';
import { SettingsView } from './SettingsView';
import { StatsView } from './StatsView';

interface MainWindowViewProps {
  controller: ReturnType<typeof usePixelFocus>;
}

const TABS: Array<{ id: MainTab; label: string }> = [
  { id: 'focus', label: 'Фокус' },
  { id: 'stats', label: 'Статистика' },
  { id: 'modes', label: 'Режимы' },
  { id: 'settings', label: 'Настройки' },
];

const THEME_LABEL: Record<ThemeId, string> = {
  'new-year': 'Новогодняя',
  'tropical-forest': 'Тропический лес',
  'midnight-aurora': 'Северное сияние',
};

const THEME_ORDER: ThemeId[] = ['new-year', 'tropical-forest', 'midnight-aurora'];

const SYNC_STRIP_META: Record<
  SyncConnectionStatus,
  { text: string; tone: 'success' | 'warning' | 'accent' | 'neutral'; pulse: boolean }
> = {
  connected: { text: 'Live', tone: 'success', pulse: true },
  connecting: { text: 'Синхр…', tone: 'warning', pulse: false },
  disconnected: { text: 'Офлайн', tone: 'neutral', pulse: false },
  auth_error: { text: 'Ошибка 401', tone: 'accent', pulse: false },
  error: { text: 'Нет связи', tone: 'warning', pulse: false },
};

export const MainWindowView: React.FC<MainWindowViewProps> = ({ controller }) => {
  const [activeTab, setActiveTab] = useState<MainTab>('focus');
  const [soundPreview, setSoundPreview] = useState(false);
  const interfaceStyle = useInterfaceStyle();
  const isGlass = interfaceStyle === 'glass';
  const { snapshot, nowMs } = controller;
  const { activeSession, settings } = snapshot.state;

  const liveSeconds = activeSession
    ? activeSession.timerKind === 'timer'
      ? (computeRemainingSec(activeSession, nowMs) ?? 0)
      : computeActiveElapsedSec(activeSession, nowMs)
    : null;

  const isFocusing = activeSession?.status === 'running';

  useAmbientAudio({
    sound: settings.ambientSound,
    volume: settings.ambientVolume,
    isSessionRunning: isFocusing,
    previewActive: soundPreview,
  });

  if (isGlass) {
    const syncMeta = SYNC_STRIP_META[snapshot.syncStatus];
    const currentThemeIdx = THEME_ORDER.indexOf(settings.themeId);
    const nextThemeId = THEME_ORDER[(currentThemeIdx + 1) % THEME_ORDER.length];

    return (
      <div className="relative min-h-screen">
        <div
          className={`pf-ambient-mesh ${isFocusing ? 'pf-ambient-mesh-active' : ''}`}
          aria-hidden="true"
        />
        <div className="pf-frost-noise" aria-hidden="true" />

        <div className="relative z-10 mx-auto flex min-h-screen w-full max-w-[1160px] flex-col gap-3 p-3 min-[720px]:flex-row min-[720px]:gap-4 min-[720px]:p-4">
          <GlassSidebarRail
            activeTab={activeTab}
            onSelectTab={setActiveTab}
            colorScheme={settings.colorScheme}
            onToggleColorScheme={() => void controller.toggleColorScheme()}
            onSwitchToPixelStyle={() => void controller.updateSettings({ interfaceStyle: 'pixel' })}
            isFocusing={isFocusing}
            isSoundActive={settings.ambientSound !== 'off'}
            onToggleSound={() => {
              const nextSound = settings.ambientSound === 'off' ? 'fireplace' : 'off';
              if (nextSound === 'off') setSoundPreview(false);
              void controller.updateSettings({ ambientSound: nextSound });
            }}
          />

          <div className="flex min-w-0 flex-1 flex-col gap-3.5">
            {/* Compact Top Status Strip */}
            <header className="glass-panel flex flex-wrap items-center justify-between gap-2.5 px-4 py-2.5">
              <div className="flex min-w-0 items-center gap-2.5">
                <span
                  className="inline-block h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{
                    background: 'linear-gradient(135deg, #fbbf24, #ff6b00)',
                    boxShadow: isFocusing
                      ? '0 0 14px rgba(255, 158, 0, 0.85)'
                      : '0 0 8px rgba(255, 158, 0, 0.55)',
                  }}
                  aria-hidden="true"
                />
                <span
                  className="text-modern shrink-0 text-[15px] font-bold tracking-tight"
                  style={{ color: 'var(--pf-text)' }}
                >
                  PixelFocus
                </span>

                {activeSession && liveSeconds !== null ? (
                  <button
                    type="button"
                    onClick={() => setActiveTab('focus')}
                    className="inline-flex min-w-0 items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[12px] font-semibold transition-opacity hover:opacity-90"
                    style={{
                      background: 'var(--pf-glass-chip-active-bg)',
                      borderColor: 'var(--pf-glass-chip-active-border)',
                      color: 'var(--pf-glass-chip-active-text)',
                    }}
                    title="Перейти к активному таймеру"
                  >
                    <span
                      className={`inline-block h-1.5 w-1.5 rounded-full ${isFocusing ? 'animate-pulse' : ''}`}
                      style={{
                        backgroundColor: isFocusing ? '#ff9e00' : '#f59e0b',
                      }}
                      aria-hidden="true"
                    />
                    <span className="max-w-[140px] truncate sm:max-w-[220px]">
                      {activeSession.modeName}
                    </span>
                    <span className="tabular-nums font-bold">· {formatClock(liveSeconds)}</span>
                  </button>
                ) : null}
              </div>

              <div className="flex shrink-0 flex-wrap items-center gap-2">
                <PixelBadge tone={syncMeta.tone}>
                  <span
                    className={`inline-block h-1.5 w-1.5 rounded-full ${syncMeta.pulse ? 'animate-pulse' : ''}`}
                    style={{
                      backgroundColor:
                        syncMeta.tone === 'success'
                          ? '#10b981'
                          : syncMeta.tone === 'warning'
                            ? '#f59e0b'
                            : syncMeta.tone === 'accent'
                              ? '#ef4444'
                              : '#64748b',
                    }}
                    aria-hidden="true"
                  />
                  <span>{syncMeta.text}</span>
                </PixelBadge>

                <button
                  type="button"
                  onClick={() => void controller.updateSettings({ themeId: nextThemeId })}
                  title="Переключить сцену оформления"
                  className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[12px] font-semibold transition-colors"
                  style={{
                    backgroundColor: 'var(--pf-glass-inset-bg)',
                    borderColor: 'var(--pf-glass-border)',
                    color: 'var(--pf-text-muted)',
                  }}
                >
                  <span
                    className="inline-block h-2 w-2 rounded-full"
                    style={{
                      background:
                        settings.themeId === 'new-year'
                          ? 'linear-gradient(135deg, #38bdf8, #818cf8)'
                          : settings.themeId === 'tropical-forest'
                            ? 'linear-gradient(135deg, #34d399, #f59e0b)'
                            : 'linear-gradient(135deg, #2dd4bf, #a78bfa)',
                    }}
                    aria-hidden="true"
                  />
                  <span>{THEME_LABEL[settings.themeId]}</span>
                </button>
              </div>
            </header>

            <main className="flex flex-1 flex-col">
              {activeTab === 'focus' ? (
                <FocusView
                  controller={controller}
                  soundPreview={soundPreview}
                  onToggleSoundPreview={() => setSoundPreview((prev) => !prev)}
                />
              ) : null}
              {activeTab === 'stats' ? <StatsView controller={controller} /> : null}
              {activeTab === 'modes' ? <ModesView controller={controller} /> : null}
              {activeTab === 'settings' ? <SettingsView controller={controller} /> : null}
            </main>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col">
      <header
        className="border-b-2"
        style={{
          borderColor: 'var(--pf-border)',
          backgroundColor: 'var(--pf-header-bg)',
          boxShadow: 'inset 0 -2px 0 0 rgba(0, 0, 0, 0.06)',
        }}
      >
        <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-x-3 gap-y-2.5 px-3 py-2.5 sm:px-5 sm:py-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="font-digits shrink-0 text-[14px] sm:text-[15px]">
              PixelFocus
            </span>
            {activeSession && liveSeconds !== null ? (
              <PixelBadge
                tone={activeSession.status === 'running' ? 'accent' : 'warning'}
                className="max-w-[165px] truncate sm:max-w-[240px]"
              >
                {activeSession.modeName} · {formatClock(liveSeconds)}
              </PixelBadge>
            ) : null}
          </div>

          <div className="shrink-0 sm:order-3">
            <SchemeToggleButton
              colorScheme={settings.colorScheme}
              onToggle={() => void controller.toggleColorScheme()}
            />
          </div>

          <nav
            className="grid w-full grid-cols-2 gap-1.5 min-[480px]:grid-cols-4 sm:order-2 sm:flex sm:w-auto sm:flex-wrap sm:items-center"
            aria-label="Разделы"
          >
            {TABS.map((tab) => (
              <PixelButton
                key={tab.id}
                size="sm"
                variant={activeTab === tab.id ? 'primary' : 'neutral'}
                onClick={() => setActiveTab(tab.id)}
                className="whitespace-nowrap"
              >
                {tab.label}
              </PixelButton>
            ))}
          </nav>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-3 py-4 sm:px-5 sm:py-5">
        {activeTab === 'focus' ? <FocusView controller={controller} /> : null}
        {activeTab === 'stats' ? <StatsView controller={controller} /> : null}
        {activeTab === 'modes' ? <ModesView controller={controller} /> : null}
        {activeTab === 'settings' ? <SettingsView controller={controller} /> : null}
      </main>
    </div>
  );
};
