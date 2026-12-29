import * as THREE from "three";

// his body as an egg, standing upright; ends move, the middle gets thin
const MIDDLE = new THREE.Vector3(0, 0.5, 0.03), RADIUS = new THREE.Vector3(0.45, 0.5, 0.46);
const SPRING = { pull: 300, drag: 8, press: 26 }, FOLLOW = 26, MOST = 1.05, INWARD = 0.16, START = -0.85;
const GLSL = `
uniform float uPulled, uLong; uniform mat4 uToHim, uToScene; uniform vec3 uAxis, uFar, uNear, uMid;
float hold(float s) { float t = clamp((s - (${START.toFixed(2)})) / ${(1 - START).toFixed(2)}, 0.0, 1.0); return t * t * t * (t * (t * 6.0 - 15.0) + 10.0); }
vec3 rubber(vec3 p) {
  float s = dot(p - uMid, uAxis) / uLong, e = 0.02;
  float longer = 1.0 + (dot(uFar, uAxis) * (hold(s + e) - hold(s - e)) + dot(uNear, uAxis) * (hold(-s - e) - hold(e - s))) / (2.0 * e * uLong);
  vec3 off = p - uMid; off -= uAxis * dot(off, uAxis);
  return p + off * (pow(max(longer, 0.35), -0.36) - 1.0) + uFar * hold(s) + uNear * hold(-s);
}`;
const MOVED = `vec3 him = (uToHim * modelMatrix * vec4(transformed, 1.0)).xyz; vec4 pulled = uToScene * vec4(rubber(him), 1.0); mvPosition = viewMatrix * pulled; gl_Position = projectionMatrix * mvPosition;`;

