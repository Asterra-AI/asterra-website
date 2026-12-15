"use client";

import { AnimatePresence, motion } from "motion/react";
import { Fragment, useEffect, useState } from "react";
import { useReducedMotion } from "@/lib/use-reduced-motion";
import { cn } from "@/lib/utils";

const words = (phrase: string) => phrase.split(" ");

/** Parent: no motion of its own on enter, it only hands the words their turns. */
const phraseVariants = {
  hidden: { opacity: 1 },
  visible: { opacity: 1, transition: { staggerChildren: 0.12, delayChildren: 0.05 } },
};

/** A word comes into focus: from a soft blur to sharp, with the smallest rise. */
const wordVariants = {
  hidden: { opacity: 0, filter: "blur(12px)", y: "14%" },
  visible: { opacity: 1, filter: "blur(0px)", y: "0%" },
};
const wordTransition = { duration: 0.6, ease: [0.22, 1, 0.36, 1] } as const;

/** The phrase before it goes out of focus, all together. */
const leave = {
  opacity: 0,
  filter: "blur(10px)",
  transition: { duration: 0.32, ease: [0.4, 0, 0.6, 1] },
} as const;

type Props = {
  phrases: readonly string[];
  /** Milliseconds each phrase stays. */
  interval?: number;
  className?: string;
};

/**
 * The part of the headline that changes. A phrase arrives word by word, each
 * word coming into focus in its turn; the phrase before it goes out of focus
 * as one. Nothing slides, and nothing moves letter by letter.
 *
 * The first phrase is server-rendered, so the H1 in the page source reads as
 * a complete sentence. Rotation is visual only: aria-live is off and it
 * stops under reduced motion.
 */
export function RotatingPhrase({ phrases, interval = 2800, className }: Props) {
  const reduceMotion = useReducedMotion();
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (reduceMotion || phrases.length < 2) return;
    let id: ReturnType<typeof setInterval> | null = null;
    const start = () => {
      if (id === null) id = setInterval(() => setIndex((i) => (i + 1) % phrases.length), interval);
    };
    const stop = () => {
      if (id !== null) clearInterval(id);
      id = null;
    };
    const onVisibility = () => (document.hidden ? stop() : start());
    start();
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      stop();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [reduceMotion, interval, phrases.length]);

  return (
    <motion.span layout aria-live="off" className={cn("relative block", className)}>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={index}
          variants={phraseVariants}
          initial="hidden"
          animate="visible"
          exit={leave}
          className="block"
        >
          {words(phrases[index]).map((word, i, all) => (
            <Fragment key={i}>
              <motion.span variants={wordVariants} transition={wordTransition} className="inline-block">
                {word}
              </motion.span>
              {i < all.length - 1 && " "}
            </Fragment>
          ))}
        </motion.span>
      </AnimatePresence>
    </motion.span>
  );
}
