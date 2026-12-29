import { spawn, spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";

const ROOT = join(import.meta.dirname, "../..");
const WEB = join(ROOT, "manguibot/demo"), LANDING = join(ROOT, "landing"), LINE = join(LANDING, "line/src"), MORPH = join(ROOT, "manguibot/source/morph");
export const PATHS = {
  pictures: join(ROOT, "manguibot/pictures"),
  videos: join(ROOT, "manguibot/videos"),
  three: join(WEB, "node_modules/three"),
  esbuild: join(WEB, "package.json"),
  crew: join(ROOT, "manguibot/source/crew/crew.mjs"),
  logoPlugin: join(MORPH, "logo-letter.mjs"),
  hero: join(MORPH, "../hero/hero.part.html"),
  fonts: ["Bold", "ExtraBold", "Black"].map((name) => join(ROOT, `brand/font/woff2/Manguito-${name}.woff2`)),
};
const PAGE_FILES = {
  mascot: join(WEB, "src/mascot.js"), bot: join(WEB, "src/bot.js"), green: join(WEB, "src/green.js"), crowd: join(WEB, "src/crowd.js"), line: join(WEB, "src/line.js"), shade: join(WEB, "src/studio.js"),
  stage: join(MORPH, "stage.js"), twin: join(MORPH, "twin.js"),
  model: join(ROOT, "manguibot/3d/glb/manguibot.glb"), reflections: join(WEB, "assets/reflections.hdr"), led: join(WEB, "assets/led.png"), symbolsA: join(WEB, "assets/symbols_a.png"), symbolsB: join(WEB, "assets/symbols_b.png"), face: join(WEB, "assets/face.json"),
  toolbox: join(ROOT, "manguibot/3d/glb/toolbox.glb"), cord: join(ROOT, "manguibot/3d/glb/pull-cord.glb"),
};
const CHROME = process.env.CHROME ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
export const FPS = 30;
const undo = new Set();
export const atExit = (fn) => { undo.add(fn); return () => undo.delete(fn); };
process.on("exit", () => { for (const fn of undo) try { fn(); } catch (e) { console.error(e.message); } });
for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"]) process.on(signal, () => process.exit(130));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const swap = (text, rows) => rows.reduce((t, [from, to]) => {
  const found = typeof from === "string" ? t.split(from).length - 1 : [...t.matchAll(from)].length;
  if (!found) throw new Error(`Not found in the demo's code any more: ${from}`);
  return t.replaceAll(from, to);
}, text);

