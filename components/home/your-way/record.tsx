"use client";

import { Check, Phone } from "lucide-react";
import { motion } from "motion/react";
import { paperGlass } from "@/components/ui/paper";
import type { ConceptTab, RecordRow } from "@/lib/concept-tabs";
import { springs } from "@/lib/motion";
import { cn } from "@/lib/utils";

const rise = { duration: 0.5, ease: [0.16, 1, 0.3, 1] as const };
const bead =
  "block size-[18px] shrink-0 rounded-full bg-white shadow-[0_6px_12px_-5px_rgb(11_11_12/0.45),inset_0_-3px_5px_-2px_rgb(11_11_12/0.14)] ring-1 ring-ink/10";

/**
 * One call, as it ends up on record: who it was to, each thing that happened,
 * and what it got done. The concept's three points are not listed beside it.
 * Each is pinned to the line that proves it, by a bead on the edge of the
 * card and a hairline out to the words. On a narrow screen there is no room
 * beside the card, so the point sits under its line instead.
 */
export function CallRecord({ concept, still }: { concept: ConceptTab; still: boolean }) {
  const { record, points } = concept;
  const land = (order: number) => ({
    initial: still ? false : ({ opacity: 0, y: 10 } as const),
    animate: { opacity: 1, y: 0 },
    transition: { ...rise, delay: still ? 0 : 0.06 + order * 0.07 },
  });

  return (
    <div className={cn(paperGlass, "relative rounded-[28px] p-6 text-left text-ink sm:p-7")}>
      <motion.div {...land(0)} className="flex items-center gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-ink text-white">
          <Phone aria-hidden className="size-[17px]" strokeWidth={2} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[16px] font-semibold leading-tight">{record.restaurant}</p>
          <p className="mt-0.5 text-[13px] text-ink-2">{record.kind}</p>
        </div>
        <p className="shrink-0 self-start text-[13px] tabular-nums text-ink-2">{record.when}</p>
      </motion.div>

      <ul className="mt-5">
        {record.rows.map((row, i) => (
          <motion.li key={row.main} {...land(i + 1)} className="relative border-t border-ink/[0.08] py-3.5">
            <Row row={row} />
            {row.proves !== undefined && (
              <Pin
                text={points[row.proves]}
                side={row.proves === 1 ? "right" : "left"}
                order={row.proves}
                still={still}
              />
            )}
          </motion.li>
        ))}
      </ul>

      <motion.div
        {...land(record.rows.length + 1)}
        className="flex items-center gap-3 border-t border-ink/[0.08] pt-4"
      >
        <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-ink text-white">
          <Check aria-hidden className="size-3.5" strokeWidth={3} />
        </span>
        <p className="flex-1 text-[15.5px] font-semibold">{record.outcome}</p>
        {record.total && <p className="text-[15.5px] font-semibold tabular-nums">{record.total}</p>}
      </motion.div>
    </div>
  );
}

function Row({ row }: { row: RecordRow }) {
  return (
    <>
      <div className="flex items-baseline justify-between gap-4">
        <span className="text-[15.5px] font-medium">{row.main}</span>
        {row.toggle ? (
          <span className="flex shrink-0 items-center gap-2 self-center text-[14px] text-ink-2">
            {row.value}
            <span aria-hidden className="flex h-5 w-9 items-center justify-end rounded-full bg-ink p-0.5">
              <span className="block size-4 rounded-full bg-white" />
            </span>
          </span>
        ) : (
          row.value && <span className="shrink-0 text-[14.5px] tabular-nums text-ink-2">{row.value}</span>
        )}
      </div>
      {row.sub && <p className="mt-0.5 text-[13.5px] text-ink-2">{row.sub}</p>}
    </>
  );
}

/** A point, pinned to its line. */
function Pin({
  text,
  side,
  order,
  still,
}: {
  text: string;
  side: "left" | "right";
  order: number;
  still: boolean;
}) {
  const right = side === "right";
  const wait = still ? 0 : 0.55 + order * 0.16;
  return (
    <>
      {/* Beside the card: bead on its edge, a hairline, the words. */}
      <div
        className={cn(
          "pointer-events-none absolute top-1/2 hidden -translate-y-1/2 items-center lg:flex",
          right ? "left-full ml-7" : "right-full mr-7 flex-row-reverse",
        )}
      >
        <motion.span
          aria-hidden
          initial={still ? false : { scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ ...springs.hover, delay: wait }}
          className={cn(bead, "-mx-[9px]")}
        />
        <motion.span
          aria-hidden
          initial={still ? false : { scaleX: 0 }}
          animate={{ scaleX: 1 }}
          transition={{ duration: still ? 0 : 0.5, ease: [0.25, 1, 0.5, 1], delay: wait + 0.08 }}
          className={cn("block h-px w-12 bg-ink/30 xl:w-20", right ? "origin-left" : "origin-right")}
        />
        <motion.p
          initial={still ? false : { opacity: 0, x: right ? -8 : 8 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ ...rise, delay: wait + 0.22 }}
          className={cn(
            "w-[190px] text-pretty text-[16.5px] font-semibold leading-snug tracking-[-0.01em] text-ink xl:w-[230px] xl:text-[18px]",
            right ? "pl-4 text-left" : "pr-4 text-right",
          )}
        >
          {text}
        </motion.p>
      </div>
      {/* Under its line, where there is no room beside. */}
      <p className="mt-2 flex items-start gap-2.5 text-[14px] font-semibold leading-snug text-ink lg:hidden">
        <span aria-hidden className={cn(bead, "mt-px size-3.5")} />
        {text}
      </p>
    </>
  );
}
