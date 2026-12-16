"use client";

import { motion, type Transition } from "motion/react";
import { useId, useState } from "react";
import { springs } from "@/lib/motion";
import { useReducedMotion } from "@/lib/use-reduced-motion";
import { cn } from "@/lib/utils";
import { faqs } from "./data";

/** One question's row. The copy that only holds the height wears the very same classes, so the two cannot drift. */
const ROW = "flex w-full items-center justify-between gap-6 border-t border-hairline py-5 text-left lg:py-6";
const QUESTION = "text-[18px] font-semibold leading-snug tracking-[-0.01em] text-ink lg:text-[21px]";
const ANSWER =
  "max-w-[58ch] text-pretty pb-7 pr-12 text-[16px] leading-relaxed text-ink-2 lg:pb-8 lg:text-[17px]";

/**
 * The questions, one open at a time, the first to begin with.
 *
 * The list never changes height. It keeps room for its tallest answer
 * whichever one is open, so the page under it stays where it is when a
 * question opens, and the ground this section lies on (see `Ground`) is
 * never redrawn because of it. An unseen copy holds that room: every
 * question's row, then all the answers laid on top of each other, which is
 * as tall as the tallest of them. The real list lies over it.
 */
export function Questions({ className }: { className?: string }) {
  const id = useId();
  const [open, setOpen] = useState<number | null>(0);
  // Asked for less motion, an answer is simply there, and the sign simply changes.
  const move = useReducedMotion() ? { duration: 0 } : springs.slide;

  return (
    <div data-clear className={cn("relative", className)}>
      <div aria-hidden className="invisible">
        {faqs.map((faq) => (
          <div key={faq.key} className={ROW}>
            <span className={QUESTION}>{faq.question}</span>
            <span className="size-9 shrink-0" />
          </div>
        ))}
        <div className="grid">
          {faqs.map((faq) => (
            <p key={faq.key} className={cn(ANSWER, "[grid-area:1/1]")}>
              {faq.answer}
            </p>
          ))}
        </div>
      </div>

      <ul className="absolute inset-x-0 top-0">
        {faqs.map((faq, i) => {
          const shown = open === i;
          return (
            <li key={faq.key}>
              <h3>
                <button
                  type="button"
                  id={`${id}-q${i}`}
                  aria-expanded={shown}
                  aria-controls={`${id}-a${i}`}
                  onClick={() => setOpen(shown ? null : i)}
                  className={cn("group", ROW)}
                >
                  <span className={QUESTION}>{faq.question}</span>
                  <Sign open={shown} move={move} />
                </button>
              </h3>
              <motion.div
                id={`${id}-a${i}`}
                role="region"
                aria-labelledby={`${id}-q${i}`}
                inert={!shown}
                initial={false}
                animate={{ height: shown ? "auto" : 0, opacity: shown ? 1 : 0 }}
                transition={move}
                className="overflow-hidden"
              >
                <p className={ANSWER}>{faq.answer}</p>
              </motion.div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** A plus made of two short lines. Open, the upright one lies down on the other and the plus is a minus. */
function Sign({ open, move }: { open: boolean; move: Transition }) {
  return (
    <span
      aria-hidden
      className="relative grid size-9 shrink-0 place-items-center rounded-[10px] transition-colors duration-200 group-hover:bg-ink/[0.06]"
    >
      <span className="absolute h-0.5 w-3.5 rounded-[1px] bg-ink" />
      <motion.span
        initial={false}
        animate={{ rotate: open ? 0 : 90 }}
        transition={move}
        className="absolute h-0.5 w-3.5 rounded-[1px] bg-ink"
      />
    </span>
  );
}
