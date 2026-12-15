"use client";

import {
  motion,
  useInView,
  useMotionValue,
  useMotionValueEvent,
  useSpring,
  useTransform,
  useVelocity,
} from "motion/react";
import { ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type ReactNode,
} from "react";
import Image from "next/image";
import { GRAIN } from "@/components/ui/paper";
import { holding, media, useProgress } from "@/lib/held-scroll";
import { heroName } from "@/lib/hero-name";
import { scrollToY } from "@/lib/scroll";
import { useReducedMotion } from "@/lib/use-reduced-motion";
import { cn } from "@/lib/utils";
import { DarkGlass } from "../hear-it/stage";
import { PHONE, PhoneDashboard } from "./phone";
import { callouts, useShift, type Beat } from "./use-shift";
import { WIDE, WideDashboard } from "./wide";

/** How far the camera is from the tablet. */
const PERSPECTIVE = 1800;
/** How far back it leans as it arrives, and the little it keeps once it is standing. */
const LEAN = { from: 28, rest: 3 };

/** The tablet the desktop dashboard sits in: the owner's mock, turned on its side. */
const TABLET = { src: "/ipad-landscape.png", w: 800, h: 578 };
/**
 * Where the dashboard goes, as a share of the picture. The screen opens at
 * (31, 31) and is 740 by 517; the dashboard runs 3px under the bezel all
 * round, so no edge of it can show at any size.
 */
const SCREEN: CSSProperties = {
  left: `${(28 / TABLET.w) * 100}%`,
  top: `${(28 / TABLET.h) * 100}%`,
  width: `${(746 / TABLET.w) * 100}%`,
  height: `${(523 / TABLET.h) * 100}%`,
};
const SCREEN_CORNERS = `${(11 / 746) * 100}% / ${(11 / 523) * 100}%`;
/** The tablet's own outline, for what sits behind the picture of it. */
const BODY = "absolute inset-[0.35%] rounded-[5%/6.9%]";

/* ------------------------------ the parts ------------------------------ */

type Box = { x: number; y: number; w: number; h: number };
type Zone = Box & { r: number };
const SPOTS = ["orders", "earns", "rings", "calls", "controls"] as const;
type Spots = Record<(typeof SPOTS)[number], Box>;

/** Where an element sits inside the dashboard, in the dashboard's own pixels. */
const boxWithin = (node: HTMLElement, root: HTMLElement): Box => {
  let x = 0;
  let y = 0;
  for (let el: HTMLElement | null = node; el && el !== root; el = el.offsetParent as HTMLElement | null) {
    x += el.offsetLeft;
    y += el.offsetTop;
  }
  return { x, y, w: node.offsetWidth, h: node.offsetHeight };
};

const findSpots = (root: HTMLElement): Spots | null => {
  const found: Partial<Spots> = {};
  for (const name of SPOTS) {
    const node = root.querySelector<HTMLElement>(`[data-pin="${name}"]`);
    if (!node) return null;
    found[name] = boxWithin(node, root);
  }
  return found as Spots;
};

/** The part of the dashboard each view is about. */
const zonesOf = (s: Spots): Record<Beat, Zone> => ({
  // Recent calls runs on past the foot of the screen, and so does its outline.
  calls: { ...s.calls, h: WIDE.h - s.calls.y + 40, r: 20 },
  earns: { x: s.orders.x, y: s.orders.y, w: s.earns.x + s.earns.w - s.orders.x, h: s.orders.h, r: 20 },
  rings: { ...s.rings, r: 20 },
  controls: { ...s.controls, r: 20 },
});

/* ------------------------------ the walk round it ------------------------------ */

/**
 * On a screen with room for it, the section holds still while you scroll
 * and the tablet is shown four ways, one for each thing the copy says about
 * the dashboard.
 *
 * The scroll does not drag the tablet about. It only says which step you
 * are on: the opening, one of the four views, or the close. Each step is a
 * place the tablet comes to rest and stays for a good stretch of scrolling,
 * so you can tell where the stops are; crossing into the next step, it
 * glides there once, on springs, and settles. The moves are small, and the
 * turns smallest of all: the tablet is a flat picture with no sides to
 * show, so it is never turned far enough for that to tell. Each view tips
 * and places it a little differently, with the part being talked about on
 * the side nearer you.
 */
