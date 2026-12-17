import React, { useState } from 'react';
import {
  computeActiveElapsedSec,
  computePhaseRemainingSec,
  isFocusShieldActive,
  resolveSessionPhase,
  ThemeId,
} from '@pixel-focus/shared';
import { GlassSidebarRail, MainTab } from '../components/GlassSidebarRail';
import { PixelButton } from '../components/PixelUI';
import { WindowTitleBar } from '../components/WindowTitleBar';
import { useAmbientAudio } from '../hooks/useAmbientAudio';
import { usePixelFocus } from '../hooks/usePixelFocus';
import { FocusView } from './FocusView';
import { ModesView } from './ModesView';
import { SettingsView } from './SettingsView';
import { StatsView } from './StatsView';

interface MainWindowViewProps {
  controller: ReturnType<typeof usePixelFocus>;
}

const THEME_ORDER: ThemeId[] = ['new-year', 'tropical-forest', 'midnight-aurora'];

export const MainWindowView: React.FC<MainWindowViewProps> = ({ controller }) => {
  const [activeTab, setActiveTab] = useState<MainTab>('focus');
  const [soundPreview, setSoundPreview] = useState(false);
  const [dismissedUpdateVersion, setDismissedUpdateVersion] = useState<string | null>(null);
  const { snapshot, updateState, nowMs } = controller;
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

  const currentThemeIdx = THEME_ORDER.indexOf(settings.themeId);
  const nextThemeId = THEME_ORDER[(currentThemeIdx + 1) % THEME_ORDER.length];

  const downloadedVersionKey = updateState.latestVersion ?? 'downloaded';
  const showDownloadedStrip =
    updateState.status === 'downloaded' && dismissedUpdateVersion !== downloadedVersionKey;

  return (
    <div className="relative flex h-screen flex-col overflow-hidden">
      <div
        className={`pf-ambient-mesh ${isShieldFocusing ? 'pf-ambient-mesh-active' : ''}`}
        aria-hidden="true"
      />
      <div className="pf-frost-noise" aria-hidden="true" />

      <WindowTitleBar
        activeSession={activeSession}
        phase={phase}
        liveSeconds={liveSeconds}
        isShieldFocusing={isShieldFocusing}
        syncStatus={snapshot.syncStatus}
        themeId={settings.themeId}
        onSelectFocusTab={() => setActiveTab('focus')}
        onCycleTheme={() => void controller.updateSettings({ themeId: nextThemeId })}
      />

      <div className="relative z-10 flex-1 overflow-y-auto">
        <div className="mx-auto flex min-h-full w-full max-w-[1160px] flex-col gap-3 p-3 min-[720px]:flex-row min-[720px]:gap-4 min-[720px]:p-4">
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
            {showDownloadedStrip ? (
              <div
                className="glass-panel flex flex-wrap items-center justify-between gap-2.5 px-4 py-2.5"
                role="status"
              >
                <div className="flex min-w-0 items-center gap-2 text-[14px] font-semibold">
                  <span
                    className="inline-block h-2 w-2 shrink-0 rounded-full"
                    style={{
                      backgroundColor: 'var(--pf-success)',
                      boxShadow: '0 0 10px rgba(82, 183, 136, 0.7)',
                    }}
                    aria-hidden="true"
                  />
                  <span className="truncate">
                    {updateState.latestVersion
                      ? `Готово обновление v${updateState.latestVersion}`
                      : 'Готово обновление PixelFocus'}
                  </span>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <PixelButton
                    size="xs"
                    variant="primary"
                    onClick={() => void controller.installUpdate()}
                  >
                    Перезапустить и обновить
                  </PixelButton>
                  <button
                    type="button"
                    onClick={() => setDismissedUpdateVersion(downloadedVersionKey)}
                    aria-label="Скрыть уведомление об обновлении"
                    title="Скрыть"
                    className="inline-flex h-6 w-6 items-center justify-center rounded-lg text-[14px] font-bold transition-colors hover:opacity-80"
                    style={{ color: 'var(--pf-text-muted)' }}
                  >
                    ×
                  </button>
                </div>
              </div>
            ) : null}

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
    </div>
  );
};
