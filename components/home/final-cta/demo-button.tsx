"use client";

import { motion, useMotionTemplate, useMotionValue, type Variants } from "motion/react";
import type { PointerEvent } from "react";
import { Button } from "@/components/ui/button";
import { springs } from "@/lib/motion";
import { primaryCta } from "@/lib/nav";

const lift: Variants = { rest: { scale: 1 }, hover: { scale: 1.03 }, press: { scale: 0.98 } };
const shown: Variants = { rest: { opacity: 0 }, hover: { opacity: 1 }, press: { opacity: 1 } };

/**
 * The page's last button, in the brand orange: the one orange thing on the
 * screen, as the hero's button is at the top. It is a solid piece, lit from
 * above along its top edge, with a soft shadow under it. It is marked as a
 * lamp for the map behind it (see `Ground`): the contour lines near it take
 * its orange and fade back to grey, which is what puts it in the scene.
 * Under the pointer it lifts a touch, and a soft light inside the orange
 * follows the pointer, as if the surface caught it.
 */
export function DemoButton({ className }: { className?: string }) {
  const x = useMotionValue(50);
  const y = useMotionValue(50);
  const light = useMotionTemplate`radial-gradient(140px circle at ${x}% ${y}%, rgb(255 255 255 / 0.2), rgb(255 255 255 / 0) 70%)`;

  function follow(e: PointerEvent<HTMLDivElement>) {
    const box = e.currentTarget.getBoundingClientRect();
    x.set(((e.clientX - box.left) / box.width) * 100);
    y.set(((e.clientY - box.top) / box.height) * 100);
  }

  return (
    <motion.div
      initial="rest"
      animate="rest"
      whileHover="hover"
      whileTap="press"
      variants={lift}
      transition={springs.hover}
      onPointerMove={follow}
      data-lamp
      className={className}
    >
      <Button
        href={primaryCta.href}
        size="lg"
        className="relative isolate h-16 overflow-hidden rounded-[22px] bg-brand px-11 text-[19px] font-semibold tracking-[-0.01em] text-white/90 shadow-[inset_0_1px_0_rgb(255_255_255/0.38),inset_0_-1px_0_rgb(11_11_12/0.14),0_3px_6px_-1px_rgb(0_0_0/0.55),0_22px_40px_-14px_rgb(0_0_0/0.9)] hover:bg-brand focus-visible:outline-white active:scale-100"
      >
        <motion.span
          aria-hidden
          variants={shown}
          transition={{ duration: 0.25 }}
          style={{ backgroundImage: light }}
          className="pointer-events-none absolute inset-0 -z-10"
        />
        {primaryCta.label}
      </Button>
    </motion.div>
  );
}
