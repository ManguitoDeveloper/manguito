import * as THREE from "three";
import { createMascot } from "../../../manguibot/demo/src/mascot.js";
import { createShade } from "../../../manguibot/demo/src/shade.js";
import model from "../../../manguibot/3d/glb/manguibot.small.glb";
import reflections from "../../../manguibot/demo/assets/reflections.hdr";
import led from "../../../manguibot/demo/assets/led.png";
import symbolsA from "../../../manguibot/demo/assets/symbols_a.png";
import symbolsB from "../../../manguibot/demo/assets/symbols_b.png";
import face from "../../../manguibot/demo/assets/face.json";
import { createForeman } from "./foreman.js";
import { createGlove } from "./glove.js";
import { createGreens } from "./greens.js";
import { createIdea } from "./idea.js";
import { createMachines } from "./machines.js";
import { createStations, LASTS } from "./stations.js";
import { STAGE } from "./end.js";
import { faultOf } from "./more.js";
import { GAP, clamp, createPaint, mix, part, soft, there } from "./kit.js";
import { createPuff } from "../../src/snap.js";
import { FULL, again, lamps, lines, says, shop, stepOf, trades } from "./content.js";
import { dock } from "../../src/content.js";

const $ = (s) => document.querySelector(s), html = document.documentElement, canvas = $("#line"), calm = matchMedia("(prefers-reduced-motion: reduce)").matches, asked = new URLSearchParams(location.search);
const which = lines[asked.get("line")] ? asked.get("line") : "idea", { order: SHORT, title, keys, full } = lines[which]; html.dataset.line = which;
const FAST = 7, BACK = 20, TRAVEL = 1.5, GROW = 3; // FAST: how much quicker a stop ends when you go on, BACK: and how much quicker it runs back. TRAVEL: seconds from one stop to the next, GROW: and for the line to get long or short
const FAR = 2, OUT = 0.15, IN = 0.25, ENTER = { ear: 0, press: 0, shop: 0.22, check: 0.22, clean: 0.22, bad: 0.25, out: 0.22, scout: 0.12, draw: 0.12, stamp: 0.12, lanes: 0.25, review: 0.05, back: 0.05, try: 0.12, notes: 0.12, end: 0.35 }; // FAR: so many stops away he does not travel, he is gone (OUT, seconds) and there again (IN). ENTER: when the first of the crew comes up at a stop, so they come up together with him
let long = Boolean(full) && asked.get("long") !== "0", order = long ? FULL : SHORT; const lastOf = (name) => (name === "lanes" && !faultOf(stations.lap) ? 5.6 : LASTS[name]);
const TWIN = { press: "stamp", shop: "lanes" }; // the stops of the short line that are another one in the long line

