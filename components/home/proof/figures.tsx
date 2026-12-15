"use client";

import { animate, motion, useInView, useMotionValue, useTransform } from "motion/react";
import { useEffect, useRef } from "react";
import { useReducedMotion } from "@/lib/use-reduced-motion";
import { stats, type Stat } from "./data";

const EASE = [0.16, 1, 0.3, 1] as const;

/**
 * The four figures, two by two, each in a quarter of its own with a fine
 * cross between them. The cross draws out from its centre, then the figures
 * arrive in reading order and count up to their values once. One to a row
 * on a phone.
 */
export function Figures() {
  const ref = useRef<HTMLDivElement | null>(null);
  const seen = useInView(ref, { once: true, amount: 0.35 });
  const still = !!useReducedMotion();
  const on = still || seen;
  const draw = { duration: 1.3, ease: EASE, delay: 0.1 };

  return (
    <div ref={ref} className="relative mx-auto mt-8 max-w-[1120px] sm:mt-12 lg:mt-14">
      <ul className="grid sm:auto-rows-fr sm:grid-cols-2">
        {stats.map((stat, i) => (
          <Figure
            key={`${stat.key}-${still ? "still" : "moving"}`}
            stat={stat}
            order={i}
            on={on}
            still={still}
          />
        ))}
      </ul>
      {/* The cross: two hairlines that fade out before they reach the edges. */}
      <motion.span
        aria-hidden
        initial={still ? false : { scaleY: 0 }}
        animate={{ scaleY: on ? 1 : 0 }}
        transition={draw}
        className="absolute inset-y-0 left-1/2 hidden w-px bg-[linear-gradient(180deg,transparent,rgb(11_11_12/0.14)_22%,rgb(11_11_12/0.14)_78%,transparent)] sm:block"
      />
      <motion.span
        aria-hidden
        initial={still ? false : { scaleX: 0 }}
        animate={{ scaleX: on ? 1 : 0 }}
        transition={draw}
        className="absolute inset-x-0 top-1/2 hidden h-px bg-[linear-gradient(90deg,transparent,rgb(11_11_12/0.14)_22%,rgb(11_11_12/0.14)_78%,transparent)] sm:block"
      />
    </div>
  );
}

function Figure({ stat, order, on, still }: { stat: Stat; order: number; on: boolean; still: boolean }) {
  const wait = 0.25 + order * 0.14;
  return (
    <motion.li
      initial={still ? false : { opacity: 0, y: 26 }}
      animate={on ? { opacity: 1, y: 0 } : { opacity: 0, y: 26 }}
      transition={{ duration: 0.9, ease: EASE, delay: wait }}
      className="flex flex-col border-ink/10 px-4 py-10 text-center not-first:border-t sm:px-8 sm:py-12 sm:not-first:border-t-0"
    >
      {/* The figure is sized against this box, so the longest of the four fits its quarter at any width. */}
      <div className="@container">
        <p className="mx-auto flex w-fit items-baseline whitespace-nowrap font-bold leading-[0.95] tracking-[-0.045em] text-ink [font-size:min(24cqw,7.5rem)]">
          <span className="sr-only">
            {stat.sign?.spoken}
            {stat.value}
            {stat.unit === "%" ? "%" : ` ${stat.unit}`}
          </span>
          {stat.sign && (
            <span aria-hidden className="mr-[0.04em]">
              {stat.sign.mark}
            </span>
          )}
          <span aria-hidden>
            <Count to={stat.value} decimals={stat.decimals} on={on} still={still} wait={wait} />
          </span>
          {stat.unit === "%" ? (
            <span aria-hidden>%</span>
          ) : (
            <span aria-hidden className="ml-[0.28em] text-[0.34em] font-semibold tracking-[-0.02em]">
              {stat.unit}
            </span>
          )}
        </p>
      </div>

      <p className="mt-4 font-semibold leading-snug tracking-[-0.02em] text-ink [font-size:clamp(1.25rem,1.8vw,1.5rem)] lg:mt-5">
        {stat.label}
      </p>
      {stat.note && (
        <p className="mx-auto mt-2 max-w-[34ch] text-balance text-[15.5px] leading-relaxed text-ink-2 sm:text-base">
          {stat.note}
        </p>
      )}
    </motion.li>
  );
}

/** The figure, counting up to its value once. */
function Count({
  to,
  decimals,
  on,
  still,
  wait,
}: {
  to: number;
  decimals: number;
  on: boolean;
  still: boolean;
  wait: number;
}) {
  const value = useMotionValue(still ? to : 0);
  const text = useTransform(value, (v) => v.toFixed(decimals));
  useEffect(() => {
    if (!on || still) return;
    const run = animate(value, to, { duration: 1.6, ease: EASE, delay: wait });
    return () => run.stop();
  }, [on, still, to, value, wait]);
  return <motion.span>{text}</motion.span>;
}
