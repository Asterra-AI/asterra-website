"use client";

import { useAnimationFrame, useInView } from "motion/react";
import { useEffect, useRef } from "react";
import { useReducedMotion } from "@/lib/use-reduced-motion";
import { cn } from "@/lib/utils";

/** The size of one square of the grid the land is sampled on, in px. Smaller is smoother and costs more. */
const GRID = 12;
/**
 * The land leans up toward one point, gently: this many px of that lean to one line. It only tips the map so no two
 * parts of it look alike. Make it steep (a small number) and the lean takes over, and the lines turn into waves.
 */
const RING = 320;
/** How broad the hills are: px of screen to one unit of the land. */
const BROAD = 400;
/**
 * How many lines there are between the lowest ground and the highest. The hills are what the map is of: tops and
 * hollows ringed by closed lines, the lines close together on a slope and far apart on a flat.
 */
const SWELL = 22;
/** Every fifth line is drawn a little heavier, as on a printed map. The rest are this much of its strength. */
const EACH = 5;
const LIGHTER = 0.6;
/** How fast the land shifts, in units a second. Slow enough that you notice it has moved, not that it is moving. */
const DRIFT = 0.016;
/** Milliseconds between drawings. The land moves too slowly to need every frame. */
const EVERY = 48;
/** The most canvas pixels worth redrawing that often. */
const MOST = 8_000_000;

/** Up past the top right corner. */
const HIGH = { x: 1.1, y: -0.25 };

const fade = (t: number) => t * t * (3 - 2 * t);
/** A fixed number from 0 to 1 for a point of the lattice. */
function knot(x: number, y: number, z: number) {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1440662683);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
/** Smooth land between the lattice points. */
function land(x: number, y: number, z: number) {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const zi = Math.floor(z);
  const u = fade(x - xi);
  const v = fade(y - yi);
  const w = fade(z - zi);
  const mix = (a: number, b: number, t: number) => a + (b - a) * t;
  const face = (k: number) =>
    mix(
      mix(knot(xi, yi, k), knot(xi + 1, yi, k), u),
      mix(knot(xi, yi + 1, k), knot(xi + 1, yi + 1, k), u),
      v,
    );
  return mix(face(zi), face(zi + 1), w);
}
/** The hills at a point on the screen, at a time, from 0 to 1: broad ones with a little detail on them. */
const hills = (x: number, y: number, t: number) =>
  0.7 * land(x / BROAD, y / BROAD, t) + 0.3 * land(x / (BROAD * 0.46) + 19, y / (BROAD * 0.46) + 7, t * 1.4);

/**
 * A quiet ground for a section: the contour lines of a map, one hairline
 * each, in the colour given as `rgb` (comma-separated). It is a map of
 * hills: closed rings round the tops and the hollows, lines bunched on the
 * slopes, every fifth one a little heavier. The whole land also leans up,
 * gently, toward one point, `around` (shares of the width and height, and it
 * may lie off the edge). Keep that point off to one side: dead centre draws
 * a target, and a target is not ground.
 *
 * They are drawn by the browser, not stored as a picture, and the land
 * shifts very slowly, so the lines are never quite where they were. With
 * reduced motion they are drawn once and stay.
 *
 * Fills its nearest positioned ancestor. Fade it where it is used: out at
 * the edges so it never ends on a hard line, and down behind the words so
 * they are read on clean ground. A CSS mask does for one colour on one
 * background. Where the ground crosses from one background to another, give
 * it `finish` instead: it is handed the canvas once the lines are on it and
 * can tint and fade them as it likes (see `Ground`).
 */
