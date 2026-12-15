"use client";

import { motion, useInView } from "motion/react";
import { useRef } from "react";
import { paperGlass } from "@/components/ui/paper";
import { springs } from "@/lib/motion";
import { useReducedMotion } from "@/lib/use-reduced-motion";
import { cn } from "@/lib/utils";
import { eyebrow, Tile, TileText } from "./tile";

const slots = [
  { time: "6:00", state: "open" },
  { time: "6:30", state: "taken" },
  { time: "7:00", state: "ours" },
  { time: "7:30", state: "open" },
  { time: "8:00", state: "taken" },
] as const;

/**
 * Reservations. Saturday evening as a line, the tables on it as beads, the
 * way the restaurants sit on the phone line above. The new booking drops
 * onto seven o'clock.
 */
export function Reservations() {
  const ref = useRef<HTMLDivElement | null>(null);
  const seen = useInView(ref, { once: true, amount: 0.7 });
  const reduceMotion = useReducedMotion();
  const booked = seen || reduceMotion;
  const drop = (delay: number) => (reduceMotion ? { duration: 0 } : { ...springs.hover, delay });

  return (
    <Tile>
      <TileText
        title="Books the table"
        line="Checks your book, offers the next open time, notes the occasion."
      />

      <div ref={ref} aria-hidden className="relative mt-auto h-[232px]">
        <div className="absolute inset-x-0 bottom-[62px] h-0.5 bg-ink/30 [mask-image:linear-gradient(to_right,transparent,black_10%,black_90%,transparent)]" />

        {slots.map((slot, i) => (
          <div key={slot.time} style={{ left: `${10 + i * 20}%` }} className="absolute bottom-[63px] size-0">
            {slot.state === "ours" ? (
              <motion.span
                initial={false}
                animate={{ scale: booked ? 1 : 0 }}
                transition={drop(0.55)}
                className="absolute -left-[9px] -top-[9px] block size-[18px] rounded-full bg-white shadow-[0_6px_12px_-5px_rgb(11_11_12/0.45),inset_0_-3px_5px_-2px_rgb(11_11_12/0.14)] ring-1 ring-ink/10"
              />
            ) : (
              <span
                className={cn(
                  "absolute block rounded-full",
                  slot.state === "taken"
                    ? "-left-[5px] -top-[5px] size-2.5 bg-ink/45"
                    : "-left-1 -top-1 size-2 bg-[#ece8e1] ring-1 ring-ink/30",
                )}
              />
            )}
            <span
              className={cn(
                "absolute left-0 top-5 -translate-x-1/2 text-[13px] tabular-nums",
                slot.state === "ours" ? "font-semibold text-ink" : "text-ink-2",
              )}
            >
              {slot.time}
            </span>
          </div>
        ))}

        {/* The booking, and the stem that pins it to its time. */}
        <motion.span
          initial={false}
          animate={{ scaleY: booked ? 1 : 0 }}
          transition={drop(0.45)}
          className="absolute bottom-[72px] left-1/2 h-[22px] w-px origin-top bg-ink/25"
        />
        <motion.div
          initial={false}
          animate={{ opacity: booked ? 1 : 0, y: booked ? 0 : -18 }}
          transition={drop(0.25)}
          className={cn(
            paperGlass,
            "absolute bottom-[94px] left-1/2 w-[204px] -translate-x-1/2 rounded-[20px] px-5 py-4",
          )}
        >
          <p className={eyebrow}>Saturday</p>
          <p className="mt-1 text-[26px] font-bold leading-none tracking-[-0.03em] tabular-nums">7:00 pm</p>
          <p className="mt-1.5 text-[14px] text-ink-2">4 guests · Anniversary</p>
        </motion.div>
      </div>
    </Tile>
  );
}
