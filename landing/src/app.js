import { createDock } from "./dock.js";
import { createTalk } from "./talk.js";
import { createPull } from "./pull.js";
import { nest } from "./nest.js";
import { createStage } from "../../manguibot/source/morph/stage.js";
import { createSwitch } from "./switch.js";
import { createSnap } from "./snap.js";
import { createProjects } from "./projects.js";
import { createLine, fetchLine } from "./line.js";
import { retryFlat } from "./flat.js";
import { createSteps } from "./steps.js";
import { createBall } from "./ball.js";
import { createCrew } from "./crew.js";
import { createThings } from "./things.js";
import { createTravel, toRoom } from "./travel.js";
import { createVoyage, ARM } from "./voyage.js";
import { Vector3 } from "three";
import { createTwin } from "../../manguibot/source/morph/twin.js";
import { mail, paths, small } from "./content.js";

const $ = (s, from = document) => from.querySelector(s), $$ = (s, from) => [...from.querySelectorAll(s)], body = document.body, hub = $("#hub"), canvas = $("#bot"), touch = $("#touch"), leaf = $("#leaf"), panel = $("#switch"), html = document.documentElement, hero = window.__splashWeb;
const { flat } = hero, calm = flat || matchMedia("(prefers-reduced-motion: reduce)").matches, PAGES = Object.keys(paths), ORDER = ["hub", ...PAGES];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), part = (t, a, b) => clamp((t - a) / (b - a)), soft = (x) => x * x * (3 - 2 * x), mix = (a, b, k) => a + (b - a) * k, wait = (ms) => new Promise((r) => setTimeout(r, ms));
const narrow = () => body.classList.contains("mobile"), pageOf = (view) => (view === "hub" ? hub : $(`#page-${view}`));

const sideways = () => innerHeight <= 480 && innerWidth / innerHeight >= 1.05; // a phone held sideways, the same as in style.css

// ---------- where he stands: x and foot are parts of the window, tall is the height of his body against it ----------
const SHOTS = {
  middle: () => ({ x: 0.5, foot: narrow() ? 0.66 : 0.74, tall: narrow() ? 0.3 : 0.455 }),
  top: () => { // he, his arms and the switch beside him fill the part of the window the words leave
    const wide = innerWidth / innerHeight, tall = narrow() ? Math.min(0.27, wide * 0.5) : Math.min(0.5, wide * 0.262);
    // he leans on a wall just inside the edge of the window, so his whole hand shows
    return narrow() ? { x: 0.72, foot: 0.6, tall } : { x: 1 - (0.89 * tall) / BODY / wide, foot: 0.92, tall };
  },
  side: () => (narrow() ? { x: 0.86, foot: 1.075, tall: 0.15 } : { x: 0.86, foot: 0.86, tall: 0.34 }),
  behind: () => (narrow() ? { x: 0.5, foot: 0.62, tall: 0.2 } : { x: 0.5, foot: 0.68, tall: 0.31 }), // seen from behind, on the way to the desk
  desk: () => (narrow() ? { x: 0.5, foot: 0.955, tall: Math.min(0.17, (innerWidth / innerHeight) * 0.36) } : { x: 0.742, foot: 0.79, tall: Math.min(0.345, (innerWidth / innerHeight) * 0.178) }),
  walk: () => (calm ? SHOTS.side() : sideways() ? { x: 1 - 56 / innerWidth, foot: 0.93, tall: 66 / innerHeight } : { // held sideways he waits in the gap beside the card (.track in style.css)
    x: mix(0.2, 0.8, projects?.along || 0), foot: narrow() ? 0.955 : 0.965, tall: Math.min((0.96 - under.cards) / 1.4, narrow() ? Math.min(innerHeight < 760 ? 0.14 : 0.16, (innerWidth / innerHeight) * 0.34) : Math.min(0.185, (innerWidth / innerHeight) * 0.13)) }), // his leaf stays under the cards
  flex: () => (sideways() ? { x: 0.5, foot: 0.98, tall: 0.22 } : narrow() ? { x: 0.5, foot: 0.86, tall: 0.2 } : { x: 0.5, foot: 0.97, tall: 0.31 }),
  end: () => { // beside the conversation. On a phone he takes the room that is left under it, and goes down out of the window when there is none
    if (!narrow() || sideways()) return { x: 0.25, foot: 0.9, tall: Math.min(0.43, (innerWidth / innerHeight) * 0.24) };
    const end = $(".end", pageOf(view)), room = end ? (innerHeight - talks[view].low + Math.max(scrollY, end.offsetTop)) / innerHeight : 0.3; return { x: 0.31, foot: 0.985 + Math.max(0, 0.19 - room) * 2.4, tall: Math.min(0.2, Math.max(0.1, (room - 0.06) / 1.34)) };
  },
  foot: () => { // behind the letters of the word, as big as the room between them and the text above
    const { size, base, over } = under, low = innerHeight - base - size * 0.29, tall = Math.min(narrow() ? size * 3.3 : size * 1.42, narrow() ? innerWidth * 0.52 : Infinity, Math.max(0, low - over) / 1.42); return { x: narrow() ? 0.43 : 0.42, foot: (low + tall * 0.17) / innerHeight, tall: tall / innerHeight };
  },
};
const LAST = new Set(["end", "foot"]); // the places after the projects
const BESIDE = () => (narrow() ? 0.78 : 0.9); // how far to his side the switch is, between him and the words
const D_TALL = 328, D_FOOT = 216; // the letter in the hero's own units
const rest = { x: 0, y: 0, z: 0, aside: 0 }; // how the page's own D is turned right now
/** Where the page's own D floats. It is worked out here, because on a direct link the hero has not been drawn yet. */
const home = () => {
  const aspect = innerWidth / innerHeight, low = narrow() ? nest() : { VIEW_H: aspect >= 1.6 ? 1080 : (1080 * 1.6) / aspect, y: 0 };
  return { x: 0.5 + (narrow() ? 0 : 0.265), foot: 0.5 - low.y + (D_FOOT * 1.5) / low.VIEW_H, tall: (D_TALL * 1.5) / low.VIEW_H, aspect };
};
let scene = { VIEW_H: 1080, aspect: innerWidth / innerHeight };

const TAN = Math.tan((15 * Math.PI) / 180), BODY = 0.95;
let shot = SHOTS.middle(), view = "hub", busy = false, stage = null, ready, closeUp = 0, sw = null, trip = null, snap = null, pull = null, projects = null, things = null, ball = null, twin = null, dim = false, climbing = false;
const frame = (camera, at = shot, up = left ? 0 : trip?.lift || 0) => {
  const h = innerHeight, w = innerWidth, far = BODY / (2 * at.tall * TAN);
  camera.position.set(0, BODY / 2 + Math.sin(up) * far, Math.cos(up) * far); camera.rotation.set(-up, 0, 0); camera.aspect = w / h;
  twin?.before();
  camera.setViewOffset(w, h, -(at.x - 0.5) * w, -(at.foot * h - h / 2 - (at.tall * h) / 2), w, h);
};
/** He is already at the next part while his desk still leaves the window (left: where it is). Each is seen from its own place, so nothing jumps when the desk is gone. */
let left = null; const apart = (camera, what) => { const { floor } = stage.parts, { root } = stage.mascot, rest = what === "rest"; studio.him.visible = floor.visible = !rest; studio.lights.position.set(rest ? studio.at.x - root.position.x : 0, 0, rest ? studio.at.z - root.position.z : 0); trip.show(what !== "him"); if (what !== "all") frame(camera, ...(rest ? [left, trip.lift] : [])); };
/** The lights hang on him. As he walks away from his desk they go after him slowly, and back when he is gone, so the light on the desk never jumps. */
const studio = { him: null, lights: null, at: { x: 0, z: 0 } }, glows = (root, dt) => {
  const { at, lights } = studio, { x, z } = root.position, k = 1 - Math.exp(-dt * 8); if (!trip?.world.visible || (!stray && !left && Math.abs(at.x - x) + Math.abs(at.z - z) < 0.02)) { at.x = x; at.z = z; } else { at.x += ((left ? 0 : x) - at.x) * k; at.z += ((left ? 0 : z) - at.z) * k; }
  lights.position.set(left ? 0 : at.x - x, 0, left ? 0 : at.z - z);
};

