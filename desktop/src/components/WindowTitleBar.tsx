import React, { useEffect, useState } from 'react';
import {
  ActiveSession,
  SessionPhase,
  SyncConnectionStatus,
  ThemeId,
} from '@pixel-focus/shared';
import { formatClock } from '../utils/formatters';
import { FocusRingLogo } from './Icons';
import { PixelBadge } from './PixelUI';

interface WindowTitleBarProps {
  activeSession: ActiveSession | null;
  phase: SessionPhase;
  liveSeconds: number | null;
  isShieldFocusing: boolean;
  syncStatus: SyncConnectionStatus;
  themeId: ThemeId;
  onSelectFocusTab: () => void;
  onCycleTheme: () => void;
}

const THEME_LABEL: Record<ThemeId, string> = {
  'new-year': 'Зимняя',
  'tropical-forest': 'Лесная',
  'midnight-aurora': 'Северное сияние',
};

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

export const WindowTitleBar: React.FC<WindowTitleBarProps> = ({
  activeSession,
  phase,
  liveSeconds,
  isShieldFocusing,
  syncStatus,
  themeId,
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

  const handleHeaderDoubleClick = (e: React.MouseEvent<HTMLElement>) => {
    if ((e.target as HTMLElement).closest('.pf-no-drag')) {
      return;
    }
    void window.pixelFocus?.toggleMaximizeWindow?.();
  };

  return (
    <header
      onDoubleClick={handleHeaderDoubleClick}
      className="pf-titlebar flex items-center justify-between gap-2 pl-3.5 pr-0"
    >
      <div className="flex min-w-0 items-center gap-2">
        <FocusRingLogo size={18} isFocusing={isShieldFocusing} />
        <span
          className="text-modern shrink-0 text-[13px] font-bold tracking-tight"
          style={{ color: 'var(--pf-text)' }}
        >
          PixelFocus
        </span>

        {activeSession && liveSeconds !== null ? (
          <button
            type="button"
            onClick={onSelectFocusTab}
            className="pf-no-drag inline-flex min-w-0 items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-semibold transition-opacity hover:opacity-90"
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
            <span className="max-w-[120px] truncate sm:max-w-[200px]">
              {phase === 'break' ? `Перерыв · ${activeSession.modeName}` : activeSession.modeName}
            </span>
            <span className="tabular-nums font-bold">· {formatClock(liveSeconds)}</span>
          </button>
        ) : null}
      </div>

      <div className="flex shrink-0 items-center gap-1.5">
        <div className="pf-no-drag hidden min-[520px]:flex items-center gap-1.5 pr-1">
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
            onClick={onCycleTheme}
            title="Переключить цветовую палитру"
            className="inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-semibold transition-colors"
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
                  themeId === 'new-year'
                    ? 'linear-gradient(135deg, #e63946, #457b9d)'
                    : themeId === 'tropical-forest'
                      ? 'linear-gradient(135deg, #bc6c25, #606c38)'
                      : 'linear-gradient(135deg, #7c3aed, #2dd4bf)',
              }}
              aria-hidden="true"
            />
            <span>{THEME_LABEL[themeId]}</span>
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
            <svg width="11" height="11" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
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
              <svg width="11" height="11" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.25" aria-hidden="true">
                <rect x="2" y="3.5" width="6.5" height="6.5" rx="0.8" />
                <path d="M4 3.5V2.3a.8.8 0 0 1 .8-.8h5a.8.8 0 0 1 .8.8v5a.8.8 0 0 1-.8.8H8.5" />
              </svg>
            ) : (
              <svg width="11" height="11" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.25" aria-hidden="true">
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
            <svg width="11" height="11" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" aria-hidden="true">
              <line x1="2.5" y1="2.5" x2="9.5" y2="9.5" />
              <line x1="9.5" y1="2.5" x2="2.5" y2="9.5" />
            </svg>
          </button>
        </div>
      </div>
    </header>
  );
};
