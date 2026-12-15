"use client";

import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useMotionValueEvent,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from "motion/react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { PaperBackdrop, paperGlass } from "@/components/ui/paper";
import { smoothArea, smoothLine } from "@/lib/sparkline";
import { cn } from "@/lib/utils";
import { useReducedMotion } from "@/lib/use-reduced-motion";

/* ---------------------------------------------------------------------------
   Illustration data. One believable day, a different shape on every line.
   These are not claims.
--------------------------------------------------------------------------- */
type Channel = {
  key: string;
  label: string;
  value: string;
  unit: string;
  points: number[];
};

const channels: Channel[] = [
  {
    key: "apps",
    label: "Delivery apps",
    value: "58",
    unit: "orders today",
    points: [2, 3, 5, 4, 6, 8, 7, 9],
  },
  {
    key: "online",
    label: "Online ordering",
    value: "41",
    unit: "orders today",
    points: [1, 2, 2, 4, 5, 4, 6, 8],
  },
  {
    key: "pos",
    label: "POS",
    value: "$4,212",
    unit: "in sales today",
    points: [3, 4, 6, 5, 7, 9, 8, 10],
  },
];

const phone = {
  value: 64,
  unit: "calls today",
  details: [
    { value: 22, label: "orders" },
    { value: 9, label: "reservations" },
  ],
  points: [2, 3, 3, 5, 6, 6, 8, 9, 11, 13],
};

/** The last few calls, as the phone card lists them. Illustration only. */
const recentCalls = [
  { time: "6:42 pm", kind: "Order", detail: "Large pepperoni, garlic bread", value: "$27.40" },
  { time: "6:38 pm", kind: "Reservation", detail: "4 guests, Saturday 7:00 pm", value: "" },
  { time: "6:31 pm", kind: "Question", detail: "Is the patio open tonight?", value: "" },
];

const displayType = "type-display [font-size:clamp(2.5rem,5.6vw,4.5rem)] leading-none";

/**
 * Home 2 · The phone was the one channel that never reported.
 * The channels that always reported sit stacked as large type. As the list
 * scrolls, each word opens and darkens as a smooth function of where it sits
 * on screen, its neighbours partly open either side, so the stack moves like a
 * wave. Then the phone arrives in its own dark container.
 */