type View = {
  yaw: number;
  pitch: number;
  /** A tilt of the camera, not of the tablet: the floor tilts with it. */
  roll: number;
  zoom: number;
  /** Which side the words stand on. */
  side: "left" | "right";
  /** The middle of the part it is about, as a share of the tablet's picture. */
  focus: [number, number];
  /** How far down the screen the words stand, in percent. */
  words: number;
};
const VIEWS: Record<Beat, View> = {
  calls: { yaw: 7, pitch: 7.5, roll: -0.4, zoom: 1.03, side: "left", focus: [0.463, 0.81], words: 57 },
  earns: { yaw: -5, pitch: 3.5, roll: 0.3, zoom: 1.05, side: "right", focus: [0.586, 0.277], words: 46 },
  rings: { yaw: 9, pitch: 5, roll: -0.25, zoom: 1.06, side: "left", focus: [0.463, 0.506], words: 52 },
  controls: { yaw: -8, pitch: 6.5, roll: 0.4, zoom: 1.04, side: "right", focus: [0.83, 0.562], words: 51 },
};
/** How far the tablet steps aside for the words, in screen widths. */
const ASIDE = 9;
/** How far towards the middle a view brings its part: 1 leaves it where it is, 0 centres it. */
const PULL = 0.8;
/** The move that takes a view's part towards the middle, as a share of the tablet's size. */
const framing = (view: View, axis: 0 | 1) => (PULL - view.zoom) * (view.focus[axis] - 0.5) * 100;

/** How far you scroll with the section held, in screen heights. */
const HELD = 2.6;
/**
 * The steps, as shares of that scroll: the opening (heading, tablet facing
 * you), then the views in equal stretches, then the close (the tablet facing
 * you again, on its own) before the section lets go.
 */
const OPENING = 0.1;
const CLOSE = 0.9;
/** Which step a point in the scroll falls in: -1 for the opening, then the views, then one past them for the close. */
const stepAt = (p: number) =>
  p < OPENING
    ? -1
    : p >= CLOSE
      ? callouts.length
      : Math.min(callouts.length - 1, Math.floor(((p - OPENING) / (CLOSE - OPENING)) * callouts.length));
/** Where in the held scroll a step sits: the middle of its stretch, so a press lands well inside it. */
const placeOf = (to: number) => OPENING + ((to + 0.5) / callouts.length) * (CLOSE - OPENING);

/**
 * How the tablet gets from one step to the next: each thing about it on a
 * spring of its own, a little differently weighted, so it arrives the way a
 * held object does and not all at once. None of them overshoots.
 */
const WEIGHT = {
  yaw: { stiffness: 64, damping: 17, mass: 1 },
  pitch: { stiffness: 52, damping: 16, mass: 1 },
  roll: { stiffness: 44, damping: 15, mass: 1 },
  zoom: { stiffness: 70, damping: 19, mass: 1 },
  place: { stiffness: 66, damping: 18, mass: 1 },
};
/** Words and outline come in once the tablet is nearly there, and go at once. */
const IN = { duration: 0.55, delay: 0.22, ease: [0.16, 1, 0.3, 1] as const };
const OUT = { duration: 0.2, ease: "easeIn" as const };

/* ------------------------------ what the screen can take ------------------------------ */

/** Whether there is room for the desktop window. The server assumes so; a phone corrects it on arrival. */
const useWide = media("(min-width: 768px)", true);
/** Whether there is room to hold the section and stand words beside the tablet. */
const useRoomy = media("(min-width: 1024px) and (min-height: 600px)", true);

/** From its top reaching the foot of the screen to its top being 42% of the way down. */
const coming = (box: DOMRect, screen: number) => (screen - box.top) / (screen * 0.58);

/** The name on the dashboard: the visitor's own restaurant if they typed it in the hero. */
const useOrg = () => useSyncExternalStore(heroName.subscribe, heroName.get, () => "").trim() || "Chomp Pizza";

export function Scene({ children }: { children: ReactNode }) {
  const still = useReducedMotion();
  // Whether motion is allowed is only known in the browser: start over once it is.
  return (
    <Staged key={still ? "still" : "moving"} still={still}>
      {children}
    </Staged>
  );
}