const PERIODIC = {
  "float.js": [["Math.sin((Math.PI * 2 * t) / seconds - late)", "Math.sin(t * snapW((Math.PI * 2) / seconds) - late)"]],
  "mascot.js": [
    ["Math.sin(clock * 2.1) * 0.010", "Math.sin(clock * snapW(2.1)) * 0.010"],
    ["if (clock > nextGlance) {", "if (!globalThis.LOOP && clock > nextGlance) {"],
    ["const b = (clock - nextBlink) / 0.24;", "const b = globalThis.STILL ? -1 : globalThis.LOOP ? ((clock % globalThis.LOOP) - globalThis.LOOP * 0.3) / 0.24 : (clock - nextBlink) / 0.24;"],
  ],
  "vine.js": [[/Math\.(sin|cos)\(t \* ([\d.]+)/g, "Math.$1(t * snapW($2)"]],
  "greens.js": [
    [/time \* ([\d.]+) \* beat/g, "time * snapW($1 * beat)"],
    ["beat * 2.1 * clock", "snapW(beat * 2.1) * clock"],
    ["11 * clock", "snapW(11) * clock"],
    ["(6.4 + 0.5 * (i % 3)) * clock", "snapW(6.4 + 0.5 * (i % 3)) * clock"],
    ["(time * beat + seed * 1.3) % (2.7 + (i % 4) * 0.55) < 0.13", "!globalThis.STILL && (time + seed * 1.3) % (globalThis.LOOP || 2.7 + (i % 4) * 0.55) < 0.13"],
  ],
};

const periodic = {
  name: "periodic",
  setup(b) {
    b.onLoad({ filter: /(float|mascot|vine|greens)\.js$/ }, ({ path }) => {
      const name = path.split(/[\\/]/).pop();
      return { contents: swap(readFileSync(path, "utf8"), PERIODIC[name]), loader: "js" };
    });
  },
};

const kit = () => {
  globalThis.snapW = (w) => (globalThis.LOOP ? (Math.max(1, Math.round((w * globalThis.LOOP) / (Math.PI * 2))) * Math.PI * 2) / globalThis.LOOP : w);
  const RealDate = Date, then = RealDate.UTC(2026, 11, 28, 14);
  globalThis.Date = class extends RealDate { constructor(...a) { super(...(a.length ? a : [then])); } static now() { return then; } };
  let seed = 7;
  Math.random = () => ((seed = (seed * 48271) % 2147483647) - 1) / 2147483646;
  const canvas2d = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d", { willReadFrequently: true }); g.imageSmoothingQuality = "high"; return [c, g]; };
  const box = (data, w, h, least = 8) => {
    let left = w, top = h, right = -1, bottom = -1;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (data[(y * w + x) * 4 + 3] > least) { left = Math.min(left, x); right = Math.max(right, x); top = Math.min(top, y); bottom = y; }
    return right < 0 ? null : { left, top, right: right + 1, bottom: bottom + 1 };
  };
  const bleed = (data, w, h, rings = 6) => {
    const done = new Uint8Array(w * h);
    for (let i = 0; i < w * h; i++) done[i] = data[i * 4 + 3] >= 24 ? 1 : 0;
    let edge = [];
    for (let i = 0; i < w * h; i++) if (!done[i] && ((i % w && done[i - 1]) || (i % w < w - 1 && done[i + 1]) || (i >= w && done[i - w]) || (i < w * (h - 1) && done[i + w]))) edge.push(i);
    for (let ring = 0; ring < rings && edge.length; ring++) {
      const next = [], painted = [];
      for (const i of edge) {
        let r = 0, g = 0, b = 0, n = 0;
        for (const j of [i % w ? i - 1 : -1, i % w < w - 1 ? i + 1 : -1, i - w, i + w]) if (j >= 0 && j < w * h && done[j] === 1) { r += data[j * 4]; g += data[j * 4 + 1]; b += data[j * 4 + 2]; n++; }
        if (!n) continue;
        data[i * 4] = r / n; data[i * 4 + 1] = g / n; data[i * 4 + 2] = b / n; painted.push(i);
      }
      for (const i of painted) done[i] = 1;
      for (const i of painted) for (const j of [i % w ? i - 1 : -1, i % w < w - 1 ? i + 1 : -1, i - w, i + w]) if (j >= 0 && j < w * h && !done[j]) { done[j] = 2; next.push(j); }
      for (const j of next) done[j] = 0;
      edge = [...new Set(next)];
    }
  };
  const FULL = 1000;
  const view = (camera, aspect, [x, y, w, h]) => camera.setViewOffset(FULL * aspect, FULL, x * FULL * aspect, y * FULL, w * FULL * aspect, h * FULL);
  const paint = (renderer, draw, width, height) => {
    renderer.setPixelRatio(1); renderer.setSize(width * 2, height * 2, false);
    draw();
    const [c, g] = canvas2d(width, height);
    g.drawImage(renderer.domElement, 0, 0, width, height);
    return [c, g];
  };
  const still = (renderer, camera, draw, { aspect = 1, trim = true, long = 2048, small = 1024, margin = 0.025, sheet = [0, 0, 1, 1] } = {}) => {
    let crop = sheet;
    if (trim) {
      const probe = [-1, -1, 3, 3], size = 900;
      view(camera, aspect, probe);
      const w = Math.round(size * Math.min(1, aspect)), h = Math.round(size / Math.max(1, aspect));
      const [, g] = paint(renderer, draw, w, h), found = box(g.getImageData(0, 0, w, h).data, w, h);
      if (!found) throw new Error("Nothing to see");
      if (!found.left || !found.top || found.right === w || found.bottom === h) throw new Error("Bigger than the probe");
      const x = probe[0] + (found.left / w) * probe[2], y = probe[1] + (found.top / h) * probe[3], cw = ((found.right - found.left) / w) * probe[2], ch = ((found.bottom - found.top) / h) * probe[3];
      const edge = margin * Math.max(cw * aspect, ch);
      crop = [x - edge / aspect, y - edge, cw + (edge * 2) / aspect, ch + edge * 2];
    }
    const wide = (crop[2] * aspect) / crop[3], width = Math.round(wide >= 1 ? long : long * wide), height = Math.round(wide >= 1 ? long / wide : long);
    view(camera, aspect, crop);
    const [c, g] = paint(renderer, draw, width, height), found = box(g.getImageData(0, 0, width, height).data, width, height);
    const [s, sg] = canvas2d(Math.round((width * small) / long), Math.round((height * small) / long));
    sg.drawImage(c, 0, 0, s.width, s.height);
    return { png: c.toDataURL("image/png"), webp: s.toDataURL("image/webp", 0.9), width, height, cut: !found || !found.left || !found.top || found.right === width || found.bottom === height };
  };
  globalThis.kit = { canvas2d, box, bleed, view, paint, still };
};

const studio = async (files) => {
  const THREE = await import("three");
  const { GLTFLoader } = await import("three/examples/jsm/loaders/GLTFLoader.js");
  const { MeshoptDecoder } = await import("three/examples/jsm/libs/meshopt_decoder.module.js");
  const { createMascot } = await import("@mascot");
  const { createBot } = await import("@bot");
  const { createLine } = await import("@line");
  const { createSolo } = await import("@green");
  const { createCrowd } = await import("@crowd");
  const { addStudioLights } = await import("@studio");
  const { createStage } = await import("@stage");
  const { createTwin } = await import("@twin");
  const { createLogoLetter } = await import("logo-letter");
  const assets = { model: files.model, reflections: files.reflections, led: files.led, symbolsA: files.symbolsA, symbolsB: files.symbolsB, face: files.face };
  const { kit } = globalThis, V = (...a) => new THREE.Vector3(...a);
  await Promise.all([700, 800, 900].map((w) => document.fonts.load(`${w} 40px Manguito`)));

  const make = async () => {
    const canvas = document.querySelector("canvas"), renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.VSMShadowMap; renderer.autoClear = false; renderer.setSize(1080, 1080, false);
    const camera = new THREE.PerspectiveCamera(39.97, 1, 0.1, 60);
    const mascot = await createMascot({ renderer, scene: new THREE.Group(), assets });
    let made = null, mirror = null, bot = null;
    mascot.root.traverse((o) => { if (o.name === "Mascot_Arm_L") mirror = o.material.envMap; });
    const line = () => (made ??= createLine({ camera, mirror, front: bot.front }).then((world) => { world.scene.children[0].visible = false; return world; }));
    bot = await createBot({ renderer, canvas, camera, mascot, line, morph: { canvas: document.createElement("canvas"), film: true, reacts: () => false } });
    const floor = bot.scene.children[0].children[0];
    const draw = (scenes) => () => { renderer.clear(); scenes().forEach((s, i) => { if (i) renderer.clearDepth(); renderer.render(s, camera); }); };
    const aim = ({ at, w, h, dist, az = 0, lift = 0 }) => {
      const half = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)), d = dist ?? Math.max(h / (2 * half), w / (2 * half)), a = THREE.MathUtils.degToRad(az);
      camera.position.set(Math.sin(a) * Math.cos(lift) * d, Math.sin(lift) * d, Math.cos(a) * Math.cos(lift) * d).add(V(...at)); camera.lookAt(...at); camera.updateMatrixWorld();
    };
    return { renderer, camera, mascot, bot, line, floor, mirror, draw, aim, scene: () => [bot.scene] };
  };

  const POSE = { at: [0, 0.64, 0], w: 2.3, h: 2.6 };
  const row = (sections, id) => sections.flatMap((s) => s.rows).find((r) => r.id === id);

  const bare = (s, dt) => { s.mascot.update(dt); s.bot.shade(); };

  const fromState = async (s, name, hold) => {
    const info = s.mascot.info(name), events = [];
    let seconds;
    const lead = 0.4;
    if (name === "neutral") seconds = 6.8;
    else if (name === "off") {
      const on = s.mascot.info("on").seconds, wait = info.seconds + 1.6;
      events.push([lead, "off"], [lead + wait, "on"]); seconds = lead + wait + on + 1.6;
    } else if (info.loop) {
      const [from, to] = info.loop, one = to - from, turns = Math.max(1, Math.ceil(((hold ?? 3.2) - from) / one)), long = from + turns * one;
      events.push([lead, name], [lead + long, "neutral"]); seconds = lead + long + 1.8;
    } else { events.push([lead, name]); seconds = lead + info.seconds + 1.8; }
    return { events, seconds: Math.max(4, seconds) };
  };

  const plans = {
    async state(s, { name }) {
      const { events, seconds } = await fromState(s, name);
      let next = 0;
      return {
        seconds, frame: POSE, scenes: s.scene,
        settle: (dt) => bare(s, dt),
        step(dt, t) { while (events[next] && events[next][0] <= t + 1e-6) s.mascot.play(events[next++][1]); bare(s, dt); },
      };
    },
    async act(s, { id, lead = 0.3, tail = 1.4 }) {
      const act = row(s.bot.sections, id);
      await act.load();
      if (act.loop) {
        return { seconds: act.seconds * 2, frame: POSE, scenes: s.scene, prepare: () => act.start(), settle: (dt, t) => act.step(dt, t), step: (dt, t, all) => act.step(dt, all) };
      }
      let on = false, over = false;
      return {
        seconds: Math.max(4, lead + act.seconds + tail), frame: POSE, scenes: s.scene,
        settle: (dt) => bare(s, dt),
        step(dt, t) {
          if (t < lead || over) return bare(s, dt);
          if (!on) { on = true; act.start(); }
          if (t - lead < act.seconds + 0.6) return act.step(dt, t - lead);
          over = true; act.end(); s.mascot.lookAt(null); s.mascot.body.rotation.set(0, 0, 0); bare(s, dt);
        },
      };
    },
    async green(s, { id }) {
      const world = await s.line(), act = row(createSolo({ line: s.line, trade: () => null }).sections(), id);
      await act.load();
      const step = (dt, t, all) => act.step(dt, all);
      return { seconds: 6, frame: act.frame, scenes: () => [world.scene], prepare: () => act.start(), settle: (dt, t) => act.step(dt, t), step };
    },
  };

  const film = async ({ plan, size = 1080, crop = [0, 0, 1, 1], sink, only, ...job }) => {
    const s = await make(), probe = await plans[plan](s, job);
    const seconds = Math.round(probe.seconds * files.fps) / files.fps, frames = Math.round(seconds * files.fps), dt = 1 / files.fps / 2;
    globalThis.LOOP = seconds;
    const s2 = await make(), p = await plans[plan](s2, job);
    s2.aim(p.frame);
    p.prepare?.();
    for (let i = 0; i < frames * 4; i++) p.settle(dt, i * dt);
    const boxes = [], touched = [];
    let all = frames * 4 * dt;
    for (let i = 0; i < frames; i++) {
      for (let k = 0; k < 2; k++) { all += dt; p.step(dt, i / files.fps + k * dt, all); }
      if (only && !only.includes(i)) continue;
      s2.aim(p.frame);
      kit.view(s2.camera, 1, crop);
      const [, g] = kit.paint(s2.renderer, s2.draw(p.scenes), size, size), image = g.getImageData(0, 0, size, size), found = kit.box(image.data, size, size);
      if (found) {
        boxes.push(found);
        if (!found.left || !found.top || found.right === size || found.bottom === size) touched.push(i);
      }
      if (!sink) continue;
      kit.bleed(image.data, size, size);
      const sent = await fetch(`/frame/${sink}`, { method: "POST", body: image.data });
      if (!sent.ok) throw new Error(await sent.text());
    }
    const at = (side, pick) => pick(...boxes.map((b) => b[side])) / size;
    return { seconds, frames, touched: touched.length, box: [at("left", Math.min), at("top", Math.min), at("right", Math.max), at("bottom", Math.max)] };
  };

  const run = async (s, step, seconds) => { for (let i = 0; i < Math.round(seconds * 60); i++) step(1 / 60, i / 60); };
  const shot = (s, scenes, frame, how) => { s.aim(frame); return kit.still(s.renderer, s.camera, s.draw(scenes), how); };
  const noFloor = (s) => { s.floor.visible = false; };
  const sheet = (crop) => ({ aspect: 0.9, trim: false, sheet: crop });
  const MOODS = sheet([0.028, 0.015, 0.954, 0.906]), VIEWS = sheet([0.17, 0.128, 0.655, 0.702]);
  const BRAND = { at: [0, 0.72, 0], dist: 2.742 };

  const playing = async (s, name, at) => {
    await run(s, (dt) => bare(s, dt), 1.3);
    s.mascot.play(name);
    await run(s, (dt) => bare(s, dt), at);
  };

  const pictures = {
    async mood(s, { name, at, az = 0, turn }) {
      s.mascot.root.rotation.y = ((turn ?? 0) * Math.PI) / 180;
      await playing(s, name, at); noFloor(s);
      s.mascot.root.traverse((o) => { if (o.material?.uniforms?.uTouch) o.visible = false; });
      return shot(s, s.scene, { ...BRAND, az }, turn === undefined ? MOODS : VIEWS);
    },
    async held(s, { id, at, az = 0 }) {
      const act = row(s.bot.sections, id);
      await act.load();
      s.aim({ at: [0, 0.68, 0], dist: 3.6, az });
      await run(s, (dt) => bare(s, dt), 1.3);
      act.start();
      await run(s, (dt, t) => act.step(dt, t), at);
      noFloor(s);
      return shot(s, s.scene, { at: [0, 0.68, 0], dist: 3.6, az });
    },
    async desk(s, { az, lift, alone }) {
      const act = row(s.bot.sections, "codes");
      await act.load(); act.start();
      s.aim({ at: [0, 0.55, 0.35], dist: 4.6, az: 0, lift: 0.22 });
      await run(s, (dt, t) => act.step(dt, t), 2.6);
      noFloor(s);
      s.bot.scene.traverse((o) => { if (o.isPoints || o.material?.uniforms?.uMask) o.visible = false; });
      if (alone) {
        s.mascot.root.traverse((o) => { if (o.isMesh || o.isSprite) o.visible = false; });
        s.bot.scene.getObjectByName("Headset").visible = false;
      }
      return shot(s, s.scene, { at: [0, 0.55, 0.35], dist: 4.6, az, lift });
    },
    async green(s, { turn }) {
      const world = await s.line(), g = world.green(null);
      world.clear();
      for (let i = 0; i < 90; i++) { g.at(0, 0.1, 0, (turn * Math.PI) / 180, 0.5); g.face("open"); g.looks(null); g.update(1 / 60, i / 60, 0); }
      world.scene.traverse((o) => { if (o.isMesh && o.material.type === "MeshBasicMaterial" && o.material.map) o.visible = false; });
      world.scene.traverse((o) => { if (o.isPoints) o.visible = false; });
      return shot(s, () => [world.scene], { at: [0, 0.34, 0], dist: 1.6 }, VIEWS);
    },
    async crowd(s) {
      const world = await s.line(), act = row(createCrowd({ line: s.line, bot: s.bot, narrow: () => false }).sections, "twelve");
      await act.load(); act.start();
      await run(s, (dt, t) => act.step(dt, t), 7);
      world.scene.traverse((o) => { if ((o.isMesh && o.material.type === "MeshBasicMaterial" && o.material.map) || o.isPoints) o.visible = false; });
      return shot(s, () => [world.scene], { at: [0, 0.6, 0], dist: 6, lift: 0.14 });
    },
    async thing(s, { thing, open, az, lift }) {
      const scene = new THREE.Scene(), { scene: model } = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(files[thing]), seen = new Set();
      addStudioLights(scene); scene.add(model);
      model.traverse((o) => {
        if (!o.isMesh || seen.has(o.material)) return;
        const m = o.material; seen.add(m); m.envMap = s.mirror;
        if (thing === "toolbox") { m.polygonOffset = /Steel/.test(m.name); m.polygonOffsetFactor = m.polygonOffsetUnits = 4; m.envMapIntensity = /Steel/.test(m.name) ? 1.1 : 0.3; m.color.multiplyScalar(/Cream|Key/.test(m.name) ? 0.52 : 0.72); return; }
        m.envMapIntensity = m.metalness > 0.5 ? 1 : 0.32;
        if (m.metalness < 0.5) m.color.multiplyScalar(0.86);
      });
      if (thing === "toolbox" && open) { model.getObjectByName("Lid").rotation.x = -1.74; model.getObjectByName("Handle").rotation.x = -1.45; }
      if (thing === "cord") {
        const string = new THREE.Mesh(new THREE.CylinderGeometry(0.0095, 0.0095, 0.34, 24), new THREE.MeshStandardMaterial({ color: "#f56f0b", roughness: 0.75, envMap: s.mirror, envMapIntensity: 0.25 }));
        string.position.y = 0.17; model.add(string);
      }
      const middle = new THREE.Box3().setFromObject(model).getCenter(V()), size = new THREE.Box3().setFromObject(model).getSize(V()).length();
      s.camera.near = size * 1.6; s.camera.far = size * 2.8;
      return shot(s, () => [scene], { at: middle.toArray(), dist: size * 2.2, az, lift });
    },
  };

  const morph = async ({ cutout = false } = {}) => {
    const canvas = document.querySelector("canvas");
    let twin = null, crop = [0, 0, 1, 1], aspect = 1;
    const stage = await createStage({
      canvas, film: true,
      frame(camera) { camera.aspect = 1; camera.position.set(0, 0.6, 3.9 / 1.05); camera.lookAt(0, 0.56, 0); camera.updateProjectionMatrix(); kit.view(camera, aspect, crop); twin?.before(); },
      onStep: () => twin?.draw(),
    });
    const before = stage.parts.scene.children.length;
    twin = createTwin(stage, createLogoLetter(stage.parts.renderer));
    const ground = stage.parts.scene.children.slice(before).find((o) => o.isGroup);
    ground.children[1].visible = false;
    twin.shared = cutout;
    stage.step(0);
    return { stage, set(c) { crop = c; }, renderer: stage.parts.renderer };
  };

  const pictureOfD = async () => {
    const m = await morph({ cutout: true }), { renderer } = m, draw = () => m.stage.step(0);
    return kit.still(renderer, { setViewOffset: (W, H, x, y, w, h) => m.set([x / W, y / H, w / W, h / H]) }, draw, {});
  };

  const filmMorph = async ({ size = 1080, crop = [0, 0, 1, 1], sink, only, lean = false }) => {
    const m = await morph({ cutout: lean }), { stage, renderer } = m;
    if (lean) { stage.parts.floor.visible = false; stage.mascot.root.traverse((o) => { if (o.material?.uniforms?.uTouch) o.layers.disableAll(); }); }
    m.set(crop); renderer.setPixelRatio(1); renderer.setSize(size * 2, size * 2, false);
    const [out, g] = kit.canvas2d(size, size), dt = 1 / files.fps;
    const boxes = [], touched = [];
    let i = 0, t = 0, back = null, home = null, leaning = false;
    for (; lean ? t < 9.1 : home === null || t < home + 1.2; i++, t += dt) {
      if (i === Math.round((lean ? 0.3 : 0.8) * files.fps)) stage.go(1);
      if (lean && !leaning && t >= 6.95) { leaning = true; stage.mascot.play("presentright"); }
      if (!lean && back === null && stage.at === 1 && t > 9.4) { back = t; stage.go(0); }
      if (back !== null && home === null && stage.at === 0) home = t;
      stage.step(dt);
      if (only && !only.includes(i)) continue;
      g.clearRect(0, 0, size, size); g.drawImage(renderer.domElement, 0, 0, size, size);
      const image = g.getImageData(0, 0, size, size), found = kit.box(image.data, size, size);
      if (found) { boxes.push(found); if (!found.left || !found.top || found.right === size || found.bottom === size) touched.push(i); }
      if (!sink) continue;
      kit.bleed(image.data, size, size);
      const sent = await fetch(`/frame/${sink}`, { method: "POST", body: image.data });
      if (!sent.ok) throw new Error(await sent.text());
    }
    const at = (side, pick) => pick(...boxes.map((b) => b[side])) / size;
    return { seconds: i * dt, frames: i, touched: touched.length, box: [at("left", Math.min), at("top", Math.min), at("right", Math.max), at("bottom", Math.max)] };
  };

  globalThis.job = async (job) => {
    globalThis.STILL = job.type !== "film";
    if (job.type === "list") { const s = await make(); return s.mascot.states; }
    if (job.type === "film") return job.plan === "morph" ? filmMorph(job) : film(job);
    if (job.plan === "d") return pictureOfD();
    return pictures[job.plan](await make(), job);
  };
};

