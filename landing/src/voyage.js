import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { createHeadset } from "./headset.js";
import { createWork } from "./work.js";
import { createToolbox } from "./toolbox.js";
import desk from "../../manguibot/3d/glb/desk.small.glb";
import kit from "../../manguibot/3d/glb/toolbox.small.glb";

// The trip from the banner of a page to the desk of its next section. The scroll is the clock. He stays where he is and the world comes to him:
// he turns his back to you, breaks through the big word, flies to the desk, and then everything turns around him until you face him.
const clamp = (v) => Math.min(1, Math.max(0, v)), part = (t, a, b) => clamp((t - a) / (b - a)), soft = (x) => x * x * (3 - 2 * x), glide = (x) => x ** 3 * (x * (6 * x - 15) + 10), mix = (a, b, k) => a + (b - a) * k;
const BODY = 0.95, TAN = Math.tan((15 * Math.PI) / 180), LONG = 17, WALL = 3.2, STARS = 420; // LONG: how far the desk is, WALL: how far behind him the word stands
const OPEN = [0.006, 0.16], LEAVE = [0.07, 0.58], DOT = 0.58, TURN = [0.05, 0.2], GO = [0.08, 0.72], ROUND = [0.69, 0.97], UP = 0.2, SIT = 0.8, STAND = 0.93; // parts of the trip. OPEN: the colour behind the dots of the letters fades to the colour of the page and the rest of the sheet shows, from him outwards. LEAVE: the dots go one after another, the ones near him first: some come at you, the others fade where they are. DOT: how much of its cell a dot fills. SIT: where he starts with his headset, while the camera is still coming round. STAND: where he starts to take it off on the way back. UP: how far above him the camera ends, in radians

/** How much longer than normal his arms may get. He comes closer instead. */
export const ARM = 1.3;

