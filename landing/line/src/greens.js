import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { splitLight } from "../../../manguibot/demo/src/studio.js";
import { createPuff } from "../../src/snap.js";
import model from "../assets/little.glb";
import { CLOSED, SIZE, SPOTS, createArms } from "./arms.js";
import { createHats, girth } from "./hats.js";
import { TOP, V, clamp, mix, soft } from "./kit.js";

// The little manguitos that work at the belt, each one with the hat of its trade (hats.js). Same model as the landing's crew with fewer triangles, and the big Manguibot's arms (arms.js), so their hands can go to a tool and stay on it.
/** Both eyes of every face: how wide, how high, and what his brow does to it: [how much it comes down on the outside, and on the inside]. */
const FACES = { open: [[0.3, 0.44]], wide: [[0.36, 0.5]], startle: [[0.31, 0.6]], shut: [[0.3, 0.05]], glad: null, focus: [[0.32, 0.42], [0.08, 0.3]], doubt: [[0.31, 0.42], [0.34, 0.24], [0.3, 0.4], [0.04, 0.16]], calm: [[0.31, 0.38], [0.24, 0.12]] }, SHOULDER = [0.381, 0.39], DEEP = 0.9, TALL = 0.5; // DEEP: their bodies are a little flatter than the model from front to back, so they look the same size when they turn. SHOULDER: how far from his middle, and how high. TALL: how big they are on the line
const eyes = (shape) => {
  const c = document.createElement("canvas"), S = 512; c.width = c.height = S; const g = c.getContext("2d"), dot = document.createElement("canvas"); g.fillStyle = "#000"; g.fillRect(0, 0, S, S); g.fillStyle = g.strokeStyle = "#e6f0ff"; g.lineCap = "round"; g.shadowColor = "#3b7bff"; g.shadowBlur = 26;
  for (const [i, x] of [0.285, 0.715].entries()) { g.beginPath(); if (shape) { const [w, h] = shape[i * 2 < shape.length ? i * 2 : 0].map((v) => v * S * 0.62), [out, inner] = (shape[i * 2 < shape.length ? i * 2 + 1 : 1] ?? [0, 0]).map((v) => v * h), l = x * S - w / 2, r = x * S + w / 2, y = 0.5 * S - h / 2, [a, b] = i ? [inner, out] : [out, inner], q = Math.min(w, h) / 2.4; g.moveTo(l, y + a + q); g.quadraticCurveTo(l, y + a, l + q, y + a + ((b - a) * q) / w); g.lineTo(r - q, y + b - ((b - a) * q) / w); g.quadraticCurveTo(r, y + b, r, y + b + q); g.lineTo(r, y + h - q); g.quadraticCurveTo(r, y + h, r - q, y + h); g.lineTo(l + q, y + h); g.quadraticCurveTo(l, y + h, l, y + h - q); g.closePath(); g.fill(); } else { g.lineWidth = 40; g.ellipse(x * S, 0.545 * S, 50, 48, 0, Math.PI * 1.08, Math.PI * 1.92); g.stroke(); } }
  dot.width = dot.height = 9; const d = dot.getContext("2d"); d.fillStyle = "rgba(0,0,0,.72)"; d.fillRect(0, 0, 9, 1.6); d.fillRect(0, 0, 1.6, 9); g.shadowBlur = 0; g.fillStyle = g.createPattern(dot, "repeat"); g.fillRect(0, 0, S, S);
  const t = new THREE.CanvasTexture(c); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
};
/** The same family, not the same one: a little wider or taller, its green, and the face it works with. */
const WHO = { explores: [0.98, 1.03, "#e2ff9e", "open"], researches: [0.96, 1.06, "#7fe6b4", "focus"], plans: [0.97, 1.03, "#cdf27c", "focus"], explains: [0.99, 0.99, "#eaffa8", "open"], keeps: [0.98, 1, "#a8e8b4", "calm"], designs: [0.97, 1.02, "#f0ff94", "calm"], builds: [1.02, 0.98, "#a2d67e", "focus"], stores: [1, 1.02, "#7cdca0", "focus"], reviews: [0.96, 1.02, "#cbe08a", "doubt"], guards: [1.01, 1.05, "#79c08e", "doubt"], tests: [0.96, 0.97, "#c8ffa0", "open"], launches: [0.99, 1.01, "#9cf28c", "open"] }, PLAIN = [1, 1, "#ffffff", "open"], LIVELY = ["glad", "startle", "shut"];
export async function createGreens({ scene, reflections, paint: metal, calm }) {
  const { scene: made } = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(model), look = Object.fromEntries(Object.entries(FACES).map(([k, v]) => [k, eyes(v)])), part = (n) => made.getObjectByName(n).geometry, hats = createHats(metal);
  const paint = (more) => { const m = new THREE.MeshPhysicalMaterial({ envMap: reflections, ...more }); m.onBeforeCompile = splitLight; m.customProgramCacheKey = () => "greens"; return m; };
  const skins = new Map(), skinOf = (tone) => { if (!skins.has(tone)) { const color = new THREE.Color(tone); const coat = () => paint({ color, vertexColors: true, roughness: 0.3, specularIntensity: 0.84, clearcoat: 0.6, clearcoatRoughness: 0.24 }); skins.set(tone, [coat(), paint({ color, vertexColors: true, roughness: 0.35, clearcoat: 0.2 }), coat()]); } return skins.get(tone); };
  // the soft dark spot under each one, on the belt or on the floor
  const spot = (() => { const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d"), f = g.createRadialGradient(32, 32, 0, 32, 32, 32); f.addColorStop(0, "rgba(0,0,0,.62)"); f.addColorStop(0.5, "rgba(0,0,0,.26)"); f.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = f; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })(), flat = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const arms = createArms(made), sides = { L: 1, R: -1 }, own = made.getObjectByName("Body").geometry;

  const a = V(), b = V(), dir = V(), out = V(), thumb = V(), palm = V(), first = V(), was = V(), basis = new THREE.Matrix4(), back = new THREE.Quaternion(), aim = new THREE.Quaternion(), moved = new THREE.Matrix4(), inside = new THREE.Matrix4(), size = V(1, 1, 1);
  /** His shoulder: on his skin and always as high. For something in front of him it sits further round, as the big one's does. */
  const shoulder = (s, turn, at) => { const r = girth(SHOULDER[1], turn) - (girth(SHOULDER[1], Math.PI / 2) - SHOULDER[0]); return at.set(sides[s] * Math.sin(turn) * r, SHOULDER[1], Math.cos(turn) * r * DEEP); }, SIDE = Math.PI / 2 - 0.02, FRONT = 0.9;
  /** Brings a point out of his body, so no arm goes through him. */
  const clear = (p, off = 0.04) => { const z = p.z / DEEP, r = Math.hypot(p.x, z) || 0.001, room = p.y < 0.84 ? girth(Math.max(0.04, p.y), Math.atan2(p.x, z)) + off - r : 0; if (room > 0) { p.x += (p.x / r) * room; p.z += (z / r) * room * DEEP; } return p; };
  const one = (i, trade) => {
    const [wide, high, tint, mood] = WHO[trade] ?? PLAIN, [skin, leaf, sleeve] = skinOf(tint), gaze = { value: new THREE.Vector2() }, root = new THREE.Group(), him = new THREE.Group(), glass = paint({ color: "#010102", roughness: 0.05, clearcoat: 1, clearcoatRoughness: 0.02, emissive: "#ffffff", emissiveMap: look.open, emissiveIntensity: 1.5 }), body = new THREE.Mesh(own, skin), face = new THREE.Mesh(part("Face"), glass), top = new THREE.Mesh(part("Leaf"), leaf); top.userData.top = true;
    const hat = hats(trade), limb = {}, shadow = new THREE.Mesh(flat, new THREE.MeshBasicMaterial({ map: spot, transparent: true, depthWrite: false })); glass.onBeforeCompile = (s) => { splitLight(s); s.uniforms.uGaze = gaze; s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nuniform vec2 uGaze;").replace("#include <uv_vertex>", "#include <uv_vertex>\nvEmissiveMapUv -= uGaze;"); }; glass.customProgramCacheKey = () => "looks"; shadow.renderOrder = 1; shadow.visible = false; scene.add(shadow); if (hat) him.add(hat); him.add(body, face, top); for (const s of ["L", "R"]) { limb[s] = arms.make(s, sleeve, him); limb[s].mesh.castShadow = limb[s].mesh.receiveShadow = true; } for (const o of [body, face, top]) { o.castShadow = true; o.receiveShadow = o === body; o.frustumCulled = false; } him.scale.set(wide, high, wide); for (const o of [body, face, top, hat]) if (o) o.scale.z *= DEEP; root.add(him); root.rotation.order = "YXZ"; root.visible = false; scene.add(root);
    const asked = { L: null, R: null }, puff = createPuff(scene, ["#8edb5c", "#3f9c22", "#ffd257", "#fffbe8"], 0.5);
    const hangs = Object.fromEntries(["L", "R"].map((s) => [s, { kind: "", left: 0, at: V(), turn: new THREE.Quaternion(), was: V(), had: new THREE.Quaternion(), want: V(), wish: new THREE.Quaternion(), round: SIDE, off: 0 }])), carried = [], lifts = { L: 0, R: 0 };
    /** Puts his arm and his hand where they have to be. up: how much he cheers. */
    const bend = (s, up, dt) => {
      const k = sides[s], ask = asked[s], j = hangs[s], on = ask ? soft(clamp(ask[1])) : 0, kind = !ask || on < 0.02 ? "rest" : ask[4] === "pen" ? "pen" : ask[4] ? "flat" : ask[2] ? "fist" : "open", { rest, wave, start } = arms.sides[s], turn = (v) => v.applyQuaternion(back.copy(root.quaternion).multiply(him.quaternion).invert()).normalize();
      if (ask) him.worldToLocal(dir.copy(ask[0]));
      // where his shoulder is: at his side, and round to his front for something there. It goes there once and stays
      const goes = kind === "rest" ? SIDE : mix(SIDE, FRONT, soft(clamp((dir.z - 0.12 - Math.max(0, dir.x * k - 0.3) * 0.8) / 0.3))); if (!dt) j.round = goes; else if (Math.abs(goes - j.round) > 0.3 || j.goes) { j.goes = Math.abs(goes - j.round) > 0.04; j.round += (goes - j.round) * (1 - Math.exp(-dt * 7)); }
      shoulder(s, j.round, a);
      // hanging, or up in the air
      const { at, along, thumb: side } = rest; b.lerpVectors(at, wave.at, up).add(a); b.x += k * 0.09 * Math.sin(Math.PI * up); b.y += 0.006 * Math.sin(beat * 2.1 * clock + seed + k) * (1 - up) + 0.012 * Math.sin(11 * clock + seed + k) * up; out.lerpVectors(along, wave.along, up).add(was.set(k * 0.8, 0, 0.2).multiplyScalar(Math.sin(Math.PI * up))).normalize(); thumb.lerpVectors(side, wave.thumb, up).addScaledVector(out, -thumb.dot(out)).normalize(); aim.setFromRotationMatrix(basis.makeBasis(thumb, out, was.crossVectors(thumb, out)));
      if (up > 0.01) { back.setFromAxisAngle(was.set(0, 0, 1), -k * up * (0.16 + 0.21 * Math.sin((6.4 + 0.5 * (i % 3)) * clock + seed + k * 0.5))); b.sub(a).applyQuaternion(back).add(a); aim.premultiply(back); } // a raised arm waves from the shoulder
      if (kind !== "rest") {
        const held = V().copy(dir), r = ask[3] / TALL, spot = SPOTS[kind], tb = V(), to = V().subVectors(held, a).normalize(), turned = new THREE.Quaternion(); let far = 0;
        if (kind === "fist") { turn(tb.copy(ask[2])); if (tb.x * -k * 0.45 + tb.y + tb.z * 0.2 < 0) tb.negate(); to.add(was.set(-k * 0.25, 0, 0.35)); to.addScaledVector(tb, -to.dot(tb)); if (to.lengthSq() < 0.01) to.set(-k, 0, 1).addScaledVector(tb, -to.dot(tb)); to.normalize(); arms.palm(s, to, tb, palm); }
        else if (kind === "pen") { turn(palm.copy(ask[2])).negate(); to.add(was.set(0, 0.25, 0.5)); to.addScaledVector(palm, -to.dot(palm)).normalize(); arms.thumb(s, to, palm, tb); }
        else if (kind === "flat") { turn(to.copy(ask[2])); turn(palm.copy(ask[4])); to.addScaledVector(palm, -to.dot(palm)).normalize(); arms.thumb(s, to, palm, tb); far = r; }
        else { palm.set(-k * 0.35, -0.75, 0.5); palm.addScaledVector(to, -palm.dot(to)).normalize(); arms.thumb(s, to, palm, tb); }
        const [along2, side2, off] = spot; held.addScaledVector(to, -along2 * SIZE).addScaledVector(tb, -side2 * SIZE).addScaledVector(palm, -off * SIZE - far); turned.setFromRotationMatrix(basis.makeBasis(tb, to, was.crossVectors(tb, to))); b.lerp(held, on); aim.slerp(turned, on); if (on < 1) clear(b, 0.07);
      }
      // his hand never jumps from one hold or place into the next: what it was off by melts away
      const leaps = j.kind && (j.want.distanceTo(b) > 0.1 || j.wish.angleTo(aim) > 0.5); j.want.copy(b); j.wish.copy(aim); if (kind !== j.kind || leaps) { if (j.kind && dt && root.scale.x > TALL * 0.9) { j.at.subVectors(j.was, b); j.turn.copy(j.had).multiply(back.copy(aim).invert()); j.left = 1; } j.kind = kind; } if (!dt) j.left = 0; if (j.left) { j.left *= Math.exp(-dt * 12); if (j.left < 0.01) j.left = 0; b.addScaledVector(j.at, j.left); aim.premultiply(back.identity().slerp(j.turn, j.left)); clear(b, 0.07); }
      j.was.copy(b); j.had.copy(aim); thumb.set(1, 0, 0).applyQuaternion(aim); out.set(0, 1, 0).applyQuaternion(aim);
      // how the arm leaves him: as it hangs, or out to the side and on to where his hand is
      first.copy(start).lerp(was.subVectors(b, a).normalize().add(dir.set(a.x, 0, a.z).normalize().multiplyScalar(0.7)).normalize(), soft(clamp(Math.max(on, up) * 1.5))).normalize();
      j.off = limb[s].set(a, b, out, thumb, first, clear); limb[s].close(on > 0.6 ? CLOSED[kind] : CLOSED.open, dt ? 1 - Math.exp(-dt * 18) : 1);
    };
    /** What he carries, and the hands on it, move with him: k is how much. */
    const rides = () => { for (const [side, k, things] of carried) { was.copy(him.position).multiplyScalar(k); back.identity().slerp(him.quaternion, k); moved.compose(was, back, size).premultiply(root.matrixWorld).multiply(inside.copy(root.matrixWorld).invert()); for (const s of side) if (asked[s]) { asked[s][0].applyMatrix4(moved); asked[s][2]?.transformDirection(moved); asked[s][4]?.transformDirection?.(moved); } for (const o of things) { o.updateWorldMatrix(true, false); basis.multiplyMatrices(moved, o.matrixWorld).premultiply(inside.copy(o.parent.matrixWorld).invert()).decompose(o.position, o.quaternion, o.scale); } } carried.length = 0; };
    let shown = 0, clock = 0, raised = null, eyesOn, asks = "open", now = ""; const beat = 0.82 + ((i * 7) % 5) * 0.09, seed = i * 1.7 + 0.4, look2 = V(); // beat: nobody moves in time with the next one
    return {
      root, trade, hangs, arms: limb,
      /** Where he hovers, which way he looks, how big he is. */
      at(x, y, z, yaw = 0, tall = 0.5, roll = 0, lean = 0) { root.position.set(x, y, z); root.rotation.set(lean, yaw, roll); root.scale.setScalar(Math.max(0.001, tall)); root.visible = tall > 0.02; if (root.visible && !shown && !calm) puff.at(V(x, y + 0.22, z)); shown = root.visible ? 1 : 0; root.updateMatrixWorld(true); },
      hide() { puff.stop(); root.visible = shadow.visible = false; shown = 0; hangs.L.kind = hangs.R.kind = ""; },
      /** While its machine comes out of the floor: he grows with it, from x. */
      shrink(x, k) { root.position.set(x + (root.position.x - x) * k, root.position.y * k, root.position.z * k); root.scale.multiplyScalar(k); root.updateMatrixWorld(true); },
      /** Brings a hand to a place in the scene, or lets it hang (null). way: the way a handle goes there, and r how thick it is: his hand closes around it. With front it is something flat instead: way goes from its edge to its middle, front is the side his thumb is on, and r is half of how thick it is. And front "pen" is a pencil: way goes from its tip to its end. */
      reach(s, point, k = 1, way = null, r = 0.034, front = null) { asked[s] = point ? [point.clone(), k, way?.clone() ?? null, r, front?.clone?.() ?? front] : null; },
      /** From now until the next update() these things, and the hands on that side, go where his body goes: he carries them. side: "L", "R" or "LR". k: 0 they stay where they are, as he works on something. */
      carry(side, k, ...things) { if (k > 0.001) carried.push([side, k, things]); },
      /** One arm goes up on its own, to greet. */
      raise(s) { raised = s; },
      /** What his face does. open: the one he works with, and he blinks when he likes. */
      face(name) { asks = name; },
      /** What he looks at: a place in the scene, null for you, nothing for what he works with. */
      looks(at) { eyesOn = at; },
      /** cheer: 0 his arms hang, 1 they are up. */
      update(dt, time, cheer = 0, quick = 16) {
        if (!root.visible) { shadow.visible = false; puff.update(dt, innerHeight); return; } const calm2 = 1 - cheer * 0.6, k = dt ? 1 - Math.exp(-dt * quick) : 1;
        clock = time; const still = 1 - 0.75 * Math.max(...["L", "R"].map((s) => (asked[s] ? soft(clamp(asked[s][1])) * (1 - Math.max(0, ...carried.filter(([on]) => on.includes(s)).map(([, k]) => k))) : 0))); // while he works on something he hardly moves
        him.position.y = 0.022 * Math.sin(time * 1.9 * beat + seed) * calm2 * still; him.rotation.set(0.03 * Math.sin(time * 0.83 * beat + seed * 2) * still, 0.07 * Math.sin(time * 0.61 * beat + seed) * calm2 * still, 0.028 * Math.sin(time * 1.27 * beat + seed * 3) * still); him.updateMatrix(); rides(); root.updateMatrixWorld(true);
        const blinks = (time * beat + seed * 1.3) % (2.7 + (i % 4) * 0.55) < 0.13, name = asks === "open" ? (blinks ? "shut" : mood) : asks; if (name !== now) { now = name; glass.emissiveMap = look[name]; }
        const works = eyesOn !== undefined ? eyesOn : asked.L?.[1] > 0.5 ? asked.L[0] : asked.R?.[1] > 0.5 ? asked.R[0] : null, wanders = (time * 0.31 * beat + seed) % 1; look2.set(0.035 * Math.sin(seed * 5 + Math.floor(time * 0.31 * beat + seed) * 2.4), 0.012 * Math.cos(seed * 3), 0); if (eyesOn === null) look2.set(0, 0, 0); if (works && (eyesOn || wanders < 0.72)) { him.worldToLocal(out.copy(works)); look2.set(clamp(out.x * 0.16, -0.06, 0.06), clamp((0.5 - out.y) * 0.12, -0.05, 0.05), 0); } if (LIVELY.includes(name)) look2.multiplyScalar(0.3); gaze.value.lerp(look2, dt ? 1 - Math.exp(-dt * 11) : 1);
        // a little glad only shows on his face: his arms are up or they hang, never straight out to the sides
        const up2 = soft(clamp((cheer - 0.4) / 0.3)); for (const s of ["L", "R"]) { lifts[s] += ((raised === s ? 1 : 0) - lifts[s]) * (dt ? 1 - Math.exp(-dt * 10) : 1); bend(s, Math.max(up2, soft(clamp(lifts[s]))), dt); }
        top.rotation.z = 0.045 * Math.sin(time * 3.1 * beat + seed) + 0.03 * Math.sin(time * 7.3 * beat + seed * 2); const tall = root.scale.x, x = root.position.x, z = root.position.z, low = Math.abs(z) < 0.33 && root.position.y > TOP - 0.05 && !(ground?.(x)) ? TOP + 0.013 : 0.006, up = Math.max(0, root.position.y - low); shadow.visible = tall > 0.05; shadow.position.set(x, low, z); shadow.scale.set(tall * (1.05 + up * 0.5), 1, tall * (0.8 + up * 0.4)); shadow.material.opacity = 0.75 / (1 + up * 3.2); puff.update(dt, innerHeight);
      },
    };
  };
  let many = 0, ground = null; /** The next one. beyond(x): whether the belt is already over there. */ return Object.assign((trade = null) => one(many++, trade), { ends(beyond) { ground = beyond; } });
}