const crewShot = () => {
  globalThis.emit = (renderer, scene, camera) => globalThis.kit.still(renderer, camera, () => renderer.render(scene, camera), {});
  const shoot = globalThis.shoot;
  globalThis.job = async ({ name }) => { globalThis.STILL = true; return shoot(name, { turn: 0.5 }); };
};

async function bundle() {
  const require = createRequire(PATHS.esbuild), { build } = require("esbuild");
  const { logoLetter } = await import(PATHS.logoPlugin);
  const alias = { three: PATHS.three, "@mascot": PAGE_FILES.mascot, "@bot": PAGE_FILES.bot, "@green": PAGE_FILES.green, "@crowd": PAGE_FILES.crowd, "@line": PAGE_FILES.line, "@studio": PAGE_FILES.shade, "@stage": PAGE_FILES.stage, "@twin": PAGE_FILES.twin };
  const binary = ["model", "reflections", "led", "symbolsA", "symbolsB", "toolbox", "cord", "face"];
  const imports = binary.map((n) => `import ${n} from ${JSON.stringify(PAGE_FILES[n])};`).join("");
  const main = `${imports}(${kit.toString()})();(${studio.toString()})({${binary.join(",")},fps:${FPS}});`;
  const crewSource = readFileSync(PATHS.crew, "utf8"), from = crewSource.indexOf("const PAGE = `") + "const PAGE = `".length, to = crewSource.indexOf("window.ready = true;`", from);
  const crewPage = swap(crewSource.slice(from, to), [[/renderer\.setSize\(px \* 2, px \* 2, false\);[^\n]*?return c\.toDataURL\(type, 0\.9\);/g, "return window.emit(renderer, scene, camera);"]]);
  const crew = `${crewPage}\n(${kit.toString()})();(${crewShot.toString()})();`;
  const one = async (contents, resolveDir) => (await build({
    stdin: { contents, resolveDir }, bundle: true, format: "esm", target: "es2022", write: false, alias, nodePaths: [join(WEB, "node_modules"), join(LANDING, "node_modules")], plugins: [periodic, logoLetter(PATHS.hero)], logLevel: "error",
    loader: { ".glb": "dataurl", ".hdr": "dataurl", ".png": "dataurl", ".webp": "dataurl", ".svg": "dataurl", ".json": "json", ".bin": "binary" },
  })).outputFiles[0].text.replaceAll("</script", "<\\/script");
  const fonts = PATHS.fonts.map((file, i) => `@font-face{font-family:Manguito;font-weight:${700 + i * 100};src:url(data:font/woff2;base64,${readFileSync(file).toString("base64")})}`).join("");
  const html = (js) => `<!doctype html><meta charset="utf-8"><style>${fonts}html,body{margin:0;background:transparent}canvas{display:block;width:1080px;height:1080px}</style><canvas></canvas><script type="module">${js}</script>`;
  return { "/": html(await one(main, WEB)), "/crew": html(await one(crew, LINE)) };
}

