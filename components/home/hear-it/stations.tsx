"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { concepts, type Concept } from "@/lib/toy";
import { useReducedMotion } from "@/lib/use-reduced-motion";
import { cn } from "@/lib/utils";

type Props = {
  selected: Concept;
  onSelect: (c: Concept) => void;
  /** During a call the line belongs to the voice: the beads step away. */
  hidden?: boolean;
  className?: string;
};

const n = concepts.length;
const mod = (v: number) => ((v % n) + n) % n;
/** Places from the lens, from -4 to 3, for an unwrapped distance. */
const wrap = (u: number) => mod(u + n / 2) - n / 2;
const glide = { type: "spring", stiffness: 170, damping: 26, mass: 1 } as const;

/**
 * The sample restaurants as beads threaded on the phone line, either side of
 * the lens. The one you are calling is the lens itself. Click a bead and the
 * whole string slides until that bead is under the glass. The string loops.
 */
export function Stations({ selected, onSelect, hidden, className }: Props) {
  const reduceMotion = useReducedMotion();
  const frame = useRef<HTMLDivElement | null>(null);
  const [width, setWidth] = useState(1200);
  // How far the string has been pulled, unwrapped, so a bead that leaves one
  // end can be told apart from the same bead arriving at the other.
  const [turn, setTurn] = useState(() => concepts.findIndex((c) => c.id === selected.id));

  useEffect(() => {
    const el = frame.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const compact = width < 640;
  /** Centre of the first bead from the centre of the lens, then the gap between beads. */
  const first = compact ? 128 : 196;
  const step = compact ? 120 : 176;
  const place = (o: number) => (o === 0 ? 0 : Math.sign(o) * (first + (Math.min(Math.abs(o), 4) - 1) * step));

  const pick = (o: number) => {
    if (!o || hidden) return;
    setTurn((t) => t + o);
    onSelect(concepts[mod(turn + o)]);
  };
  const onKey = (e: KeyboardEvent) => {
    const dir = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!dir) return;
    e.preventDefault();
    pick(dir);
    // The bead that had focus may now be under the lens; keep the keys on the string.
    frame.current?.focus({ preventScroll: true });
  };
  const spring = reduceMotion ? { duration: 0 } : glide;

  return (
    <motion.div
      ref={frame}
      role="group"
      aria-label="Sample restaurants"
      tabIndex={-1}
      onKeyDown={onKey}
      initial={false}
      animate={{ opacity: hidden ? 0 : 1 }}
      transition={{ duration: 0.35, ease: [0.25, 1, 0.5, 1] }}
      className={cn(
        "outline-none [mask-image:linear-gradient(to_right,transparent,black_10%,black_90%,transparent)]",
        hidden && "pointer-events-none",
        className,
      )}
    >
      <AnimatePresence initial={false}>
        {concepts.map((c, i) => {
          const u = i - turn;
          const o = wrap(u);
          const lap = Math.floor((u + n / 2) / n);
          const under = o === 0;
          const shown = !under && o !== -n / 2;
          return (
            <motion.div
              // A bead that wraps round is a new arrival at the far end, not one that flies across.
              key={`${c.id}:${lap}`}
              initial={{ x: place(o), opacity: 0, scale: 1 }}
              animate={{ x: place(o), opacity: shown ? 1 : 0, scale: under ? 0.4 : 1 }}
              exit={{ opacity: 0, transition: { duration: 0.2 } }}
              transition={spring}
              className="absolute left-1/2 top-1/2 size-0"
            >
              <button
                type="button"
                tabIndex={shown && !hidden ? 0 : -1}
                aria-hidden={!shown}
                aria-label={`${c.label}: ${c.name}`}
                onClick={() => pick(o)}
                className={cn(
                  "group absolute left-0 top-0 flex -translate-x-1/2 -translate-y-[21px] flex-col items-center rounded-[14px] px-3 py-3 outline-none",
                  "focus-visible:ring-2 focus-visible:ring-[color:var(--toy-fg-2)]",
                  !shown && "pointer-events-none",
                )}
              >
                <span
                  className={cn(
                    "block size-[18px] rounded-full bg-white ring-1 ring-ink/10",
                    "shadow-[0_6px_12px_-5px_rgb(11_11_12/0.45),inset_0_-3px_5px_-2px_rgb(11_11_12/0.14)]",
                    "transition-[scale,box-shadow] duration-300 ease-out-expo group-hover:scale-[1.35]",
                  )}
                />
                <span className="mt-3 whitespace-nowrap text-[13px] font-medium text-[color:var(--toy-fg-2)] transition-colors duration-200 group-hover:text-[color:var(--toy-fg)] sm:text-[14px]">
                  {c.label}
                </span>
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </motion.div>
  );
}
