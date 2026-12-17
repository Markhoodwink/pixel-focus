import React, { useState } from 'react';
import {
  computeActiveElapsedSec,
  computePhaseRemainingSec,
  isFocusShieldActive,
  resolveSessionPhase,
  SyncConnectionStatus,
  ThemeId,
} from '@pixel-focus/shared';
import { GlassSidebarRail, MainTab } from '../components/GlassSidebarRail';
import { PixelBadge } from '../components/PixelUI';
import { useAmbientAudio } from '../hooks/useAmbientAudio';
import { usePixelFocus } from '../hooks/usePixelFocus';
import { formatClock } from '../utils/formatters';
import { FocusView } from './FocusView';
import { ModesView } from './ModesView';
import { SettingsView } from './SettingsView';
import { StatsView } from './StatsView';

interface MainWindowViewProps {
  controller: ReturnType<typeof usePixelFocus>;
}

const THEME_LABEL: Record<ThemeId, string> = {
  'new-year': 'Зимняя',
  'tropical-forest': 'Лесная',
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
  const { snapshot, nowMs } = controller;
  const { activeSession, settings } = snapshot.state;

  const phase = resolveSessionPhase(activeSession);
  const liveSeconds = activeSession
    ? phase === 'focus'
      ? (computePhaseRemainingSec(activeSession, nowMs) ??
        computeActiveElapsedSec(activeSession, nowMs))
      : (computePhaseRemainingSec(activeSession, nowMs) ?? 0)
    : null;

  const isShieldFocusing = isFocusShieldActive(activeSession);

  useAmbientAudio({
    sound: settings.ambientSound,
    volume: settings.ambientVolume,
    isSessionRunning: activeSession?.status === 'running',
    phase,
    sessionId: activeSession?.id ?? null,
    previewActive: soundPreview,
    customLoader: controller.readCustomSound,
  });

  const syncMeta = SYNC_STRIP_META[snapshot.syncStatus];
  const currentThemeIdx = THEME_ORDER.indexOf(settings.themeId);
  const nextThemeId = THEME_ORDER[(currentThemeIdx + 1) % THEME_ORDER.length];

  return (
    <div className="relative min-h-screen">
      <div
        className={`pf-ambient-mesh ${isShieldFocusing ? 'pf-ambient-mesh-active' : ''}`}
        aria-hidden="true"
      />
      <div className="pf-frost-noise" aria-hidden="true" />

      <div className="relative z-10 mx-auto flex min-h-screen w-full max-w-[1160px] flex-col gap-3 p-3 min-[720px]:flex-row min-[720px]:gap-4 min-[720px]:p-4">
        <GlassSidebarRail
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          colorScheme={settings.colorScheme}
          onToggleColorScheme={() => void controller.toggleColorScheme()}
          isFocusing={isShieldFocusing}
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
                  background: 'linear-gradient(135deg, var(--pf-ring-start), var(--pf-ring-end))',
                  boxShadow: isShieldFocusing
                    ? '0 0 14px rgba(var(--pf-accent-rgb), 0.85)'
                    : '0 0 8px rgba(var(--pf-accent-rgb), 0.45)',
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
                    className={`inline-block h-1.5 w-1.5 rounded-full ${isShieldFocusing ? 'animate-pulse' : ''}`}
                    style={{
                      backgroundColor: isShieldFocusing
                        ? 'var(--pf-accent)'
                        : phase === 'break'
                          ? 'var(--pf-success)'
                          : 'var(--pf-warning)',
                    }}
                    aria-hidden="true"
                  />
                  <span className="max-w-[140px] truncate sm:max-w-[220px]">
                    {phase === 'break' ? `Перерыв · ${activeSession.modeName}` : activeSession.modeName}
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
                title="Переключить цветовую палитру"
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
                        ? 'linear-gradient(135deg, #e63946, #457b9d)'
                        : settings.themeId === 'tropical-forest'
                          ? 'linear-gradient(135deg, #bc6c25, #606c38)'
                          : 'linear-gradient(135deg, #7c3aed, #2dd4bf)',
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
                onOpenStats={() => setActiveTab('stats')}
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
};
