"use client";

import { animate, motion, useMotionValue, useSpring, useTransform } from "motion/react";
import { useEffect, useId, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { clock, hours, LIVE_MS, type CallRow, type Outcome, type Shift } from "./use-shift";

/**
 * The dashboard's own look, kept apart from the site's: its cooler ink, its
 * hairlines, its status colours. These are the product's values, so the
 * picture here matches the real thing.
 */
export const dashTokens = {
  "--d-ink": "#0b0c0f",
  "--d-ink-2": "#585e69",
  "--d-mute": "#8b919c",
  "--d-line": "#e6e9ee",
  "--d-line-soft": "#eef0f4",
  "--d-line-strong": "#d3d8e0",
  "--d-soft": "#f1f3f6",
  "--d-good": "#22c55e",
  "--d-good-deep": "#15803d",
} as CSSProperties;

/** The page the dashboard sits on: off-white, with its three faint washes. */
export const CANVAS =
  "radial-gradient(62% 80% at 88% -12%, rgba(232,97,58,0.2), transparent 62%), radial-gradient(50% 70% at -12% 28%, rgba(59,130,246,0.16), transparent 60%), radial-gradient(46% 68% at 62% 112%, rgba(139,92,246,0.12), transparent 60%), #f3f5f8";

/** The sidebar and top bar are glass in the product. Nothing scrolls under them here, so the tint alone does it. */
export const GLASS =
  "linear-gradient(180deg, rgba(255,255,255,0.55), rgba(255,255,255,0.3)), rgba(255,255,255,0.58)";
export const GLASS_RIM =
  "inset 0 1px 0 rgba(255,255,255,0.9), 0 0 0 1px rgba(16,18,24,0.04), 0 1px 2px rgba(16,18,24,0.04)";

export const card = "rounded-[20px] border border-(--d-line) bg-white shadow-[0_1px_2px_rgba(16,18,24,0.04)]";
export const micro = "text-[11px] font-semibold uppercase tracking-[0.06em] text-(--d-mute)";

const settle = [0.16, 1, 0.3, 1] as const;

export type DashProps = {
  shift: Shift;
  /** True once the dashboard has come into view: numbers count up, lines draw. */
  play: boolean;
  /** True while the shift is running: on screen, with motion allowed. */
  running: boolean;
  /** Reduced motion: everything is simply there. */
  still: boolean;
  /** The restaurant's name. The visitor's own, if they typed it in the hero. */
  org: string;
};

/* ------------------------------ numbers ------------------------------ */

/** A number that counts to its value, the way the product's stat tiles do. */
export function Rolling({
  value,
  decimals = 0,
  prefix = "",
  suffix = "",
  play,
  still,
}: {
  value: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  play: boolean;
  still: boolean;
}) {
  const shown = useMotionValue(still ? value : 0);
  const text = useTransform(
    shown,
    (v) =>
      prefix +
      v.toLocaleString("en-CA", { minimumFractionDigits: decimals, maximumFractionDigits: decimals }) +
      suffix,
  );
  useEffect(() => {
    if (still) {
      shown.jump(value);
      return;
    }
    if (!play) return;
    const run = animate(shown, value, { duration: 0.9, ease: settle });
    return () => run.stop();
  }, [shown, value, play, still]);
  return <motion.span>{text}</motion.span>;
}

/** "Today, Dec 14", in the visitor's own calendar. Empty until the page is live in the browser. */
const never = () => () => {};
const todayLabel = () =>
  `Today, ${new Intl.DateTimeFormat("en-CA", { month: "short", day: "numeric" }).format(new Date())}`;
export function useToday() {
  return useSyncExternalStore(never, todayLabel, () => "");
}

/** The clock on a live call. A call lasts a few seconds here, so it runs fast and lands on the call's real length. */
export function LiveClock({
  seconds,
  running,
  still,
}: {
  seconds: number;
  running: boolean;
  still: boolean;
}) {
  const [elapsed, setElapsed] = useState(still ? 42 : 0);
  useEffect(() => {
    if (!running) return;
    const tick = 140;
    const perTick = seconds / (LIVE_MS / tick);
    const timer = setInterval(() => setElapsed((e) => Math.min(seconds, e + perTick)), tick);
    return () => clearInterval(timer);
  }, [seconds, running]);
  return <>{clock(elapsed)}+</>;
}

/* ------------------------------ small parts ------------------------------ */

const pill =
  "inline-flex items-center whitespace-nowrap rounded-full border px-2.5 py-[3px] text-[11.5px] font-semibold leading-4";

const outcomes: Record<Outcome, { label: string; className: string }> = {
  order: { label: "Order", className: "border-[#22c55e]/20 bg-[#22c55e]/10 text-[#15803d]" },
  info_only: { label: "Info Only", className: "border-[#3b82f6]/20 bg-[#3b82f6]/10 text-[#1d4ed8]" },
  transfer: { label: "Transfer", className: "border-[#f59e0b]/25 bg-[#f59e0b]/[0.12] text-[#b45309]" },
};

/** The status of a call: live while it is on, then how it ended. */
export function CallBadge({ row }: { row: CallRow }) {
  if (row.live) {
    return (
      <span className={cn(pill, "gap-1.5 border-[#22c55e]/20 bg-[#22c55e]/10 text-[#15803d]")}>
        <LiveDot className="size-1.5" />
        Live
      </span>
    );
  }
  const meta = outcomes[row.outcome];
  return <span className={cn(pill, meta.className)}>{meta.label}</span>;
}

/** The product's own live marker: a small green dot with a slow pulse. */
export function LiveDot({ className }: { className?: string }) {
  return (
    <motion.span
      aria-hidden
      animate={{ scale: [1, 1.35, 1], opacity: [1, 0.55, 1] }}
      transition={{ duration: 2, ease: "easeInOut", repeat: Infinity }}
      className={cn("inline-flex shrink-0 rounded-full bg-(--d-good)", className)}
    />
  );
}

/** A switch, on. */
export function SwitchOn() {
  return (
    <span
      aria-hidden
      className="flex h-6 w-[42px] shrink-0 items-center justify-end rounded-full bg-(--d-ink) p-[3px]"
    >
      <span className="block size-[18px] rounded-full bg-white shadow-[0_1px_2px_rgba(16,18,24,0.3)]" />
    </span>
  );
}

/** Content that swaps in place: the new one rises in. */
export function Swap({
  id,
  children,
  className,
}: {
  id: string | number;
  children: ReactNode;
  className?: string;
}) {
  return (
    <motion.span
      key={id}
      initial={{ opacity: 0, y: 5 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: settle }}
      className={cn("inline-block", className)}
    >
      {children}
    </motion.span>
  );
}

/* ------------------------------ stat tile ------------------------------ */

export function StatTile({
  label,
  change,
  context,
  compact = false,
  children,
  pin,
}: {
  label: string;
  change: string;
  context: ReactNode;
  /** The phone layout's smaller tile. */
  compact?: boolean;
  children: ReactNode;
  pin?: string;
}) {
  return (
    <div data-pin={pin} className={cn(card, "min-w-0", compact ? "p-4" : "px-[18px] py-4")}>
      <div className="mb-3 flex min-h-[26px] items-center justify-between gap-2">
        <span
          className={cn(
            "min-w-0 text-[12.5px] font-medium leading-[1.3] text-(--d-ink-2)",
            !compact && "truncate",
          )}
        >
          {label}
        </span>
        <span className="shrink-0 rounded-full bg-[#15803d]/[0.11] px-[9px] py-[3px] text-[12px] font-semibold leading-[1.2] tabular-nums text-[#15803d]">
          {change}
        </span>
      </div>
      <div
        className={cn(
          "font-semibold leading-none tracking-[-0.03em] tabular-nums",
          compact ? "text-[22px]" : "text-[28px]",
        )}
      >
        {children}
      </div>
      <p className="mt-2 flex min-h-[22px] items-center truncate text-[12.5px] leading-[1.35] text-(--d-ink-2)">
        {context}
      </p>
    </div>
  );
}

/* ------------------------------ call volume ------------------------------ */

const TOP = 8;
/** The first and last hours sit in from the plot's edges, so their labels have room. */
const INSET = 16;
const across = (i: number, count: number, w: number) => INSET + (i / (count - 1)) * (w - INSET * 2);

/** A flowing line through every value, never dipping under the baseline. */
function lineThrough(values: number[], w: number, h: number) {
  const pts = values.map(
    (v, i) => [across(i, values.length, w), h - (Math.min(v, hours.max) / hours.max) * (h - TOP)] as const,
  );
  let d = `M ${pts[0][0]} ${pts[0][1].toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, Math.min(h, p1[1] + (p2[1] - p0[1]) / 6)];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, Math.min(h, p2[1] - (p3[1] - p1[1]) / 6)];
    d += ` C ${c1[0].toFixed(1)} ${c1[1].toFixed(1)} ${c2[0].toFixed(1)} ${c2[1].toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
  }
  return d;
}

const legend = [
  { label: "Total calls", color: "#0b0c0f" },
  { label: "Orders", color: "#22c55e" },
  { label: "Info calls", color: "#3b82f6" },
  { label: "Transfers", color: "#f59e0b", off: true },
];
const ticks = [0, 5, 10, 15, 20];
const lift = { stiffness: 120, damping: 20, mass: 0.8 };

/**
 * Calls per hour, drawn as the product draws it: the total in ink over a
 * faint area, orders in green, questions in blue, the value axis on the
 * right. The last hour is still filling: its points lift as calls land.
 */
export function VolumeChart({
  hour,
  play,
  still,
  width,
  height,
}: {
  hour: Shift["hour"];
  play: boolean;
  still: boolean;
  width: number;
  height: number;
}) {
  const clip = useId();
  const total = useSpring(hour.total, lift);
  const order = useSpring(hour.order, lift);
  const info = useSpring(hour.info, lift);
  useEffect(() => {
    total.set(hour.total);
    order.set(hour.order);
    info.set(hour.info);
  }, [total, order, info, hour]);

  const through = (past: number[]) => (now: number) =>
    lineThrough([...past.slice(0, -1), now], width, height);
  const totalLine = useTransform(total, through(hours.total));
  const orderLine = useTransform(order, through(hours.order));
  const infoLine = useTransform(info, through(hours.info));
  const totalArea = useTransform(
    totalLine,
    (d) => `${d} L ${width - INSET} ${height} L ${INSET} ${height} Z`,
  );
  const y = (v: number) => height - (v / hours.max) * (height - TOP);

  return (
    <figure className="m-0 grid gap-2">
      <div className="-mx-2 flex flex-wrap gap-x-1">
        {legend.map((item) => (
          <span
            key={item.label}
            className={cn(
              "inline-flex min-h-[30px] items-center gap-2 pl-2 pr-2.5 text-[13px]",
              item.off ? "text-(--d-mute)" : "text-(--d-ink-2)",
            )}
          >
            <span
              className={cn("block h-[2.5px] rounded-sm", item.off ? "w-[5px] opacity-45" : "w-3.5")}
              style={{ background: item.color }}
            />
            <span className={cn(item.off && "line-through opacity-70")}>{item.label}</span>
          </span>
        ))}
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)_48px] grid-rows-[auto_22px]">
        <svg width={width} height={height} className="block overflow-visible" aria-hidden>
          {ticks.slice(1).map((tick) => (
            <line
              key={tick}
              x1={0}
              x2={width}
              y1={y(tick)}
              y2={y(tick)}
              stroke="#e6e9ee"
              shapeRendering="crispEdges"
            />
          ))}
          <line
            x1={0}
            x2={width}
            y1={height - 0.5}
            y2={height - 0.5}
            stroke="#d3d8e0"
            shapeRendering="crispEdges"
          />
          <defs>
            <clipPath id={clip}>
              <motion.rect
                x={-4}
                y={-4}
                height={height + 8}
                initial={still ? false : { width: 0 }}
                animate={{ width: play || still ? width + 8 : 0 }}
                transition={{ duration: 1.3, ease: settle }}
              />
            </clipPath>
          </defs>
          <g
            clipPath={`url(#${clip})`}
            fill="none"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <motion.path d={totalArea} fill="rgb(11 12 15 / 0.09)" stroke="none" />
            <motion.path d={infoLine} stroke="#3b82f6" />
            <motion.path d={orderLine} stroke="#22c55e" />
            <motion.path d={totalLine} stroke="#0b0c0f" />
          </g>
        </svg>
        <div className="relative">
          {ticks.map((tick) => (
            <span
              key={tick}
              style={{ top: y(tick) }}
              className="absolute left-2.5 -translate-y-1/2 text-[12px] leading-none tabular-nums text-(--d-mute)"
            >
              {tick}
            </span>
          ))}
        </div>
        <div className="relative">
          {hours.labels.map((label, i) => (
            <span
              key={label}
              style={{ left: across(i, hours.labels.length, width) }}
              className="absolute top-2 -translate-x-1/2 whitespace-nowrap text-[12px] leading-none tabular-nums text-(--d-mute)"
            >
              {label}
            </span>
          ))}
        </div>
      </div>
    </figure>
  );
}

