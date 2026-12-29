import * as THREE from "three";
import logo from "../../../brand/logo/svg/gradient-d.svg";
import { createDevices } from "./devices.js";
import { V, box, canvas, clamp, drum, glow, group, lathe, mesh, mix, moves, part, ring, soft, spring, still, tube } from "./kit.js";

/** Where the tablet stands: on the belt itself, behind the phone and to its right. */
export const BESIDE = { x: 0.4, y: -0.034, z: -0.13, yaw: -0.2 };

// The one thing on the belt, in its four shapes: an idea, a plan, an app and a box with your name on the way.
export const seal = async (size, ground = "#fffbe8", edge = "#0b6b45") => { // the D is the logo's own file
  const { c, g, map } = canvas(size, size), img = new Image(), r = size / 2; img.src = logo.replace("%22100%25%22", `%22${size}%22`); await img.decode();
  g.fillStyle = edge; g.beginPath(); g.arc(r, r, r * 0.98, 0, 7); g.fill(); g.fillStyle = ground; g.beginPath(); g.arc(r, r, r * 0.84, 0, 7); g.fill(); g.strokeStyle = edge; g.lineWidth = size * 0.012; g.setLineDash([size * 0.03, size * 0.025]); g.beginPath(); g.arc(r, r, r * 0.76, 0, 7); g.stroke(); g.setLineDash([]); g.drawImage(img, r * 0.42, r * 0.42, r * 1.16, r * 1.16); map.needsUpdate = true; return { c, map };
};
/** words: what the app says, in the language of the page. */
export async function createIdea({ scene, paint, reflections, words, machines, pause = async () => {} }) {
  const root = group(), D = await seal(256), flat = (map, more) => new THREE.MeshStandardMaterial({ map, roughness: 0.75, envMap: reflections, envMapIntensity: 0.3, ...more }); scene.add(root);
  // the holder that keeps things upright on the plate
  const dock = machines.get("dock").root;
  // the idea
  const glassy = new THREE.MeshPhysicalMaterial({ color: "#ffe27a", roughness: 0.06, transparent: true, opacity: 0.62, clearcoat: 1, envMap: reflections, envMapIntensity: 1.2, emissive: "#ffcf30", emissiveIntensity: 0, depthWrite: false }), wire = glow("#ffb400"), bulb = group(
    still(group(mesh(drum(0.062, 0.03, 0.01, 28), paint("dark"), [0, 0, 0]), ...[0, 1, 2].map((i) => mesh(ring(0.066, 0.011, 28), paint("brass"), [0, 0.042 + i * 0.024, 0], [Math.PI / 2, 0, 0])), mesh(drum(0.064, 0.075, 0.01, 28), paint("brass"), [0, 0.026, 0]), mesh(drum(0.076, 0.022, 0.008, 28), paint("cream"), [0, 0.1, 0]))),
  ), glass = mesh(lathe([[0.07, 0.115], [0.074, 0.14], [0.092, 0.17], [0.128, 0.215], [0.154, 0.265], [0.162, 0.315], [0.153, 0.37], [0.125, 0.42], [0.08, 0.455], [0.035, 0.469], [0, 0.472]], 40), glassy), coil = mesh(tube([V(-0.03, 0.115, 0), V(-0.05, 0.23, 0), V(-0.028, 0.29, 0.02), V(-0.01, 0.24, 0), V(0.01, 0.29, -0.02), V(0.028, 0.24, 0), V(0.05, 0.27, 0), V(0.03, 0.115, 0)], 0.007, 50, 8), wire); glass.castShadow = true; coil.castShadow = false; glass.renderOrder = 2;
  const halo = (() => { const { c, g, map } = canvas(128, 128), f = g.createRadialGradient(64, 64, 0, 64, 64, 64); f.addColorStop(0, "rgba(255,236,150,.95)"); f.addColorStop(0.35, "rgba(255,214,70,.4)"); f.addColorStop(1, "rgba(255,200,40,0)"); g.fillStyle = f; g.fillRect(0, 0, c.width, c.height); const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, toneMapped: false })); s.renderOrder = 1; s.position.set(0, 0.3, -0.05); return s; })();
  bulb.add(glass, coil, halo);
  await pause();
  // the plan: what we agreed, ticked and sealed
  const page = canvas(360, 460), draw = (ticks, sealed) => {
    const { g, map } = page; g.fillStyle = "#fffdf4"; g.fillRect(0, 0, 360, 460); g.fillStyle = "#0b6b45"; g.beginPath(); g.roundRect(28, 28, 304, 64, 16); g.fill(); g.fillStyle = "#fffbe8"; g.font = "800 40px Manguito, sans-serif"; g.textBaseline = "middle"; g.fillText("Plan", 48, 62);
    for (let i = 0; i < 4; i++) { const y = 122 + i * 50; g.strokeStyle = "#0b6b45"; g.lineWidth = 5; g.beginPath(); g.roundRect(30, y, 30, 30, 8); g.stroke(); g.fillStyle = "#d9cfb6"; g.beginPath(); g.roundRect(78, y + 8, [230, 180, 210, 150][i], 13, 7); g.fill(); if (i < ticks) { g.strokeStyle = "#f56f0b"; g.lineWidth = 8; g.beginPath(); g.moveTo(35, y + 13); g.lineTo(45, y + 24); g.lineTo(64, y - 6); g.stroke(); } }
    g.strokeStyle = "#1d0b00"; g.lineWidth = 3; g.beginPath(); g.moveTo(30, 418); g.lineTo(178, 418); g.stroke(); if (ticks > 3) { g.strokeStyle = "#3b4a7a"; g.lineWidth = 5; g.beginPath(); for (let x = 0; x < 120; x += 3) g.lineTo(42 + x, 396 + 13 * Math.sin(x * 0.17) * Math.cos(x * 0.045)); g.stroke(); } if (sealed) g.drawImage(D.c, 200, 312, 134, 134); map.needsUpdate = true;
  };
  let written = ""; const write = (ticks, sealed) => { const k = `${ticks}${sealed}`; if (k !== written) { written = k; draw(ticks, sealed); } }; write(4, true); const paper = group(mesh(box(0.38, 0.485, 0.012, 0.006, 1), paint("cream"), [0, 0.2425, -0.007]), mesh(new THREE.PlaneGeometry(0.36, 0.46), flat(page.map), [0, 0.2425, 0.0005])); paper.position.y = 0.03;
  // the app, on a real phone (devices.js), and the same one on a tablet that joins it later
  await pause(); const devices = await createDevices({ paint, reflections, words, machines, pause }), one = devices.createPhone(), two = (await pause()) ?? devices.createTablet(), phone = one.root, { tiles } = one, tablet = two.root, HOME = tiles.map((o) => o.userData.home); phone.position.y = 0.02;
  // the notes of whoever checks it: a round pin with a number, red until it is fixed
  const pins = [[3, 0.045, 0.045], [1, -0.105, 0.05]].map(([k, x, y], i) => { const { g, map } = canvas(96, 96), tone = new THREE.MeshStandardMaterial({ map, roughness: 0.5 }), rim = paint("red").clone(), o = moves(group(mesh(drum(0.046, 0.016, 0.007, 30), rim, [0, 0, 0], [Math.PI / 2, 0, 0]), mesh(new THREE.CircleGeometry(0.037, 28), tone, [0, 0, 0.0168]))); let said = ""; tiles[k].add(o); o.position.set(x, y, 0.002); o.visible = false; return { o, set(size, fixed) { o.visible = size > 0.01; o.scale.setScalar(Math.max(0.001, size)); const now = fixed ? "ok" : String(i + 1); if (now === said) return; said = now; const c = fixed ? "#2f9e3a" : "#d8331f"; rim.color.set(c); g.fillStyle = c; g.fillRect(0, 0, 96, 96); g.strokeStyle = g.fillStyle = "#fffbe8"; if (fixed) { g.lineWidth = 13; g.beginPath(); g.moveTo(24, 50); g.lineTo(42, 68); g.lineTo(74, 30); g.stroke(); } else { g.font = "900 66px Manguito, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(now, 48, 52); } map.needsUpdate = true; } }; });
  await pause();
  // the box: it opens flat out of the plate and folds itself around the app
  const W = 0.5, H = 0.8, DEEP = 0.26, thick = 0.014, card = paint("card"), wall = (w, x, z, yaw) => { const half = () => box(w - 0.004, H / 2, thick, 0.003, 1), knee = group(mesh(half(), card, [0, H / 4, -thick / 2])), hinge = group(), lid = group(mesh(half(), card, [0, H / 4, 0]), knee), turn = group(lid); knee.position.set(0, H / 2, thick / 2); hinge.position.set(x, 0, z); hinge.rotation.y = yaw; hinge.add(turn); return { hinge, turn, lid, knee }; }; // every wall lies there folded in two
  const walls = [wall(W, 0, -DEEP / 2, Math.PI), wall(DEEP, -W / 2, 0, -Math.PI / 2), wall(DEEP, W / 2, 0, Math.PI / 2), wall(W, 0, DEEP / 2, 0)], flaps = [walls[0], walls[3]].map(({ knee }) => { const o = group(mesh(box(W - 0.006, DEEP / 2, thick, 0.005, 1), card, [0, DEEP / 4, 0])); o.position.set(0, H / 2 - 0.006, -thick / 2); knee.add(o); return o; }), ground = mesh(box(W, 0.014, DEEP, 0.005, 1), card, [0, 0.007, 0]);
  const tape = group(mesh(box(0.07, 0.004, DEEP + 0.026, 0.002, 1), paint("tape"), [0, H + 0.006, 0]), mesh(box(0.07, 0.15, 0.004, 0.002, 1), paint("tape"), [0, H - 0.07, DEEP / 2 + 0.0095])), mark2 = mesh(new THREE.CircleGeometry(0.115, 48), new THREE.MeshStandardMaterial({ map: D.map, transparent: true, roughness: 0.55, envMap: reflections, envMapIntensity: 0.3 }), [0, 0.42, DEEP / 2 + 0.0085]); mark2.castShadow = false;
  for (const o of [walls[3].lid.children[0], walls[3].knee.children[0]]) o.castShadow = o.receiveShadow = false; const pack = group(ground, ...walls.map((w) => w.hinge), tape, mark2);
  root.add(dock, bulb, paper, phone, tablet, pack);
  return {
    root, dock, bulb, paper, phone, tablet, pack, D, HIGH: H, devices, app: one, slate: two,
    /** on: how bright the idea shines. */
    light(on, time) { glassy.emissiveIntensity = 0.55 * on; wire.color.set("#8a5a10").lerp(new THREE.Color("#fff2b0"), clamp(on)); halo.scale.setScalar((0.85 + 0.03 * Math.sin(time * 4)) * Math.max(0.001, on)); halo.material.opacity = 0.75 * clamp(on); },
    /** How lit the screen is, and how far the colour has come down over the wireframe. */
    screen(on, k = 1) { one.face.visible = on > 0.01; one.u.uOn.value = on; one.u.uWipe.value = k; },
    /** How many pieces of the app are in their place. */
    grow(k) { tiles.forEach((o, i) => { const f = clamp(k - i), s = spring(f * 0.62); o.visible = f > 0; o.scale.setScalar(Math.max(0.001, mix(s, 1, part(f, 0.8, 1)))); o.position.copy(HOME[i]).setZ(HOME[i].z + 0.2 * (1 - soft(part(f, 0, 0.45)))); o.rotation.z = 0; }); one.count(0); one.sent(0); one.press(0, 0, 0); },
    /** How far one piece has slipped out of its place. */
    slip(k) { const o = tiles[3]; o.rotation.z = -0.3 * k; o.position.set(HOME[3].x + 0.03 * k, HOME[3].y - 0.035 * k, HOME[3].z + 0.012 * k); }, slipped: tiles[3],
    /** The tablet beside the phone. come: how far it has slid along the belt to its place, k: how far its colour has come down. */
    join(come = 1, k = 1) { tablet.visible = come > 0.001; tablet.position.set(BESIDE.x + 2.1 * (1 - come), BESIDE.y, BESIDE.z); tablet.rotation.set(0, BESIDE.yaw, 0); tablet.scale.setScalar(1); two.u.uWipe.value = k; two.u.uOn.value = 1; two.toast(0); },
    pieces: tiles.length, write, tiles,
    /** Two pins on the screen. a, b: how big each one is; done: how many are fixed. */
    tag(a, b, done = 0) { pins[0].set(a, done > 0); pins[1].set(b, done > 1); },
    /** The piece the person asked to change, in its new colour. */
    recolor(on) { one.greens(on); },
    /** open: the walls come out of the plate, then each one folds up, the top closes, the tape goes on and the seal is pressed. */
    fold(open, up, top, taped, sealed) { pack.visible = open > 0.01; ground.scale.setScalar(Math.max(0.01, open)); walls.forEach((w, i) => { const s = soft(clamp(up * 1.6 - i * 0.2)); w.lid.scale.set(1, Math.max(0.01, open), 1); w.turn.rotation.x = (1 - s) * (Math.PI / 2 - 0.015); w.knee.rotation.x = Math.PI * (1 - soft(part(s, 0.25, 0.95))); }); flaps.forEach((f, i) => { f.scale.y = Math.max(0.01, soft(part(up * 1.6 - i * 0.6, 0.45, 0.8))); f.rotation.x = -mix(0.25 * (up < 1 ? up : 1) - 0.25, Math.PI / 2, soft(clamp(top * 1.25 - i * 0.25))); }); tape.visible = taped > 0.01; tape.scale.set(1, 1, 1); tape.children[0].scale.z = Math.max(0.01, clamp(taped * 1.6)); tape.children[1].visible = taped > 0.6; mark2.visible = sealed > 0; mark2.scale.setScalar(Math.max(0.001, sealed)); },
  };
}
