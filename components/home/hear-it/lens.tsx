"use client";

import { Phone, PhoneOff, RotateCcw } from "lucide-react";
import {
  AnimatePresence,
  motion,
  useSpring,
  useTransform,
  type AnimationScope,
  type MotionValue,
} from "motion/react";
import { springs } from "@/lib/motion";
import { cn } from "@/lib/utils";
import type { CallStatus } from "./use-mock-call";

type Props = {
  status: CallStatus;
  elapsed: number;
  /** How loud the line is at the centre, 0 to 1. The glass swells with it. */
  level: MotionValue<number>;
  /** Handle for pulsing the button from outside. */
  scope: AnimationScope<HTMLDivElement>;
};

/**
 * The call button, sitting on the line inside a disc of frosted glass. The
 * line runs behind the glass and blurs through its rim. It is the form's
 * submit button: call, end the call, or try another.
 */
export function Lens({ status, elapsed, level, scope }: Props) {
  const swell = useSpring(useTransform(level, [0, 1], [1, 1.09]), { stiffness: 260, damping: 20 });
  const dark = status === "idle" || status === "connecting";

  return (
    <div className="pointer-events-none absolute left-1/2 top-1/2 size-40 -translate-x-1/2 -translate-y-1/2 sm:size-[184px]">
      {/* Ringing: rings leave the glass. */}
      <AnimatePresence>
        {status === "connecting" &&
          [0, 1].map((i) => (
            <motion.span
              key={i}
              aria-hidden
              initial={{ scale: 0.86, opacity: 0 }}
              animate={{ scale: [0.86, 2.3], opacity: [0.5, 0] }}
              // Its own transition: the looping one above would never let the ring leave.
              exit={{ opacity: 0, transition: { duration: 0.3 } }}
              transition={{ duration: 1.5, delay: i * 0.5, repeat: Infinity, ease: "easeOut" }}
              className="absolute inset-0 rounded-full border border-ink/30"
            />
          ))}
      </AnimatePresence>

      <motion.div
        aria-hidden
        style={{ scale: swell }}
        className={cn(
          "absolute inset-0 rounded-full bg-white/20 ring-1 ring-white/75 backdrop-blur-[3px]",
          "shadow-[0_30px_60px_-28px_rgb(11_11_12/0.5),inset_0_1px_0_rgb(255_255_255/0.95),inset_0_-14px_28px_-18px_rgb(11_11_12/0.12)]",
        )}
      />

      <motion.div
        ref={scope}
        whileHover={{ scale: 1.04 }}
        whileTap={{ scale: 0.96 }}
        transition={springs.hover}
        className="pointer-events-auto absolute inset-[22px] sm:inset-7"
      >
        <button
          type="submit"
          disabled={status === "connecting"}
          className={cn(
            "flex size-full flex-col items-center justify-center rounded-full outline-none",
            "transition-[background-color,color,box-shadow] duration-300 disabled:cursor-default",
            "focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2 focus-visible:ring-offset-white/60",
            dark
              ? "bg-ink text-white shadow-[0_14px_30px_-14px_rgb(11_11_12/0.7)]"
              : "bg-white text-ink shadow-[0_14px_30px_-16px_rgb(11_11_12/0.45),0_0_0_1px_rgb(11_11_12/0.06)]",
          )}
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={status}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18, ease: [0.25, 1, 0.5, 1] }}
              className="flex flex-col items-center gap-1.5 text-[15px] font-medium leading-none"
            >
              {status === "idle" && (
                <>
                  <Phone aria-hidden className="size-[22px]" strokeWidth={2} />
                  Call it now
                </>
              )}
              {status === "connecting" && (
                <>
                  <Phone aria-hidden className="size-[22px] animate-pulse" strokeWidth={2} />
                  Ringing…
                </>
              )}
              {status === "live" && (
                <>
                  <span className="text-[22px] font-semibold tabular-nums tracking-[-0.02em]">
                    {formatTime(elapsed)}
                  </span>
                  <span className="flex items-center gap-1.5 text-[13.5px] text-ink-2">
                    <PhoneOff aria-hidden className="size-3.5" strokeWidth={2} />
                    End call
                  </span>
                </>
              )}
              {status === "ended" && (
                <>
                  <RotateCcw aria-hidden className="size-[20px]" strokeWidth={2} />
                  Try another
                </>
              )}
            </motion.span>
          </AnimatePresence>
        </button>
      </motion.div>
    </div>
  );
}

function formatTime(s: number) {
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}