export function BlindSpot() {
  return (
    <section id="blind-spot" className="bg-white pb-24 pt-8 sm:pt-12 lg:pb-36 lg:pt-16">
      <div className="container-site">
        <div className="flex flex-col items-center">
          <ChannelStack />
          <LeadLine />
          <PhoneBlock />
        </div>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------------------
   The stack. One measurement (where the list starts on screen) drives every
   word. A word's openness depends on how far its resting position is from the
   focus line, counted in rows, so nothing feeds back from the layout it causes.
--------------------------------------------------------------------------- */

/** The held block never sits closer to the top of the screen than this (the header, plus air). */
const HEADER_CLEARANCE = 104;
/** How many rows either side of the focus line a word is still partly open. */
const REACH = 3;
/** Shape of the fall-off: one row away is about a third open, two rows about a twentieth. */
const FALLOFF = 2.5;
/** Scroll distance each word gets while the list is held in place. */
const SCROLL_PER_WORD = 240;
/** Extra scroll the last word keeps the focus for, before the list releases. */
const DWELL = 200;
/** Size of a word that is out of focus, relative to one that is in focus. */
const SMALL = 0.8;

const GREY = "#9a9892";
const INK = "#0b0b0c";

/** The three days drawn as lines under the stack. Off while we try the stack without them. */
const SHOW_LINES: boolean = false;

function ChannelStack() {
  const track = useRef<HTMLDivElement | null>(null);
  const block = useRef<HTMLDivElement | null>(null);
  const reduceMotion = useReducedMotion();
  const still = !!reduceMotion;
  const { scrollY } = useScroll();
  const steps = channels.length - 1;

  // How many words the focus has passed: 0 when the block reaches the middle of the screen.
  const passed = useMotionValue(-99);
  // Where the block holds: centred in the viewport, clear of the header.
  const holdAt = useMotionValue(160);

  // The block's height at rest. Read when its width changes, never mid-hold: rows opening
  // and closing change its height a little, and the holding place should not chase that.
  const restHeight = useRef(0);
  const lastWidth = useRef(0);

  const measure = useCallback(() => {
    const el = track.current;
    const first = el?.querySelector<HTMLElement>("[data-word]");
    if (!el || !first) return;
    // Centred in the viewport as it is right now (phones change height as their bars hide).
    const top = Math.max(HEADER_CLEARANCE, (window.innerHeight - restHeight.current) / 2);
    if (Math.abs(top - holdAt.get()) > 0.5) holdAt.set(top);
    const row = first.offsetHeight || 1;
    // Distance left before the block reaches its holding place. Positive while it is still below.
    const t = el.getBoundingClientRect().top - top;
    const hold = steps * SCROLL_PER_WORD + DWELL;
    if (t >= 0)
      passed.set(-t / row); // approaching
    else if (t > -hold)
      passed.set(Math.min(steps, -t / SCROLL_PER_WORD)); // held: each word gets its stretch, the last one dwells
    else passed.set(steps + (-t - hold) / row); // released: carries on at scroll speed
  }, [passed, holdAt, steps]);

  useMotionValueEvent(scrollY, "change", measure);
  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => {
      const width = Math.round(entry.contentRect.width);
      if (width !== lastWidth.current) {
        lastWidth.current = width;
        restHeight.current = block.current?.offsetHeight ?? 0;
      }
      measure();
    });
    ro.observe(el);
    window.addEventListener("resize", measure);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [measure]);

  const list = (
    <>
      <ul className="mt-8 flex w-full flex-col items-center lg:mt-10">
        {channels.map((c, i) => (
          <ChannelWord key={c.key} channel={c} index={i} passed={passed} still={still} />
        ))}
      </ul>
      {SHOW_LINES && <ChannelLines passed={passed} still={still} />}
    </>
  );

  if (still) {
    return (
      <>
        <StackHeading still />
        {list}
      </>
    );
  }

  return (
    <div ref={track} className="w-full">
      {/* The caption and the words hold together in the middle of the screen while the focus moves down them. */}
      <motion.div ref={block} style={{ top: holdAt }} className="sticky">
        <StackHeading still={false} />
        {list}
      </motion.div>
      {/* Room for the block to stay held. It must be content, not padding: a sticky
          element can only travel within its parent's content area. */}
      <div aria-hidden style={{ height: steps * SCROLL_PER_WORD + DWELL }} />
    </div>
  );
}

/**
 * The caption over the stack. Smaller and lighter than the words so it reads
 * as their label, and it stays with them while they hold. Its words rise in
 * one at a time.
 */
function StackHeading({ still }: { still: boolean }) {
  const words = "You already know these numbers".split(" ");
  return (
    <h2 className="text-center font-semibold tracking-[-0.02em] text-ink-2 [font-size:clamp(1.25rem,2.1vw,1.75rem)]">
      {words.map((w, i) => (
        <motion.span
          key={i}
          initial={still ? false : { opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.9 }}
          transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1], delay: i * 0.06 }}
          className="inline-block"
        >
          {w}
          {i < words.length - 1 && "\u00a0"}
        </motion.span>
      ))}
    </h2>
  );
}

/**
 * How far word `index` is in focus, 0 to 1, once the focus has passed `r`
 * words. 1 on the word itself, easing to 0 a few rows either side. The first
 * word stays in focus until the focus reaches it, so the stack never starts empty.
 */
function focusOf(index: number, r: number) {
  const x = index - r;
  if (index === 0 && x >= 0) return 1;
  return Math.pow(clamp01(1 - Math.abs(x) / REACH), FALLOFF);
}

