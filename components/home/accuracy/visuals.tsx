"use client";

import { AnimatePresence, animate, motion, useMotionValue, useTransform } from "motion/react";
import { useEffect, useState, type ReactNode } from "react";
import { PaperBackdrop, paperGlass } from "@/components/ui/paper";
import { springs } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { money, order, type CheckKey } from "./data";

const EASE = [0.16, 1, 0.3, 1] as const;
/** A small label inside a picture. */
const label = "text-[13.5px] text-ink-3";
const LIFTED = "bg-white shadow-[0_1px_2px_rgb(11_11_12/0.06),0_10px_22px_-14px_rgb(11_11_12/0.32)]";

type Scene = { active: boolean; still: boolean };

/** Each check's picture. All four are decoration: the words they illustrate are in the list beside them. */
export const visuals: Record<CheckKey, (props: Scene) => ReactNode> = {
  prices: Prices,
  totals: Totals,
  readback: ReadBack,
  limits: Limits,
};

/** The paper wall every picture stands on. */
function Wall({ children }: { children: ReactNode }) {
  return (
    <div aria-hidden className="relative isolate size-full overflow-hidden rounded-[36px] text-left text-ink">
      <PaperBackdrop />
      <div className="absolute inset-0 grid place-items-center p-5 sm:p-7">{children}</div>
    </div>
  );
}

/**
 * Whether a picture is playing. It starts the moment its check takes focus
 * and resets a little after it loses it, by which time the next picture has
 * covered it.
 */
function usePlaying({ active, still }: Scene) {
  const [playing, setPlaying] = useState(still);
  useEffect(() => {
    if (still) return;
    const timer = window.setTimeout(() => setPlaying(active), active ? 0 : 700);
    return () => window.clearTimeout(timer);
  }, [active, still]);
  return still || playing;
}

/** Something that arrives a moment into its picture. */
const arrive = (playing: boolean, still: boolean, wait: number) => ({
  initial: false as const,
  animate: { opacity: playing ? 1 : 0, y: playing ? 0 : 12 },
  transition: still ? { duration: 0 } : { duration: 0.6, ease: EASE, delay: playing ? wait : 0 },
});

const MENU = [...order.items, { name: "Tiramisu", price: 7.5 }];
const ROW = 56;

/**
 * Prices from your POS. The menu, and under it the line going on the order.
 * Whichever row is picked, the order takes that row as it stands, to the cent.
 */
function Prices(scene: Scene) {
  const playing = usePlaying(scene);
  const [pick, setPick] = useState(0);
  useEffect(() => {
    if (!scene.active || scene.still) return;
    const timer = window.setInterval(() => setPick((p) => (p + 1) % order.items.length), 1700);
    return () => window.clearInterval(timer);
  }, [scene.active, scene.still]);
  const picked = MENU[pick];

  return (
    <Wall>
      <div className="w-full max-w-[520px]">
        <motion.div {...arrive(playing, scene.still, 0.1)} className={cn(paperGlass, "rounded-[26px] p-4")}>
          <div className="flex items-baseline justify-between px-2 pt-1">
            <span className="text-[17px] font-semibold">Your menu</span>
            <span className={label}>From your POS</span>
          </div>
          <div className="relative mt-3">
            <motion.div
              initial={false}
              animate={{ y: pick * ROW }}
              transition={scene.still ? { duration: 0 } : springs.slide}
              style={{ height: ROW }}
              className={cn(LIFTED, "absolute inset-x-0 top-0 rounded-[14px]")}
            />
            {MENU.map((item, i) => (
              <div
                key={item.name}
                style={{ height: ROW }}
                className={cn(
                  "relative flex items-center justify-between px-3.5 text-[17px] transition-colors duration-300",
                  i === pick ? "text-ink" : "text-ink-2",
                )}
              >
                <span>{item.name}</span>
                <span className="tabular-nums">{money(item.price)}</span>
              </div>
            ))}
          </div>
        </motion.div>

        <motion.div
          {...arrive(playing, scene.still, 0.35)}
          className="mt-4 flex items-center justify-between gap-4 rounded-[18px] bg-ink px-5 py-3.5 text-white shadow-[0_18px_34px_-20px_rgb(11_11_12/0.6)]"
        >
          <span className="shrink-0 text-[13px] text-white/60">On the order</span>
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={picked.name}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: scene.still ? 0 : 0.18 }}
              className="truncate text-[17px] font-semibold tabular-nums"
            >
              {picked.name} · {money(picked.price)}
            </motion.span>
          </AnimatePresence>
        </motion.div>
      </div>
    </Wall>
  );
}

