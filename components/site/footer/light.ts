/**
 * The light on the footer's wordmark, drawn by the graphics card.
 *
 * A dark room with mist in it, and one very bright light just out of frame
 * on the right. The light is seen only where it meets the mist: blown out
 * to near white beside the source, thinning through a cool steel grey to
 * nothing: grey at first glance, not blue. It is a cone lying on its side,
 * about as tall as the word where it comes in and drawn out thin the whole
 * length of it, and the mist in it is uneven and drifts slowly, so the cone has wisps and
 * soft streaks in it, no edge that could be drawn, and never sits still.
 *
 * The word hangs inside that mist, not in front of it. It has no light of
 * its own, and it is lit as one thing, star and all: almost solid white by
 * the source, and darker by one unbroken fall all the way to the star's far
 * tip, which is only just there. Each letter is a little darker toward its
 * foot, never much. Some of the mist is behind the letters and a thin
 * part of the same mist is in front, so a wisp can be followed from the
 * dark beside a letter across its face. Where the light is strong it blooms
 * round the edges.
 *
 * The light is not on to begin with. It comes up the first time the footer is
 * seen. With reduced motion it is simply on, and the mist does not move.
 */

/** How much clear picture is kept round the word, as a share of its width and of its height, so its bloom has room. */
const MARGIN = [0.08, 0.3] as const;
/** The picture of the word the card reads from. Both sides must be powers of two. */
const SHEET = [2048, 1024] as const;

/**
 * Where the drawing really begins and ends inside its picture, as shares of the picture's width.
 * `wordmark.svg` is 238 wide, but its star starts at 3.5 and its last letter ends at 234.5.
 */
export const INK = [3.5 / 238, 234.5 / 238] as const;

/** How far past the word's last letter the light is meant to stand, in widths of the word from its left edge. */
const PAST = 1.12;
/** How far down the word's picture the light and the middle of its cone are: the middle of the small letters. */
const LEVEL = 0.58;
/** How far down the picture the letters stand: their baseline. */
export const FOOT = 56.7 / 72;
/** The clear space left under the letters, in heights of the picture: the mist dies away in it before the page ends. */
export const UNDER = 0.145;
/** And never less than this many px of it, on the smallest screens. */
export const LEAST = 32;

/**
 * Where the word and the light sit in a stage of a given size, in CSS px.
 * The word fills the site's container exactly, as the header and the footer's
 * columns do: the numbers here are `container-site`'s, from globals.css. It
 * is the drawing that fills it, edge of the star to edge of the last letter,
 * so the picture's own empty margins hang a little outside.
 */
export function place(w: number, h: number) {
  const gutter = w >= 1024 ? 40 : w >= 640 ? 32 : 20;
  const across = Math.min(w, 1320) - gutter * 2;
  const width = across / (INK[1] - INK[0]);
  const height = (width * 72) / 238;
  const x = (w - across) / 2 - INK[0] * width;
  // Low: the letters stand just above the end of the page, and the room is all above them.
  const y = h - Math.max(LEAST, height * UNDER) - height * FOOT;
  // The light stands a little past the last letter, and on a wide screen further off, so it is never inside the frame.
  return {
    box: [x, y, width, height] as const,
    light: [Math.max(x + width * PAST, w * 1.015), y + height * LEVEL] as const,
  };
}

const VERTEX = `
attribute vec2 corner;
void main() {
  gl_Position = vec4(corner, 0.0, 1.0);
}`;

