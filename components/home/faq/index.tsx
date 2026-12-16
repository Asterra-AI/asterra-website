import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Reveal } from "@/components/ui/reveal";
import { SectionHeading } from "@/components/ui/section-heading";
import { Questions } from "./questions";

/**
 * Home 10 · Questions, answered. The last white section, and the plainest:
 * the heading on the left with the way to the full list under it, the six
 * questions on the right as rows between hairlines. No container and no
 * picture. It lies on the same ground as the sections either side of it
 * (see `Ground`): the contour lines are taken from behind the words and
 * gather in the open corner under the heading, where they cross into the
 * dark of the call to action.
 */
export function Faq() {
  return (
    <section id="faq" className="relative pb-28 pt-20 lg:pb-48 lg:pt-28">
      <div className="container-site lg:grid lg:grid-cols-12 lg:grid-rows-[auto_1fr] lg:gap-x-8">
        <Reveal amount={0.6} className="lg:col-span-5">
          <div data-clear className="w-fit">
            <SectionHeading size="lg" align="left" title="Questions, answered" />
          </div>
        </Reveal>
        <Reveal
          amount={0.2}
          className="mt-10 lg:col-span-7 lg:col-start-6 lg:row-span-2 lg:row-start-1 lg:mt-0"
        >
          <Questions />
        </Reveal>
        <Reveal amount={0.6} className="mt-2 lg:col-span-5 lg:row-start-2 lg:mt-9">
          {/* Marked too: the button is see-through, and a line running under it would show in it. */}
          <div data-clear className="w-fit">
            <Button href="/faq" variant="secondary">
              All questions
              <ArrowRight aria-hidden className="size-4" strokeWidth={2} />
            </Button>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
