"use client";

import { useEffect, useReducer } from "react";

/**
 * A dinner shift at a sample restaurant, as the dashboard would show it.
 * Every number here is invented: no client's data is used anywhere.
 */

export type Outcome = "order" | "info_only" | "transfer";

export type CallRow = {
  id: number;
  name?: string;
  phone: string;
  outcome: Outcome;
  /** Seconds the call lasted, or will have lasted once it ends. */
  duration: number;
  value?: number;
  minutesAgo: number;
  live?: boolean;
};

export type DashEvent = { title: string; when: string };

/**
 * The callouts, in the order the copy gives them. The copy has five: its
 * first two, "Live calls" and "Every call", are both about Recent calls and
 * are told here as one.
 */
export const callouts = [
  {
    key: "calls",
    title: "Every call",
    words: "Live, then the recording, transcript and summary.",
  },
  { key: "earns", title: "What it earns", words: "Orders, revenue and top items." },
  { key: "rings", title: "When it rings", words: "Peak hours, by day." },
  { key: "controls", title: "Your controls", words: "Pause orders, set prep time, add tonight's event." },
] as const;

export type Beat = (typeof callouts)[number]["key"];
/** The parts of the dashboard that move as the shift goes on. */
type Moved = "live" | "every" | "earns" | "rings" | "controls";

/** Calls per hour so far today. The last hour is the one still filling up. */
export const hours = {
  labels: ["10AM", "11AM", "12PM", "1PM", "2PM", "3PM", "4PM", "5PM", "6PM", "7PM"],
  total: [2, 6, 13, 12, 7, 4, 6, 11, 15, 10],
  order: [0, 2, 5, 5, 2, 1, 2, 4, 6, 4],
  info: [2, 3, 6, 5, 4, 2, 3, 5, 7, 4],
  /** Top of the value axis. */
  max: 20,
};

const earlier: CallRow[] = [
  {
    id: 1,
    name: "Priya Nair",
    phone: "(416) 555-0143",
    outcome: "order",
    duration: 132,
    value: 38.4,
    minutesAgo: 3,
  },
  { id: 2, phone: "(905) 555-0178", outcome: "info_only", duration: 48, minutesAgo: 9 },
  {
    id: 3,
    name: "Daniel Okoye",
    phone: "(647) 555-0121",
    outcome: "order",
    duration: 185,
    value: 64.15,
    minutesAgo: 14,
  },
  { id: 4, phone: "(416) 555-0166", outcome: "transfer", duration: 70, minutesAgo: 21 },
];

/** The calls that come in while you watch, in turn. */
const incoming: Omit<CallRow, "id" | "minutesAgo" | "live">[] = [
  { name: "Sofia Marin", phone: "(647) 555-0119", outcome: "order", duration: 108, value: 42.8 },
  { phone: "(905) 555-0152", outcome: "info_only", duration: 47 },
  { name: "Hannah Lee", phone: "(416) 555-0188", outcome: "order", duration: 131, value: 27.95 },
  { name: "Marcus Bell", phone: "(289) 555-0107", outcome: "order", duration: 164, value: 53.1 },
  { phone: "(647) 555-0134", outcome: "info_only", duration: 62 },
];

const tonight: DashEvent = { title: "Live jazz tonight", when: "Today · 8:00 p.m." };

export type Shift = {
  calls: number;
  orders: number;
  revenue: number;
  /** Calls finished without a hand-off to staff. */
  handled: number;
  rows: CallRow[];
  hour: { total: number; order: number; info: number };
  prep: number;
  /** How many times the prep time has been changed while watching. */
  prepChanges: number;
  events: DashEvent[];
  turn: number;
  nextId: number;
  /** How many times each part of the dashboard has moved. */
  beats: Record<Moved, number>;
};

const last = <T>(list: T[]) => list[list.length - 1];

