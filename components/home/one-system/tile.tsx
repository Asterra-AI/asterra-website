import type { ReactNode } from "react";
import { PaperBackdrop } from "@/components/ui/paper";
import { cn } from "@/lib/utils";

/** One cell of the grid: a small paper stage. Its object sits on it, often running off an edge. */
export function Tile({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <article
      className={cn(
        "relative isolate flex h-full flex-col overflow-hidden rounded-[32px] text-ink",
        className,
      )}
    >
      <PaperBackdrop tone="tile" />
      {children}
    </article>
  );
}

/** A tile's words: a title a step below the section headline, and one line. Never a paragraph. */
export function TileText({ title, line, className }: { title: string; line: string; className?: string }) {
  return (
    <div className={cn("relative z-20 p-7 sm:p-9", className)}>
      <h3 className="font-semibold leading-tight tracking-[-0.02em] [font-size:clamp(1.375rem,2vw,1.625rem)]">
        {title}
      </h3>
      <p className="mt-2 max-w-[36ch] text-pretty text-[15.5px] leading-relaxed text-ink-2">{line}</p>
    </div>
  );
}

export const eyebrow = "text-[11.5px] font-medium uppercase tracking-[0.18em] text-ink-2";
