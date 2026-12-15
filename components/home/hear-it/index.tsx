import { TOY_ANCHOR } from "@/lib/site";
import { DarkGlass, Stage } from "./stage";
import { onInk, toyStyle } from "./tone";
import { ToyGate } from "./toy-gate";

/**
 * Home 3 · Hear it for yourself. The hero's search bar scrolls here.
 * The page's first dark beat: an ink slab for the one thing on the page you
 * can use. Paper stays a material for objects (the card above, the tiles
 * below), never a section background. The slab opens out of the hero's
 * frame and draws back into it (see `Stage`); inside there is no container,
 * and the phone line runs the full width.
 */
export function HearIt() {
  return (
    <Stage
      id={TOY_ANCHOR}
      style={toyStyle}
      backdrop={onInk ? <DarkGlass /> : null}
      className="py-24 lg:py-36"
    >
      <ToyGate />
    </Stage>
  );
}
