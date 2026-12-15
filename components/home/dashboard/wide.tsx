"use client";

import {
  Activity,
  BarChart3,
  CalendarDays,
  Check,
  ChevronsUpDown,
  Inbox,
  LayoutDashboard,
  MapPin,
  Minus,
  MoreHorizontal,
  Phone,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  ShoppingBag,
  type LucideIcon,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Image from "next/image";
import { memo } from "react";
import { cn } from "@/lib/utils";
import {
  CallBadge,
  CANVAS,
  card,
  dashTokens,
  Gauge,
  GLASS,
  GLASS_RIM,
  LiveClock,
  LiveDot,
  micro,
  Rolling,
  StatTile,
  Swap,
  SwitchOn,
  useToday,
  VolumeChart,
  type DashProps,
} from "./parts";
import { ago, clock, money, type CallRow, type Shift } from "./use-shift";

/** The size the window is drawn at. The scene scales it to fit. */
/** Drawn at one size. The height is what the tablet's screen allows at that width (see `SCREEN` in the scene). */
export const WIDE = { w: 1184, h: 830 };
/** Every row in Recent calls is this tall, so the callouts know where rows are. */
export const ROW = 52;

const settle = [0.16, 1, 0.3, 1] as const;

const nav: { label: string; Icon: LucideIcon }[] = [
  { label: "Overview", Icon: LayoutDashboard },
  { label: "Feed", Icon: Inbox },
  { label: "Calls", Icon: Phone },
  { label: "Analytics", Icon: BarChart3 },
  { label: "Orders", Icon: ShoppingBag },
  { label: "Reservations", Icon: CalendarDays },
  { label: "Live", Icon: Activity },
  { label: "Settings", Icon: Settings },
  { label: "Security", Icon: ShieldCheck },
];

/**
 * The dashboard's Overview, as the product draws it: the sidebar, four stat
 * tiles, call volume and recent calls on the left, the controls on the
 * right. Laid out at a fixed size with sample data; elements the callouts
 * point at carry a `data-pin`.
 */
export function WideDashboard({ shift, play, running, still, org }: DashProps) {
  const today = useToday();
  const live = Boolean(shift.rows[0]?.live);
  const share = (part: number) => Math.round((part / shift.calls) * 100);

  return (
    <div
      style={{ ...dashTokens, background: CANVAS, width: WIDE.w, height: WIDE.h }}
      className="flex select-none text-left text-[14px] leading-normal tracking-[-0.01em] text-(--d-ink)"
    >
      <Sidebar org={org} live={live} />

      <div className="flex min-w-0 flex-1 flex-col">
        <header
          style={{ background: GLASS }}
          className="flex h-14 shrink-0 items-center justify-between border-b border-white/65 px-6 shadow-[0_1px_0_rgba(16,18,24,0.05)]"
        >
          <p className="text-[21px] font-semibold leading-7 tracking-[-0.025em]">Overview</p>
          <div className="flex w-[220px] items-center gap-2 rounded-full border border-(--d-line) bg-white/70 px-3.5 py-2 text-[13px] text-(--d-mute)">
            <Search aria-hidden className="size-4 shrink-0" strokeWidth={1.5} />
            <span className="flex-1">Search calls…</span>
            <span className="rounded-md border border-(--d-line) bg-(--d-soft) px-1.5 py-0.5 text-[11px] font-medium">
              ⌘K
            </span>
          </div>
        </header>

        {/* The page runs on below; here it fades out at the foot of the window. */}
        <div
          className="min-h-0 flex-1 overflow-hidden px-6 pt-4"
          style={{
            maskImage: "linear-gradient(#000 calc(100% - 26px), transparent)",
            WebkitMaskImage: "linear-gradient(#000 calc(100% - 26px), transparent)",
          }}
        >
          <div className="flex items-center gap-3">
            <div
              style={{ background: GLASS, boxShadow: GLASS_RIM }}
              className="flex rounded-full border border-white/65 p-1"
            >
              {["Today", "Yesterday", "7 days", "30 days"].map((period, i) => (
                <span
                  key={period}
                  className={cn(
                    "flex h-9 items-center rounded-full px-3.5 text-[14px] font-medium",
                    i === 0
                      ? "bg-white shadow-[0_1px_2px_rgba(16,18,24,0.1),0_0_0_1px_rgba(16,18,24,0.05)]"
                      : "text-(--d-ink-2)",
                  )}
                >
                  {period}
                </span>
              ))}
            </div>
            <p className="text-[13px] font-medium tabular-nums text-(--d-ink-2)">{today}</p>
          </div>

          <div className="mt-4 grid grid-cols-4 gap-3.5">
            <StatTile label="Total calls" change="+12%" context="Compared with last week">
              <Rolling value={shift.calls} play={play} still={still} />
            </StatTile>
            <StatTile
              pin="orders"
              label="Orders placed"
              change="+8%"
              context={`${((shift.orders / shift.calls) * 100).toFixed(1)}% of calls`}
            >
              <Rolling value={shift.orders} play={play} still={still} />
            </StatTile>
            <StatTile pin="earns" label="Revenue generated" change="+15%" context="Compared with last week">
              <Rolling value={shift.revenue} decimals={2} prefix="$" play={play} still={still} />
            </StatTile>
            <StatTile label="Customer sentiment" change="+2%" context="positive resolutions">
              <Rolling value={97} suffix="%" play={play} still={still} />
            </StatTile>
          </div>

          <div className="mt-3.5 grid grid-cols-[606px_300px] items-start gap-3.5">
            <div className="grid gap-3.5">
              <section data-pin="rings" className={cn(card, "px-6 pb-4 pt-5")}>
                <CardHeader title="Call volume" description="Calls per hour" className="mb-2.5" />
                <VolumeChart hour={shift.hour} play={play} still={still} width={510} height={104} />
              </section>

              <section data-pin="calls" className={card}>
                <div className="px-6 pt-[18px]">
                  <CardHeader title="Recent calls" className="mb-2.5" />
                </div>
                <div className={cn(rowGrid, micro, "border-b border-(--d-line) px-6 py-2.5")}>
                  <span>Caller</span>
                  <span>Time</span>
                  <span>Duration</span>
                  <span>Outcome</span>
                  <span className="whitespace-nowrap text-right">Order value</span>
                </div>
                <div data-pin="rows">
                  <AnimatePresence initial={false}>
                    {shift.rows.map((row) => (
                      <motion.div
                        key={row.id}
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: ROW, opacity: 1 }}
                        transition={{ duration: 0.55, ease: settle }}
                        className="overflow-hidden border-b border-(--d-line-soft)"
                      >
                        <Call row={row} running={running} still={still} />
                      </motion.div>
                    ))}
                  </AnimatePresence>
                </div>
              </section>
            </div>

            <div className="grid gap-3.5">
              <Controls shift={shift} />
              <WhatsOn events={shift.events} />
              <section className={cn(card, "px-6 pb-6 pt-[22px]")}>
                <CardHeader title="Service health" description="Share of calls, today" />
                <div className="grid grid-cols-2 gap-3">
                  <Gauge
                    value={share(shift.orders)}
                    label="Order conversion rate"
                    detail={`${shift.orders} of ${shift.calls} calls`}
                    play={play}
                    still={still}
                  />
                  <Gauge
                    value={share(shift.handled)}
                    label="Handled without transfer"
                    detail={`${shift.handled} of ${shift.calls} calls`}
                    play={play}
                    still={still}
                  />
                </div>
              </section>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function CardHeader({
  title,
  description,
  className,
}: {
  title: string;
  description?: string;
  className?: string;
}) {
  return (
    <div className={cn("mb-3.5", className)}>
      <p className="text-[15px] font-semibold leading-tight tracking-[-0.022em]">{title}</p>
      {description && <p className="mt-1 text-[13px] text-(--d-ink-2)">{description}</p>}
    </div>
  );
}

/* ------------------------------ sidebar ------------------------------ */

const Sidebar = memo(function Sidebar({ org, live }: { org: string; live: boolean }) {
  return (
    <aside
      style={{ background: GLASS }}
      className="flex w-[216px] shrink-0 flex-col border-r border-white/65 shadow-[1px_0_0_rgba(16,18,24,0.05)]"
    >
      <div className="flex h-14 items-center pl-5">
        <Image
          src="/brand/dashboard-wordmark.png"
          alt=""
          width={1780}
          height={288}
          className="h-auto w-[150px]"
        />
      </div>

      <div className="px-3">
        <div
          style={{ background: GLASS, boxShadow: GLASS_RIM }}
          className="flex items-center gap-3 rounded-[14px] border border-white/65 px-2.5 py-2"
        >
          <span className="flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-(--d-soft)">
            <MapPin aria-hidden className="size-[18px]" strokeWidth={1.5} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[14px] font-semibold leading-5">King Street</span>
            <span className="block truncate text-[12px] leading-4 text-(--d-mute)">{org}</span>
          </span>
          <ChevronsUpDown aria-hidden className="size-4 shrink-0 text-(--d-mute)" strokeWidth={1.5} />
        </div>
      </div>

      <div className="mt-5 flex-1 space-y-0.5 px-3">
        {nav.map(({ label, Icon }, i) => (
          <div
            key={label}
            className={cn(
              "flex items-center gap-3 rounded-[10px] px-3 py-2 text-[14px] font-medium",
              i === 0 ? "bg-(--d-ink)/[0.07]" : "text-(--d-ink-2)",
            )}
          >
            <Icon
              aria-hidden
              className={cn("size-[18px] shrink-0", i > 0 && "text-(--d-mute)")}
              strokeWidth={1.5}
            />
            <span>{label}</span>
            {label === "Live" && live && <LiveDot className="ml-auto size-2" />}
          </div>
        ))}
      </div>

      <div className="px-3 pb-4">
        <div className="mb-2 flex items-center gap-2.5 px-3">
          <span className="inline-flex size-2 rounded-full bg-(--d-good)" />
          <span className="text-[12px] text-(--d-ink-2)">Agent active</span>
        </div>
        <div className="flex items-center gap-3 px-2 py-2">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-(--d-ink) text-[12px] font-semibold text-white">
            MC
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[14px] font-medium">Maya Chen</span>
            <span className="block text-[12px] text-(--d-mute)">Owner</span>
          </span>
          <MoreHorizontal aria-hidden className="size-4 text-(--d-mute)" strokeWidth={1.5} />
        </div>
      </div>
    </aside>
  );
});

/* ------------------------------ recent calls ------------------------------ */

const rowGrid = "grid grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_60px_80px_88px] items-center gap-x-3";

/** One call: live while it is on, then who it was, how long, how it ended and what it was worth. */
function Call({ row, running, still }: { row: CallRow; running: boolean; still: boolean }) {
  const named = !row.live && row.name;
  return (
    <div style={{ height: ROW }} className={cn(rowGrid, "px-6")}>
      <Swap id={row.live ? "live" : "done"} className="block min-w-0">
        {named ? (
          <>
            <span className="block truncate font-semibold leading-5">{row.name}</span>
            <span className="block truncate text-[13px] leading-[18px] tabular-nums text-(--d-ink-2)">
              {row.phone}
            </span>
          </>
        ) : (
          <span className="block truncate font-medium tabular-nums">{row.phone}</span>
        )}
      </Swap>
      <span className="truncate text-(--d-ink-2)">
        {row.live ? (
          <span className="font-semibold text-(--d-good-deep)">Live now</span>
        ) : (
          ago(row.minutesAgo)
        )}
      </span>
      <span className="tabular-nums text-(--d-ink-2)">
        {row.live ? (
          <LiveClock seconds={row.duration} running={running} still={still} />
        ) : (
          clock(row.duration)
        )}
      </span>
      <span>
        <Swap id={row.live ? "live" : "done"}>
          <CallBadge row={row} />
        </Swap>
      </span>
      <span className="text-right tabular-nums">
        {!row.live && row.value ? (
          <Swap id="value" className="font-semibold">
            {money(row.value)}
          </Swap>
        ) : (
          <span className="text-(--d-mute)">—</span>
        )}
      </span>
    </div>
  );
}

/* ------------------------------ right rail ------------------------------ */

function Controls({ shift }: { shift: Shift }) {
  return (
    <section data-pin="controls" className={cn(card, "px-6 pb-5 pt-[22px]")}>
      <CardHeader title="Controls" />
      <ControlRow title="Phone handling" line="AI is answering calls">
        <SwitchOn />
      </ControlRow>
      <div className="my-3.5 h-px bg-(--d-line-soft)" />
      <ControlRow title="Order intake" line="Full service — orders enabled">
        <SwitchOn />
      </ControlRow>
      <div className="my-3.5 h-px bg-(--d-line-soft)" />
      <ControlRow title="Prep time" line="Quoted to callers as the wait for pickup">
        {shift.prepChanges > 0 && (
          <motion.span
            key={shift.prepChanges}
            initial={{ opacity: 0, scale: 0.5 }}
            animate={{ opacity: [0, 1, 1, 0], scale: 1 }}
            transition={{ duration: 2.2, times: [0, 0.12, 0.8, 1] }}
            className="absolute -left-5 top-1/2 -mt-[7px]"
          >
            <Check aria-hidden className="size-3.5 text-(--d-good-deep)" strokeWidth={2} />
          </motion.span>
        )}
        <span className="flex h-[34px] w-[100px] items-center justify-between rounded-[10px] border border-(--d-line) bg-white px-2 shadow-[0_1px_2px_rgba(16,18,24,0.04)]">
          <Minus aria-hidden className="size-3.5 text-(--d-ink-2)" strokeWidth={1.5} />
          <span className="text-[13px] font-medium tabular-nums">
            <Swap id={shift.prep}>{shift.prep}</Swap> min
          </span>
          <Plus aria-hidden className="size-3.5 text-(--d-ink-2)" strokeWidth={1.5} />
        </span>
      </ControlRow>
      <p className="mt-4 text-[12px] leading-relaxed text-(--d-mute)">
        <Swap id={shift.prepChanges}>
          {shift.prepChanges > 0
            ? `Prep time set to ${shift.prep} minutes by Maya Chen · just now`
            : "Prep time set to 20 minutes by Maya Chen · 2 hours ago"}
        </Swap>
      </p>
    </section>
  );
}

function ControlRow({ title, line, children }: { title: string; line: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <div className="min-w-0">
        <p className="text-[14px] font-semibold">{title}</p>
        <p className="mt-0.5 text-[13px] leading-snug text-(--d-ink-2)">{line}</p>
      </div>
      <div className="relative flex shrink-0 items-center">{children}</div>
    </div>
  );
}

/** Events the assistant tells callers about. A new one rises into the list. */
function WhatsOn({ events }: { events: Shift["events"] }) {
  return (
    <section className={cn(card, "px-6 pb-2 pt-[22px]")}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[15px] font-semibold leading-tight tracking-[-0.022em]">What’s on</p>
          <p className="mt-1 text-[13px] leading-snug text-(--d-ink-2)">
            Events the assistant tells callers about, from the next call.
          </p>
        </div>
        <span className="flex h-[34px] shrink-0 items-center gap-1.5 rounded-[10px] border border-(--d-line) bg-white px-3 text-[13px] font-medium shadow-[0_1px_2px_rgba(16,18,24,0.04)]">
          <Plus aria-hidden className="size-4" strokeWidth={1.5} />
          Add
        </span>
      </div>
      <div className="mt-3.5 border-t border-(--d-line-soft)">
        <AnimatePresence initial={false}>
          {events.map((event) => (
            <motion.div
              key={event.title}
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              transition={{ duration: 0.55, ease: settle }}
              className="overflow-hidden border-b border-(--d-line-soft) last:border-0"
            >
              <div className="py-3">
                <p className="text-[14px] font-semibold leading-snug">{event.title}</p>
                <p className="mt-0.5 text-[13px] text-(--d-ink-2)">{event.when}</p>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </section>
  );
}
