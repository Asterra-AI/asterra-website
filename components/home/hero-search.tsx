"use client";

import { Search } from "lucide-react";
import { motion, useMotionValue, useTransform, type MotionStyle, type MotionValue } from "motion/react";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { heroName } from "@/lib/hero-name";
import { springs } from "@/lib/motion";
import { scrollToElement } from "@/lib/scroll";
import { HERO_SUBMIT_EVENT, TOY_ANCHOR } from "@/lib/site";
import { useReducedMotion } from "@/lib/use-reduced-motion";
import { cn } from "@/lib/utils";

/** A 1px edge drawn as a gradient (set as the element's background), not a flat border. */
const rim =
  "pointer-events-none absolute inset-0 block rounded-[inherit] p-px [-webkit-mask-composite:xor] [-webkit-mask:linear-gradient(#000_0_0)_content-box,linear-gradient(#000_0_0)] [mask-composite:exclude]";

/**
 * The hero's one action: type a restaurant's name, hear it answer. The
 * button is the one place on the page the brand orange is used, and it
 * throws a soft light of its own into the glass around it.
 *
 * The bar is glass in both of the hero's states, and `tone` cross-fades
 * between them. On the pale opening (0) it is a pane standing in the same
 * light as the steam: the light comes from the right, so its right side is
 * brighter, its edge catches the light there, its shadow falls away to the
 * lower left, and the steam and the voice moving behind it show through,
 * softened. Once the video is clear (1) it is the darker glass the panes
 * are made of. The type goes from ink to white with it.
 */
