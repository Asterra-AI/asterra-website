import type { CSSProperties } from "react";

export type ToyTone = "ink" | "white";

/**
 * The stage the toy sits on. One setting: every colour in the section comes
 * from the variables below, so changing this line changes all of it.
 */
export const toyTone = "ink" as ToyTone;

const tones: Record<ToyTone, Record<`--${string}`, string>> = {
  ink: {
    "--toy-bg": "#0b0b0c",
    /** The slab lifts off the page, with a hairline of light round its edge. */
    "--toy-slab-shadow":
      "0 44px 80px -44px rgb(11 11 12 / 0.6), 0 10px 24px -14px rgb(11 11 12 / 0.4), inset 0 0 0 1px rgb(255 255 255 / 0.07)",
    "--toy-fg": "#ffffff",
    "--toy-fg-2": "rgb(255 255 255 / 0.62)",
    "--toy-rule": "rgb(255 255 255 / 0.28)",
    /** The voice line, as the comma-separated RGB the canvas needs. */
    "--voice-line": "255, 255, 255",
    /** The pool of light behind the lens. */
    "--toy-glow": "rgb(255 244 228 / 0.075)",
    "--toy-glass": "rgb(255 255 255 / 0.07)",
    "--toy-glass-ring": "rgb(255 255 255 / 0.24)",
    "--toy-glass-shadow":
      "0 30px 60px -24px rgb(0 0 0 / 0.9), inset 0 1px 0 rgb(255 255 255 / 0.3), inset 0 -14px 28px -18px rgb(255 255 255 / 0.1)",
    /** The call button at rest, and once a call is on. */
    "--toy-call-bg": "#ffffff",
    "--toy-call-fg": "#0b0b0c",
    "--toy-call-shadow": "0 14px 34px -12px rgb(255 255 255 / 0.35)",
    "--toy-live-bg": "rgb(255 255 255 / 0.12)",
    "--toy-live-fg": "#ffffff",
    "--toy-live-shadow": "inset 0 0 0 1px rgb(255 255 255 / 0.22)",
  },
  white: {
    "--toy-bg": "#ffffff",
    "--toy-slab-shadow": "0 30px 60px -40px rgb(11 11 12 / 0.25), inset 0 0 0 1px rgb(11 11 12 / 0.06)",
    "--toy-fg": "#0b0b0c",
    "--toy-fg-2": "#5c5a55",
    "--toy-rule": "rgb(11 11 12 / 0.22)",
    "--voice-line": "11, 11, 12",
    "--toy-glow": "rgb(188 178 160 / 0.3)",
    "--toy-glass": "rgb(255 255 255 / 0.3)",
    "--toy-glass-ring": "rgb(11 11 12 / 0.06)",
    "--toy-glass-shadow":
      "0 30px 60px -28px rgb(11 11 12 / 0.5), inset 0 1px 0 rgb(255 255 255 / 0.95), inset 0 -14px 28px -18px rgb(11 11 12 / 0.12)",
    "--toy-call-bg": "#0b0b0c",
    "--toy-call-fg": "#ffffff",
    "--toy-call-shadow": "0 14px 30px -14px rgb(11 11 12 / 0.7)",
    "--toy-live-bg": "#ffffff",
    "--toy-live-fg": "#0b0b0c",
    "--toy-live-shadow": "0 14px 30px -16px rgb(11 11 12 / 0.45), 0 0 0 1px rgb(11 11 12 / 0.06)",
  },
};

export const toyStyle = tones[toyTone] as CSSProperties;
/** Section headings and buttons take a tone of their own. */
export const onInk = toyTone === "ink";
