import * as THREE from "three";

/** Darkens the side of a skin that looks inward, so the empty coat reads as hollow, and lights it as one smooth bowl.
 *  amount: 0 off, 1 full; middle and span: the centre and half size of the body;
 *  the last pair: how squarely a spot must look inward to be smoothed (not at all .. fully). */
export function shadeInside(shader, amount, middle, span, [from, to]) {
  Object.assign(shader.uniforms, { uHollow: amount, uMiddle: { value: middle }, uSpan: { value: span } });
  shader.vertexShader = shader.vertexShader
    .replace("#include <common>", "#include <common>\nuniform vec3 uMiddle, uSpan; uniform float uHollow; varying float vInward, vHigh;")
    .replace("#include <beginnormal_vertex>", `#include <beginnormal_vertex>
      vInward = -1.0; vHigh = 0.0;
      if (uHollow > 0.0) {
      vec3 bowl = normalize((position - uMiddle) / (uSpan * uSpan));
      vInward = max(-dot(normalize(normal), bowl), 2.0 * smoothstep(0.0, 0.3, (uMiddle.z - position.z) / uSpan.z) * smoothstep(0.0, 0.12, normal.z) - 1.0);
      vHigh = (position.y - uMiddle.y) / uSpan.y;
      objectNormal = normalize(mix(objectNormal, -bowl, smoothstep(${from.toFixed(2)}, ${to.toFixed(2)}, vInward) * uHollow));
      }`);
  shader.fragmentShader = shader.fragmentShader
    .replace("#include <common>", "#include <common>\nuniform float uHollow; varying float vInward, vHigh;")
    .replace("#include <roughnessmap_fragment>", `#include <roughnessmap_fragment>
      float inside = smoothstep(${(from - 0.4).toFixed(2)}, ${(to - 0.15).toFixed(2)}, vInward) * uHollow;
      diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.5, 0.075, 0.001), vec3(0.22, 0.022, 0.0005), smoothstep(-0.5, 0.8, vHigh)), inside);
      roughnessFactor = mix(roughnessFactor, 0.75, inside);`)
    .replace("#include <lights_physical_fragment>", "#include <lights_physical_fragment>\nmaterial.clearcoat *= 1.0 - inside;");
}

/** Lets the screen start as the module of the model sheet (a soft dark shell around a glossy face plate) and grow into its own
 *  shape. round: 1 module, 0 screen. bulge: how far the middle of the glass is pushed out. */
export function roundOff(shader, round, bulge, box) {
  const size = box.max.clone().sub(box.min), middle = box.min.clone().add(box.max).multiplyScalar(0.5);
  middle.y = box.min.y + size.y * 0.6;
  Object.assign(shader.uniforms, { uRound: round, uBulge: bulge, uBall: { value: size.multiplyScalar(0.5).multiply({ x: 0.78, y: 0.66, z: 0.95 }) }, uCore: { value: middle } });
  shader.vertexShader = shader.vertexShader
    .replace("#include <common>", "#include <common>\nuniform float uRound, uBulge; uniform vec3 uBall, uCore; varying vec3 vModule;")
    .replace("#include <beginnormal_vertex>", `#include <beginnormal_vertex>
      vec3 way = (position - uCore) / uBall;
      vec3 half3 = uBall * vec3(1.0, way.y < 0.0 ? 0.88 : 1.0, 1.0), bend = pow(abs(way), vec3(2.5));
      vModule = way / pow(bend.x + bend.y + bend.z, 0.4);
      float push = 0.0;
      if (uRound > 0.0 || uBulge != 0.0) {
      objectNormal = normalize(mix(objectNormal, normalize(sign(way) * pow(abs(vModule), vec3(1.5)) / half3), uRound));
      push = uBulge * exp(-2.0 * dot(way.xy, way.xy)) * smoothstep(0.0, 0.5, way.z);
      objectNormal = normalize(objectNormal + vec3(4.0 * push * way.xy / uBall.xy, 0.0));
      }`)
    .replace("#include <begin_vertex>", "#include <begin_vertex>\nif (uRound > 0.0 || uBulge != 0.0) { transformed = mix(transformed, uCore + vModule * half3, uRound); transformed.z += push; }");
  shader.fragmentShader = shader.fragmentShader
    .replace("#include <common>", "#include <common>\nuniform float uRound; varying vec3 vModule;")
    .replace("#include <roughnessmap_fragment>", `#include <roughnessmap_fragment>
      vec2 flat2 = pow(abs(vModule.xy), vec2(2.5));
      float across = pow(flat2.x + flat2.y, 0.4), plate = (vModule.z < 0.0 ? 2.0 - across : across) - (0.87 + 1.33 * pow(1.0 - uRound, 2.2)), fine = fwidth(plate); // the plate stretches until the shell is under the coat
      float shell = smoothstep(-fine, fine, plate), lip = shell * (1.0 - smoothstep(0.035, 0.05, plate)), seam = shell * (1.0 - smoothstep(0.012, 0.02, plate));
      diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.028, 0.028, 0.031), vec3(0.09, 0.09, 0.1), lip), shell) * (1.0 - seam);
      roughnessFactor = mix(roughnessFactor, 0.42, shell);`)
    .replace("#include <lights_physical_fragment>", "#include <lights_physical_fragment>\nmaterial.clearcoat *= 1.0 - shell;");
}

