"use client";

import { useAnimationFrame, useInView, type MotionValue } from "motion/react";
import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";
import { useReducedMotion } from "@/lib/use-reduced-motion";

export type LineState = "idle" | "ringing" | "live";

const smooth = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));

/** Speech at the moment it leaves the phone: phrases with pauses, syllables inside them. 0 to 1. */
function speech(t: number) {
  const phrase = smooth((Math.sin(t * 1.05) + Math.sin(t * 0.43 + 1.1)) * 0.9 + 0.55);
  const syllable = 0.5 + 0.5 * Math.sin(t * 8.2 + 2.2 * Math.sin(t * 1.9));
  return phrase * (0.35 + 0.65 * syllable);
}

/** A double ring, then a rest. 0 to 1. */
function ring(t: number) {
  const p = ((t % 1.5) + 1.5) % 1.5;
  const burst = (from: number, to: number) => smooth((p - from) / 0.07) * smooth((to - p) / 0.07);
  return Math.max(burst(0, 0.36), burst(0.5, 0.86));
}

/**
 * The phone line: one stroke from edge to edge, in the colour its surroundings
 * set as `--voice-line` (comma-separated RGB; ink by default). At rest it
 * barely moves. Ringing sends pulses out from the centre, and on a call it
 * carries speech outward the same way.
 * `level` reports how loud the centre is, 0 to 1.
 */
export function VoiceLine({
  state,
  level,
  className,
}: {
  state: LineState;
  level: MotionValue<number>;
  className?: string;
}) {
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const size = useRef({ w: 0, h: 0, dpr: 1, dirty: true, rgb: "11, 11, 12" });
  const mix = useRef({ live: 0, ring: 0 });
  const inView = useInView(canvas);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const fit = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const w = el.clientWidth;
      const h = el.clientHeight;
      el.width = Math.round(w * dpr);
      el.height = Math.round(h * dpr);
      const rgb = getComputedStyle(el).getPropertyValue("--voice-line").trim() || "11, 11, 12";
      size.current = { w, h, dpr, dirty: true, rgb };
    };
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    fit();
    return () => ro.disconnect();
  }, []);

  useAnimationFrame((time, delta) => {
    const el = canvas.current;
    const { w, h, dpr, dirty, rgb } = size.current;
    if (!el || !w || !inView) return;
    // With reduced motion the line is drawn once, at rest.
    if (reduceMotion && !dirty) return;
    const ctx = el.getContext("2d");
    if (!ctx) return;

    const ease = Math.min(1, delta / 260);
    const m = mix.current;
    m.live += ((state === "live" && !reduceMotion ? 1 : 0) - m.live) * ease;
    m.ring += ((state === "ringing" && !reduceMotion ? 1 : 0) - m.ring) * ease;
    const t = reduceMotion ? 0 : time / 1000;
    const busy = Math.max(m.live, m.ring);
    const cx = w / 2;
    const mid = h / 2;
    const reach = Math.min(54, h / 2 - 8);

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.beginPath();
    for (let x = 0; x <= w + 3; x += 3) {
      const d = Math.abs(x - cx);
      // Everything travels outward: what a point shows now left the centre a moment ago.
      let y =
        (3 * Math.sin(d * 0.016 - t * 1.1) + 1.5 * Math.sin(d * 0.041 - t * 0.7 + 2)) * (1 - 0.7 * busy);
      if (m.ring > 0.002) {
        y += m.ring * 0.42 * reach * ring(t - d / 420) * Math.exp(-d / 360) * Math.sin(d * 0.09 - t * 14);
      }
      if (m.live > 0.002) {
        const carrier =
          0.5 * Math.sin(d * 0.05 - t * 8) +
          0.3 * Math.sin(d * 0.023 - t * 4.6 + 1.3) +
          0.2 * Math.sin(d * 0.117 - t * 13.5 + 0.7) * Math.sin(d * 0.011 - t * 2.3);
        y += m.live * reach * speech(t - d / 320) * (0.3 + 0.7 * Math.exp(-d / 420)) * carrier;
      }
      if (x === 0) ctx.moveTo(x, mid + y);
      else ctx.lineTo(x, mid + y);
    }
    ctx.lineWidth = 2;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.strokeStyle = `rgba(${rgb}, ${(0.36 + 0.6 * busy).toFixed(3)})`;
    ctx.stroke();

    size.current.dirty = false;
    level.set(m.live * speech(t) + m.ring * 0.5 * ring(t));
  });

  return (
    <canvas
      ref={canvas}
      aria-hidden
      className={cn(
        "pointer-events-none size-full [mask-image:linear-gradient(to_right,transparent,black_14%,black_86%,transparent)]",
        className,
      )}
    />
  );
}
