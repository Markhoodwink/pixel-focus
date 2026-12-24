import React from 'react';
import { ColorScheme } from '@pixel-focus/shared';
import { SoundIcon, SunMoonIcon } from './Icons';

export type MainTab = 'focus' | 'resolve' | 'stats' | 'modes' | 'settings';

interface GlassSidebarRailProps {
  activeTab: MainTab;
  onSelectTab: (tab: MainTab) => void;
  colorScheme: ColorScheme;
  onToggleColorScheme: () => void;
  isFocusing: boolean;
  isSoundActive?: boolean;
  onToggleSound?: () => void;
  resolvePendingCount?: number;
  wrapUpSavedToday?: boolean;
  wrapUpShowPendingDot?: boolean;
  onOpenDailyWrapUp?: () => void;
}

const RAIL_TABS: ReadonlyArray<{
  id: MainTab;
  label: string;
}> = [
  { id: 'focus', label: 'Фокус' },
  { id: 'resolve', label: 'Перерешивание' },
  { id: 'stats', label: 'Статистика' },
  { id: 'modes', label: 'Режимы' },
  { id: 'settings', label: 'Настройки' },
];

function renderRailIcon(tab: MainTab): React.ReactNode {
  switch (tab) {
    case 'focus':
      return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="9" />
          <polyline points="12 7 12 12 15.5 14" />
        </svg>
      );
    case 'resolve':
      return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <polyline points="17 2 21 6 17 10" />
          <path d="M3 11v-1a4 4 0 0 1 4-4h14" />
          <polyline points="7 22 3 18 7 14" />
          <path d="M21 13v1a4 4 0 0 1-4 4H3" />
        </svg>
      );
    case 'stats':
      return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M4 20V14" />
          <path d="M10 20V6" />
          <path d="M16 20V11" />
          <path d="M22 20V4" />
        </svg>
      );
    case 'modes':
      return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="3" y="3" width="8" height="8" rx="1.5" />
          <rect x="13" y="3" width="8" height="8" rx="1.5" />
          <rect x="3" y="13" width="8" height="8" rx="1.5" />
          <rect x="13" y="13" width="8" height="8" rx="1.5" />
        </svg>
      );
    case 'settings':
      return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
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
  resolvePendingCount = 0,
  wrapUpSavedToday = false,
  wrapUpShowPendingDot = false,
  onOpenDailyWrapUp,
}) => {
  const isDark = colorScheme === 'dark';

  return (
    <aside
      className="glass-rail flex w-full shrink-0 flex-row items-center justify-between gap-2 border-b px-3 py-2 min-[760px]:h-full min-[760px]:w-[212px] min-[760px]:flex-col min-[760px]:items-stretch min-[760px]:border-b-0 min-[760px]:border-r min-[760px]:px-3 min-[760px]:py-4"
      aria-label="Боковая панель навигации"
    >
      <div className="flex min-w-0 flex-1 flex-row items-center gap-1 min-[760px]:flex-col min-[760px]:items-stretch min-[760px]:gap-1">
        <div
          className="hidden px-2.5 pb-2 text-[12px] font-medium min-[760px]:flex min-[760px]:items-center min-[760px]:justify-between"
          style={{ color: 'var(--pf-text-muted)' }}
        >
          <span>Разделы</span>
          {isFocusing ? (
            <span
              className="inline-flex items-center gap-1.5 text-[11px]"
              style={{ color: 'var(--pf-accent)' }}
            >
              <span
                className="inline-block h-1.5 w-1.5 rounded-full animate-pulse"
                style={{ backgroundColor: 'var(--pf-accent)' }}
                aria-hidden="true"
              />
              <span>Фокус</span>
            </span>
          ) : null}
        </div>

        <nav
          aria-label="Разделы"
          className="flex flex-1 flex-row items-center gap-1 min-[760px]:flex-initial min-[760px]:flex-col min-[760px]:items-stretch min-[760px]:gap-1"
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
                className="relative flex h-9 flex-1 items-center justify-center gap-2.5 rounded-[8px] px-2.5 text-[14px] font-medium transition-[background-color,color] duration-150 min-[760px]:flex-none min-[760px]:justify-start"
                style={{
                  backgroundColor: active ? 'var(--pf-surface-raised)' : 'transparent',
                  color: active ? 'var(--pf-text)' : 'var(--pf-text-muted)',
                }}
              >
                {active ? (
                  <span
                    aria-hidden="true"
                    className="hidden min-[760px]:block absolute left-0 top-2 bottom-2 w-[2px] rounded-r"
                    style={{ backgroundColor: 'var(--pf-accent)' }}
                  />
                ) : null}
                <span
                  className="flex w-4 shrink-0 items-center justify-center"
                  style={{ color: active ? 'var(--pf-accent)' : 'currentColor' }}
                >
                  {renderRailIcon(tab.id)}
                </span>
                <span className="hidden truncate min-[440px]:inline">{tab.label}</span>
                {tab.id === 'resolve' && resolvePendingCount > 0 ? (
                  <span
                    className="font-mono-meta ml-auto hidden text-[11px] font-medium min-[760px]:inline"
                    style={{ color: 'var(--pf-text-muted)' }}
                  >
                    {resolvePendingCount}
                  </span>
                ) : null}
              </button>
            );
          })}
        </nav>
      </div>

      <div
        className="flex shrink-0 flex-row items-center gap-1 min-[760px]:flex-col min-[760px]:items-stretch min-[760px]:gap-1 min-[760px]:border-t min-[760px]:pt-3"
        style={{ borderColor: 'var(--pf-hairline)' }}
      >
        {onOpenDailyWrapUp ? (
          <button
            type="button"
            onClick={onOpenDailyWrapUp}
            aria-label={wrapUpSavedToday ? 'Итоги записаны' : 'Итоги дня'}
            title={wrapUpSavedToday ? 'Итоги записаны (открыть)' : 'Подвести итоги дня'}
            className="flex h-9 w-9 items-center justify-center gap-2.5 rounded-[8px] px-2.5 text-[13px] font-medium transition-[background-color,color] duration-150 hover:bg-[var(--pf-surface-raised)] min-[760px]:w-full min-[760px]:justify-start"
            style={{ color: wrapUpSavedToday ? 'var(--pf-success)' : 'var(--pf-text-secondary)' }}
          >
            <span className="flex w-4 shrink-0 items-center justify-center">
              {wrapUpSavedToday ? (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              ) : (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
                </svg>
              )}
            </span>
            <span className="hidden truncate min-[760px]:inline">
              {wrapUpSavedToday ? 'Итоги записаны' : 'Итоги дня'}
            </span>
            {wrapUpShowPendingDot ? (
              <span
                className="ml-auto hidden h-1.5 w-1.5 shrink-0 rounded-full min-[760px]:inline-block"
                style={{ backgroundColor: 'var(--pf-text-secondary)' }}
                aria-hidden="true"
              />
            ) : null}
          </button>
        ) : null}

        {onToggleSound ? (
          <button
            type="button"
            onClick={onToggleSound}
            aria-label={isSoundActive ? 'Выключить звук фокуса' : 'Включить звук фокуса'}
            title={isSoundActive ? 'Выключить звук фокуса' : 'Включить звук фокуса'}
            className="flex h-9 w-9 items-center justify-center gap-2.5 rounded-[8px] px-2.5 text-[13px] font-medium transition-[background-color,color] duration-150 hover:bg-[var(--pf-surface-raised)] min-[760px]:w-full min-[760px]:justify-start"
            style={{
              backgroundColor: isSoundActive ? 'var(--pf-surface-raised)' : 'transparent',
              color: isSoundActive ? 'var(--pf-text)' : 'var(--pf-text-muted)',
            }}
          >
            <span
              className="flex w-4 shrink-0 items-center justify-center"
              style={{ color: isSoundActive ? 'var(--pf-accent)' : 'currentColor' }}
            >
              <SoundIcon active={isSoundActive} size={16} />
            </span>
            <span className="hidden truncate min-[760px]:inline">
              {isSoundActive ? 'Звук включён' : 'Звук выключен'}
            </span>
          </button>
        ) : null}

        <button
          type="button"
          onClick={onToggleColorScheme}
          aria-label={isDark ? 'Включить светлую тему' : 'Включить тёмную тему'}
          title={isDark ? 'Включить светлую тему' : 'Включить тёмную тему'}
          className="flex h-9 w-9 items-center justify-center gap-2.5 rounded-[8px] px-2.5 text-[13px] font-medium transition-[background-color,color] duration-150 hover:bg-[var(--pf-surface-raised)] min-[760px]:w-full min-[760px]:justify-start"
          style={{ color: 'var(--pf-text-secondary)' }}
        >
          <span className="flex w-4 shrink-0 items-center justify-center">
            <SunMoonIcon isDark={isDark} size={16} />
          </span>
          <span className="hidden truncate min-[760px]:inline">
            {isDark ? 'Тёмная тема' : 'Светлая тема'}
          </span>
        </button>
      </div>
    </aside>
  );
};