// ---------- the D in the hero: closeUp takes it from where it floats to the middle, facing you ----------
let from = null, turnFrom = 0;
// The way back into the D is one clock: he gathers speed as he folds up, turns once, and at the edge of that turn the page's own D takes over and finishes it.
const FOLD = { speed: 2.4, ease: 0.3, melt: [1.09, 1.97], turn: 0.95, end: 2.98 };
let fold = null, astray = 0; // astray: how far his turn is off when a visitor changes their mind halfway
const glide = (x) => x ** 3 * (x * (6 * x - 15) + 10), unglide = (y) => { let a = 0, b = 1; for (let i = 0; i < 24; i++) { const m = (a + b) / 2; if (glide(m) < y) a = m; else b = m; } return (a + b) / 2; };
/** Where in his change he should be: he closes up at an even speed, then the mango melts into the letter evenly, without the snap in the middle. */
const foldAt = (time) => {
  const [melts, done] = FOLD.melt; if (time >= done) return 0;
  return time < melts ? Math.max(1.6, 3.5 - FOLD.speed * (time - FOLD.ease * (1 - Math.exp(-time / FOLD.ease)))) : 0.2 + 1.4 * unglide(1 - soft(part(time, melts, done)));
};
const foldTick = (dt) => {
  if (!fold) { astray *= Math.exp(-dt * 7); return; }
  if (!fold.swap) { const to = home(), k = 1 - Math.exp(-dt * 7); shot = { ...shot, x: mix(shot.x, to.x, k), foot: mix(shot.foot, to.foot, k), tall: mix(shot.tall, to.tall, k) }; }
  const s = stage.at * stage.seconds; if (s > 3.501 && !fold.time) { stage.rate = 1.6; return; }
  if (!fold.time && (fold.adrift += dt) < stage.adrift) { stage.rate = 0; return; }
  fold.time += dt; const { time } = fold, turned = 1 - (1 - part(time, FOLD.turn, FOLD.end) ** 1.6) ** 3.5;
  stage.rate = dt ? Math.max(0, s - foldAt(time)) / dt / 1.25 : 0;
  fold.left = Math.PI * 2 * (1 - turned); fold.turned = turned; if (!fold.swap && turned >= 0.75 && stage.at === 0) fold.swap = time;
  if (time >= FOLD.end) fold = null;
};
hero.pose = ({ anchor, pivot, VIEW_H, aspect }) => {
  scene = { VIEW_H, aspect };
  rest.x = pivot.rotation.x; rest.y = Math.atan2(Math.sin(pivot.rotation.y), Math.cos(pivot.rotation.y)); rest.z = pivot.rotation.z; rest.aside = Math.atan((anchor.position.x / VIEW_H) * 2 * TAN);
  if (fold) { const to = home(), k = 1 - soft(part(fold.time, fold.swap, FOLD.end)); pivot.rotation.y += fold.left; anchor.position.x = mix(anchor.position.x, (to.x - 0.5) * VIEW_H * aspect, k); anchor.position.y = mix(anchor.position.y, (0.5 - to.foot) * VIEW_H + D_FOOT * 1.5, k); }
  if (!closeUp || !from) return;
  const k = closeUp, to = from, scale = (to.tall * VIEW_H) / D_TALL;
  anchor.position.x = mix(anchor.position.x, (to.x - 0.5) * VIEW_H * aspect, k); anchor.position.y = mix(anchor.position.y, (0.5 - to.foot) * VIEW_H + D_FOOT * scale, k);
  anchor.scale.setScalar(mix(anchor.scale.x, scale, k));
  const full = Math.PI * 2; pivot.rotation.set(mix(pivot.rotation.x, 0, k), mix(pivot.rotation.y, turnFrom + full, k), mix(pivot.rotation.z, 0, k));
};
const tween = (ms, fn) => new Promise((done) => { const t0 = performance.now(); (function go(now) { const t = clamp((now - t0) / ms); fn(t); t < 1 ? requestAnimationFrame(go) : done(); })(t0); });
const show = (el, on, ms = 160) => el.animate({ opacity: on ? [0, 1] : [1, 0] }, { duration: ms, fill: "forwards" }).finished.then((a) => { a.commitStyles(); a.cancel(); });
const heroCanvas = $("#sp-canvas"), art = [heroCanvas, $("#sp-flat"), $("#sp-flare")];
const artOn = (on) => { if (twin) twin.shared = on; art.forEach((e) => { e.style.visibility = on ? "" : "hidden"; }); };

// ---------- him ----------
const travel = createTravel({ narrow, setShot: (s) => { shot = s; } });
touch.getBoundingClientRect = () => new DOMRect(0, 0, innerWidth, innerHeight); // his pointer code measures against the whole window; the element itself only covers him
const wake = async () => {
  await document.fonts?.ready;
  await until(() => hero.letter);
  stage = await createStage({ canvas, touch, frame, onStep: () => twin?.draw() }); twin = createTwin(stage, hero.letter); twin.shared = view === "hub";
  stage.alive.movable = stage.alive.bored = false; stage.alive.areas = [touch, leaf]; stage.ending = false; stage.pose = pose; html.classList.add("lined"); stage.mascot.bounds = 3; stage.mascot.hands.most = ARM;
  { const lit = (o) => { let any = false; o.traverse((n) => { any ||= n.isLight; }); return any; }, groups = stage.mascot.root.children.filter((o) => o.isGroup); studio.lights = groups.find(lit); studio.him = groups.find((o) => !lit(o)); }
  let skin = null; stage.mascot.root.traverse((o) => { if (o.name === "Mascot_Arm_L") { skin = o.material; fist.left = o.morphTargetInfluences; } if (o.name === "Arm_R_Hand") fist.hand = o; if (o.name === "Mascot_Arm_R") fist.on.push(o.morphTargetInfluences); });
  sw = await createSwitch({ scene: stage.mascot.root.parent, reflections: skin.envMap, quiet: () => $("audio").muted });
  if (!calm) { trip = await createVoyage({ scene: stage.mascot.root.parent, reflections: skin.envMap, mascot: stage.mascot, tools: TOOLS, sound: sw.sound, said, dark: () => view === "team", sharp: () => stage.sharp }); html.classList.add("sails"); }
  pull = createPull({ stage, touch, tongue: () => html.lang });
  if (!calm) { ball = createBall({ stage, scene: stage.mascot.root.parent, reflections: skin.envMap }); const scene = stage.mascot.root.parent, own = { stage, scene, reflections: skin.envMap }; const [held, crew] = await Promise.all([createThings({ ...own, headset: scene.getObjectByName("Headset"), aside: () => (narrow() ? "L" : "R") }), createCrew(own)]); things = held; projects = createProjects({ stage, canvas, ball, things, crew }); }
  if (!calm) snap = createSnap({ stage, scene: stage.mascot.root.parent, sound: sw.sound, size: (v) => { appear = v; } });
  stage.step(0); sw.root.visible = false; if (trip) trip.world.visible = false;
  return stage;
};
let pace = 0, facing = 1, lastY = 0, lastState = "", landed = 0, appear = 1;
const middle = new Vector3(), TURN = 0.6, fist = { on: [], left: null, hand: null, x: 0, to: 0, turn: 0, turned: 0 }; // x: how far his fingers are closed, turn: how far his wrist is turned towards the cord
const ALONG = new Vector3(-0.9, 0.42, 0.12), THUMB = new Vector3(0.1, 0, 1);
const pose = (root, him) => {
  fist.x += (fist.to - fist.x) * 0.25; if (fist.x > 0.01) for (const f of fist.on) { f[0] *= 1 - fist.x; f[1] *= 1 - fist.x; f[2] = fist.x; } else for (const f of fist.on) f[2] = 0;
  fist.turn += (fist.turned - fist.turn) * 0.2; stage.mascot.hands.grip("R", fist.turn < 0.01 ? 0 : fist.turn, ALONG, THUMB);
  const trick = snap?.now, own = 1 - (trick?.face || 0); if (trick) { for (const f of fist.on) { f[0] = trick.curl; f[1] = trick.tuck; f[2] = trick.grip; } stage.mascot.hands.grip("R", trick.turn, trick.along, trick.thumb); }
  for (const f of fist.on) { const shut = trick ? 0 : projects?.shut || 0, fit = projects?.fit || 0; if (shut) { f[0] *= 1 - shut; f[1] *= 1 - shut; f[1] += 0.35 * shut * (1 - fit); f[2] = 0; } f[3] = shut * fit; }
  if (!trick && projects?.open.close) { const { close, along, thumb } = projects.open; stage.mascot.hands.grip("R", close, along, thumb); }
  if (!trick && things?.on) { const { L, R } = things.pose; if (R) for (const f of fist.on) R.forEach((v, i) => { f[i] = v; }); for (let i = 0; i < 4; i++) fist.left[i] = L ? L[i] : 0; } else if (fist.left) fist.left[2] = fist.left[3] = 0;
  const held = trick ? null : trip?.grip; if (held?.close > 0.01) { for (const f of fist.on) { f[0] *= 1 - held.close; f[1] *= 1 - held.close; f[2] = held.shape; } stage.mascot.hands.grip("R", held.close, held.along, held.thumb); }
  const run = travel.now || trip?.now; stage.over = run ? run.over : 0;
  if (fold?.time) { const k = soft(part(fold.turned, 0, 0.74)); him.rotation.set(rest.x * k, fold.left + (rest.y + rest.aside) * k, rest.z * k); } else { him.rotation.x = him.rotation.z = 0; him.rotation.y += astray; }
  him.rotation.y += run ? run.yaw * own + Math.PI * 2 * Math.round(run.yaw / (Math.PI * 2) + 1e-3) * (1 - own) : yaw() * own; // caught in flight, he turns to you
  if (trip) him.rotation.y += trip.turn * own; him.rotation.order = run || trip?.lean ? "YXZ" : "XYZ";
  if (run) { him.rotation.x = run.pitch * own; him.rotation.z = run.bank * own; root.position.add(middle.set(0, 0.5, 0)).sub(middle.applyEuler(him.rotation)); } // he banks and dives around his middle
  if (trip) { him.rotation.x += trip.lean * own; const s = trip.shift * own, way = trip.now?.yaw || 0; root.position.x += s * Math.cos(way); root.position.z -= s * Math.sin(way); root.position.y += trip.rise; } // to the side, as the desk stands
  if (projects) { const { x, y, turn, roll, bow } = projects.pose, unit = (shot.tall * innerHeight) / BODY; him.rotation.y += turn * own; him.rotation.z += roll * own; him.rotation.x += bow * own; const { big, swung } = projects.open; fist.hand.scale.setScalar(1 + 0.35 * big * own * (1 - projects.shut * projects.fit)); if (swung > 0.01) { fist.left[0] = Math.max(fist.left[0], swung * own); fist.left[1] = swung * own; } else if (!things?.on) fist.left[1] = 0; root.position.x += x * own; root.position.y += y * own; if (stray) { root.position.x += ((stray.x - shot.x) * innerWidth) / unit; root.position.y += ((shot.foot - stray.foot) * innerHeight) / unit; root.scale.multiplyScalar(stray.tall / shot.tall); root.position.z -= stray.back || 0; } }
  if (things?.on) { const { turn, lean, roll } = things.pose; him.rotation.y += turn * own; him.rotation.x += lean * own; him.rotation.z += roll * own; }
  root.scale.multiplyScalar(appear); if (snap?.now) root.position.y += 0.5 * (1 - appear); // in the trick he goes into his middle, not into the floor
  glows(root, tick); twin?.pose(); snap?.shape(); trip?.dress(); ball?.dress(tick); things?.dress(tick); sw?.follow(worker);
};
/** How fast he goes, as he sees it: he is turned towards where he goes. */
const spotNow = new Vector3(), spotWas = new Vector3(), drift = new Vector3(), yaw = () => facing * pace * TURN + 0.45 * Math.tanh(drift.x * 0.5);
const blow = (dt) => {
  const run = travel.now || trip?.now; if (run) { stage.wind.copy(run.wind); drift.set(0, 0, 0); toRoom(shot, spotWas); return; }
  toRoom(shot, spotNow); spotWas.sub(spotNow).divideScalar(-Math.max(dt, 0.004)).setY(0); if (spotWas.length() > 25) spotWas.set(0, 0, 0); // a cut to another place is not a flight
  drift.lerp(spotWas, 1 - Math.exp(-dt * 10)); spotWas.copy(spotNow);
  const v = facing * pace * 1.3 + 0.3 * drift.x, z = 0.3 * drift.z, turned = yaw(); stage.wind.set(v * Math.cos(turned) - z * Math.sin(turned), 0, v * Math.sin(turned) + z * Math.cos(turned)).clampLength(0, 2);
};

