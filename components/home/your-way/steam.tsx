"use client";

import { useMotionValue } from "motion/react";
import { HeroHaze } from "@/components/home/hero-haze";
import { useReducedMotion } from "@/lib/use-reduced-motion";

/**
 * The steam and light from the top of the page, without the voice in it, as
 * this section's backdrop. It fades to the page's white above and below, so
 * the section has no edge.
 */
export function Steam() {
  const rest = useMotionValue(0);
  const reduceMotion = useReducedMotion();
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0 -z-10 overflow-hidden [mask-image:linear-gradient(to_bottom,transparent,black_22%,black_74%,transparent)]"
    >
      <HeroHaze handover={rest} voiced={false} still={reduceMotion} />
    </div>
  );
}
