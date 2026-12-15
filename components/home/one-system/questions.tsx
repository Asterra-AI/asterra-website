"use client";

import { BookOpen } from "lucide-react";
import { AnimatePresence, motion, useInView } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { paperGlass } from "@/components/ui/paper";
import { useReducedMotion } from "@/lib/use-reduced-motion";
import { cn } from "@/lib/utils";
import { eyebrow, Tile, TileText } from "./tile";

const pairs = [
  { ask: "Is the patio open tonight?", answer: "Yes, until 10.", from: "Patio hours" },
  { ask: "Is there parking?", answer: "Yes, free in the lot behind us.", from: "Parking" },
  { ask: "Does the pesto have nuts?", answer: "It does. Pine nuts.", from: "Allergens" },
];

const rise = { duration: 0.45, ease: [0.16, 1, 0.3, 1] as const };

/**
 * Questions. Set as captions, the way the call is on the section above:
 * what the caller asks, what it says back, and where the answer came from.
 */
export function Questions() {
  const ref = useRef<HTMLDivElement | null>(null);
  const inView = useInView(ref, { amount: 0.5 });
  const reduceMotion = useReducedMotion();
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (!inView || reduceMotion) return;
    const id = setInterval(() => setIndex((i) => (i + 1) % pairs.length), 4800);
    return () => clearInterval(id);
  }, [inView, reduceMotion]);

  const pair = pairs[index];
  return (
    <Tile>
      <TileText
        title="Answers the questions"
        line="Hours, parking, allergens, tonight's specials. Only from what you've told it."
      />

      <div
        ref={ref}
        aria-hidden
        className="relative z-20 mt-auto flex h-[232px] flex-col justify-end px-7 pb-8 sm:px-9 sm:pb-9"
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={index} exit={{ opacity: 0, y: -8, transition: { duration: 0.25 } }}>
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={rise}>
              <p className={eyebrow}>Caller</p>
              <p className="mt-1 text-[17px] font-medium leading-snug text-ink-2">{pair.ask}</p>
            </motion.div>
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ ...rise, delay: 0.75 }}
              className="mt-4"
            >
              <p className={eyebrow}>Asterra</p>
              <p className="mt-1 text-[22px] font-semibold leading-snug tracking-[-0.02em]">{pair.answer}</p>
              <p
                className={cn(
                  paperGlass,
                  "mt-4 inline-flex items-center gap-2 rounded-[12px] px-3 py-1.5 text-[12.5px] text-ink-2",
                )}
              >
                <BookOpen className="size-3.5" strokeWidth={2} />
                From your notes · {pair.from}
              </p>
            </motion.div>
          </motion.div>
        </AnimatePresence>
      </div>
    </Tile>
  );
}
