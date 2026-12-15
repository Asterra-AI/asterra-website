"use client";

import { Check, Phone, type LucideIcon } from "lucide-react";
import { motion, useTransform, type MotionValue } from "motion/react";
import { cn } from "@/lib/utils";

export type Moment = {
  key: string;
  /** Scrubbed: where along the hero's scroll it arrives, and where it starts to leave. */
  arrives: number;
  leaves: number;
  /** Played: how many seconds into the clip it arrives, and when it goes. */
  at: number;
  until: number;
  /** Where it hangs in the room. */
  place: string;
  /** Degrees it is turned about its upright axis: positive faces right. */
  turn: number;
  /** Sideways travel in pixels as it comes in. */
  drift: number;
  Icon: LucideIcon;
  title: string;
  detail: string;
};

/** What happens on the phone while the kitchen is frozen mid-rush. */
export const moments: Moment[] = [
  {
    key: "call",
    arrives: 0.2,
    leaves: 0.47,
    at: 1.4,
    until: 5.2,
    place: "left-[6%] top-[9%] sm:left-[11%] sm:top-[26%]",
    turn: 30,
    drift: 90,
    Icon: Phone,
    title: "Call answered",
    detail: "0:02",
  },
  {
    key: "order",
    arrives: 0.33,
    leaves: 0.6,
    at: 3.6,
    until: 7.4,
    place: "right-[6%] top-[36%] sm:right-[10%] sm:top-[20%]",
    turn: -30,
    drift: -90,
    Icon: Check,
    title: "Order taken",
    detail: "Pickup at 6:45",
  },
  {
    key: "table",
    arrives: 0.46,
    leaves: 0.7,
    at: 5.8,
    until: 9.2,
    place: "left-[6%] top-[63%] sm:left-[15%] sm:top-[52%]",
    turn: 26,
    drift: 80,
    Icon: Check,
    title: "Table booked",
    detail: "Sat 7:00 pm · 4 guests",
  },
];

/** How much of the scroll a pane takes to arrive, and to leave. */
const ARRIVAL = 0.09;
const DEPARTURE = 0.08;

export const paneGlass =
  "glass-dark flex w-max max-w-[82vw] items-center gap-3.5 rounded-[22px] bg-[linear-gradient(180deg,rgb(255_255_255/0.2),rgb(255_255_255/0.07))] py-3.5 pl-3.5 pr-6 text-white will-change-transform sm:gap-5 sm:rounded-[26px] sm:py-5 sm:pl-5 sm:pr-9";

/** What a pane says. The glass it sits in belongs to whoever moves it. */
export function PaneBody({ moment }: { moment: Moment }) {
  const { Icon } = moment;
  return (
    <>
      <span className="flex size-10 shrink-0 items-center justify-center rounded-[14px] bg-white/[0.18] sm:size-14 sm:rounded-[18px]">
        <Icon className="size-[18px] sm:size-6" strokeWidth={2.25} />
      </span>
      <span>
        <span className="block text-[16px] font-semibold leading-tight tracking-[-0.01em] sm:text-[23px]">
          {moment.title}
        </span>
        <span className="mt-0.5 block text-[13.5px] tabular-nums text-white/80 sm:text-[17px]">
          {moment.detail}
        </span>
      </span>
    </>
  );
}

/**
 * The hero's second act, scrubbed. Once the headline has lifted away and the
 * camera is moving through the frozen kitchen, three panes of glass hang in
 * the room. Each comes up out of the depth of the shot in its turn, turned as
 * if it were standing in the space, stays up long enough to read while it
 * keeps drifting toward the viewer and swinging round with the camera, and
 * then goes past. They overlap: as one is leaving the next is already up, so
 * there are usually two in the room and never a still picture.
 */
export function HeroScene({ progress }: { progress: MotionValue<number> }) {
  return (
    <div className="pointer-events-none absolute inset-0">
      <p className="sr-only">Call answered. Order taken. Table booked.</p>
      <div aria-hidden>
        {moments.map((moment) => (
          <Pane key={moment.key} moment={moment} progress={progress} />
        ))}
      </div>
    </div>
  );
}

function Pane({ moment, progress }: { moment: Moment; progress: MotionValue<number> }) {
  // Arrive, hold, leave.
  const stops = [moment.arrives, moment.arrives + ARRIVAL, moment.leaves, moment.leaves + DEPARTURE];
  const opacity = useTransform(progress, stops, [0, 1, 1, 0]);
  // Out of the depth of the shot; then it keeps coming, slowly, the whole time it is up; then past.
  const z = useTransform(progress, stops, [-300, 0, 110, 240]);
  const x = useTransform(progress, stops, [moment.drift, 0, -moment.drift * 0.55, -moment.drift * 0.9]);
  const y = useTransform(progress, stops, [30, 0, -22, -40]);
  // It swings toward the viewer as it comes in, and a touch more as the camera moves on.
  const rotateY = useTransform(progress, stops, [
    moment.turn * 1.35,
    moment.turn * 0.6,
    moment.turn * 0.22,
    moment.turn * 0.05,
  ]);

  return (
    <div className={cn("absolute", moment.place)}>
      {/* Glass, opacity and the 3D move all on one element: a faded parent would stop the glass seeing the video. */}
      <motion.div
        style={{ opacity, x, y, z, rotateY, rotateX: 5, transformPerspective: 760 }}
        className={paneGlass}
      >
        <PaneBody moment={moment} />
      </motion.div>
    </div>
  );
}
