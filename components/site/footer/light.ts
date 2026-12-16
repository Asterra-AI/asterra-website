/**
 * The light on the footer's wordmark, drawn by the graphics card.
 *
 * A dark room with mist in it, and one bright lamp just off the right edge,
 * level with the middle of the small letters. Everything seen is that one
 * lamp: there is no other light, and nothing has a brightness of its own.
 *
 * What reaches any point is decided once, by how far it is from the lamp and
 * by how much low mist lies between them. The mist glows by that amount, and
 * the word is lit by that amount. So the mist is brightest right by the lamp
 * and gone within the length of the word, and the word, star and all, is one
 * shape that darkens from its upper right to its lower left, where it all but
 * leaves the page.
 *
 * The light is what is seen, and the smoke is what shows it. The light leaves
 * the lamp in broad soft shafts and spreads as a cone: about the height of the
 * letters at the "e" and several times that by the lamp, more of it upward.
 * The smoke in it is thin: slow folds, smaller wisps on them and dark pockets
 * between, all soft, and all changing shape as they drift away from the lamp.
 * Nothing trims any of it. Some of it is behind the letters and
 * a thin part of it is in front.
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

/** How far past the screen's right edge the lamp stands, in widths of the word: just out of sight. */
const OFF = 0.02;
/** How far down the word's picture the lamp is: halfway between the top (26.4) and the bottom (54.55) of the last "a". */
const LEVEL = (26.4 + 54.55) / 2 / 72;
/** How far down the picture the letters stand: their baseline. */
export const FOOT = 56.7 / 72;
/** The clear space left under the letters, in heights of the picture: the mist dies away in it before the page ends. */
export const UNDER = 0.207;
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
  // The lamp is always just past the right edge of the screen, however far that is from the word.
  return {
    box: [x, y, width, height] as const,
    light: [w + width * OFF, y + height * LEVEL] as const,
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
// the darkest is all but neutral, and right by the lamp it burns out to the letters' white.
const vec3 FAINT = vec3(21.0, 24.0, 28.0) / 255.0;
const vec3 DIM = vec3(61.0, 69.0, 79.0) / 255.0;
const vec3 MIST = vec3(143.0, 154.0, 166.0) / 255.0;
const vec3 PEAK = vec3(223.0, 229.0, 235.0) / 255.0;
// The letters at their brightest, and the mist against the lamp. They take almost none of the mist's colour.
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
// Soft cloud: large shapes with a little finer detail on them.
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
  c = mix(c, PEAK, clamp((lit - 0.612) / 0.328, 0.0, 1.0));
  return mix(c, WHITE, clamp((lit - 0.94) / 0.06, 0.0, 1.0));
}
// The same with the fine detail left out: nothing in it is sharp.
float haze(vec2 p) {
  float sum = 0.0;
  float part = 0.5;
  for (int i = 0; i < 3; i++) {
    sum += part * noise(p);
    p = TURN * p * 2.03 + 11.7;
    part *= 0.47;
  }
  return sum / 0.86;
}
// How much of the word there is at a point of its box. Clear outside it.
float shape(vec2 on, float soft) {
  // Nothing above the picture's own top. The card cannot be asked there: next to the part of
  // the page that is left undrawn, it does not know how soft a picture it is giving.
  // It is asked all the same, and the answer thrown away: an answer asked for only here and
  // there is no better.
  return texture2D(u_word, (on + u_margin) / (1.0 + 2.0 * u_margin), soft).a * (on.y < -0.3 ? 0.0 : 1.0);
}