function ChannelWord({
  channel,
  index,
  passed,
  still,
}: {
  channel: Channel;
  index: number;
  passed: MotionValue<number>;
  still: boolean;
}) {
  // 1 at the focus line, easing to 0 a few rows either side. The first word
  // stays open until the wave reaches it, so the list never starts empty.
  const raw = useTransform(passed, (r) => (still ? 1 : focusOf(index, r)));
  // A light spring takes the edge off wheel steps; it stays tied to the scroll.
  const open = useSpring(raw, { stiffness: 320, damping: 38, mass: 0.5 });

  const colour = useTransform(open, [0, 1], [GREY, INK]);
  const scale = useTransform(open, [0, 1], [SMALL, 1]);
  // A grid with one fractional row sizes itself to that fraction of its content, with no measuring.
  // (The track inside gets the fraction again, so the clipping is done by the grid, not the track.)
  const rows = useMotionTemplate`${open}fr`;
  const rowOpacity = useTransform(open, [0.55, 0.92], [0, 1]); // only once the slot can show it whole
  const rowY = useTransform(open, [0, 1], [14, 0]);

  return (
    <li className="flex flex-col items-center text-center">
      <motion.h3 data-word style={{ color: colour, scale }} className={cn(displayType, "origin-center")}>
        {channel.label}
      </motion.h3>

      {/* The slot under the word opens exactly as far as the word is in focus. */}
      <motion.div style={{ gridTemplateRows: rows }} className="grid overflow-hidden">
        <div className="min-h-0">
          <motion.p
            style={{ opacity: rowOpacity, y: rowY }}
            className="pb-7 pt-3 text-[17px] text-ink-2 sm:text-[19px]"
          >
            <span>
              <span className="mr-1 font-semibold tabular-nums tracking-[-0.02em] text-ink [font-size:1.45em]">
                {channel.value}
              </span>{" "}
              {channel.unit}
            </span>
          </motion.p>
        </div>
      </motion.div>
    </li>
  );
}

/* ---------------------------------------------------------------------------
   The lines. Each channel's day so far, drawn edge to edge under the stack:
   the same ink stroke as the phone line further down the page, with the
   same bead at its end. A line draws in as its word takes the focus and
   steps back to grey once the focus moves on, so by the last word all
   three days are on the page together. The fourth is the one that is missing.
--------------------------------------------------------------------------- */

/** How far across the screen "now" is. The rest of the day has not happened yet. */
const NOW = 0.8;
/** How much of the band each channel's line climbs, in the order the channels are listed. */
const RISE = [0.7, 0.46, 1];

function ChannelLines({ passed, still }: { passed: MotionValue<number>; still: boolean }) {
  const frame = useRef<HTMLDivElement | null>(null);
  // The band runs the full width of the page. Measured, not set in viewport units:
  // 100vw includes the scrollbar, which would let the page scroll sideways.
  const [band, setBand] = useState({ left: 0, w: 1200, h: 150 });

  useEffect(() => {
    const el = frame.current;
    if (!el) return;
    const fit = () => {
      const rect = el.getBoundingClientRect();
      const next = {
        left: -Math.round(rect.left),
        w: document.documentElement.clientWidth,
        h: Math.round(rect.height),
      };
      setBand((prev) => (prev.left === next.left && prev.w === next.w && prev.h === next.h ? prev : next));
    };
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    ro.observe(document.documentElement);
    return () => ro.disconnect();
  }, []);

  // "Now" appears with the first line.
  const nowOpacity = useTransform(passed, (r) => (still ? 1 : clamp01((r + 1.2) / 1.2)));

  return (
    <div ref={frame} aria-hidden className="relative mt-2 h-[104px] w-full sm:h-[150px]">
      <div
        style={{ left: band.left, width: band.w }}
        className="absolute inset-y-0 [mask-image:linear-gradient(to_right,transparent,black_14%,black_92%,transparent)]"
      >
        {/* Why the lines stop where they do: the day is not over. */}
        <motion.div
          style={{ left: `${NOW * 100}%`, opacity: nowOpacity }}
          className="absolute inset-y-0 w-px bg-[linear-gradient(to_bottom,rgb(11_11_12/0.16),rgb(11_11_12/0.04))]"
        >
          {/* Inside the band: the mask that fades its ends would hide anything hung outside it. */}
          <span className="absolute bottom-0 left-2.5 text-[12.5px] font-medium leading-none text-ink-2">
            Now
          </span>
        </motion.div>
        <svg
          width={band.w}
          height={band.h}
          viewBox={`0 0 ${band.w} ${band.h}`}
          className="absolute inset-0 overflow-visible"
        >
          {channels.map((c, i) => (
            <ChannelLine
              key={c.key}
              channel={c}
              index={i}
              passed={passed}
              still={still}
              width={band.w}
              height={band.h}
            />
          ))}
        </svg>
      </div>
    </div>
  );
}

