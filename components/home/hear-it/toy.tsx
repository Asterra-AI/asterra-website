"use client";

import { AnimatePresence, motion, useAnimate, useMotionValue } from "motion/react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Reveal } from "@/components/ui/reveal";
import { SectionHeading } from "@/components/ui/section-heading";
import { VoiceLine } from "@/components/ui/voice-line";
import { heroName } from "@/lib/hero-name";
import { scrollToElement } from "@/lib/scroll";
import { concepts, type Concept } from "@/lib/toy";
import { cn } from "@/lib/utils";
import { Lens } from "./lens";
import { NameField } from "./name-field";
import { Stations } from "./stations";
import { onInk } from "./tone";
import { toyHeading } from "./toy-gate";
import { Transcript } from "./transcript";
import { useMockCall } from "./use-mock-call";

const TYPE_MS = 400;
/** Room the names, the line and the conversation need, top to bottom. */
const CALL_HEIGHT = 660;

/**
 * No container, and one loud line: the headline. Everything else is a single
 * object on the stage. The phone line runs edge to edge; the restaurants are
 * beads on it; the call button sits in a glass lens at its centre; the
 * conversation is set in type underneath. Colours come from `tone.ts`.
 */
export function Toy() {
  const [concept, setConcept] = useState<Concept>(concepts[0]);
  const [name, setName] = useState("");
  const restaurant = name.trim() || concept.name;
  const call = useMockCall(concept, restaurant);
  const resetCall = call.reset;
  const [cta, animateCta] = useAnimate<HTMLDivElement>();
  const level = useMotionValue(0);
  const typing = useRef<ReturnType<typeof setInterval> | null>(null);
  const stage = useRef<HTMLDivElement | null>(null);

  // The hero hands over a name: start fresh, type it in, then pulse the button once.
  useEffect(() => {
    const receive = (value: string) => {
      if (typing.current) clearInterval(typing.current);
      resetCall();
      if (!value) return;
      let i = 0;
      const step = Math.max(16, TYPE_MS / value.length);
      typing.current = setInterval(() => {
        i += 1;
        setName(value.slice(0, i));
        if (i >= value.length) {
          if (typing.current) clearInterval(typing.current);
          animateCta(cta.current, { scale: [1, 1.08, 1] }, { duration: 0.6, ease: "easeInOut" });
        }
      }, step);
    };
    if (heroName.get()) receive(heroName.get());
    const unsubscribe = heroName.subscribe(receive);
    return () => {
      unsubscribe();
      if (typing.current) clearInterval(typing.current);
    };
  }, [animateCta, cta, resetCall]);

  // When the call connects, the conversation appears under the line. Glide just far enough to fit it.
  const live = call.status === "live";
  useEffect(() => {
    const el = stage.current;
    if (!live || !el) return;
    const offset = Math.max(96, window.innerHeight - CALL_HEIGHT);
    if (el.getBoundingClientRect().top > offset + 8) scrollToElement(el, { offset, duration: 0.9 });
  }, [live]);

  // Switching restaurants always starts fresh.
  const choose = (c: Concept) => {
    resetCall();
    setConcept(c);
    // The lens takes the bead in.
    animateCta(cta.current, { scale: [1, 1.07, 1] }, { duration: 0.5, ease: "easeInOut" });
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (call.status === "idle") call.start();
    else if (call.status === "ended") call.reset();
    else call.end();
  };

  const inCall = live || call.status === "connecting";

  return (
    <form onSubmit={onSubmit} className="flex flex-col items-center">
      <div className="container-site">
        <SectionHeading size="lg" tone={onInk ? "light" : "dark"} {...toyHeading} />
      </div>

      <Reveal amount={0.2} className="mt-12 flex w-full flex-col items-center lg:mt-14">
        <div ref={stage} className="w-full">
          <NameField concept={concept} name={name} onName={setName} locked={inCall} />

          {/* The line, the restaurants on it, and the button at its centre. */}
          <div className="relative mt-1 h-[200px] w-full sm:h-[224px]">
            {/* A pool of light behind the lens, so the glass has something to hold. */}
            <div
              aria-hidden
              className="pointer-events-none absolute left-1/2 top-1/2 aspect-square w-[min(900px,140vw)] -translate-x-1/2 -translate-y-1/2 bg-[radial-gradient(closest-side,var(--toy-glow),transparent)]"
            />
            <VoiceLine
              state={live ? "live" : call.status === "connecting" ? "ringing" : "idle"}
              level={level}
              className="absolute inset-0"
            />
            <Stations selected={concept} onSelect={choose} hidden={inCall} className="absolute inset-0" />
            <Lens status={call.status} elapsed={call.elapsed} level={level} scope={cta} />
          </div>
        </div>

        <div className="container-site mt-2 flex flex-col items-center text-center">
          <AnimatePresence mode="wait" initial={false}>
            {call.status === "ended" ? (
              <motion.div key="after" {...swap} className="flex flex-col items-center">
                <p className="type-display text-[color:var(--toy-fg)] [font-size:clamp(1.75rem,3.8vw,3rem)]">
                  Now hear yours
                </p>
                <p className="mt-3 text-[17px] text-[color:var(--toy-fg-2)]">
                  Built on your real menu, ready in 48 hours.
                </p>
                <Button
                  href="/demo"
                  size="lg"
                  variant={onInk ? "white" : "primary"}
                  className={cn("mt-7", onInk && "bg-white hover:bg-white/90")}
                >
                  Build my demo
                </Button>
              </motion.div>
            ) : live ? (
              <motion.div key="talk" {...swap} className="flex w-full flex-col items-center">
                <Transcript lines={call.lines} restaurant={restaurant} />
                <p className="mt-9 text-[15px] text-[color:var(--toy-fg-2)]">Try asking</p>
                <div className="mt-2 flex max-w-[760px] flex-wrap justify-center gap-x-7 gap-y-2">
                  {concept.prompts.map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => call.say(p)}
                      className="text-[15px] text-[color:var(--toy-fg)] underline decoration-[color:var(--toy-rule)] decoration-1 underline-offset-[5px] transition-[text-decoration-color] duration-150 hover:decoration-[color:var(--toy-fg)]"
                    >
                      “<bdi>{p}</bdi>”
                    </button>
                  ))}
                </div>
              </motion.div>
            ) : null}
          </AnimatePresence>

          <p className="mt-8 max-w-[560px] text-[13px] leading-relaxed text-[color:var(--toy-fg-2)]">
            Sample restaurants · Calls end after 90 seconds · Your mic is used only during the call. No mic?
            Call us and we&apos;ll demo it live.
          </p>
        </div>
      </Reveal>
    </form>
  );
}

const swap = {
  initial: { opacity: 0, y: 10 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -8 },
  transition: { duration: 0.3, ease: [0.16, 1, 0.3, 1] as const },
};
