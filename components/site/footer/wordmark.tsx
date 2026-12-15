"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { useReducedMotion } from "@/lib/use-reduced-motion";
import { cn } from "@/lib/utils";
import { FOOT, INK, LEAST, startLight, UNDER } from "./light";

const WORD = "/brand/wordmark.svg";

/** The word cut out of a fade from dim to white, for the browsers and moments that have no lit picture. */
const plain: CSSProperties = {
  backgroundImage: "linear-gradient(to right, rgb(255 255 255 / 0.1), rgb(255 255 255 / 0.95) 82%)",
  maskImage: `url(${WORD})`,
  WebkitMaskImage: `url(${WORD})`,
  maskSize: "100% 100%",
  WebkitMaskSize: "100% 100%",
  maskRepeat: "no-repeat",
  WebkitMaskRepeat: "no-repeat",
  // Wider than the container by the picture's empty margins, so the drawing itself runs edge to edge.
  width: `${100 / (INK[1] - INK[0])}%`,
  marginLeft: `${(-INK[0] / (INK[1] - INK[0])) * 100}%`,
  // Down, so the letters stand the same little way above the page's end as the lit ones do: the picture's
  // empty foot, all but that much of it, hangs below the stage.
  transform: `translateY(calc(${(1 - FOOT) * 100}% - max(${LEAST}px, ${UNDER * 100}%)))`,
};

/**
 * The last thing on the page: the name, very large, in the dark, with a
 * light coming in from the right. See `light.ts` for the picture itself.
 *
 * Underneath it is the same word done plainly, in the same place. That is
 * what shows until the lit picture is ready, and what stays where it never
 * will be. The canvas fades in over it. It is decoration: the name is said
 * in words in the row above.
 */
export function Wordmark() {
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const still = !!useReducedMotion();
  const [lit, setLit] = useState(false);

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    return startLight(el, WORD, still, () => setLit(true));
  }, [still]);

  return (
    <div aria-hidden className="relative h-[clamp(190px,35.7vw,504px)] overflow-hidden">
      {/* Sized and placed as `place` in light.ts does it. */}
      <div className="container-site absolute inset-0 flex items-end">
        <div style={plain} className="aspect-[238/72] shrink-0" />
      </div>
      <canvas
        ref={canvas}
        className={cn(
          "absolute inset-0 size-full transition-opacity duration-700",
          lit ? "opacity-100" : "opacity-0",
        )}
      />
    </div>
  );
}
