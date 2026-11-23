import { PaperBackdrop } from "@/components/ui/paper";
import { TOY_ANCHOR } from "@/lib/site";
import { ToyGate } from "./toy-gate";

/**
 * Home 3 · Hear it for yourself. The hero's search bar scrolls here.
 * The page turns to paper for this section and back to white after it. There
 * is no container: the names and the phone line run the full width.
 */
export function HearIt() {
  return (
    <section
      id={TOY_ANCHOR}
      className="relative isolate scroll-mt-16 overflow-hidden bg-white py-28 lg:py-40"
    >
      <PaperBackdrop className="[mask-image:linear-gradient(to_bottom,transparent,black_24%,black_80%,transparent)]" />
      <ToyGate />
    </section>
  );
}
