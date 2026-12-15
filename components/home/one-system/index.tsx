import { Reveal } from "@/components/ui/reveal";
import { SectionHeading } from "@/components/ui/section-heading";
import { Handoffs } from "./handoffs";
import { Languages } from "./languages";
import { Orders } from "./orders";
import { Questions } from "./questions";
import { Reservations } from "./reservations";

/**
 * Home 4 · One system for every call. After the open section above, a grid.
 * Five uneven tiles: orders leads, languages stands tall beside it, the
 * handoff runs the full width underneath. Each holds one small object.
 */
export function OneSystem() {
  return (
    <section id="one-system" className="bg-white py-24 lg:py-36">
      <div className="container-site">
        <SectionHeading
          size="lg"
          title="One system for every call"
          line="Orders, reservations, questions and handoffs, in 20+ languages."
        />

        <div className="mt-14 grid gap-4 md:grid-cols-2 lg:mt-20 lg:grid-cols-3 lg:gap-5">
          <Reveal amount={0.2} className="md:col-span-2 lg:row-start-1">
            <Orders />
          </Reveal>
          <Reveal amount={0.2} delay={0.08} className="lg:col-start-1 lg:row-start-2">
            <Reservations />
          </Reveal>
          <Reveal amount={0.2} delay={0.16} className="lg:col-start-2 lg:row-start-2">
            <Questions />
          </Reveal>
          <Reveal amount={0.2} className="md:col-span-2 lg:col-span-3 lg:row-start-3">
            <Handoffs />
          </Reveal>
          <Reveal
            amount={0.15}
            delay={0.12}
            className="md:col-span-2 lg:col-span-1 lg:col-start-3 lg:row-span-2 lg:row-start-1"
          >
            <Languages />
          </Reveal>
        </div>
      </div>
    </section>
  );
}
