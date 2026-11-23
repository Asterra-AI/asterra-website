"use client";

import { Search } from "lucide-react";
import { motion, useMotionValue, useTransform, type MotionStyle, type MotionValue } from "motion/react";
import { useState, type FormEvent } from "react";
import { springs } from "@/lib/motion";
import { heroName } from "@/lib/hero-name";
import { scrollToElement } from "@/lib/scroll";
import { HERO_SUBMIT_EVENT, TOY_ANCHOR } from "@/lib/site";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { useReducedMotion } from "@/lib/use-reduced-motion";

/** `tone`: 0 while the hero is still white, 1 once the video is in. Colours cross-fade between the two. */
export function HeroSearch({ className, tone }: { className?: string; tone?: MotionValue<number> }) {
  const [value, setValue] = useState("");
  const fallback = useMotionValue(1);
  const t = tone ?? fallback;
  const fg = useTransform(t, [0, 1], ["#0b0b0c", "#ffffff"]);
  const placeholder = useTransform(t, [0, 1], ["rgba(11, 11, 12, 0.45)", "rgba(255, 255, 255, 0.65)"]);
  const barBg = useTransform(t, [0, 1], ["rgba(11, 11, 12, 0.05)", "rgba(11, 11, 12, 0)"]);
  const barEdge = useTransform(
    t,
    [0, 1],
    ["inset 0 0 0 1px rgba(11, 11, 12, 0.12)", "inset 0 0 0 1px rgba(11, 11, 12, 0)"],
  );
  const btnBg = useTransform(t, [0, 1], ["#0b0b0c", "#ffffff"]);
  const btnFg = useTransform(t, [0, 1], ["#ffffff", "#0b0b0c"]);
  const [focused, setFocused] = useState(false);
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
      role="search"
      onSubmit={onSubmit}
      onFocus={() => setFocused(true)}
      onBlur={(e) => setFocused(e.currentTarget.contains(e.relatedTarget as Node))}
      whileHover={{ scale: 1.02 }}
      animate={{ scale: focused ? 1.02 : 1 }}
      transition={springs.hover}
      style={
        {
          backgroundColor: barBg,
          boxShadow: barEdge,
          color: fg,
          "--ph": placeholder,
          "--btn-bg": btnBg,
          "--btn-fg": btnFg,
        } as unknown as MotionStyle
      }
      className={cn(
        "glass-dark flex h-16 w-full max-w-[540px] items-center rounded-[26px] p-2 pl-4 sm:pl-5",
        "bg-[linear-gradient(180deg,rgb(255_255_255/0.16),rgb(255_255_255/0.08))]",
        "focus-within:bg-white/15",
        className,
      )}
    >
      <Search aria-hidden strokeWidth={2.25} className="size-5 shrink-0 opacity-80" />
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
        className="min-w-0 flex-1 bg-transparent px-3 text-[16px] text-[color:inherit] outline-none placeholder:text-[color:var(--ph)] sm:text-[17px]"
      />
      <Button
        type="submit"
        variant="white"
        size="lg"
        className="h-12 shrink-0 bg-[var(--btn-bg)] px-4 text-[15px] text-[color:var(--btn-fg)] hover:bg-[var(--btn-bg)] hover:opacity-90 sm:px-6 sm:text-base"
      >
        Hear it answer
      </Button>
    </motion.form>
  );
}
