import * as THREE from "three";

// The flight through the blank room, from the start to the cord and back. It is a loop in real depth: he climbs away from you, dives,
// sweeps up close past the screen and drops into his place. The camera, his route and the cord share one clock.
const clamp = (v) => Math.min(1, Math.max(0, v)), part = (t, a, b) => clamp((t - a) / (b - a)), soft = (x) => x * x * (3 - 2 * x), glide = (x) => x ** 3 * (x * (6 * x - 15) + 10), mix = (a, b, k) => a + (b - a) * k;
const MS = 2300, FAR = 1.7, FAST = 0.17, MOST = 2.3; // FAR: how many windows wide the room is. FAST and MOST: how much of his speed he feels, and the top of it
const BODY = 0.95, TAN = Math.tan((15 * Math.PI) / 180), TAU = Math.PI * 2;
const camera = (t) => glide(part(t, 0.09, 0.93));

/** A place in the window (x, foot and tall are parts of it) as a point in the room, seen from the camera, in his own units. And back. */
export const toRoom = ({ x, foot, tall }, out = new THREE.Vector3()) => out.set(((x - 0.5) * innerWidth * BODY) / innerHeight / tall, ((0.5 - foot + tall / 2) * BODY) / tall, -BODY / (2 * TAN * tall));
const toWindow = (p) => { const tall = -BODY / (2 * TAN * p.z); return { x: 0.5 + (p.x * tall * innerHeight) / BODY / innerWidth, foot: 0.5 + tall / 2 - (p.y * tall) / BODY, tall }; };

// the places he flies through: across and down (his middle) in the window, and how tall he looks there. Small is far away
const WAY = {
  wide: { 1: [[0.74, 0.22, 0.2], [0.3, 0.3, 0.16], [0.22, 0.74, 0.4], [0.5, 0.58, 0.74]], "-1": [[0.48, 0.6, 0.74], [0.2, 0.43, 0.36], [0.42, 0.7, 0.17], [0.7, 0.23, 0.22]] },
  slim: { 1: [[0.78, 0.2, 0.12], [0.26, 0.26, 0.09], [0.24, 0.7, 0.22], [0.5, 0.5, 0.41]], "-1": [[0.46, 0.55, 0.41], [0.24, 0.27, 0.19], [0.4, 0.62, 0.1], [0.74, 0.2, 0.13]] },
};

export function createTravel({ setShot, narrow }) {
  let now = null, trip = null, away = 1;
  const p = new THREE.Vector3(), q = new THREE.Vector3();
  const tick = (dt = 0) => {
    if (!trip) return;
    const s = (dt * 1000 * trip.rate()) / MS; trip.t += s; const t = clamp(trip.t), { end, dir, route, low } = trip, ease = (x) => soft(clamp(x)), u = ease(t);
    route.getPoint(u, p); setShot(toWindow(p)); away = FAR * (dir > 0 ? 1 - camera(t) : camera(t));
    route.getPoint(ease(t + 0.004), q).sub(route.getPoint(ease(t - 0.004), now.speed)).divideScalar((0.008 * MS) / 1000);
    // he turns to where he flies, so you see his back as he leaves and his face as he comes. Turns add up, they never flip
    if (q.lengthSq() > 0.01) { const to = Math.atan2(q.x, q.z * 0.6); trip.heading += Math.atan2(Math.sin(to - trip.heading), Math.cos(to - trip.heading)); }
    const place = toWindow(p), near = soft(part(place.tall / trip.close, 0.5, 0.8)), most = mix(Math.PI, 0.5, near), home = TAU * Math.round(trip.heading / TAU); // close to the screen he keeps his face to you
    const wants = mix(mix(0, home + Math.min(most, Math.max(-most, trip.heading - home)), soft(part(t, 0, 0.16))), home, soft(part(t, 0.7, 0.97)));
    const was = now.yaw; now.yaw += (wants - now.yaw) * (t < 1 ? 1 - Math.exp(-s * 26) : 1);
    const turning = s ? (now.yaw - was) / ((s * MS) / 1000) : 0, calmly = 1 - Math.exp(-s * 22);
    now.bank += (-0.55 * Math.tanh(turning * 0.13) - now.bank) * calmly; now.pitch += (-0.4 * Math.tanh(q.y * 0.16) * soft(part(t, 0, 0.12)) * (1 - soft(part(t, 0.8, 0.98))) - now.pitch) * calmly;
    const feel = MOST * Math.tanh((q.length() * FAST) / MOST), k = feel / Math.max(1e-3, q.length()), c = Math.cos(now.yaw), n = Math.sin(now.yaw);
    now.wind.set((q.x * c - q.z * n) * k, q.y * k, (q.x * n + q.z * c) * k);
    now.over = Math.max(0, p.y - mix(low[0], low[1], u));
    const you = soft(part(c, 0.35, 0.8)); now.gaze.set(-n * 4 * you, mix(0.75, 0.6, you), mix(3, c * 4, you)); // he looks ahead, and at you when he comes by
    if (trip.t >= 1) { setShot({ ...end }); now = null; const { done } = trip; trip = null; done(); }
  };
  return {
    get now() { return now; }, tick,
    /** How far off to the side the switch still is, in windows. */
    get away() { return away; }, set away(v) { away = v; },
    run: ({ start, end, dir, rate }) => new Promise((done) => {
      const way = WAY[narrow() ? "slim" : "wide"][dir].map(([x, middle, tall]) => toRoom({ x, foot: middle + tall / 2, tall })), from = toRoom(start), to = toRoom(end);
      trip = { t: 0, close: narrow() ? 0.41 : 0.76, end, dir, rate, done, heading: 0, low: [from.y, to.y], route: new THREE.CatmullRomCurve3([from, ...way, to], false, "catmullrom", 0.5) };
      now = { yaw: 0, bank: 0, pitch: 0, over: 0, wind: new THREE.Vector3(), speed: new THREE.Vector3(), gaze: new THREE.Vector3(0, 0.6, 4) }; tick();
    }),
  };
}