export function Contours({
  rgb = "11, 11, 12",
  strength = 0.075,
  around = HIGH,
  scale = 1,
  squash,
  finish,
  className,
}: {
  rgb?: string;
  strength?: number;
  around?: { x: number; y: number };
  /** The size of the land: 1 for a section, a fraction of it for something small, like a button. */
  scale?: number;
  /** How much wider than tall the rings are. Left out, it follows the shape of the box. */
  squash?: number;
  /** Called after each drawing, with the lines on the canvas and its width and height in CSS px. */
  finish?: (ctx: CanvasRenderingContext2D, w: number, h: number) => void;
  className?: string;
}) {
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const size = useRef({ w: 0, h: 0, dpr: 1, dirty: true, last: 0 });
  const inView = useInView(canvas);
  const still = useReducedMotion();

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const fit = () => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      // Sharp, but never more than about eight million pixels to redraw: a tall ground on a wide screen is a lot of canvas.
      const dpr = Math.min(2, window.devicePixelRatio || 1, Math.sqrt(MOST / Math.max(1, w * h)));
      el.width = Math.round(w * dpr);
      el.height = Math.round(h * dpr);
      size.current = { ...size.current, w, h, dpr, dirty: true };
    };
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    fit();
    return () => ro.disconnect();
  }, []);

  // Anything that changes the picture asks for a new one, which matters most when nothing is moving.
  useEffect(() => {
    size.current.dirty = true;
  }, [rgb, strength, around, scale, squash, finish]);

  useAnimationFrame((time) => {
    const el = canvas.current;
    const s = size.current;
    if (!el || !s.w || !s.h || !inView) return;
    if (!s.dirty && (still || time - s.last < EVERY)) return;
    const ctx = el.getContext("2d");
    if (!ctx) return;
    s.dirty = false;
    s.last = time;

    const t = still ? 0 : (time / 1000) * DRIFT;
    // A smaller land is sampled on a finer grid, down to 3px.
    const CELL = Math.max(3, GRID * scale);
    const GAP = RING * scale;
    const cols = Math.ceil(s.w / CELL);
    const rows = Math.ceil(s.h / CELL);
    // The rings are wider than they are tall on a wide section, and the other way on a tall one.
    const cx = around.x * s.w;
    const cy = around.y * s.h;
    const wide = squash ?? Math.min(1.9, Math.max(0.6, s.w / s.h));
    // The land, sampled once at every corner of the grid, in rings: a line is drawn at each whole number.
    const span = cols + 1;
    const high = new Float32Array(span * (rows + 1));
    for (let r = 0; r <= rows; r++) {
      for (let c = 0; c <= cols; c++) {
        const x = c * CELL;
        const y = r * CELL;
        high[r * span + c] =
          Math.hypot(x - cx, (y - cy) * wide) / GAP + SWELL * hills(x / scale, y / scale, t);
      }
    }

    ctx.setTransform(s.dpr, 0, 0, s.dpr, 0, 0);
    ctx.globalCompositeOperation = "source-over";
    ctx.clearRect(0, 0, s.w, s.h);
    const fine = new Path2D();
    const heavy = new Path2D();
    let into = fine;
    const line = (x1: number, y1: number, x2: number, y2: number) => {
      into.moveTo(x1, y1);
      into.lineTo(x2, y2);
    };
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const a = high[r * span + c];
        const b = high[r * span + c + 1];
        const d = high[(r + 1) * span + c];
        const e = high[(r + 1) * span + c + 1];
        const x = c * CELL;
        const y = r * CELL;
        // Only the whole numbers between this square's lowest and highest corner cross it.
        const from = Math.floor(Math.min(a, b, d, e)) + 1;
        const to = Math.max(a, b, d, e);
        for (let level = from; level < to; level++) {
          const corners =
            (a > level ? 8 : 0) | (b > level ? 4 : 0) | (e > level ? 2 : 0) | (d > level ? 1 : 0);
          if (corners === 0 || corners === 15) continue;
          into = level % EACH === 0 ? heavy : fine;
          // Where the line crosses each side of the square: top, right, bottom, left.
          const top = x + (CELL * (level - a)) / (b - a);
          const right = y + (CELL * (level - b)) / (e - b);
          const bottom = x + (CELL * (level - d)) / (e - d);
          const left = y + (CELL * (level - a)) / (d - a);
          switch (corners) {
            case 1:
            case 14:
              line(x, left, bottom, y + CELL);
              break;
            case 2:
            case 13:
              line(bottom, y + CELL, x + CELL, right);
              break;
            case 3:
            case 12:
              line(x, left, x + CELL, right);
              break;
            case 4:
            case 11:
              line(top, y, x + CELL, right);
              break;
            case 6:
            case 9:
              line(top, y, bottom, y + CELL);
              break;
            case 7:
            case 8:
              line(x, left, top, y);
              break;
            case 5:
              line(x, left, top, y);
              line(bottom, y + CELL, x + CELL, right);
              break;
            case 10:
              line(x, left, bottom, y + CELL);
              line(top, y, x + CELL, right);
              break;
          }
        }
      }
    }
    ctx.lineCap = "round";
    ctx.lineWidth = 1;
    ctx.strokeStyle = `rgba(${rgb}, ${strength * LIGHTER})`;
    ctx.stroke(fine);
    ctx.lineWidth = 1.3;
    ctx.strokeStyle = `rgba(${rgb}, ${strength})`;
    ctx.stroke(heavy);
    finish?.(ctx, s.w, s.h);
  });

  return (
    <canvas
      ref={canvas}
      aria-hidden
      className={cn("pointer-events-none absolute inset-0 size-full", className)}
    />
  );
}
