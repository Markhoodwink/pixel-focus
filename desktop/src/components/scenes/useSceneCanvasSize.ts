import React, { useEffect, useState } from 'react';

export const SCENE_HEIGHT_MAIN = 210;
export const SCENE_HEIGHT_COMPACT = 112;
export const SCENE_MIN_DIM = 80;
export const SCENE_MAX_HEIGHT = 320;
export const SCENE_MAX_WIDTH = 1600;

export interface SceneCanvasSize {
  width: number;
  height: number;
}

/**
 * Observes a scene container's layout box without ever mutating CSS heights or
 * letting HiDPI backing-store sizing trigger an unbounded ResizeObserver loop.
 */
export function useSceneCanvasSize(
  containerRef: React.RefObject<HTMLDivElement | null>,
  compact: boolean,
): SceneCanvasSize {
  const [size, setSize] = useState<SceneCanvasSize>(() =>
    compact
      ? { width: 320, height: SCENE_HEIGHT_COMPACT }
      : { width: 440, height: SCENE_HEIGHT_MAIN },
  );

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;

    const updateSize = () => {
      let rawW = el.clientWidth;
      let rawH = el.clientHeight;
      if (rawW === 0 || rawH === 0) {
        const rect = el.getBoundingClientRect();
        rawW = rawW || rect.width;
        rawH = rawH || rect.height;
      }
      if (rawW <= 40 || rawH <= 40) return;

      const nextW = Math.min(Math.max(Math.round(rawW), SCENE_MIN_DIM), SCENE_MAX_WIDTH);
      const nextH = Math.min(Math.max(Math.round(rawH), SCENE_MIN_DIM), SCENE_MAX_HEIGHT);
      setSize((prev) =>
        prev.width === nextW && prev.height === nextH ? prev : { width: nextW, height: nextH },
      );
    };

    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(el);
    return () => ro.disconnect();
  }, [containerRef]);

  return size;
}
