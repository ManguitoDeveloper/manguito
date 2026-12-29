import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { createMascot } from "./mascot.js";
import { createAlive } from "./alive.js";
import { createPanel, moods, sliders } from "./panel.js";
import { createBot } from "./bot.js";
import { createLine } from "./line.js";
import { createSolo, TRADES } from "./green.js";
import { createCrowd } from "./crowd.js";
import model from "../../3d/glb/manguibot.small.glb";
import reflections from "../assets/reflections.hdr";
import led from "../assets/led.png";
import symbolsA from "../assets/symbols_a.png";
import symbolsB from "../assets/symbols_b.png";
import face from "../assets/face.json";

const params = new URLSearchParams(location.hash.slice(1));
const canvas = document.querySelector("canvas"), list = document.querySelector("nav"), toggle = document.querySelector("input"), note = document.querySelector("p"), picker = [...document.querySelectorAll(".who button")], reacts = toggle.closest("label");
const narrow = () => canvas.clientWidth / canvas.clientHeight < 0.9;

async function run() {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: params.has("still") });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.VSMShadowMap;
  renderer.autoClear = false;
  await document.fonts.load('800 40px "Manguito"');
  const camera = new THREE.PerspectiveCamera(39.97, 1, 0.1, 60);
  const controls = new OrbitControls(camera, canvas);
  controls.enablePan = false; controls.enableDamping = true;
  controls.maxPolarAngle = 2;
  const aimed = new THREE.Vector3(), goal = new THREE.Vector3(), gap = new THREE.Vector3();
  let act = null, clock = 0, timer = null;

  const fit = (turn = null) => {
    const own = params.has("state") && params.has("still") ? null : act?.frame, frame = own && narrow() && own.slim ? { ...own, ...own.slim } : own, half = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const az = turn ?? controls.getAzimuthalAngle(), up = frame?.lift ?? 0;
    let dist = 2.72 / Math.min(1, camera.aspect * 1.05);
    if (params.has("still") && !frame) dist = 2.3;
    if (frame) dist = Math.max(frame.h / (2 * half), frame.w / (2 * half * camera.aspect));
    aimed.set(...(frame?.at ?? [0, params.has("still") ? 0.74 : 0.68, 0]));
    if (act?.follow?.(goal)) aimed.copy(goal);
    controls.target.copy(aimed);
    controls.minDistance = Math.min(1.6, dist * 0.4); controls.maxDistance = Math.max(6, dist * 2);
    camera.position.set(Math.sin(az) * Math.cos(up) * dist, Math.sin(up) * dist, Math.cos(az) * Math.cos(up) * dist).add(aimed);
    camera.lookAt(aimed);
    controls.update();
  };
  const resize = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  resize();

  const mascot = await createMascot({ renderer, scene: new THREE.Group(), assets: { model, reflections, led, symbolsA, symbolsB, face } });
  let made = null;
  const line = () => (made ??= createLine({ camera, mirror: skin(), front: bot.front }));
  const skin = () => { let found = null; mascot.root.traverse((o) => { if (o.name === "Mascot_Arm_L") found = o.material.envMap; }); return found; };
  const bot = await createBot({ renderer, canvas, camera, mascot, line, morph: { canvas: document.querySelector("#morph"), film: params.has("still"), reacts: () => toggle.checked && !params.has("still") } });
  window.mascot = mascot; window.view = camera; window.playing = () => act?.id;

  const hint = "Poke, pet the head, tap a hand for a high five, or drag a hand to carry. Double-click the empty space to call back.";
  let hintAt = 0;
  const still = params.has("still");
  const alive = createAlive({ mascot, camera, element: canvas, controls, onEvent: (text) => { note.textContent = text; hintAt = performance.now() + 2600; } });
  alive.enabled = false;
  window.alive = alive;

  const states = moods(mascot), poses = new Map();
  for (const { rows } of states) for (const row of rows) poses.set(row.id, {
    ...row, pose: true, frame: { at: [0, 0.64, 0], w: 2.3, h: 2.6 },
    load: async () => {}, start() { mascot.play(row.id); },
    step(dt) { if (!still) alive.update(dt); mascot.update(dt); bot.shade(); },
    end() {},
  });

  let who = "bot", trade = TRADES[params.get("trade")] ? params.get("trade") : "explores", rows = new Map(), turn = 0;
  const panel = createPanel(list), solo = createSolo({ line, trade: () => trade }), crowd = createCrowd({ line, bot, narrow });
  const address = () => { const next = new URLSearchParams(params); next.delete("state"); next.set("who", who); if (who === "green") next.set("trade", trade); else next.delete("trade"); if (act) next.set("play", act.id); history.replaceState(null, "", `#${next}`); };
  const reacting = () => { const on = who === "bot" && act?.pose === true && toggle.checked && !still; if (alive.enabled !== on) alive.enabled = on; note.textContent = on ? hint : ""; };

  const play = async (id) => {
    const mine = ++turn, next = rows.get(id) ?? rows.values().next().value;
    const was = act; act = null;
    if (was) { was.end(); if (!was.pose) bot.settle(); }
    note.textContent = "Loading";
    try { await next.load(); } catch (e) { note.textContent = `Could not load it: ${e.message}`; console.error(e); return; }
    if (mine !== turn) return;
    if (!next.pose) { alive.enabled = false; bot.settle(); }
    const aim = () => fit(THREE.MathUtils.degToRad(next.frame?.az ?? 0));
    clock = 0; act = next; act.start(); if (!act.follow) aim(); act.step(0, 0); reacting(); address(); panel.mark(act.id); aim();
  };

  const drag = async (id, v) => { if (act?.id !== id) await play(id); if (act?.id === id) act.seek(v); };
  const retrade = (kind, id) => { if (act) { act.end(); act = null; } trade = kind; return choose("green", id); };
  const chips = () => {
    const box = document.createElement("section"); box.className = "trades"; box.setAttribute("aria-label", "Trade");
    for (const [id, label] of Object.entries(TRADES)) {
      const chip = document.createElement("button"); chip.type = "button"; chip.textContent = label; chip.dataset.trade = id; chip.setAttribute("aria-pressed", id === trade);
      chip.onclick = () => { retrade(id, act?.id); list.querySelector(`[data-trade="${id}"]`).focus({ preventScroll: true }); };
      box.append(chip);
    }
    return box;
  };
  const choose = (name, id) => {
    who = ["bot", "green", "crowd"].includes(name) ? name : "bot";
    const sections = who === "bot" ? [...states, ...bot.sections] : who === "green" ? solo.sections() : crowd.sections;
    rows = new Map();
    for (const { rows: items } of sections) for (const item of items) rows.set(item.id, poses.has(item.id) && who === "bot" ? poses.get(item.id) : item);
    panel.show(sections, play, { drag, head: who === "green" ? chips() : null, foot: who === "bot" ? sliders(mascot) : null });
    for (const b of picker) b.setAttribute("aria-pressed", b.dataset.who === who);
    reacts.hidden = who !== "bot";
    return play(id);
  };
  for (const b of picker) b.onclick = () => choose(b.dataset.who);
  addEventListener("hashchange", () => {
    const next = new URLSearchParams(location.hash.slice(1)), name = next.get("who") ?? who, kind = next.get("trade"), id = next.get("play") ?? next.get("state");
    if (name === "green" && TRADES[kind] && kind !== trade) retrade(kind, id); else { if (TRADES[kind]) trade = kind; choose(name, id); }
  });
  toggle.onchange = reacting;

  const progress = () => {
    if (act.pose) return mascot.progress;
    if (act.scrubs) return act.progress;
    return act.loop ? (clock % act.seconds) / act.seconds : Math.min(clock / act.seconds, 1);
  };
  const update = (dt) => {
    if (!act) return;
    clock += dt; act.step(dt, clock);
    if (act.pose) panel.mark(mascot.state);
    panel.update(progress(), act.position);
    if (!act.pose && !act.loop && !act.stays && clock >= act.seconds && !still) play("neutral");
    if (act?.follow?.(goal)) { gap.subVectors(goal, aimed).multiplyScalar(dt ? 1 - Math.exp(-dt * 5) : 1); aimed.add(gap); controls.target.add(gap); camera.position.add(gap); }
  };
  const draw = () => {
    renderer.clear();
    if (!act) return;
    for (const [i, scene] of (act.passes?.() ?? [bot.scene]).entries()) { if (i) renderer.clearDepth(); renderer.render(scene, camera); }
  };

  const first = params.get("play") ?? params.get("state") ?? "neutral";
  await choose(params.get("who"), first);
  new ResizeObserver(() => { const was = narrow(); resize(); if (act) fit(); if (was !== narrow()) fit(THREE.MathUtils.degToRad(act?.frame?.az ?? 0)); draw(); }).observe(canvas);
  const az = THREE.MathUtils.degToRad(+params.get("az") || 0);
  if (az) fit(az);

  if (still) {
    for (let t = 0, end = +params.get("still"); t < end; t += 1 / 60) update(1 / 60);
    if (az) fit(az); draw();
    console.log("STILL", renderer.info.render.triangles, renderer.getContext().getError());
    window.step = (dt) => { update(dt); controls.update(); draw(); };
    document.title = `ready ${renderer.info.render.triangles}`;
    return;
  }
  window.step = (dt) => { update(dt); controls.update(); draw(); };
  timer = new THREE.Timer();
  renderer.setAnimationLoop(() => {
    timer.update();
    const dt = Math.min(timer.getDelta(), 0.05);
    update(dt);
    controls.update();
    draw();
    if (hintAt && performance.now() > hintAt) { hintAt = 0; if (alive.enabled) note.textContent = hint; }
  });
  if (!params.has("play") && !params.has("state") && who === "bot") setTimeout(() => { if (act?.id === "neutral") alive.greet(); }, 700);
  document.title = "Manguibot and his crew, animations";
}
run().catch((e) => { note.textContent = `Could not start the mascot: ${e.message}`; console.error(e); });