const FRAGMENT = `
precision highp float;
uniform vec2 u_size;
uniform float u_time;
uniform float u_power;
uniform vec4 u_box;
uniform vec2 u_light;
uniform vec2 u_margin;
uniform sampler2D u_word;

const vec3 INK = vec3(11.0, 11.0, 12.0) / 255.0;
// The mist's greys, from barely lit to blown out. The steel is in the middle ones:
// the darkest is all but neutral and the brightest all but white.
const vec3 FAINT = vec3(21.0, 24.0, 28.0) / 255.0;
const vec3 DIM = vec3(61.0, 69.0, 79.0) / 255.0;
const vec3 MIST = vec3(143.0, 154.0, 166.0) / 255.0;
const vec3 PEAK = vec3(223.0, 229.0, 235.0) / 255.0;
// The letters at their brightest. They take almost none of the mist's colour.
const vec3 WHITE = vec3(244.0, 246.0, 248.0) / 255.0;
const mat2 TURN = mat2(0.8, 0.6, -0.6, 0.8);

float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
// Mist: large soft shapes with a little finer detail on them.
float mist(vec2 p) {
  float sum = 0.0;
  float part = 0.5;
  for (int i = 0; i < 5; i++) {
    sum += part * noise(p);
    p = TURN * p * 2.03 + 11.7;
    part *= 0.47;
  }
  return sum;
}
// The grey of the mist for how lit it is, from none to all. Each grey sits where a plain
// grey of the same brightness would, so the picture is as bright as it would be without the tint.
vec3 grey(float lit) {
  vec3 c = mix(INK, FAINT, clamp(lit / 0.055, 0.0, 1.0));
  c = mix(c, DIM, clamp((lit - 0.055) / 0.192, 0.0, 1.0));
  c = mix(c, MIST, clamp((lit - 0.247) / 0.365, 0.0, 1.0));
  return mix(c, PEAK, clamp((lit - 0.612) / 0.328, 0.0, 1.0));
}
// How much of the word there is at a point of its box. Clear outside it.
float shape(vec2 on, float soft) {
  return texture2D(u_word, (on + u_margin) / (1.0 + 2.0 * u_margin), soft).a;
}

void main() {
  // This pixel, measured from the top left, and from the light in a unit that grows with the word.
  vec2 at = vec2(gl_FragCoord.x, u_size.y - gl_FragCoord.y);
  vec2 d = (at - u_light) / (u_box.z * 0.48);
  float t = u_time;

  // The cone of the light, lying on its side and level with the letters: one beam. It comes in
  // on the right a good deal taller than the word, is the height of the small letters by the
  // "e", and has closed to nothing about the "s".
  vec2 on = (at - u_box.xy) / u_box.zw;
  // How far along the word from where the light is meant to stand. Measured on the word itself,
  // so the word and the cone are lit the same however far off the screen's edge is.
  float away = max(${PAST.toFixed(2)} - on.x, 0.0) / 0.48;
  // Past the end of the word it opens no further, so a wide screen gets no taller a light.
  float tall = 0.47 * (min(on.x, 1.09) - 0.36);
  // The mist runs along the cone, so its wisps close in toward the left as the cone does.
  float lean = d.y * 0.33 / max(tall, 0.13);

  // The mist, carried slowly away from the light, and stirred: the stirring is what gives it wisps.
  vec2 p = vec2(d.x * 0.6 + t * 0.02, lean * 1.15);
  vec2 stir = vec2(mist(p * 1.2 + vec2(0.0, t * 0.013)), mist(p * 1.2 + vec2(5.2, 1.3 - t * 0.011))) - 0.5;
  float body = mist(p * 1.5 + stir * 1.7 + vec2(t * 0.008, 0.0));
  // Long thin streaks in it, lying along the way the light travels.
  float streak = mist(vec2(d.x * 0.85 + t * 0.035, lean * 3.6) + stir * 3.0);
  // And finer curls, which only show where the light is strong enough to pick them out.
  float curl = mist(p * 4.2 + stir * 5.5 + vec2(t * 0.03, -t * 0.012));
  float thick = smoothstep(0.3, 0.76, body) * 0.8 + smoothstep(0.38, 0.78, streak) * 0.42;
  float fine = 0.72 + 0.56 * smoothstep(0.3, 0.72, curl);

  // The source itself, small and close to the edge: the bright end of the beam, not a cloud of its own.
  float pull = 1.0 + stir.x * 0.9 + stir.y * 0.35;
  float r = length(vec2(d.x * 0.5, d.y)) * pull;
  float core = 4.4 * exp(-r * 15.5);
  // What it throws: dimmer the further along the cone, and across the cone soft all the way,
  // with no edge. The mist pulls the cone's height about, and its middle up and down.
  float across = (d.y + stir.y * 0.1) / (max(tall, 0.0) * pull + 0.02);
  float cone = exp(-1.6 * across * across) * smoothstep(0.36, 0.58, on.x);
  float thrown = 2.15 / (1.0 + pow(away * pull * 2.0, 2.6));
  float spill = thrown * cone;

  // The word stands in that light, and is in its way. Each letter keeps the light off the mist
  // just behind it, on the side away from the source: a short soft shadow, soon filled in.
  vec2 toward = normalize(vec2((${PAST.toFixed(2)} - on.x) * u_box.z, (${LEVEL.toFixed(2)} - on.y) * u_box.w));
  toward = toward * vec2(1.0, u_box.z / u_box.w);
  float blur = max(2.6 - log2(2048.0 / u_box.z), 0.0);
  float shadow = 0.0;
  for (int i = 1; i <= 5; i++) {
    float k = float(i) / 5.0;
    shadow = max(shadow, shape(on + toward * k * 0.075, blur + k * 1.6) * (1.0 - k * 0.85));
  }

  // Nothing at the very top of the stage, so it meets the footer above without an edge. And
  // nothing at its foot either: in the clear space under the letters the mist dies away, so
  // that the page does not end by cutting through it. Only the mist. The letters are not faded.
  float foot = u_box.y + ${FOOT.toFixed(4)} * u_box.w;
  float low = clamp((u_size.y - at.y) / max(u_size.y - foot, 1.0), 0.0, 1.0);
  float room = smoothstep(0.0, 0.36, at.y / u_size.y) * low * low * (3.0 - 2.0 * low) * u_power;
  float held = 1.0 - 0.35 * shadow;
  // The source is seen through the mist like everything else: thin where the mist is thin.
  float near = 1.0 - smoothstep(0.0, 0.5, away);
  float glow = (core * (0.45 + 0.9 * thick) + spill * (0.22 + 0.55 * near + 1.3 * pow(thick, 1.5)) * held) * fine;
  // And it never burns out to a white point. Past a certain brightness it only creeps up.
  glow = min(glow, 1.4) + 0.75 * (1.0 - exp(-max(glow - 1.4, 0.0) / 0.75));
  glow *= room;

  // The same mist is in front of the word too, a thin part of it, wherever the cone lights it.
  // It is laid over the letters as a veil, not added as light, or it would not show on white.
  // Only its thicker wisps show, so parts of every letter stay clear.
  float veil = 0.3 * smoothstep(0.2, 0.85, thick * fine) * smoothstep(0.01, 0.17, spill) * u_power;

  // How much light reaches the word here. One rule for all of it, the star included:
  // it falls away along the word, steadily, and at the far end faster, but never to nothing.
  // The mist it has come through shows in it: a letter is brighter where a wisp crosses it.
  float along = 1.0 / (1.0 + pow(away * 0.8, 2.6));
  float reach = along * (0.84 + 0.34 * smoothstep(0.25, 0.75, body)) * u_power;
  float far = 1.0 / (1.0 + pow(max(away - 1.1, 0.0) / 0.75, 2.0));
  // By the source the whole letter stands in the light. Further along, the light that reaches
  // the word comes over the tops of the letters: what is level with it or above it is lit, and
  // below it a letter goes steadily darker to its foot, which keeps only a fifth of the light.
  float over = d.y + 0.075 * away + stir.y * 0.1;
  float span = max(over, 0.0) / (max(0.27 * (on.x - 0.1), 0.0) * pull + 0.16);
  float struck = exp(-1.2 * span * span);
  float shade = mix(1.0, 0.2 + 0.8 * smoothstep(0.05, 0.9, struck), smoothstep(0.3, 1.3, away));

  // The word: sharp where it is lit and the air is clear, softened where the light is failing
  // or a wisp is in front of it.
  float fuzz = (1.0 - smoothstep(0.08, 0.4, reach)) + 0.3 * veil / 0.3;
  float word = shape(on, max(1.3 - log2(2048.0 / u_box.z), 0.0) * fuzz);
  float lit = 2.7 * pow(reach, 1.5) * far * shade;
  // Nothing in the star goes right out. Its foot and its crescent, the darkest things in the
  // word, are held just above the dark, and the floor rises a little toward its top so that
  // the foot is never the lighter end.
  float least = 0.062 + 0.018 * (1.0 - smoothstep(0.3, 0.78, on.y));
  lit = max(lit, least * (1.0 - smoothstep(0.18, 0.2, on.x)) * u_power);
  // It hides the mist behind it only as far as it can be seen at all.
  float solid = word * smoothstep(0.1, 0.34, reach) * 0.8;

  // Its bloom: the same shape, far out of focus, as bright as the letters it comes from.
  // It is the mist round the letters that glows, so it is the mist's colour.
  float wide = max(4.3 - log2(2048.0 / u_box.z), 0.0);
  float halo = shape(on, wide);
  for (int i = 0; i < 6; i++) {
    float a = float(i) * 1.0472 + 0.4;
    halo += shape(on + 0.011 * vec2(cos(a), sin(a) * u_box.z / u_box.w), wide);
  }
  halo = halo / 7.0 * lit * 0.12 * room;

  // Bright things roll off instead of clipping; the dark stays the page's own ink. The mist and
  // the bloom take the mist's greys. The letters are laid over them in their own plain white.
  float misted = 1.0 - exp(-(glow * (1.0 - solid) + halo));
  float face = 1.0 - exp(-lit * word);
  vec3 seen = mix(grey(misted), WHITE, face);
  // The veil is as bright as the mist is lit where it hangs: mid grey by the source, dim far along.
  seen = mix(seen, grey(clamp(0.2 + 2.5 * spill, 0.0, 0.612)), veil * word);

  // A photographic grain where there is light, which also keeps the long fades from stepping.
  float shown = max(seen.r, max(seen.g, seen.b)) - INK.b;
  seen += (hash(gl_FragCoord.xy + fract(t) * 61.0) - 0.5) * (3.0 / 255.0) * clamp(shown * 30.0, 0.0, 1.0);
  gl_FragColor = vec4(seen, 1.0);
}`;

