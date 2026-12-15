import { Reveal } from "@/components/ui/reveal";
import { SectionHeading } from "@/components/ui/section-heading";
import { Walk } from "./walk";

/**
 * Home 8 · Built to get it right. A light section in two columns that line
 * up: a picture on a paper wall on the left; on the right the heading and,
 * under it, the four checks as a quiet list the heading leads. On a screen
 * with room the section holds while you scroll: the focus moves down the
 * list and each check's picture comes up from below over the last. See `Walk`.
 */
export function Accuracy() {
  return (
    <section id="accuracy" className="bg-white">
      <Walk>
        <Reveal amount={0.6}>
          <SectionHeading
            size="lg"
            title="Built to get it right"
            line="It reads from your systems, not from memory."
            className="lg:items-start lg:text-left"
          />
        </Reveal>
      </Walk>
    </section>
  );
}
