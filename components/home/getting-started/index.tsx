import Link from "next/link";
import { Reveal } from "@/components/ui/reveal";
import { SectionHeading } from "@/components/ui/section-heading";
import { fits } from "./data";
import { Timeline } from "./timeline";

/**
 * Home 9 · Plugs into what you run. A light, open section with no container:
 * the heading, the three things it fits into as one quiet row, and then the
 * only picture, a single line across the page that stands for the two weeks
 * from yes to live, with the four steps along it. See `Timeline`. Behind it
 * all, faintly, the contour lines of a map. They are not this section's
 * own: `Ground` draws them under this section and the two after it as one,
 * which is why this one has no background of its own to cover them.
 */
export function GettingStarted() {
  return (
    <section id="getting-started" className="relative overflow-x-clip pb-20 pt-24 lg:pb-28 lg:pt-36">
      <div className="container-site">
        <Reveal amount={0.6}>
          <SectionHeading
            size="lg"
            title="Plugs into what you run"
            line="Your POS, your number, your menu. Live in about two weeks."
          />
          <ul className="mx-auto mt-9 flex w-fit flex-col items-center gap-2.5 text-[16.5px] font-medium text-ink sm:flex-row sm:gap-0 sm:divide-x sm:divide-ink/10">
            {fits.map((fit) => (
              <li key={fit} className="sm:px-7">
                {fit}
              </li>
            ))}
          </ul>
        </Reveal>

        <Timeline />

        <Reveal>
          <p className="mt-14 text-center text-[15.5px] text-ink-2 lg:mt-20">
            Not sure about your setup?{" "}
            <Link
              href="/contact"
              className="font-medium text-ink underline decoration-ink/25 underline-offset-4 transition-colors duration-200 hover:decoration-ink"
            >
              Tell us what you run
            </Link>
            . We&apos;ll check before you commit.
          </p>
        </Reveal>
      </div>
    </section>
  );
}
