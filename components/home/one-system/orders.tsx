"use client";

import { motion, useInView } from "motion/react";
import { useRef } from "react";
import { paperGlass } from "@/components/ui/paper";
import { useReducedMotion } from "@/lib/use-reduced-motion";
import { cn } from "@/lib/utils";
import { eyebrow, Tile, TileText } from "./tile";

const feed = { type: "spring", stiffness: 110, damping: 20, mass: 1 } as const;

/**
 * Orders. The same order the page has been following since the phone card:
 * read back on the call, printed as a ticket, fed into the POS. The ticket
 * slides under the glass of the POS screen and the order appears on it.
 */
export function Orders() {
  const ref = useRef<HTMLDivElement | null>(null);
  const seen = useInView(ref, { once: true, amount: 0.6 });
  const reduceMotion = useReducedMotion();
  const sent = seen || reduceMotion;
  const still = { duration: 0 };

  return (
    <Tile className="lg:grid lg:grid-cols-[1.05fr_1fr]">
      <div className="flex flex-col justify-between">
        <TileText
          title="Takes the order"
          line="Your live menu and prices from the POS, read back, then sent to the kitchen."
        />
        <div aria-hidden className="relative z-20 px-7 pb-8 sm:px-9 lg:pb-10">
          <p className={eyebrow}>Read back on the call</p>
          <p className="mt-2 max-w-[24ch] text-balance text-[19px] font-medium leading-snug sm:text-[21px]">
            “One large pepperoni and one garlic bread. That&apos;s $27.40.”
          </p>
        </div>
      </div>

      <div ref={ref} aria-hidden className="relative h-[420px] lg:h-auto lg:min-h-[468px]">
        {/* The ticket prints downward until its total is under the POS glass, where the order then appears. */}
        <motion.div
          initial={false}
          animate={{ y: sent ? 0 : -92 }}
          transition={reduceMotion ? still : { ...feed, delay: 0.3 }}
          className="absolute bottom-[74px] left-1/2 w-[216px] -translate-x-1/2 [filter:drop-shadow(0_16px_18px_rgb(11_11_12/0.2))]"
        >
          <div className="bg-white px-4 pb-7 pt-4 [mask:conic-gradient(from_-45deg_at_bottom,#0000,#000_1deg_89deg,#0000_90deg)_50%/12px_100%]">
            <div className="flex items-baseline justify-between">
              <span className="text-[10.5px] font-medium uppercase tracking-[0.16em] text-ink-2">
                Phone order
              </span>
              <span className="text-[11px] tabular-nums text-ink-3">#1042</span>
            </div>
            <p className="mt-2 text-[16px] font-semibold leading-tight">Pickup 6:45 pm</p>
            <p className="text-[13px] text-ink-2">Sam</p>
            <div className="my-3 border-t border-dashed border-ink/25" />
            {[
              ["1", "Large pepperoni", "19.90"],
              ["1", "Garlic bread", "7.50"],
            ].map(([qty, item, price]) => (
              <div key={item} className="flex items-baseline gap-2 text-[13.5px] leading-6">
                <span className="tabular-nums text-ink-2">{qty}</span>
                <span className="flex-1">{item}</span>
                <span className="tabular-nums">{price}</span>
              </div>
            ))}
            <div className="my-3 border-t border-dashed border-ink/25" />
            <div className="flex items-baseline justify-between text-[15px] font-semibold">
              <span>Total</span>
              <span className="tabular-nums">$27.40</span>
            </div>
          </div>
        </motion.div>

        {/* The POS screen, running off the bottom of the tile. */}
        <div
          className={cn(
            paperGlass,
            "absolute inset-x-5 -bottom-8 z-10 h-[172px] rounded-[26px] px-4 pt-4 sm:inset-x-8 lg:inset-x-9",
          )}
        >
          <div className="flex items-baseline justify-between px-1.5">
            <span className="text-[14px] font-semibold">Kitchen</span>
            <span className={eyebrow}>POS</span>
          </div>
          <motion.div
            initial={false}
            animate={{ opacity: sent ? 1 : 0, y: sent ? 0 : -8 }}
            transition={reduceMotion ? still : { duration: 0.5, delay: 1.2, ease: [0.16, 1, 0.3, 1] }}
            className="mt-3 flex items-center justify-between rounded-[14px] bg-white px-3.5 py-2.5 shadow-[0_1px_2px_rgb(11_11_12/0.06),0_8px_18px_-12px_rgb(11_11_12/0.3)]"
          >
            <div>
              <p className="text-[14px] font-semibold leading-tight">#1042 · Phone</p>
              <p className="mt-0.5 text-[12.5px] text-ink-2">Pickup 6:45 pm · Sam</p>
            </div>
            <p className="text-[14px] font-semibold tabular-nums">$27.40</p>
          </motion.div>
          {[
            ["#1041 · Online", "$18.25"],
            ["#1040 · Delivery app", "$41.10"],
          ].map(([order, total]) => (
            <div
              key={order}
              className="flex items-baseline justify-between border-b border-ink/[0.07] px-3.5 py-2.5 text-[13.5px] text-ink-2"
            >
              <span>{order}</span>
              <span className="tabular-nums">{total}</span>
            </div>
          ))}
        </div>
      </div>
    </Tile>
  );
}