/* ------------------------------ gauge ------------------------------ */

const RADIUS = 42;
function arc(sweep: number) {
  const start = -135;
  const end = start + 270 * Math.min(1, Math.max(0, sweep));
  const at = (angle: number) =>
    `${(50 + RADIUS * Math.sin((angle * Math.PI) / 180)).toFixed(3)} ${(50 - RADIUS * Math.cos((angle * Math.PI) / 180)).toFixed(3)}`;
  return `M ${at(start)} A ${RADIUS} ${RADIUS} 0 ${end - start > 180 ? 1 : 0} 1 ${at(end)}`;
}
const track = arc(1);

/** The product's ring: three quarters of a circle, open at the bottom. */
export function Gauge({
  value,
  label,
  detail,
  play,
  still,
}: {
  value: number;
  label: string;
  detail: string;
  play: boolean;
  still: boolean;
}) {
  const sweep = useMotionValue(still ? value / 100 : 0);
  const path = useTransform(sweep, arc);
  useEffect(() => {
    if (still) {
      sweep.jump(value / 100);
      return;
    }
    if (!play) return;
    const run = animate(sweep, value / 100, { duration: 1.1, ease: settle });
    return () => run.stop();
  }, [sweep, value, play, still]);
  return (
    <figure className="m-0 grid justify-items-center gap-2.5 text-center">
      <div className="relative aspect-[100/90] w-full max-w-[176px]">
        <svg viewBox="0 0 100 90" className="block size-full overflow-visible" aria-hidden>
          <path d={track} fill="none" stroke="rgb(21 128 61 / 0.13)" strokeWidth={9} strokeLinecap="round" />
          <motion.path d={path} fill="none" stroke="#15803d" strokeWidth={9} strokeLinecap="round" />
        </svg>
        <div className="absolute inset-x-0 top-0 grid aspect-square place-content-center justify-items-center gap-1">
          <span className="text-[26px] font-medium leading-none tracking-[-0.025em] tabular-nums">
            <Rolling value={value} play={play} still={still} />
            <span className="ml-px text-[0.5em] tracking-normal text-(--d-ink-2)">%</span>
          </span>
          <span className="text-[12px] font-medium leading-[1.4] text-[#15803d]">Healthy</span>
        </div>
      </div>
      <figcaption className="grid gap-[3px]">
        <strong className="text-[13px] font-medium">{label}</strong>
        <span className="text-[12px] tabular-nums text-(--d-mute)">{detail}</span>
      </figcaption>
    </figure>
  );
}