/** The word as a picture the card can read, with clear space round it. Only its shape is used, not its colours. */
async function wordPicture(src: string) {
  const [wide, high] = SHEET;
  const w = Math.round(wide / (1 + 2 * MARGIN[0]));
  const h = Math.round(high / (1 + 2 * MARGIN[1]));
  const drawing = await (await fetch(src)).text();
  // Ask for it at the size it will be drawn, so it is drawn from its outlines and not stretched from a small one.
  const sized = drawing.replace(
    /<svg\s+width="[^"]*"\s+height="[^"]*"/,
    (svg) =>
      svg.replace(/width="[^"]*"/, `width="${w}"`).replace(/height="[^"]*"/, `height="${h}"`) +
      ' preserveAspectRatio="none"',
  );
  const url = URL.createObjectURL(new Blob([sized], { type: "image/svg+xml" }));
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const sheet = document.createElement("canvas");
    sheet.width = wide;
    sheet.height = high;
    sheet.getContext("2d")?.drawImage(image, (wide - w) / 2, (high - h) / 2, w, h);
    return sheet;
  } finally {
    URL.revokeObjectURL(url);
  }
}

function program(gl: WebGLRenderingContext) {
  const built = gl.createProgram();
  if (!built) return null;
  for (const [kind, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, FRAGMENT],
  ] as const) {
    const shader = gl.createShader(kind);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      console.error("Footer light:", gl.getShaderInfoLog(shader));
      return null;
    }
    gl.attachShader(built, shader);
  }
  gl.linkProgram(built);
  if (!gl.getProgramParameter(built, gl.LINK_STATUS)) {
    console.error("Footer light:", gl.getProgramInfoLog(built));
    return null;
  }
  return built;
}

