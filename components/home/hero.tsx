"use client";

import { motion, useMotionValueEvent, useScroll, useSpring, useTransform } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { HeroSearch } from "./hero-search";
import { RotatingPhrase } from "./rotating-phrase";
import { useReducedMotion } from "@/lib/use-reduced-motion";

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

const VIDEO_SRC = "/scrollvideo.mov";

/* Where things happen along the pinned scroll (0 = top, 1 = release). */
const VIDEO_IN: [number, number] = [0, 0.07]; // page is white, then the video fades in
const CONTENT_OUT: [number, number] = [0.08, 0.24]; // headline, bar and line lift away
const VIDEO_PLAY: [number, number] = [0.07, 0.84]; // the clip plays out
const ZOOM_OUT: [number, number] = [0.74, 1]; // full screen shrinks into a rounded frame

/**
 * The hero. A full-screen video you scrub by scrolling. The content lifts
 * away as you start, the clip plays out with the scroll, and at the end the
 * frame settles into a rounded container before the page carries on.
 */
export function Hero() {
  const section = useRef<HTMLElement | null>(null);
  const video = useRef<HTMLVideoElement | null>(null);
  const reduceMotion = useReducedMotion();
  const [frameScale, setFrameScale] = useState(0.84);

  const { scrollYProgress } = useScroll({ target: section, offset: ["start start", "end end"] });
  // A light spring takes the edge off wheel steps without lagging the hand.
  const p = useSpring(scrollYProgress, { stiffness: 140, damping: 28, mass: 0.6 });

  // The video fades in over the first bit of scroll; the content changes from ink-on-white to white-on-video with it.
  const tone = useTransform(p, VIDEO_IN, [0, 1]);
  const frameOpacity = tone;
  const textColour = useTransform(tone, [0, 1], ["#0b0b0c", "#ffffff"]);
  const lineColour = useTransform(tone, [0, 1], ["rgba(11, 11, 12, 0.55)", "rgba(255, 255, 255, 0.8)"]);
  const textShadow = useTransform(
    tone,
    [0, 1],
    ["0 2px 30px rgba(0, 0, 0, 0)", "0 2px 30px rgba(0, 0, 0, 0.18)"],
  );

  // Content
  const contentOpacity = useTransform(p, CONTENT_OUT, [1, 0]);
  const contentY = useTransform(p, CONTENT_OUT, [0, -48]);
  const contentScale = useTransform(p, CONTENT_OUT, [1, 0.96]);

  // Frame: full-bleed, then into a rounded container the width of the site.
  const scale = useTransform(p, ZOOM_OUT, [1, frameScale]);
  const radius = useTransform(p, ZOOM_OUT, [0, 40]);
  const scrim = useTransform(p, [VIDEO_IN[1], 0.3, ZOOM_OUT[0], 1], [0.35, 0.15, 0.05, 0]);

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

  // Load the whole clip into memory first, so scrubbing never waits on the network.
  const [src, setSrc] = useState<string | null>(null);
  useEffect(() => {
    let url: string | null = null;
    let cancelled = false;
    fetch(VIDEO_SRC)
      .then((r) => r.blob())
      .then((blob) => {
        if (cancelled) return;
        url = URL.createObjectURL(blob);
        setSrc(url);
      })
      .catch(() => setSrc(VIDEO_SRC));
    return () => {
      cancelled = true;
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
  useMotionValueEvent(p, "change", (v) => {
    if (reduceMotion) return;
    const [a, b] = VIDEO_PLAY;
    wanted.current = Math.min(1, Math.max(0, (v - a) / (b - a)));
    flush();
  });

  return (
    <section ref={section} className={cn("relative bg-white", reduceMotion ? "h-svh" : "h-[320vh]")}>
      <div className="sticky top-0 h-svh overflow-hidden">
        {/* The frame */}
        <motion.div
          style={reduceMotion ? undefined : { scale, borderRadius: radius, opacity: frameOpacity }}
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
            onLoadedMetadata={(e) => {
              e.currentTarget.currentTime = 0;
              flush();
            }}
            className="absolute inset-0 size-full object-cover"
          />
          <motion.div aria-hidden style={{ opacity: scrim }} className="absolute inset-0 bg-ink" />
        </motion.div>

        {/* The content */}
        <motion.div
          style={reduceMotion ? undefined : { opacity: contentOpacity, y: contentY, scale: contentScale }}
          className="container-site relative flex h-full flex-col items-center justify-center pb-[10vh] pt-24 text-center sm:pt-28"
        >
          <motion.h1
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1], delay: 0.1 }}
            style={reduceMotion ? undefined : { color: textColour, textShadow }}
            className="type-display w-full max-w-[1200px] text-white [font-size:clamp(2.375rem,5.4vw,4.75rem)]"
          >
            <span className="block opacity-[0.92]">The voice AI restaurants use to</span>{" "}
            <RotatingPhrase phrases={heroPhrases} />
          </motion.h1>

          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1], delay: 0.3 }}
            className="flex w-full flex-col items-center"
          >
            <HeroSearch className="mt-12 sm:mt-16" tone={reduceMotion ? undefined : tone} />
            <motion.p
              style={reduceMotion ? undefined : { color: lineColour }}
              className="mt-6 text-[13.5px] text-white/80 sm:text-sm"
            >
              Free · No sign-up · Talk to it right in your browser
            </motion.p>
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}