/**
 * The dashboard, standing in the dark on a tablet (the phone layout stands
 * bare, in a rim of glass). It is the product's own Overview, light as it
 * is in real life, so it is also the light in the room: it glows onto the
 * dark behind it, the floor under it holds its reflection, and the glow
 * swells a little each time a call lands. It arrives leaning back and comes
 * up to face you. All the while the work on it goes on: calls come in, end
 * as orders, and the numbers follow.
 *
 * With room, the section then holds while you scroll and the tablet is
 * shown four ways, a step at a time: see `VIEWS`. It is a real object while it turns. It pivots
 * on its foot, it has an edge, its reflection is its mirror image in the
 * floor and turns with it, light crosses its glass and runs along its frame,
 * and the glow it throws leans the way it faces. It ends facing you again,
 * on its own, and the page moves on.
 *
 * Without room, or with motion turned down, there is no walk: the heading,
 * the tablet, and the work on it.
 */
function Staged({ still, children }: { still: boolean; children: ReactNode }) {
  const track = useRef<HTMLDivElement | null>(null);
  const ref = useRef<HTMLDivElement | null>(null);
  const frame = useRef<HTMLDivElement | null>(null);
  const design = useRef<HTMLDivElement | null>(null);
  const inView = useInView(ref, { amount: 0.2 });
  const seen = useInView(ref, { once: true, amount: 0.3 });
  const wide = useWide();
  const walk = useRoomy() && wide && !still;
  const org = useOrg();
  const running = inView && !still;
  const shift = useShift(running);
  const size = wide ? WIDE : PHONE;
  const play = seen || still;

  // The window is drawn at one size and scaled to the room it has.
  const fit = useMotionValue(1);
  const [zones, setZones] = useState<Record<Beat, Zone> | null>(null);
  useEffect(() => {
    const el = frame.current;
    if (!el) return;
    const measure = () => {
      fit.set(el.clientWidth / size.w);
      const spots = wide && design.current ? findSpots(design.current) : null;
      setZones(spots ? zonesOf(spots) : null);
    };
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    // Text moves a little once the real font is in.
    document.fonts.ready.then(measure);
    return () => observer.disconnect();
  }, [fit, size, wide]);

  // Arriving: it comes up to face you as it rises into view, and light crosses its glass.
  const rise = useSpring(useProgress(ref, coming), { stiffness: 120, damping: 28, mass: 0.7 });
  const lean = useTransform(rise, [0, 1], [still ? 0 : LEAN.from - LEAN.rest, 0]);
  const riseY = useTransform(rise, [0, 1], [still ? 0 : 64, 0]);
  const riseScale = useTransform(rise, [0, 1], [still ? 1 : 0.92, 1]);
  const sheenX = useTransform(rise, [0.2, 1], ["-130%", "330%"]);
  const sheenOpacity = useTransform(rise, [0.2, 0.4, 0.85, 1], [0, 1, 1, 0]);
  const glow = useTransform(rise, [0.1, 1], [still ? 1 : 0, 1]);

  // The walk: the scroll only chooses the step; the tablet goes there on its own springs.
  const [step, setStep] = useState(-1);
  useMotionValueEvent(useProgress(track, holding), "change", (p) => setStep(walk ? stepAt(p) : -1));
  const view = step >= 0 && step < callouts.length ? VIEWS[callouts[step].key] : null;
  // The buttons under the words do the scrolling for you: back before the first
  // stop is the opening, on from the last is the section after this one.
  const go = useCallback((to: number) => {
    const el = track.current;
    if (!el) return;
    scrollToY(
      () => {
        const top = el.getBoundingClientRect().top + window.scrollY;
        if (to < 0) return top;
        if (to >= callouts.length) return top + el.offsetHeight;
        return top + placeOf(to) * (el.offsetHeight - window.innerHeight);
      },
      { duration: 0.7 },
    );
  }, []);
  const yaw = useSpring(0, WEIGHT.yaw);
  const tip = useSpring(LEAN.rest, WEIGHT.pitch);
  const roll = useSpring(0, WEIGHT.roll);
  const zoom = useSpring(1, WEIGHT.zoom);
  // Where it stands: aside for the words (in screen widths), and nudged so its part is nearer the middle (in its own size).
  const aside = useSpring(0, WEIGHT.place);
  const frameX = useSpring(0, WEIGHT.place);
  const frameY = useSpring(0, WEIGHT.place);
  // With the heading gone, the tablet takes the middle of the screen and keeps it.
  const up = useSpring(0, WEIGHT.place);
  useEffect(() => {
    yaw.set(view?.yaw ?? 0);
    tip.set(view?.pitch ?? LEAN.rest);
    roll.set(view?.roll ?? 0);
    zoom.set(view?.zoom ?? 1);
    aside.set(!view ? 0 : view.side === "left" ? ASIDE : -ASIDE);
    frameX.set(view ? framing(view, 0) : 0);
    frameY.set(view ? framing(view, 1) : 0);
    up.set(step >= 0 ? -9 : 0);
  }, [view, step, yaw, tip, roll, zoom, aside, frameX, frameY, up]);

  const pitch = useTransform(() => lean.get() + tip.get());
  // The floor shows it upside down, so its mirror image leans the other way.
  const mirrored = useTransform(pitch, (v) => -v);
  const x = useTransform(() => `calc(${aside.get()}vw + ${frameX.get()}%)`);
  const y = useTransform(() => `calc(${up.get()}vh + ${frameY.get()}% + ${riseY.get()}px)`);
  const scale = useTransform(() => riseScale.get() * zoom.get());

  // Light, as it turns. The glow it throws leans the way it faces; a band of
  // light crosses the glass while it is turning and fades as it slows; another
  // runs along the frame; and the side turned away from you is a shade darker.
  const thrown = useTransform(yaw, (v) => v * 10);
  const glareX = useTransform(yaw, [-10, 10], ["330%", "-130%"]);
  const turning = useVelocity(yaw);
  const glare = useSpring(
    useTransform(turning, (v) => Math.min(0.5, Math.max(0, (Math.abs(v) - 2) / 22))),
    { stiffness: 80, damping: 20 },
  );
  const edgeX = useTransform(yaw, [-10, 10], ["300%", "-100%"]);
  const edge = useTransform(yaw, [-5, -1.5, 1.5, 5], [1, 0, 0, 1]);
  const farLeft = useTransform(yaw, [-10, 0], [0.8, 0]);
  const farRight = useTransform(yaw, [0, 10], [0, 0.8]);

  // Each call that lands, and each that ends, is a little more light in the room.
  const landed = shift.beats.live + shift.beats.every;

  const stage = (
    <div style={{ perspective: PERSPECTIVE }} className="relative">
      <motion.div
        style={{ x, y, scale, rotate: roll, transformStyle: "preserve-3d" }}
        className={cn(
          "relative mx-auto",
          !wide && "max-w-[400px]",
          // With its heading, it should fit on the screen it is on.
          wide && !walk && "max-w-[max(86vh,720px)]",
          // Held, it must also leave room for the words beside it.
          walk && "max-w-[min(56vw,960px,max(480px,calc((100svh-340px)*1.384)))]",
        )}
      >
        {/*
          The light it throws onto the dark round it. This does not turn with it: it
          is on the wall and the floor, so it sits well behind the tablet however
          the tablet is turned. On the wall it leans the way the screen faces.
        */}
        <motion.div
          aria-hidden
          style={{ opacity: glow, z: -260, scale: 1.145 }}
          className="pointer-events-none absolute inset-0"
        >
          <motion.div style={{ x: thrown }} className="absolute inset-0">
            {/* On the wall behind: a wide wash, brightest just above it. */}
            <div className="absolute -inset-x-[34%] -bottom-[24%] -top-[46%] bg-[radial-gradient(50%_50%_at_50%_46%,rgb(228_234_255/0.24),transparent_70%)]" />
            {!still && landed > 1 && (
              <motion.div
                key={landed}
                initial={{ opacity: 0.9 }}
                animate={{ opacity: 0 }}
                transition={{ duration: 2.4, ease: "easeOut" }}
                className="absolute -inset-x-[18%] -inset-y-[22%] bg-[radial-gradient(50%_50%_at_50%_50%,rgb(232_238_255/0.16),transparent_68%)]"
              />
            )}
          </motion.div>
          {/* On the floor under it. */}
          <div className="absolute inset-x-[6%] top-full h-44 -translate-y-1/2 bg-[radial-gradient(50%_50%_at_50%_50%,rgb(255_255_255/0.17),transparent_72%)]" />
        </motion.div>

        {/* What turns: the tablet, and its mirror image in the floor. */}
        <motion.div style={{ rotateY: yaw, transformStyle: "preserve-3d" }} className="relative">
          {/* Where it stands: the dark gathers under its foot, just behind it. */}
          {wide && (
            <div
              aria-hidden
              style={{ transform: "translateZ(-14px)" }}
              className="pointer-events-none absolute inset-x-[4%] top-full h-7 -translate-y-1/2 bg-[radial-gradient(50%_50%_at_50%_50%,rgb(0_0_0/0.85),transparent_72%)]"
            />
          )}
          {/* The tablet stands on its foot and leans from there. */}
          <motion.div
            style={{
              rotateX: pitch,
              transformOrigin: "50% 100%",
              transformStyle: "preserve-3d",
              aspectRatio: wide ? `${TABLET.w} / ${TABLET.h}` : undefined,
            }}
            className="relative"
          >
            {/* Its body behind the glass, so there is an edge to see when it is turned. */}
            {wide &&
              EDGE.map((tone, i) => (
                <div
                  key={i}
                  aria-hidden
                  style={{ transform: `translateZ(${-(i + 1) * 1.6}px)`, background: tone }}
                  className={BODY}
                />
              ))}

            <div className={wide ? "absolute inset-0" : "relative"}>
              {wide ? (
                <div aria-hidden className={cn(BODY, "shadow-[0_70px_120px_-48px_rgb(0_0_0/0.95)]")} />
              ) : (
                // The phone layout has no tablet round it: a rim of smoked glass softens its edge instead.
                <motion.div
                  aria-hidden
                  style={{ opacity: glow }}
                  className="absolute -inset-1.5 rounded-[22px] bg-[linear-gradient(180deg,rgb(255_255_255/0.17),rgb(255_255_255/0.06))] shadow-[inset_0_1px_0_rgb(255_255_255/0.3),inset_0_0_0_1px_rgb(255_255_255/0.09),0_0_44px_rgb(226_232_255/0.2),0_0_150px_rgb(226_232_255/0.14)]"
                />
              )}

              {/* The screen. On the tablet the frame is laid over it. */}
              <div
                ref={frame}
                role="img"
                aria-label="A sample of the Asterra dashboard: today's calls, orders and revenue for one restaurant, updating as calls come in."
                style={
                  wide
                    ? { ...SCREEN, borderRadius: SCREEN_CORNERS }
                    : { aspectRatio: `${size.w} / ${size.h}` }
                }
                className={cn(
                  "overflow-hidden bg-[#f3f5f8]",
                  wide
                    ? "absolute"
                    : "relative rounded-[16px] shadow-[0_60px_110px_-50px_rgb(0_0_0/0.95),0_0_0_1px_rgb(11_11_12/0.25)]",
                )}
              >
                <motion.div
                  ref={design}
                  aria-hidden
                  style={{ scale: fit, width: size.w, height: size.h }}
                  className="absolute left-0 top-0 origin-top-left"
                >
                  {wide ? (
                    <WideDashboard shift={shift} play={play} running={running} still={still} org={org} />
                  ) : (
                    <PhoneDashboard shift={shift} play={play} running={running} still={still} org={org} />
                  )}
                  {/* The part the view is about is picked out while its words are up. */}
                  {walk &&
                    zones &&
                    callouts.map(({ key }, i) => <Outline key={key} zone={zones[key]} active={step === i} />)}
                </motion.div>

                {/* With no frame, the glass needs its own edge: a line of light along the top. */}
                {!wide && (
                  <div
                    aria-hidden
                    className="pointer-events-none absolute inset-0 rounded-[inherit] shadow-[inset_0_1px_0_rgb(255_255_255/0.95),inset_0_0_0_1px_rgb(255_255_255/0.35)]"
                  />
                )}
                {/* The side turned away from you. */}
                {walk && (
                  <>
                    <motion.div
                      aria-hidden
                      style={{ opacity: farLeft }}
                      className="pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,rgb(8_10_18/0.16),transparent_60%)]"
                    />
                    <motion.div
                      aria-hidden
                      style={{ opacity: farRight }}
                      className="pointer-events-none absolute inset-0 bg-[linear-gradient(270deg,rgb(8_10_18/0.16),transparent_60%)]"
                    />
                  </>
                )}
                {/* Light crossing the glass: once as it comes up to face you, and again each time it turns. */}
                {!still && (
                  <motion.div
                    aria-hidden
                    style={{ x: sheenX, opacity: sheenOpacity }}
                    className="pointer-events-none absolute inset-y-0 left-0 w-[34%] -skew-x-12 bg-[linear-gradient(90deg,transparent,rgb(255_255_255/0.55),transparent)]"
                  />
                )}
                {walk && (
                  <motion.div
                    aria-hidden
                    style={{ x: glareX, opacity: glare }}
                    className="pointer-events-none absolute inset-y-0 left-0 w-[34%] -skew-x-12 bg-[linear-gradient(90deg,transparent,rgb(255_255_255/0.5),transparent)]"
                  />
                )}
              </div>

              {wide && <TabletFrame />}
              {/* Light running along the frame as it turns. It shows only where the frame is. */}
              {walk && (
                <div
                  aria-hidden
                  style={FRAME_ONLY}
                  className="pointer-events-none absolute inset-0 overflow-hidden"
                >
                  <motion.div
                    style={{ x: edgeX, opacity: edge }}
                    className="absolute inset-y-0 left-0 w-[34%] bg-[linear-gradient(90deg,transparent,rgb(255_255_255/0.42),transparent)]"
                  />
                </div>
              )}
            </div>
          </motion.div>

          {/*
            The floor under it is polished, not a mirror: it holds the tablet's foot
            the way a dark tabletop holds a lit screen, soft and gone within a hand's
            width. It is the tablet's mirror image, hinged on the same foot.
          */}
          {wide && (
            <motion.div
              aria-hidden
              style={{ opacity: glow, rotateX: mirrored, transformOrigin: "50% 0%", ...FLOOR_MASK }}
              className="pointer-events-none absolute inset-x-0 top-full mt-1 h-[30%] overflow-hidden blur-[4px]"
            >
              <div
                style={{ aspectRatio: `${TABLET.w} / ${TABLET.h}` }}
                className="absolute inset-x-0 top-0 -scale-y-100"
              >
                <div
                  style={{ ...SCREEN, borderRadius: SCREEN_CORNERS }}
                  className="absolute overflow-hidden bg-[#f3f5f8]"
                >
                  <motion.div
                    style={{ scale: fit, width: size.w, height: size.h }}
                    className="absolute left-0 top-0 origin-top-left"
                  >
                    <WideDashboard shift={shift} play={play} running={running} still={still} org={org} />
                  </motion.div>
                </div>
                <TabletFrame />
              </div>
            </motion.div>
          )}
        </motion.div>
      </motion.div>
    </div>
  );

  if (!walk) {
    return (
      <div ref={track} className="pb-24 pt-20 lg:pb-32 lg:pt-28">
        <div aria-hidden className="absolute inset-0 -z-10">
          <DarkGlass />
        </div>
        <div className="container-site">{children}</div>
        <div ref={ref} className="container-site">
          <div className="mt-12 lg:mt-16">{stage}</div>
        </div>
        {/* What the walk says, for screens with no room for it and for anyone who cannot see it. */}
        <ul className="sr-only">
          {callouts.map((note) => (
            <li key={note.key}>
              {note.title}: {note.words}
            </li>
          ))}
        </ul>
      </div>
    );
  }

  return (
    <div ref={track} style={{ height: `calc(100svh + ${HELD * 100}vh)` }} className="relative">
      {/* The section's own edges, top and bottom: a line of light and its bloom, as on every dark section. */}
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="absolute inset-x-0 top-0 h-px bg-[linear-gradient(90deg,transparent_6%,rgb(255_255_255/0.55)_50%,transparent_94%)]" />
        <div className="absolute inset-x-[10%] top-0 h-44 bg-[radial-gradient(50%_100%_at_50%_0%,rgb(255_250_240/0.13),transparent)]" />
        <div className="absolute inset-x-0 bottom-0 h-px bg-[linear-gradient(90deg,transparent_10%,rgb(255_255_255/0.3)_50%,transparent_90%)]" />
        <div className="absolute inset-x-[18%] bottom-0 h-36 bg-[radial-gradient(50%_100%_at_50%_100%,rgb(255_250_240/0.07),transparent)]" />
      </div>

      <div className="sticky top-0 h-svh overflow-hidden pt-28">
        {/* The room, which stays where it is: a little light from above, and grain. */}
        <div aria-hidden className="pointer-events-none absolute inset-0">
          <div className="absolute inset-x-0 top-0 h-[60%] bg-[radial-gradient(60%_100%_at_50%_0%,rgb(255_255_255/0.05),transparent)]" />
          <div
            className="absolute inset-0 opacity-[0.05] mix-blend-soft-light"
            style={{ backgroundImage: GRAIN }}
          />
        </div>

        <motion.div
          initial={false}
          animate={{ opacity: step < 0 ? 1 : 0, y: step < 0 ? 0 : -24 }}
          transition={step < 0 ? IN : OUT}
          className="container-site relative"
        >
          {children}
        </motion.div>
        <div ref={ref} className="container-site relative mt-16">
          {stage}
        </div>

        {callouts.map((note, i) => (
          <Words key={note.key} index={i} title={note.title} words={note.words} step={step} go={go} />
        ))}
      </div>
    </div>
  );
}

