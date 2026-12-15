"use client";

import { AnimatePresence, motion, useInView } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "@/lib/use-reduced-motion";
import { Tile, TileText } from "./tile";

const languages = [
  { code: "en", name: "English" },
  { code: "fr", name: "Français" },
  { code: "es", name: "Español" },
  { code: "ar", name: "العربية" },
  { code: "tr", name: "Türkçe" },
  { code: "zh", name: "中文" },
  { code: "pa", name: "ਪੰਜਾਬੀ" },
];

const n = languages.length;
const half = (n - 1) / 2;
const mod = (v: number) => ((v % n) + n) % n;
const INK = "#0b0b0c";
const GREY = "#8a8780";
const glide = { type: "spring", stiffness: 150, damping: 24, mass: 1 } as const;

/**
 * Languages. The word stack from "You already know these numbers", small:
 * the language in focus is in ink at full size, the rest grey and smaller.
 * It turns on its own, the way a caller switches mid-sentence.
 */
export function Languages() {
  const ref = useRef<HTMLDivElement | null>(null);
  const inView = useInView(ref, { amount: 0.3 });
  const reduceMotion = useReducedMotion();
  const [turn, setTurn] = useState(0);
  const [height, setHeight] = useState(520);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setHeight(entry.contentRect.height));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (!inView || reduceMotion) return;
    const id = setInterval(() => setTurn((t) => t + 1), 1900);
    return () => clearInterval(id);
  }, [inView, reduceMotion]);

  const row = Math.max(50, Math.min(92, height / 6.2));

  return (
    <Tile>
      <TileText title="Speaks 20+ languages" line="Callers switch mid-sentence. It switches with them." />

      <div
        ref={ref}
        role="img"
        aria-label="English, French, Spanish, Arabic, Turkish, Chinese, Punjabi and more"
        className="relative min-h-[300px] flex-1 overflow-hidden [mask-image:linear-gradient(to_bottom,transparent,black_24%,black_76%,transparent)]"
      >
        <AnimatePresence initial={false}>
          {languages.map((language, i) => {
            const u = i - turn;
            const o = mod(u + half) - half;
            const lap = Math.floor((u + half) / n);
            const focus = o === 0;
            return (
              <motion.div
                // A language that leaves the top comes back as a new arrival at the bottom.
                key={`${language.code}:${lap}`}
                aria-hidden
                initial={{ y: o * row, opacity: 0 }}
                animate={{ y: o * row, opacity: 1 }}
                exit={{ opacity: 0, transition: { duration: 0.25 } }}
                transition={reduceMotion ? { duration: 0 } : glide}
                style={{ height: row, marginTop: -row / 2 }}
                className="absolute inset-x-0 top-1/2 flex items-center justify-center"
              >
                <motion.span
                  lang={language.code}
                  initial={false}
                  animate={{ scale: focus ? 1 : 0.62, color: focus ? INK : GREY }}
                  transition={reduceMotion ? { duration: 0 } : glide}
                  style={{ fontSize: row * 0.6 }}
                  className="type-display whitespace-nowrap"
                >
                  {language.name}
                </motion.span>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </Tile>
  );
}