// ---------- words ----------
let tongue = asked.get("lang") || (navigator.language.startsWith("es") ? "es" : "en"), goal = 0, pop = null; // pop: he is going (out) or coming, for t seconds, from how big he was
const list = $("#steps"), dots = $("#dots"), stops = $("#stops"), pager = $("#pager"), whole = $("#whole"), read = () => clamp(Math.round(stops.scrollTop / Math.max(1, stops.clientHeight)), 0, order.length - 1), to2 = (i) => stops.scrollTo({ top: i * stops.clientHeight, behavior: calm || pop || Math.abs(i - goal) >= FAR ? "instant" : "smooth" });
const say = () => {
  html.lang = tongue; $("h1").textContent = title[tongue]; [...list.children].forEach((li, i) => { const s = stepOf(which, order[i], long); li.children[0].textContent = s[0][tongue]; li.children[1].textContent = s[1][tongue]; dots.children[i].setAttribute("aria-label", `${i + 1}. ${s[0][tongue]}`); }); list.querySelector(".go").textContent = dock.contact[tongue]; list.querySelector(".again").textContent = again[tongue]; $("#tongue").textContent = tongue === "es" ? "English" : "Español"; whole.lastElementChild.textContent = says[long ? "less" : "more"][tongue]; whole.setAttribute("aria-expanded", long); const [a, , b] = pager.children; a.textContent = "‹"; b.textContent = "›"; a.setAttribute("aria-label", says.before[tongue]); b.setAttribute("aria-label", says.next[tongue]);
  [...$("#lines").children].forEach((a) => { const n = a.dataset.line; a.textContent = lines[n].tab[tongue]; a.href = `?line=${n}&lang=${tongue}`; if (n === which) a.setAttribute("aria-current", "page"); });
};
const mark = () => { [...list.children].forEach((li, i) => { li.classList.toggle("on", i === goal); li.setAttribute("aria-hidden", i !== goal); }); [...dots.children].forEach((b, i) => { b.classList.toggle("on", i === goal); b.classList.toggle("done", i < goal); b.setAttribute("aria-current", i === goal ? "step" : "false"); }); pager.children[1].textContent = `${goal + 1} ${says.of[tongue]} ${order.length}`; pager.children[0].disabled = goal === 0; pager.children[2].disabled = goal === order.length - 1; };
/** The words, the dots and the room to scroll for the line there is now. */
const lay = (k) => { goal = k; html.classList.toggle("long", long); list.innerHTML = order.map((n) => `<li class="at-${n}"><h2></h2><p></p>${n === "end" ? `<div><a class="go" href="../index.html#${which}"></a><button class="again" type="button"></button></div>` : ""}</li>`).join(""); list.querySelector(".again").onclick = () => to2(0); dots.innerHTML = order.map((_, i) => `<button type="button"><b>${i + 1}</b></button>`).join(""); stops.innerHTML = order.map(() => "<i></i>").join(""); [...dots.children].forEach((b, i) => { b.onclick = () => to2(i); }); say(); mark(); stops.style.scrollSnapType = "none"; stops.scrollTop = k * stops.clientHeight; stops.style.scrollSnapType = ""; };
let turned = 0; $("main").addEventListener("wheel", (e) => { if (performance.now() - turned < 700 || Math.abs(e.deltaY) < 12) return; turned = performance.now(); to2(clamp(goal + Math.sign(e.deltaY), 0, order.length - 1)); }, { passive: true });
lay(clamp((+asked.get("stop") || 1) - 1, 0, order.length - 1)); pager.children[0].onclick = () => to2(goal - 1); pager.children[2].onclick = () => to2(goal + 1);
$("#tongue").onclick = () => { tongue = tongue === "es" ? "en" : "es"; say(); mark(); if (calm) step(0); };