function ChannelLine({
  channel,
  index,
  passed,
  still,
  width,
  height,
}: {
  channel: Channel;
  index: number;
  passed: MotionValue<number>;
  still: boolean;
  width: number;
  height: number;
}) {
  const path = useRef<SVGPathElement | null>(null);
  // Each day climbs to its own height, so the three end apart, one bead above the other at "now".
  const rise = RISE[index % RISE.length];
  const d = useMemo(
    () => smoothLine(channel.points, width * NOW, height * rise, 14),
    [channel.points, width, height, rise],
  );

  // The line draws as the focus arrives on its word: the first while the stack comes up the screen.
  const drawn = useSpring(
    useTransform(passed, (r) => {
      if (still) return 1;
      return index === 0 ? clamp01((r + 4.5) / 3.5) : clamp01((r - (index - 1)) / 0.85);
    }),
    { stiffness: 120, damping: 26, mass: 0.6 },
  );
  const focus = useSpring(
    useTransform(passed, (r) => (still ? 1 : focusOf(index, r))),
    { stiffness: 320, damping: 38, mass: 0.5 },
  );
  const stroke = useTransform(focus, [0, 1], [GREY, INK]);
  const opacity = useTransform(focus, [0, 1], [0.5, 1]);
  const weight = useTransform(focus, [0, 1], [1.5, 2]);

  // The bead rides the end of the line.
  const cx = useMotionValue(0);
  const cy = useMotionValue(height / 2);
  const beadOpacity = useTransform(drawn, [0, 0.04], [0, 1]);
  const beadScale = useTransform(focus, [0, 1], [0.7, 1]);
  const ride = useCallback(
    (v: number) => {
      const el = path.current;
      if (!el) return;
      const at = el.getPointAtLength(el.getTotalLength() * clamp01(v));
      cx.set(at.x);
      cy.set(at.y);
    },
    [cx, cy],
  );
  useMotionValueEvent(drawn, "change", ride);
  useEffect(() => ride(drawn.get()), [ride, drawn, d]);

  return (
    <motion.g style={{ opacity }} transform={`translate(0 ${height * (1 - rise)})`}>
      <motion.path
        ref={path}
        d={d}
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
        style={{ pathLength: drawn, stroke, strokeWidth: weight }}
      />
      <motion.circle
        r={7}
        fill="#fff"
        stroke="rgb(11 11 12 / 0.14)"
        strokeWidth={1}
        style={{
          cx,
          cy,
          opacity: beadOpacity,
          scale: beadScale,
          transformBox: "fill-box",
          transformOrigin: "center",
          filter: "drop-shadow(0 4px 5px rgb(11 11 12 / 0.32))",
        }}
      />
    </motion.g>
  );
}

