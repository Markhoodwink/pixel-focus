import React, { useState } from 'react';
import { computeActiveElapsedSec, computeRemainingSec } from '@pixel-focus/shared';
import {
  PixelBadge,
  PixelButton,
  SchemeToggleButton,
} from '../components/PixelUI';
import { usePixelFocus } from '../hooks/usePixelFocus';
import { useInterfaceStyle } from '../theme/interfaceStyleContext';
import { formatClock } from '../utils/formatters';
import { FocusView } from './FocusView';
import { ModesView } from './ModesView';
import { SettingsView } from './SettingsView';
import { StatsView } from './StatsView';

type MainTab = 'focus' | 'stats' | 'modes' | 'settings';

interface MainWindowViewProps {
  controller: ReturnType<typeof usePixelFocus>;
}

const TABS: Array<{ id: MainTab; label: string }> = [
  { id: 'focus', label: 'Фокус' },
  { id: 'stats', label: 'Статистика' },
  { id: 'modes', label: 'Режимы' },
  { id: 'settings', label: 'Настройки' },
];

export const MainWindowView: React.FC<MainWindowViewProps> = ({ controller }) => {
  const [activeTab, setActiveTab] = useState<MainTab>('focus');
  const interfaceStyle = useInterfaceStyle();
  const isGlass = interfaceStyle === 'glass';
  const { snapshot, nowMs } = controller;
  const { activeSession, settings } = snapshot.state;

  const liveSeconds = activeSession
    ? activeSession.timerKind === 'timer'
      ? (computeRemainingSec(activeSession, nowMs) ?? 0)
      : computeActiveElapsedSec(activeSession, nowMs)
    : null;

  return (
    <div className="flex min-h-screen flex-col">
      <header
        className={isGlass ? 'sticky top-0 z-30 border-b' : 'border-b-2'}
        style={
          isGlass
            ? {
                borderColor: 'rgba(255, 255, 255, 0.08)',
                backgroundColor: 'rgba(10, 15, 36, 0.72)',
                backdropFilter: 'blur(20px) saturate(140%)',
                WebkitBackdropFilter: 'blur(20px) saturate(140%)',
              }
            : {
                borderColor: 'var(--pf-border)',
                backgroundColor: 'var(--pf-header-bg)',
                boxShadow: 'inset 0 -2px 0 0 rgba(0, 0, 0, 0.06)',
              }
        }
      >
        <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-x-3 gap-y-2.5 px-3 py-2.5 sm:px-5 sm:py-3">
          <div className="flex min-w-0 items-center gap-2.5">
            {isGlass ? (
              <span
                className="inline-block h-2.5 w-2.5 shrink-0 rounded-full"
                style={{
                  background: 'linear-gradient(135deg, #ff9e00, #ff6b00)',
                  boxShadow: '0 0 12px rgba(255, 158, 0, 0.75)',
                }}
                aria-hidden="true"
              />
            ) : null}
            <span
              className={
                isGlass
                  ? 'text-modern shrink-0 text-[16px] font-bold tracking-tight text-white'
                  : 'font-digits shrink-0 text-[14px] sm:text-[15px]'
              }
            >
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
            className={
              isGlass
                ? 'grid w-full grid-cols-2 gap-1 rounded-2xl border p-1 min-[480px]:grid-cols-4 sm:order-2 sm:flex sm:w-auto sm:flex-wrap sm:items-center'
                : 'grid w-full grid-cols-2 gap-1.5 min-[480px]:grid-cols-4 sm:order-2 sm:flex sm:w-auto sm:flex-wrap sm:items-center'
            }
            style={
              isGlass
                ? {
                    borderColor: 'rgba(255, 255, 255, 0.08)',
                    backgroundColor: 'rgba(255, 255, 255, 0.04)',
                  }
                : undefined
            }
            aria-label="Разделы"
          >
            {TABS.map((tab) => (
              <PixelButton
                key={tab.id}
                size="sm"
                variant={activeTab === tab.id ? 'primary' : 'neutral'}
                onClick={() => setActiveTab(tab.id)}
                className={isGlass && activeTab !== tab.id ? 'border-transparent bg-transparent whitespace-nowrap' : 'whitespace-nowrap'}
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