const dots = () => {
  const u = { uPx: { value: 1 }, uGone: { value: 0 }, uShow: { value: 0 }, uWave: { value: new THREE.Vector4() }, uLeave: { value: 0 }, uReach: { value: 1 }, uMask: { value: null }, uPage: { value: new THREE.Vector2(1, 1) }, uCell: { value: 1 }, uTall: { value: 1 }, uCard: { value: new THREE.Vector4() }, uCorner: { value: new THREE.Vector2() }, uView: { value: new THREE.Vector2(1, 1) }, uFar: { value: 1 }, uClear: { value: new THREE.Vector2() }, uInk: { value: new THREE.Color("#d9efff") }, uHim: { value: new THREE.Vector2() } };
  const material = new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false,
    vertexShader: `attribute vec4 aLook, aCell; uniform float uPx, uGone, uLeave, uReach; uniform vec2 uHim, uClear, uView; uniform vec4 uWave; varying float vShow, vStar, vSize, vOpen; varying vec2 vAt, vCell;
      void main() {
        vec3 p = position; float away = distance(aCell.xy, uWave.xy), near = 1.0 - step(0.4, aCell.z), own = clamp((uLeave - 0.62 * mix(min(away / uReach, 1.0), aCell.w, 0.5)) / 0.38, 0.0, 1.0); // own: how far this one is on its way. near: it comes at you
        p.z += (1.0 - aLook.y) * (mix(0.5 * own, 10.0 * pow(own, 1.6), near) - uGone); float z = p.z + uGone; vec2 off = p.xy - uHim; float r = length(off), burst = smoothstep(-1.5, 0.7, z) * (1.0 - aLook.y);
        p.xy += off / max(r, 0.05) * burst * (1.15 * exp(-r * 1.1) + 0.45 * aLook.z); p.z += burst * (aLook.w - 0.35) * 2.6;
        vec4 at = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * at;
        vOpen = 1.0 - smoothstep(uWave.z - uWave.w, uWave.z, away); vCell = aCell.xy; float size = 1.0 - (1.0 - aLook.y) * (1.0 - near) * smoothstep(0.0, 0.6, own);
        gl_PointSize = min(aLook.x * size * uPx / -at.z, 0.09 * uPx) + 1.0; // one pixel more for a soft edge
        vSize = gl_PointSize; vAt = (gl_Position.xy / gl_Position.w * vec2(0.5, -0.5) + 0.5) * uView; vShow = smoothstep(0.5, 1.8, -at.z); vStar = aLook.y;
        vec2 seen = gl_Position.xy / gl_Position.w; vShow *= (1.0 - uClear.x * (1.0 - smoothstep(0.0, 0.2, seen.x))) * (1.0 - uClear.y * smoothstep(-0.5, -0.3, seen.y)); // no stars over the text
      }`,
    fragmentShader: `uniform float uShow, uFar; uniform vec3 uInk; uniform vec4 uCard; uniform vec2 uCorner, uView; uniform float uTall, uCell; uniform sampler2D uMask; uniform vec2 uPage; varying float vShow, vStar, vSize, vOpen; varying vec2 vAt, vCell;
      void main() { if (vSize < 1.4) discard; float a = clamp((vSize - 1.0) * 0.5 - length(gl_PointCoord - 0.5) * vSize + 0.5, 0.0, 1.0); vec2 spot = abs(vAt + (gl_PointCoord - 0.5) * vSize * uView.y / uTall - uCard.xy) - uCard.zw + uCorner.x; a *= 1.0 - uCorner.y * (1.0 - smoothstep(-0.5, 0.5, length(max(spot, 0.0)) + min(max(spot.x, spot.y), 0.0) - uCorner.x)); // behind the card with the text
        vec2 rest = (vCell + (gl_PointCoord - 0.5) * uCell * vSize / (vSize - 1.0)) / uPage; float inside = texture2D(uMask, rest).a * step(0.0, min(rest.x, rest.y)) * step(max(rest.x, rest.y), 1.0); a *= max(max(vOpen, inside), vStar); // until the cover opens you see the sheet only through the letters
        gl_FragColor = vec4(uInk, a * vShow * mix(uShow, uFar, vStar)); #include <colorspace_fragment>
      }`.replace("; #include", ";\n#include") });
  const mesh = new THREE.Points(new THREE.BufferGeometry(), material); mesh.frustumCulled = false; mesh.renderOrder = -1;
  // what is behind the dots of the letters: as long as it has their colour, the letters look solid
  const back = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false,
    vertexShader: `uniform vec2 uView; varying vec2 vRest, vAt; void main() { vRest = vec2(uv.x, 1.0 - uv.y); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); vAt = (gl_Position.xy / gl_Position.w * vec2(0.5, -0.5) + 0.5) * uView; }`,
    fragmentShader: `uniform sampler2D uMask; uniform vec3 uInk; uniform vec4 uWave, uCard; uniform vec2 uCorner, uPage; varying vec2 vRest, vAt;
      void main() { float a = texture2D(uMask, vRest).a * smoothstep(uWave.z - uWave.w, uWave.z, distance(vRest * uPage, uWave.xy)); vec2 spot = abs(vAt - uCard.xy) - uCard.zw + uCorner.x; a *= 1.0 - uCorner.y * (1.0 - smoothstep(-0.5, 0.5, length(max(spot, 0.0)) + min(max(spot.x, spot.y), 0.0) - uCorner.x));
        gl_FragColor = vec4(uInk, a);
        #include <colorspace_fragment>
      }` })); back.frustumCulled = false; back.renderOrder = -2;
  return { mesh, back, u };
};

