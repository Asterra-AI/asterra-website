"use client";

import { useAnimationFrame, useInView, type MotionValue } from "motion/react";
import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";
import { lightFragment } from "./hero-light";

const VERTEX = `attribute vec2 a; void main() { gl_Position = vec4(a, 0.0, 1.0); }`;

/**
 * Steam with a light coming through it, and a voice in it. The light sits just
 * off the right edge of the screen: one large, soft bloom, with broad bands of
 * it reaching further across where the steam is thin. The steam fills the
 * screen below the header, cool grey in shade and warm where it is lit, in
 * slow folds with no fine detail. The voice is a few soft streams of silver
 * and light that run along the line of the search bar (`o`, `g`), behind it
 * and out across the screen, swelling in the rhythm of speech and waking up with `e`. The
 * top of the screen stays pure white. `k` is the hand-over: by 1 the steam
 * has closed over everything and warmed to the colour of the flour cloud the
 * clip opens inside.
 */
const FRAGMENT = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 r;
uniform float t;
uniform float k;
uniform vec2 o;
uniform float g;
uniform float e;
uniform float w;
uniform float v;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
float soft(vec2 p) {
  float a = 0.5, s = 0.0;
  for (int i = 0; i < 3; i++) { s += a * noise(p); p = p * 2.03 + vec2(1.7, 9.2); a *= 0.5; }
  return s / 0.875;
}
float fbm(vec2 p) {
  float a = 0.5, s = 0.0;
  for (int i = 0; i < 5; i++) { s += a * noise(p); p = p * 2.03 + vec2(1.7, 9.2); a *= 0.5; }
  return s;
}

