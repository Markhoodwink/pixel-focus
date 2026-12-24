import React, { useEffect, useState } from 'react';
import {
  computeActiveElapsedSec,
  computePhaseRemainingSec,
  getDailyWrapUpStatus,
  isFocusShieldActive,
  resolveSessionPhase,
  ThemeId,
  toLocalDateKey,
} from '@pixel-focus/shared';
import { GlassSidebarRail, MainTab } from '../components/GlassSidebarRail';
import { CloseIcon } from '../components/Icons';
import { PixelButton, PixelModal } from '../components/PixelUI';
import { SessionReviewForm } from '../components/review/SessionReviewForm';
import { WindowTitleBar } from '../components/WindowTitleBar';
import { DailyWrapUpModal } from '../components/wrapup/DailyWrapUpModal';
import {
  WinterBottomDrift,
  WinterSnowfallOverlay,
} from '../components/winter/WinterAtmosphere';
import { isWinterDecorActive } from '../components/winter/winterDecor';
import { useAmbientAudio } from '../hooks/useAmbientAudio';
import { usePixelFocus } from '../hooks/usePixelFocus';
import { formatDurationRu } from '../utils/formatters';
import { FocusView } from './FocusView';
import { ModesView } from './ModesView';
import { ResolveQueueView } from './ResolveQueueView';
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
  const [wrapUpDateKey, setWrapUpDateKey] = useState<string | null>(null);
  const [draftEditSessionId, setDraftEditSessionId] = useState<string | null>(null);
  const { snapshot, updateState, nowMs } = controller;
  const { activeSession, settings, dailyWrapUps, modes, sessions } = snapshot.state;

  useEffect(() => {
    const bridge = window.pixelFocus;
    if (!bridge || typeof bridge.onOpenDailyWrapUp !== 'function') {
      return;
    }
    return bridge.onOpenDailyWrapUp((requestedDateKey) => {
      setWrapUpDateKey(requestedDateKey || toLocalDateKey(new Date()));
    });
  }, []);

  const wrapUpStatus = getDailyWrapUpStatus(dailyWrapUps, new Date(nowMs));

  const phase = resolveSessionPhase(activeSession);
  const liveSeconds = activeSession
    ? phase === 'focus'
      ? (computePhaseRemainingSec(activeSession, nowMs) ??
        computeActiveElapsedSec(activeSession, nowMs))
      : (computePhaseRemainingSec(activeSession, nowMs) ?? 0)
    : null;

  const isShieldFocusing = isFocusShieldActive(activeSession);
  const resolvePendingCount = (snapshot.state.resolveQueue ?? []).filter(
    (item) => item.status === 'pending',
  ).length;

  useAmbientAudio({
    sound: settings.ambientSound,
    volume: settings.ambientVolume,
    isSessionRunning: activeSession?.status === 'running',
    phase,
    sessionId: activeSession?.id ?? null,
    isStandaloneBreak: Boolean(activeSession?.isStandaloneBreak),
    phaseRemainingSec: liveSeconds,
    previewActive: soundPreview,
    customLoader: controller.readCustomSound,
  });

  const winterActive = isWinterDecorActive(
    settings.themeId,
    snapshot.localConfig.winterDecorEnabled,
  );

  const currentThemeIdx = THEME_ORDER.indexOf(settings.themeId);
  const nextThemeId = THEME_ORDER[(currentThemeIdx + 1) % THEME_ORDER.length];

  const downloadedVersionKey = updateState.latestVersion ?? 'downloaded';
  const showDownloadedStrip =
    updateState.status === 'downloaded' && dismissedUpdateVersion !== downloadedVersionKey;

  return (
    <div className="relative flex h-screen flex-col overflow-hidden" style={{ backgroundColor: 'var(--pf-bg)' }}>
      <WinterSnowfallOverlay enabled={winterActive} variant="main" />
      <WinterBottomDrift enabled={winterActive} />
      <WindowTitleBar
        activeSession={activeSession}
        phase={phase}
        liveSeconds={liveSeconds}
        isShieldFocusing={isShieldFocusing}
        syncStatus={snapshot.syncStatus}
        themeId={settings.themeId}
        winterDecorActive={winterActive}
        onSelectFocusTab={() => setActiveTab('focus')}
        onCycleTheme={() => void controller.updateSettings({ themeId: nextThemeId })}
      />

      <div className="relative z-10 flex min-h-0 flex-1 flex-col min-[760px]:flex-row">
        <GlassSidebarRail
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          colorScheme={settings.colorScheme}
          onToggleColorScheme={() => void controller.toggleColorScheme()}
          isFocusing={isShieldFocusing}
          isSoundActive={settings.ambientSound !== 'off'}
          resolvePendingCount={resolvePendingCount}
          wrapUpSavedToday={wrapUpStatus.isSavedToday}
          wrapUpShowPendingDot={wrapUpStatus.showPendingDot}
          onOpenDailyWrapUp={() => setWrapUpDateKey(wrapUpStatus.todayKey)}
          onToggleSound={() => {
            const nextSound = settings.ambientSound === 'off' ? 'fireplace' : 'off';
            if (nextSound === 'off') setSoundPreview(false);
            void controller.updateSettings({ ambientSound: nextSound });
          }}
        />

        <div className="flex-1 overflow-y-auto">
          <div className="mx-auto flex min-h-full w-full max-w-[1360px] flex-col gap-4 p-4 sm:p-6 min-[1040px]:px-8">
            {showDownloadedStrip ? (
              <div
                className="flex flex-wrap items-center justify-between gap-3 rounded-[10px] border px-4 py-2.5"
                style={{
                  backgroundColor: 'var(--pf-surface)',
                  borderColor: 'var(--pf-hairline)',
                }}
                role="status"
              >
                <div className="flex min-w-0 items-center gap-2 text-[14px] font-medium">
                  <span
                    className="inline-block h-2 w-2 shrink-0 rounded-full"
                    style={{ backgroundColor: 'var(--pf-success)' }}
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
                    className="inline-flex h-7 w-7 items-center justify-center rounded-[6px] transition-colors hover:bg-[var(--pf-surface-raised)]"
                    style={{ color: 'var(--pf-text-muted)' }}
                  >
                    <CloseIcon size={15} />
                  </button>
                </div>
              </div>
            ) : null}

            <main className="pf-fade-in flex flex-1 flex-col">
              {activeTab === 'focus' ? (
                <FocusView
                  controller={controller}
                  soundPreview={soundPreview}
                  onToggleSoundPreview={() => setSoundPreview((prev) => !prev)}
                  onOpenStats={() => setActiveTab('stats')}
                  onOpenDailyWrapUp={(dateKey) => setWrapUpDateKey(dateKey ?? wrapUpStatus.todayKey)}
                  winterDecorActive={winterActive}
                />
              ) : null}
              {activeTab === 'resolve' ? <ResolveQueueView controller={controller} /> : null}
              {activeTab === 'stats' ? (
                <StatsView
                  controller={controller}
                  onOpenDailyWrapUp={(dateKey) => setWrapUpDateKey(dateKey)}
                />
              ) : null}
              {activeTab === 'modes' ? <ModesView controller={controller} /> : null}
              {activeTab === 'settings' ? <SettingsView controller={controller} /> : null}
            </main>
          </div>
        </div>
      </div>

      <DailyWrapUpModal
        open={wrapUpDateKey !== null}
        initialDateKey={wrapUpDateKey ?? wrapUpStatus.todayKey}
        modes={modes}
        sessions={sessions}
        dailyWrapUps={dailyWrapUps}
        onClose={() => setWrapUpDateKey(null)}
        onSave={controller.upsertDailyWrapUp}
        onEditDraftSession={(sessionId) => setDraftEditSessionId(sessionId)}
      />

      {(() => {
        const editingSession = draftEditSessionId
          ? sessions.find((s) => s.id === draftEditSessionId) ?? null
          : null;
        const editingMode = editingSession
          ? modes.find((m) => m.id === editingSession.modeId) ?? { name: editingSession.modeName }
          : null;
        return (
          <PixelModal
            open={Boolean(editingSession)}
            size="lg"
            title={editingSession?.isDraft ? 'Заполнить черновик сессии' : 'Редактировать итог сессии'}
            onClose={() => setDraftEditSessionId(null)}
          >
            {editingSession ? (
              <SessionReviewForm
                mode={editingMode}
                initial={editingSession}
                modeLabel={`${editingSession.modeName} · ${formatDurationRu(editingSession.elapsedSec)}`}
                secondaryLabel={editingSession.isDraft ? 'Оставить черновиком' : 'Отмена'}
                onSave={async (review) => {
                  await controller.updateSessionReview({
                    sessionId: editingSession.id,
                    ...review,
                    isDraft: false,
                  });
                  setDraftEditSessionId(null);
                }}
                onSaveDraft={async (partial) => {
                  if (editingSession.isDraft) {
                    await controller.updateSessionReview({
                      sessionId: editingSession.id,
                      ...partial,
                      isDraft: true,
                    });
                  }
                  setDraftEditSessionId(null);
                }}
              />
            ) : null}
          </PixelModal>
        );
      })()}
    </div>
  );
};
