"use client";

import { Phone, UserRound } from "lucide-react";
import { motion, useInView } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { paperGlass } from "@/components/ui/paper";
import { useReducedMotion } from "@/lib/use-reduced-motion";
import { cn } from "@/lib/utils";
import { Tile, TileText } from "./tile";

/**
 * Handoffs. The phone line again, with the call at one end and your manager
 * at the other. The reason for the handoff travels along the line with it.
 */
export function Handoffs() {
  const ref = useRef<HTMLDivElement | null>(null);
  const inView = useInView(ref, { amount: 0.6 });
  const reduceMotion = useReducedMotion();
  const run = inView && !reduceMotion;
  const [width, setWidth] = useState(800);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // The note starts clear of the call and stops clear of the manager.
  const clear = width < 480 ? 84 : 110;
  const from = width * 0.12 + clear;
  const to = width * 0.88 - clear;

  return (
    <Tile className="lg:grid lg:grid-cols-[1fr_1.9fr] lg:items-center">
      <TileText
        title="Knows when to hand off"
        line="Big parties, complaints, anything you choose. Your staff see why."
      />

      <div ref={ref} aria-hidden className="relative mx-6 h-[208px] sm:mx-0">
        <div className="absolute inset-x-[12%] top-[122px] h-0.5 bg-ink/30" />

        {/* The call, in the same glass as the button above. */}
        <div className="absolute left-[12%] top-[123px] size-0">
          <span className="absolute -left-[34px] -top-[34px] block size-[68px] rounded-full bg-white/30 shadow-[0_18px_30px_-16px_rgb(11_11_12/0.5),inset_0_1px_0_rgb(255_255_255/0.95)] ring-1 ring-white/75 backdrop-blur-[3px]" />
          <span className="absolute -left-[22px] -top-[22px] flex size-11 items-center justify-center rounded-full bg-ink text-white">
            <Phone className="size-[18px]" strokeWidth={2} />
          </span>
          <span className="absolute left-0 top-[46px] -translate-x-1/2 text-[13px] font-medium text-ink-2">
            Asterra
          </span>
        </div>

        <div className="absolute left-[88%] top-[123px] size-0">
          <span className="absolute -left-6 -top-6 flex size-12 items-center justify-center rounded-full bg-white text-ink shadow-[0_10px_20px_-10px_rgb(11_11_12/0.5),inset_0_-4px_8px_-4px_rgb(11_11_12/0.14)] ring-1 ring-ink/10">
            <UserRound className="size-5" strokeWidth={2} />
          </span>
          <span className="absolute left-0 top-[46px] -translate-x-1/2 whitespace-nowrap text-[13px] font-medium text-ink-2">
            Your manager
          </span>
        </div>

        {/* The reason, riding the line from one to the other. */}
        <motion.div
          initial={false}
          animate={run ? { x: [from, from, to, to], opacity: [0, 1, 1, 0] } : { x: width / 2, opacity: 1 }}
          transition={
            run
              ? {
                  duration: 5.4,
                  times: [0, 0.12, 0.76, 1],
                  ease: "easeInOut",
                  repeat: Infinity,
                  repeatDelay: 0.5,
                }
              : { duration: 0 }
          }
          className="absolute left-0 top-[123px] size-0"
        >
          <span className="absolute -left-1.5 -top-1.5 block size-3 rounded-full bg-ink" />
          <span className="absolute -top-[46px] left-0 block h-[40px] w-px bg-ink/25" />
          <div
            className={cn(
              paperGlass,
              "absolute bottom-[46px] left-0 -translate-x-1/2 whitespace-nowrap rounded-[16px] px-4 py-2.5",
            )}
          >
            <p className="text-[12px] text-ink-2">Transferring to manager</p>
            <p className="text-[15px] font-semibold leading-tight">Party of 14</p>
          </div>
        </motion.div>
      </div>
    </Tile>
  );
}
