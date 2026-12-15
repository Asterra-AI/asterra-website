"use client";

import { AnimatePresence, motion } from "motion/react";
import type { Line } from "./use-mock-call";
import { cn } from "@/lib/utils";

/**
 * The call as captions: the last two things said, set in type on the page.
 * The newest is at full strength; the one before it steps back.
 */
export function Transcript({
  lines,
  restaurant,
  className,
}: {
  lines: Line[];
  restaurant: string;
  className?: string;
}) {
  const shown = lines.slice(-2);
  const first = lines.length - shown.length;
  return (
    <div
      aria-live="polite"
      className={cn(
        "flex min-h-[10.5rem] w-full flex-col items-center justify-end gap-5 text-center",
        className,
      )}
    >
      <AnimatePresence initial={false} mode="popLayout">
        {shown.map((line, i) => {
          const newest = i === shown.length - 1;
          return (
            <motion.div
              key={`${first + i}-${line.who}`}
              layout
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: newest ? 1 : 0.5, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ type: "spring", stiffness: 320, damping: 30 }}
              className="w-full max-w-[40ch]"
            >
              <p className="text-[12px] font-medium uppercase tracking-[0.18em] text-[color:var(--toy-fg-2)]">
                {line.who === "ai" ? restaurant : "You"}
              </p>
              <p
                dir="auto"
                className="mt-1.5 text-balance text-[19px] font-medium leading-snug text-[color:var(--toy-fg)] sm:text-[22px]"
              >
                {line.text}
              </p>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
