import * as THREE from "three";

const EYE_KEYS = ["cx", "cy", "w", "h", "tH", "tA", "tC", "bH", "bA", "bC", "ring"];
const SYMBOLS = ["loading", "love", "dizzy", "excited", "success", "alert", "sixseven", "lowbattery", "error", "puppy", "offline"];

const GLSL = /* glsl */ `
varying vec2 vFaceUv;
varying vec3 vRest;
uniform sampler2D uLed, uSymA, uSymB;
uniform float uEyeL[11], uEyeR[11];
uniform vec4 uFace;   // look x, look y, eyes open, symbol open
uniform vec4 uGlow;   // tightness, brightness, halo, unlit dot brightness
uniform float uSize, uSpin, uSeesaw;
uniform float uOff; // 0 on, 1 off; between them the picture folds into a star of light, then a dot, like an old TV
uniform float uBlush, uTime, uVein;
uniform vec2 uSignal; // wifi: how much is lit 0..4, red cross 0..1
uniform vec2 uPain; // squeezed eyes 0..1, teardrop 0..1 on its way down
uniform float uSweat; // drops of sweat running down both sides, 0..1
uniform int uSymbol;
uniform vec2 uSquint; // each eye on its own: 0 shut, 1 as posed, above 1 wider

float smax(float a, float b, float k) {
  float h = max(k - abs(a - b), 0.0) / k;
  return max(a, b) + h * h * h * k / 6.0;
}
float corner(float d1, vec2 n1, float d2, vec2 n2) {
  float c = clamp(dot(n1, n2), -0.985, 0.985);
  if (d1 > c * d2 && d2 > c * d1) return sqrt(max(d1 * d1 + d2 * d2 - 2.0 * c * d1 * d2, 0.0) / (1.0 - c * c));
  return max(d1, d2);
}
// x: distance that lights the dots, y: true distance used by the glow
vec2 eye(vec2 p, float e[11], float open, float wide) {
  float x = p.x - e[0], y = p.y - e[1];
  float w = e[2] * wide, h = e[3] * open, r = min(w, h);
  vec2 q = vec2(abs(x) - w + r, abs(y) - h + r), m = max(q, 0.0);
  float len = length(m), base = len + min(max(q.x, q.y), 0.0) - r;
  vec2 nb = m * vec2(sign(x), sign(y)) / max(len, 1e-4);
  float st = (e[5] + 2.0 * e[6] * x) * open, lt = sqrt(st * st + 1.0);
  float sb = (e[8] + 2.0 * e[9] * x) * open, lb = sqrt(sb * sb + 1.0);
  float top = (y - (e[4] + e[5] * x + e[6] * x * x) * open) / lt;
  float bot = ((e[7] + e[8] * x + e[9] * x * x) * open - y) / lb;
  float hole = -(base + e[10]);
  float lit = max(smax(smax(base, top, 0.03), bot, 0.03), hole);
  float glow = max(max(corner(base, nb, top, vec2(-st, 1.0) / lt), corner(base, nb, bot, vec2(sb, -1.0) / lb)), hole);
  return vec2(lit, glow);
}
// Loading ticks stay put; each one lights in turn, then fades until its next turn.
float tick(float i) {
  float age = mod(uSpin - i, 12.0);
  return max(mix(1.0, 0.12, pow(age / 12.0, 0.7)), smoothstep(11.6, 12.0, age));
}
// Cartoon curl: one loose thick stroke, a turn and a half, with rounded ends that thin out.
const float CURL = 9.0;
vec2 curlAt(float t) { return (0.035 + 0.255 * t / CURL) * vec2(cos(t), sin(t)); }
float curlInk(float t) { return mix(0.032, 0.054, smoothstep(0.0, 2.5, t) * smoothstep(CURL, CURL - 3.0, t)); }
float curl(vec2 q, float turn) {
  float c = cos(turn), s = sin(turn);
  q = mat2(c, -s, s, c) * q;
  float r = length(q), a = atan(q.y, q.x);
  float d = min(length(q - curlAt(0.0)) - curlInk(0.0), length(q - curlAt(CURL)) - curlInk(CURL));
  for (int k = 0; k < 3; k++) {
    float t = a + 6.2831853 * float(k);
    if (t >= 0.0 && t <= CURL) d = min(d, abs(r - 0.035 - 0.255 * t / CURL) - curlInk(t));
  }
  return d;
}
float line(vec2 p, vec2 a, vec2 b) {
  vec2 q = p - a, e = b - a;
  return length(q - e * clamp(dot(q, e) / dot(e, e), 0.0, 1.0));
}
float six(vec2 q) {
  float stem = min(line(q, vec2(-0.13, -0.08), vec2(-0.10, 0.09)), line(q, vec2(-0.10, 0.09), vec2(0.06, 0.26)));
  return min(abs(length(q - vec2(0.0, -0.10)) - 0.13), stem) - 0.045;
}
float seven(vec2 q) { return min(line(q, vec2(-0.14, 0.24), vec2(0.14, 0.24)), line(q, vec2(0.14, 0.24), vec2(-0.05, -0.23))) - 0.045; }
float box(vec2 p, vec2 size, float r) {
  vec2 q = abs(p) - size + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
float letterE(vec2 q) { return min(min(line(q, vec2(-0.07, 0.16), vec2(-0.07, -0.16)), line(q, vec2(-0.07, 0.16), vec2(0.07, 0.16))), min(line(q, vec2(-0.07, 0.0), vec2(0.045, 0.0)), line(q, vec2(-0.07, -0.16), vec2(0.07, -0.16)))); }
float letterR(vec2 q) { return min(min(line(q, vec2(-0.07, 0.16), vec2(-0.07, -0.16)), line(q, vec2(-0.02, -0.01), vec2(0.07, -0.16))), abs(box(q - vec2(0.0, 0.08), vec2(0.07, 0.08), 0.05))); }
float errorText(vec2 q) {
  float d = min(letterE(q + vec2(0.50, 0.0)), min(letterR(q + vec2(0.25, 0.0)), letterR(q)));
  d = min(d, abs(box(q - vec2(0.25, 0.0), vec2(0.075, 0.16), 0.07)));
  return min(d, letterR(q - vec2(0.50, 0.0))) - 0.030;
}
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float veinMark(vec2 q, float s) {
  q = abs(mat2(0.98, 0.2, -0.2, 0.98) * q);
  float arc = abs(length(q - s) - s * 0.72);
  return (q.x > s || q.y > s ? min(length(q - vec2(s, s * 0.28)), length(q - vec2(s * 0.28, s))) : arc) - 0.026;
}
// A stroke that goes from thick (a) to thin (b).
float taper(vec2 p, vec2 a, vec2 b, float ra, float rb) {
  vec2 q = p - a, e = b - a;
  float t = clamp(dot(q, e) / dot(e, e), 0.0, 1.0);
  return length(q - e * t) - mix(ra, rb, t);
}
// Eye squeezed shut (x grows away from the nose) under a worried brow, high in the middle.
float squeezed(vec2 q) {
  float lids = min(taper(q, vec2(-0.12, -0.07), vec2(0.17, 0.10), 0.066, 0.030), taper(q, vec2(-0.12, -0.07), vec2(0.15, -0.21), 0.066, 0.030));
  float brow = min(taper(q, vec2(0.03, 0.265), vec2(0.18, 0.235), 0.038, 0.030), taper(q, vec2(0.03, 0.265), vec2(-0.08, 0.37), 0.038, 0.030));
  return min(lids, brow);
}
float teardrop(vec2 q, float r) {
  float up = clamp(q.y / (r * 2.4), 0.0, 1.0);
  return length(q - vec2(0.0, up * r * 2.4)) - r * (1.0 - up) - 0.008;
}
vec3 beam(vec2 p, float dots) {
  // a star with four pointed rays: two long ones to the sides, two short ones up and down, and a round hot core
  vec2 a = abs(p), ray = vec2(0.07 + 0.88 * pow(1.0 - clamp((uOff - 0.46) / 0.38, 0.0, 1.0), 2.5), 0.05 + 0.075 * smoothstep(0.2, 0.46, uOff) * (1.0 - smoothstep(0.6, 0.86, uOff)));
  vec2 thin = vec2(0.015, 0.022) * pow(max(1.0 - a / ray, 0.0), vec2(1.3, 2.0));
  float d = min(length(vec2(max(a.x - ray.x, 0.0), a.y)) - thin.x, length(vec2(a.x, max(a.y - ray.y, 0.0))) - thin.y);
  d = min(d, length(p) - 0.038 * (1.0 - 0.45 * smoothstep(0.6, 0.9, uOff)));
  float core = clamp((0.008 - d) / 0.016, 0.0, 1.0) * (dots * 0.75 + 0.25), flash = smoothstep(0.15, 0.38, uOff) * (1.0 - smoothstep(0.4, 0.62, uOff));
  float glow = exp(-26.0 * max(d, 0.0)) * 0.32 + exp(-10.0 * length(p)) * 0.28 + exp(-4.0 * length(p * vec2(0.6, 1.0))) * flash * 0.05;
  return (core * 1.3 * vec3(0.88, 0.95, 1.0) + glow * vec3(0.07, 0.36, 1.0)) * smoothstep(0.15, 0.4, uOff) * (1.0 - smoothstep(0.86, 1.0, uOff));
}
// One bar of the wifi picture: a quarter circle with round ends.
float wave(vec2 q, float r) {
  q.x = abs(q.x);
  return (q.x < q.y ? abs(length(q) - r) : length(q - r * 0.70711)) - 0.042;
}
vec3 faceLight() {
  vec2 uv = vec2(vFaceUv.x, 1.0 - vFaceUv.y);
  vec2 whole = vec2(uv.x * 2.0 - 1.0, uv.y * 2.0 - 1.02) / uSize, p = whole;
  if (uOff > 0.0) p.y /= 1.0 - 0.985 * smoothstep(0.0, 0.42, uOff);
  p -= uFace.xy * 0.12;
  float wide = 1.0 + (1.0 - uFace.z) * 0.22;
  vec2 lids = max(uFace.z * uSquint, 0.04), broad = wide + (1.0 - min(uSquint, 1.0)) * 0.2;
  vec2 d = min(eye(vec2(-p.x, p.y), uEyeL, lids.x, broad.x), eye(p, uEyeR, lids.y, broad.y));
  float tail = 1.0, haze = 1.0, charge = 5.0; // charge: the last red bar of the battery
  vec3 ink = vec3(0.82, 0.91, 1.0), halo = vec3(0.07, 0.36, 1.0);
  if (uSymbol >= 0) {
    float so = uFace.w;
    vec2 s = vec2(p.x / (1.0 + (1.0 - so) * 0.2) * 0.5 + 0.5, p.y / max(so, 0.03) * 0.5 + 0.51);
    if (uSymbol == 0) {
      vec2 o = s - vec2(0.5, 0.51);
      float at = atan(o.x, o.y) / 6.2831853 * 12.0, near = floor(at);
      tail = tick(floor(at + 0.5));
      haze = mix(tick(near), tick(near + 1.0), smoothstep(0.0, 1.0, at - near)) * smoothstep(0.0, 0.12, length(o));
    }
    vec3 t = uSymbol < 3 ? texture2D(uSymA, s).rgb : texture2D(uSymB, s).rgb;
    int c = uSymbol < 3 ? uSymbol : uSymbol - 3;
    float v = (c == 0 ? t.r : c == 1 ? t.g : t.b) * 0.4 - 0.1;
    if (uSymbol == 2) {
      vec2 q = vec2(p.x, p.y / max(so, 0.03));
      float bob = sin(uTime * 4.0) * 0.035, puff = 1.0 + 0.06 * sin(uTime * 5.3), turn = uSpin * 0.5235988;
      v = min(curl((q + vec2(0.35, 0.03 + bob)) / puff, turn) * puff, curl((q - vec2(0.35, 0.03 + bob)) * puff, turn + 0.7) / puff);
    }
    if (uSymbol == 6) {
      vec2 q = vec2(p.x, p.y / max(so, 0.03)), big = 1.0 + 0.2 * vec2(uSeesaw, -uSeesaw);
      v = min(six((q + vec2(0.34, -0.07 * uSeesaw)) / big.x) * big.x, seven((q - vec2(0.34, -0.07 * uSeesaw)) / big.y) * big.y);
    }
    if (uSymbol == 7) {
      vec2 q = vec2(p.x + 0.03, p.y / max(so, 0.03));
      float shell = min(abs(box(q, vec2(0.40, 0.21), 0.08)) - 0.034, box(q - vec2(0.49, 0.0), vec2(0.035, 0.08), 0.03));
      charge = box(q + vec2(0.27, 0.0), vec2(0.07, 0.12), 0.02);
      v = shell;
    }
    if (uSymbol == 9) {
      vec2 q = vec2(abs(p.x) - 0.36, p.y / max(so, 0.03)), g = vec2(q.x * sign(p.x), q.y), sway = vec2(sin(uTime * 7.0), cos(uTime * 5.0)) * 0.008;
      float shine = min(length(g - vec2(-0.07, 0.09) - sway) - 0.075, min(length(g - vec2(0.08, -0.04) + sway) - 0.036, length(g - vec2(-0.03, -0.12) - sway) - 0.028));
      float iris = max(length(q) - 0.215, -shine);
      float brow = min(taper(q, vec2(0.0, 0.315), vec2(0.17, 0.27), 0.032, 0.026), taper(q, vec2(0.0, 0.315), vec2(-0.10, 0.40), 0.032, 0.026));
      v = min(iris, brow);
    }
    if (uSymbol == 8) {
      float beat = floor(uTime * 14.0), row = floor(p.y * 9.0), burst = step(0.62, hash(vec2(floor(uTime * 5.0), 3.0)));
      vec2 q = vec2(p.x + (hash(vec2(row, beat)) - 0.5) * 0.42 * burst, p.y / max(so, 0.03));
      v = errorText(q / 1.18) * 1.18;
      tail = haze = (hash(vec2(beat, 7.0)) < 0.14 ? 0.25 : 1.0) * (hash(vec2(row, beat + 5.0)) < 0.12 * burst ? 0.2 : 1.0);
      ink = vec3(1.0, 0.20, 0.14); halo = vec3(1.0, 0.10, 0.05);
    }
    d = (so > 0.001 ? vec2(5.0) : d);
    d = min(d, vec2(v));
  }
  if (uSymbol == 10) d = vec2(5.0);
  if (uPain.x > 0.001) {
    float so = uPain.x;
    vec2 q = vec2(abs(p.x) - 0.33, p.y / max(so, 0.03));
    d = min(uPain.x > 0.02 ? vec2(5.0) : d, vec2(squeezed(q)));
  }
  float wet = 5.0;
  if (uPain.y > 0.0) {
    float grow = smoothstep(0.0, 0.3, uPain.y), fall = max(uPain.y - 0.35, 0.0) / 0.65;
    wet = teardrop(p - vec2(0.47, -0.37 - 0.26 * fall * fall), 0.074 * grow * (1.0 - smoothstep(0.85, 1.0, uPain.y)) + 0.001) * uSize;
  }
  if (uSweat > 0.01) for (int i = 0; i < 2; i++) {
    float run = fract(uTime * 0.85 + float(i) * 0.47), grow = smoothstep(0.0, 0.25, run) * (1.0 - smoothstep(0.86, 1.0, run)), fall = max(run - 0.25, 0.0) / 0.75, side = i == 0 ? 1.0 : -1.0;
    wet = min(wet, teardrop(whole - vec2(side * (0.70 + 0.05 * fall), 0.36 - 0.62 * fall * fall), 0.082 * grow * uSweat + 0.001) * uSize + 0.4 * step(grow * uSweat, 0.03));
  }
  d *= uSize;
  float soft = max(0.006, fwidth(d.x));
  float mask = clamp((soft * 0.5 - d.x) / soft, 0.0, 1.0);
  float dots = texture2D(uLed, vec2(uv.x, uv.y - 0.01)).r;
  float k = -56.0 * uGlow.x * max(d.y, 0.0);
  float glow = mix(exp(k), exp(k * 0.35), uGlow.z) * 0.34 * uGlow.y;
  vec3 c = dots * mix(uGlow.w, 1.0, mask * tail) * mix(vec3(0.82, 0.91, 1.0), ink, mask) + glow * haze * halo;
  vec2 cheek = vec2(abs(p.x) - 0.52, p.y + 0.36);
  cheek.x *= sign(p.x);
  float strokes = min(line(cheek, vec2(-0.13, -0.05), vec2(-0.09, 0.05)), min(line(cheek, vec2(-0.02, -0.05), vec2(0.02, 0.05)), line(cheek, vec2(0.09, -0.05), vec2(0.13, 0.05)))) - 0.024;
  float rosy = uBlush * (1.0 - mask);
  c += rosy * (dots * clamp((soft * 0.5 - strokes * uSize) / soft, 0.0, 1.0) * vec3(1.0, 0.20, 0.38) + exp(-16.0 * max(strokes, 0.0)) * 0.14 * vec3(1.0, 0.10, 0.25));
  if (uSymbol == 10) {
    vec2 q = vec2(p.x, p.y / max(uFace.w, 0.03)) + vec2(0.0, 0.27);
    for (int i = 0; i < 4; i++) {
      float part = (i == 0 ? length(q) - 0.062 : wave(q, 0.185 * float(i) + 0.02)) * uSize, on = clamp(uSignal.x - float(i), 0.0, 1.0);
      float far = -56.0 * uGlow.x * max(part, 0.0), lit = clamp((soft * 0.5 - part) / soft, 0.0, 1.0);
      c = mix(c, dots * mix(0.16, 1.0, on) * ink, lit) + on * mix(exp(far), exp(far * 0.35), uGlow.z) * 0.34 * uGlow.y * halo;
    }
    vec2 x = q - vec2(0.40, 0.03);
    float cross = (min(line(x, vec2(-0.085), vec2(0.085)), line(x, vec2(-0.085, 0.085), vec2(0.085, -0.085))) - 0.036) * uSize, on = uSignal.y;
    c = mix(c, dots * vec3(1.0, 0.16, 0.12), on * clamp((soft * 0.5 - cross) / soft, 0.0, 1.0)) + on * exp(-26.0 * max(cross, 0.0)) * 0.22 * vec3(1.0, 0.08, 0.05);
  }
  if (charge < 4.0) {
    float on = 0.12 + 0.88 * smoothstep(-0.2, 0.3, sin(uTime * 5.0)), lit = clamp((soft * 0.5 - charge * uSize) / soft, 0.0, 1.0);
    c = mix(c, dots * on * vec3(1.0, 0.16, 0.12), lit) + (1.0 - mask) * exp(-26.0 * max(charge, 0.0)) * 0.16 * on * vec3(1.0, 0.08, 0.05);
  }
  float drop = clamp((soft * 0.5 - wet) / soft, 0.0, 1.0);
  c = mix(c, dots * vec3(0.10, 0.62, 1.0), drop) + exp(-60.0 * max(wet, 0.0)) * 0.16 * vec3(0.05, 0.45, 1.0);
  if (uVein > 0.02) {
    float vein = veinMark(p - vec2(0.47, 0.40), 0.135 * uVein) * uSize;
    c += (1.0 - mask) * (dots * clamp((soft * 0.5 - vein) / soft, 0.0, 1.0) * vec3(1.0, 0.12, 0.10) + exp(-26.0 * max(vein, 0.0)) * 0.22 * vec3(1.0, 0.06, 0.04));
  }
  if (uOff > 0.0) c = c * (1.0 + 1.5 * smoothstep(0.0, 0.4, uOff)) * (1.0 - smoothstep(0.3, 0.48, uOff)) + beam(whole, dots);
  return c * 1.7 * step(0.10, vRest.z);
}
`;

