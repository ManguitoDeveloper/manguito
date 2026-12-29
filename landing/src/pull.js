import * as THREE from "three";
import { missing, stack } from "./content.js";

// The section under the tools. The visitor types a tool that is missing in the big field and stretches him, any way, until it fits, or presses Enter and he does it alone.
// The letters are rubber too: they get longer with him and spring back when he does.
const FULL = 0.62, WIDER = 0.2, FLATTER = 0.12, TALLER = 0.26, THINNER = 0.1, ALONE = { grow: 1.5, end: 1.9, far: 0.45 }; // FULL: how much longer he has to get, in parts of his width. WIDER and FLATTER: what that does to the letters when he is pulled to a side, TALLER and THINNER when it is up or down
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches, CENTRE = new THREE.Vector3(0, 0.5, 0.2);
const mix = (a, b, k) => a + (b - a) * k, plain = (t) => t.toLowerCase().replace(/[^a-z0-9+#]/g, ""), KNOWN = new Set([...stack.groups.flatMap((g) => g.tools.map(([name]) => name)), ...missing.also].flatMap((k) => [plain(k), plain(k).replace(/js$/, "")]).filter((k) => k.length > 1)), known = (t) => KNOWN.has(plain(t));

/** stage: him and his camera. touch: the element over him that gets the pointer. tongue: the language of the page. */
export function createPull({ stage, touch, tongue }) {
  const { mascot, alive, parts: { camera } } = stage, ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), plane = new THREE.Plane(), front = new THREE.Vector3(), toHim = new THREE.Matrix4(), eye = new THREE.Vector3(), fingers = new Map(), ruler = document.createElement("canvas").getContext("2d");
  const secret = (one) => missing.eggs.find((egg) => egg.words.includes(plain(one.field.value)));
  let here = null, egg, pulling = false, best = 0, alone = 0, ready = false, taught = false; // taught: he has learned the word that is in the field
  const say = (words) => { const text = words[tongue()].replace("{tool}", here.field.value.trim() || missing.empty[tongue()]); if (here.line.textContent !== text) here.line.textContent = text; };
  const idle = () => say(egg ? egg.text : known(here.field.value) ? missing.known : missing.how);
  /** Some words are not tools: he plays along for as long as they are there. */
  const joke = (next) => { if (next === egg) return; egg = next; mascot.play(next ? next.state : "neutral"); };
  // the letters are as big as they can be with room left to stretch
  const fit = ({ field }) => {
    const text = field.value || field.placeholder, room = field.parentElement.clientWidth * 0.93, wide = (t) => ruler.measureText(t).width / 100; ruler.font = "900 100px Manguito";
    const words = text.split(/\s+/), lines = field.value && innerWidth < 760 && words.length > 1 ? 2 : 1, size = Math.min(room / Math.max(wide(text) / lines * (lines > 1 ? 1.16 : 1), ...words.map(wide)), innerHeight * (lines > 1 ? 0.1 : 0.165));
    field.style.fontSize = `${size}px`; field.parentElement.style.setProperty("--wide", `${wide(text) * size}px`); field.parentElement.style.setProperty("--tall", `${size}px`); field.style.height = "auto"; field.style.height = `${field.scrollHeight}px`;
  };
  const all = [...document.querySelectorAll(".flex")].map((section) => ({ section, form: section.querySelector("form"), field: section.querySelector("textarea"), line: section.querySelector("p") }));

  const point = (e) => {
    ndc.set((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2); ray.setFromCamera(ndc, camera);
    front.copy(CENTRE).applyMatrix4(mascot.trunk(toHim)); plane.setFromNormalAndCoplanarPoint(camera.getWorldDirection(new THREE.Vector3()), front); return ray.ray.intersectPlane(plane, new THREE.Vector3()) || front.clone();
  };
  const inHim = (p) => p.clone().applyMatrix4(mascot.trunk(toHim).invert());
  /** Where one hand takes him. Near the edge of the window there is less room to pull, so there he gives more. */
  const reach = (f) => {
    const dx = f.px - f.x, dy = f.py - f.y, far = Math.hypot(dx, dy); if (!f.world || far < 4) return f.now;
    const room = Math.max(40, Math.min(dx ? ((dx > 0 ? innerWidth : 0) - f.x) / dx : Infinity, dy ? ((dy > 0 ? innerHeight : 0) - f.y) / dy : Infinity) * far), need = (FULL * far) / f.now.distanceTo(f.at);
    return f.now.clone().sub(f.at).multiplyScalar(Math.min(3, Math.max(1, need / (room * 0.75)))).add(f.at);
  };
  const begin = () => {
    const [a, b] = [...fingers.values()];
    if (b) mascot.stretch.begin(a.at, b.at); else mascot.stretch.begin(CENTRE, CENTRE.clone().add(a.now).sub(a.at));
    mascot.stretch.drop(); a.end = b ? mascot.stretch.endOf(a.at) : 0; if (b) b.end = 1 - a.end;
    pulling = true; best = 0; alive.enabled = false; mascot.play("surprised"); document.body.classList.add("pulling"); here.field.getAnimations().forEach((x) => x.cancel());
  };
  const finish = () => {
    fingers.clear(); alone = 0; if (!pulling) return; pulling = false; mascot.stretch.drop(); mascot.lookAt(null); alive.enabled = true; document.body.classList.remove("pulling");
    const { field, form } = here, was = field.style.scale || "1 1"; field.style.scale = ""; if (!calm) field.animate({ scale: [was, "0.9 1.12", "1.07 0.95", "0.97 1.03", "1.01 0.99", "1 1"] }, { duration: 800, easing: "ease-out" });
    form.classList.remove("full"); if (egg) { mascot.play(egg.state); idle(); return; } if (best < 1) { mascot.play(best > 0.25 ? "giggle" : "neutral"); idle(); return; }
    mascot.play("success"); taught = true; const tool = field.value.trim(); say(!tool ? missing.how : known(tool) ? missing.known : missing.done);
  };
  for (const one of all) {
    one.field.addEventListener("input", () => { one.field.value = one.field.value.replace(/\n/g, " "); taught = false; fit(one); if (here === one && !pulling) { joke(secret(one)); idle(); } });
    one.field.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.isComposing) { e.preventDefault(); one.form.requestSubmit(); } });
    one.form.addEventListener("submit", (e) => {
      e.preventDefault(); if (here !== one || pulling) return; one.field.blur(); if (egg) { mascot.play("neutral"); mascot.play(egg.state); return; } alone = 0.001;
      for (const side of [-1, 1]) fingers.set(side, { side, at: CENTRE.clone().setX(0.4 * side), now: CENTRE.clone().setX(0.4 * side) }); begin();
    });
  }
  touch.addEventListener("pointerdown", (e) => {
    if (!here || !ready || e.button || fingers.size > 1 || alone || alive.over(e)) return;
    const p = point(e); touch.setPointerCapture(e.pointerId); fingers.set(e.pointerId, { x: e.clientX, y: e.clientY, px: e.clientX, py: e.clientY, at: inHim(p), now: inHim(p), world: p }); if (fingers.size === 2) begin();
  });
  addEventListener("pointermove", (e) => { const f = fingers.get(e.pointerId); if (!f) return; f.px = e.clientX; f.py = e.clientY; f.world = point(e); f.now = inHim(f.world); if (!pulling && Math.hypot(e.clientX - f.x, e.clientY - f.y) > 8) begin(); });
  for (const name of ["pointerup", "pointercancel"]) addEventListener(name, (e) => { if (fingers.delete(e.pointerId) && (pulling || !fingers.size)) finish(); });
  const refit = () => all.forEach((one) => { if (one.section.offsetParent !== null) { fit(one); if (here === one && !pulling) idle(); } });
  addEventListener("resize", refit); new MutationObserver(refit).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });

  return {
    get on() { return pulling; }, get egg() { return egg; }, get best() { return best; },
    update(dt, free) {
      const found = free ? all.find(({ section }) => { const { top, bottom, height } = section.getBoundingClientRect(); return height && top < innerHeight * 0.9 && bottom > innerHeight * 0.4; }) : null;
      if (found !== here) { if (here) { finish(); joke(undefined); } here = found || null; if (here) { fit(here); joke(secret(here)); idle(); } }
      const all4 = here?.field.value.trim() && !taught ? "none" : ""; if (touch.style.touchAction !== all4) touch.style.touchAction = all4; // a finger scrolls the page over him, unless there is a word he has yet to learn: then it can pull him up and down too
      if (!here) return; ready = here.section.getBoundingClientRect().top < innerHeight * 0.1; if (!ready && pulling) finish(); if (!pulling) return;
      if (alone) { alone += dt; const k = Math.min(alone / ALONE.grow, 1), far = ALONE.far * (1 - (1 - k) ** 3); for (const f of fingers.values()) f.now.copy(f.at).setX((0.4 + far) * f.side); if (alone > ALONE.end) { finish(); return; } }
      for (const f of fingers.values()) { if (f.world) f.now = inHim(f.world); const one = fingers.size === 1; if (one) mascot.stretch.turn(f.at, f.now, 1 - Math.exp(-dt * 12)); mascot.stretch.hold(f.end, f.at, one ? reach(f) : f.now); }
      const [f] = fingers.values(), long = mascot.stretch.length / FULL, done = Math.min(long, 1); mascot.lookAt(fingers.size === 1 && f.world ? eye.copy(f.world).setZ(1.4) : null);
      best = done >= 0.97 || best >= 1 ? 1 : done; const much = Math.min(long, 1.3), up = mascot.stretch.axis.y ** 2; here.field.style.scale = `${1 + much * mix(WIDER, -THINNER, up)} ${1 + much * mix(-FLATTER, TALLER, up)}`; here.form.classList.toggle("full", best >= 1);
      say(egg ? egg.text : best >= 1 ? missing.let : best > 0.6 ? missing.more : missing.learning); if (mascot.state === "neutral") mascot.play("loading");
    },
  };
}
