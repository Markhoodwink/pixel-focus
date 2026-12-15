import React, { useEffect, useState } from 'react';
import { normalizeInterfaceStyle } from '@pixel-focus/shared';
import { usePixelFocus } from './hooks/usePixelFocus';
import { ThemeProvider } from './theme/ThemeProvider';
import { MainWindowView } from './views/MainWindowView';
import { OverlayView } from './views/OverlayView';
import { PopoverView } from './views/PopoverView';

function resolveRoute(hash: string): 'popover' | 'overlay' | 'main' {
  if (hash.startsWith('#/popover')) return 'popover';
  if (hash.startsWith('#/overlay')) return 'overlay';
  return 'main';
}

export const App: React.FC = () => {
  const [route, setRoute] = useState<'popover' | 'overlay' | 'main'>(() =>
    resolveRoute(window.location.hash),
  );
  const controller = usePixelFocus();
  const { themeId, colorScheme, interfaceStyle } = controller.snapshot.state.settings;
  const resolvedStyle = normalizeInterfaceStyle(interfaceStyle);

  useEffect(() => {
    const onHashChange = () => setRoute(resolveRoute(window.location.hash));
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    const isOverlay = route === 'overlay';
    document.documentElement.classList.toggle('pf-overlay-mode', isOverlay);
    document.body.classList.toggle('pf-overlay-mode', isOverlay);
  }, [route]);

  return (
    <ThemeProvider
      themeId={themeId}
      colorScheme={colorScheme}
      interfaceStyle={resolvedStyle}
    >
      {route === 'popover' ? <PopoverView controller={controller} /> : null}
      {route === 'overlay' ? <OverlayView controller={controller} /> : null}
      {route === 'main' ? <MainWindowView controller={controller} /> : null}
    </ThemeProvider>
  );
};

export default App;
