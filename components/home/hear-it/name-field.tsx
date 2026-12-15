"use client";

import { Pencil } from "lucide-react";
import { motion } from "motion/react";
import type { Concept } from "@/lib/toy";
import { cn } from "@/lib/utils";

type Props = {
  concept: Concept;
  /** The visitor's own restaurant name. Empty means the sample's name shows. */
  name: string;
  onName: (value: string) => void;
  /** During a call the name cannot be changed. */
  locked?: boolean;
  className?: string;
};

/**
 * Who you are calling, once, above the lens. The name is also the field:
 * it shows the sample's until the visitor types their own over it. Set a
 * step below the headline on purpose, so the section has one loud line.
 */
export function NameField({ concept, name, onName, locked, className }: Props) {
  return (
    <motion.div
      key={concept.id}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
      className={cn("flex flex-col items-center", className)}
    >
      <p className="text-[12px] font-medium uppercase tracking-[0.18em] text-[color:var(--toy-fg-2)]">
        {concept.label}
      </p>
      <div className="group relative mt-1 inline-grid max-w-[min(84vw,640px)] font-semibold tracking-[-0.02em] text-[color:var(--toy-fg)] [font-size:clamp(1.375rem,2.3vw,1.875rem)]">
        {/* Sizes the field to its text. */}
        <span
          aria-hidden
          className="invisible col-start-1 row-start-1 overflow-hidden whitespace-pre border-b-2 border-transparent px-2 py-1"
        >
          {name || concept.name}
        </span>
        <label htmlFor="toy-name" className="sr-only">
          Restaurant name. Type your own to hear it answer as yours.
        </label>
        <input
          id="toy-name"
          type="text"
          size={1}
          value={name}
          onChange={(e) => onName(e.target.value)}
          placeholder={concept.name}
          readOnly={locked}
          tabIndex={locked ? -1 : undefined}
          maxLength={40}
          autoComplete="organization"
          spellCheck={false}
          className={cn(
            "col-start-1 row-start-1 w-full min-w-0 border-b-2 border-transparent bg-transparent px-2 py-1 text-center outline-none",
            "transition-[border-color] duration-200 placeholder:text-current placeholder:opacity-100",
            locked
              ? "cursor-default"
              : "hover:border-[color:var(--toy-rule)] focus:border-[color:var(--toy-fg)] focus:placeholder:opacity-25",
          )}
        />
        {/* A quiet cue that the name can be typed over. */}
        <Pencil
          aria-hidden
          strokeWidth={2}
          className={cn(
            "pointer-events-none absolute left-full top-1/2 ml-0.5 size-[15px] -translate-y-1/2 text-[color:var(--toy-fg-2)] transition-opacity duration-200",
            locked || name ? "opacity-0" : "opacity-70 group-hover:opacity-100 group-focus-within:opacity-0",
          )}
        />
      </div>
    </motion.div>
  );
}
