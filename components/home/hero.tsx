"use client";

import {
  motion,
  useMotionValue,
  useMotionValueEvent,
  useScroll,
  useSpring,
  useTransform,
  type MotionStyle,
  type MotionValue,
} from "motion/react";
import { Fragment, useEffect, useRef, useState, useSyncExternalStore, type RefObject } from "react";
import { HERO_LAST_FRAME } from "@/lib/hero-frames";
import { useReducedMotion } from "@/lib/use-reduced-motion";
import { cn } from "@/lib/utils";
import { HeroHaze, type HeroLook } from "./hero-haze";
import { HeroReel } from "./hero-reel";
import { HeroScene } from "./hero-scene";
import { HeroSearch } from "./hero-search";
import { RotatingPhrase } from "./rotating-phrase";

export const heroPhrases = [
  "answer every call",
  "take orders",
  "book tables",
  "sell more",
  "handle the rush",
  "get orders right",
  "speak 20+ languages",
  "track phone sales",
  "answer after hours",
  "keep staff on the floor",
] as const;

/**
 * Which opening the hero draws where the scroll is held (a wide screen with a mouse). `light`
 * is the one after the footer's wordmark: a lamp low on the left and a dark floor for it to be
 * seen on. `steam` is the one before it. Phones, tablets and reduced motion always get `steam`:
 * their opening ends in the page's white, where a dark floor has nowhere to go.
 */
const LOOK: HeroLook = "light";

/** The clip made for scrubbing: every frame a keyframe, so any of them can be shown at once. Large. */
const SCRUB_SRC = "/scrollvideo.mov";

/* Where things happen along the pinned scroll (0 = top, 1 = release). */
const VIDEO_IN: [number, number] = [0, 0.1]; // white with steam and light low down; it thickens and the video comes through it
const CONTENT_OUT: [number, number] = [0.07, 0.2]; // headline, bar and line lift away
const VIDEO_PLAY: [number, number] = [0.07, 0.86]; // the clip plays out
const ZOOM_OUT: [number, number] = [0.77, 1]; // full screen shrinks into a rounded frame

/* A screen wide enough for the scene, pointed at with a mouse or trackpad. */
const SCRUB_QUERY = "(min-width: 1024px) and (hover: hover) and (pointer: fine)";
const watchScrub = (onChange: () => void) => {
  const media = window.matchMedia(SCRUB_QUERY);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
};
const canScrub = () => window.matchMedia(SCRUB_QUERY).matches;

/**
 * The hero. It always opens the same way: steam with light coming through it
 * from the right, white at the top where the header sits, a voice moving
 * through it as soft streams out of the search bar (see `HeroHaze`), the
 * headline and the bar in ink. What follows depends on the device.
 *
 * With a mouse on a wide screen it is scrubbed (`Scrubbed`): the scroll is
 * held, the steam thickens and the video comes through it, the clip plays
 * with the scroll while the calls hang in the room, and the frame settles
 * into a rounded container.
 *
 * On phones, tablets and touch screens, and for anyone who asked for reduced
 * motion, nothing is held (`Played`): the opening is one screen, and the
 * clip plays by itself in a frame underneath (see `HeroReel`). Those devices
 * never download the scrubbing clip.
 *
 * The server cannot know which, so it sends the lighter one and the browser
 * changes over straight after loading. Only what lies behind the words is
 * swapped then. The headline and the search bar are the same elements
 * before and after, so they come in once and stay: a rebuilt headline would
 * start its entrance over, and the hero would be seen to blink.
 */
export function Hero() {
  const reduceMotion = useReducedMotion();
  const wide = useSyncExternalStore(watchScrub, canScrub, () => false);
  const scrub = wide && !reduceMotion;
  const section = useRef<HTMLElement | null>(null);
  const [listening, setListening] = useState(false);

  /** How far through the held scroll the page is, 0 to 1. Only `Scrubbed` moves it: without it, it rests at 0. */
  const p = useMotionValue(0);
  // The video fades in over the first bit of scroll; the content changes from ink-on-white to white-on-video with it.
  const tone = useTransform(p, VIDEO_IN, [0, 1]);
  // The type turns from ink to white in the middle of the hand-over, quickly: it is
  // readable on the pale haze before, on the video after, and spends little time between.
  const turn = useTransform(tone, [0.34, 0.62], [0, 1]);
  const contentOpacity = useTransform(p, CONTENT_OUT, [1, 0]);
  const contentY = useTransform(p, CONTENT_OUT, [0, -48]);
  const contentScale = useTransform(p, CONTENT_OUT, [1, 0.96]);

  return (
    <section ref={section} className={cn("relative z-10 bg-white", scrub && "h-[250vh]")}>
      {/* Scrubbed, it is clipped sideways only: the settled frame's light and shadow need room to fall below it. */}
      <div className={scrub ? "sticky top-0 h-svh overflow-x-clip" : "relative h-svh overflow-hidden"}>
        {scrub ? (
          <Scrubbed section={section} progress={p} tone={tone} listening={listening} />
        ) : (
          <Played tone={tone} listening={listening} still={reduceMotion} />
        )}
        <HeroContent
          tone={turn}
          onFocusChange={setListening}
          style={{ opacity: contentOpacity, y: contentY, scale: contentScale }}
        />
      </div>
      {!scrub && (
        <div className="container-site pb-4 pt-2 sm:pb-8">
          <HeroReel still={reduceMotion} />
        </div>
      )}
    </section>
  );
}