export async function createVoyage({ scene, reflections, mascot, tools, sound, said, dark, sharp }) {
  const world = new THREE.Group(), road = new THREE.Group(), place = new THREE.Group(), field = dots(), loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), [gltf, chest] = await Promise.all([desk, kit].map((f) => loader.loadAsync(f)));
  place.add(gltf.scene); place.rotation.y = Math.PI; place.position.z = -LONG; road.add(place, field.mesh); world.add(road, field.back); scene.add(world);
  for (const thing of [gltf.scene, chest.scene]) thing.traverse((o) => { if (!o.isMesh) return; o.castShadow = o.receiveShadow = !/Screen/.test(o.name); o.frustumCulled = false; o.material.envMap = reflections; o.material.envMapIntensity = /Steel/.test(o.material.name) ? 1.1 : 0.3; if (!/Screen/.test(o.name) && !o.material.userData.calm) { o.material.userData.calm = true; o.material.color.multiplyScalar(/Cream|Key/.test(o.material.name) ? 0.52 : 0.72); } });
  // the light of his screens is always there, only dark while the desk is away: with another number of lights everything would have to be set up again
  const lamps = new THREE.Group(); lamps.matrixAutoUpdate = false; scene.add(lamps);
  const glow = [-0.55, 0.55].map((x) => { const l = new THREE.PointLight("#8fd0ff", 0, 1.8, 1.6); l.position.set(x, 0.72, 0.52); lamps.add(l); return l; });
  const headset = createHeadset({ desk: gltf.scene, scene, mascot }); let lit = 0;
  const work = createWork({ desk: gltf.scene, mascot, flash: (v) => { lit = v; } }), box = createToolbox({ box: chest.scene, desk: gltf.scene, scene: place, mascot, reflections, tools, sound, said, dark }), keys = { get L() { return work.hand("L"); }, get R() { return work.hand("R"); } };
  const wind = new THREE.Vector3(), ahead = new THREE.Vector3(0, 0.62, 3);
  let eased = 1, wearing = true, word = null, cover = null, // eased: how much of what he does at the desk is still in his body, 0 once he goes
     bare = false, p = 0, now = null, moved = 0, clock = 0, typing = false, sat = false, gone = false, still = 0;

  /** A sheet of dots over the whole window, in the room and each where it is on the page when he stands at the start. All alike: the letters are a hole you see them through. In a solid word the sheet has the colour of its dots there. */
  const spell = (el, shot) => {
    const text = el.innerText.trim() || [...el.children].find((e) => e.offsetWidth)?.textContent || el.textContent;
    const moved = el.style.transform; el.style.transform = ""; const box = el.getBoundingClientRect(); el.style.transform = moved;
    const css = getComputedStyle(el), w = innerWidth, h = innerHeight, slim = w < h, step = Math.max(6, w * (slim ? 0.0255 : 0.0085)), key = [text, w, h].join();
    if (key === word || !box.width) return; word = key;
    const sheet = document.createElement("canvas"), g = sheet.getContext("2d"), fine = Math.min(devicePixelRatio, 2); sheet.width = w * fine; sheet.height = h * fine; g.scale(fine, fine);
    g.font = `${css.fontWeight} ${css.fontSize} Manguito`; g.textAlign = "center"; g.textBaseline = "alphabetic"; const m = g.measureText(text), base = box.top + (box.height - m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2 + m.fontBoundingBoxAscent;
    g.fillText(text, box.left + box.width / 2, base); field.u.uMask.value?.dispose(); const mask = new THREE.CanvasTexture(sheet); mask.flipY = false; mask.generateMipmaps = false; mask.minFilter = THREE.LinearFilter; field.u.uMask.value = mask; field.u.uPage.value.set(w, h); field.u.uCell.value = step * DOT;
    const far = BODY / (2 * shot.tall * TAN) + WALL, unit = (2 * TAN * far) / h, at = [], looks = [], cells = [];
    const first = (pad) => step / 2 - Math.ceil(pad / step) * step;
    for (let y = first(h * 0.45); y < h * 1.8; y += step) for (let x = first(w * 0.2); x < w * 1.7; x += step) { // wider than the window, because he moves to the middle and it goes with him
      at.push((x - shot.x * w) * unit, BODY / 2 + ((shot.foot - shot.tall / 2) * h - y) * unit, -WALL); looks.push(step * DOT * unit, 0, Math.random(), Math.random()); cells.push(x, y, mix(slim ? 0.32 : 0, 1, Math.random()), Math.random()); } // the third number says which ones come at you
    const stars = slim ? STARS * 0.4 : STARS; // a tall window shows a narrow slice, so it gets fewer and bigger ones
    for (let i = 0; i < stars; i++) { // the way there, and a few around the desk
      const near = i < stars * 0.7, a = Math.random() * Math.PI * 2, r = 1.3 + Math.random() * 4.2; let z = near ? -WALL - 1 - Math.random() * (LONG - WALL - 1) : -LONG + (Math.random() - 0.5) * 12;
      at.push(Math.cos(a) * r * 1.5, 0.6 + Math.sin(a) * r, z); looks.push((0.018 + Math.random() * 0.03) * (slim ? 1.7 : 1), 1, Math.random(), Math.random()); cells.push(0, 0, 1, 1);
    }
    field.mesh.geometry.dispose(); field.mesh.geometry = new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(at, 3)).setAttribute("aLook", new THREE.Float32BufferAttribute(looks, 4)).setAttribute("aCell", new THREE.Float32BufferAttribute(cells, 4));
    bare = /gradient/.test(css.backgroundImage); // a word that is already dots has nothing behind them
    field.back.position.set((0.5 - shot.x) * w * unit, BODY / 2 + ((shot.foot - shot.tall / 2) * h - h / 2) * unit, -WALL); field.back.scale.set(w * unit, h * unit, 1);
    const from = { x: shot.x * w, y: (shot.foot - shot.tall / 2) * h }; cover = { el, from, reach: Math.hypot(Math.max(from.x, w * 1.5 - from.x), h * 0.8), soft: Math.max(w, h) * 0.6 };
    el.style.setProperty("--cell", `${step}px`); el.style.setProperty("--from", `${-(box.left % step)}px ${-(box.top % step)}px`);
    field.u.uInk.value.set(css.getPropertyValue("--dots").trim() || css.color);
  };
  const drop = (hands) => { if (typing) { hands.drop(); hands.most = ARM; hands.near = 0.66; typing = false; } };
  return {
    world, spell, work, box,
    /** How far he is turned to the stand, on top of everything else. */
    get turn() { return world.visible ? (headset.turn + work.turn + box.turn) * soft(eased) : 0; }, get lean() { return world.visible ? (work.lean + box.lean) * soft(eased) : 0; }, get shift() { return world.visible ? (work.shift + headset.shift) * soft(eased) : 0; }, get rise() { return world.visible ? box.rise * soft(eased) : 0; }, get grip() { return world.visible ? work.grip : null; },
    /** Call it when he is where he will be drawn: the headset goes along with his head. */
    /** The desk with everything on it, and the light of its screens. */
    show(v) { world.visible = v; headset.visible = v && wearing; glow.forEach((l) => { if (!v) l.userData.was = l.intensity; l.intensity = v ? l.userData.was ?? l.intensity : 0; }); },
    /** Nothing keeps him at the desk. */
    get ready() { return !headset.busy && box.put; },
    dress() { headset.visible = world.visible && wearing; if (world.visible) headset.settle(); },
    /** How far the sheet is open. The word of the page is only there until he is; from then on the letters are drawn here. say: the card with the text, which stays in front of it. */
    uncover(say, seen) {
      if (!cover) return; const { el, from, reach, soft: edge } = cover, w = innerWidth, h = innerHeight, r = part(p, ...OPEN) * (reach + edge); el.style.opacity = 0; field.back.visible = !bare && p < OPEN[1];
      field.u.uWave.value.set(from.x, from.y, r, edge); field.u.uLeave.value = part(p, ...LEAVE); field.u.uReach.value = Math.hypot(w, h) * 0.8; field.u.uView.value.set(w, h); field.u.uTall.value = h * sharp();
      const card = say.getBoundingClientRect(); field.u.uCard.value.set(card.left + card.width / 2, card.top + card.height / 2, card.width / 2, card.height / 2); field.u.uCorner.value.set(parseFloat(getComputedStyle(say).borderTopLeftRadius) || 0, seen);
    },
    /** The word on the page changed: lay the dots again as soon as it can be measured. */
    forget() { word = null; }, get blank() { return word === null; },
    get at() { return p; }, get now() { return now; },
    /** How far above him the camera is, in radians. */
    get lift() { return world.visible ? UP * glide(part(p, 0.4, 0.95)) : 0; },
    /** Where he is in the window: from the banner, over the middle while you follow him, to the desk. */
    shot(top, behind, end) {
      const out = {}, a = soft(part(p, 0.01, 0.2)), b = glide(part(p, 0.66, 0.97)), q = part(p, 0.1, 0.7), sway = Math.sin(q * Math.PI * 2) * Math.sin(q * Math.PI);
      for (const k of ["x", "foot", "tall"]) out[k] = mix(mix(top[k], behind[k], a), end[k], b);
      out.x -= 0.11 * sway; const small = 1 - 0.3 * Math.sin(Math.PI * part(p, 0.1, 0.62)); out.foot -= 0.1 * Math.sin(q * Math.PI * 2 - 0.6) * Math.sin(q * Math.PI) + (out.tall * (1 - small)) / 2; out.tall *= small; return out;
    },
    /** to: 0 at the banner, 1 at the desk. */
    update(dt, to, { on, hands, tools: at = null, leave = 0, away = 0, goes = false, walks = false, gone: unseen = false, rush = 1 }) { // leave: 0 he stays, 1 his headset is off and he can go. away: 1 the desk scrolls out, and its stars are gone before they cross the next part. goes: he leaves the tools, with his headset on; if he was still busy he hurries. walks: he is on his way. gone: he is out of sight. rush: how much faster than usual
      const back = on && !world.visible; world.visible = on; if (!on) { p = to; now = null; sat = to === 1; eased = 1; wearing = true; headset.jump(sat && !leave); box.jump(); box.visible = false; work.update(0, false); mascot.mood = {}; drop(hands); glow.forEach((l) => { l.intensity = 0; }); return; }
      if (back && unseen) box.shut(); wearing = !unseen; gone = leave > 0 || goes; const was = p; p += (to - p) * (1 - Math.exp(-dt * 8)); if (Math.abs(to - p) < 0.0004) p = to; clock += dt;
      place.visible = p > 0.01; const go = glide(part(p, ...GO)) * 0.55 + soft(part(p, ...GO)) * 0.45, round = Math.PI * glide(part(p, ...ROUND)), fast = dt ? ((go - (moved || 0)) * LONG) / Math.max(dt, 0.004) : 0; moved = go;
      road.position.z = go * LONG; world.rotation.y = round; place.updateWorldMatrix(true, false); lamps.matrix.copy(place.matrixWorld); lamps.matrixWorldNeedsUpdate = true; field.u.uGone.value = go * LONG; field.u.uPx.value = (innerHeight * sharp()) / (2 * TAN);
      field.u.uHim.value.set(0, 0.55); field.u.uShow.value = mix(bare ? 0.85 : 1, 1, part(p, 0.01, 0.12)) * (1 - part(p, 0.58, 0.66)); field.u.uClear.value.set(innerWidth > innerHeight ? 1 : 0, innerWidth > innerHeight ? 0 : 1).multiplyScalar(part(p, 0.78, 0.92)); field.u.uFar.value = 0.75 * part(p, 0.03, 0.2) * (1 - part(p, 0.8, 1)) * (1 - away);
      const busy = soft(part(p, 0.05, 0.2)) * (1 - soft(part(p, 0.6, 0.76))), q = part(p, 0.1, 0.7); sat = p > was ? sat || p > SIT : p < was ? sat && p > STAND : sat; lit *= Math.exp(-dt * 5); glow.forEach((l, i) => { l.intensity = 0.55 * part(p, 0.45, 0.7) * (1 + 0.05 * Math.sin(clock * (7 + i * 3)) + (i ? 0 : lit)); });
      wind.set(0, 0, Math.max(-2, Math.min(2.3, fast * 0.09))); if (p < was) wind.z *= 0.5;
      now = p > 0.003 && p < 0.997 ? { yaw: Math.PI * soft(part(p, ...TURN)) + round, pitch: 0.42 * busy, bank: 0.5 * Math.cos(q * Math.PI * 2) * Math.sin(q * Math.PI) * busy, over: 2.2 * busy, wind, gaze: sat ? null : ahead } : null;
      // his tools are made while nothing big moves: before he leaves, or once he is at work
      const stays = sat && !leave; headset.update(dt * (goes ? 3 * rush : 1), stays, part(p, 0.5, SIT) * (1 - leave)); box.visible = true; still = p === 0 || (sat && !headset.busy) ? still + dt : 0; if (at && still > 0.6) box.prepare(); box.update(dt * (goes ? (box.at < 2.5 ? 2 : 1) * rush : 1), Boolean(at?.on) && stays && !headset.busy && (box.busy || work.free), at ? at.near : 0, goes); work.update(dt, stays && !goes && !headset.busy && !box.busy, Boolean(at?.on) || leave > 0); if (box.busy) mascot.mood = box.mood;
      const off = goes && (walks || (!headset.busy && box.put)); eased = unseen ? 0 : clamp(eased + ((off ? -rush : 1) * dt) / 0.35);
      if ((!stays && !headset.busy) || off) { drop(hands); return; }
      typing = true; hands.most = work.long; hands.near = -0.2;
      if (box.busy) box.hold(dt, work.goal, { turn: work.turn + box.turn, lean: work.lean + box.lean, shift: work.shift }); else if (headset.busy) { if (!headset.hold(hands, keys, (now?.yaw || 0) + work.turn, now?.yaw || 0)) hands.drop(); } else { hands.hold("L", keys.L); hands.hold("R", keys.R); }
    },
    /** What he looks at at his desk. */
    get gaze() { return gone && box.put ? null : box.busy ? box.gaze : headset.busy ? headset.gaze : sat && !gone && world.visible ? work.gaze : null; },
  };
}