// scrolling moves him from one place to the next, and floats him past the projects
const places = () => {
  menu = null; const list = [], flight = trip && $(".flight", pageOf(view)), el = $(".work", pageOf(view)), belt = $(".belt", pageOf(view)); sail = works = null;
  if (flight) {
    const inner = $(".inner", flight), kit = $(".kit", flight), rest = kit ? Math.max(0, kit.scrollHeight - kit.clientHeight) : 0, more = Math.max(0, inner.scrollHeight - inner.parentElement.clientHeight), h = $(".deck", flight).clientHeight, long = h * (narrow() ? 1.5 : 1.8), at = flight.offsetTop;
    const lap = kit && belt ? 2 * h : 0, swap = lap ? 0 : KIT.swap, tools = kit ? h * (swap + KIT.stay) + rest + lap : 0, hold = kit ? 0.35 : 0.8; // lap: the way of the line between the text and the tools, one window to come and one to go. The tools come after it on their own then, without the text making room. without tools he needs the time to take off his headset and leave
    flight.style.height = `${Math.round(h * (1 + hold) + long + more + tools)}px`; sail = { belt, at, long, more, h, end: at + long + more + h * hold + tools, flight, inner, kit, rest, lap, swap, box: at + long + more + h * 0.2, gate: kit ? at + long + more + h * (0.2 + swap + 0.25 + 0.12) + rest + lap : 0 }; list.push({ at, name: "top", state: $(".top", flight).dataset.state }, { at: sail.end, name: "desk", state: "neutral" });
  }
  for (const s of pageOf(view).querySelectorAll("[data-shot]")) {
    if (flight?.contains(s)) continue;
    const top = s.offsetTop, long = Math.max(0, s.offsetHeight - innerHeight);
    list.push({ at: top, name: s.dataset.shot, state: s.dataset.state });
    if (long > innerHeight * 0.4) list.push({ at: top + long, name: s.dataset.shot, state: s.dataset.state });
  }
  if (!calm && el) { const marks = $$(".stop", el), step = marks.at(-1).offsetTop / (marks.length - 1); const flex = $(".flex", pageOf(view)), pre = sail && !sail.kit ? sail.end - innerHeight * 0.4 : flex ? flex.offsetTop : el.offsetTop - innerHeight; works = { el, at: el.offsetTop, step, long: marks.at(-1).offsetTop, end: $(".end", pageOf(view)).offsetTop, pre, gate: pre + innerHeight * 0.12, track: $(".track", el), pitch: $$(".card", el)[1].offsetLeft - $$(".card", el)[0].offsetLeft }; }
  if (projects) projects.work = works;
  const foot = $(".bottom", pageOf(view)), word = $(".brand", foot), size = $("b", word).offsetHeight, text = $(narrow() ? ".thanks" : ".thanks h2", foot); under = { cards: works ? (works.track.offsetTop + works.track.offsetHeight) / innerHeight : 0.7, size, base: word.offsetHeight - size * 0.75, over: innerHeight - foot.offsetHeight + $(".thanks", foot).offsetTop + (narrow() ? text.offsetHeight : text.offsetTop + text.offsetHeight) };
  rests = calm ? [] : resting();
  return list;
};
let under = { cards: 0.7, size: 0, base: 0, over: 0 }, stops = [], rests = [], sail = null, works = null, stray = null, packed = 0, exit = 0, out = 0.5; // exit: he was told to leave, and more than 1 is how much faster than usual. out: where he goes then, 0.5 before the projects and 1.5 after them. works: the part with the projects; at pre the page waits for him to leave. stray: where he is while his desk is still in view without him. packed: how far he is with taking off his headset
/** Where the scroll may rest, from the top down (steps.js): the banner, his desk with the text, the tools, the field, each project, the conversation at the end, the foot. */
const resting = () => {
  const end = $(".end", pageOf(view)), flex = $(".flex", pageOf(view)), most = html.scrollHeight - innerHeight, last = end.offsetTop, low = last + end.offsetHeight - innerHeight, list = [{ from: 0, to: 0 }];
  if (sail) { const { h, kit, rest, box, more, lap, swap } = sail, text = sail.at + sail.long + h * 0.12, tools = box + lap + h * (swap + 0.25); list.push({ from: text, to: text + more, fly: true }); if (lap) list.push({ from: box + h, to: box + h, line: lines[view].turn }); if (kit) list.push({ from: tools, to: tools + rest }); }
  if (flex) list.push({ from: flex.offsetTop, to: flex.offsetTop, walk: Boolean(sail?.kit) });
  if (lines[view] && !sail?.lap) { const at = lines[view].root.offsetTop; list.push({ from: at, to: at, line: lines[view].turn }); }
  if (works) for (let i = 0, n = Math.round(works.long / works.step); i <= n; i++) list.push({ from: works.at + i * works.step, to: works.at + i * works.step, card: true });
  list.push({ from: low - last < innerHeight * 0.12 ? low : last, to: low, end: true }, { from: most, to: most }); return list.map((s) => ({ ...s, from: Math.round(s.from), to: Math.round(s.to) }));
};
const KIT = { swap: 0.45, stay: 0.6 }; // in windows: how long the text takes to make room for the tools, and how long the tools stay at least
/** The banner as it was before he left. */
const ashore = () => { trip.update(0, 0, { on: false, hands: stage.mascot.hands }); if (!sail) return; for (const e of [$(".word", sail.flight), $(".say", sail.flight), $(".skills", sail.flight), sail.kit].filter(Boolean)) e.style.opacity = e.style.transform = e.style.visibility = e.style.pointerEvents = ""; };
const haste = () => Math.max(1, Math.abs(exit));
/** Which way he goes: -2 he stays with the text beside his desk and -1.5 he is at the line, on the page that has it before the tools, -1 he stays with his tools, -0.5 he leaves them, 0 he stays, 0.5 he leaves, 1 the projects are here and he comes in, 1.5 he leaves them, 2 he comes in at the end. */
const bound = (y) => (exit ? out : y > works.end - innerHeight * 0.5 ? 2 : y > works.at + works.long + innerHeight * 0.12 ? 1.5 : y > works.at - innerHeight * 0.5 ? 1 : y > works.gate ? 0.5 : !sail?.kit || y > works.pre - innerHeight * 0.5 ? 0 : y > sail.gate ? -0.5 : !sail.lap || y > sail.box + sail.h * 1.75 ? -1 : y > sail.box + sail.h * 0.4 ? -1.5 : -2);
/** He goes on, unless he is still in the scene of the line. */
const stride = (dt, y) => { if (Math.abs(projects.k % 1) !== 0.5 || !lines[view] || lines[view].gone) projects.walk(dt, bound(y)); };
/** From the banner to the desk, and the content of that section: all of it hangs on the scroll. True while he is there. */
const aboard = (dt) => {
  left = null; stage.apart = null; if (!trip) return false;
  const y = scrollY, h = innerHeight, gone = sail ? (y - sail.end) / h : 1, on = Boolean(sail) && gone < 0.97, { hands } = stage.mascot; if (!on) { if (trip.world.visible && sail && gone > 0) { projects.k = Math.max(projects.k, sail.kit ? -0.5 : 0.5); if (stray) shot = { x: stray.x, foot: stray.foot, tall: stray.tall }; } stray = null; packed = 0; trip.update(dt, sail && gone > 0 ? 1 : 0, { on, hands, leave: sail && !sail.kit && gone > 0 ? 1 : 0 }); return false; }
  if (y - sail.at < 2 || (trip.blank && gone <= 0)) trip.spell($(".word", sail.flight), SHOTS.top()); lastY = y;
  const { kit, lap } = sail, pass = lap ? clamp((y - sail.box) / sail.h, 0, 2) : 0, by = pass > 1 ? pass - 2 : pass, seen = y - pass * sail.h; // pass: 1 when the line fills the window. by: how far up his desk is then. seen: how far the page would be without it

  if (kit) { if (y < sail.at + sail.long) projects.k = lap ? -2 : -1; else if (projects.k > 0 || (!trip.world.visible && y < works.pre - h * 0.5)) projects.k = -0.5; } // a jump from further down: nobody saw him
  const goal = bound(y), away = () => { const { k } = projects; return !kit ? k : k >= -1 ? k + 1 : k <= -1.5 ? k + 2 : -1 - k; }; if (kit && !away() && goal !== projects.k && (goal === -1 || goal === -2)) projects.k = goal; // away: 0 at his desk, 0.5 out of sight. Someone who passes the line in one go does not send him there
  const leaves = kit ? goal !== projects.k : exit > 0 || y > works.gate; packed = !leaves && !away() ? 0 : kit ? (away() > 0 || (packed > 0 && trip.ready) ? 1 : Math.min(1, packed + (dt * haste()) / 0.85)) : leaves ? Math.min(1, packed + (dt * haste()) / 0.75) : 1; if (packed === 1 || away() > 0) stride(dt * haste(), y); if (gone > 0.7 && y > (kit ? sail.gate : works.gate)) projects.k = Math.max(projects.k, kit ? -0.5 : 0.5); const off = away();
  const swap = lap ? +(pass > 1) : kit ? part(y, sail.box, sail.box + h * sail.swap) : 0; trip.update(dt, clamp((y - sail.at) / sail.long), { on, hands, leave: kit ? 0 : packed, goes: Boolean(kit) && packed > 0, walks: Boolean(kit) && off > 0, gone: Boolean(kit) && off >= 0.5, rush: haste(), away: Math.max(part(gone, 0, 0.35), part(Math.abs(by), 0, 0.35)), tools: kit && { on: lap ? pass > 1.9 : swap > 0.45, near: part(y, sail.box + lap - h * 0.7, sail.box + lap) } }); const p = trip.at, S = trip.shot(SHOTS.top(), SHOTS.behind(), SHOTS.desk()); shot = { ...S, foot: S.foot - Math.max(0, gone) - by }; stray = off > 0 ? projects.place(shot, kit ? SHOTS.flex() : SHOTS.walk(), true) : null;
  if (off >= 0.5) { left = shot; stage.apart = apart; shot = { x: stray.x, foot: stray.foot, tall: stray.tall }; stray = null; }
  const say = $(".say", sail.flight), panel = $(".skills", sail.flight), out = part(p, 0.01, 0.12), come = soft(part(p, 0.84, 0.99));
  say.style.transform = `translateY(${soft(out) * 14}vh)`; say.style.opacity = 1 - out; say.style.visibility = out < 1 ? "" : "hidden"; trip.uncover(say, 1 - out);
  panel.style.opacity = come; panel.style.transform = `translateX(${(1 - come) * -5}vw)`; panel.style.pointerEvents = come ? "auto" : "";
  if (lap) { sail.belt.style.transform = `translateY(${(1 - pass) * sail.h}px)`; if (pass) panel.style.transform = `translateY(${-pass * sail.h}px)`; }
  const inside = clamp((y - sail.at - sail.long - sail.h * 0.12) / Math.max(1, sail.more)); sail.inner.style.transform = `translateY(${-inside * sail.more}px)`; sail.inner.parentElement.style.setProperty("--rest", `${Math.round((1 - inside) * sail.more)}px`);
  if (sail.kit) { // the text goes up and the tools come after it
    const off2 = soft(part(swap, 0, 0.5)), up = soft(part(swap, 0.45, 1)), down = clamp((seen - sail.box - h * (sail.swap + 0.25)) / Math.max(1, sail.rest)); if (swap > 0) { panel.style.opacity = 1 - off2; panel.style.transform = `translateY(${-14 * off2}vh)`; panel.style.pointerEvents = off2 < 0.5 ? "auto" : ""; }
    panel.style.visibility = off2 < 1 ? "" : "hidden"; kit.style.visibility = up > 0 ? "visible" : ""; kit.style.opacity = up; kit.style.transform = lap ? `translateY(${(2 - pass) * sail.h}px)` : `translateY(${(1 - up) * 14}vh)`; kit.style.pointerEvents = up > 0.5 ? "auto" : ""; kit.scrollTop = down * sail.rest; kit.style.setProperty("--rest", `${Math.round((1 - down) * sail.rest)}px`);
  }
  pace += (projects.speed - pace) * (1 - Math.exp(-dt * (projects.speed > pace ? 14 : 5))); if (projects.speed) facing = projects.way; const key = `${view}/${p < 0.02 ? "top" : "desk"}`;
  if (key !== lastState && performance.now() - landed > 250) { lastState = key; const next = p < 0.02 && !narrow() ? stops[0].state : "neutral"; stage.mascot.play(next); stage.alive.rest = stage.mascot.info(next).loop ? next : "neutral"; }
  return true;
};
/** Between two places he never goes in a straight line: he flies off and comes back, or dives at you and under the window. */
const bend = (to, from, next, u, along) => {
  const mid = Math.sin(Math.PI * u), size = (k, hold) => { to.foot += to.tall * (k - 1) * hold; to.tall *= k; }; // hold: 1 his head stays where it is, 0.5 his middle does
  if (from !== next) {
    if (next === "foot") return; // the word comes up in front of him
    if (from === "top") { size(1 - 0.5 * mid, 0.5); to.foot -= 0.16 * mid; to.x -= 0.03 * mid; return; }
    to.foot += (narrow() ? 0.55 : 0.85) * mid ** 0.55; size(1 + 0.9 * mid * mid, 0.5); return; // he goes under the window, so he never crosses the text
  }
  if (from !== "top") size(1 - 0.06 * (1 - Math.cos(performance.now() / 1500)), 0.5);
};
const follow = (dt) => {
  if (aboard(dt)) return;
  const y = scrollY; lastY = y;
  const i = Math.max(0, stops.findLastIndex((s) => y >= s.at - 1)), a = stops[i], b = stops[i + 1] || a, far = (y - a.at) / Math.max(1, b.at - a.at), left = (b.at - y) / innerHeight, field = calm && a.name !== b.name && (a.name === "flex" || b.name === "flex"); // with less motion he is at the answer field only while its words are above him, and beside the text the rest of the time
  const u = b === a ? 0 : field ? +(b.name === "flex" ? left < (narrow() ? 0.25 : 0.03) : far > 0.12) : soft(part(far, 0.12, 0.92));
  const A = SHOTS[a.name](), B = SHOTS[b.name](), ease = calm ? 1 : 1 - Math.exp(-dt * 7);
  const aside = soft(part((y - a.at) / Math.max(1, b.at - a.at), 0.02, 0.5)); // off the top he steps aside before the text gets there
  const along = a.name === "top" ? aside : u, want = {}; for (const k of ["x", "foot", "tall"]) want[k] = mix(A[k], B[k], along);
  if (field && b.name === "flex" && !u && left < 0.77) want.foot = 1.6; // the field passes where he stood: he is away until it is in its place
  if (!calm) bend(want, a.name, b.name, along, (y - a.at) / Math.max(1, b.at - a.at));
  let cut = false, quick = ease;
  if (works && !calm) { // to the projects, and from them to the end, he leaves on one side and comes in on the other
    const was = projects.k; if (!sail?.kit && y < works.pre - innerHeight * 0.4) projects.k = 0; else stride(dt * haste(), y);
    const { k } = projects; if (k < 0) Object.assign(want, projects.place(SHOTS.desk(), SHOTS.flex())); else if (k > 1) { if (k < 2 || !LAST.has(a.name)) Object.assign(want, projects.place(SHOTS.walk(), SHOTS[a.name === "foot" ? "foot" : "end"]())); } else if (b.name === "walk" || a.name === "walk" || LAST.has(a.name) || k % 1) Object.assign(want, k > 0 ? projects.place(SHOTS[a.name === "walk" || LAST.has(a.name) ? "flex" : a.name](), SHOTS.walk()) : A);
    if (k % 1) quick = projects.way > 0 && k - Math.floor(k) > 0.5 ? 1 : 1 - Math.exp(-dt * 22); cut = (was < -0.5) !== (k < -0.5) || (was < 0.5) !== (k < 0.5) || (was < 1.5) !== (k < 1.5) || Math.abs(want.x - shot.x) > 0.6;
  }
  for (const k of ["x", "foot", "tall"]) shot[k] += (want[k] - shot[k]) * (cut ? 1 : quick);
  if (narrow() && a.name === "top") { // on a phone he leaves with the page and peeks in from below at the next part
    const p = (y - a.at) / innerHeight, below = p > 0.62; Object.assign(shot, below ? { ...B, foot: mix(1.35, B.foot, soft(part(p, 0.62, 0.95))) } : { ...A, foot: A.foot - p });
  }
  let near = u > 0.5 ? b : a; const wants = projects?.speed || 0; if (works && !calm && LAST.has(near.name) && projects.k < 2) near = stops.find((s) => s.name === "walk"); // his goodbye waits until he stands there
  pace += (wants - pace) * (1 - Math.exp(-dt * (wants > pace ? 14 : 5)));
  if (wants) facing = projects.way;
  const key = `${view}/${near.name}`;
  if (key !== lastState && performance.now() - landed > 250) { lastState = key; const next = narrow() && near.name === "top" ? "neutral" : near.state; stage.mascot.play((near.name === "flex" && pull?.egg?.state) || next); stage.alive.rest = stage.mascot.info(next).loop ? next : "neutral"; }
};
// the switch belongs to the top of the page: it stays where it is on the page while he comes along with you
let menu = null; // where the menu is; places() asks again
/** The cord never crosses the menu: it hangs to the left of it, and where there is no room for that it comes out from under it. */
const tucked = () => narrow() || sideways();
const hang = (x, unit) => { menu ??= $(".bar nav").getBoundingClientRect(); return tucked() ? clamp(x, menu.left + 28, menu.right - 28) : Math.min(x, menu.left - 14 - 0.1 * unit); };
const spot = () => { const S = SHOTS.top(), unit = (S.tall * innerHeight) / BODY; return { S, unit, x: hang(S.x * innerWidth - BESIDE() * unit, unit) + travel.away * innerWidth, y: S.foot * innerHeight - (sail && trip ? part(trip.at, 0, 0.1) * innerHeight * 1.3 : scrollY) }; };
const keep = (dt) => {
  const { S, unit, x, y } = spot(), now = (shot.tall * innerHeight) / BODY, k = unit / now, { one, root } = sw, right = x + (one.half + 0.1) * unit;
  root.visible = view !== "hub" && travel.away < 1.5 && y > -40 && right > 0; root.scale.setScalar(k);
  root.position.set((x - shot.x * innerWidth) / now, (shot.foot * innerHeight - y) / now + one.height * k, one.depth * k); root.updateMatrixWorld(true);
  const hidden = tucked() ? menu.bottom - menu.height / 2 : 0, short = hidden ? hidden / unit + 0.15 : 0; one.fit?.((S.foot * innerHeight) / unit - one.height - short, (tucked() ? 0.3 + 64 / unit : 0.42) - short); // the cord goes on 0.15 above what it is told
  sw.update(dt);
  const usable = root.visible && !dim && !travel.now && !trip?.now; panel.style.display = usable ? "" : "none";
  if (usable) one.hits().forEach((h, i) => { const e = panel.children[i] || panel.appendChild(document.createElement("i")); e.dataset.i = h.i; Object.assign(e.style, { width: `${h.w * unit}px`, height: `${h.h * unit}px`, transform: `translate(${x + (h.x - h.w / 2) * unit}px, ${y - (one.height + h.y + h.h / 2) * unit}px)` }); });
};
/** The switch is on his way: he flies past in front of it, not through it. */
let front = 0;
const passBy = (dt) => {
  if (!travel.now) { front = 0; return; }
  const unit = (shot.tall * innerHeight) / BODY, apart = Math.abs(spot().x - shot.x * innerWidth) / unit;
  front += (0.5 * soft(part(-apart, -1.15, -0.6)) - front) * (1 - Math.exp(-dt * 16)); stage.mascot.body.position.z = front;
};
const cover = () => { // the part of the window that can be poked and petted
  const h = shot.tall * innerHeight, w = h * (stage?.mascot.state === "presentleft" ? 1.75 : 1.25); // leaning, his arms reach far out
  Object.assign(touch.style, { display: view !== "hub" && !busy && !hushed && !stray && !trip?.now && stage?.alive.enabled ? "block" : "none", width: `${w}px`, height: `${h * 1.22}px`, left: `${shot.x * innerWidth - w / 2}px`, top: `${shot.foot * innerHeight - h * 1.2 - ((trip?.rise || 0) * h) / BODY}px` });
};
/** His leaf has a small touch area of its own that goes where the leaf goes. */
const low = new Vector3(), tip = new Vector3();
const coverLeaf = () => {
  leaf.style.display = touch.style.display; if (touch.style.display === "none") return;
  const { camera } = stage.parts; stage.mascot.leafPoint(low, 0.02).project(camera); stage.mascot.leafPoint(tip, 0.31).project(camera);
  const long = Math.hypot((tip.x - low.x) * innerWidth, (tip.y - low.y) * innerHeight) / 2, size = Math.max(matchMedia("(pointer: coarse)").matches ? 72 : 48, Math.min(long, shot.tall * innerHeight * 0.4) * 1.25);
  const desk = sail && scrollY > sail.at + innerHeight * 0.3 && scrollY < sail.end + innerHeight * 0.5; // at his desk the leaf is where a thumb scrolls: up and down is the page's, to the sides still pulls it
  Object.assign(leaf.style, { touchAction: desk ? "pan-y" : "", width: `${size}px`, height: `${size}px`, transform: `translate(${((low.x + tip.x) / 4 + 0.5) * innerWidth - size / 2}px, ${(0.5 - (low.y + tip.y) / 4) * innerHeight - size / 2}px)` });
};
// a link behind his leaf still opens
let pressed = null; leaf.addEventListener("pointerdown", (e) => { pressed = { x: e.clientX, y: e.clientY }; });
leaf.addEventListener("click", (e) => { if (!pressed || Math.hypot(e.clientX - pressed.x, e.clientY - pressed.y) > 6) return; document.elementsFromPoint(e.clientX, e.clientY).map((n) => n.closest("a")).find(Boolean)?.click(); });
/** The scene of the line and the one with him in it never draw together. While he is out of the window here and his desk too, he can be there, and this canvas rests. */
let hushed = false, still = 0, wasAt = 0;
const thrifty = () => { const net = navigator.connection; return Boolean(net && (net.saveData || /2g|3g/.test(net.effectiveType))); }; // then nothing is fetched that may never be seen
let fetched = false; const ahead = () => { if (fetched || thrifty()) return; fetched = true; (window.requestIdleCallback ?? ((go) => setTimeout(go, 600)))(() => fetchLine().catch(() => {})); }; // the file of the line, once the first screen is done
const share = (dt) => {
  const line = lines[view], free = view !== "hub" && !busy && !climbing && !dim; let quiet = false; for (const other in lines) if (other !== view && lines[other].open) lines[other].drop();
  if (line) {
    const { top, bottom } = line.root.getBoundingClientRect(), h = innerHeight; still = scrollY === wasAt ? still + dt : 0; wasAt = scrollY;
    const l = rests.findIndex((s) => s.line), near = l < 0 ? top < h * 1.5 && bottom > -h : scrollY >= rests[l - 1].from - 4 && bottom > h * -1.5; const settled = still > 0.35 && !(trip?.at > 0 && trip.at < 1); if (free && (near ? settled || top < h * 0.5 : still > 1.2 && !thrifty() && !(navigator.deviceMemory <= 4))) line.load(); // as soon as the page is quiet, long before anyone gets there. A phone with little memory makes it only when it is near
    if (calm) quiet = top < h * 0.45 && bottom > h * 0.12; else quiet = free && !snap.now && Math.abs(projects.k % 1) === 0.5 && (sail?.lap ? top < h * 0.1 && top > h * -0.35 : top < h && bottom > 0 && !trip.world.visible); // before the tools his desk is only just above or below the line
    line.update(dt, { shown: quiet, here: quiet && !exit && Math.abs(top) < h * 0.12, from: !sail?.lap && projects?.way < 0 ? 1 : -1, to: !sail?.lap && (exit > 0 || top < -4) ? 1 : -1, far: top > h * 3 || bottom < h * -2, still: free && (settled || top < h * 0.5 && bottom > h * -0.5) });
  }
  if (quiet && !hushed) canvas.style.visibility = "hidden"; hushed = quiet; return quiet;
};
let last = performance.now(), drawing = false, tick = 0;
(function loop(now) {
  requestAnimationFrame(loop); const dt = Math.min(0.05, Math.max(0, (now - last) / 1000)); last = now; tick = dt;
  if (!stage || document.hidden) return; foldTick(dt); if (!drawing) return;
  pull?.update(dt, view !== "hub" && !busy && !dim); travel.tick(dt); passBy(dt); if (view !== "hub" && !dim && (!busy || climbing)) follow(dt); else if (trip?.world.visible) ashore();
  projects?.update(dt, scrollY, view !== "hub" && !busy && !dim, shot); snap?.tick(dt); chatter(dt); keep(dt); blow(dt); stage.gaze = snap?.now?.gaze || travel.now?.gaze || him.seen || trip?.now?.gaze || trip?.gaze || projects?.gaze || things?.gaze || null; if (him.pin !== null) stage.mascot.body.position.x = him.pin; if (view === "hub" || busy) left = stage.apart = null; if (!share(dt)) { stage.step(dt); if (canvas.style.visibility) canvas.style.visibility = ""; } stage.parts.floor.visible = !(view !== "hub" && stops.at(-1)?.name === "foot" && scrollY > stops.at(-1).at - innerHeight * 0.62); cover(); coverLeaf(); if (view !== "hub") talks[view].here(!projects || projects.k > 1.6);
})(last);