// ---------- the scene ----------
// It is made a piece at a time, so whoever draws gets a turn in between. pause: how it waits, the page may bring its own. breath: the same, but only when this turn has taken long enough.
const TURN = 4, pause = window.__pause ?? (() => new Promise((r) => setTimeout(r, 0))); let since = performance.now(); const breath = async () => { if (performance.now() - since < TURN) return; await pause(); since = performance.now(); }, slowly = async (pieces) => { for (;;) { const { done, value } = pieces.next(); await breath(); if (done) return value; } };
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" }); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.VSMShadowMap; renderer.shadowMap.autoUpdate = false; renderer.autoClear = false; renderer.info.autoReset = false;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(26, 1, 0.5, 160), narrow = () => innerWidth / innerHeight < 0.8;
await breath(); const mascot = await createMascot({ renderer, scene, assets: { model, reflections, led, symbolsA, symbolsB, face } }); let skin = null; mascot.root.traverse((o) => { if (o.name === "Mascot_Arm_L") skin = o.material; }); const mirror = skin.envMap, paint = createPaint(mirror);
await breath(); await document.fonts.load("800 40px Manguito");
const room = new THREE.Group(), held = new THREE.Group(); scene.add(room, held); // room: everything but him. held: what he has in his hands
const machines = await createMachines({ reflections: mirror, pause: breath }), belt = machines.belt({ scene: room, most: GAP * (full ? FULL : SHORT).length }); await breath();
const idea = await createIdea({ scene: room, paint, reflections: mirror, words: () => shop[tongue], machines, pause: breath }); await slowly(idea.devices.speaks());
const green = await createGreens({ scene: room, reflections: mirror, paint, calm }); await breath();
const glove = full ? await createGlove({ reflections: mirror }) : null; await breath();
const stations = createStations({ scene: room, front: held, paint, machines, idea, green, words: () => lamps[tongue], names: () => trades[tongue], camera, glove, calm, dark: which === "team", small: narrow() }); await breath();
const foreman = await createForeman({ mascot, scene: held, camera, reflections: mirror, paint, D: idea.D, calm, hands: keys }); await breath();
const shade = createShade(0.004); room.add(shade.mesh);
const sun = new THREE.DirectionalLight("#ffe9c4", 2.7), sky = new THREE.HemisphereLight("#fff8e2", "#7fae4c", 1.75), warm = new THREE.DirectionalLight("#ffd9a0", 0.5), floor = new THREE.Mesh(new THREE.PlaneGeometry(200, 60), new THREE.ShadowMaterial({ color: which === "team" ? "#05060c" : "#0b3d17", opacity: which === "team" ? 0.5 : 0.26 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true;
// what lies on the floor fades out before it ends: the shadow of the belt has a straight edge all across the picture, and the light only reaches so far
floor.material.onBeforeCompile = (s) => {
  s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying float vDeep;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvDeep = (modelMatrix * vec4(position, 1.0)).z;");
  s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vDeep;").replace("gl_FragColor = vec4( color, opacity * ( 1.0 - getShadowMask() ) );", "vec2 edge = min(vDirectionalShadowCoord[0].xy, 1.0 - vDirectionalShadowCoord[0].xy); float seen = max(smoothstep(0.12, -0.85, vDeep), smoothstep(0.2, 0.45, vDeep)) * smoothstep(-2.7, -1.5, vDeep) * smoothstep(0.0, 0.12, edge.x) * smoothstep(0.0, 0.06, edge.y); gl_FragColor = vec4(color, opacity * seen * (1.0 - getShadowMask()));");
}; room.add(floor, sun, sun.target, sky, warm);
sun.castShadow = true; Object.assign(sun.shadow.camera, { left: -4, right: 4, top: 2.6, bottom: -1.6, near: 1, far: 11 }); sun.shadow.mapSize.set(2048, 1024); sun.shadow.radius = 5; sun.shadow.blurSamples = 12; sun.shadow.normalBias = 0.02; sun.shadow.bias = -0.0004;

let sharp = 2, best = 0, lately = [], late = 0;
const resize = () => { renderer.setPixelRatio(Math.min(devicePixelRatio, sharp)); renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); };
const ease = (dt) => { if (dt > 0.049) return; lately.push(dt); if (lately.length >= 60) { const quick = lately.sort((a, b) => a - b)[15]; best = best ? Math.min(best, quick) : quick; lately = []; } if (!best) return; late = Math.max(0, late + (dt > best * 1.5 && dt > 0.0105 ? 1 : -0.12)); const now = Math.min(devicePixelRatio, sharp); if (late > 8 && now > 1.25) { sharp = Math.max(1.25, now * 0.82); late = 0; resize(); } };
let clocks = order.map(() => 0), at = 0, from = 0, trip = 1, to = 0, begun = -1, time = 0, look = 0, now = 0, seenWide = 5, quick = 0, cut = false; // cut: the picture is somewhere else at once. quick: how fast the picture moves on. On a phone he goes ahead by that much, or he would fall behind and out of it
// ---------- how long the line is ----------
let grown = long ? 1 : 0, grow = null, view = 0, last2 = 1; const longX = (n) => FULL.indexOf(TWIN[n] ?? n) * GAP, both = SHORT.map((n) => [SHORT.indexOf(n) * GAP, longX(n)]);
/** Where a stop is while the line grows: the short ones move apart and the new ones come up between them. */
const place2 = () => {
  for (const n of new Set([...SHORT, ...(full ? FULL : [])])) { const b = longX(n), i = SHORT.indexOf(n), own = i >= 0; let a = i * GAP; if (!own) { const k = both.findLastIndex(([, x]) => x <= b), [s0, l0] = both[k], [s1, l1] = both[k + 1] ?? [s0 + GAP * 0.4, l0 + GAP]; a = mix(s0, s1, (b - l0) / (l1 - l0)); } stations.X_OF[n] = mix(a, b, grown); stations.SIZE[n] = own && FULL.includes(n) ? 1 : own ? 1 - grown : grown; }
  last2 = stations.X_OF.end + (narrow() ? STAGE.slim : STAGE.wide).belt; belt.stretch(last2);
}, whereIs = (v) => { const i = clamp(Math.floor(v), 0, order.length - 1), a = stations.X_OF[order[i]], b = stations.X_OF[order[Math.min(order.length - 1, i + 1)]]; return mix(a, b, v - i); };
const actOf = (name) => (name === "lanes" && faultOf(stations.lap) ? "bad" : name === "check" && long ? "clean" : name);
/** Short to long or back, in place: the camera steps back, the belt stretches or shrinks, and it comes back to where you were. */
const change = async () => {
  if (grow) return; await everything; while ((trip < 1 || pop) && !calm) await new Promise((r2) => requestAnimationFrame(r2)); const name = order[to], c = clocks[to], next = !long, then = next ? FULL : SHORT; let k = then.indexOf(name); if (k < 0) k = next ? FULL.indexOf(TWIN[name]) : Math.max(0, SHORT.findLastIndex((n) => longX(n) <= longX(name))); const same = then[k] === name;
  long = next; order = then; clocks = order.map((n, i) => (i < k ? lastOf(n) : i === k ? (same ? Math.min(c, lastOf(n)) : 0) : 0)); at = from = to = k; trip = 1; begun = -1; foreman.leave(); lay(k); history.replaceState(null, "", `?${new URLSearchParams({ line: which, lang: tongue, long: long ? 1 : 0 })}`);
  if (calm) { grown = long ? 1 : 0; place2(); stillAt(k); return; } html.classList.add("growing"); grow = { t: 0, from: grown, to: long ? 1 : 0 };
};
if (full) whole.onclick = change; else whole.remove();
/** How wide and how high he is while he goes or comes: he ducks and is gone, and comes back a little too tall. */
const fit = () => { if (!pop) return [1, 1]; if (pop.out) { const k = pop.t / OUT, duck = there(k, 0, 0.35, 0.5, 1), s = pop.from * (1 - soft(part(k, 0.35, 1))); return [s * (1 + 0.05 * duck), s * (1 - 0.18 * duck)]; } const v = pop.t / IN - 1, s = 1 + 2.4 * v ** 3 + 1.4 * v ** 2; return [Math.min(s, 1.5 - s / 2), s]; };
/** Nobody sees him: everything is at the stop you asked for last, at once. */
const leap = () => { const was = look; if (goal === 0 && to > 0) stations.again(); put(goal); look = was; cut = true; clocks[to] = ENTER[actOf(order[to])]; stations.open(order[to], stations.all[order[to]], true); foreman.leap(); pop = { out: false, t: 0, from: 1 }; };
const travel = (dt) => {
  if (grow) { grow.t += dt / GROW; grown = mix(grow.from, grow.to, soft(part(grow.t, 0.22, 0.72))); view = there(grow.t, 0, 0.3, 0.68, 1); place2(); if (grow.t >= 1) { grow = null; view = 0; html.classList.remove("growing"); } now = to; return; }
  if (!pop?.out && Math.abs(goal - to) >= FAR) pop = pop ? { out: true, t: OUT * 0.35, from: fit()[1] } : { out: true, t: 0, from: 1 };
  if (pop) { pop.t += dt; if (pop.out && pop.t >= OUT && stations.all[order[goal]]) leap(); else if (!pop.out && pop.t >= IN) pop = null; }
  const aim = pop?.out || (trip >= 1 && !stations.all[order[goal]]) ? to : goal; // while the stop you asked for is not made yet, he goes on with this one
  if (trip >= 1 && to !== aim) { const last = lastOf(order[to]), on = aim > to; clocks[to] = on ? Math.max(clocks[to], Math.min(last, clocks[to] + dt * FAST)) : Math.max(0, Math.min(clocks[to], last) - dt * BACK); if (on ? clocks[to] >= last : clocks[to] === 0) { from = to; to += on ? 1 : -1; trip = 0; begun = -1; foreman.leave(); if (to === 0) stations.again(); } }
  if (trip < 1) { trip = Math.min(1, trip + dt / TRAVEL); at = mix(from, to, trip ** 3 * (trip * (6 * trip - 15) + 10)); }
  else if (to === aim) { if (begun !== to && !pop?.out) { begun = to; foreman.begin(actOf(order[to]), stations.X_OF[order[to]], clocks[to] >= lastOf(order[to]) - 0.01); } clocks[to] += dt; }
  now = trip < 1 ? Math.min(from, to) : to;
};
const frame = (dt) => {
  // on a wide screen the buttons are under the picture: where something stands on the floor in front of the belt, the picture goes up so it is not behind them
  const slim = narrow(), h = camera.aspect, iOut = order.indexOf("out"), iLanes = order.indexOf("lanes"), end = soft(clamp(1 - Math.abs(at - iOut))), pan = (slim ? 0.1 : 0.12) * end, mid = whereIs(at) + pan - (slim || iLanes < 0 ? 0 : 0.5 * soft(clamp(1 - Math.abs(at - iLanes)))), keyed = slim && keys ? end * soft(part(clocks[iOut], 6.6, 7.4)) : 0, whole2 = belt.reach + 3.4, wide = mix(slim ? 2.95 : 4.7, slim ? 11 : 6.5 + 0.29 * whole2, view), high = slim ? Math.max(4.4, 2.3 / Math.max(0.3, 0.8 - 285 / innerHeight)) : 2.95, t = Math.tan((camera.fov * Math.PI) / 360), far = Math.max(wide / (2 * t * h), high / (2 * t)), show = 2 * t * far, aim = mix(mid, slim ? Math.min(mid + 1, belt.reach - 5) : 3.4 + 0.13 * whole2, view);
  let was = look; if (cut) { cloud.position.x += aim - look; look = was = aim; cut = false; } look = grow ? aim : dt && !calm ? look + (aim - look) * (1 - Math.exp(-dt * 9)) : aim; seenWide = view > 0 ? Math.max(show * h, belt.reach * 2) : show * h; const side = slim ? 0.02 : -0.06 * show * h * (1 - view), near = (n) => (order.includes(n) ? soft(clamp(1 - Math.abs(at - order.indexOf(n)))) : 0), last = near("end"), foot = mix(slim ? 0.2 : mix(mix(0.115, Math.max(0.115, 0.045 + 80 / innerHeight), which === "team" ? Math.max(...["stamp", "review", "back", "check", "try", "notes", "end"].map(near)) : near("end")), 0.085 + 82 / innerHeight, near("lanes")), slim ? 0.42 : 0.34, view), up = mix(0.19, slim ? 0.42 : 0.34, view), round = (slim ? -0.95 : -0.88) * view, y = show * (0.5 - foot); camera.position.set(look + side + far * Math.cos(up) * Math.sin(round), y + far * Math.sin(up), far * Math.cos(up) * Math.cos(round)); camera.lookAt(look + side, y, 0); camera.updateMatrixWorld();
  const big = 1 + view * (slim ? 1.6 : 9); if (Math.abs(sun.shadow.camera.right - 4 * big) > 0.01) { Object.assign(sun.shadow.camera, { left: -4 * big, right: 4 * big, top: 2.6 + 0.9 * (big - 1), bottom: -1.6 - 0.9 * (big - 1), far: 11 + 3 * (big - 1) }); sun.shadow.camera.updateProjectionMatrix(); } sun.shadow.radius = 5 / big;
  sun.position.set(look - 2.4, 5.2, 3.6); sun.target.position.set(look, 0.5, 0); warm.position.set(look + 4, 1.5, 3); floor.position.x = look; const work = Math.max(near("shop"), near("lanes")); if (dt) quick += (Math.max(0, look - was) / dt - quick) * (1 - Math.exp(-dt * 12)); return slim ? { lean: 0.24, x: -0.86 + pan + 0.17 * keyed + Math.min(1.6, quick / 6), y: 0.03, z: 0.95, tall: 0.74, turn: 0.32 } : { x: mix(-1.42, -1.6, work) + 0.06 * end, y: 0.04 - 0.1 * last, z: 0.45, tall: 0.96 - 0.08 * last, turn: 0.3, hop: 1 - 0.5 * last };
};
// the words of the page are over the left of the picture: what passes behind them is faint there, or nobody could read them. __words: how far they go to the right and down, in pixels; the page says so
const veil = new THREE.Scene(), veiled = new THREE.ShaderMaterial({ uniforms: { to: { value: new THREE.Vector2() }, size: { value: new THREE.Vector2() }, off: { value: 0 } }, vertexShader: "varying vec2 at; uniform vec2 size; void main() { at = vec2(0.5 + 0.5 * position.x, 0.5 - 0.5 * position.y) * size; gl_Position = vec4(position.xy, 0.0, 1.0); }", fragmentShader: "varying vec2 at; uniform vec2 to; uniform float off; void main() { vec2 k = smoothstep(to - vec2(12.0, 0.0), to + vec2(36.0, 48.0), at); gl_FragColor = vec4(0.0, 0.0, 0.0, mix(mix(0.07, 1.0, 1.0 - (1.0 - k.x) * (1.0 - k.y)), 1.0, off)); }", transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcAlphaFactor }), sheet = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), veiled); sheet.frustumCulled = false; veil.add(sheet);
const fade = () => { const to = self.__words; if (!to || view > 0.25) return; veiled.uniforms.to.value.set(...to); veiled.uniforms.size.value.set(innerWidth, innerHeight); veiled.uniforms.off.value = view * 4; renderer.render(veil, camera); };
const draw = () => { // he keeps his own studio light, so he is drawn on his own, over the rest
  renderer.clear(); renderer.info.reset(); room.visible = true; mascot.root.visible = held.visible = false; renderer.shadowMap.needsUpdate = true; renderer.render(scene, camera);
  fade(); renderer.clearDepth(); room.visible = false; mascot.root.visible = held.visible = true; renderer.shadowMap.needsUpdate = true; renderer.render(scene, camera);
};
// his question marks. On a phone they go over his leaf, or they would be in front of what he is looking at
const asks = []; { const mark = "#fefefe"; mascot.tint("ask", mark); mascot.root.traverse((o) => { if (o.isSprite && o.material.color.getHexString() === mark.slice(1)) asks.push(o); }); mascot.tint("ask", "#ffffff"); }
const cloud = new THREE.Group(), puff = createPuff(cloud, undefined, 0.62); held.add(cloud);
const step = (dt, paintIt = true) => {
  time += dt; travel(dt); const place = Object.assign(frame(dt), { fit: fit() }), x = whereIs(at); const rides = Math.min(x, last2 - 0.3); belt.go(rides); idea.root.position.set(rides, belt.high, 0);
  foreman.update(dt, time, x, place, clocks[to]); if (pop?.out && pop.t >= OUT * 0.45 && !pop.gone) { pop.gone = true; cloud.position.set(0, 0, 0); puff.at(mascot.body.localToWorld(new THREE.Vector3(0, 0.5, 0))); } puff.update(dt * 1.4, (innerHeight * renderer.getPixelRatio()) / (2 * Math.tan((camera.fov * Math.PI) / 360))); if (narrow()) for (const o of asks) o.position.setX(-0.33).setY(o.position.y + 0.43); const { him } = stations, stop = stations.X_OF[order[to]]; him.copy(mascot.root.position).setX(mascot.root.position.x - stop); him.carried = foreman.carried; him.turn = foreman.turned;
  stations.update({ order, clocks, now, at, look, wide: seenWide, time, dt, quiet: calm, narrow: narrow(), tall: place.tall, grown: !grow }); shade.under(mascot.root.position.x, mascot.body.position.y * 0.6 + 0.05, mascot.root.position.z); shade.mesh.scale.multiplyScalar(Math.max(0.001, place.fit[0])); if (paintIt) draw();
};
/** Without movement: every stop is one still picture of how it ends. */
const ENDS = { end: 4.1, ear: 4.4, press: 3.9, shop: 7, check: 5.6, out: 8.2, scout: 2.35, draw: 2.6, stamp: 4.9, lanes: 3.95, review: 4, back: 5, try: 8.6, notes: 4.9 }, CLEAN = 3.7;
const stillAt = (k) => { at = from = to = goal = k; trip = 1; time = 1; begun = k; const name = order[k], end = name === "check" && long ? CLEAN : ENDS[name]; clocks = order.map((n, i) => (i < k ? lastOf(n) : i === k ? end : 0)); foreman.begin(actOf(name), stations.X_OF[name], false); const place = frame(0); for (let i = 0; i < 100; i++) foreman.update(1 / 30, 1, whereIs(k), place, Math.min(end, i * 0.12)); if (foreman.things.kind === "clipboard" && ["press", "check", "review"].includes(name)) foreman.things.done(); for (let i = 0; i < 3; i++) step(0); };

