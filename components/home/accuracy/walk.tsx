"use client";

import {
  motion,
  useInView,
  useMotionValueEvent,
  useSpring,
  useTransform,
  type MotionValue,
} from "motion/react";
import { useCallback, useRef, useState, type ReactNode } from "react";
import { holding, media, useProgress } from "@/lib/held-scroll";
import { easeInOut, scrollToY } from "@/lib/scroll";
import { useReducedMotion } from "@/lib/use-reduced-motion";
import { checks, type Check } from "./data";
import { visuals } from "./visuals";

const LAST = checks.length - 1;
/** How far you scroll with the section held, in screen heights. */
const HELD = 2.3;
/**
 * The held scroll, measured in hand-overs: a short rest on the first check,
 * one hand-over to each check after it, and a rest on the last before the
 * section lets go.
 */
const REST = { first: 0.14, last: 0.26 };
const SPAN = REST.first + LAST + REST.last;
/** Which check has the focus at a point in the held scroll, as a number: 1.5 is half way from the second to the third. */
const focusAt = (progress: number) => Math.min(LAST, Math.max(0, progress * SPAN - REST.first));
/** Where in the held scroll a check sits at rest. */
const placeOf = (step: number) => (step + REST.first + (step === LAST ? REST.last / 2 : 0)) / SPAN;

const smooth = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
/**
 * How far a hand-over has gone, 0 to 1, from how far the scroll is through
 * it. Eased at both ends and flat for a moment at each, so a picture leaves
 * and lands softly however evenly the wheel turns.
 */
const hand = (x: number) => smooth((x - 0.1) / 0.8);
/** How much of the focus a check has, 0 to 1. */
const share = (focus: number, index: number) =>
  focus >= index ? 1 - hand(focus - index) : hand(focus - index + 1);

/** Whether there is room to hold the heading, a picture and the list on one screen. */
const useRoomy = media("(min-width: 1024px) and (min-height: 680px)", true);

/**
 * The four checks and their pictures. With room, the section holds for a
 * little over two screens of scrolling, and everything in it follows the
 * scroll directly, with nothing that waits and then jumps: the focus slides
 * down the list on the right, each title darkening and its line opening as
 * the one above closes, while on the left that check's picture rises from
 * below and settles over the one before, which draws back and fades under
 * it. A title can also be pressed to glide to it.
 *
 * Without room (a phone, a short window) or with reduced motion, nothing
 * holds: each check is set out with its picture, one after another.
 */
export function Walk({ children }: { children: ReactNode }) {
  const still = !!useReducedMotion();
  return (
    <Held key={still ? "still" : "moving"} still={still}>
      {children}
    </Held>
  );
}

