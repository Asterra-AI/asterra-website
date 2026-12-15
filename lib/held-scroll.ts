"use client";

import { useMotionValue, useScroll, type MotionValue } from "motion/react";
import { useEffect, useSyncExternalStore, type RefObject } from "react";

/**
 * A hook for a media query. The server cannot know the answer, so it reports
 * `onServer` through hydration and the browser corrects it straight after.
 */
export const media = (query: string, onServer: boolean) => {
  const watch = (onChange: () => void) => {
    const list = window.matchMedia(query);
    list.addEventListener("change", onChange);
    return () => list.removeEventListener("change", onChange);
  };
  return () =>
    useSyncExternalStore(
      watch,
      () => window.matchMedia(query).matches,
      () => onServer,
    );
};

/**
 * How far through a stretch of scrolling an element is, from 0 to 1, read
 * from where the element is now. Sections further up this page change
 * height after you have passed them, so a position measured once goes stale.
 */
export function useProgress(
  ref: RefObject<HTMLElement | null>,
  of: (box: DOMRect, screen: number) => number,
): MotionValue<number> {
  const progress = useMotionValue(0);
  const { scrollY } = useScroll();
  useEffect(() => {
    const read = () => {
      const el = ref.current;
      if (el) progress.set(Math.min(1, Math.max(0, of(el.getBoundingClientRect(), window.innerHeight))));
    };
    read();
    const stop = scrollY.on("change", read);
    window.addEventListener("resize", read);
    return () => {
      stop();
      window.removeEventListener("resize", read);
    };
  }, [ref, of, progress, scrollY]);
  return progress;
}

/** From its top reaching the top of the screen to its foot reaching the foot. */
export const holding = (box: DOMRect, screen: number) => -box.top / Math.max(1, box.height - screen);
