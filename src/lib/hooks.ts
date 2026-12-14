"use client";

import { useEffect, useState, type RefObject } from "react";

/**
 * Measures `ref`'s box and returns the largest scale (capped at `maxScale`)
 * at which a box of the given design size fits inside it. Returns `null`
 * until the first measurement, so callers can avoid a wrongly sized flash.
 */
export function useFitScale(
  ref: RefObject<HTMLElement | null>,
  width: number,
  height: number,
  { maxScale = 1.6, padding = 8 } = {},
): number | null {
  const [scale, setScale] = useState<number | null>(null);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => {
      const { width: w, height: h } = entry.contentRect;
      setScale(
        Math.max(
          0.3,
          Math.min(maxScale, (w - padding) / width, (h - padding) / height),
        ),
      );
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref, width, height, maxScale, padding]);

  return scale;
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