function Held({ children, still }: { children: ReactNode; still: boolean }) {
  const track = useRef<HTMLDivElement | null>(null);
  const walk = useRoomy() && !still;
  // Smoothed a little, so the steps of a mouse wheel do not show.
  const progress = useSpring(useProgress(track, holding), { stiffness: 210, damping: 34, mass: 0.6 });
  const focus = useTransform(progress, focusAt);
  // The check nearest the focus: its picture is the one that plays.
  const [step, setStep] = useState(0);
  useMotionValueEvent(focus, "change", (f) => setStep(Math.round(f)));

  const go = useCallback(
    (to: number) => {
      const el = track.current;
      if (!el) return;
      scrollToY(
        () =>
          el.getBoundingClientRect().top +
          window.scrollY +
          placeOf(to) * (el.offsetHeight - window.innerHeight),
        // A little longer the further it has to go, never long.
        { duration: 0.42 + 0.1 * Math.abs(to - focus.get()), ease: easeInOut },
      );
    },
    [focus],
  );

  if (!walk) {
    return (
      <div className="container-site py-24 lg:py-36">
        {children}
        <ol className="mt-12 grid gap-14 lg:mt-16 lg:grid-cols-2 lg:gap-x-10">
          {checks.map((check) => (
            <Set key={check.key} check={check} still={still} />
          ))}
        </ol>
      </div>
    );
  }

  return (
    <div ref={track} style={{ height: `calc(100svh + ${HELD * 100}vh)` }} className="relative">
      <div className="sticky top-0 flex h-svh items-center overflow-hidden pb-10 pt-[6.5rem]">
        <div className="container-site flex h-full max-h-[540px] items-center justify-center gap-14 xl:gap-24">
          {/* The pictures, stacked in one place. */}
          <div className="relative aspect-[9/10] h-full shrink-0">
            {checks.map((check, i) => {
              const Picture = visuals[check.key];
              return (
                <Card key={check.key} index={i} focus={focus}>
                  <Picture active={step === i} still={false} />
                </Card>
              );
            })}
          </div>

          {/* The heading, and the checks under it in its own alignment. Only as wide as its words, so the pair sits in the middle of the page. */}
          <div className="min-w-0">
            {children}
            <ol className="relative mt-9 before:absolute before:inset-y-0 before:left-0 before:w-0.5 before:rounded-[1px] before:bg-ink/[0.08] xl:mt-11">
              {checks.map((check, i) => (
                <Item key={check.key} check={check} index={i} focus={focus} current={step === i} go={go} />
              ))}
            </ol>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * One picture in the stack. It waits below the foot of the screen, rises
 * into place as the focus comes to its check, and when the next one rises
 * over it, draws back a little and fades.
 */
function Card({
  index,
  focus,
  children,
}: {
  index: number;
  focus: MotionValue<number>;
  children: ReactNode;
}) {
  const y = useTransform(focus, (f) =>
    index === 0 ? "0%" : `calc(${(1 - hand(f - index + 1)).toFixed(4)} * (56vh + 50%))`,
  );
  const covered = useTransform(focus, (f) => (index === LAST ? 0 : hand(f - index)));
  const scale = useTransform(covered, (c) => 1 - 0.07 * c);
  const opacity = useTransform(covered, (c) => 1 - c);
  return (
    <motion.div style={{ y, scale, opacity, zIndex: index }} className="absolute inset-0">
      {children}
    </motion.div>
  );
}

/**
 * One check in the list. Its title is grey until the focus reaches it, and
 * its line opens under it by exactly as much as the focus it has, so one
 * line closes at the rate the next opens and the list keeps its height.
 * All four lines stay in the page for a screen reader.
 */
function Item({
  check,
  index,
  focus,
  current,
  go,
}: {
  check: Check;
  index: number;
  focus: MotionValue<number>;
  current: boolean;
  go: (to: number) => void;
}) {
  const has = useTransform(focus, (f) => share(f, index));
  const color = useTransform(has, (h) => `rgb(11 11 12 / ${(0.34 + 0.66 * h).toFixed(3)})`);
  // Leaving, the mark shrinks towards the check below; arriving, it grows from the one above.
  const side = useTransform(focus, (f) => (f >= index ? 1 : 0));
  // A grid row of a fraction: the line opens by that share of its own height, whatever it wraps to.
  const rows = useTransform(has, (h) => `${h.toFixed(4)}fr`);
  // The words come in over the second half of the opening and are gone by the first half of the closing.
  const opacity = useTransform(has, (h) => smooth((h - 0.45) / 0.55));

  return (
    <li className="relative py-2.5 pl-6">
      {/* The mark on the rail beside the check with the focus: it runs out of the foot of one check and into the top of the next. */}
      <motion.span
        aria-hidden
        style={{ scaleY: has, originY: side }}
        className="absolute inset-y-0 left-0 w-0.5 rounded-[1px] bg-ink"
      />
      <h3 className="font-semibold leading-tight tracking-[-0.015em] [font-size:clamp(1.25rem,1.85vw,1.625rem)]">
        <motion.button
          type="button"
          aria-current={current ? "step" : undefined}
          onClick={() => go(index)}
          style={{ color }}
          className="cursor-pointer rounded-[8px] text-left outline-none focus-visible:ring-2 focus-visible:ring-ink/40 focus-visible:ring-offset-4"
        >
          {check.title}
        </motion.button>
      </h3>
      <motion.div style={{ gridTemplateRows: rows, opacity }} className="grid">
        <p className="min-h-0 max-w-[33ch] overflow-hidden text-pretty text-[16.5px] leading-relaxed text-ink-2 xl:text-[17px]">
          <span className="block pt-1.5">{check.line}</span>
        </p>
      </motion.div>
    </li>
  );
}

/** One check set out on its own, where nothing holds: its picture, then its words. */
function Set({ check, still }: { check: Check; still: boolean }) {
  const ref = useRef<HTMLLIElement | null>(null);
  const seen = useInView(ref, { amount: 0.5 });
  const Picture = visuals[check.key];
  return (
    <li ref={ref}>
      <div className="h-[380px] sm:h-[420px]">
        <Picture active={seen} still={still} />
      </div>
      <h3 className="mt-6 text-[22px] font-semibold leading-tight tracking-[-0.015em] sm:text-[24px]">
        {check.title}
      </h3>
      <p className="mt-2 max-w-[38ch] text-pretty text-[16.5px] leading-relaxed text-ink-2">{check.line}</p>
    </li>
  );
}