/** Totals in code. The sum, set out, and the total counting up to what the sum makes. */
function Totals(scene: Scene) {
  const playing = usePlaying(scene);
  const total = useMotionValue(scene.still ? order.total : 0);
  const text = useTransform(total, money);
  useEffect(() => {
    if (scene.still) return;
    if (!playing) {
      total.set(0);
      return;
    }
    const run = animate(total, order.total, { duration: 1.3, ease: EASE, delay: 0.5 });
    return () => run.stop();
  }, [playing, scene.still, total]);
  const rows = [
    ...order.items.map((item) => ({ label: item.name, value: item.price })),
    { label: order.tax.label, value: order.tax.value },
  ];

  return (
    <Wall>
      <motion.div
        {...arrive(playing, scene.still, 0.1)}
        className={cn(paperGlass, "w-full max-w-[520px] rounded-[26px] p-6 sm:p-8")}
      >
        <ul className="space-y-3 text-[17px]">
          {rows.map((row, i) => (
            <motion.li
              key={row.label}
              {...arrive(playing, scene.still, 0.2 + i * 0.09)}
              className={cn(
                "flex items-baseline justify-between gap-4",
                i === rows.length - 1 && "text-ink-2",
              )}
            >
              <span>{row.label}</span>
              <span className="tabular-nums">{row.value.toFixed(2)}</span>
            </motion.li>
          ))}
        </ul>
        <div className="mt-5 flex items-end justify-between gap-4 border-t border-ink/10 pt-5">
          <span className="pb-1.5 text-[15px] font-semibold">Total</span>
          <motion.span className="type-display tabular-nums [font-size:clamp(2.75rem,4.4vw,3.75rem)]">
            {text}
          </motion.span>
        </div>
      </motion.div>
    </Wall>
  );
}

/** Every order read back. The order said back to the caller, the caller's yes, and only then the kitchen. */
function ReadBack(scene: Scene) {
  const playing = usePlaying(scene);
  return (
    <Wall>
      <div className="flex w-full max-w-[520px] flex-col gap-3">
        <motion.div
          {...arrive(playing, scene.still, 0.15)}
          className={cn(paperGlass, "max-w-[88%] self-start rounded-[24px] rounded-bl-[8px] px-5 py-4")}
        >
          <p className={label}>Asterra</p>
          <p className="mt-1.5 text-pretty text-[19px] font-medium leading-snug">
            One large pepperoni, a Caesar salad and garlic bread. That&apos;s {money(order.total)}. Is that
            right?
          </p>
        </motion.div>
        <motion.div
          {...arrive(playing, scene.still, 1.05)}
          className="self-end rounded-[24px] rounded-br-[8px] bg-ink px-5 py-3.5 text-white shadow-[0_18px_34px_-20px_rgb(11_11_12/0.6)]"
        >
          <p className="text-[19px] font-medium leading-snug">Yes, that&apos;s right.</p>
        </motion.div>
        <motion.div
          {...arrive(playing, scene.still, 1.8)}
          className="mt-3 flex items-center gap-2 self-center text-[14px] font-medium text-ink-2"
        >
          <svg
            viewBox="0 0 12 12"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.8}
            strokeLinecap="round"
            strokeLinejoin="round"
            className="size-3.5 text-ink"
          >
            <path d="M2.6 6.4 5 8.7 9.4 3.6" />
          </svg>
          Sent to the kitchen
        </motion.div>
      </div>
    </Wall>
  );
}

const RULES = [
  { label: "Orders over", value: "$250" },
  { label: "Parties over", value: "12 guests" },
];
/** The rule the call in the picture runs into. */
const HIT = 1;

/** Limits you set. The owner's rules, and a call that runs into one of them and goes to a person. */
function Limits(scene: Scene) {
  const playing = usePlaying(scene);
  const [hit, setHit] = useState(scene.still);
  useEffect(() => {
    if (scene.still) return;
    const timer = window.setTimeout(() => setHit(playing), playing ? 1000 : 0);
    return () => window.clearTimeout(timer);
  }, [playing, scene.still]);

  return (
    <Wall>
      <div className="w-full max-w-[520px]">
        <motion.div {...arrive(playing, scene.still, 0.1)} className={cn(paperGlass, "rounded-[26px] p-4")}>
          <div className="flex items-baseline justify-between px-2 pt-1">
            <span className="text-[17px] font-semibold">Goes to staff</span>
            <span className={label}>Your rules</span>
          </div>
          <ul className="mt-3">
            {RULES.map((rule, i) => (
              <li
                key={rule.label}
                style={{ height: ROW }}
                className={cn(
                  "flex items-center justify-between rounded-[14px] px-3.5 text-[17px] transition-[background-color,box-shadow,color] duration-500",
                  hit && i === HIT ? cn(LIFTED, "text-ink") : "text-ink-2",
                )}
              >
                <span>{rule.label}</span>
                <span className="font-medium tabular-nums text-ink">{rule.value}</span>
              </li>
            ))}
            <li style={{ height: ROW }} className="flex items-center px-3.5 text-[17px] text-ink-3">
              + Add a rule
            </li>
          </ul>
        </motion.div>

        <motion.div
          {...arrive(playing, scene.still, 0.55)}
          className={cn(LIFTED, "mt-4 flex items-center justify-between gap-4 rounded-[18px] px-5 py-3.5")}
        >
          <div>
            <p className="text-[17px] font-semibold leading-tight">Party of 20</p>
            <p className="mt-0.5 text-[13px] text-ink-2">Saturday, 7:00 pm</p>
          </div>
          <motion.span
            initial={false}
            animate={{ opacity: hit ? 1 : 0, scale: hit ? 1 : 0.92 }}
            transition={scene.still ? { duration: 0 } : springs.hover}
            className="shrink-0 rounded-[10px] bg-ink px-3 py-1.5 text-[13px] font-medium text-white"
          >
            Passed to staff
          </motion.span>
        </motion.div>
      </div>
    </Wall>
  );
}
