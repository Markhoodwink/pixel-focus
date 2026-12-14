import React from 'react';
import { PixelIconId } from '@pixel-focus/shared';

interface PixelIconProps {
  id: PixelIconId;
  size?: number;
  className?: string;
}

export const PixelIcon: React.FC<PixelIconProps> = ({
  id,
  size = 18,
  className = '',
}) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="currentColor"
      shapeRendering="crispEdges"
      className={className}
      aria-hidden="true"
    >
      {renderIconPixels(id)}
    </svg>
  );
};

function renderIconPixels(id: PixelIconId): React.ReactNode {
  switch (id) {
    case 'book':
      return (
        <>
          <rect x="2" y="2" width="5" height="12" />
          <rect x="9" y="2" width="5" height="12" />
          <rect x="7" y="3" width="2" height="11" opacity="0.65" />
          <rect x="3" y="4" width="3" height="1" fill="var(--pf-bg)" />
          <rect x="3" y="6" width="3" height="1" fill="var(--pf-bg)" />
          <rect x="10" y="4" width="3" height="1" fill="var(--pf-bg)" />
          <rect x="10" y="6" width="3" height="1" fill="var(--pf-bg)" />
        </>
      );
    case 'code':
      return (
        <>
          <rect x="4" y="4" width="2" height="2" />
          <rect x="2" y="6" width="2" height="4" />
          <rect x="4" y="10" width="2" height="2" />
          <rect x="10" y="4" width="2" height="2" />
          <rect x="12" y="6" width="2" height="4" />
          <rect x="10" y="10" width="2" height="2" />
          <rect x="8" y="4" width="2" height="3" opacity="0.8" />
          <rect x="7" y="7" width="2" height="3" opacity="0.8" />
          <rect x="6" y="10" width="2" height="2" opacity="0.8" />
        </>
      );
    case 'lightning':
      return (
        <>
          <rect x="8" y="1" width="4" height="2" />
          <rect x="6" y="3" width="4" height="2" />
          <rect x="4" y="5" width="5" height="2" />
          <rect x="3" y="7" width="9" height="2" />
          <rect x="7" y="9" width="4" height="2" />
          <rect x="5" y="11" width="4" height="2" />
          <rect x="4" y="13" width="3" height="2" />
        </>
      );
    case 'flame':
      return (
        <>
          <rect x="7" y="1" width="2" height="2" />
          <rect x="6" y="3" width="4" height="2" />
          <rect x="4" y="5" width="8" height="3" />
          <rect x="3" y="8" width="10" height="4" />
          <rect x="5" y="12" width="6" height="3" />
          <rect x="6" y="8" width="4" height="4" fill="var(--pf-bg)" />
        </>
      );
    case 'gamepad-off':
      return (
        <>
          <rect x="2" y="5" width="12" height="6" />
          <rect x="1" y="7" width="2" height="5" />
          <rect x="13" y="7" width="2" height="5" />
          <rect x="4" y="7" width="3" height="1" fill="var(--pf-bg)" />
          <rect x="5" y="6" width="1" height="3" fill="var(--pf-bg)" />
          <rect x="10" y="7" width="1" height="1" fill="var(--pf-bg)" />
          <rect x="11" y="8" width="1" height="1" fill="var(--pf-bg)" />
          <rect x="2" y="2" width="2" height="2" fill="var(--pf-accent)" />
          <rect x="4" y="4" width="2" height="2" fill="var(--pf-accent)" />
          <rect x="10" y="10" width="2" height="2" fill="var(--pf-accent)" />
          <rect x="12" y="12" width="2" height="2" fill="var(--pf-accent)" />
        </>
      );
    case 'music':
      return (
        <>
          <rect x="6" y="2" width="8" height="2" />
          <rect x="6" y="4" width="2" height="7" />
          <rect x="12" y="4" width="2" height="6" />
          <rect x="3" y="10" width="4" height="3" />
          <rect x="9" y="9" width="4" height="3" />
        </>
      );
    case 'chess-knight':
      return (
        <>
          <rect x="6" y="2" width="5" height="2" />
          <rect x="4" y="4" width="8" height="3" />
          <rect x="3" y="6" width="4" height="2" />
          <rect x="7" y="7" width="5" height="3" />
          <rect x="5" y="10" width="7" height="2" />
          <rect x="4" y="12" width="9" height="2" />
          <rect x="7" y="4" width="1" height="1" fill="var(--pf-bg)" />
        </>
      );
    case 'star':
      return (
        <>
          <rect x="7" y="1" width="2" height="3" />
          <rect x="5" y="4" width="6" height="2" />
          <rect x="1" y="6" width="14" height="2" />
          <rect x="3" y="8" width="10" height="2" />
          <rect x="4" y="10" width="3" height="2" />
          <rect x="9" y="10" width="3" height="2" />
          <rect x="3" y="12" width="2" height="2" />
          <rect x="11" y="12" width="2" height="2" />
        </>
      );
    case 'flask':
      return (
        <>
          <rect x="6" y="1" width="4" height="2" />
          <rect x="7" y="3" width="2" height="4" />
          <rect x="5" y="7" width="6" height="2" />
          <rect x="3" y="9" width="10" height="5" />
          <rect x="5" y="10" width="6" height="2" fill="var(--pf-bg)" />
        </>
      );
    case 'pencil':
      return (
        <>
          <rect x="11" y="2" width="3" height="3" />
          <rect x="9" y="4" width="3" height="3" />
          <rect x="7" y="6" width="3" height="3" />
          <rect x="5" y="8" width="3" height="3" />
          <rect x="3" y="10" width="3" height="3" />
          <rect x="2" y="12" width="2" height="2" />
        </>
      );
    case 'clock':
      return (
        <>
          <rect x="4" y="2" width="8" height="2" />
          <rect x="4" y="12" width="8" height="2" />
          <rect x="2" y="4" width="2" height="8" />
          <rect x="12" y="4" width="2" height="8" />
          <rect x="7" y="4" width="2" height="5" />
          <rect x="7" y="7" width="4" height="2" />
        </>
      );
    case 'target':
      return (
        <>
          <rect x="4" y="1" width="8" height="2" />
          <rect x="4" y="13" width="8" height="2" />
          <rect x="1" y="4" width="2" height="8" />
          <rect x="13" y="4" width="2" height="8" />
          <rect x="5" y="5" width="6" height="2" />
          <rect x="5" y="9" width="6" height="2" />
          <rect x="5" y="5" width="2" height="6" />
          <rect x="9" y="5" width="2" height="6" />
          <rect x="7" y="7" width="2" height="2" fill="var(--pf-accent)" />
        </>
      );
  }
}

export const SunMoonIcon: React.FC<{ isDark: boolean; size?: number }> = ({
  isDark,
  size = 16,
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 16 16"
    fill="currentColor"
    shapeRendering="crispEdges"
    aria-hidden="true"
  >
    {isDark ? (
      <>
        <rect x="5" y="2" width="6" height="2" />
        <rect x="3" y="4" width="4" height="8" />
        <rect x="5" y="12" width="6" height="2" />
        <rect x="11" y="4" width="2" height="2" />
      </>
    ) : (
      <>
        <rect x="7" y="1" width="2" height="2" />
        <rect x="7" y="13" width="2" height="2" />
        <rect x="1" y="7" width="2" height="2" />
        <rect x="13" y="7" width="2" height="2" />
        <rect x="5" y="5" width="6" height="6" />
        <rect x="3" y="3" width="2" height="2" />
        <rect x="11" y="3" width="2" height="2" />
        <rect x="3" y="11" width="2" height="2" />
        <rect x="11" y="11" width="2" height="2" />
      </>
    )}
  </svg>
);
