import Link from "next/link";
import { Reveal } from "@/components/ui/reveal";
import { SectionHeading } from "@/components/ui/section-heading";
import { DemoButton } from "./demo-button";

/** A half oval of white light hanging from the top edge: brightest where it meets the edge, gone at its rim. */
const GLOW =
  "radial-gradient(ellipse 50% 100% at 50% 0%, rgb(255 255 255 / 0.09), rgb(255 255 255 / 0.035) 42%, rgb(255 255 255 / 0) 100%)";

/**
 * Home, last · Hear it as your restaurant. The page ends in the dark, and
 * the dark starts on a clean edge, with a faint light on it from above. In
 * it: the headline, its line and one button, which goes to the demo page,
 * where the form lives, and under the button one quiet line about price
 * that leads to the pricing page. Behind it the contour lines of the section
 * before carry on, now light on dark. The footer follows on the same ground,
 * so the two read as one closing.
 */
export function FinalCta() {
  return (
    <section id="build-my-demo" className="relative overflow-hidden pb-28 pt-32 text-white lg:pb-40 lg:pt-44">
      {/*
        The dark, on a layer of its own, and on it a faint light from above: both lie behind the contour lines
        that `Ground` carries down from the section before, which is why the section itself has no background.
      */}
      <div aria-hidden className="absolute inset-0 -z-20 bg-ink" />
      <div
        aria-hidden
        style={{ backgroundImage: GLOW }}
        className="pointer-events-none absolute left-1/2 top-0 -z-20 h-[clamp(260px,42vh,420px)] w-[clamp(720px,100%,1500px)] -translate-x-1/2"
      />
      <div className="container-site flex flex-col items-center text-center">
        <Reveal amount={0.6} className="flex flex-col items-center">
          <SectionHeading
            size="lg"
            tone="light"
            title="Hear it as your restaurant"
            line="Free, built on your menu, ready in 48 hours."
          />
          <DemoButton className="mt-12" />
          {/* Small and grey on purpose: the line under the headline is the one that speaks; this one only points. */}
          <p className="mt-7 text-[13.5px] text-white/45">
            Plans from $150/month.{" "}
            <Link
              href="/pricing"
              className="whitespace-nowrap text-white/70 underline decoration-white/25 underline-offset-4 transition-colors duration-200 hover:text-white hover:decoration-white focus-visible:outline-white"
            >
              See pricing
            </Link>
          </p>
        </Reveal>
      </div>
    </section>
  );
}
