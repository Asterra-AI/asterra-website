"use client";

import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useMotionValueEvent,
  useScroll,
  useSpring,
  useTransform,
} from "motion/react";
import { useCallback, useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { GRAIN } from "@/components/ui/paper";
import { useReducedMotion } from "@/lib/use-reduced-motion";
import { cn } from "@/lib/utils";

/**
 * Where on the screen (0 top, 1 bottom) each move starts and ends. The stage
 * is fully open by the time its top is a little past half way up, and it does
 * not start closing until its bottom edge is well above the middle: while
 * someone is using it, it is always the full width.
 */
const OPEN = { from: 1, to: 0.52 };
const CLOSE = { from: 0.42, to: 0.04 };

/** The sliver of page left either side of the slab when it is fully open. */
const edgeFor = (vw: number) => (vw >= 1024 ? 14 : vw >= 640 ? 12 : 8);

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (v: number) => v * v * (3 - 2 * v);

type Props = {
  id: string;
  /** The stage's colour variables. */
  style?: CSSProperties;
  /** What the slab is made of: its light, its grain, its lit edges. */
  backdrop?: ReactNode;
  className?: string;
  children: ReactNode;
};

/**
 * The section as a slab that opens. The hero ends by pulling its full-bleed
 * video back into a rounded frame the width of the site. This is the mirror
 * of that move: the slab arrives at that width, opens out to almost the full width
 * as it comes up the screen, and draws back in as it leaves.
 *
 * It is never a bare rectangle. The slab keeps the hero frame's 40px corners
 * at every width, stops a sliver short of the window even when fully open, so
 * the page shows all the way round it, and sits above the page on a soft
 * shadow. Only the slab's
 * sides move: the content is clipped to match, so nothing inside reflows.
 */
export function Stage({ id, style, backdrop, className, children }: Props) {
  const ref = useRef<HTMLElement | null>(null);
  const reduceMotion = useReducedMotion();
  const { scrollY } = useScroll();
  const opening = useMotionValue(1);
  const closing = useMotionValue(0);
  const gutter = useMotionValue(0);
  const edge = useMotionValue(14);

  // Read from the live layout: the section grows while a call is on.
  const measure = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const vh = window.innerHeight;
    const vw = document.documentElement.clientWidth;
    const pad = vw >= 1024 ? 40 : vw >= 640 ? 32 : 20;
    const along = (y: number, { from, to }: { from: number; to: number }) =>
      clamp01((from - y / vh) / (from - to));
    gutter.set((vw - Math.min(1320, vw - pad * 2)) / 2);
    edge.set(edgeFor(vw));
    opening.set(along(rect.top, OPEN));
    closing.set(along(rect.bottom, CLOSE));
  }, [gutter, edge, opening, closing]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    window.addEventListener("resize", measure);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [measure]);
  useMotionValueEvent(scrollY, "change", measure);

  // The same light spring the hero uses, so the two frames move alike.
  const spring = { stiffness: 140, damping: 28, mass: 0.6 };
  const open = useSpring(opening, spring);
  const close = useSpring(closing, spring);
  const side = useTransform([open, close, gutter, edge], ([o, c, g, e]: number[]) => {
    const framed = reduceMotion ? 0 : Math.max(1 - smooth(clamp01(o)), smooth(clamp01(c)));
    return e + (g - e) * framed;
  });
  const clipPath = useMotionTemplate`inset(0px ${side}px round 40px)`;

  return (
    <section ref={ref} id={id} style={style} className="relative z-10 scroll-mt-16">
      <motion.div
        aria-hidden
        style={{ left: side, right: side }}
        className="absolute inset-y-0 overflow-hidden rounded-[40px] bg-[var(--toy-bg)] [box-shadow:var(--toy-slab-shadow)]"
      >
        {backdrop}
      </motion.div>
      {/* The clip shapes what is seen; overflow-hidden keeps the wide line and glow from widening the page. */}
      <motion.div style={{ clipPath }} className={cn("relative overflow-hidden", className)}>
        {children}
      </motion.div>
    </section>
  );
}

/**
 * What a dark slab is made of, here and in every dark section after it. Not
 * a flat black: light catches its top edge and, more faintly, its bottom one,
 * the way it does on the glass elsewhere on the site; a little falls in from
 * above; and there is grain in it.
 */
export function DarkGlass() {
  return (
    <>
      <div className="absolute inset-x-0 top-0 h-[60%] bg-[radial-gradient(60%_100%_at_50%_0%,rgb(255_255_255/0.05),transparent)]" />
      {/* Top edge: a line of light, and its bloom. */}
      <div className="absolute inset-x-0 top-0 h-px bg-[linear-gradient(90deg,transparent_6%,rgb(255_255_255/0.55)_50%,transparent_94%)]" />
      <div className="absolute inset-x-[10%] top-0 h-44 bg-[radial-gradient(50%_100%_at_50%_0%,rgb(255_250_240/0.13),transparent)]" />
      {/* Bottom edge: the same, quieter. */}
      <div className="absolute inset-x-0 bottom-0 h-px bg-[linear-gradient(90deg,transparent_10%,rgb(255_255_255/0.3)_50%,transparent_90%)]" />
      <div className="absolute inset-x-[18%] bottom-0 h-36 bg-[radial-gradient(50%_100%_at_50%_100%,rgb(255_250_240/0.07),transparent)]" />
      <div
        className="absolute inset-0 opacity-[0.05] mix-blend-soft-light"
        style={{ backgroundImage: GRAIN }}
      />
    </>
  );
}
