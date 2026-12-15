"use client";

import dynamic from "next/dynamic";
import { useInView } from "motion/react";
import { useRef } from "react";
import { SectionHeading } from "@/components/ui/section-heading";
import { onInk } from "./tone";

/** Loads the interactive toy only when the visitor scrolls near it. */
const Toy = dynamic(() => import("./toy").then((m) => m.Toy), { ssr: false, loading: () => <ToySkeleton /> });

export const toyHeading = {
  title: "Hear it for yourself",
  line: "Pick a restaurant and call it, just like your customers would.",
};

export function ToyGate() {
  const ref = useRef<HTMLDivElement | null>(null);
  const near = useInView(ref, { once: true, margin: "900px 0px" });
  return <div ref={ref}>{near ? <Toy /> : <ToySkeleton />}</div>;
}

/** Keeps the headline in the HTML and holds the space while the toy loads. */
export function ToySkeleton() {
  return (
    <div className="flex flex-col items-center">
      <div className="container-site">
        <SectionHeading size="lg" tone={onInk ? "light" : "dark"} {...toyHeading} />
      </div>
      <div className="mt-12 h-[370px] w-full lg:mt-14 lg:h-[410px]" />
    </div>
  );
}
