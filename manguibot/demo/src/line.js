import * as THREE from "three";
import { createStations } from "../../../landing/line/src/stations.js";
import { createIdea, BESIDE } from "../../../landing/line/src/idea.js";
import { createGreens } from "../../../landing/line/src/greens.js";
import { createMachines } from "../../../landing/line/src/machines.js";
import { TOP, createPaint } from "../../../landing/line/src/kit.js";
import { lamps, shop, trades } from "../../../landing/line/src/content.js";

const HIGH = TOP + 0.036, SHAPES = ["bulb", "paper", "phone", "tablet", "pack"];

export async function createLine({ camera, mirror, front }) {
  const scene = new THREE.Scene(), made = new THREE.Group(), goods = new THREE.Group(), crew = new THREE.Group(), tray = new THREE.Group(), calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const sun = new THREE.DirectionalLight("#ffe9c4", 2.7), sky = new THREE.HemisphereLight("#fff8e2", "#7fae4c", 1.75), warm = new THREE.DirectionalLight("#ffd9a0", 0.5), floor = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.ShadowMaterial({ color: "#3b2a14", opacity: 0.16 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; sun.position.set(-2.4, 5.2, 3.6); sun.target.position.set(0, 0.5, 0); warm.position.set(4, 1.5, 3); sun.castShadow = true;
  Object.assign(sun.shadow.camera, { left: -4, right: 4, top: 3, bottom: -2, near: 1, far: 12 }); sun.shadow.mapSize.set(2048, 1024); sun.shadow.radius = 5; sun.shadow.blurSamples = 12; sun.shadow.normalBias = 0.02; sun.shadow.bias = -0.0004;
  scene.add(floor, sun, sun.target, sky, warm, tray, goods, made, crew);
  const paint = createPaint(mirror), machines = await createMachines({ reflections: mirror }), belt = machines.belt({ scene: tray, most: 4, from: -1.25 }); belt.stretch(1.25); belt.go(0); tray.visible = false;
  const idea = await createIdea({ scene: goods, paint, reflections: mirror, words: () => shop.en, machines }); for (const _ of idea.devices.speaks()); idea.root.position.set(0, HIGH, 0); idea.tablet.position.set(BESIDE.x, BESIDE.y, BESIDE.z); idea.tablet.rotation.y = BESIDE.yaw;
  const green = await createGreens({ scene: crew, reflections: mirror, paint, calm });
  const stations = createStations({ scene: made, front, paint, machines, idea, green, words: () => lamps.en, names: () => trades.en, camera, glove: null, calm, dark: false, small: true });
  const rows = new Map(), builds = new Map(), out = new Set();
  const drop = (o) => { if (o.visible) { o.visible = false; out.add(o); } }, back = () => { for (const o of out) o.visible = true; out.clear(); };
  const hide = () => { for (const row of rows.values()) { row[1].visible = false; for (const g of row[2]) g.hide(); } };
  return {
    scene, stations, idea, green, tray, goods, made, crew,
    stop(name) {
      const build = async () => { const pieces = stations.make(name); let step; do { step = pieces.next(); await new Promise((r) => setTimeout(r, 0)); } while (!step.done); stations.open(name, step.value, true); rows.set(name, step.value); return step.value; };
      if (!builds.has(name)) builds.set(name, build().catch((e) => { builds.delete(name); throw e; }));
      return builds.get(name);
    },
    run(name, t, time, dt, narrow = false) {
      for (const n of rows.keys()) { stations.X_OF[n] = 0; stations.SIZE[n] = n === name ? 1 : 0; }
      back(); made.visible = goods.visible = true;
      stations.update({ order: [name], clocks: [t], now: 0, at: 0, look: 0, wide: 20, time, dt, quiet: false, narrow, tall: 0.96, grown: true });
    },
    only(row, { who = [], keep = () => false, shapes = [], tray: plate = false }) {
      for (const o of made.children) { if (o === row[1]) for (const c of o.children) { if (!keep(c)) drop(c); } else if (!o.isLight) drop(o); }
      row[2].forEach((g, i) => { if (!who.includes(i)) g.hide(); });
      for (const k of SHAPES) if (!shapes.includes(k)) drop(idea[k]); else if (k === "tablet") idea[k].visible = true; drop(idea.dock); goods.visible = shapes.length > 0; tray.visible = plate;
    },
    all(row) { for (const o of made.children) if (o !== row[1] && !o.isLight && !o.isPoints) drop(o); tray.visible = false; },
    clear() { back(); hide(); made.visible = goods.visible = tray.visible = false; },
  };
}