place2(); green.ends((x) => x > last2); resize(); addEventListener("resize", () => { resize(); if (!grow) place2(); if (calm) step(0); });
let last = 0, seen = true, running = false, busy = true, handed = false; const turns = []; const awake = () => seen && !document.hidden && !calm;
const loop = (ms) => { if (!awake()) { running = false; if (turns.length) { turns.splice(0).forEach((go) => go()); step(0); } return; } requestAnimationFrame(loop); const dt = Math.min(0.05, Math.max(0, (ms - last) / 1000)); last = ms; if (!busy) ease(dt); turns.shift()?.(); step(dt); };
const wake = () => { if (running || !awake()) return; running = true; last = performance.now(); requestAnimationFrame(loop); };
const put = (k) => { pop = null; at = from = to = goal = k; trip = 1; begun = -1; clocks = order.map((n, i) => (i < k ? lastOf(n) : 0)); look = whereIs(k); mark(); };
put(read());
stops.addEventListener("scroll", () => { const k = read(); if (k === goal || grow) return; goal = k; mark(); if (calm && stations.all[order[k]]) stillAt(k); }, { passive: true });

// ---------- making it, the stops that are needed first ----------
/** Draws something that is not the picture: in the loop right before the real one, and when nothing runs the real one is put back at once. So nobody ever sees it. */
const aside = async (paintIt) => { if (running) await new Promise((r) => turns.push(() => { paintIt(); r(); })); else { paintIt(); if (handed) step(0); } await breath(); };
/** The shaders of everything that is new, made while the graphics card goes on. his: what is drawn with his light, and not with the one of the room. What throws a shadow needs one for that too. */
const known = new Set(), nowhere = new THREE.WebGLRenderTarget(1, 1), shades = [], shaders = async (his) => {
  const fresh = [], want = (o, dark, ...kind) => { const k = [his, dark, o.isInstancedMesh, o.isInstancedMesh && Boolean(o.instanceColor), o.isSkinnedMesh, Object.keys(o.geometry.morphAttributes).length, Object.keys(o.geometry.attributes).length, ...kind].join(); if (!known.has(k)) { known.add(k); fresh.push([o, dark]); } };
  for (const root of his ? [mascot.root, held] : [room]) root.traverse((o) => { if (!o.material) return; want(o, false, o.material.uuid); if (o.castShadow || o.receiveShadow) want(o, true, o.material.side, o.material.map?.channel, o.customDepthMaterial?.uuid); });
  for (const [o, dark] of fresh) {
    let what = o; if (dark) { const m = o.customDepthMaterial ?? new THREE.MeshDepthMaterial(); m.side = o.material.side; m.map = o.material.map; shades.push(m); what = Object.create(o, { material: { value: m }, children: { value: [] } }); }
    room.visible = !his; mascot.root.visible = held.visible = his; renderer.setRenderTarget(dark ? nowhere : null); renderer.compile(what, camera, scene); renderer.setRenderTarget(null); room.visible = mascot.root.visible = held.visible = true; await breath();
  }
  while (renderer.info.programs.some((one) => !one.isReady())) await pause(); since = performance.now();
};
/** The moments when something in a stop is drawn for the first time. They are drawn once while it is made, so none of them stutters later. */
const FIRSTS = { scout: [0.3, 0.6, 1.1], draw: [4.1], lanes: [2.1], review: [1.1], press: [1.6], out: [3.2, 3.4, 5.4, 7.1], end: [2.1] };
const pose = (name, row, moment) => stations.prime(row, name, moment, { narrow: narrow(), tall: 0.9, whole: long }), rehearse = (name, row, moment) => { const back = pose(name, row, moment), was = look, x = stations.X_OF[name]; frame(0); for (const o of [camera, sun, sun.target, warm, floor]) o.position.x += x - look; look = was; camera.updateMatrixWorld(); belt.go(x); idea.root.position.set(x, belt.high, 0); draw(); back(); };
const names = [...new Set([...SHORT, ...(full ? FULL : [])])], recipes = new Map(), recipe = (n) => { if (!recipes.has(n)) recipes.set(n, { pieces: stations.make(n), row: null }); return recipes.get(n); }, piece = (r) => { const { done, value } = r.pieces.next(); if (done) r.row = value; };
const make = async (n) => { const r = recipe(n); while (!r.row) { piece(r); await breath(); } if (stations.all[n]) return; await shaders(false); for (const t of [...(FIRSTS[n] ?? []), 9]) { await aside(() => pose(n, r.row, t)()); await aside(() => rehearse(n, r.row, t)); } if (stations.all[n]) return; stations.open(n, r.row); if (calm && handed && order[goal] === n) stillAt(goal); };
/** Somebody has to see it right now: all that is left of it at once. */
const rush = (n) => { if (stations.all[n]) return; const r = recipe(n); while (!r.row) piece(r); stations.open(n, r.row, true); };
/** How soon a stop is needed: the one you asked for, the two after it, the one before it, and then the rest. */
const soon = (n) => { const i = order.indexOf(n), far = i - goal; return i < 0 ? 100 : far < 0 ? 2.5 - far : far; };
const work = async (most) => { for (;;) { const [n] = names.filter((name) => !stations.all[name]).sort((a, b) => soon(a) - soon(b)); if (!n || soon(n) > most || renderer.getContext().isContextLost()) return; await make(n); } };
await shaders(true); await shaders(false); for (let i = 0; i < 5; i++) { frame(0); foreman.things.dress(0); foreman.keys.visible = i < 1; draw(); await breath(); }
await work(2); put(read()); const everything = work(Infinity).then(() => { busy = false; });
new IntersectionObserver(([e]) => { seen = e.isIntersecting; wake(); }).observe(canvas); addEventListener("visibilitychange", wake);
handed = true; if (calm) stillAt(goal); else wake();
window.__line = { ready: everything, step, get clocks() { return clocks; }, foreman, mascot, stations, idea, renderer, scene, camera, change, get order() { return order; }, get growing() { return Boolean(grow); }, get grown() { return grown; }, get at() { return at; }, get running() { return running; }, get sharp() { return renderer.getPixelRatio(); }, freeze(k, t) { seen = false; rush(order[k]); if (pop || k !== to || clocks[k] > t) put(k); while (clocks[k] < t) step(1 / 60, false); step(0); }, see(on) { seen = on; wake(); } };
html.classList.add("ready");
