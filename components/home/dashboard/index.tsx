import { Reveal } from "@/components/ui/reveal";
import { SectionHeading } from "@/components/ui/section-heading";
import { Scene } from "./scene";

/**
 * Home 6 · Watch your phone work. The page's second dark beat: the dark
 * runs edge to edge and the only thing in it is the object itself, the
 * product on a tablet, lit and working. On a screen with room, the section
 * holds while you scroll and the tablet is walked round. See `Scene`.
 *
 * `overflow-clip`, not `overflow-hidden`: the scene holds itself in place
 * with `position: sticky`, which a hidden overflow here would switch off.
 */
export function Dashboard() {
  return (
    <section id="dashboard" className="relative isolate overflow-clip bg-ink">
      <Scene>
        <Reveal amount={0.6}>
          <SectionHeading
            size="lg"
            tone="light"
            title="Watch your phone work"
            line="Every call, recording and order, live, at every location."
          />
        </Reveal>
      </Scene>
    </section>
  );
}