void main() {
  // This pixel, measured from the top left, and where it falls on the word's picture.
  vec2 at = vec2(gl_FragCoord.x, u_size.y - gl_FragCoord.y);
  vec2 on = (at - u_box.xy) / u_box.zw;
  float t = u_time;

  // THE LIGHT. One lamp, and one rule for what it gives to any point.
  // Distance is measured in lamp-to-star lengths, so the lamp reaches the whole word and no
  // further however wide the screen. The lamp is not a point: it has a little size.
  float span = u_light.x - (u_box.x + ${INK[0].toFixed(4)} * u_box.z);
  vec2 d = (at - u_light) / span;
  // It is a good size, and seen through mist: a soft bright patch with no edge, not a point.
  float r = sqrt(dot(d, d) + 0.0064);
  // The mist takes light out of the air as it goes.
  float kept = exp(-2.3 * r);
  // And there is a low mist in the room that lies thicker the lower it is, from just under the
  // tops of the small letters down. The lamp stands in it. Light is lost to as much of it as
  // lies on the straight way from the lamp, so what has to travel far and low arrives weakest.
  float sill = u_box.y + 0.44 * u_box.w;
  float deep = max(at.y - sill, 0.0) / u_box.w;
  float lamp = max(u_light.y - sill, 0.0) / u_box.w;
  float fall = (at.y - u_light.y) / u_box.w;
  float crossed = abs(fall) < 0.001 ? pow(lamp, 1.3) : (pow(deep, 2.3) - pow(lamp, 2.3)) / (2.3 * fall);
  float through = exp(-30.0 * r * crossed) * u_power;
  // What a surface gets falls with the square of the distance. What the mist shows falls
  // with the distance only, since it is seen through its whole depth.
  float direct = 1.85 * kept / (r * r) * through;
  // The lamp is seen through the smoke, so in the mist it is a wider and softer patch still:
  // the brightest thing in the picture, with no edge to it.
  float air = 0.4 * exp(-1.65 * r) / sqrt(dot(d, d) + 0.05) * through;

  // Well above the word, and where the light cannot reach by any bend of the smoke, there is
  // only the dark page. Nothing more is worked out there: the picture lies behind the whole
  // footer, and most of it is this.
  float over = max(-fall - 0.2, 0.0) / 0.42;
  if (on.y < -0.42 && air * (2.3 * exp(-over * over) + 0.4 * exp(-dot(d, d) / 0.02)) < 0.003) {
    gl_FragColor = vec4(INK, 1.0);
    return;
  }

  // THE MIST. First the light in it. It leaves the lamp in broad soft shafts, more of it one
  // way than another, which swing about slowly and are never quite straight.
  vec2 q = vec2((at.x - u_light.x) * 0.5, at.y - u_light.y) / u_box.w;
  q.x += t * 0.03;
  // Then the smoke it shines through, measured from the lamp in heights of the word and
  // carried slowly away from it. It is folded, and folded again: large slow folds, and smaller
  // ones carried on them. Each set moves its own way and at its own pace, so the shapes change
  // as they drift, and no picture of it ever slides past whole.
  vec2 fold = vec2(mist(q * 1.5 + vec2(0.0, t * 0.012)), mist(q * 1.5 + vec2(5.2, 1.3 - t * 0.01))) - 0.46;
  vec2 curl = vec2(
    mist(q * 3.3 + fold * 2.4 + vec2(1.7, 9.2 + t * 0.016)),
    mist(q * 3.3 + fold * 2.4 + vec2(8.3 - t * 0.014, 2.8))
  ) - 0.46;
  // The shafts are few, broad and out of focus, and right by the lamp, where they would all
  // come to a point, there are none: only the glow.
  vec2 fan = vec2(atan(d.y, -d.x) * 2.4 + fold.y * 1.4, 3.0 + t * 0.02);
  float shafts = mix(1.0, 0.6 + 0.8 * smoothstep(0.3, 0.7, 0.65 * noise(fan) + 0.35 * noise(fan * 2.1 + 7.0)), smoothstep(0.03, 0.3, r));
  // The smoke is thin, and seen through: soft folds, smaller wisps within them, and pockets
  // where there is next to none. It is never a solid body, and it has no outline of its own.
  float cloud = smoothstep(0.15, 0.85, haze(q * 2.4 + fold * 2.8 + curl * 2.0));
  float wisps = smoothstep(0.22, 0.72, mist(q * vec2(3.4, 7.5) + fold * 1.8 + curl * 3.4 + vec2(t * 0.012, -t * 0.009)));
  float smoke = cloud * (0.25 + 0.75 * wisps);
  // Where the light goes. Strongest along the lamp's line, falling away from it with no edge.
  // It is drawn in toward the far end, to about the height of the letters at the "e", and
  // opens out toward the lamp, further upward than downward. The folds push it about a little
  // and make it wider here and narrower there, so it is never straight.
  float along = min(on.x, 1.2) - 0.65;
  float lift = fall + (fold.y * 1.1 + curl.y * 0.5) * (0.2 + 0.1 * along);
  float reach = (lift < 0.0 ? max(0.145 + (along < 0.0 ? 0.13 : 0.36) * along, 0.05) : max(0.145 + 0.24 * along, 0.05)) * (1.0 + 0.45 * fold.x);
  float lie = exp(-lift * lift / (reach * reach));
  // Right at the lamp the glare is all there is: the smoke cannot be seen against it. So the
  // lamp is always the brightest thing, whatever is drifting past it.
  float glare = exp(-dot(d, d) / 0.007);
  // The air itself is never empty. There is a thin even haze all through the light, which is
  // what shows the lamp's own glow; the smoke is only what drifts through it.
  float near = exp(-dot(d, d) / 0.05);
  float thick = lie * mix(shafts * (0.26 + 0.2 * near + 1.05 * smoke), 2.1, glare);
  float glow = air * (thick + 0.4 * exp(-dot(d, d) / 0.02));

  // A thin part of the same mist hangs in front of the word, and shows where it is lit.
  float veil = 0.24 * smoothstep(0.5, 1.4, thick) * (1.0 - exp(-5.0 * air));

  // THE WORD. It has the lamp's light and nothing else. Sharp where it is well lit and the
  // air is clear, softened where the light is failing or a wisp is in front of it.
  // The low mist is in front of the word as well, thickest at the letters' feet. On the left it
  // has already taken the light. On the right, where the letters are at their brightest, it is
  // what keeps them from being cut out clean: their lower parts are a little dimmed and a
  // little softened by it, more the lower they go.
  float sunk = 0.2 * pow(min(deep / ${(FOOT - 0.44).toFixed(4)}, 1.0), 1.6) * (1.0 - exp(-0.15 * direct));
  float fuzz = (1.0 - smoothstep(0.03, 0.45, direct)) + veil + 2.0 * sunk;
  float word = shape(on, max(1.3 - log2(2048.0 / u_box.z), 0.0) * fuzz);

  // Its bloom: the same shape, far out of focus, as bright as the letters are seen to be.
  // It is the mist round the letters that glows, so it is the mist's colour.
  float wide = max(4.3 - log2(2048.0 / u_box.z), 0.0);
  float halo = shape(on, wide);
  for (int i = 0; i < 6; i++) {
    float a = float(i) * 1.0472 + 0.4;
    halo += shape(on + 0.011 * vec2(cos(a), sin(a) * u_box.z / u_box.w), wide);
  }
  // It shows in the mist along the letters' own height, and fades out above and below them.
  float beside = 1.0 - smoothstep(0.35, 0.88, abs(on.y - ${LEVEL.toFixed(4)}) / 0.43);
  halo = halo / 7.0 * (1.0 - exp(-direct)) * 0.32 * beside;

  // Bright things roll off instead of clipping; the dark stays the page's own ink. The mist and
  // the bloom take the mist's greys. The letters are their own plain white, as bright as they
  // are lit, with the veil over them in the grey the mist is there. They stand in front of the
  // mist behind them, and cover it exactly as far as their shape goes.
  vec3 behind = grey(1.0 - exp(-(glow + halo)));
  vec3 letter = mix(mix(INK, WHITE, 1.0 - exp(-direct)), grey(1.0 - exp(-glow)), veil);
  letter = mix(letter, INK, sunk);
  vec3 seen = mix(behind, letter, word);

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
 * Starts the light on `canvas`, with the word from `src`. The canvas may be taller than `stage`,
 * the room the word stands in, as long as their bottom edges are the same. Calls `ready` once
 * there is a first picture on it. Returns what stops it. Does nothing, and
 * never calls `ready`, where the browser has no WebGL: the plain wordmark
 * under the canvas is then what is seen.
 */
export function startLight(
  canvas: HTMLCanvasElement,
  stage: HTMLElement,
  src: string,
  still: boolean,
  ready: () => void,
) {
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
  // How much of that sharpness is kept. A graphics card that cannot keep up gets a softer
  // picture at a steady pace, not the sharp one in jerks.
  let kept = 1;
  let before = 0;
  let counted = 0;
  let late = 0;

  const fit = () => {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    // The canvas is the whole footer, but only the stage and a little above it is costly to draw.
    const costly = w * Math.min(h, stage.clientHeight * 1.3);
    dense = kept * Math.min(DENSEST, window.devicePixelRatio || 1, Math.sqrt(MOST / Math.max(1, costly)));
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
    // Watch the pace, forty-five frames at a time. If more than half of them came late, draw
    // a quarter fewer pixels each way from here on. A long gap is the page having been away.
    const took = now - before;
    before = now;
    if (!still && took > 0 && took < 250) {
      counted++;
      if (took > 24) late++;
      if (counted >= 45) {
        if (late > 22 && kept > 0.45) {
          kept *= 0.75;
          fit();
        }
        counted = late = 0;
      }
    }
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
  // The stage, not the canvas: the light comes up when the word is seen, not the footer's first line.
  sight.observe(stage);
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