void main() {
  vec2 uv = gl_FragCoord.xy / r;
  float aspect = r.x / r.y;
  // Measured in units of the screen's shorter side, so the light is the same size on a phone.
  float unit = min(aspect, 1.0);
  vec2 p = vec2(uv.x * aspect, uv.y) / unit;
  vec2 screen = vec2(aspect, 1.0) / unit;
  float s = t * 0.035;

  // The light: just off the right edge, a little below the middle. One large soft source.
  vec2 c = p - vec2(screen.x * 1.06, screen.y * 0.42);
  float dist = length(c);
  float angle = atan(c.y, -c.x);
  float core = exp(-dist * dist * 4.4);
  float halo = exp(-dist * 1.5);

  // The steam: slow, large folds drifting toward the light. No fine detail.
  vec2 fold = vec2(soft(p * 1.1 + vec2(11.3 + s * 0.7, 4.7 - s)), soft(p * 1.1 + vec2(23.1 - s * 0.5, 17.9 + s * 0.4)));
  float smoke = smoothstep(0.34, 0.66, soft(p * 1.6 + 1.9 * fold + vec2(31.7 + s * 1.1, 8.3)));

  // Where the light gets through further out: broad, soft bands leaving the source,
  // bent by the steam so they never read as straight lines.
  float bands = soft(vec2(41.3 + angle * 2.6 + 1.6 * (fold.x - 0.5) + s * 0.4, 13.1 + dist * 0.4 - s * 0.6));
  bands = smoothstep(0.36, 0.64, bands);

  // Steam everywhere below the top of the screen, which stays white for the header.
  float below = 1.0 - smoothstep(0.50, 0.90, uv.y + 0.08 * (smoke - 0.5));
  float density = below * (0.34 + 0.66 * smoke);
  float lit = clamp(core * 1.2 + halo * (0.14 + 1.0 * bands), 0.0, 1.0);
  density *= 1.0 - lit;

  // The voice: a few soft streams running through the steam along the line of the search
  // bar. Each is a band of silver with light along its middle, so it shows against the
  // white as well as the grey. They weave across each other, and swell and thin in the
  // rhythm of speech, the swell travelling outward. Nothing in them has an edge.
  vec2 q = p - vec2(o.x * aspect, o.y) / unit;
  float ax = abs(q.x);
  float span = max(o.x, 1.0 - o.x) * aspect / unit;
  float u = clamp((ax - g) / max(0.001, span - g), 0.0, 1.0);
  // Thin where they leave the bar and at the edges of the screen, full in between.
  // They do not stop at the bar: they run on behind it, quieter, so its glass has something moving in it.
  float lobe = g > 0.0 ? 0.2 + 0.8 * pow(sin(3.14159 * pow(u, 0.6)), 1.2) : pow(cos(min(1.0, ax / span) * 1.5708), 1.3);
  float said = t * 0.9 - ax / 0.62;
  float phrase = smoothstep(0.30, 0.78, 0.5 + 0.5 * sin(said * 1.05) * sin(said * 0.43 + 1.1));
  float level = min(1.0, 0.42 + 0.58 * phrase * (0.62 + 0.38 * sin(said * 5.6)) + 0.4 * e);
  float swell = 0.006 + 0.118 * lobe * level;
  float body = 0.0;
  float thread = 0.0;
  for (int i = 0; i < 4; i++) {
    float f = float(i);
    // w is how far the streams have turned so far, added up frame by frame. Never time
    // multiplied by a speed: changing the speed would then jump them to a new place.
    float turn = w * (0.85 + 0.2 * f);
    float y = swell * (0.8 * sin(q.x * (6.4 + 1.5 * f) - turn + f * 1.7) + 0.2 * sin(q.x * 14.0 + t * 0.6 + f * 3.1));
    float dy = q.y - y;
    body += exp(-dy * dy / 0.0020);
    thread += exp(-dy * dy / 0.00016);
  }
  float there = v * (1.0 - k) * (1.0 - smoothstep(0.80, 1.0, u)) * (g > 0.0 ? mix(0.7, 1.0, smoothstep(g - 0.01, g + 0.05, ax)) : 1.0);
  density += 0.23 * min(body, 1.5) * there;
  density *= 1.0 - 0.62 * min(thread, 1.0) * there;

  // The hand-over: the steam closes over the whole screen, light and all.
  density = mix(density, 0.62 + 0.38 * smoke, k);

  // Cool where it is in shade, warm where the light reaches it.
  vec3 shade = mix(vec3(0.715, 0.722, 0.738), vec3(0.860, 0.800, 0.720), clamp(halo * 1.5, 0.0, 1.0));
  shade = mix(shade, vec3(0.66, 0.61, 0.54), k);
  vec3 col = mix(vec3(1.0), shade, clamp(density, 0.0, 1.0));
  // The bloom itself carries a little warmth into the white around it.
  col = mix(col, vec3(1.0, 0.945, 0.880), halo * (1.0 - core) * 0.5 * (1.0 - k) * below);
  // A little dither: gradients this soft band without it.
  col += (hash(gl_FragCoord.xy + fract(t)) - 0.5) * (1.6 / 255.0);
  gl_FragColor = vec4(col, 1.0);
}`;

/**
 * The two openings. `steam` is the first: a soft bloom off the right edge and steam with no
 * detail. `light` is the experiment after the footer's wordmark: a lamp and smoke that shows
 * it (hero-light.ts). Each is drawn at a fraction of the screen's pixels and scaled up, which
 * also blurs it: the steam very soft, the light with enough left for its wisps.
 */
const LOOKS = {
  steam: { fragment: FRAGMENT, resolution: 0.34, blur: "blur-[7px]" },
  light: { fragment: lightFragment([-0.04, -0.27], [1, -0.17]), resolution: 0.6, blur: "blur-[2px]" },
} as const;
export type HeroLook = keyof typeof LOOKS;

type Program = {
  gl: WebGLRenderingContext;
  time: WebGLUniformLocation | null;
  size: WebGLUniformLocation | null;
  handover: WebGLUniformLocation | null;
  origin: WebGLUniformLocation | null;
  gap: WebGLUniformLocation | null;
  energy: WebGLUniformLocation | null;
  turned: WebGLUniformLocation | null;
  voiced: WebGLUniformLocation | null;
  ground: WebGLUniformLocation | null;
};

/**
 * The hero's opening, drawn on the GPU. `handover` runs 0 to 1 as the video
 * takes over; past 1 nothing is drawn. Without WebGL the canvas is hidden
 * and the page is simply white.
 */
export function HeroHaze({
  handover,
  anchorId,
  listening,
  voiced = true,
  still,
  look = "steam",
  ground = false,
  className,
}: {
  handover: MotionValue<number>;
  /** The search bar. The voice runs along its line and comes out of its ends. */
  anchorId?: string;
  /** The streams thicken and quicken while this is on. */
  listening?: boolean;
  /** Off: just the steam and the light, with no voice running through them. */
  voiced?: boolean;
  /** Draw it once and leave it: for visitors who asked for reduced motion. */
  still?: boolean;
  /** Which opening to draw. */
  look?: HeroLook;
  /** The `light` opening only: dark fog coming up from the foot of the screen, for the lamp to be seen in. */
  ground?: boolean;
  className?: string;
}) {
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const program = useRef<Program | null>(null);
  const inView = useInView(canvas);
  // Where the voice runs (a fraction of the canvas from its bottom-left corner), the half-width
  // of the bar it comes out of (in units of the screen's shorter side), and how awake it is.
  const voice = useRef({ x: 0.5, y: 0.4, gap: 0.3, energy: 0, turned: 0 });
  const frames = useRef(0);
  const drawnAt = useRef(0);

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const gl = el.getContext("webgl", { alpha: false, antialias: false, powerPreference: "low-power" });
    const compile = (type: number, source: string) => {
      if (!gl) return null;
      const shader = gl.createShader(type);
      if (!shader) return null;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return shader;
      console.error("HeroHaze shader:", gl.getShaderInfoLog(shader));
      return null;
    };
    const vertex = compile(WebGLRenderingContext.VERTEX_SHADER, VERTEX);
    const fragment = compile(WebGLRenderingContext.FRAGMENT_SHADER, LOOKS[look].fragment);
    const linked = gl?.createProgram();
    if (!gl || !vertex || !fragment || !linked) {
      el.style.display = "none";
      return;
    }
    gl.attachShader(linked, vertex);
    gl.attachShader(linked, fragment);
    gl.linkProgram(linked);
    if (!gl.getProgramParameter(linked, gl.LINK_STATUS)) {
      el.style.display = "none";
      return;
    }
    gl.useProgram(linked);
    // One triangle that covers the screen.
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(linked, "a");
    gl.enableVertexAttribArray(a);
    gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    program.current = {
      gl,
      time: gl.getUniformLocation(linked, "t"),
      size: gl.getUniformLocation(linked, "r"),
      handover: gl.getUniformLocation(linked, "k"),
      origin: gl.getUniformLocation(linked, "o"),
      gap: gl.getUniformLocation(linked, "g"),
      energy: gl.getUniformLocation(linked, "e"),
      turned: gl.getUniformLocation(linked, "w"),
      voiced: gl.getUniformLocation(linked, "v"),
      ground: gl.getUniformLocation(linked, "b"),
    };

    const fit = () => {
      el.width = Math.max(2, Math.round(el.clientWidth * LOOKS[look].resolution));
      el.height = Math.max(2, Math.round(el.clientHeight * LOOKS[look].resolution));
      gl.viewport(0, 0, el.width, el.height);
    };
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    fit();
    return () => {
      ro.disconnect();
      program.current = null;
    };
  }, [look]);

  useAnimationFrame((time, delta) => {
    const p = program.current;
    const el = canvas.current;
    const k = handover.get();
    if (!p || !el || !inView || k >= 1) return;
    // Still: one frame for each size of canvas, then nothing.
    if (still && drawnAt.current === el.width * 10000 + el.height) return;
    drawnAt.current = el.width * 10000 + el.height;
    const v = voice.current;
    const dt = Math.min(64, delta) / 1000;
    v.energy += ((listening ? 1 : 0) - v.energy) * Math.min(1, dt * 3.2);
    // Listening makes the streams turn faster from here on; it never moves where they already are.
    v.turned += dt * (1 + 0.8 * v.energy);
    // Follow the bar: it moves as type loads and as the content lifts on scroll.
    if (anchorId && frames.current++ % 10 === 0) {
      const anchor = document.getElementById(anchorId);
      const box = el.getBoundingClientRect();
      if (anchor && box.width && box.height) {
        const a = anchor.getBoundingClientRect();
        // On a narrow screen the bar is the full width, so the voice runs under it instead.
        const under = a.width > box.width * 0.7;
        const y = a.top + a.height / 2 + (under ? a.height / 2 + 86 : 0);
        v.x = (a.left + a.width / 2 - box.left) / box.width;
        v.y = 1 - (y - box.top) / box.height;
        v.gap = under ? 0 : a.width / 2 / Math.min(box.width, box.height);
      }
    }
    p.gl.uniform1f(p.time, time / 1000);
    p.gl.uniform2f(p.size, el.width, el.height);
    p.gl.uniform1f(p.handover, k);
    p.gl.uniform2f(p.origin, voice.current.x, voice.current.y);
    p.gl.uniform1f(p.gap, voice.current.gap);
    p.gl.uniform1f(p.energy, voice.current.energy);
    p.gl.uniform1f(p.turned, voice.current.turned);
    p.gl.uniform1f(p.voiced, voiced ? 1 : 0);
    p.gl.uniform1f(p.ground, ground ? 1 : 0);
    p.gl.drawArrays(p.gl.TRIANGLES, 0, 3);
    // Shown once there is a picture in it, and eased in: it starts some time after the words, when the scripts have loaded.
    if (!el.style.opacity) el.style.opacity = "1";
  });

  // A bloom on top of the low resolution, so nothing in it has an edge. Scaled up a touch so the blur has no border.
  return (
    <canvas
      ref={canvas}
      aria-hidden
      className={cn(
        "pointer-events-none size-full scale-[1.05] bg-white opacity-0",
        !still && "transition-opacity duration-700 ease-out",
        LOOKS[look].blur,
        className,
      )}
    />
  );
}