/** Behind the words where nothing is held: the steam, clearing to the page's white before the frame below. */
function Played({
  tone,
  listening,
  still,
}: {
  tone: MotionValue<number>;
  listening: boolean;
  still: boolean;
}) {
  return (
    <>
      <div aria-hidden className="absolute inset-0">
        <HeroHaze look="steam" handover={tone} anchorId="hero-search" listening={listening} still={still} />
      </div>
      {/* The steam clears to the page's white before the frame below, so the opening has no bottom edge. */}
      <div
        aria-hidden
        className="absolute inset-x-0 bottom-0 h-[26%] bg-[linear-gradient(to_top,#fff_8%,rgb(255_255_255/0))]"
      />
    </>
  );
}

/**
 * Behind the words where the scroll is held: the opening, the video that
 * comes through it, and the calls hung in the room. It reads the scroll of
 * `section`, the hero itself, and keeps `progress` up to date with it for
 * the words in front.
 */
function Scrubbed({
  section,
  progress,
  tone,
  listening,
}: {
  section: RefObject<HTMLElement | null>;
  progress: MotionValue<number>;
  tone: MotionValue<number>;
  listening: boolean;
}) {
  const video = useRef<HTMLVideoElement | null>(null);
  const [frameScale, setFrameScale] = useState(0.84);

  const { scrollYProgress } = useScroll({ target: section, offset: ["start start", "end end"] });
  // A light spring takes the edge off wheel steps without lagging the hand.
  const p = useSpring(scrollYProgress, { stiffness: 140, damping: 28, mass: 0.6 });
  useEffect(() => {
    progress.set(p.get());
    const stop = p.on("change", (v) => progress.set(v));
    return () => {
      stop();
      progress.set(0);
    };
  }, [p, progress]);

  // The opening is drawn only until the video has fully taken over.
  const hazeOpacity = useTransform(p, [VIDEO_IN[1], VIDEO_IN[1] + 0.02], [1, 0]);

  // Frame: full-bleed, then into a rounded container the width of the site.
  const scale = useTransform(p, ZOOM_OUT, [1, frameScale]);
  const radius = useTransform(p, ZOOM_OUT, [0, 40]);
  const scrim = useTransform(p, [VIDEO_IN[1], 0.3, ZOOM_OUT[0], 1], [0.35, 0.15, 0.05, 0]);
  // Settled, the frame is an object on the page: it casts a shadow and throws a little of its own light.
  const shadow = useTransform(p, ZOOM_OUT, [
    "0px 0px 0px 0px rgba(11, 11, 12, 0)",
    "0px 44px 90px -36px rgba(11, 11, 12, 0.55)",
  ]);
  const glow = useTransform(p, ZOOM_OUT, [0, 0.62]);

  // Final frame width = the site container, so the video lines up with the sections below.
  useEffect(() => {
    const measure = () => {
      const vw = window.innerWidth;
      const gutter = vw >= 1024 ? 40 : vw >= 640 ? 32 : 20;
      setFrameScale(Math.min(1320, vw - gutter * 2) / vw);
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);

  // Load the whole clip into memory, so scrubbing never waits on the network. It starts
  // once the page has had a moment to itself: type, layout and the opening come first.
  const [src, setSrc] = useState<string | null>(null);
  useEffect(() => {
    let url: string | null = null;
    let cancelled = false;
    const load = () =>
      fetch(SCRUB_SRC, { priority: "low" } as RequestInit)
        .then((r) => r.blob())
        .then((blob) => {
          if (cancelled) return;
          url = URL.createObjectURL(blob);
          setSrc(url);
        })
        .catch(() => !cancelled && setSrc(SCRUB_SRC));
    const idle = window.requestIdleCallback
      ? window.requestIdleCallback(load, { timeout: 1200 })
      : window.setTimeout(load, 300);
    return () => {
      cancelled = true;
      if (window.cancelIdleCallback) window.cancelIdleCallback(idle);
      else window.clearTimeout(idle);
      if (url) URL.revokeObjectURL(url);
    };
  }, []);

  // Scrub the clip. One seek in flight at a time: the newest target waits for
  // the previous seek to land, so the decoder is never flooded.
  const wanted = useRef<number | null>(null);
  const busy = useRef(false);
  const flush = () => {
    const v = video.current;
    if (!v || busy.current || wanted.current === null || !Number.isFinite(v.duration)) return;
    const target = Math.min(v.duration - 0.05, Math.max(0, wanted.current * v.duration));
    wanted.current = null;
    if (Math.abs(v.currentTime - target) < 1 / 60) return;
    busy.current = true;
    v.currentTime = target;
  };
  const onSeeked = () => {
    busy.current = false;
    flush();
  };
  const aim = (v: number) => {
    const [a, b] = VIDEO_PLAY;
    wanted.current = Math.min(1, Math.max(0, (v - a) / (b - a)));
    flush();
  };
  useMotionValueEvent(p, "change", aim);

  return (
    <>
      {/* The opening: white up top, steam with a light behind it low down. */}
      <motion.div aria-hidden style={{ opacity: hazeOpacity }} className="absolute inset-0 overflow-hidden">
        <HeroHaze look={LOOK} ground handover={tone} anchorId="hero-search" listening={listening} />
      </motion.div>

      {/* The light the settled frame throws on the page: its own colours, blurred, a little below it. */}
      <motion.div
        aria-hidden
        style={{ scale, opacity: glow, backgroundImage: `url(${HERO_LAST_FRAME})` }}
        className="absolute inset-0 origin-center translate-y-9 rounded-[40px] bg-cover bg-center blur-[64px] saturate-[1.35]"
      />

      {/* The frame */}
      <motion.div
        style={{ scale, borderRadius: radius, opacity: tone, boxShadow: shadow }}
        className="absolute inset-0 origin-center overflow-hidden bg-ink will-change-transform"
      >
        <video
          ref={video}
          src={src ?? undefined}
          muted
          playsInline
          preload="auto"
          aria-hidden
          disablePictureInPicture
          onSeeked={onSeeked}
          onLoadedMetadata={() => {
            // The clip may arrive after the visitor has already scrolled: go to where they are.
            aim(p.get());
          }}
          className="absolute inset-0 size-full object-cover"
        />
        <motion.div aria-hidden style={{ opacity: scrim }} className="absolute inset-0 bg-ink" />
      </motion.div>

      {/* What is happening on the phone, hung in the room while the clip plays. */}
      <HeroScene progress={p} />
    </>
  );
}

/** The line that sets the headline up, and how far each word is from ink (0) toward the lit grey (1). */
const SET_UP = [
  ["The", 0],
  ["voice", 0],
  ["AI", 0],
  ["restaurants", 0.35],
  ["use", 0.76],
  ["to", 0.95],
] as const;

/** One word of that line: its own shade of ink on the pale opening, white over the video. */
function LitWord({ tone, shade, children }: { tone: MotionValue<number>; shade: number; children: string }) {
  const at = Math.round(11 + 88 * shade);
  const colour = useTransform(tone, [0, 1], [`rgb(${at}, ${at}, ${at + 1})`, "rgb(255, 255, 255)"]);
  return <motion.span style={{ color: colour }}>{children}</motion.span>;
}

/**
 * The headline, the search bar and the line under it. `tone` runs 0 to 1 as
 * what is behind them goes from the pale opening to the video, and the type
 * goes from ink to white with it.
 */
function HeroContent({
  tone,
  onFocusChange,
  style,
}: {
  tone: MotionValue<number>;
  onFocusChange: (focused: boolean) => void;
  style?: MotionStyle;
}) {
  const textColour = useTransform(tone, [0, 1], ["#0b0b0c", "#ffffff"]);
  const lineColour = useTransform(tone, [0, 1], ["rgba(11, 11, 12, 0.55)", "rgba(255, 255, 255, 0.8)"]);
  // The type sits above the steam and casts a soft shadow onto it; over the video the shadow tightens.
  const textShadow = useTransform(
    tone,
    [0, 1],
    ["0 16px 36px rgba(11, 11, 12, 0.17)", "0 2px 30px rgba(0, 0, 0, 0.18)"],
  );
  return (
    <motion.div
      style={style}
      className="container-site relative flex h-full flex-col items-center justify-center pb-[10vh] pt-24 text-center sm:pt-28"
    >
      {/* It comes in by CSS (`rise-in`), so it is on screen before any script has run. */}
      <motion.h1
        style={{ color: textColour, textShadow }}
        className="rise-in type-display w-full max-w-[1200px] text-ink [font-size:clamp(2.375rem,5.4vw,4.75rem)]"
      >
        {/* The set-up line is lit like the steam: full ink on the left, easing lighter toward the
            right, a word at a time. Real ink, not a painted gradient or a mask: text filled that
            way is not counted as the page's largest paint, and the words that rotate under it
            then are, each time a longer one arrives. */}
        <span className="block pb-[0.08em]">
          {SET_UP.map(([word, shade], i) => (
            <Fragment key={word}>
              {i > 0 && " "}
              <LitWord tone={tone} shade={shade}>
                {word}
              </LitWord>
            </Fragment>
          ))}
        </span>{" "}
        {/* The part that changes is set a little larger than the line that sets it up. */}
        <RotatingPhrase phrases={heroPhrases} className="mt-[0.04em] [font-size:1.16em]" />
      </motion.h1>

      <div className="rise-in flex w-full flex-col items-center [--rise-delay:0.3s]">
        <HeroSearch className="mt-12 sm:mt-16" tone={tone} onFocusChange={onFocusChange} />
        <motion.p style={{ color: lineColour }} className="mt-6 text-[13.5px] text-ink/55 sm:text-sm">
          Free · No sign-up · Talk to it right in your browser
        </motion.p>
      </div>
    </motion.div>
  );
}