export function HeroSearch({
  className,
  tone,
  onFocusChange,
}: {
  className?: string;
  tone?: MotionValue<number>;
  /** Told when the bar gains or loses focus, so the voice behind it can answer. */
  onFocusChange?: (focused: boolean) => void;
}) {
  const [value, setValue] = useState("");
  const fallback = useMotionValue(1);
  const t = tone ?? fallback;
  const fg = useTransform(t, [0, 1], ["#0b0b0c", "#ffffff"]);
  const placeholder = useTransform(t, [0, 1], ["rgba(11, 11, 12, 0.5)", "rgba(255, 255, 255, 0.7)"]);
  const lit = useTransform(t, [0, 1], [1, 0]);
  // The button's light is a little quieter over the video, where there is already plenty going on.
  const warmth = useTransform(t, [0, 1], [1, 0.7]);
  const [focused, setFocusedState] = useState(false);
  const setFocused = (next: boolean) => {
    setFocusedState(next);
    onFocusChange?.(next);
  };
  const reduceMotion = useReducedMotion();

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const name = value.trim();
    heroName.set(name);
    window.dispatchEvent(new CustomEvent<string>(HERO_SUBMIT_EVENT, { detail: name }));
    const toy = document.getElementById(TOY_ANCHOR);
    if (toy) scrollToElement(toy, { offset: 64, instant: !!reduceMotion });
  }

  return (
    <motion.form
      id="hero-search"
      role="search"
      onSubmit={onSubmit}
      onFocus={() => setFocused(true)}
      onBlur={(e) => setFocused(e.currentTarget.contains(e.relatedTarget as Node))}
      whileHover={{ scale: 1.02 }}
      animate={{ scale: focused ? 1.02 : 1 }}
      transition={springs.hover}
      style={{ color: fg, "--ph": placeholder } as unknown as MotionStyle}
      className={cn(
        "relative isolate flex h-16 w-full max-w-[620px] items-center rounded-[26px] p-2 pl-4 sm:h-[72px] sm:rounded-[28px] sm:pl-6",
        className,
      )}
    >
      {/* The button's own light. It sits behind the glass, so the bar is tinted by it near the button and
          a little of it spills past the bar's edge there. It breathes very slowly. */}
      <motion.span
        aria-hidden
        style={{ opacity: warmth }}
        className="pointer-events-none absolute -right-10 top-1/2 -z-20 block h-[150px] w-[230px] -translate-y-1/2 sm:-right-12 sm:h-[176px] sm:w-[300px]"
      >
        <motion.span
          animate={reduceMotion ? undefined : { opacity: [0.78, 1, 0.78], scale: [0.97, 1.03, 0.97] }}
          transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
          className="block size-full bg-[radial-gradient(closest-side,rgb(255_86_52/0.38),rgb(255_86_52/0.13)_55%,rgb(255_86_52/0))] blur-[26px]"
        />
      </motion.span>

      {/* The two glasses. Each fades on its own element: a faded parent would stop the glass seeing what is behind it. */}
      <motion.span
        aria-hidden
        style={{ opacity: lit }}
        className={cn(
          "absolute inset-0 -z-10 block rounded-[inherit] backdrop-blur-[16px] backdrop-saturate-[1.2]",
          // Brighter toward the light.
          "bg-[linear-gradient(100deg,rgb(255_255_255/0.36),rgb(255_255_255/0.62)_55%,rgb(255_255_255/0.82))]",
          // Its shadow falls away from the light; a lit top edge; a little weight along the bottom.
          "shadow-[-16px_28px_56px_-30px_rgb(11_11_12/0.46),inset_0_1px_0_rgb(255_255_255/0.9),inset_0_-12px_22px_-18px_rgb(11_11_12/0.12)]",
        )}
      >
        {/* The edge catches the light on the side it comes from. */}
        <span
          className={cn(
            rim,
            "bg-[linear-gradient(100deg,rgb(255_255_255/0.25),rgb(255_255_255/0.7)_50%,rgb(255_255_255/1)_82%)]",
          )}
        />
        {/* A glint along the top, toward the light. */}
        <span className="absolute right-[7%] top-0 block h-px w-[42%] bg-[linear-gradient(90deg,rgb(255_255_255/0),#fff_55%,rgb(255_255_255/0))]" />
      </motion.span>
      <motion.span
        aria-hidden
        style={{ opacity: t, position: "absolute" }}
        className="glass-dark inset-0 -z-10 block rounded-[inherit] bg-[linear-gradient(180deg,rgb(255_255_255/0.16),rgb(255_255_255/0.08))]"
      />

      <Search aria-hidden strokeWidth={2.25} className="size-5 shrink-0 opacity-85 sm:size-[22px]" />
      <label htmlFor="hero-restaurant" className="sr-only">
        Your restaurant&apos;s name
      </label>
      <input
        id="hero-restaurant"
        name="restaurant"
        type="text"
        autoComplete="organization"
        spellCheck={false}
        placeholder="Your restaurant's name"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        className="min-w-0 flex-1 bg-transparent px-3 text-[16px] text-[color:inherit] outline-none placeholder:text-[color:var(--ph)] sm:px-4 sm:text-[18px]"
      />
      {/* Orange in both states. The type is white at 90%, so a little of the orange comes through it:
          a warm off-white, softer than pure white. */}
      <Button
        type="submit"
        variant="primary"
        size="lg"
        className="h-12 shrink-0 bg-brand px-4 text-[15px] font-semibold text-white/90 shadow-[0_10px_22px_-14px_rgb(11_11_12/0.55),inset_0_1px_0_rgb(255_255_255/0.35)] hover:bg-brand hover:brightness-105 sm:h-14 sm:rounded-[20px] sm:px-7 sm:text-[17px]"
      >
        <Speaking still={reduceMotion} />
        Hear it answer
      </Button>
    </motion.form>
  );
}

/** How tall each bar gets, and how long its rise and fall takes: uneven on purpose, like speech. */
const BARS = [
  { peak: 0.62, seconds: 1.15 },
  { peak: 1, seconds: 0.92 },
  { peak: 0.78, seconds: 1.3 },
  { peak: 0.5, seconds: 1.05 },
];

/**
 * A voice, in the button: four small bars rising and falling out of step.
 * It says the button plays sound, and it is the one thing in the bar that is
 * always moving, so the eye finds it. Hidden on narrow screens, where the
 * button has no room to spare.
 */
function Speaking({ still }: { still: boolean }) {
  return (
    <span aria-hidden className="hidden h-[18px] items-center gap-[3px] sm:flex">
      {BARS.map((bar, i) => (
        <motion.span
          key={i}
          initial={false}
          animate={
            still ? { scaleY: bar.peak * 0.7 } : { scaleY: [0.28, bar.peak, 0.4, bar.peak * 0.8, 0.28] }
          }
          transition={
            still
              ? { duration: 0 }
              : { duration: bar.seconds * 1.6, repeat: Infinity, ease: "easeInOut", delay: i * 0.12 }
          }
          className="block h-full w-[2.5px] origin-center rounded-full bg-current"
        />
      ))}
    </span>
  );
}