/** His coat is hollow and his screen is a module that sits in it. Everything here starts at his normal look.
 *  hollow: 0..1 the smooth dark inside (null: on whenever the screen is not in place); module: 0 his screen, 1 the loose module;
 *  size: 0..1 of the screen; light: 0..1 of the face; bulge: how far the glass is pushed out; plump: how much fatter the coat is. */
export function createShell(root) {
  const find = (n) => { let hit; root.traverse((o) => { if (o.isMesh && o.name.includes(n)) hit = o; }); return hit; };
  const coat = find("Hoodie"), glass = find("Screen"), core = root.getObjectByName("Head_Core"), seat = core.position.clone(), full = core.scale.clone();
  coat.geometry.computeBoundingBox(); glass.geometry.computeBoundingBox(); root.updateMatrixWorld(true);
  const box = coat.geometry.boundingBox, middle = box.min.clone().lerp(box.max, 0.5), span = box.max.clone().sub(box.min).multiplyScalar(0.5);
  middle.z += span.z * 0.12; span.z *= 0.88; // leaves his tail out
  const inward = new THREE.Vector3(0, 0, -0.2).applyQuaternion(core.parent.getWorldQuaternion(new THREE.Quaternion()).invert());
  const u = { hollow: { value: 0 }, module: { value: 0 }, light: { value: 1 }, bulge: { value: 0 }, plump: { value: 0 } };
  let size = 1, hollow = null, moved = false;
  const fit = () => { u.hollow.value = hollow ?? (size < 1 || u.module.value > 0 ? 1 : 0); };
  const api = {
    get hollow() { return u.hollow.value; }, set hollow(v) { hollow = v; fit(); },
    get module() { return u.module.value; }, set module(v) { u.module.value = v; fit(); },
    get size() { return size; }, set size(v) { size = v; fit(); },
  };
  for (const k of ["light", "bulge", "plump"]) Object.defineProperty(api, k, { get: () => u[k].value, set: (v) => { u[k].value = v; } });
  return {
    api,
    coat(s) {
      shadeInside(s, u.hollow, middle, span, [0, 0.3]); s.uniforms.uPlump = u.plump;
      s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nuniform float uPlump;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nif (uPlump != 0.0) transformed += normal * uPlump * (1.0 - smoothstep(-0.2, 0.2, vInward));");
    },
    glass(s) {
      roundOff(s, u.module, u.bulge, glass.geometry.boundingBox); s.uniforms.uPower = u.light;
      s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nuniform float uPower;").replace("= faceLight();", "= faceLight() * uPower;");
    },
    update() {
      if (size === 1 && !moved) return;
      moved = size !== 1; core.scale.copy(full).multiplyScalar(Math.max(size, 0.001)); core.position.copy(seat).addScaledVector(inward, 1 - size); glass.visible = size > 0;
    },
  };
}
