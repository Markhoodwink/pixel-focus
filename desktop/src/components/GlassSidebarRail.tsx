import React from 'react';
import { ColorScheme } from '@pixel-focus/shared';
import { FocusRingLogo, SunMoonIcon } from './Icons';

export type MainTab = 'focus' | 'stats' | 'modes' | 'settings';

interface GlassSidebarRailProps {
  activeTab: MainTab;
  onSelectTab: (tab: MainTab) => void;
  colorScheme: ColorScheme;
  onToggleColorScheme: () => void;
  isFocusing: boolean;
  isSoundActive?: boolean;
  onToggleSound?: () => void;
}

const RAIL_TABS: ReadonlyArray<{
  id: MainTab;
  label: string;
  shortLabel: string;
}> = [
  { id: 'focus', label: 'Фокус', shortLabel: 'Фокус' },
  { id: 'stats', label: 'Статистика', shortLabel: 'Статы' },
  { id: 'modes', label: 'Режимы', shortLabel: 'Режимы' },
  { id: 'settings', label: 'Настройки', shortLabel: 'Опции' },
];

function renderRailIcon(tab: MainTab): React.ReactNode {
  switch (tab) {
    case 'focus':
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="9" />
          <polyline points="12 7 12 12 15.5 14" />
        </svg>
      );
    case 'stats':
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M4 20V14" />
          <path d="M10 20V6" />
          <path d="M16 20V11" />
          <path d="M22 20V4" />
        </svg>
      );
    case 'modes':
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="3" y="3" width="8" height="8" rx="2" />
          <rect x="13" y="3" width="8" height="8" rx="2" />
          <rect x="3" y="13" width="8" height="8" rx="2" />
          <rect x="13" y="13" width="8" height="8" rx="2" />
        </svg>
      );
    case 'settings':
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z" />
          <circle cx="12" cy="12" r="3" />
        </svg>
      );
  }
}

export const GlassSidebarRail: React.FC<GlassSidebarRailProps> = ({
  activeTab,
  onSelectTab,
  colorScheme,
  onToggleColorScheme,
  isFocusing,
  isSoundActive = false,
  onToggleSound,
}) => {
  const isDark = colorScheme === 'dark';

  return (
    <aside
      className="glass-rail sticky top-3 z-30 flex w-full shrink-0 flex-row items-center justify-between gap-2 rounded-2xl px-2.5 py-2 min-[720px]:top-4 min-[720px]:h-[calc(100vh-38px-2rem)] min-[720px]:w-[72px] min-[720px]:flex-col min-[720px]:rounded-[22px] min-[720px]:px-2 min-[720px]:py-3.5"
      aria-label="Боковая панель навигации"
    >
      <div className="hidden min-[720px]:flex flex-col items-center">
        <div
          className="flex h-10 w-10 items-center justify-center rounded-2xl border transition-all duration-300"
          style={{
            background: isFocusing
              ? 'var(--pf-glass-chip-active-bg)'
              : 'var(--pf-glass-inset-bg)',
            borderColor: isFocusing ? 'var(--pf-glass-chip-active-border)' : 'var(--pf-glass-border)',
            boxShadow: isFocusing ? '0 0 22px rgba(var(--pf-accent-rgb), 0.28)' : 'none',
          }}
          aria-hidden="true"
        >
          <FocusRingLogo size={22} isFocusing={isFocusing} />
        </div>
      </div>

      <nav
        aria-label="Разделы"
        className="flex flex-1 flex-row items-center justify-around gap-1 min-[720px]:w-full min-[720px]:flex-initial min-[720px]:flex-col min-[720px]:justify-center min-[720px]:gap-2"
      >
        {RAIL_TABS.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelectTab(tab.id)}
              aria-label={tab.label}
              aria-current={active ? 'page' : undefined}
              title={tab.label}
              className="pf-rail-item relative flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl border px-2 transition-all duration-150 min-[720px]:h-11 min-[720px]:w-11 min-[720px]:flex-none min-[720px]:rounded-2xl min-[720px]:px-0"
              style={{
                background: active ? 'var(--pf-glass-chip-active-bg)' : 'transparent',
                borderColor: active ? 'var(--pf-glass-chip-active-border)' : 'transparent',
                color: active ? 'var(--pf-glass-chip-active-text)' : 'var(--pf-text-muted)',
                boxShadow: active ? '0 0 18px rgba(var(--pf-accent-rgb), 0.16)' : 'none',
              }}
            >
              {active ? (
                <span
                  aria-hidden="true"
                  className="hidden min-[720px]:block absolute -left-2 top-1/2 h-5 w-1 -translate-y-1/2 rounded-r-full"
                  style={{
                    background: 'linear-gradient(180deg, var(--pf-ring-start) 0%, var(--pf-ring-end) 100%)',
                    boxShadow: '0 0 10px rgba(var(--pf-accent-rgb), 0.6)',
                  }}
                />
              ) : null}
              {renderRailIcon(tab.id)}
              <span
                aria-hidden="true"
                className="hidden text-[12px] font-semibold min-[430px]:inline min-[720px]:hidden"
              >
                {tab.shortLabel}
              </span>
              <span aria-hidden="true" className="pf-rail-tooltip hidden min-[720px]:block">
                {tab.label}
              </span>
            </button>
          );
        })}
      </nav>

      <div className="flex shrink-0 flex-row items-center gap-1 min-[720px]:flex-col min-[720px]:gap-2">
        {onToggleSound ? (
          <button
            type="button"
            onClick={onToggleSound}
            aria-label={isSoundActive ? 'Выключить звук фокуса' : 'Включить звук фокуса'}
            title={isSoundActive ? 'Выключить звук фокуса' : 'Включить звук фокуса'}
            className="pf-rail-item flex h-10 w-10 items-center justify-center rounded-xl border transition-all duration-150 min-[720px]:h-10 min-[720px]:w-10 min-[720px]:rounded-2xl"
            style={{
              background: isSoundActive ? 'var(--pf-glass-chip-active-bg)' : 'var(--pf-glass-inset-bg)',
              borderColor: isSoundActive ? 'var(--pf-glass-chip-active-border)' : 'var(--pf-glass-border)',
              color: isSoundActive ? 'var(--pf-glass-chip-active-text)' : 'var(--pf-text-muted)',
            }}
          >
            {isSoundActive ? (
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
              </svg>
            ) : (
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                <line x1="23" y1="9" x2="17" y2="15" />
                <line x1="17" y1="9" x2="23" y2="15" />
              </svg>
            )}
            <span aria-hidden="true" className="pf-rail-tooltip hidden min-[720px]:block">
              {isSoundActive ? 'Звук фокуса: вкл' : 'Звук фокуса: выкл'}
            </span>
          </button>
        ) : null}

        <button
          type="button"
          onClick={onToggleColorScheme}
          aria-label={isDark ? 'Включить светлую тему' : 'Включить тёмную тему'}
          title={isDark ? 'Включить светлую тему' : 'Включить тёмную тему'}
          className="pf-rail-item flex h-10 w-10 items-center justify-center rounded-xl border transition-all duration-150 min-[720px]:h-10 min-[720px]:w-10 min-[720px]:rounded-2xl"
          style={{
            background: 'var(--pf-glass-inset-bg)',
            borderColor: 'var(--pf-glass-border)',
            color: 'var(--pf-text)',
          }}
        >
          <SunMoonIcon isDark={isDark} size={18} />
          <span aria-hidden="true" className="pf-rail-tooltip hidden min-[720px]:block">
            {isDark ? 'Светлая тема' : 'Тёмная тема'}
          </span>
        </button>
      </div>
    </aside>
  );
};
