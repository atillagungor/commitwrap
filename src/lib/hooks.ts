"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

function subscribeToResize(callback: () => void) {
  window.addEventListener("resize", callback);
  return () => window.removeEventListener("resize", callback);
}

/**
 * Returns the largest scale (capped at `maxScale`) at which a box of the given
 * design size still fits the viewport, leaving `reservedHeight` px for the UI
 * around it.
 */
export function useFitScale(
  width: number,
  height: number,
  { maxScale = 1.6, padding = 32, reservedHeight = 330 } = {},
): number {
  return useSyncExternalStore(
    subscribeToResize,
    () =>
      Math.min(
        maxScale,
        (window.innerWidth - padding) / width,
        (window.innerHeight - reservedHeight) / height,
      ),
    () => 1,
  );
}

/**
 * Animates a number from 0 to `target` with an ease-out curve. Honors
 * `prefers-reduced-motion` by jumping straight to the final value.
 */
export function useCountUp(
  target: number,
  enabled: boolean,
  durationMs = 1400,
): number {
  const [value, setValue] = useState(enabled ? 0 : target);

  useEffect(() => {
    if (!enabled) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let start: number | null = null;

    const tick = (now: number) => {
      start ??= now;
      const t = reduced.matches ? 1 : Math.min(1, (now - start) / durationMs);
      setValue(Math.round(target * (1 - Math.pow(1 - t, 4))));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, enabled, durationMs]);

  return enabled ? value : target;
}

/** Flips to `true` on the frame after mount, to trigger CSS transitions. */
export function useMounted(enabled: boolean): boolean {
  const [mounted, setMounted] = useState(!enabled);

  useEffect(() => {
    if (!enabled) return;
    const frame = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(frame);
  }, [enabled]);

  return enabled ? mounted : true;
}