/* ---------------------------------------------------------------------------
   Focus: 1 when the element's centre is at the middle of the viewport, falling
   to 0 as it moves away. Measured from the live rect on every scroll (and on
   any layout change), so rows opening and closing never leave it stale.
--------------------------------------------------------------------------- */
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

type HoldWindow = { from: number; to: number; anchor?: "centre" | "top" };

/**
 * `hold`: builds from 0 to 1 as the element's centre rises from `from` to `to`
 * (fractions of the viewport height below centre), then holds at 1.
 */
function useFocus(ref: React.RefObject<HTMLElement | null>, hold?: HoldWindow) {
  const reduceMotion = useReducedMotion();
  const { scrollY } = useScroll();
  const raw = useMotionValue(0);
  const from = hold?.from;
  const to = hold?.to;
  const anchor = hold?.anchor ?? "centre";

  const measure = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const vh = window.innerHeight;
    // Distance of the element's centre from the viewport centre, as a fraction of the viewport.
    const d = ((anchor === "top" ? r.top : r.top + r.height / 2) - vh / 2) / vh;
    const v =
      from !== undefined && to !== undefined
        ? clamp01((from - d) / (from - to))
        : clamp01(1 - (Math.abs(d) - 0.045) / 0.1); // tight window either side of centre
    raw.set(v);
  }, [ref, from, to, anchor, raw]);

  useMotionValueEvent(scrollY, "change", measure);
  useEffect(() => {
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(document.body);
    window.addEventListener("resize", measure);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [measure]);

  const sprung = useSpring(raw, { stiffness: 130, damping: 26, mass: 0.7 });
  const one = useTransform(() => 1);
  return { raw, focus: reduceMotion ? one : sprung, reduceMotion };
}

/** The line finishes arriving just below centre; the phone starts only after that. */
const LEAD_WINDOW: HoldWindow = { from: 0.1, to: -0.04 };
const PHONE_WINDOW: HoldWindow = { from: 0.03, to: -0.2, anchor: "top" };

/* ---------------------------------------------------------------------------
   The lead-in line: invisible until it rises toward the centre, like the phone.
--------------------------------------------------------------------------- */
function LeadLine() {
  const ref = useRef<HTMLParagraphElement | null>(null);
  const { focus } = useFocus(ref, LEAD_WINDOW);
  const y = useTransform(focus, [0, 1], [24, 0]);
  return (
    <motion.p
      ref={ref}
      style={{ opacity: focus, y }}
      className="type-display mt-16 text-center text-ink [font-size:clamp(1.5rem,2.6vw,2.25rem)] lg:mt-20"
    >
      Meet the missing piece
    </motion.p>
  );
}

