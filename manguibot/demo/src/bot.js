import * as THREE from "three";
import { createShade } from "./shade.js";
import { createMorph } from "./morph.js";
import { ACTS as CARDS, createProjects } from "../../../landing/src/projects.js";
import { createThings } from "../../../landing/src/things.js";
import { createBall } from "../../../landing/src/ball.js";
import { createSnap } from "../../../landing/src/snap.js";
import { createCrew } from "../../../landing/src/crew.js";
import { ARM, createVoyage } from "../../../landing/src/voyage.js";
import { createForeman } from "../../../landing/line/src/foreman.js";
import { seal } from "../../../landing/line/src/idea.js";
import { createPaint } from "../../../landing/line/src/kit.js";

const ONE = new THREE.Vector3(1, 1, 1);

export async function createBot({ renderer, canvas, camera, mascot, line, morph }) {
  const scene = new THREE.Scene(), him = new THREE.Group(), front = new THREE.Group(), floor = createShade();
  scene.add(him, front); him.add(floor.mesh, mascot.root);
  const { hands } = mascot, own = { most: hands.most, near: hands.near }, find = (n) => mascot.root.getObjectByName(n);
  const R = find("Mascot_Arm_R").morphTargetInfluences, L = find("Mascot_Arm_L").morphTargetInfluences, palm = find("Arm_R_Hand"), middle = new THREE.Vector3();
  let skin = null; mascot.root.traverse((o) => { if (o.name === "Mascot_Arm_L") skin = o.material; }); const mirror = skin.envMap;
  const shade = () => { const { x, z } = mascot.body.position; floor.under(mascot.root.position.x + x, mascot.body.position.y, mascot.root.position.z + z); floor.mesh.scale.multiplyScalar(Math.max(0.001, mascot.root.scale.x)); };

  const settle = () => {
    mascot.play("neutral"); mascot.mood = {}; mascot.wind.set(0, 0, 0); mascot.stretch.drop(); mascot.lookAt(null); hands.drop(); hands.grip("R", 0); hands.grip("L", 0); Object.assign(hands, own); mascot.rise = 0;
    mascot.root.position.set(0, 0, 0); mascot.root.rotation.set(0, 0, 0); mascot.root.scale.copy(ONE); mascot.body.position.x = mascot.body.position.z = 0; mascot.body.rotation.set(0, 0, 0, "XYZ"); palm.scale.copy(ONE);
    for (let i = 0; i < 90; i++) mascot.update(1 / 30);
    R[3] = 0; L.fill(0); shade();
  };

  const once = new Map(), lazy = (key, make) => () => { if (!once.has(key)) once.set(key, make()); return once.get(key); };

  const stage = { mascot, parts: { camera }, get sharp() { return renderer.getPixelRatio(); } };
  const takes = lazy("things", async () => {
    await trip();
    const headset = him.getObjectByName("Headset");
    const things = await createThings({ stage, scene: him, reflections: mirror, headset, aside: () => "R" });
    for (let i = 0; i < 5; i++) things.dress(0);
    return things;
  });
  const holds = (things) => {
    const { L: l, R: r } = things.pose; if (things.on && r) r.forEach((v, i) => { R[i] = v; }); else if (!things.on) R[3] = 0; for (let i = 0; i < 4; i++) L[i] = things.on && l ? l[i] ?? 0 : 0;
  };
  const putAway = (things) => { if (!things) return; things.put(); for (let i = 0; i < 12; i++) things.update(0.1, false); things.dress(0.1); };
  const hold = (id, label, seconds, beats, frame = {}) => {
    let things = null, beat = 0, heard = 0;
    return {
      id, label, seconds, frame: { at: [0, 0.72, 0], w: 2.1, h: 2.25, ...frame },
      load: async () => { things = await takes(); },
      start() { beat = 0; },
      step(dt, t) {
        for (; beats[beat] && t >= beats[beat][0]; beat++) beats[beat][1](things, t);
        if (things.kind === "headset" && t < seconds - 0.8) { heard = 0.35 + 0.35 * Math.abs(Math.sin(t * 5.3) * Math.sin(t * 2.1)); things.hear(heard); }
        things.update(dt, true); mascot.lookAt(things.gaze ? mascot.root.localToWorld(middle.copy(things.gaze)) : camera.position); mascot.update(dt); holds(things);
        const { turn, lean, roll } = things.pose; mascot.body.rotation.set(lean, turn, roll); shade(); things.dress(dt);
      },
      end() { putAway(things); },
    };
  };
  const take = (what) => (things) => things.take(what), put = (things) => things.put(), shout = (point) => (things) => things.shout(point), write = (things) => things.write(0.72), writes = (...at) => at.map((t) => [t, write]);
  const day = (things) => things.day(new Date(), "10:00", { day: new Date().toLocaleDateString("en-US", { weekday: "long" }), month: new Date().toLocaleDateString("en-US", { month: "long" }) });
  const inHand = [
    hold("talks", "Megaphone, shouts", 4.4, [[0, take("megaphone")], [0.9, shout(false)], [2, shout(false)], [3.7, put]], { at: [0.2, 0.72, 0], w: 2.6 }),
    hold("points", "Megaphone, points the way", 4.4, [[0, take("megaphone")], [0.9, shout(true)], [2.4, shout(true)], [3.7, put]], { at: [0.2, 0.72, 0], w: 2.9 }),
    hold("writes", "Writes on the clipboard", 4.4, [[0, take("clipboard")], ...writes(0.6, 0.9, 1.2, 1.55, 2, 2.3, 2.7), [3.9, put]]),
    hold("shows", "Shows the clipboard", 5, [[0, take("clipboard")], ...writes(0.6, 0.85, 1.1, 1.35), [2.2, (things) => { things.done(false); things.show(true); mascot.play("happy"); }], [4.4, (things) => { things.put(); mascot.play("neutral"); }]]),
    hold("notes", "Writes in the agenda", 4.4, [[0, take("agenda")], ...writes(0.6, 0.9, 1.2, 1.6, 2, 2.4, 2.8), [3.9, put]]),
    hold("agenda", "Shows the agenda", 5, [[0, take("agenda")], [0.7, day], [4.3, put]]),
    hold("phone", "Looks at his phone, then shows it", 5, [[0, take("phone")], [4.3, put]]),
    hold("paper", "Hands over a CV", 3.8, [[0, take("paper")], [1.4, (things) => things.give()], [3.2, put]], { at: [0, 0.72, 0], w: 2.3 }),
    hold("headset", "Listens with the headset", 4.6, [[0, take("headset")], [4, put]]),
  ];

  let walls = null;
  const boss = lazy("foreman", async () => {
    const found = []; mascot.root.traverse((o) => { if (o.material?.uniforms?.uTouch) found.push([o, o.layers.mask]); });
    const D = await seal(256), foreman = await createForeman({ mascot, scene: front, camera, reflections: mirror, paint: createPaint(mirror), D, calm: matchMedia("(prefers-reduced-motion: reduce)").matches, hands: true });
    walls = found; for (const [o, mask] of walls) o.layers.mask = mask;
    for (let i = 0; i < 5; i++) foreman.things.dress(0);
    return foreman;
  });
  const shades = (off) => { for (const [o, mask] of walls ?? []) o.layers.mask = off ? 0 : mask; };
  const rested = (foreman) => { foreman.leap(); putAway(foreman.things); foreman.keys.visible = false; shades(false); };
  const HERE = { x: 0, y: 0, z: 0, tall: 1, turn: 0 }, WORK = { x: -1.6, y: 0.04, z: 0.45, tall: 0.96, turn: 0.3 };
  const listens = (id, label, seconds, name, at, frame, done = false) => {
    let foreman = null;
    return {
      id, label, seconds, frame,
      load: async () => { foreman = await boss(); },
      start() { shades(true); foreman.begin(name, 0, done); },
      step(dt, t) { foreman.update(dt, t, 0, HERE, at(t)); shade(); },
      end() { rested(foreman); },
    };
  };
  const drops = () => {
    let foreman = null, world = null, row = null;
    const FROM = 1.9, keep = (o) => o.name === "bin" || o.isInstancedMesh || (o.position.y === 1.06 && o.position.x < 0) || bad(o), bad = (o) => { let red = false; o.traverse((m) => { if (m.material?.color?.getHexString() === "ff2d14") red = true; }); return red; };
    return {
      id: "drops", label: "Drops a wrong piece", seconds: 4.6, frame: { at: [-1, 0.76, 0.1], w: 2.8, h: 2.75, lift: 0.19 },
      load: async () => { foreman = await boss(); world = await line(); row = await world.stop("lanes"); },
      start() { shades(true); foreman.begin("bad", 0, false); },
      step(dt, t) {
        const act = FROM + t; foreman.update(dt, t, 0, WORK, act);
        const { stations } = world; stations.him.copy(mascot.root.position); stations.him.carried = foreman.carried; stations.him.turn = foreman.turned;
        world.run("lanes", act, t, dt); world.only(row, { keep });
        front.children.forEach((o) => { if (!foreman.keys || o !== foreman.keys) o.visible = o.visible && bad(o); });
        shade();
      },
      end() { rested(foreman); world.clear(); for (const o of [...front.children]) if (bad(o)) o.visible = false; },
      passes: () => [world.scene, scene],
    };
  };
  const bossy = [
    listens("ear", "Listens, hand behind his head", 4, "ear", (t) => Math.min(t, 2.4), { at: [0, 0.72, 0], w: 2, h: 2.1 }),
    listens("keys", "Holds up the keys", 4, "out", () => 99, { at: [0, 0.74, 0], w: 2.1, h: 2.3 }, true),
    drops(),
  ];

  const card = document.createElement("div"); card.id = "card"; card.hidden = true; canvas.before(card);
  const deck = { querySelectorAll: () => [card] }, shot = { x: 0.5, foot: 0.8, tall: 0.4 }, at = new THREE.Vector3(), fist = { hand: palm };
  let box = { left: 0, right: 0, top: 0, bottom: 0 }; card.getBoundingClientRect = () => box;
  const seen = (x, y) => { at.set(x, y, 0).project(camera); return [(at.x + 1) / 2 * canvas.clientWidth, (1 - at.y) / 2 * canvas.clientHeight]; };
  const landing = lazy("landing", async () => {
    const things = await takes(), ball = createBall({ stage, scene: him, reflections: mirror }), crew = await createCrew({ scene: him, reflections: mirror }), projects = createProjects({ stage, canvas, ball, things, crew });
    for (let i = 0; i < 5; i++) { ball.dress(0); crew.update(0, null, null, 1); }
    return { things, ball, crew, projects };
  });
  const reacts = (id, label, what, frame, where = [0.7, 1.9, 0.35, 1.7]) => {
    let kit = null;
    const run = {
      id, label, seconds: CARDS[what].ends, frame,
      load: async () => { kit = await landing(); },
      start() {
        card.dataset.act = what; card.hidden = what !== "hide"; kit.projects.reset(); kit.projects.work = { el: { querySelectorAll: () => [card] }, track: { style: {} }, at: 0, step: 1000, pitch: 0, long: 0 }; kit.projects.k = 1;
      },
      step(dt) {
        const { projects, things, ball, crew } = kit, [fx, fy] = seen(0, 0), [, head] = seen(0, 1), unit = fy - head;
        Object.assign(shot, { x: fx / innerWidth, foot: fy / innerHeight, tall: (unit * 0.95) / innerHeight });
        const [x, y] = seen(where[0], where[3]), [X, Y] = seen(where[1], where[2]); box = { left: x, top: y, right: X, bottom: Y };
        Object.assign(card.style, { left: `${x}px`, top: `${y}px`, width: `${X - x}px`, height: `${Y - y}px` });
        projects.update(dt, 0, true, shot); things.update(dt, true); mascot.lookAt(things.gaze ? mascot.root.localToWorld(middle.copy(things.gaze)) : projects.gaze ? middle.copy(projects.gaze) : camera.position); mascot.update(dt); holds(things);
        const { shut, fit, open, pose } = projects; if (shut) { R[0] *= 1 - shut; R[1] *= 1 - shut; R[1] += 0.35 * shut * (1 - fit); R[2] = 0; } R[3] = shut * fit; if (open.close) hands.grip("R", open.close, open.along, open.thumb);
        fist.hand.scale.setScalar(1 + 0.35 * open.big * (1 - shut * fit)); if (open.swung > 0.01) { L[0] = Math.max(L[0], open.swung); L[1] = open.swung; }
        const held = things.on ? things.pose : { turn: 0, lean: 0, roll: 0 }; mascot.body.rotation.set(pose.bow + held.lean, pose.turn + held.turn, pose.roll + held.roll); mascot.root.position.set(pose.x, pose.y, 0);
        floor.under(pose.x, mascot.body.position.y + pose.y, 0); ball.dress(dt); things.dress(dt);
      },
      end() {
        const { projects, things, ball, crew } = kit; projects.reset(); card.hidden = true; canvas.style.clipPath = ""; ball.hold(0, 0); ball.dress(10); ball.dress(10); putAway(things); crew.update(10, null, null, 1); crew.update(10, null, null, 1);
      },
    };
    return run;
  };
  const cards = [
    reacts("ball", "Throws you a ball", "ball", { at: [0, 0.55, 0], w: 2.4, h: 2.8 }),
    reacts("hide", "Hides behind a card and winks", "hide", { at: [1.15, 1.08, 0], w: 3.9, h: 3.1 }),
    reacts("stamp", "Notes it down and stamps it", "notes", { at: [0.14, 0.74, 0], w: 2.45, h: 2 }),
  ];
  const calls = reacts("orders", "Calls the little ones", "orders", { at: [1.35, 0.62, 0], w: 4.3, h: 1.9, get slim() { return innerWidth > 720 ? undefined : { at: [0.55, 0.62, 0], w: 4.1, h: 2 }; } });

  const trick = () => {
    let snap = null, size = 1;
    return {
      id: "snap", label: "Snaps his fingers and is gone", seconds: 2.6, frame: { at: [0, 0.75, 0], w: 1.9, h: 1.7 },
      load: async () => {},
      start() { snap ??= createSnap({ stage, scene: him, sound: () => {}, size: (v) => { size = v; } }); size = 1; snap.run({ seen: true, from: null, jump: () => {}, pace: () => 1 }); },
      step(dt) {
        const now = snap.now; if (now) { mascot.lookAt(now.gaze); } else mascot.lookAt(camera.position); mascot.update(dt);
        if (now) { R[0] = now.curl; R[1] = now.tuck; R[2] = now.grip; hands.grip("R", now.turn, now.along, now.thumb); }
        mascot.root.scale.setScalar(size); mascot.root.position.y = now ? 0.5 * (1 - size) : 0; snap.shape(); snap.tick(dt); shade();
      },
      end() { snap.cancel(); },
    };
  };

  const trip = lazy("desk", async () => {
    const voyage = await createVoyage({ scene: him, reflections: mirror, mascot, tools: [], sound: () => {}, said: () => {}, dark: () => false, sharp: () => renderer.getPixelRatio() });
    voyage.show(false);
    return voyage;
  });
  const atDesk = (id, label, seconds, beat, loop = true, frame = { at: [0, 0.68, 0.3], w: 2.8, h: 2, lift: 0.2 }) => {
    let voyage = null, up = 0;
    return {
      id, label, seconds, loop, frame,
      load: async () => { voyage = await trip(); },
      start() { up = 0; voyage.update(0, beat ? 1 : 0, { on: false, hands }); voyage.show(false); if (beat) { voyage.update(0.016, 1, { on: true, hands }); voyage.work.begin(beat); } },
      step(dt, t) {
        up = beat ? 1 : Math.min(1, t / 4.5); voyage.update(dt, up, { on: true, hands }); const run = voyage.now, body = mascot.body;
        mascot.lookAt(voyage.gaze ? middle.copy(voyage.gaze) : camera.position); mascot.wind.copy(run ? run.wind : ONE).multiplyScalar(run ? 1 : 0); mascot.update(dt);
        const grip = voyage.grip; if (grip?.close > 0.01) { R[0] *= 1 - grip.close; R[1] *= 1 - grip.close; R[2] = grip.shape; hands.grip("R", grip.close, grip.along, grip.thumb); }
        body.rotation.set(0, 0, 0, run ? "YXZ" : "XYZ"); mascot.root.position.set(0, 0, 0);
        if (run) { body.rotation.set(run.pitch, run.yaw, run.bank, "YXZ"); mascot.root.position.add(middle.set(0, 0.5, 0)).sub(middle.applyEuler(body.rotation)); }
        body.rotation.y += voyage.turn; body.rotation.x += voyage.lean; const way = run?.yaw || 0; mascot.root.position.x += voyage.shift * Math.cos(way); mascot.root.position.z -= voyage.shift * Math.sin(way); mascot.root.position.y += voyage.rise;
        voyage.dress(); floor.mesh.visible = false;
      },
      end() { voyage.work.update(0, false); voyage.update(0.016, 0, { on: false, hands }); voyage.show(false); floor.mesh.visible = true; },
    };
  };
  const desks = [
    atDesk("flies", "Flies to his desk, headset on", 7, null, false, { at: [0, 0.6, 0.2], w: 3.2, h: 2.7, lift: 0.2 }),
    atDesk("codes", "Writes code", 8, "code"), atDesk("bug", "Finds a bug and fixes it", 10, "bug"), atDesk("coffee", "Drinks his coffee", 7, "coffee"), atDesk("chat", "Reads a message", 8, "message"), atDesk("ponders", "Thinks it over", 5, "think"),
  ];

  const CENTRE = new THREE.Vector3(0, 0.5, 0.03), end = (k, far = 0) => new THREE.Vector3(k * (0.4 + far), 0.5, 0.03);
  const rubber = {
    id: "stretch", label: "Stretches like rubber", seconds: 3.6, frame: { at: [0, 0.72, 0], w: 2.6, h: 1.55 }, load: async () => {},
    start() { mascot.stretch.begin(CENTRE, end(1)); },
    step(dt, t) {
      const pull = t < 2 ? 0.34 * Math.min(1, t / 0.9) : 0; if (t < 2) { mascot.stretch.hold(0, end(1), end(1, pull)); mascot.stretch.hold(1, end(-1), end(-1, pull)); mascot.mood = { face_surprised: pull }; } else { mascot.stretch.drop(); mascot.mood = {}; }
      mascot.lookAt(camera.position); mascot.update(dt); shade();
    },
    end() { mascot.stretch.drop(); },
  };
  const flies = {
    id: "leans", label: "Flies, arms trailing", seconds: 4, loop: true, frame: { at: [0, 0.72, 0], w: 1.9, h: 1.6 }, load: async () => {},
    start() {}, step(dt, t) { const way = Math.sin((t * Math.PI) / 2); mascot.wind.set(1.6 * way, 0, 0.6); mascot.body.rotation.y = 0.55 * way; mascot.lookAt(camera.position); mascot.update(dt); shade(); },
    end() {},
  };

  return {
    scene, settle, shade, calls, boss, takes, rested, putAway, holds, HERE, front,
    sections: [
      { title: "From the D", rows: createMorph(morph) },
      { title: "In his hands", rows: inHand },
      { title: "On the line", rows: bossy },
      { title: "On the landing", rows: [...cards, trick(), rubber, flies] },
      { title: "At his desk", rows: desks },
    ],
  };
}
