import React, { useState } from 'react';
import { computeActiveElapsedSec, computeRemainingSec } from '@pixel-focus/shared';
import {
  PixelBadge,
  PixelButton,
  SchemeToggleButton,
} from '../components/PixelUI';
import { usePixelFocus } from '../hooks/usePixelFocus';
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
        className="flex flex-wrap items-center justify-between gap-3 border-b-2 px-5 py-3"
        style={{
          borderColor: 'var(--pf-border)',
          backgroundColor: 'var(--pf-surface)',
        }}
      >
        <div className="flex items-center gap-3">
          <span className="font-digits text-sm">PixelFocus</span>
          {activeSession && liveSeconds !== null ? (
            <PixelBadge tone={activeSession.status === 'running' ? 'accent' : 'warning'}>
              {activeSession.modeName} · {formatClock(liveSeconds)}
            </PixelBadge>
          ) : null}
        </div>

        <nav className="flex flex-wrap items-center gap-1.5" aria-label="Разделы">
          {TABS.map((tab) => (
            <PixelButton
              key={tab.id}
              size="sm"
              variant={activeTab === tab.id ? 'primary' : 'neutral'}
              onClick={() => setActiveTab(tab.id)}
            >
              {tab.label}
            </PixelButton>
          ))}
          <SchemeToggleButton
            colorScheme={settings.colorScheme}
            onToggle={() => void controller.toggleColorScheme()}
          />
        </nav>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 p-5">
        {activeTab === 'focus' ? <FocusView controller={controller} /> : null}
        {activeTab === 'stats' ? <StatsView controller={controller} /> : null}
        {activeTab === 'modes' ? <ModesView controller={controller} /> : null}
        {activeTab === 'settings' ? <SettingsView controller={controller} /> : null}
      </main>
    </div>
  );
};
