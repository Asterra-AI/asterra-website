"use client";

import {
  ChevronDown,
  ChevronRight,
  Inbox,
  LayoutDashboard,
  MoreHorizontal,
  Phone,
  Search,
  ShoppingBag,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { cn } from "@/lib/utils";
import {
  CallBadge,
  CANVAS,
  card,
  dashTokens,
  GLASS,
  GLASS_RIM,
  LiveClock,
  Rolling,
  StatTile,
  Swap,
  useToday,
  type DashProps,
} from "./parts";
import { ago, clock, money, type CallRow } from "./use-shift";

/** The size the phone screen is drawn at. The scene scales it to fit. */
export const PHONE = { w: 390, h: 716 };

const settle = [0.16, 1, 0.3, 1] as const;
const CALL = 74;

const dock = [
  { label: "Overview", Icon: LayoutDashboard },
  { label: "Feed", Icon: Inbox },
  { label: "Calls", Icon: Phone },
  { label: "Orders", Icon: ShoppingBag },
  { label: "More", Icon: MoreHorizontal },
];

/**
 * The same Overview as the product lays it out on a phone: the location in
 * the top bar, two stat tiles across, each call as its own row, and the dock
 * along the bottom. A wide window would be too small to read here.
 */
export function PhoneDashboard({ shift, play, running, still, org }: DashProps) {
  const today = useToday();
  return (
    <div
      style={{ ...dashTokens, background: CANVAS, width: PHONE.w, height: PHONE.h }}
      className="relative flex select-none flex-col text-left text-[14px] leading-normal tracking-[-0.01em] text-(--d-ink)"
    >
      <header
        style={{ background: GLASS }}
        className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-white/65 px-4 shadow-[0_1px_0_rgba(16,18,24,0.05)]"
      >
        <p className="text-[19px] font-semibold leading-7 tracking-[-0.025em]">Overview</p>
        <div className="flex min-w-0 items-center gap-2">
          <span className="flex h-10 min-w-0 max-w-[170px] items-center gap-1.5 rounded-full border border-(--d-line) bg-white/70 pl-3.5 pr-2.5 text-[13px] font-medium">
            <span className="truncate">{org}</span>
            <ChevronDown aria-hidden className="size-3.5 shrink-0 text-(--d-mute)" strokeWidth={2} />
          </span>
          <span className="flex size-10 shrink-0 items-center justify-center rounded-full border border-(--d-line) bg-white/70 text-(--d-ink-2)">
            <Search aria-hidden className="size-[18px]" strokeWidth={1.5} />
          </span>
        </div>
      </header>

      <div className="min-h-0 flex-1 overflow-hidden px-4 pt-4">
        <div
          style={{ background: GLASS, boxShadow: GLASS_RIM }}
          className="inline-flex rounded-full border border-white/65 p-1"
        >
          {["Today", "Yesterday", "7 days", "30 days"].map((period, i) => (
            <span
              key={period}
              className={cn(
                "flex h-9 items-center rounded-full px-3 text-[13.5px] font-medium",
                i === 0
                  ? "bg-white shadow-[0_1px_2px_rgba(16,18,24,0.1),0_0_0_1px_rgba(16,18,24,0.05)]"
                  : "text-(--d-ink-2)",
              )}
            >
              {period}
            </span>
          ))}
        </div>
        <p className="mt-2 min-h-5 pl-2 text-[13px] font-medium tabular-nums text-(--d-ink-2)">{today}</p>

        <div className="mt-3 grid grid-cols-2 gap-3">
          <StatTile compact label="Total calls" change="+12%" context="vs last week">
            <Rolling value={shift.calls} play={play} still={still} />
          </StatTile>
          <StatTile
            compact
            label="Orders placed"
            change="+8%"
            context={`${((shift.orders / shift.calls) * 100).toFixed(1)}% of calls`}
          >
            <Rolling value={shift.orders} play={play} still={still} />
          </StatTile>
          <StatTile compact label="Revenue generated" change="+15%" context="vs last week">
            <Rolling value={shift.revenue} decimals={2} prefix="$" play={play} still={still} />
          </StatTile>
          <StatTile compact label="Customer sentiment" change="+2%" context="positive resolutions">
            <Rolling value={97} suffix="%" play={play} still={still} />
          </StatTile>
        </div>

        <section className={cn(card, "mt-3")}>
          <p className="px-4 pb-2 pt-4 text-[15px] font-semibold leading-tight tracking-[-0.022em]">
            Recent calls
          </p>
          <AnimatePresence initial={false}>
            {shift.rows.map((row) => (
              <motion.div
                key={row.id}
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: CALL, opacity: 1 }}
                transition={{ duration: 0.55, ease: settle }}
                className="overflow-hidden border-b border-(--d-line-soft)"
              >
                <Call row={row} running={running} still={still} />
              </motion.div>
            ))}
          </AnimatePresence>
        </section>
      </div>

      {/* The dock floats over the page, as it does in the product. */}
      <div
        style={{
          background:
            "linear-gradient(165deg, rgba(255,255,255,0.86) 0%, rgba(255,255,255,0.7) 55%, rgba(255,255,255,0.8) 100%)",
        }}
        className="absolute inset-x-3 bottom-3 flex h-[62px] items-stretch rounded-full border border-white/60 p-1.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.85),0_0_0_1px_rgba(16,18,24,0.07),0_12px_32px_rgba(16,18,24,0.14)]"
      >
        {dock.map(({ label, Icon }, i) => (
          <span
            key={label}
            className={cn(
              "flex flex-1 flex-col items-center justify-center gap-1 rounded-full text-[10.5px] font-medium",
              i === 0
                ? "bg-white/80 shadow-[0_4px_14px_rgba(16,18,24,0.12),inset_0_1px_0_rgba(255,255,255,0.9)] ring-1 ring-white/70"
                : "text-(--d-ink-2)",
            )}
          >
            <Icon aria-hidden className="size-5" strokeWidth={1.5} />
            {label}
          </span>
        ))}
      </div>
    </div>
  );
}

function Call({ row, running, still }: { row: CallRow; running: boolean; still: boolean }) {
  const named = !row.live && row.name;
  return (
    <div style={{ height: CALL }} className="flex items-center gap-3 px-4">
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2">
          <Swap
            id={row.live ? "live" : "done"}
            className="min-w-0 truncate text-[14px] font-semibold tabular-nums"
          >
            {named ? row.name : row.phone}
          </Swap>
          <Swap id={row.live ? "live-badge" : "done-badge"} className="shrink-0">
            <CallBadge row={row} />
          </Swap>
        </span>
        <span className="mt-1 flex items-center gap-x-1.5 text-[12.5px] tabular-nums text-(--d-ink-2)">
          {row.live ? (
            <span className="font-semibold text-(--d-good-deep)">Live now</span>
          ) : (
            <span>{ago(row.minutesAgo)}</span>
          )}
          <span aria-hidden className="text-(--d-mute)">
            ·
          </span>
          <span>
            {row.live ? (
              <LiveClock seconds={row.duration} running={running} still={still} />
            ) : (
              clock(row.duration)
            )}
          </span>
        </span>
      </span>
      <span className="shrink-0 text-right text-[14px] font-semibold tabular-nums">
        {!row.live && row.value ? (
          <Swap id="value">{money(row.value)}</Swap>
        ) : (
          <span className="font-normal text-(--d-mute)">—</span>
        )}
      </span>
      <ChevronRight aria-hidden className="size-4 shrink-0 text-(--d-mute)" strokeWidth={1.5} />
    </div>
  );
}
