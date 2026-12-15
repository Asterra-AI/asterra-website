"use client";

import { AnimatePresence, motion, useInView } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { moments, paneGlass, PaneBody } from "./hero-scene";

/** The clip for playing straight through: smaller than the one made for scrubbing. */
const REEL_SRC = "/hero-play.mp4";
const POSTER = "/hero-poster.jpg";

/**
 * The hero's second act where there is no scrubbing: phones, tablets and
 * touch screens. The clip plays by itself, at its own speed, in a rounded
 * frame under the opening, and the three panes arrive at their moments in
 * it, drift toward the viewer while they are up, and go, overlapping. It only loads when it is nearly on screen and
 * only plays while it is.
 *
 * `still` (reduced motion): no clip at all, just its poster with all three
 * panes up.
 */
export function HeroReel({ still, className }: { still: boolean; className?: string }) {
  const frame = useRef<HTMLDivElement | null>(null);
  const video = useRef<HTMLVideoElement | null>(null);
  const near = useInView(frame, { once: true, margin: "700px 0px" });
  const inView = useInView(frame, { amount: 0.3 });
  // Which panes are up, as a string of their keys, so an unchanged tick changes nothing.
  const [up, setUp] = useState("");

  useEffect(() => {
    const v = video.current;
    if (!v || still) return;
    if (inView) v.play().catch(() => {});
    else v.pause();
  }, [inView, still, near]);

  // The clip's own clock decides which panes are up. It ticks a few times a second, which is plenty.
  const onTime = () => {
    const t = video.current?.currentTime ?? 0;
    setUp(
      moments
        .filter((m) => t >= m.at && t < m.until)
        .map((m) => m.key)
        .join(" "),
    );
  };
  const showing = still ? moments : moments.filter((m) => up.split(" ").includes(m.key));

  return (
    <div
      ref={frame}
      className={cn(
        "relative isolate aspect-[4/5] overflow-hidden rounded-[32px] bg-ink bg-cover bg-center shadow-[0_44px_90px_-40px_rgb(11_11_12/0.6)] sm:aspect-[16/10] sm:rounded-[40px]",
        className,
      )}
      style={{ backgroundImage: `url(${POSTER})` }}
    >
      {!still && (
        <video
          ref={video}
          src={near ? REEL_SRC : undefined}
          poster={POSTER}
          muted
          loop
          playsInline
          // Near the screen it fetches only what it needs to start; the rest streams once it is playing.
          preload={inView ? "auto" : near ? "metadata" : "none"}
          aria-hidden
          disablePictureInPicture
          onTimeUpdate={onTime}
          className="absolute inset-0 size-full object-cover"
        />
      )}
      <div aria-hidden className="absolute inset-0 bg-ink/10" />

      <p className="sr-only">Call answered. Order taken. Table booked.</p>
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <AnimatePresence>
          {showing.map((moment) => (
            <div key={moment.key} className={cn("absolute", moment.place)}>
              {/* Glass, opacity and the 3D move on one element, so the glass keeps seeing the video. */}
              <motion.div
                initial={
                  still
                    ? false
                    : { opacity: 0, z: -260, x: moment.drift * 0.5, y: 22, rotateY: moment.turn * 1.35 }
                }
                // It arrives, then keeps drifting toward the viewer for as long as it is up.
                animate={
                  still
                    ? { opacity: 1, z: 0, x: 0, y: 0, rotateY: moment.turn * 0.5 }
                    : {
                        opacity: [0, 1, 1],
                        z: [-260, 0, 90],
                        x: [moment.drift * 0.5, 0, -moment.drift * 0.3],
                        y: [22, 0, -16],
                        rotateY: [moment.turn * 1.35, moment.turn * 0.6, moment.turn * 0.25],
                      }
                }
                exit={{ opacity: 0, z: 190, transition: { duration: 0.45, ease: "easeIn" } }}
                transition={
                  still
                    ? { duration: 0 }
                    : { duration: moment.until - moment.at, times: [0, 0.24, 1], ease: ["easeOut", "linear"] }
                }
                style={{ rotateX: 5, transformPerspective: 760 }}
                className={paneGlass}
              >
                <PaneBody moment={moment} />
              </motion.div>
            </div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}