// ---------- how he works the switch. Places are measured from the switch ----------
const aim = new Vector3(), want = new Vector3(), him = {
  seen: null, pin: null, // pin: the place he keeps while he works, so a pull never drags him along
  get x() { return him.pin ?? stage.mascot.body.position.x; }, set x(v) { him.pin = stage.mascot.body.position.x = v; }, get y() { return stage.mascot.body.position.y; },
  async stand(from, ms) { const x0 = him.x, x1 = him.reachable(from); await tween(ms, (t) => { him.x = mix(x0, x1, soft(t)); }); },
  reachable: (from) => Math.min(sw.root.position.x + from * sw.root.scale.x, narrow() ? 0.1 : 0.2), // never out of the window
  stay(from) { him.x = him.reachable(from); },
  look(p) { him.seen = sw.world(p); him.seen.z += 0.5; }, hold(p) { stage.mascot.holdHand("R", sw.world(want.copy(p).add(aim)), false); },
  /** Where the middle of his hand is, seen from the switch. */
  palm: (out) => sw.root.worldToLocal(stage.mascot.hands.palm("R", out)), get open() { return fist.x < 0.45; },
  /** Goes after a point with his hand and corrects what is missing until he touches it. */
  async grab(point, most) {
    const t0 = performance.now(), hand = new Vector3(), off = new Vector3(); aim.set(0, 0, 0);
    for (;;) { him.hold(point()); await new Promise(requestAnimationFrame); const t = performance.now() - t0; off.copy(point()).sub(him.palm(hand)); if ((off.length() < 0.03 && t > 120) || t > most) return; if (t > 90) aim.addScaledVector(off, 0.16).clampLength(0, 0.3); }
  },
  reach: (at, ms) => tween(ms, (t) => him.hold(at(t))), let() { aim.set(0, 0, 0); fist.to = fist.turned = 0; stage.mascot.dropHand(true); setTimeout(() => { him.seen = null; }, 250); },
  squash: (v) => stage.mascot.nudge({ squash: v }), up(v) { stage.mascot.rise = v; }, tilt: (v) => stage.mascot.nudge({ x: v }), fist(v) { fist.to = v; fist.turned = 1; },
  until: async (test, most) => { const t0 = performance.now(); while (!test() && performance.now() - t0 < most) await new Promise(requestAnimationFrame); },
  async home() { him.up(0); const { x, z } = stage.mascot.body.position; await tween(520, (t) => { him.x = mix(x, 0, soft(t)); stage.mascot.body.position.z = mix(z, 0, soft(t)); }); him.pin = null; },
};
/** The light. Everything changes in one frame: the room is blank, or it is the page. */
const light = (to) => {
  dim = to === null; html.classList.toggle("off", dim); if (dim) { scrollTo({ top: 0, behavior: "instant" }); return; }
  put(to); arrive(to);
};
const worker = him;
/** At the conversation he has in his hands what your answer needs. */
const chatter = (dt) => {
  if (!things) return; const talk = talks[view], end = talk && $(".end", pageOf(view)), free = Boolean(talk) && !busy && !dim && !snap?.now, near = free && projects.k > 1.9 && Math.abs(scrollY - end.offsetTop) < Math.max(innerHeight * 0.6, end.offsetHeight - innerHeight + innerHeight * 0.3);
  if (!projects.acting) { const wish = near ? talk.wish : null; if (!wish) things.put(); else { if (wish === "agenda" && things.kind !== wish) talk.mark(); things.take(wish); } } things.update(dt, free, Boolean(snap?.now));
};
const work = async (to) => { him.seen = null; stage.alive.rest = "neutral"; stage.mascot.play("neutral"); const v = to === null ? null : PAGES.indexOf(to); await sw.one.work(v, him, () => { sw.one.set(v); light(to); }); };
// ---------- English or Spanish ----------
const tongue = () => html.lang;
const named = (to) => { document.title = to === "hub" ? small.title[tongue()] : `${paths[to].tab[tongue()]}: ${small.title[tongue()]}`; };
const speak = (lang) => {
  html.lang = lang; for (const e of document.querySelectorAll("*")) for (const { name, value } of [...e.attributes]) if (name.startsWith(`data-${lang}-`)) e.setAttribute(name.slice(8), value);
  for (const part of [...Object.values(talks), ...Object.values(lines)]) part.speak(); trip?.forget(); named(body.dataset.view); if (view !== "hub" && stage && !busy) stops = places();
};
document.querySelectorAll(".tongue").forEach((b) => b.addEventListener("click", () => {
  const part = scrollY / Math.max(1, html.scrollHeight - innerHeight), to = tongue() === "es" ? "en" : "es"; try { localStorage.setItem("lang", to); } catch {}
  speak(to); if (view !== "hub") { if (steps) steps.back(); else scrollTo({ top: part * (html.scrollHeight - innerHeight), behavior: "instant" }); lastY = scrollY; } // the other language is longer or shorter: he stays at the same part
}));
// ---------- the sound ----------
{ const button = $(".sound"), sound = window.__splashSound, tell = () => button.setAttribute("aria-pressed", sound.on); tell(); button.addEventListener("click", () => { sound.turn(sound.waiting || !sound.on); tell(); }); } // while the browser holds the sound back, the first touch lets it out
// ---------- going places ----------
const put = (to) => {
  body.dataset.view = to; ORDER.forEach((v) => { pageOf(v).hidden = v !== to; });
  document.querySelectorAll(".bar nav a").forEach((a) => (a.dataset.go === to ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current")));
  named(to); scrollTo({ top: 0, behavior: "instant" }); lastY = 0;
  if (to !== "hub") trip?.spell($(".word", pageOf(to)), SHOTS.top()); // so its dots are in place before anyone sees the page
};
const arrive = (to) => { view = to; landed = performance.now(); lastState = ""; stops = to === "hub" ? [] : places(); if (to !== "hub") $("h1", pageOf(to)).focus({ preventScroll: true }); };
let hurry = false; const speed = () => { if (stage) stage.rate = hurry ? 4.5 : 1.3; };
const until = async (test) => { while (!test()) await new Promise(requestAnimationFrame); };

/** The D comes to the middle of a blank room and wakes up. */
const wakeUp = async (to) => {
  hero.t < 7.3 && hero.skip(); from = SHOTS.middle(); turnFrom = 0; hurry = false; body.classList.add("staging"); const door = $(`.door.${to}`); door?.classList.add("chosen");
  await tween(1050, (t) => { closeUp = t < 0.5 ? 16 * t ** 5 : 1 - (-2 * t + 2) ** 5 / 2; });
  door?.classList.remove("chosen"); await ready;
  shot = SHOTS.middle(); stage.set(0); drawing = true; stage.step(0.016); speed();
  await show(canvas, true, 140); artOn(false); hero.paused = true; stage.go(1);
  await until(() => { speed(); return stage.at * stage.seconds >= 4.28; }); hurry = false; stage.rate = 1.6;
};
/** Back at the start of the page in one frame. */
const jump = () => { projects.reset(); stray = null; exit = 0; scrollTo({ top: 0, behavior: "instant" }); lastY = 0; pace = 0; trip.update(0, 0, { on: false, hands: stage.mascot.hands }); shot = SHOTS.top(); landed = performance.now(); lastState = `${view}/top`; follow(0); stage.step(0); };
/** Back up to the start of the page, where the switch is. From nearby the page scrolls and he comes along; from anywhere else he does his trick. */
const climb = async () => {
  const y = scrollY; if (y < 4) return; climbing = true;
  if (y < innerHeight * 0.2) { await tween(260 + y / 12, (t) => scrollTo({ top: y * (1 - soft(t)), behavior: "instant" })); await wait(260); }
  else { trip.box.let(); await snap.run({ seen: shot.foot - shot.tall * 0.75 > 0 && shot.foot - shot.tall * 0.7 < 1 && shot.x > 0.03 && shot.x < 0.97, from: tapped, jump, pace: () => (hurry ? 2 : 1) }); }
  climbing = false;
};
let tapped = { x: innerWidth / 2, y: 40 }; addEventListener("pointerdown", (e) => { tapped = { x: e.clientX, y: e.clientY }; }, true);
for (const kind of ["wheel", "touchmove"]) addEventListener(kind, (e) => { if (busy && view !== "hub" && e.cancelable) e.preventDefault(); }, { passive: false }); // the page stays where it is while he works
const run = (dir) => travel.run({ start: { ...shot }, end: dir > 0 ? SHOTS.top() : home(), dir, rate: () => (hurry ? 2.2 : 1) });
/** Back at the start he folds into the D in the place where the D floats, while the doors are already there to use. */
const foldUp = async () => {
  hurry = false; closeUp = 0; stage.mascot.play("neutral"); stage.adrift = 1.25; stage.spring = 0.3; stage.go(0); const mine = (fold = { time: 0, adrift: 0, left: 0, turned: 0, swap: 0 });
  await until(() => mine.swap || fold !== mine); if (!mine.swap) return;
  artOn(true); await new Promise(requestAnimationFrame); await show(canvas, false, 180); if (view === "hub" && !busy) drawing = false; stage.spring = 1;
};
let wanted = null, asked = false; // asked: for the conversation, while he was still busy
const next = () => { const to = wanted, form = asked; wanted = null; asked = false; if (to && to !== view) go(to); else if (form) reach(); };
/** Contact: he appears where the D is, snaps his fingers and is at the form with you. */
const toForm = () => {
  dim = false; html.classList.remove("off"); put("idea"); arrive("idea"); sw.one.set(PAGES.indexOf("idea"), true); travel.away = 0; toTalk();
};
/** The end of the page he is on, in one frame. */
const toTalk = () => {
  projects.k = 2; stray = null; exit = 0; pace = 0;
  scrollTo({ top: rests.find((s) => s.end).from, behavior: "instant" }); trip.update(0, 0, { on: false, hands: stage.mascot.hands }); lastY = scrollY; shot = SHOTS.end(); lastState = `${view}/end`; follow(0); shot = SHOTS.end(); stage.step(0);
};
// A card with a film plays it while you are on that card, not while it only peeks in from the side. With less motion asked for, its picture stays.
if (!calm) { const seen = new IntersectionObserver((list) => list.forEach(({ target, intersectionRatio: much }) => { const film = target.querySelector("video"); if (much > 0.6) film.play().catch(() => {}); else film.pause(); }), { threshold: [0, 0.6, 0.9] }); document.querySelectorAll(".card:has(video)").forEach((card) => seen.observe(card)); }
const field = () => { if (matchMedia("(hover: hover) and (pointer: fine)").matches) talks[view].focus(); }; // on a phone it would open the keyboard over him
const go = async (to, contact = false) => {
  if (!ORDER.includes(to)) to = "hub"; if (busy) { wanted = to; asked = false; return; } if (to === view && !dim) return;
  if (flat) { light(to); if (contact) { scrollTo({ top: $(".end", pageOf(to)).offsetTop, behavior: "instant" }); field(); } return; }
  busy = true; hurry = false; wanted = null; const was = view; await ready;
  try {
    if (calm) { sw.one.set(to === "hub" ? null : PAGES.indexOf(to), true); travel.away = 0; light(to); body.classList.remove("staging"); stage.set(to === "hub" ? 0 : 1); if (contact) { scrollTo({ top: $(".end", pageOf(to)).offsetTop, behavior: "instant" }); field(); } if (to !== "hub") { shot = contact ? SHOTS.end() : SHOTS.top(); drawing = true; canvas.style.opacity = 1; } else { drawing = false; canvas.style.opacity = 0; artOn(true); hero.paused = false; } return; }
    if (was === "hub") {
      if (stage.at === 0) await wakeUp(contact ? null : to); else { if (fold) { stage.spring = 1; astray = fold.time ? stage.mascot.body.rotation.y % (Math.PI * 2) : 0; if (astray > Math.PI) astray -= Math.PI * 2; fold = null; } body.classList.add("staging"); stage.go(1); stage.rate = 3; await until(() => stage.at === 1); }
      if (contact) {
        await until(() => { stage.rate = hurry ? 4.5 : 3; return stage.at === 1; }); climbing = true;
        await snap.run({ seen: true, jump: toForm, pace: () => (hurry ? 2 : 1) }); climbing = false; field(); him.home(); return;
      }
      dim = true; html.classList.add("off"); put(to); view = to; sw.one.set(null, true); await run(1); await work(to);
    } else {
      await climb(); if (to !== "hub") await work(to);
      else {
        if (!dim) { await work(null); await him.home(); await wait(120); }
        hero.settled = true; hero.skip(); hero.paused = false; await run(-1);
        body.classList.add("staging"); artOn(false); light("hub"); await wait(40); body.classList.remove("staging"); foldUp().catch(console.error);
      }
    }
    if (to !== "hub") him.home();
  } finally { busy = false; next(); }
};

// ---------- the toolbox ----------
const chips = [...document.querySelectorAll(".tool")], TOOLS = chips.filter((c) => c.closest(".page") === chips[0].closest(".page")).map((c) => ({ id: c.dataset.tool, logo: c.dataset.logo, letters: c.dataset.letters, ink: c.classList.contains("ink") }));
let group = -1; const why = (n) => { if (n === group) return; group = n; document.querySelectorAll(".whys").forEach((w) => [...w.children].forEach((p, i) => p.classList.toggle("on", i === n))); };
/** He took a tool out: the list shows which one, and what that group is for. waiting: you already asked for another one. */
// One tool is lit at a time. Yours lights at once; he only hears of it when the pointer rests, so sweeping over the list queues nothing.
const SETTLE = 70; let settling = 0;
const lightUp = (tool, group) => { for (const c of chips) c.classList.toggle("now", c.dataset.tool === tool); why(+group); };
const said = (tool) => { if (!settling) lightUp(tool.id, chips.find((c) => c.dataset.tool === tool.id).dataset.group); };
const askFor = (chip) => { if (!trip?.box.busy) return; const { tool, group } = chip.dataset; clearTimeout(settling); lightUp(tool, group); settling = setTimeout(() => { settling = 0; trip.box.ask(tool); }, SETTLE); };
for (const kit of document.querySelectorAll(".kit")) {
  const mine = [...kit.querySelectorAll(".tool")]; mine[0].tabIndex = 0; // one stop for the keyboard, then the arrows
  kit.addEventListener("pointerover", (e) => { const chip = e.target.closest(".tool"); if (chip && e.pointerType === "mouse" && !chip.contains(e.relatedTarget)) askFor(chip); });
  kit.addEventListener("click", (e) => { const chip = e.target.closest(".tool"); if (chip) askFor(chip); });
  kit.addEventListener("focusin", (e) => { if (e.target.matches(".tool:focus-visible")) askFor(e.target); });
  kit.addEventListener("keydown", (e) => { const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key], i = mine.indexOf(e.target); if (!step || i < 0) return; e.preventDefault(); const next = mine[(i + step + mine.length) % mine.length]; e.target.tabIndex = -1; next.tabIndex = 0; next.focus({ preventScroll: true }); });
}

// ---------- the page around him ----------
document.addEventListener("click", (e) => {
  const link = e.target.closest("[data-go]"); if (!link || e.metaKey || e.ctrlKey || e.shiftKey) return;
  e.preventDefault(); const to = link.dataset.go; if (to !== view) history.pushState(null, "", to === "hub" ? location.pathname + location.search : `#${to}`); go(to, "contact" in link.dataset);
});
addEventListener("popstate", () => go(location.hash.slice(1) || "hub"));
addEventListener("pointerdown", (e) => { if (busy) hurry = true; else if (view === "hub" && hero.t < 7.3 && !e.target.closest("a, button") && !window.__splashSound.waiting) hero.skip(); }); // while its sound waits for a touch, the first one turns it on
addEventListener("keydown", (e) => { if (!["Escape", "Enter", " "].includes(e.key)) return; if (busy) hurry = true; else if (view === "hub" && hero.t < 7.3 && e.key === "Escape") hero.skip(); });
addEventListener("resize", () => { if (view !== "hub") stops = places(); });
new ResizeObserver(() => { if (view !== "hub" && !busy) stops = places(); }).observe(body);
if (!calm) createDock($(".dock ul"));
for (const part of [".doors", ".dock"]) $(part).addEventListener("focusin", () => { if (hero.t < 7.3) hero.skip(); });
// the whole first screen takes the colour of the door you are at
{
  const tint = (e) => { const door = busy || e.type.endsWith("out") || e.type === "click" ? null : e.target.closest(".door"); if (door && (e.pointerType || "mouse") === "mouse") body.dataset.world = door.dataset.go; else delete body.dataset.world; };
  for (const kind of ["pointerover", "pointerout", "focusin", "focusout", "click"]) $(".doors").addEventListener(kind, tint);
}

/** From the foot to the top: the same trick as with another page. */
const rise = async () => {
  if (busy || climbing) return; if (calm) scrollTo({ top: 0, behavior: "instant" });
  else { busy = true; hurry = false; try { await climb(); him.home(); } finally { busy = false; next(); } }
  $("h1", pageOf(view)).focus({ preventScroll: true });
};
for (const up of document.querySelectorAll(".rise")) up.addEventListener("click", rise);
/** From anywhere on a page to its conversation: he snaps his fingers and is there with you. From the foot, right under it, the page scrolls. */
const reach = async () => {
  if (view === "hub") return; if (busy || climbing) { asked = true; hurry = true; return; }
  if (calm) { scrollTo({ top: $(".end", pageOf(view)).offsetTop, behavior: "instant" }); field(); return; }
  const end = rests.find((s) => s.end).from, way = end - scrollY; busy = true; hurry = false;
  try {
    climbing = true; if (Math.abs(way) > innerHeight * 1.1) { trip.box.let(); await snap.run({ seen: shot.foot - shot.tall * 0.75 > 0 && shot.foot - shot.tall * 0.7 < 1 && shot.x > 0.03 && shot.x < 0.97, from: tapped, jump: toTalk, pace: () => (hurry ? 2 : 1) }); lastState = ""; }
    else if (Math.abs(way) > 4) { const from = scrollY; await tween(420, (t) => scrollTo({ top: from + way * soft(t), behavior: "instant" })); }
    climbing = false; field(); him.home();
  } finally { climbing = false; busy = false; next(); }
};
$(".reach").addEventListener("click", reach);
// ---------- the conversation at the end of each page ----------
/** Another answer: the page goes to where the talk starts, before it can think that it stands between two stops. */
const turn = () => { if (view === "hub" || busy) return; stops = places(); const end = rests.findIndex((s) => s.end); if (steps && end >= 0) steps.home(end); else { const top = $(".end", pageOf(view)).offsetTop; if (scrollY > top) scrollTo({ top, behavior: "instant" }); } };
const talks = Object.fromEntries($$("[data-talk]", document).map((root) => [root.dataset.talk, createTalk({ root, page: root.dataset.talk, react: (state) => { if (view === root.dataset.talk && !busy) stage?.mascot.play(state); }, hold: () => (view === root.dataset.talk && !busy ? things : null), turn })]));

// ---------- the production line ----------
const lines = Object.fromEntries($$(".belt", document).map((root) => [root.dataset.line, createLine({ root, calm, contact: () => reach() })]));
/** To look at one moment of it, from the console or a test: portfolio.freeze(4, 2.5) goes to the line and stands still at step 4 after 2.5 seconds. */
const freeze = async (step, seconds = 6) => {
  const line = lines[view]; scrollTo({ top: rests.find((s) => s.line)?.from ?? line.root.offsetTop, behavior: "instant" }); while (!(line.scene && (calm || line.running))) await new Promise(requestAnimationFrame);
  await new Promise((go) => { setTimeout(go, 1200); }); line.hold(step - 1, seconds);
};

addEventListener("resize", () => trip?.forget());
// ---------- start ----------
document.fonts?.load("900 40px Manguito"); // the big words of the pages are drawn from it, and nothing on the first screen asks for it
speak(tongue());
history.scrollRestoration = "manual";
const first = location.hash.slice(1); let seen = false; try { seen = sessionStorage.getItem("seen") === "1"; sessionStorage.setItem("seen", "1"); } catch {}
if (seen || paths[first]) { hero.settled = true; hero.skip(); }
if (flat) { for (const talk of Object.values(talks)) talk.here(true); if (paths[first]) light(first); }
else if (paths[first]) { // a shared link starts in the blank room with him already at the switch
  put(first); hero.paused = true; artOn(false); busy = true; view = first; travel.away = 0; if (!calm) { dim = true; html.classList.add("off"); }
  ready = wake().then(async () => {
    stage.set(1); shot = SHOTS.top(); sw.one.set(calm ? PAGES.indexOf(first) : null, true); appear = calm ? 1 : 0.001; drawing = true; canvas.style.opacity = 1;
    if (calm) { arrive(first); busy = false; return; }
    await tween(650, (t) => { appear = Math.max(0.001, 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2); }); appear = 1; await wait(250); await work(first); busy = false; him.home(); next();
  });
} else ready = new Promise((r) => { const start = () => r(wake()); (function check() { if (hero.t > 7.4 || busy) start(); else setTimeout(check, 120); })(); });
ready?.then(() => setTimeout(ahead, 1200), () => {}); ready?.catch((e) => { console.error(e); if (!stage) retryFlat(); });
// a touch on the switch asks him to work it: he sets off at once, and the page changes when he does
panel.addEventListener("pointerover", (e) => { if (e.target !== panel && !busy && e.pointerType === "mouse") sw.one.hover?.(); });
panel.addEventListener("pointerdown", (e) => {
  if (e.button || e.target === panel) return; e.preventDefault();
  const { unit, x, y } = spot(), to = PAGES[sw.one.ask({ x: (e.clientX - x) / unit, y: (y - e.clientY) / unit - sw.one.height })];
  if (to === view) return; if (location.hash !== `#${to}`) history.pushState(null, "", `#${to}`); go(to);
});
// the thin scrollbar on the edge: press or drag it and the page goes there
document.addEventListener("focusin", (e) => { const at = e.target.closest?.(".belt") && !busy && rests.find((s) => s.line); if (at && Math.abs(scrollY - at.from) > 2) scrollTo({ top: at.from, behavior: "instant" }); }); // tabbing to the line takes him there
const steps = calm ? null : createSteps({ stops: () => (view === "hub" ? [] : rests), work: () => works, free: () => view !== "hub" && !busy && !climbing && !pull?.on, leave: (way) => { exit = way; if (way) out = way > 0 ? Math.floor(projects.k) + 0.5 : Math.ceil(projects.k) - 0.5; }, gone: () => Math.abs(projects.k % 1) === 0.5 && (lines[view]?.gone ?? true), here: () => projects?.k });
document.addEventListener("focusin", (e) => { const card = e.target.closest?.(".card"); if (!card) return; card.closest(".pin").scrollLeft = 0; projects?.show(card); requestAnimationFrame(() => { if (document.activeElement === e.target) projects?.show(card); }); }); // tabbing to a project takes him there
const rail = $(".rail"), ride = (e) => { if (e.buttons & 1) scrollTo(0, (e.clientY / innerHeight) * (html.scrollHeight - innerHeight)); };
rail.addEventListener("pointerdown", (e) => { e.preventDefault(); rail.setPointerCapture(e.pointerId); ride(e); }); rail.addEventListener("pointermove", ride);
window.portfolio = { travel, get things() { return things; }, get walked() { return projects?.k; }, get acting() { return projects?.acting; }, get line() { return lines[view]; }, freeze, get hushed() { return hushed; }, get snap() { return snap; }, get trip() { return trip; }, get twin() { return twin; }, get fold() { return fold; }, go, get pull() { return pull; }, get ball() { return ball; }, get rests() { return rests; }, get view() { return view; }, get busy() { return busy; }, get stage() { return stage; }, get sw() { return sw; } };
