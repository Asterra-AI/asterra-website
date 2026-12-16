import type Lenis from "lenis";
import { animate } from "motion/react";

/** The site's smooth scrolling, while it is running. See `components/providers/smooth-scroll.tsx`. */
let smoother: Lenis | undefined;
export function setSmoother(lenis: Lenis | undefined) {
  smoother = lenis;
}

type Ease = (t: number) => number;
/** Quick away, slow to land: for a scroll that answers a press from somewhere else on the page. */
const easeOut: Ease = (t) => 1 - Math.pow(1 - t, 3);
/** Slow away, slow to land: for a short glide between two places in the same section. */
export const easeInOut: Ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/** The eased scroll now under way, so a new one can take over from it. */
let under: ReturnType<typeof animate> | undefined;

/**
 * Eased scroll to a place down the page. The place is asked for again every
 * frame, so content that resizes during the scroll (scroll-driven sections)
 * can't make it land short.
 */
export function scrollToY(
  target: () => number,
  {
    duration = 0.8,
    instant = false,
    ease = easeOut,
  }: { duration?: number; instant?: boolean; ease?: Ease } = {},
) {
  // Steps must apply immediately, whatever `scroll-behavior` says.
  const jump = (y: number) => window.scrollTo({ top: y, behavior: "instant" });
  under?.stop();
  // Whatever glide the wheel had left is dropped, or it would pull against this one.
  smoother?.reset();
  if (instant) {
    jump(target());
    return;
  }
  let prev = 0;
  under = animate(0, 1, {
    duration,
    ease: "linear",
    onUpdate: (t) => {
      const e = ease(t);
      const step = prev >= 1 ? 1 : (e - prev) / (1 - prev);
      prev = e;
      jump(window.scrollY + (target() - window.scrollY) * step);
    },
    onComplete: () => jump(target()),
  });
}

/** Eased scroll that lands an element at `offset` px from the top of the viewport. */
export function scrollToElement(el: HTMLElement, { offset = 0, duration = 0.8, instant = false } = {}) {
  scrollToY(() => el.getBoundingClientRect().top + window.scrollY - offset, { duration, instant });
}