export function createFace(data, textures) {
  const uniforms = {
    uLed: { value: textures.led }, uSymA: { value: textures.symA }, uSymB: { value: textures.symB },
    uEyeL: { value: new Array(11).fill(0) }, uEyeR: { value: new Array(11).fill(0) },
    uFace: { value: new THREE.Vector4(0, 0, 1, 0) }, uSymbol: { value: -1 }, uOff: { value: 0 }, uSignal: { value: new THREE.Vector2() }, uSize: { value: data.size }, uSpin: { value: 0 }, uSeesaw: { value: 0 }, uBlush: { value: 0 }, uVein: { value: 0 }, uTime: { value: 0 }, uPain: { value: new THREE.Vector2() }, uSweat: { value: 0 }, uSquint: { value: new THREE.Vector2(1, 1) },
    uGlow: { value: new THREE.Vector4(data.glow.tight, data.glow.bright, data.glow.halo, data.glow.off) },
  };
  return {
    /** 0..1: turns the screen off and on by hand, on top of what the state does. */
    power: 1,
    patch(shader) {
      Object.assign(shader.uniforms, uniforms);
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", "#include <common>\nvarying vec2 vFaceUv;\nvarying vec3 vRest;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nvFaceUv = uv;\nvRest = position;");
      shader.fragmentShader = shader.fragmentShader
        .replace("#include <common>", `#include <common>\n${GLSL}`)
        .replace("#include <emissivemap_fragment>", "totalEmissiveRadiance = faceLight();");
    },
    /** The eye ("L" or "R", as the screen names them) drawn at a point of the screen, or null. It follows the eyes wherever they look. */
    eyeAt(uv, spare = 0.1) {
      if (uniforms.uSymbol.value >= 0) return null;
      const size = uniforms.uSize.value, look = uniforms.uFace.value, x = (uv.x * 2 - 1) / size - look.x * 0.12, y = (1 - uv.y * 2 - 0.02) / size - look.y * 0.12;
      const [side, e, across] = x < 0 ? ["L", uniforms.uEyeL.value, -x] : ["R", uniforms.uEyeR.value, x];
      return Math.abs(across - e[0]) < e[2] + spare && Math.abs(y - e[1]) < e[3] + spare ? side : null;
    },
    /** f: { face_happy: 0..1, face_blink, look_x, ... } */
    set(f) {
      const total = Math.max(data.shape.reduce((s, k) => s + (f[k] || 0), 0) / 1.2, 1);
      for (const [side, u] of [["L", uniforms.uEyeL], ["R", uniforms.uEyeR]]) {
        EYE_KEYS.forEach((k, i) => {
          const e = data.eye[`${side}_${k}`];
          let sum = 0;
          for (const name in e.add) sum += e.add[name] * (f[name] || 0);
          u.value[i] = e.base + sum / total;
        });
      }
      let best = 0, symbol = -1;
      SYMBOLS.forEach((s, i) => { const v = f[`face_${s}`] || 0; if (v > best) { best = v; if (v > 0.5) symbol = i; } });
      const pain = f.pain || 0, lid = (1 - 0.94 * (f.face_blink || 0)) * Math.max(1 - 2.1 * pain, 0.04);
      uniforms.uPain.value.set(Math.max(2 * pain - 1, 0), f.tear || 0); uniforms.uSweat.value = f.sweat || 0;
      uniforms.uFace.value.set(f.look_x || 0, f.look_y || 0, lid * Math.max(1 - 2.1 * best, 0.04), Math.max(2 * best - 1, 0) * lid);
      uniforms.uSymbol.value = symbol; uniforms.uSignal.value.set(f.face_signal || 0, f.face_lost || 0); uniforms.uOff.value = Math.min(Math.max(f.face_off || 0, 1 - this.power, 0), 1);
      uniforms.uVein.value = f.vein || 0; uniforms.uBlush.value = f.blush || 0; uniforms.uTime.value = f.time || 0;
      uniforms.uSeesaw.value = f.hand_seesaw || 0;
      uniforms.uSquint.value.set(f.open_l ?? 1, f.open_r ?? 1);
      uniforms.uSpin.value = ((f.spin || 0) % 1) * 12;
    },
  };
}
