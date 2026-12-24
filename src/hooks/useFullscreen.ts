import { useCallback, useEffect, useState, type RefObject } from 'react';

/**
 * Fullscreen helper using native Fullscreen API with a CSS fixed-inset
 * fallback for browsers/devices (such as iOS Safari) that disallow element fullscreen.
 */
export function useFullscreen(targetRef: RefObject<HTMLElement | null>) {
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isCssFallback, setIsCssFallback] = useState(false);

  useEffect(() => {
    const onChange = () => {
      const active = Boolean(document.fullscreenElement);
      setIsFullscreen(active);
      if (!active) setIsCssFallback(false);
    };
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, []);

  const toggleFullscreen = useCallback(async () => {
    const el = targetRef.current;
    if (!el) return;

    if (isCssFallback) {
      setIsCssFallback(false);
      setIsFullscreen(false);
      return;
    }

    if (document.fullscreenElement) {
      await document.exitFullscreen().catch(() => {});
      setIsFullscreen(false);
      return;
    }

    if (typeof el.requestFullscreen === 'function') {
      try {
        await el.requestFullscreen();
        setIsFullscreen(true);
        return;
      } catch {
        // Fall through to CSS fallback
      }
    }

    setIsCssFallback(true);
    setIsFullscreen(true);
  }, [isCssFallback, targetRef]);

  return { isFullscreen, isCssFallback, toggleFullscreen };
}
