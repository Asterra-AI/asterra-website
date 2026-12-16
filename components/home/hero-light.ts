/**
 * A second opening for the hero, after the light on the footer's wordmark:
 * one lamp, and smoke that shows it. Here the room is white, so nothing can
 * be brighter than the page. The steam is what is seen: grey where it is in
 * shade, cleared to white (and a little warm) where the lamp reaches it. The
 * light leaves the lamp as a cone of broad soft shafts, bent by the steam it
 * passes through, and the steam is the footer's: slow folds, wisps carried on
 * them, all drifting away from the lamp.
 *
 * It is quieter than the footer's on purpose, and it comes from the other
 * side: the page opens lit from one way and closes lit from the other.
 *
 * `from` is where the lamp stands and `to` what it points at: across, as shares
 * of the screen's width, and up, as shares of its height above the search bar.
 * `b` is the dark fog at the foot of the screen that the lamp is seen in. The
 * voice and the hand-over to the video are the same as in the first opening
 * (see hero-haze.tsx).
 */
export const lightFragment = (from: readonly [number, number], to: readonly [number, number]) => `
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
uniform float b;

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

const vec2 FROM = vec2(${from[0].toFixed(3)}, ${from[1].toFixed(3)});
const vec2 TO = vec2(${to[0].toFixed(3)}, ${to[1].toFixed(3)});

void main() {
  vec2 uv = gl_FragCoord.xy / r;
  float aspect = r.x / r.y;
  // Measured in units of the screen's shorter side, so the light is the same size on a phone.
  float unit = min(aspect, 1.0);
  vec2 p = vec2(uv.x * aspect, uv.y) / unit;
  vec2 screen = vec2(aspect, 1.0) / unit;

  // The lamp, the way it points, and how far and how far off that line this point is.
  // It stands low, in the dark fog, measured down from the search bar.
  vec2 lamp = vec2(FROM.x * screen.x, (o.y + FROM.y) / unit);
  vec2 way = normalize(vec2(TO.x * screen.x, (o.y + TO.y) / unit) - lamp);
  vec2 side = vec2(-way.y, way.x);
  vec2 d = (p - lamp) / length(screen);
  float far = sqrt(dot(d, d) + 0.004);
  float ang = atan(dot(d, side), dot(d, way));

  // The steam, measured along the light and across it, and carried slowly away from the lamp.
  // Folded, and folded again: large slow folds with smaller ones carried on them, each moving
  // at its own pace, so the shapes change as they drift.
  vec2 m = vec2(dot(p - lamp, way) * 0.32 - t * 0.02, dot(p - lamp, side));
  vec2 fold = vec2(soft(m * 2.2 + vec2(0.0, t * 0.010)), soft(m * 2.2 + vec2(5.2, 1.3 - t * 0.008))) - 0.5;
  vec2 curl = vec2(soft(m * 4.6 + fold * 2.4 + vec2(1.7, 9.2 + t * 0.013)), soft(m * 4.6 + fold * 2.4 + vec2(8.3 - t * 0.011, 2.8))) - 0.5;
  float cloud = smoothstep(0.1, 0.9, soft(m * 3.4 + fold * 2.8 + curl * 2.0));
  float wisps = smoothstep(0.25, 0.75, fbm(m * vec2(5.0, 9.5) + fold * 1.8 + curl * 3.4 + vec2(t * 0.010, -t * 0.008)) / 0.97);
  float smoke = cloud * (0.3 + 0.7 * wisps);

  // The light: a cone about the lamp's line, with no edge, pushed about by the folds. It
  // leaves in a few broad shafts, out of focus, and right by the lamp there are none.
  float shafts = 0.65 * noise(vec2(ang * 5.0 + fold.y * 1.2, 3.0 + t * 0.02)) + 0.35 * noise(vec2(ang * 10.5 + 7.0 + fold.y * 1.2, 9.0 + t * 0.02));
  shafts = mix(1.0, 0.55 + 0.9 * smoothstep(0.3, 0.7, shafts), smoothstep(0.03, 0.3, far));
  float lift = ang + (fold.y + 0.5 * curl.y) * 0.14;
  float reach = 0.30 * (1.0 + 0.45 * fold.x);
  float lie = exp(-lift * lift / (reach * reach));
  // What the smoke shows of it falls with the distance, and the smoke takes it out of the air as it goes.
  float air = 0.5 * exp(-1.8 * far) / sqrt(dot(d, d) + 0.03);
  // Right at the lamp the glare is all there is. Round it the air is never empty: a thin even
  // haze shows the lamp's own glow, and the smoke is what drifts through that.
  float glare = exp(-dot(d, d) / 0.005);
  float near = exp(-dot(d, d) / 0.05);
  float glow = air * (lie * mix(shafts * (0.34 + 0.2 * near + 0.9 * smoke), 2.0, glare) + 0.4 * exp(-dot(d, d) / 0.02));
  float lit = 1.0 - exp(-glow);

  // The room. White at the top of the screen, for the header, and a pale even grey lower
  // down, paler toward the lamp. Nothing in it has a shape: the only thing with a shape is the
  // lit smoke.
  float below = 1.0 - smoothstep(0.46, 0.94, uv.y);
  float density = below * (0.12 + 0.2 * smoothstep(0.0, 0.8, far));

  // The dark. The foot of the screen falls away toward it, evenly, with no edge and no shape
  // of its own: it is only where the light is not. It never gets as far as black: a deep
  // cool grey at the very bottom, and half that a little way up. The lit smoke is seen against it, as on
  // the footer. \`b\` is how much of it there is, and it leaves as the video arrives.
  float rise = 1.0 - smoothstep(0.0, 0.42, uv.y - 0.03 * fold.y);
  float dark = b * (1.0 - k) * 0.7 * pow(rise, 2.0);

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

  // The room is a cool grey and the dark a deeper, cooler one. The lit smoke is light, so it
  // can only brighten what is behind it: a cool steel where it is thin, white where it is
  // strong, nothing at all against the white of the page. It is gone once the steam has closed
  // over for the video.
  vec3 shade = mix(vec3(0.715, 0.722, 0.738), vec3(0.66, 0.61, 0.54), k);
  vec3 col = mix(vec3(1.0), shade, clamp(density, 0.0, 1.0));
  col = mix(col, vec3(0.085, 0.092, 0.105), dark);
  col = 1.0 - (1.0 - col) * (1.0 - lit * (1.0 - k) * mix(vec3(0.80, 0.86, 0.94), vec3(1.0), lit));
  // A little dither: gradients this soft band without it.
  col += (hash(gl_FragCoord.xy + fract(t)) - 0.5) * (1.6 / 255.0);
  gl_FragColor = vec4(col, 1.0);
}`;