/* ---------------------------------------------------------------------------
   The phone: in its own container, arriving as the missing piece.
--------------------------------------------------------------------------- */
function PhoneBlock() {
  const ref = useRef<HTMLDivElement | null>(null);
  const { focus } = useFocus(ref, PHONE_WINDOW);
  const opacity = useTransform(focus, [0, 0.6], [0, 1]);
  const y = useTransform(focus, [0, 1], [56, 0]);
  const scale = useTransform(focus, [0, 1], [0.97, 1]);
  const pathLength = useTransform(focus, [0.3, 1], [0, 1]);
  const fillOpacity = useTransform(focus, [0.6, 1], [0, 1]);

  const stats = [
    { value: phone.value, label: phone.unit },
    ...phone.details.map((d) => ({ value: d.value, label: d.label })),
  ];

  return (
    <motion.div
      ref={ref}
      style={{ opacity, y, scale }}
      className="relative isolate mt-8 w-full max-w-[1080px] overflow-hidden rounded-[36px] p-4 text-left text-ink sm:p-7 lg:mt-12 lg:p-9"
    >
      <PaperBackdrop />

      <div className="relative grid gap-4 lg:grid-cols-[1.4fr_1fr] lg:gap-5">
        {/* The main pane: the figures the phone never used to give you, and the day behind them. */}
        <div className={cn(paperGlass, "rounded-[28px] p-6 sm:p-8")}>
          <div className="flex items-baseline justify-between gap-6">
            <h3 className="type-display [font-size:clamp(1.75rem,3vw,2.5rem)]">Phone calls</h3>
            <span className="shrink-0 text-[13px] text-ink-3">Today</span>
          </div>

          <dl className="mt-7 grid grid-cols-3">
            {stats.map((st, i) => (
              <div key={st.label} className={cn(i > 0 && "border-l border-ink/[0.08] pl-4 sm:pl-7")}>
                <dd className="type-display tabular-nums [font-size:clamp(2rem,4.6vw,3.5rem)]">
                  <Count focus={focus} to={st.value} range={[0.2 + i * 0.08, 0.9 + i * 0.03]} />
                </dd>
                <dt className="mt-1 text-[13px] text-ink-2 sm:text-[15px]">{st.label}</dt>
              </div>
            ))}
          </dl>

          <div className="mt-9">
            <svg
              aria-hidden
              viewBox="0 0 640 130"
              preserveAspectRatio="xMidYMax meet"
              className="w-full overflow-visible stroke-ink"
            >
              <defs>
                <linearGradient id="phone-fill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="#0b0b0c" stopOpacity="0.12" />
                  <stop offset="1" stopColor="#0b0b0c" stopOpacity="0" />
                </linearGradient>
              </defs>
              <motion.path
                d={smoothArea(phone.points, 640, 130)}
                fill="url(#phone-fill)"
                stroke="none"
                style={{ opacity: fillOpacity }}
              />
              <motion.path
                d={smoothLine(phone.points, 640, 130)}
                fill="none"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
                style={{ pathLength }}
              />
            </svg>
            <div className="mt-3 flex justify-between text-[12px] tabular-nums text-ink-3">
              <span>11 am</span>
              <span>2 pm</span>
              <span>5 pm</span>
              <span>8 pm</span>
            </div>
          </div>
        </div>

        {/* Every call behind those figures, as its own pane. */}
        <ul className="flex flex-col gap-4 lg:gap-5">
          {recentCalls.map((c, i) => (
            <CallTile key={c.time} call={c} focus={focus} index={i} />
          ))}
        </ul>
      </div>
    </motion.div>
  );
}

function CallTile({
  call,
  focus,
  index,
}: {
  call: (typeof recentCalls)[number];
  focus: MotionValue<number>;
  index: number;
}) {
  // The last tile has to land before focus tops out at 1, or it rests a few pixels off.
  const start = 0.4 + index * 0.12;
  const opacity = useTransform(focus, [start, start + 0.25], [0, 1]);
  const x = useTransform(focus, [start, start + 0.3], [28, 0]);
  return (
    <motion.li
      style={{ opacity, x }}
      className={cn(paperGlass, "flex flex-1 flex-col justify-center rounded-[22px] px-5 py-4 sm:px-6")}
    >
      <div className="flex items-baseline justify-between gap-4">
        <span className="text-[15px] font-semibold text-ink">{call.kind}</span>
        <span className="shrink-0 text-[12.5px] tabular-nums text-ink-3">{call.time}</span>
      </div>
      <div className="mt-1 flex items-baseline justify-between gap-4">
        <span className="min-w-0 text-[14px] leading-snug text-ink-2">{call.detail}</span>
        {call.value && (
          <span className="shrink-0 text-[14px] font-semibold tabular-nums text-ink">{call.value}</span>
        )}
      </div>
    </motion.li>
  );
}

/** Integer driven by focus over `range`. */
function Count({ focus, to, range }: { focus: MotionValue<number>; to: number; range: [number, number] }) {
  const value = useTransform(focus, range, [0, to]);
  const text = useTransform(value, (v) => String(Math.round(v)));
  return <motion.span>{text}</motion.span>;
}