/** Seconds the light takes to come up, once the stage is first seen. */
const RISE = 2.8;
/** As sharp as it is ever drawn. A phone's small stage gets all of this. */
const DENSEST = 2;
/** But never more pixels than this: it is a lot to light sixty times a second. A large screen gets less than `DENSEST`. */
const MOST = 2_000_000;

/**
 * Starts the light on `canvas`, with the word from `src`. Calls `ready` once
 * there is a first picture on it. Returns what stops it. Does nothing, and
 * never calls `ready`, where the browser has no WebGL: the plain wordmark
 * under the canvas is then what is seen.
 */
export function startLight(canvas: HTMLCanvasElement, src: string, still: boolean, ready: () => void) {
  const gl = canvas.getContext("webgl", { alpha: false, antialias: false, powerPreference: "low-power" });
  const built = gl && program(gl);
  if (!gl || !built) return () => {};

  gl.useProgram(built);
  const corners = gl.createBuffer();
  const word = gl.createTexture();
  gl.bindBuffer(gl.ARRAY_BUFFER, corners);
  // One triangle that covers the whole canvas.
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const corner = gl.getAttribLocation(built, "corner");
  gl.enableVertexAttribArray(corner);
  gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
  const u = (name: string) => gl.getUniformLocation(built, `u_${name}`);
  const uniforms = { size: u("size"), time: u("time"), power: u("power"), box: u("box"), light: u("light") };
  gl.uniform2f(u("margin"), MARGIN[0], MARGIN[1]);

  let stopped = false;
  let loaded = false;
  let seen = false;
  let frame = 0;
  let since = 0;
  let dense = 1;

  const fit = () => {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    dense = Math.min(DENSEST, window.devicePixelRatio || 1, Math.sqrt(MOST / Math.max(1, w * h)));
    const wide = Math.round(w * dense);
    const high = Math.round(h * dense);
    if (canvas.width !== wide || canvas.height !== high) {
      canvas.width = wide;
      canvas.height = high;
    }
    gl.viewport(0, 0, wide, high);
  };

  const draw = (now: number) => {
    frame = 0;
    if (stopped || !loaded || !canvas.width || !canvas.height) return;
    if (!since) since = now;
    const up = still ? 1 : Math.min(1, (now - since) / 1000 / RISE);
    const { box, light } = place(canvas.clientWidth, canvas.clientHeight);
    gl.uniform2f(uniforms.size, canvas.width, canvas.height);
    gl.uniform1f(uniforms.time, still ? 0 : now / 1000);
    // Eased: quick to show, slow to settle.
    gl.uniform1f(uniforms.power, 1 - Math.pow(1 - up, 3));
    gl.uniform4f(uniforms.box, box[0] * dense, box[1] * dense, box[2] * dense, box[3] * dense);
    gl.uniform2f(uniforms.light, light[0] * dense, light[1] * dense);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (!still && seen) frame = requestAnimationFrame(draw);
  };
  const ask = () => {
    if (!frame && !stopped) frame = requestAnimationFrame(draw);
  };

  const sizes = new ResizeObserver(() => {
    fit();
    ask();
  });
  sizes.observe(canvas);
  const sight = new IntersectionObserver(([entry]) => {
    seen = entry.isIntersecting;
    if (seen) ask();
  });
  sight.observe(canvas);
  fit();

  wordPicture(src)
    .then((picture) => {
      if (stopped) return;
      gl.bindTexture(gl.TEXTURE_2D, word);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, picture);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      loaded = true;
      // One picture straight away, dark, so the canvas can take over from the plain wordmark under it.
      draw(performance.now());
      since = 0;
      ready();
      if (seen) ask();
    })
    .catch((problem) => console.error("Footer light:", problem));

  return () => {
    stopped = true;
    if (frame) cancelAnimationFrame(frame);
    sizes.disconnect();
    sight.disconnect();
    // Only what was made here goes. The canvas keeps its context, since it may be started on again.
    gl.deleteTexture(word);
    gl.deleteBuffer(corners);
    gl.deleteProgram(built);
  };
}
