import * as THREE from "three";
import { createAlive } from "./alive.js";
import { createMascot, STATES } from "./mascot.js";
import { createShade } from "./shade.js";

export { STATES };

/** Puts the mascot inside an element. See mascot.d.ts for the options. */
export async function mountMascot(host, { state = "neutral", interactive = true, movable = true, bored = true, rest = "neutral", greet = interactive, assetsUrl = new URL("./assets/", import.meta.url).href, maxPixelRatio = 2, zoom = 1, shade = true, label = "Mascot", onState, onEvent } = {}) {
  const base = assetsUrl.endsWith("/") ? assetsUrl : `${assetsUrl}/`, file = (name) => base + name;
  const canvas = document.createElement("canvas");
  canvas.style.cssText = "display:block;width:100%;height:100%;outline:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none";
  canvas.setAttribute("role", "img"); canvas.setAttribute("aria-label", label);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.VSMShadowMap;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(39.97, 1, 0.1, 20);
  let sharpness = Math.min(devicePixelRatio, maxPixelRatio), mascot;
  const resize = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(sharpness); renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.position.set(0, 0.68, 2.72 / Math.min(1, camera.aspect * 1.05) / zoom); camera.lookAt(0, 0.68, 0);
    camera.updateProjectionMatrix();
  };
  try {
    const face = await fetch(file("face.json")).then((r) => { if (!r.ok) throw new Error(`${r.status} for ${r.url}`); return r.json(); });
    mascot = await createMascot({ renderer, scene, assets: { model: file("mascot.glb"), reflections: file("reflections.hdr"), led: file("led.png"), symbolsA: file("symbols_a.png"), symbolsB: file("symbols_b.png"), face } });
  } catch (error) { renderer.dispose(); throw new Error(`The mascot's files could not be loaded from ${base}: ${error.message}`, { cause: error }); }
  host.append(canvas); resize();

  const off = mascot.onChange((name) => onState?.(name));
  const alive = createAlive({ mascot, camera, element: canvas, onEvent });
  alive.enabled = interactive; alive.bored = bored;
  const setMovable = (value) => { alive.movable = value; canvas.style.touchAction = value ? "" : "pan-y"; };
  const setRest = (name) => {
    if (!STATES.includes(name)) throw new Error(`Unknown state "${name}". Use one of: ${STATES.join(", ")}`);
    if (name !== "neutral" && !mascot.info(name).loop) throw new Error(`"${name}" plays once and ends, so he cannot rest in it. Use a state that repeats.`);
    const resting = mascot.state === alive.rest; alive.rest = name; if (resting) mascot.play(name);
  };
  setMovable(movable); setRest(rest);
  // a finger on the mascot plays with it, a finger beside it scrolls the page
  const touch = (e) => { if (alive.enabled && e.touches.length === 1 && alive.over(e.touches[0])) e.preventDefault(); };
  canvas.addEventListener("touchstart", touch, { passive: false });

  const floor = shade ? createShade() : null; if (floor) scene.add(floor.mesh);
  const timer = new THREE.Timer();
  let onScreen = true, slow = 0, frames = 0, running = false, gone = false, waiting = 0;
  const frame = () => {
    timer.update();
    const raw = timer.getDelta(), dt = Math.min(raw, 0.05);
    alive.update(dt); mascot.update(dt); floor?.under(mascot.body.position.x, mascot.body.position.y, mascot.body.position.z); renderer.render(scene, camera);
    // on a slow device, lower the sharpness instead of dropping frames
    if (raw < 0.25 && ++frames > 40) { slow += raw > 0.024 ? 1 : -0.5; slow = Math.max(slow, 0); if (slow > 45 && sharpness > 1) { sharpness = Math.max(1, sharpness * 0.8); slow = 0; frames = 0; resize(); } }
  };
  const decide = () => {
    const should = onScreen && !document.hidden && !gone;
    if (should === running) return;
    running = should; timer.reset(); renderer.setAnimationLoop(should ? frame : null);
  };
  const sizes = new ResizeObserver(() => { resize(); if (!gone) renderer.render(scene, camera); }), sight = new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; decide(); });
  sizes.observe(canvas); sight.observe(canvas); document.addEventListener("visibilitychange", decide);
  if (state !== "neutral") mascot.play(state); else if (greet && interactive) waiting = setTimeout(() => alive.greet(), 500);
  decide();

  return {
    canvas, states: STATES,
    get state() { return mascot.state; },
    play(name) { clearTimeout(waiting); mascot.play(name); },
    info: (name) => mascot.info(name),
    get interactive() { return alive.enabled; },
    set interactive(value) { alive.enabled = value; },
    get movable() { return alive.movable; }, set movable(value) { setMovable(value); },
    get bored() { return alive.bored; }, set bored(value) { alive.bored = value; },
    get rest() { return alive.rest; }, set rest(name) { setRest(name); },
    shell: mascot.shell,
    dispose() {
      if (gone) return;
      gone = true; clearTimeout(waiting); decide(); off(); alive.dispose(); sizes.disconnect(); sight.disconnect();
      document.removeEventListener("visibilitychange", decide); canvas.removeEventListener("touchstart", touch);
      mascot.dispose(); floor?.dispose(); renderer.dispose(); renderer.forceContextLoss(); canvas.remove();
    },
  };
}