/** The picture opens with a call already on, so the first thing seen is the phone at work. */
function opening(): Shift {
  const shift: Shift = {
    calls: 86,
    orders: 31,
    revenue: 1184.2,
    handled: 70,
    rows: earlier,
    hour: { total: last(hours.total), order: last(hours.order), info: last(hours.info) },
    prep: 20,
    prepChanges: 0,
    events: [{ title: "Trivia night", when: "Thursday · 7:00 p.m." }],
    turn: 0,
    nextId: 10,
    beats: { live: 0, every: 0, earns: 0, rings: 0, controls: 0 },
  };
  return reduce(shift, "arrive");
}

type Action = "arrive" | "end" | "after";

function reduce(s: Shift, action: Action): Shift {
  const first = s.rows[0];
  if (action === "arrive") {
    if (first?.live) return s;
    const call = incoming[s.turn % incoming.length];
    const row: CallRow = { ...call, id: s.nextId, minutesAgo: 0, live: true };
    return {
      ...s,
      calls: s.calls + 1,
      rows: [row, ...s.rows.map((r) => ({ ...r, minutesAgo: r.minutesAgo + 1 }))].slice(0, 5),
      hour: { ...s.hour, total: Math.min(hours.max, s.hour.total + 1) },
      nextId: s.nextId + 1,
      beats: { ...s.beats, live: s.beats.live + 1, rings: s.beats.rings + 1 },
    };
  }
  if (action === "end") {
    if (!first?.live) return s;
    const order = first.outcome === "order";
    return {
      ...s,
      orders: s.orders + (order ? 1 : 0),
      revenue: s.revenue + (order ? (first.value ?? 0) : 0),
      handled: s.handled + (first.outcome === "transfer" ? 0 : 1),
      rows: [{ ...first, live: false }, ...s.rows.slice(1)],
      hour: {
        ...s.hour,
        order: s.hour.order + (order ? 1 : 0),
        info: s.hour.info + (first.outcome === "info_only" ? 1 : 0),
      },
      beats: {
        ...s.beats,
        every: s.beats.every + 1,
        earns: s.beats.earns + (order ? 1 : 0),
      },
    };
  }
  // Between calls, someone at the restaurant changes something.
  const step = s.turn % 4;
  const next = { ...s, turn: s.turn + 1 };
  const moved = { ...s.beats, controls: s.beats.controls + 1 };
  if (step === 0) return { ...next, prep: 25, prepChanges: s.prepChanges + 1, beats: moved };
  if (step === 2) return { ...next, prep: 20, prepChanges: s.prepChanges + 1, beats: moved };
  if (step === 1 && !s.events.includes(tonight)) {
    return { ...next, events: [tonight, ...s.events], beats: moved };
  }
  return next;
}

/** How long a call stays live on screen, and the quiet between calls. */
export const LIVE_MS = 7000;
const AFTER_MS = 1700;
const GAP_MS = 3600;

/**
 * Runs the shift while `running` is true: a call comes in, ends as an order
 * or a question answered, then something changes at the restaurant, and the
 * next call comes in. It can be stopped and started at any point: a call
 * that was on when it stopped carries on from there.
 */
export function useShift(running: boolean): Shift {
  const [shift, dispatch] = useReducer(reduce, undefined, opening);

  useEffect(() => {
    if (!running) return;
    let timer: ReturnType<typeof setTimeout>;
    const arrive = () => {
      dispatch("arrive");
      timer = setTimeout(end, LIVE_MS);
    };
    const end = () => {
      dispatch("end");
      timer = setTimeout(after, AFTER_MS);
    };
    const after = () => {
      dispatch("after");
      timer = setTimeout(arrive, GAP_MS - AFTER_MS);
    };
    // A call that is already on stays on for a full turn: arriving does nothing while one is live.
    timer = setTimeout(arrive, 1200);
    return () => clearTimeout(timer);
  }, [running]);

  return shift;
}

export const money = (n: number) =>
  `$${n.toLocaleString("en-CA", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export const clock = (seconds: number) => {
  const total = Math.round(seconds);
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
};

export const ago = (minutes: number) => (minutes < 1 ? "Just now" : `${minutes} min ago`);
