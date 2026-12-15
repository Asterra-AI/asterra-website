"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Contours } from "@/components/ui/contours";

type Tone = { rgb: string; strength: number };
/** The lines on white: a warm grey, the tone of the site's paper. */
const ON_WHITE: Tone = { rgb: "124, 112, 92", strength: 0.4 };
/** The same lines once they cross onto the dark: a light grey. */
const ON_INK: Tone = { rgb: "236, 234, 230", strength: 0.2 };
/** The tint is painted at half size and stretched: it is all soft edges but one, and that one can spare a pixel. */
const COARSE = 0.5;

/** Something on the dark that gives off its own colour: where its centre is and how far its light carries, in px of the ground. */
type Lamp = { x: number; y: number; rx: number; ry: number };
/** The lines close to the lamp: its colour, a little paler, and brighter than the grey ones further off. */
const LIT: Tone = { rgb: "255, 124, 92", strength: 0.62 };

/**
 * The sheet the lines are seen through: what colour they are at each point,
 * and how much of them shows. `seam` is how far down the white ends and the
 * dark begins. `lamp` is the thing on the dark that lights the lines near it, if there is one.
 *
 * The lines gather in three places, on alternate sides going down: the top
 * right of the white, the left where white meets dark, and the right of the
 * dark; and in a band along the seam itself, over a thin layer that
 * covers everything. They sink to almost nothing behind the words of both sections, and
 * fade out at the very top and the very foot. Nothing fades at the seam, so
 * each line runs straight across it and only changes colour.
 */
function paintSheet(w: number, h: number, seam: number, lamp: Lamp | null) {
  const sheet = document.createElement("canvas");
  sheet.width = Math.ceil(w * COARSE);
  sheet.height = Math.ceil(h * COARSE);
  const g = sheet.getContext("2d");
  if (!g) return sheet;
  g.scale(COARSE, COARSE);

  const light = seam;
  const dark = h - seam;
  const narrow = w < 640;

  /** An oval: solid as far as `core` of the way out, gone at its rim. */
  const oval = (cx: number, cy: number, rx: number, ry: number, core: number, most = 1) => {
    g.save();
    g.translate(cx, cy);
    g.scale(rx, ry);
    const fall = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    fall.addColorStop(0, `rgba(0, 0, 0, ${most})`);
    fall.addColorStop(core, `rgba(0, 0, 0, ${most})`);
    fall.addColorStop(1, "rgba(0, 0, 0, 0)");
    g.fillStyle = fall;
    g.fillRect(-1, -1, 2, 2);
    g.restore();
  };
  /** A band that is solid at `from` and gone by `to`. */
  const band = (from: number, to: number) => {
    const run = g.createLinearGradient(0, from, 0, to);
    run.addColorStop(0, "rgba(0, 0, 0, 1)");
    run.addColorStop(1, "rgba(0, 0, 0, 0)");
    g.fillStyle = run;
    g.fillRect(0, Math.min(from, to), w, Math.abs(to - from));
  };

  // A thin layer of them everywhere, so no part of the ground is bare.
  g.fillStyle = "rgba(0, 0, 0, 0.34)";
  g.fillRect(0, 0, w, h);
  // Where the lines gather.
  oval(w, 0.08 * light, Math.max(0.6 * w, 360), 0.9 * light, 0.3);
  oval(0, 0.96 * light, Math.max(0.56 * w, 320), 0.8 * light, 0.26);
  oval(w, seam + 0.7 * dark, Math.max(0.54 * w, 320), 0.78 * dark, 0.26);
  // And all along the seam, so the crossing is seen the whole way across and not only at one side.
  oval(0.5 * w, seam, 0.9 * w, Math.min(0.36 * light, 0.6 * dark, 340), 0.35, 0.85);

  // Taken away: behind the words of each section, and at the top and the foot.
  g.globalCompositeOperation = "destination-out";
  if (narrow) {
    oval(0.5 * w, 0.46 * light, 1.2 * w, 0.64 * light, 0.4, 0.86);
    oval(0.5 * w, seam + 0.48 * dark, 1.2 * w, 0.64 * dark, 0.4, 0.86);
  } else {
    oval(0.5 * w, 0.48 * light, 0.6 * w, 0.68 * light, 0.46, 0.9);
    oval(0.5 * w, seam + 0.48 * dark, 0.48 * w, 0.64 * dark, 0.46, 0.9);
  }
  band(0, 0.18 * light);
  band(h, h - 0.3 * dark);

  // Put back: some of the lines round the lamp, so there is something there for its light to fall on.
  if (lamp) {
    g.globalCompositeOperation = "source-over";
    oval(lamp.x, lamp.y, lamp.rx, lamp.ry, 0.2, 0.5);
  }

  // What is left takes the colour of the ground it lies on.
  g.globalCompositeOperation = "source-in";
  const colour = (from: number, to: number, tone: Tone) => {
    g.save();
    g.beginPath();
    g.rect(0, from, w, to - from);
    g.clip();
    g.fillStyle = `rgba(${tone.rgb}, ${tone.strength})`;
    g.fillRect(0, from, w, to - from);
    g.restore();
  };
  colour(0, seam, ON_WHITE);
  if (!lamp) {
    colour(seam, h, ON_INK);
    return sheet;
  }

  // With a lamp on the dark, the lines nearest it take its colour and give it back to grey with distance.
  // Only the lines carry it. The ground between them stays dark, so there is no glow, only a lit map.
  g.save();
  g.beginPath();
  g.rect(0, seam, w, dark);
  g.clip();
  g.translate(lamp.x, lamp.y);
  g.scale(lamp.rx, lamp.ry);
  const cast = g.createRadialGradient(0, 0, 0, 0, 0, 1);
  cast.addColorStop(0, `rgba(${LIT.rgb}, ${LIT.strength})`);
  cast.addColorStop(0.3, `rgba(${LIT.rgb}, ${LIT.strength})`);
  cast.addColorStop(0.62, `rgba(${LIT.rgb}, ${LIT.strength * 0.4})`);
  cast.addColorStop(1, `rgba(${ON_INK.rgb}, ${ON_INK.strength})`);
  g.fillStyle = cast;
  // The whole of the dark, in the lamp's own measure: past its reach the fill is plain grey.
  g.fillRect(-lamp.x / lamp.rx, (seam - lamp.y) / lamp.ry, w / lamp.rx, dark / lamp.ry);
  g.restore();
  return sheet;
}

