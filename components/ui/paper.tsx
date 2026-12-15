import { cn } from "@/lib/utils";

/** A frosted pane that sits on a paper backdrop. Add the radius and padding where it is used. */
export const paperGlass =
  "bg-white/55 ring-1 ring-white/70 backdrop-blur-2xl " +
  "shadow-[0_24px_60px_-32px_rgb(11_11_12/0.38),inset_0_1px_0_rgb(255_255_255/0.9)]";

export const GRAIN =
  "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>\")";

/**
 * The backdrop glass sits on: warm paper tones, a pool of light, a pool of
 * shade, fine grain. Fills its nearest positioned ancestor, which should
 * also be `isolate`. `tone="tile"` is a lighter sheet with no shade, for
 * small surfaces that sit several to a view.
 */
export function PaperBackdrop({ tone = "wall", className }: { tone?: "wall" | "tile"; className?: string }) {
  const tile = tone === "tile";
  return (
    <div
      aria-hidden
      className={cn(
        "pointer-events-none absolute inset-0 -z-10 overflow-hidden",
        tile
          ? "bg-[linear-gradient(135deg,#f7f5f0_0%,#efebe4_55%,#e6e0d6_100%)]"
          : "bg-[linear-gradient(135deg,#f4f1eb_0%,#e7e2d9_52%,#d5cfc3_100%)]",
        className,
      )}
    >
      <div className="absolute -left-[12%] -top-[35%] aspect-square w-[max(62%,620px)] bg-[radial-gradient(closest-side,rgb(255_255_255/0.95),rgb(255_255_255/0))]" />
      {!tile && (
        <div className="absolute -bottom-[45%] -right-[10%] aspect-square w-[max(70%,700px)] bg-[radial-gradient(closest-side,rgb(11_11_12/0.22),rgb(11_11_12/0))]" />
      )}
      <div
        className={cn(
          "absolute aspect-square bg-[radial-gradient(closest-side,rgb(188_178_160/0.55),rgb(188_178_160/0))]",
          tile
            ? "-bottom-[30%] -right-[10%] w-[max(60%,460px)] opacity-70"
            : "left-[38%] top-[20%] w-[max(46%,560px)]",
        )}
      />
      <div
        className="absolute inset-0 opacity-[0.06] mix-blend-multiply"
        style={{ backgroundImage: GRAIN }}
      />
    </div>
  );
}