export function needFfmpeg() {
  if (spawnSync("ffmpeg", ["-version"]).status !== 0) throw new Error("ffmpeg is not installed. Install it (macOS: brew install ffmpeg) and run this again.");
}

export async function open() {
  const pages = await bundle(), sinks = new Map();
  const server = createServer((q, a) => {
    if (q.method === "POST") {
      const parts = [];
      q.on("data", (d) => parts.push(d));
      q.on("end", () => {
        sinks.get(q.url.split("/")[2])(Buffer.concat(parts)).then(() => a.end(), (e) => a.writeHead(500).end(e.message));
      });
      return;
    }
    const page = pages[q.url.split("?")[0]];
    a.writeHead(page ? 200 : 404, { "Content-Type": "text/html; charset=utf-8" }).end(page);
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const origin = `http://127.0.0.1:${server.address().port}`;
  const browser = async () => {
    const profile = mkdtempSync(join(tmpdir(), "manguibot-media-"));
    const chrome = spawn(CHROME, ["--headless=new", "--remote-debugging-port=0", `--user-data-dir=${profile}`, "--no-first-run", "--hide-scrollbars", "--use-angle=metal", "--disable-background-timer-throttling", "about:blank"], { stdio: ["ignore", "ignore", "pipe"] });
    const forget = atExit(() => { chrome.kill("SIGKILL"); rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); });
    const gone = new Promise((r) => { chrome.once("exit", r); chrome.once("error", r); });
    let timer;
    const broken = new Promise((_, no) => {
      const fail = (why) => no(new Error(`Chrome did not start (${why}). Set CHROME to a working Chrome; it is now "${CHROME}".`));
      chrome.once("error", (e) => fail(e.message));
      chrome.once("exit", (code, signal) => fail(`it stopped with ${signal ?? `code ${code}`}`));
      timer = setTimeout(() => fail("no answer in 20 s"), 20000);
    });
    const connect = async () => {
      const port = await new Promise((r) => chrome.stderr.on("data", (d) => { const m = String(d).match(/127\.0\.0\.1:(\d+)\/devtools/); if (m) r(m[1]); }));
      let tab;
      while (!(tab = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === "page"))) await wait(100);
      const ws = new WebSocket(tab.webSocketDebuggerUrl), asked = new Map();
      let id = 0, complaint = "";
      await new Promise((r) => { ws.onopen = r; });
      ws.onclose = () => { for (const answer of asked.values()) answer({ error: { message: "Chrome closed" } }); };
      ws.onmessage = (e) => {
        const m = JSON.parse(e.data);
        if (m.method === "Runtime.exceptionThrown") complaint = m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text;
        asked.get(m.id)?.(m);
      };
      const send = (method, params = {}) => new Promise((r, no) => { if (ws.readyState !== WebSocket.OPEN) return no(new Error("Chrome closed")); asked.set(++id, (m) => (m.error ? no(new Error(m.error.message)) : r(m.result))); ws.send(JSON.stringify({ id, method, params })); });
      const ask = async (expression) => {
        const r = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
        if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
        return r.result.value;
      };
      await send("Runtime.enable"); await send("Page.enable");
      await send("Emulation.setDeviceMetricsOverride", { width: 1080, height: 1080, deviceScaleFactor: 1, mobile: false });
      return {
        async job(spec, path = "/") {
          complaint = "";
          await send("Page.navigate", { url: `${origin}${path}?${++id}` });
          for (let i = 0; !(await ask("document.readyState === 'complete' && typeof window.job === 'function'").catch(() => false)); i++) {
            if (i > 600) throw new Error(`The studio did not open. ${complaint}`);
            await wait(50);
          }
          return ask(`window.job(${JSON.stringify(spec)})`);
        },
        async close() {
          ws.close(); chrome.kill(); await gone;
          forget();
          rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
        },
      };
    };
    try { return await Promise.race([connect(), broken]); } finally { clearTimeout(timer); }
  };
  return { browser, sinks, close: () => server.close() };
}

export async function pool(studio, jobs, work, workers = 3) {
  const queue = [...jobs], failed = [];
  await Promise.all(Array.from({ length: Math.min(workers, jobs.length) }, async () => {
    const page = await studio.browser();
    try {
      for (let job; (job = queue.shift()); ) await work(page, job).catch((e) => { failed.push(job.file); console.error(`${job.file}: ${e.message}`); });
    } finally { await page.close(); }
  })).catch((e) => { console.error(e.message); process.exit(1); });
  return failed;
}

export function asked(jobs) {
  const args = process.argv.slice(2), again = args.includes("--again"), names = args.filter((a) => a !== "--again");
  const matches = (name, file) => file === name || file.endsWith(`/${name}`) || file.startsWith(`${name}/`);
  const unknown = names.filter((name) => !jobs.some((job) => matches(name, job.file)));
  if (unknown.length) { console.error(`Nothing is called ${unknown.map((name) => `"${name}"`).join(", ")}.`); process.exit(1); }
  return { again, wanted: jobs.filter((job) => !names.length || names.some((name) => matches(name, job.file))) };
}
