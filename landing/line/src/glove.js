import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import model from "../assets/glove.glb";
import { clamp, group, mix, soft } from "./kit.js";

// A white glove that floats on its own. Every pose is its own sculpted mesh, made in scripts/glove.py. It goes from one to the next the way a cartoon does: it squashes, changes while it is small and springs back.
const MESH = { point: "Point", tap: "Point", open: "Open", fist: "Ok", ok: "Ok" }, NOD = { tap: 0.16 }, TILT = { point: -0.5, tap: -0.5, open: -0.5 }, SWAP = 0.15, TURN = 0.4, FLAT = 0.24; // NOD: how far the whole hand leans down, TILT: and how far it turns around its fingers, so that whoever looks from the front sees its knuckles. SWAP: seconds from one pose to the next, TURN: the part of them after which it is the other mesh, FLAT: how much it squashes
const LIT = "attribute vec4 color; varying float vOpen;", SHADE = `float seen = smoothstep(0.12, 1.0, vOpen), form = dot(normal, vec3(-0.34, 0.62, 0.71)) * 0.5 + 0.5, lit = dot(reflectedLight.directDiffuse + reflectedLight.indirectDiffuse, vec3(0.3, 0.59, 0.11)), edge = pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 3.0);
float day = clamp(0.82 * smoothstep(0.28, 0.98, form) + 0.18 * smoothstep(0.2, 1.0, lit), 0.0, 1.0); vec3 tone = mix(uShade, uCloth, day) * mix(uGroove, vec3(1.0), seen); reflectedLight.directDiffuse = tone * (1.0 - 0.14 * edge); reflectedLight.indirectDiffuse = vec3(0.0);`;

/** root: the wrist is its origin, it points along -z and the back of the hand looks up. tip: the end of the index finger. size: from the wrist to that tip when it points, in the scene's units. */
export async function createGlove({ reflections, size = 0.34 }) {
  const { scene } = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(model), uniforms = { uCloth: { value: new THREE.Color("#fbf6f0") }, uShade: { value: new THREE.Color("#bab0dc") }, uGroove: { value: new THREE.Color("#7468a2") } };
  const skin = new THREE.MeshPhysicalMaterial({ color: "#ffffff", roughness: 0.5, specularIntensity: 0.4, envMap: reflections, envMapIntensity: 0.18 }); skin.customProgramCacheKey = () => "glove";
  skin.onBeforeCompile = (s) => { Object.assign(s.uniforms, uniforms); s.vertexShader = s.vertexShader.replace("#include <common>", `#include <common>\n${LIT}`).replace("#include <begin_vertex>", "#include <begin_vertex>\nvOpen = color.r;"); s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nuniform vec3 uCloth, uShade, uGroove; varying float vOpen;").replace("#include <aomap_fragment>", SHADE); };
  const meshes = Object.fromEntries([...scene.children].map((m) => [m.name, m])), tips = {}; for (const [name, m] of Object.entries(meshes)) { m.material = skin; m.castShadow = true; m.receiveShadow = false; tips[name] = new THREE.Vector3(...m.userData.tip); }
  const middle = new THREE.Vector3(0, 0.6, 0), hand = group(...Object.values(meshes)), body = group(hand), tip = new THREE.Object3D(), whole = group(body, tip), root = group(whole); hand.position.copy(middle).negate(); body.position.copy(middle); whole.rotation.x = -Math.PI / 2; whole.scale.setScalar(size / tips.Point.length());
  let from = "open", to = "open", goal = 1, k = 1, time = 0, stale = true;
  const set = () => {
    const shown = MESH[k < TURN ? from : to], back = clamp((k - TURN) / (1 - TURN)), flat = MESH[from] === MESH[to] ? 0 : FLAT * (k < TURN ? soft(k / TURN) : (1 - back) ** 2 * Math.cos(back * Math.PI * 1.5)), all = soft(clamp(k)), idle = to === "open" ? all : from === "open" ? 1 - all : 0;
    for (const [name, m] of Object.entries(meshes)) m.visible = name === shown; body.scale.set(1 + flat * 0.45, 1 - flat, 1 + flat * 0.45); tip.position.lerpVectors(tips[MESH[from]], tips[MESH[to]], all);
    whole.rotation.set(-Math.PI / 2 - mix(NOD[from] ?? 0, NOD[to] ?? 0, all) + 0.035 * idle * Math.sin(time * 1.7), mix(TILT[from] ?? 0, TILT[to] ?? 0, all) + 0.045 * idle * Math.sin(time * 1.15), 0);
  };
  set();
  return {
    root, tip,
    /** The pose it goes to: point, tap, open, fist or ok. amount: how much of the way there, from where it was when you first asked for this pose, or from the pose you name in start. */
    pose(name, amount = 1, start = null) { if (name !== to || start) { const back = clamp((k - TURN) / (1 - TURN)); if (start) { from = start; k = 0; } else if (k >= TURN) { from = to; k = TURN * (1 - back) ** 2; } to = name; stale = true; } if (goal !== amount) stale = true; goal = amount; },
    /** Seconds since the last picture. With 0 it is in its pose at once. While it waits with an open hand, it sways a little. */
    update(dt) { const before = k; if (!dt || !root.visible) k = goal; else { time += dt; k += clamp(goal - k, -dt / SWAP, dt / SWAP); } if (k !== before || stale || !dt || to === "open") { stale = false; set(); } },
  };
}
