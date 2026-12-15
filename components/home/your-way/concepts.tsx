"use client";

import { ArrowRight } from "lucide-react";
import { AnimatePresence, motion, useInView } from "motion/react";
import Link from "next/link";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { conceptTabs } from "@/lib/concept-tabs";
import { springs } from "@/lib/motion";
import { useReducedMotion } from "@/lib/use-reduced-motion";
import { cn } from "@/lib/utils";
import { CallRecord } from "./record";

/** How long each kind stays while the section is turning on its own. */
const DWELL_MS = 7000;

/**
 * The six kinds of restaurant. A line of tabs, then for the one in focus:
 * its title and line, and one call at that kind of restaurant as a card of
 * glass with the three points pinned to the lines that prove them (see
 * `CallRecord`). The tabs turn on their own, the underline filling as they
 * go, until someone picks one.
 */
export function Concepts() {
  const root = useRef<HTMLDivElement | null>(null);
  const list = useRef<HTMLDivElement | null>(null);
  const inView = useInView(root, { amount: 0.35 });
  const reduceMotion = useReducedMotion();
  const [index, setIndex] = useState(0);
  // Turning stops for good the first time someone chooses.
  const [turning, setTurning] = useState(true);
  const running = turning && inView && !reduceMotion;
  const concept = conceptTabs[index];

  useEffect(() => {
    if (!running) return;
    const id = setTimeout(() => setIndex((i) => (i + 1) % conceptTabs.length), DWELL_MS);
    return () => clearTimeout(id);
  }, [running, index]);

  // On a narrow screen the row scrolls: keep the tab in focus in view.
  const reveal = (el: HTMLElement | null | undefined) => {
    const row = list.current;
    if (!row || !el || row.scrollWidth <= row.clientWidth) return;
    row.scrollTo({ left: el.offsetLeft - (row.clientWidth - el.offsetWidth) / 2, behavior: "smooth" });
  };
  useEffect(() => {
    if (running) reveal(list.current?.querySelectorAll<HTMLElement>("[role=tab]")[index]);
  }, [index, running]);

  const choose = (i: number, el?: HTMLElement | null) => {
    setTurning(false);
    setIndex(i);
    reveal(el);
  };
  const onKey = (e: KeyboardEvent<HTMLButtonElement>) => {
    const dir = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!dir) return;
    e.preventDefault();
    const next = (index + dir + conceptTabs.length) % conceptTabs.length;
    const el = list.current?.querySelectorAll<HTMLButtonElement>("[role=tab]")[next];
    el?.focus({ preventScroll: true });
    choose(next, el);
  };

  return (
    <div ref={root}>
      <motion.div
        ref={list}
        layoutScroll
        role="tablist"
        aria-label="Kinds of restaurant"
        className="no-scrollbar relative -mx-5 flex overflow-x-auto border-b border-ink/10 px-5 sm:mx-0 sm:px-0 lg:justify-center"
      >
        {conceptTabs.map((c, i) => {
          const active = i === index;
          return (
            <button
              key={c.id}
              type="button"
              role="tab"
              id={`concept-tab-${c.id}`}
              aria-selected={active}
              aria-controls="concept-panel"
              tabIndex={active ? 0 : -1}
              onClick={(e) => choose(i, e.currentTarget)}
              onKeyDown={onKey}
              className={cn(
                "relative shrink-0 px-4 pb-4 pt-2 text-[15.5px] font-medium outline-none transition-colors duration-200 sm:px-5 sm:text-[16.5px]",
                "focus-visible:underline focus-visible:underline-offset-4",
                active ? "text-ink" : "text-ink-2 hover:text-ink",
              )}
            >
              {c.label}
              {active && (
                <motion.span
                  layoutId="concept-underline"
                  transition={springs.slide}
                  className="absolute inset-x-4 -bottom-px block h-0.5 overflow-hidden bg-ink/15 sm:inset-x-5"
                >
                  {/* The underline is the clock: it fills while the tab has the floor, then stays full once someone has chosen. */}
                  <motion.span
                    key={`${c.id}-${running}`}
                    initial={{ scaleX: running ? 0 : 1 }}
                    animate={{ scaleX: 1 }}
                    transition={running ? { duration: DWELL_MS / 1000, ease: "linear" } : { duration: 0 }}
                    className="block h-full origin-left bg-ink"
                  />
                </motion.span>
              )}
            </button>
          );
        })}
      </motion.div>

      <div
        id="concept-panel"
        role="tabpanel"
        aria-labelledby={`concept-tab-${concept.id}`}
        className="mt-10 flex flex-col items-center lg:mt-14 lg:min-h-[640px]"
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={concept.id}
            exit={{ opacity: 0, transition: { duration: 0.18 } }}
            className="flex w-full flex-col items-center"
          >
            <motion.div
              initial={reduceMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
              className="text-center"
            >
              <h3 className="type-display text-ink [font-size:clamp(1.75rem,3vw,2.5rem)]">{concept.title}</h3>
              <p className="mx-auto mt-3 max-w-[44ch] text-pretty text-[16.5px] leading-relaxed text-ink-2 sm:text-[18px]">
                {concept.line}
              </p>
            </motion.div>

            <div className="mt-9 w-full max-w-[440px] lg:mt-11">
              <CallRecord concept={concept} still={reduceMotion} />
            </div>

            <Link
              href={concept.href}
              className="group mt-9 inline-flex items-center gap-2 text-[16px] font-medium text-ink outline-none focus-visible:underline focus-visible:underline-offset-4 lg:mt-10"
            >
              See how it works for {concept.linkFor}
              <ArrowRight
                aria-hidden
                strokeWidth={2}
                className="size-[18px] transition-transform duration-300 ease-out-expo group-hover:translate-x-1"
              />
            </Link>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
