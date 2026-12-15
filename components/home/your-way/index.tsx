import { SectionHeading } from "@/components/ui/section-heading";
import { Concepts } from "./concepts";
import { Steam } from "./steam";

/**
 * Home 5 · Made for the way you run. No container: the section sits in the
 * same steam and light the page opens on, and holds one thing, a call at
 * your kind of restaurant with the points pinned to it. See `Concepts`.
 */
export function YourWay() {
  return (
    <section id="your-way" className="relative isolate overflow-x-clip bg-white py-24 lg:py-36">
      <Steam />
      <div className="container-site">
        <SectionHeading
          size="lg"
          title="Made for the way you run"
          line="Pizza counter or fine dining room, it's built around how you work."
        />
        <div className="mt-10 lg:mt-14">
          <Concepts />
        </div>
      </div>
    </section>
  );
}
