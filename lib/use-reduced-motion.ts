"use client";

import { useSyncExternalStore } from "react";

const QUERY = "(prefers-reduced-motion: reduce)";

const subscribe = (onChange: () => void) => {
  const media = window.matchMedia(QUERY);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
};
const fromBrowser = () => window.matchMedia(QUERY).matches;
const onServer = () => false;

/**
 * Whether the visitor asked for reduced motion. Use this, not Motion's hook,
 * in anything that renders different markup for it: the server cannot know
 * the answer, so this reports `false` through hydration and corrects itself
 * straight after, where Motion's answers on the first client render and
 * breaks hydration.
 */
export function useReducedMotion() {
  return useSyncExternalStore(subscribe, fromBrowser, onServer);
}