/** Lets him be pulled from one or two ends like rubber. All his parts bend together, his shadow too. It costs nothing while he is not stretched. */
export function createStretch() {
  const u = { uPulled: { value: 0 }, uLong: { value: RADIUS.x }, uToHim: { value: new THREE.Matrix4() }, uToScene: { value: new THREE.Matrix4() }, uAxis: { value: new THREE.Vector3(1, 0, 0) }, uFar: { value: new THREE.Vector3() }, uNear: { value: new THREE.Vector3() }, uMid: { value: MIDDLE } };
  const ends = [u.uFar, u.uNear].map((x) => ({ at: x.value, speed: new THREE.Vector3(), goal: null })), way = new THREE.Vector3(), local = new THREE.Vector3();
  const along = (p) => local.copy(p).sub(MIDDLE).dot(u.uAxis.value) / u.uLong.value, grip = (s) => THREE.MathUtils.smootherstep(s, START, 1);
  const point = (to) => { u.uAxis.value.copy(to); u.uLong.value = 1 / Math.hypot(to.x / RADIUS.x, to.y / RADIUS.y); };
  const patch = (s, shadow) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace("#include <common>", `#include <common>${GLSL}`);
    if (shadow) { s.vertexShader = s.vertexShader.replace("#include <project_vertex>", `#include <project_vertex>\nif (uPulled > 0.0) { ${MOVED} }`); return; }
    s.vertexShader = s.vertexShader.replace("#include <project_vertex>", `#include <project_vertex>
      vec4 stretched = vec4(0.0);
      if (uPulled > 0.0) {
        ${MOVED} stretched = pulled;
        vec3 n = normalize(mat3(uToHim) * inverseTransformDirection(vNormal, viewMatrix)), a = normalize(abs(n.y) < 0.9 ? cross(n, vec3(0.0, 1.0, 0.0)) : cross(n, vec3(1.0, 0.0, 0.0))), b = cross(n, a), here = rubber(him);
        vNormal = normalize(mat3(viewMatrix) * mat3(uToScene) * cross(rubber(him + a * 0.01) - here, rubber(him + b * 0.01) - here));
      }`).replace("#include <worldpos_vertex>", `#include <worldpos_vertex>
      #if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
      if (uPulled > 0.0) worldPosition = stretched;
      #endif`);
  };
  const depth = new THREE.MeshDepthMaterial(); depth.onBeforeCompile = (s) => patch(s, true); depth.customProgramCacheKey = () => "mascot-stretch-depth";
  return {
    patch, depth,
    /** Points of him in the pulling direction, both in his own upright space: from one side of him to the other. */
    begin(from, to) {
      if (this.length > 0.12) return; // still wobbling from the last pull: keep that direction
      way.subVectors(to, from).setZ(0); if (way.lengthSq() < 1e-6) way.set(1, 0, 0);
      point(way.normalize());
    },
    /** Turns the pulling direction towards from → to, for a hand that changes its mind. k: how much of the way, from 0 to 1. */
    turn(from, to, k) { way.subVectors(to, from).setZ(0); if (way.length() > 0.02) point(way.normalize().lerp(u.uAxis.value, 1 - k).normalize()); },
    /** The pulling direction. */
    get axis() { return u.uAxis.value; },
    /** Which end a point of him belongs to: 0 or 1. */
    endOf(p) { return along(p) >= 0 ? 0 : 1; },
    /** Take the point `at` of him to `to`; null lets that end go. */
    hold(end, at, to) {
      if (!at) { ends[end].goal = null; return; }
      const goal = (ends[end].goal ??= new THREE.Vector3()), s = along(at) * (end ? -1 : 1);
      goal.subVectors(to, at).divideScalar(Math.max(grip(s), 0.4));
      const out = goal.dot(u.uAxis.value) * (end ? -1 : 1); if (out < -INWARD) goal.addScaledVector(u.uAxis.value, (end ? 1 : -1) * (out + INWARD)); // he can be pressed a little, not turned inside out
      const far = goal.length(); if (far > 0) goal.multiplyScalar((MOST * Math.tanh(far / MOST)) / far);
    },
    drop() { ends.forEach((e) => { e.goal = null; }); },
    get held() { return ends.some((e) => e.goal); },
    /** How much longer he is than normal, in parts of his width. */
    get length() { return (Math.abs(ends[0].at.dot(u.uAxis.value)) + Math.abs(ends[1].at.dot(u.uAxis.value))) / (2 * RADIUS.x); },
    update(dt, trunk) {
      const steps = Math.max(1, Math.round(dt * 240)), h = dt / steps; let busy = 0;
      for (const e of ends) {
        if (e.goal) { way.copy(e.at); e.at.lerp(e.goal, 1 - Math.exp(-dt * FOLLOW)); if (dt > 0) e.speed.subVectors(e.at, way).divideScalar(dt).clampLength(0, 4); }
        else for (let i = 0; i < steps; i++) { const back = e.at.dot(u.uAxis.value) * (e === ends[0] ? 1 : -1); if (back < 0) e.speed.addScaledVector(u.uAxis.value, (e === ends[0] ? -1 : 1) * back * SPRING.pull * SPRING.press * h); /* rubber is stiffer when it is pressed than when it is pulled */ e.speed.addScaledVector(e.at, -SPRING.pull * h).multiplyScalar(Math.exp(-SPRING.drag * h)); e.at.addScaledVector(e.speed, h); }
        const back = e.at.dot(u.uAxis.value) * (e === ends[0] ? 1 : -1); if (back < -INWARD) e.at.addScaledVector(u.uAxis.value, (e === ends[0] ? -1 : 1) * (back + INWARD));
        busy = Math.max(busy, e.at.length() + e.speed.length() * 0.02);
      }
      if (busy < 0.0006 && !this.held) { ends.forEach((e) => { e.at.set(0, 0, 0); e.speed.set(0, 0, 0); }); u.uPulled.value = 0; return; }
      u.uPulled.value = 1; u.uToScene.value.copy(trunk); u.uToHim.value.copy(trunk).invert();
    },
    dispose() { depth.dispose(); },
  };
}
