"use client";

import Lenis from "lenis";
import { useEffect } from "react";
import { setSmoother } from "@/lib/scroll";
import { useReducedMotion } from "@/lib/use-reduced-motion";

/**
 * Smooth scrolling for the whole site, by Lenis. The page still scrolls for
 * real: Lenis only eases the wheel toward where it is going, so `position:
 * sticky`, Motion's `useScroll` and the browser's own find, keyboard and
 * scrollbar all work as they did. Touch is left to the phone, which is
 * already smooth. Not started at all for visitors who ask for less motion.
 */
export function SmoothScroll() {
  const still = useReducedMotion();

  useEffect(() => {
    if (still) return;
    const lenis = new Lenis({
      autoRaf: true,
      // A little quicker to arrive than Lenis's own 0.1: smooth, but the page still answers at once.
      lerp: 0.12,
      // Links to a place on the same page glide there.
      anchors: true,
      // Stands down while something locks the page (the mobile menu), and inside anything that scrolls by itself.
      autoToggle: true,
      allowNestedScroll: true,
      stopInertiaOnNavigate: true,
    });
    setSmoother(lenis);
    return () => {
      setSmoother(undefined);
      lenis.destroy();
    };
  }, [still]);

  return null;
}
