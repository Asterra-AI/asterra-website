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
import { useCallback, useEffect, useRef } from "react";
import { PaperBackdrop, paperGlass } from "@/components/ui/paper";
import { smoothArea, smoothLine } from "@/lib/sparkline";
import { cn } from "@/lib/utils";
import { useReducedMotion } from "@/lib/use-reduced-motion";

/* ---------------------------------------------------------------------------
   Illustration data. One believable day, a different shape on every line.
   These are not claims.
--------------------------------------------------------------------------- */
const channels = [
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

/** Where on screen a word is fully open, as a fraction of the viewport height. */
const FOCUS_LINE = 0.32;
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

function ChannelStack() {
  const track = useRef<HTMLDivElement | null>(null);
  const reduceMotion = useReducedMotion();
  const still = !!reduceMotion;
  const { scrollY } = useScroll();
  const steps = channels.length - 1;

  // How many rows the wave has passed: 0 when the first word is at the focus line.
  const passed = useMotionValue(-99);
  const pitch = useMotionValue(70);

  const measure = useCallback(() => {
    const el = track.current;
    const first = el?.querySelector<HTMLElement>("[data-word]");
    if (!el || !first) return;
    const row = first.offsetHeight || 1;
    pitch.set(row);
    // Distance from the focus line to where the list starts. Positive while it is still below.
    const t = el.getBoundingClientRect().top - window.innerHeight * FOCUS_LINE;
    const hold = steps * SCROLL_PER_WORD + DWELL;
    if (t >= 0)
      passed.set(-t / row); // approaching: one row per row of scroll
    else if (t > -hold)
      passed.set(Math.min(steps, -t / SCROLL_PER_WORD)); // held: each word gets its stretch, the last one dwells
    else passed.set(steps + (-t - hold) / row); // released: carries on at scroll speed
  }, [passed, pitch, steps]);

  useMotionValueEvent(scrollY, "change", measure);
  useEffect(() => {
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [measure]);

  // While held, the list slides up one row per word so the word in focus stays on the focus line.
  const lift = useTransform([passed, pitch], ([r, row]: number[]) => -Math.min(steps, Math.max(0, r)) * row);
  // The lift leaves that much empty space under the list once it releases; tuck the next content up.
  const tuck = useTransform(pitch, (row) => -steps * row);

  if (still) {
    return (
      <>
        <StackHeading passed={passed} still />
        <ul className="mt-12 flex w-full flex-col items-center lg:mt-16">
          {channels.map((c, i) => (
            <ChannelWord key={c.key} channel={c} index={i} passed={passed} still />
          ))}
        </ul>
      </>
    );
  }

  return (
    <>
      <StackHeading passed={passed} still={false} />
      <motion.div ref={track} style={{ marginBottom: tuck }} className="mt-12 w-full lg:mt-16">
        <div className="sticky" style={{ top: `${FOCUS_LINE * 100}dvh` }}>
          <motion.ul style={{ y: lift }} className="flex w-full flex-col items-center">
            {channels.map((c, i) => (
              <ChannelWord key={c.key} channel={c} index={i} passed={passed} still={false} />
            ))}
          </motion.ul>
        </div>
        {/* Room for the list to stay held. It must be content, not padding: a sticky
          element can only travel within its parent's content area. */}
        <div aria-hidden style={{ height: steps * SCROLL_PER_WORD + DWELL }} />
      </motion.div>
    </>
  );
}

/**
 * The caption over the stack. Smaller and lighter than the words so it reads
 * as their label. Its words rise in one at a time, and it fades and drifts up
 * as the first word takes the focus.
 */
function StackHeading({ passed, still }: { passed: MotionValue<number>; still: boolean }) {
  const opacity = useTransform(passed, [-0.4, 0.5], [1, 0]);
  const y = useTransform(passed, [-0.4, 0.5], [0, -20]);
  const words = "You already know these numbers.".split(" ");
  return (
    <motion.h2
      style={still ? undefined : { opacity, y }}
      className="text-center font-semibold tracking-[-0.02em] text-ink-2 [font-size:clamp(1.25rem,2.1vw,1.75rem)]"
    >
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
    </motion.h2>
  );
}

type Channel = (typeof channels)[number];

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
  const raw = useTransform(passed, (r) => {
    if (still) return 1;
    const x = index - r; // rows below (+) or above (−) the focus line
    if (index === 0 && x >= 0) return 1;
    return Math.pow(clamp01(1 - Math.abs(x) / REACH), FALLOFF);
  });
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
            className="flex items-center gap-4 pb-7 pt-3 text-[17px] text-ink-2 sm:text-lg"
          >
            <span>
              <span className="font-semibold tabular-nums text-ink">{channel.value}</span> {channel.unit}
            </span>
            <Line points={channel.points} width={100} height={40} className="h-6 w-16 stroke-ink/40" />
          </motion.p>
        </div>
      </motion.div>
    </li>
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
      Meet the missing piece.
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

      <p className="relative mt-5 px-2 text-[12.5px] text-ink-3">Sample data</p>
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

function Line({
  points,
  width,
  height,
  className,
}: {
  points: number[];
  width: number;
  height: number;
  className?: string;
}) {
  return (
    <svg
      aria-hidden
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="xMidYMid meet"
      className={cn("overflow-visible", className)}
    >
      <path
        d={smoothLine(points, width, height)}
        fill="none"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
