import React, { useEffect, useState } from 'react';
import {
  ActiveSession,
  SessionPhase,
  SyncConnectionStatus,
  ThemeId,
} from '@pixel-focus/shared';
import { formatClock } from '../utils/formatters';
import { FocusRingLogo } from './Icons';
import { WinterTitlebarGarland } from './winter/WinterAtmosphere';

interface WindowTitleBarProps {
  activeSession: ActiveSession | null;
  phase: SessionPhase;
  liveSeconds: number | null;
  isShieldFocusing: boolean;
  syncStatus: SyncConnectionStatus;
  themeId: ThemeId;
  winterDecorActive?: boolean;
  onSelectFocusTab: () => void;
  onCycleTheme: () => void;
}

const THEME_META: Record<ThemeId, { label: string; swatch: string }> = {
  'new-year': { label: 'Зимняя', swatch: '#e63946' },
  'tropical-forest': { label: 'Лесная', swatch: '#bc6c25' },
  'midnight-aurora': { label: 'Северное сияние', swatch: '#7c3aed' },
};

const SYNC_STRIP_META: Record<
  SyncConnectionStatus,
  { text: string; color: string }
> = {
  connected: { text: 'Live', color: 'var(--pf-success)' },
  connecting: { text: 'Синхр…', color: 'var(--pf-warning)' },
  disconnected: { text: 'Офлайн', color: 'var(--pf-text-muted)' },
  auth_error: { text: 'Ошибка 401', color: 'var(--pf-danger)' },
  error: { text: 'Нет связи', color: 'var(--pf-warning)' },
};

export const WindowTitleBar: React.FC<WindowTitleBarProps> = ({
  activeSession,
  phase,
  liveSeconds,
  isShieldFocusing,
  syncStatus,
  themeId,
  winterDecorActive = false,
  onSelectFocusTab,
  onCycleTheme,
}) => {
  const [isMaximized, setIsMaximized] = useState(false);

  useEffect(() => {
    const bridge = window.pixelFocus;
    if (!bridge) {
      return;
    }
    let mounted = true;
    if (typeof bridge.getWindowMaximized === 'function') {
      void bridge.getWindowMaximized().then((max) => {
        if (mounted) setIsMaximized(max);
      });
    }
    const unsub =
      typeof bridge.onWindowMaximizedChanged === 'function'
        ? bridge.onWindowMaximizedChanged((max) => {
            if (mounted) setIsMaximized(max);
          })
        : () => undefined;
    return () => {
      mounted = false;
      unsub();
    };
  }, []);

  const syncMeta = SYNC_STRIP_META[syncStatus];
  const themeMeta = THEME_META[themeId];

  const handleHeaderDoubleClick = (e: React.MouseEvent<HTMLElement>) => {
    if ((e.target as HTMLElement).closest('.pf-no-drag')) {
      return;
    }
    void window.pixelFocus?.toggleMaximizeWindow?.();
  };

  return (
    <header
      onDoubleClick={handleHeaderDoubleClick}
      className="pf-titlebar flex items-center justify-between gap-2 pl-3 pr-0"
    >
      <WinterTitlebarGarland enabled={winterDecorActive} />
      <div className="flex min-w-0 items-center gap-2.5">
        <div className="flex shrink-0 items-center gap-2">
          <FocusRingLogo size={16} isFocusing={isShieldFocusing} />
          <span
            className="text-modern shrink-0 text-[13px] font-semibold leading-none"
            style={{ color: 'var(--pf-text)' }}
          >
            PixelFocus
          </span>
        </div>

        {activeSession && liveSeconds !== null ? (
          <button
            type="button"
            onClick={onSelectFocusTab}
            className="pf-no-drag inline-flex h-6 min-w-0 items-center gap-1.5 rounded-[6px] border px-2 text-[12px] font-medium transition-colors"
            style={{
              backgroundColor: 'var(--pf-surface-raised)',
              borderColor: 'var(--pf-hairline)',
              color: 'var(--pf-text)',
            }}
            title="Перейти к активному таймеру"
          >
            <span
              className={`inline-block h-1.5 w-1.5 shrink-0 rounded-full ${isShieldFocusing ? 'animate-pulse' : ''}`}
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
              {activeSession.isStandaloneBreak
                ? 'Свободный отдых'
                : phase === 'break'
                  ? `Перерыв · ${activeSession.modeName}`
                  : activeSession.modeName}
            </span>
            <span className="font-mono-meta text-[11px]" style={{ color: 'var(--pf-text-secondary)' }}>
              {formatClock(liveSeconds)}
            </span>
          </button>
        ) : null}
      </div>

      <div className="flex shrink-0 items-center gap-1.5">
        <div className="pf-no-drag hidden min-[520px]:flex items-center gap-2 pr-1">
          <span
            className="inline-flex items-center gap-1.5 px-1.5 text-[12px] font-medium"
            style={{ color: 'var(--pf-text-muted)' }}
          >
            <span
              className="inline-block h-1.5 w-1.5 rounded-full"
              style={{ backgroundColor: syncMeta.color }}
              aria-hidden="true"
            />
            <span>{syncMeta.text}</span>
          </span>

          <button
            type="button"
            onClick={onCycleTheme}
            title="Переключить цветовую палитру"
            className="inline-flex h-6 items-center gap-1.5 rounded-[6px] border px-2 text-[12px] font-medium transition-colors"
            style={{
              backgroundColor: 'var(--pf-surface-raised)',
              borderColor: 'var(--pf-hairline)',
              color: 'var(--pf-text-secondary)',
            }}
          >
            <span
              className="inline-block h-2 w-2 rounded-full"
              style={{ backgroundColor: themeMeta.swatch }}
              aria-hidden="true"
            />
            <span>{themeMeta.label}</span>
          </button>
        </div>

        <div className="pf-no-drag flex items-center" role="group" aria-label="Управление окном">
          <button
            type="button"
            onClick={() => void window.pixelFocus?.minimizeWindow?.()}
            aria-label="Свернуть"
            title="Свернуть"
            className="pf-win-btn"
          >
            <svg width="11" height="11" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
              <line x1="2" y1="6" x2="10" y2="6" />
            </svg>
          </button>

          <button
            type="button"
            onClick={() => void window.pixelFocus?.toggleMaximizeWindow?.()}
            aria-label={isMaximized ? 'Восстановить' : 'Развернуть'}
            title={isMaximized ? 'Восстановить' : 'Развернуть'}
            className="pf-win-btn"
          >
            {isMaximized ? (
              <svg width="11" height="11" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
                <rect x="2" y="3.5" width="6.5" height="6.5" rx="0.8" />
                <path d="M4 3.5V2.3a.8.8 0 0 1 .8-.8h5a.8.8 0 0 1 .8.8v5a.8.8 0 0 1-.8.8H8.5" />
              </svg>
            ) : (
              <svg width="11" height="11" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
                <rect x="2" y="2" width="8" height="8" rx="1" />
              </svg>
            )}
          </button>

          <button
            type="button"
            onClick={() => void window.pixelFocus?.closeWindow?.()}
            aria-label="Скрыть в трей"
            title="Скрыть в трей"
            className="pf-win-btn pf-win-btn-close"
          >
            <svg width="11" height="11" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
              <line x1="2.5" y1="2.5" x2="9.5" y2="9.5" />
              <line x1="9.5" y1="2.5" x2="2.5" y2="9.5" />
            </svg>
          </button>
        </div>
      </div>
    </header>
  );
};
