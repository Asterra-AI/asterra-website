import { Reveal } from "@/components/ui/reveal";
import { SectionHeading } from "@/components/ui/section-heading";
import { Figures } from "./figures";

/**
 * Home 7 · Proof. A quiet section between two dark ones: a heading, then
 * four figures, two by two, each with a quarter of the space to itself. No
 * container and no picture: the figures are large enough to be the picture.
 */
export function Proof() {
  return (
    <section id="proof" className="bg-white py-24 lg:py-32">
      <div className="container-site">
        <Reveal amount={0.6}>
          <SectionHeading size="lg" title="What changes when Asterra picks up" />
        </Reveal>
        <Figures />
      </div>
    </section>
  );
}
