"use client";

import { motion, useMotionValue, useSpring, useTransform, type MotionValue } from "motion/react";
import { useRef } from "react";
import { useProgress } from "@/lib/held-scroll";
import { useReducedMotion } from "@/lib/use-reduced-motion";
import { steps, type Step } from "./data";

/**
 * How much of the line is drawn, from where the list is on the screen. The
 * drawing starts as its top comes up past the foot of the screen and keeps
 * pace with the scroll. A list taller than the screen is drawn as it passes,
 * so the head of the line is always in view.
 */
const drawing = (box: DOMRect, screen: number) =>
  (screen * 0.9 - box.top) / Math.max(box.height, screen * 0.3);
/** Where along the line each step stands, as a share of its length. */
const at = (order: number) => order * 0.232;

/**
 * The two weeks from yes to live, as one line. Across the page on a wide
 * screen, running on past the last step and off the edge, because the last
 * step is the one that does not end. Down the left side on a narrow one.
 * Nothing here plays on a timer: the line is drawn by the scroll, and each
 * step's mark fills and its words arrive as the line reaches it.
 */
export function Timeline() {
  const still = !!useReducedMotion();
  return <Line key={still ? "still" : "moving"} still={still} />;
}

function Line({ still }: { still: boolean }) {
  const ref = useRef<HTMLDivElement | null>(null);
  const followed = useSpring(useProgress(ref, drawing), { stiffness: 150, damping: 30, mass: 0.7 });
  const whole = useMotionValue(1);
  const drawn = still ? whole : followed;

  return (
    <div ref={ref} className="relative mt-14 lg:mt-24">
      {/* The line: a faint rail the whole way, and the ink drawn along it. */}
      <div
        aria-hidden
        className="absolute bottom-2 left-[5px] top-2 w-0.5 lg:bottom-auto lg:left-0 lg:right-[calc(-1*max(2.5rem,(100vw-82.5rem)/2+2.5rem))] lg:top-[5px] lg:h-0.5 lg:w-auto lg:[mask-image:linear-gradient(to_right,black_82%,transparent)]"
      >
        <span className="absolute inset-0 rounded-[1px] bg-ink/10" />
        <motion.span
          style={{ scaleY: drawn }}
          className="absolute inset-0 origin-top rounded-[1px] bg-ink lg:hidden"
        />
        <motion.span
          style={{ scaleX: drawn }}
          className="absolute inset-0 hidden origin-left rounded-[1px] bg-ink lg:block"
        />
      </div>

      <ol className="relative lg:grid lg:grid-cols-4">
        {steps.map((step, i) => (
          <Stop key={step.key} step={step} order={i} drawn={drawn} />
        ))}
      </ol>
    </div>
  );
}

/** One step: its mark on the line, when it falls, and its words. */
function Stop({ step, order, drawn }: { step: Step; order: number; drawn: MotionValue<number> }) {
  const here = at(order);
  const reached = useTransform(drawn, [here - 0.015, here + 0.035], [0, 1], { clamp: true });
  const opacity = useTransform(drawn, [here, here + 0.11], [0, 1], { clamp: true });
  const y = useTransform(drawn, [here, here + 0.14], [16, 0], { clamp: true });

  return (
    <li className="relative pb-11 pl-9 last:pb-0 lg:pb-0 lg:pl-0 lg:pr-8 lg:pt-11">
      <span
        aria-hidden
        className="absolute left-0 top-1 block size-3 rounded-full bg-white ring-2 ring-inset ring-ink/20 lg:top-0"
      >
        <motion.span
          style={{ scale: reached, opacity: reached }}
          className="absolute inset-0 rounded-full bg-ink"
        />
      </span>
      <motion.div style={{ opacity, y }}>
        <p className="text-[13.5px] font-medium text-ink-3">{step.when}</p>
        <h3 className="mt-1.5 text-[22px] font-semibold leading-tight tracking-[-0.015em] lg:[font-size:clamp(1.25rem,1.75vw,1.5rem)]">
          {step.title}
        </h3>
        <p className="mt-2 max-w-[28ch] text-pretty text-[16px] leading-relaxed text-ink-2">{step.line}</p>
      </motion.div>
    </li>
  );
}