/** The bare arrows either side of the marks: one stop back, one stop on. */
const ARROW =
  "group grid size-9 cursor-pointer place-items-center rounded-[10px] text-white/55 outline-none transition-colors duration-200 hover:text-white focus-visible:text-white focus-visible:ring-2 focus-visible:ring-white/60";
const NUDGE = "size-[18px] transition-[translate] duration-300 ease-out-expo";
/** The marks between them, one a stop: short, and long for the stop you are on. */
const MARK = { off: 12, on: 38, draw: { type: "spring", stiffness: 240, damping: 30 } as const };

/**
 * One view's words, standing beside the tablet on the side its part is on. One
 * at a time. Under them, which stop you are on and the way to the others
 * without scrolling: a mark goes straight to its stop, the arrows one back and
 * one on.
 */
function Words({
  index,
  title,
  words,
  step,
  go,
}: {
  index: number;
  title: string;
  words: string;
  step: number;
  go: (to: number) => void;
}) {
  const view = VIEWS[callouts[index].key];
  const active = step === index;
  const last = index === callouts.length - 1;
  const back = useRef<HTMLButtonElement | null>(null);
  const on = useRef<HTMLButtonElement | null>(null);

  // Pressed from the keyboard, an arrow belongs to the stop being left. The
  // same arrow at the stop arrived at takes the focus over from it.
  useEffect(() => {
    if (!active || !(document.activeElement instanceof HTMLElement)) return;
    const held = document.activeElement.dataset.walk;
    if (held) (held === "back" ? back : on).current?.focus({ preventScroll: true });
  }, [active]);

  return (
    <motion.div
      initial={false}
      // Those still to come wait just below their place; those done have gone up out of it.
      animate={{ opacity: active ? 1 : 0, y: active ? 0 : step < index ? 20 : -20 }}
      transition={active ? IN : OUT}
      style={{ top: `${view.words}%` }}
      className={cn(
        "pointer-events-none absolute w-[min(21vw,280px)] -translate-y-1/2 text-left",
        view.side === "left"
          ? "left-[max(2.5rem,calc(50vw-38.75rem))]"
          : "right-[max(2.5rem,calc(50vw-38.75rem))]",
      )}
    >
      <h3 className="type-display text-white [font-size:clamp(1.75rem,2.6vw,2.5rem)]">{title}</h3>
      <p className="mt-3 text-pretty leading-relaxed text-white/65 [font-size:clamp(1rem,1.2vw,1.125rem)]">
        {words}
      </p>
      {/* Pulled left by the arrow's own margin, so the arrow itself lines up with the words. */}
      <div className={cn("-ml-[11px] mt-6 flex items-center gap-1", active && "pointer-events-auto")}>
        <button
          ref={back}
          type="button"
          data-walk="back"
          tabIndex={active ? 0 : -1}
          aria-label={index === 0 ? "Back to the start" : `Back to ${callouts[index - 1].title}`}
          onClick={() => go(index - 1)}
          className={ARROW}
        >
          <ChevronLeft aria-hidden strokeWidth={1.75} className={cn(NUDGE, "group-hover:-translate-x-0.5")} />
        </button>
        <div className="flex">
          {callouts.map((stop, i) => (
            <button
              key={stop.key}
              type="button"
              data-walk="mark"
              tabIndex={active ? 0 : -1}
              aria-label={stop.title}
              aria-current={i === index ? "step" : undefined}
              onClick={() => go(i)}
              className="group cursor-pointer px-[3px] py-4 outline-none"
            >
              {/* The stop you are on is the long one: it draws out as its words arrive. */}
              <motion.span
                initial={false}
                animate={{ width: active && i === index ? MARK.on : MARK.off }}
                transition={{ ...MARK.draw, delay: active ? 0.3 : 0 }}
                className={cn(
                  "block h-0.5 rounded-[1px] transition-colors duration-200",
                  i === index
                    ? "bg-white"
                    : "bg-white/30 group-hover:bg-white/60 group-focus-visible:bg-white/80",
                )}
              />
            </button>
          ))}
        </div>
        <button
          ref={on}
          type="button"
          data-walk="on"
          tabIndex={active ? 0 : -1}
          aria-label={last ? "Carry on down the page" : `On to ${callouts[index + 1].title}`}
          onClick={() => go(index + 1)}
          className={ARROW}
        >
          {last ? (
            <ChevronDown
              aria-hidden
              strokeWidth={1.75}
              className={cn(NUDGE, "group-hover:translate-y-0.5")}
            />
          ) : (
            <ChevronRight
              aria-hidden
              strokeWidth={1.75}
              className={cn(NUDGE, "group-hover:translate-x-0.5")}
            />
          )}
        </button>
      </div>
    </motion.div>
  );
}