/**
 * One piece of ground under two sections: the contour lines behind "Plugs
 * into what you run" carry on, the very same lines, down into the dark of
 * the call to action, turning from grey to light as they cross. It is one
 * drawing, so nothing has to be lined up.
 *
 * Whatever inside carries `data-lamp` lights the map round it: the lines
 * near it take its colour and fade back to grey further off. The call to
 * action's button is marked so, which is what puts it in the scene and not
 * on top of it.
 *
 * `dark` is the id of the section where the dark begins. The sections inside
 * must not hide the ground: a white one is left clear, and a dark one puts
 * its colour on a layer of its own, behind the lines (see `FinalCta`).
 */
export function Ground({ children, dark }: { children: ReactNode; dark: string }) {
  const box = useRef<HTMLDivElement | null>(null);
  const sheet = useRef<{ key: string; canvas: HTMLCanvasElement } | null>(null);
  const [lie, setLie] = useState<{
    seam: number;
    width: number;
    height: number;
    lamp: Lamp | null;
  } | null>(null);

  useEffect(() => {
    const el = box.current;
    const from = document.getElementById(dark);
    if (!el || !from) return;
    const measure = () => {
      // Where the marked thing lies in the ground, from the layout and not from the screen: it may be mid-entrance.
      const mark = el.querySelector<HTMLElement>("[data-lamp]");
      let lamp: Lamp | null = null;
      if (mark) {
        let x = mark.offsetWidth / 2;
        let y = mark.offsetHeight / 2;
        for (let at: HTMLElement | null = mark; at && at !== el; at = at.offsetParent as HTMLElement | null) {
          x += at.offsetLeft;
          y += at.offsetTop;
        }
        lamp = { x, y, rx: mark.offsetWidth * 0.5 + 230, ry: mark.offsetHeight * 0.5 + 170 };
      }
      const next = { seam: from.offsetTop, width: el.offsetWidth, height: el.offsetHeight, lamp };
      setLie((was) => (was && JSON.stringify(was) === JSON.stringify(next) ? was : next));
    };
    // Told straight away, and again whenever either box changes size.
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    ro.observe(from);
    return () => ro.disconnect();
  }, [dark]);

  const seam = lie?.seam ?? 0;
  const lamp = lie?.lamp ?? null;
  const finish = useCallback(
    (ctx: CanvasRenderingContext2D, w: number, h: number) => {
      const key = `${w}x${h}x${seam}x${JSON.stringify(lamp)}`;
      if (sheet.current?.key !== key) sheet.current = { key, canvas: paintSheet(w, h, seam, lamp) };
      ctx.globalCompositeOperation = "source-in";
      ctx.drawImage(sheet.current.canvas, 0, 0, w, h);
      ctx.globalCompositeOperation = "source-over";
    },
    [seam, lamp],
  );
  // The land is laid out by the white section alone, so it looks there as it did when that section had it to itself:
  // high ground off past its top right corner, and rings as much wider than tall as that section is.
  const around = useMemo(() => (lie ? { x: 1.1, y: (-0.25 * lie.seam) / lie.height } : undefined), [lie]);
  const squash = lie ? Math.min(1.9, Math.max(0.6, lie.width / Math.max(1, lie.seam))) : undefined;

  return (
    <div ref={box} className="relative isolate">
      {lie && (
        <Contours
          rgb="255, 255, 255"
          strength={1}
          around={around}
          squash={squash}
          finish={finish}
          className="-z-10"
        />
      )}
      {children}
    </div>
  );
}