/**
 * The part a view is about, picked out on the dashboard while its words are
 * up: it keeps its light and lifts a little, and everything else on the
 * screen is turned down a shade.
 */
function Outline({ zone, active }: { zone: Zone; active: boolean }) {
  return (
    <motion.div
      initial={false}
      animate={{ opacity: active ? 1 : 0 }}
      transition={active ? IN : OUT}
      style={{ left: zone.x, top: zone.y, width: zone.w, height: zone.h, borderRadius: zone.r }}
      className="pointer-events-none absolute shadow-[0_0_0_2px_rgb(11_11_12/0.6),0_26px_54px_-16px_rgb(11_11_12/0.5),0_0_0_3000px_rgb(14_16_24/0.2)]"
    />
  );
}

/** The tablet's frame, laid over its screen. The screen area of the picture is clear. */
function TabletFrame() {
  return (
    <Image
      src={TABLET.src}
      alt=""
      aria-hidden
      fill
      sizes="(min-width: 1280px) 62vw, 100vw"
      className="pointer-events-none select-none"
    />
  );
}

/** The tablet's edge, from just behind the glass to its back: brushed metal, then the dark of the back. */
const EDGE = [
  "linear-gradient(180deg,#c3c6cc,#8b8e95)",
  "linear-gradient(180deg,#b4b7bd,#7d8087)",
  "linear-gradient(180deg,#a5a8ae,#6f7279)",
  "linear-gradient(180deg,#8f9298,#5c5f66)",
  "linear-gradient(180deg,#6d7076,#404248)",
  "#1b1c1f",
];

/** Shows a layer only where the frame's picture is solid. */
const FRAME_ONLY: CSSProperties = {
  maskImage: `url(${TABLET.src})`,
  maskSize: "100% 100%",
  WebkitMaskImage: `url(${TABLET.src})`,
  WebkitMaskSize: "100% 100%",
};

/** How the floor holds the reflection: strongest at the tablet's foot, gone a little way out, soft at both ends. */
const floorMask =
  "linear-gradient(rgb(0 0 0 / 0.36), rgb(0 0 0 / 0.12) 36%, transparent 84%), linear-gradient(90deg, transparent, #000 5%, #000 95%, transparent)";
const FLOOR_MASK: CSSProperties = {
  maskImage: floorMask,
  maskComposite: "intersect",
  WebkitMaskImage: floorMask,
  WebkitMaskComposite: "source-in",
};
