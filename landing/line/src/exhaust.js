import * as THREE from "three";
import { V, clamp, mix, part, soft } from "./kit.js";

const SUN = V(-2.4, 4.7, 3.6).normalize(), PAD = 0.5, TURN = 2.39996, TALL = 1.6, SIDE = 0.62, LOOKS = {
  light: { lit: "#fffdf0", shade: "#cfd28c", warm: "#ffb340", edge: "#ff5a1f", haze: 0.42 },
  dark: { lit: "#c9d5ff", shade: "#39457f", warm: "#ff8a35", edge: "#f0401c", haze: 0.1 },
};

/** Two noises that repeat, in one small block: round billows in red, soft waves in green. */
const createNoise = (rand) => {
  const N = 32, data = new Uint8Array(N ** 3 * 2), wrap = (v, n) => ((v % n) + n) % n, table = (n) => Array.from({ length: n ** 3 }, () => rand());
  const spots = Array.from({ length: 64 }, () => [rand(), rand(), rand()]), waves = [[4, table(4)], [8, table(8)]];
  const wave = ([n, t], x, y, z) => { const at = [x, y, z].map((v) => (v / N) * n), low = at.map(Math.floor), k = at.map((v, i) => soft(v - low[i])); let sum = 0; for (let c = 0; c < 8; c++) { const o = [c & 1, (c >> 1) & 1, c >> 2], w = o.reduce((s, b, i) => s * (b ? k[i] : 1 - k[i]), 1); sum += w * t[wrap(low[0] + o[0], n) + n * (wrap(low[1] + o[1], n) + n * wrap(low[2] + o[2], n))]; } return sum; };
  for (let z = 0, i = 0; z < N; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const px = x / 8, py = y / 8, pz = z / 8, cx = Math.floor(px), cy = Math.floor(py), cz = Math.floor(pz); let near = 9;
    for (let c = 0; c < 27; c++) { const gx = cx + (c % 3) - 1, gy = cy + (Math.floor(c / 3) % 3) - 1, gz = cz + Math.floor(c / 9) - 1, s = spots[wrap(gx, 4) + 4 * (wrap(gy, 4) + 4 * wrap(gz, 4))]; near = Math.min(near, (gx + s[0] - px) ** 2 + (gy + s[1] - py) ** 2 + (gz + s[2] - pz) ** 2); }
    data[i++] = 255 * clamp(1 - near * 0.95); data[i++] = 255 * (0.66 * wave(waves[0], x, y, z) + 0.34 * wave(waves[1], x, y, z));
  }
  const map = new THREE.Data3DTexture(data, N, N, N); map.format = THREE.RGFormat; map.minFilter = map.magFilter = THREE.LinearFilter; map.wrapS = map.wrapT = map.wrapR = THREE.RepeatWrapping; map.unpackAlignment = 1; map.needsUpdate = true; return map;
};

const RAMP = `vec3 burn(float k) { vec3 c = mix(uEdge, vec3(1.0, 0.25, 0.012), smoothstep(0.0, 0.3, k)); c = mix(c, vec3(1.0, 0.62, 0.04), smoothstep(0.22, 0.56, k)); return mix(c, vec3(1.0, 0.95, 0.74), smoothstep(0.62, 1.0, k)); }`;
const OUT = `#include <colorspace_fragment>
  gl_FragColor.rgb *= gl_FragColor.a;`;

const SMOKE = [`attribute vec4 aAt, aLook, aRoll; uniform vec3 uRight, uUp, uBack; varying vec2 vP; varying vec3 vAt; varying vec4 vLook; varying mat3 vRoll;
  vec3 turn(vec3 v) { float c = cos(aRoll.w), s = sin(aRoll.w); return v * c + cross(aRoll.xyz, v) * s + aRoll.xyz * dot(aRoll.xyz, v) * (1.0 - c); }
  void main() {
    vP = position.xy * 2.1; vLook = vec4(aLook.xyz, aAt.w); vRoll = mat3(turn(uRight), turn(uUp), turn(uBack)); vAt = aAt.xyz + (uRight * vP.x + uUp * vP.y) * aAt.w;
    gl_Position = projectionMatrix * viewMatrix * vec4(vAt, 1.0); vec4 front = projectionMatrix * viewMatrix * vec4(vAt + uBack * aAt.w * 0.45, 1.0); gl_Position.z = front.z / front.w * gl_Position.w;
  }`, `uniform sampler3D uNoise; uniform vec3 uBack, uRight, uUp, uSun, uKey, uSpot, uLit, uShade, uWarm, uNozzle, uAxis; uniform vec4 uFire; uniform float uGround, uSize, uReach; varying vec2 vP; varying vec3 vAt; varying vec4 vLook; varying mat3 vRoll;
  float billow(vec3 p) { return texture(uNoise, p).r * 0.74 + texture(uNoise, p * 2.1 + 0.31).r * 0.26; }
  void main() {
    float r = length(vP), wear = vLook.z, size = vLook.w; if (r > 1.04) discard;
    vec3 q = vec3(vP, sqrt(max(0.0, 1.04 - r * r))), p = vRoll * q * 0.23 + vLook.y; float h = billow(p), most = 1.04 - mix(0.5, 1.25, wear) * (1.0 - h), body = (most - r) / mix(0.2, 0.7, max(wear * 0.86, 1.0 - vLook.x)); if (body <= 0.0) discard;
    vec3 at = vAt + uBack * q.z * size; float thick = clamp(body, 0.0, 1.0); thick *= thick * (3.0 - 2.0 * thick);
    thick *= smoothstep(-0.1, 0.75, (at.y - uGround) / size);
    vec3 o = at - uNozzle - uAxis * 0.62 * uSize; float a = dot(o, uAxis), b = dot(uBack, uAxis); vec3 e = ((o - uAxis * a) / 0.31 + uAxis * a / 0.8) / uSize, d = -((uBack - uAxis * b) / 0.31 + uAxis * b / 0.8) / uSize;
    float A = dot(d, d), B = dot(e, d), C = dot(e, e) - 1.0, D = B * B - A * C; if (D > 0.0) { float far = (-B + sqrt(D)) / A; if (far > 0.0) thick *= smoothstep(0.0, size * 0.9, (-B - sqrt(D)) / A); }
    vec3 out_ = normalize(at - vec3(uSpot.x, uGround - 0.12 * uReach, uSpot.z)); float relief = h - billow(p + vRoll * uSun * 0.055), light = 0.3 + 0.34 * dot(normalize(q), uSun) + 0.26 * dot(out_, uKey) + relief * 2.0 - 0.3 * (1.0 - h); light *= mix(0.5, 1.0, smoothstep(0.0, 0.32 * uReach, at.y - uGround));
    vec3 to = uFire.xyz - at; float far2 = length(to) / uReach, fire = uFire.w * exp(-far2 * far2 * 3.2) * (0.78 + 0.22 * dot(to / max(0.001, length(to)), uRight * q.x + uUp * q.y + uBack * q.z) + relief * 1.4) * mix(1.35, 0.8, smoothstep(0.0, 0.4 * uReach, at.y - uGround));
    vec3 c = mix(uShade, uLit, smoothstep(0.05, 0.95, light)); c = mix(c, uLit, 0.35 * wear); c = mix(c, c * vec3(1.3, 0.62, 0.16) + uWarm * 0.34, smoothstep(0.02, 0.42, fire)); c = mix(c, uWarm * 1.05, 0.9 * smoothstep(0.26, 0.8, fire)); c = mix(c, vec3(1.0, 0.78, 0.3), 0.85 * smoothstep(0.62, 1.15, fire)); thick *= 1.0 - 0.7 * uFire.w * exp(-far2 * far2 * 14.0);
    gl_FragColor = vec4(c, clamp(thick * vLook.x, 0.0, 1.0));
    #include <tonemapping_fragment>
    ${OUT}
  }`];

const FLAME = [`uniform vec3 uNozzle, uAxis, uSide; uniform float uSize; varying vec2 vP; varying float vY;
  void main() { vP = vec2(position.x * ${(SIDE * 2).toFixed(2)}, mix(-0.3, ${TALL}, 0.5 - position.y)); vec3 at = uNozzle + (uSide * vP.x - uAxis * vP.y) * uSize; vY = at.y; gl_Position = projectionMatrix * viewMatrix * vec4(at, 1.0); }`,
`uniform sampler3D uNoise; uniform vec3 uEdge; uniform float uTime, uPower, uLong, uClear, uGround, uSize, uHaze, uDark; varying vec2 vP; varying float vY; ${RAMP}
  void main() {
    float x = vP.x, y = vP.y, hit = 1.0 - smoothstep(0.0, 0.2, uClear - y); float slow = texture(uNoise, vec3(x * 0.9, y * 0.75 - uTime * 1.9, uTime * 0.21)).g - 0.5, quick = texture(uNoise, vec3(x * 2.6 + 0.3, y * 1.7 - uTime * 3.3, 0.5 + uTime * 0.37)).g - 0.5;
    float down = max(0.0, y) / uLong, loose = smoothstep(0.02, 0.7, down); x += slow * 0.2 * loose; float t = down * (1.0 + (slow * 1.3 + quick * 1.5) * loose);
    float wide = 0.105 * mix(1.0, 1.42, smoothstep(0.0, 0.26, t)) * pow(max(0.0, 1.0 - t), 0.62) * (1.0 + (quick * 2.4 + slow * 0.8) * loose) + 0.2 * hit * hit * step(t, 1.0);
    float in_ = (wide - abs(x)) / 0.105, body = smoothstep(0.0, mix(0.3, 0.5, loose), in_) * smoothstep(-0.03, 0.0, y), k = clamp(in_ * 0.98 * (1.22 - t * 0.9) + 0.16 * cos(t * 24.0) * exp(-t * 5.0) + (quick * 0.9 + slow * 0.5) * loose, 0.0, 1.0);
    vec3 c = burn(k); float cool = (1.0 - smoothstep(0.03, 0.22, t)) * (1.0 - smoothstep(0.2, 0.8, in_)); c = mix(c, vec3(0.05, 0.3, 1.0), cool * mix(0.5, 0.9, uDark));
    float away = length(vec2(vP.x, max(0.0, abs(y - uLong * 0.36) - uLong * 0.34))) / 0.42, halo = uPower * uHaze * pow(max(0.0, 1.0 - away), 2.2), land = smoothstep(0.0, 0.05 * uSize, vY - uGround);
    float solid = body * mix(0.96, 0.72, smoothstep(0.5, 1.0, t)) * smoothstep(0.0, 0.12, uPower) * land; halo *= land * (1.0 - solid);
    gl_FragColor = vec4(c, 1.0);
    #include <colorspace_fragment>
    gl_FragColor = vec4(gl_FragColor.rgb * solid + mix(vec3(1.0, 0.86, 0.3), vec3(1.0, 0.46, 0.14), uDark) * halo, solid + halo * mix(1.0, 0.25, uDark));
  }`];

const POOL = [`uniform vec3 uSpot; uniform float uWide; varying vec2 vP;
  void main() { vP = position.xy * 2.0; vec4 at = viewMatrix * vec4(uSpot + vec3(vP.x, 0.0, vP.y) * uWide, 1.0); gl_Position = projectionMatrix * at; at.z += 0.12; vec4 near = projectionMatrix * at; gl_Position.z = near.z / near.w * gl_Position.w; }`,
`uniform sampler3D uNoise; uniform vec3 uEdge; uniform float uTime, uHeat, uWash; varying vec2 vP; ${RAMP}
  void main() {
    float r = length(vP); if (r > 1.0) discard; vec2 way = vP / max(r, 0.001); float n = texture(uNoise, vec3(way * 0.62 + 0.5, r * 1.1 - uTime * 1.7)).g * 0.7 + texture(uNoise, vec3(way * 1.4 + 0.2, r * 2.1 - uTime * 2.9)).g * 0.3;
    float k = uWash * (1.02 - r * 1.75 + (n - 0.5) * 1.3 * smoothstep(0.1, 0.5, r)), body = smoothstep(0.02, 0.3, k), glow = uHeat * pow(1.0 - r, 1.6) * (0.8 + 0.4 * n);
    gl_FragColor = vec4(burn(clamp(k * 1.25, 0.0, 1.0)), 1.0);
    #include <colorspace_fragment>
    gl_FragColor = vec4(gl_FragColor.rgb * body + vec3(1.0, 0.5, 0.13) * glow * 0.62 * (1.0 - body), body + glow * 0.34 * (1.0 - body));
  }`];

const SPARKS = [`attribute vec4 aAt; attribute vec3 aWay; varying vec2 vP; varying float vHot;
  void main() { vec4 at = viewMatrix * vec4(aAt.xyz, 1.0); vec2 way = (viewMatrix * vec4(aWay, 0.0)).xy; float fast = length(way); way = fast > 0.001 ? way / fast : vec2(0.0, 1.0); float thin = aAt.w > 0.0 ? 0.0075 * (0.4 + 0.6 * aAt.w) : 0.0; vP = position.xy * 2.0; vHot = aAt.w; at.xy += (vec2(way.y, -way.x) * vP.x + way * vP.y * (1.0 + min(5.0, fast * 2.2))) * thin; gl_Position = projectionMatrix * at; }`,
`varying vec2 vP; varying float vHot; void main() { float body = smoothstep(1.0, 0.45, length(vP)) * smoothstep(0.0, 0.25, vHot); gl_FragColor = vec4(mix(vec3(1.0, 0.2, 0.01), vec3(1.0, 0.8, 0.3), vHot * smoothstep(0.9, 0.1, length(vP))), body);
    ${OUT}
  }`];

/** The rocket's fire and smoke. Every frame: move root to the nozzle, with the rocket's turn and size, then set(), then update().
 * calm: one still picture. slim: phones, fewer puffs and no lamp.
 * power: 0 to 1. lift: how far the nozzle is over the pad. ground: the height of the pad in the world. dark: the page is dark. */
export function createExhaust({ calm = false, slim = false } = {}) {
  const PUFFS = slim ? 70 : 120, SPARK = slim ? 16 : 28, RATE = slim ? 0.62 : 1, BASE = slim ? 0.84 : 1; let seed = 1; const rand = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }, noise = createNoise(rand);
  const share = { uNoise: { value: noise }, uTime: { value: 0 }, uNozzle: { value: V() }, uAxis: { value: V(0, 1, 0) }, uSize: { value: 1 }, uGround: { value: 0 }, uEdge: { value: new THREE.Color() } };
  const own = { uRight: V(), uUp: V(), uBack: V(), uSun: V(), uKey: SUN, uLit: new THREE.Color(), uShade: new THREE.Color(), uWarm: new THREE.Color(), uFire: new THREE.Vector4(), uReach: BASE, uSide: V(), uPower: 0, uLong: 1, uClear: 0, uHaze: 0, uDark: 0, uSpot: V(), uWide: 1, uHeat: 0, uWash: 0 }, u = { ...share, ...Object.fromEntries(Object.entries(own).map(([k, value]) => [k, { value }])) };
  const root = new THREE.Group(), card = new THREE.PlaneGeometry(1, 1), cards = (rows, many) => { const g = new THREE.InstancedBufferGeometry(); g.index = card.index; g.setAttribute("position", card.attributes.position); for (const [name, n] of rows) g.setAttribute(name, new THREE.InstancedBufferAttribute(new Float32Array(many * n), n).setUsage(THREE.DynamicDrawUsage)); g.instanceCount = 0; return g; };
  const layer = (geometry, [vertexShader, fragmentShader], order) => { const m = new THREE.Mesh(geometry, new THREE.ShaderMaterial({ uniforms: u, vertexShader, fragmentShader, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor })); m.frustumCulled = false; m.renderOrder = order; m.matrixAutoUpdate = false; m.userData.new = true; m.onAfterRender = () => { m.userData.new = false; }; root.add(m); return m; };
  const row = [["aAt", 4], ["aLook", 4], ["aRoll", 4]], pool = layer(card, POOL, 3), behind = layer(cards(row, PUFFS), SMOKE, 4), flame = layer(card, FLAME, 5), before = layer(cards(row, PUFFS), SMOKE, 6), sparks = layer(cards([["aAt", 4], ["aWay", 3]], SPARK), SPARKS, 7); before.material = behind.material; const layers = [pool, behind, flame, before, sparks];
  const lamp = slim ? null : new THREE.PointLight("#ff9a3c", 0, 2.4, 1.6); if (lamp) root.add(lamp);

  const state = { power: 0, lift: 0, ground: 0, dark: false }, puffs = Array.from({ length: PUFFS }, () => ({ age: 9, life: 0, from: V(), way: V(), at: V() })), bits = Array.from({ length: SPARK }, () => ({ age: 9, life: 0, from: V(), way: V() })), was = V(), spot = V(), eye = V(), turn = new THREE.Quaternion(), big = V();
  let time = 0, burning = 0, next = 0, nextBit = 0, owed = [0, 0, 0], fresh = true, looks = null, order = [];
  const clear = () => { seed = 7; for (const p of [...puffs, ...bits]) p.age = 9, p.life = 0; owed = [0, 0, 0]; next = nextBit = burning = time = 0; fresh = true; };

  const puff = (rolls, from, age, size, axis, fast = 0) => {
    let p = puffs[0]; for (const o of puffs) if (o.age * p.life > p.age * o.life || !o.life) p = o; next++; const a = next * TURN + rand() * 0.7, out = 0.55 + 0.45 * rand(); Object.assign(p, { age, rolls, seed: rand() * 7, spin: rand() * 6 });
    if (rolls) { p.from.set(from.x, state.ground, from.z); p.way.set(Math.cos(a) * out * 0.78 * BASE, 0.1 + 0.16 * rand(), Math.sin(a) * out * 0.72 * BASE); p.life = (slim ? 2.2 : 2.6) + 1.5 * rand(); p.size = (0.17 + 0.11 * rand()) * BASE * (slim ? 1.14 : 1); }
    else { p.from.copy(from).addScaledVector(axis, -0.42 * size); p.way.set(Math.cos(a) * 0.07, -0.34 - 0.16 * rand(), Math.sin(a) * 0.07).multiplyScalar(size); p.life = 0.9 + 0.7 * rand(); p.size = (0.105 + 0.05 * rand()) * size * (slim ? 1.14 : 1) * (1 + 0.55 * fast); }
  };
  const spark = (from, age, size) => { const p = bits[nextBit = (nextBit + 1) % SPARK], a = rand() * 6.283, fast = 0.9 + 1.3 * rand(); p.age = age; p.life = 0.35 + 0.4 * rand(); p.from.set(from.x, Math.max(from.y - 0.05 * size, state.ground + 0.03), from.z); p.way.set(Math.cos(a) * fast, 0.5 + 1.3 * rand(), Math.sin(a) * fast).multiplyScalar(size); };
  /** Where a puff is and how it looks, from its age alone. */
  const place = (p) => {
    const { age, at, size } = p, k = age / p.life; if (p.rolls) { const gone = 1 - Math.exp(-2.7 * age), grown = 0.42 + 0.58 * (1 - Math.exp(-4 * age)) + 0.16 * age; p.wide = size * grown; at.copy(p.from).addScaledVector(p.way, gone + 0.05 * age).setY(state.ground + p.wide * 0.5 + p.way.y * age * age * 0.42); p.roll = (gone * 0.75) / Math.max(0.1, size) * 0.42; }
    else { const gone = (1 - Math.exp(-2.2 * age)) / 2.2; p.wide = size * (0.5 + 1.1 * (1 - Math.exp(-2.4 * age))); at.copy(p.from).addScaledVector(p.way, gone * 2.2); at.x += 0.05 * size * 6 * age * age * Math.sin(p.seed * 5); at.y = Math.max(at.y, state.ground + p.wide * 0.55); p.roll = age * 0.9; }
    p.wear = clamp(k * 1.05 - 0.05); p.solid = soft(part(age, 0, p.rolls ? 0.09 : 0.24)) * (1 - soft(part(k, 0.42, 1))) * (p.rolls ? 1 : 0.85);
  };
  const still = (from, size, axis) => { clear(); const many = slim ? 20 : 30; for (let i = 0; i < many; i++) puff(true, from, 0.12 + 0.95 * (i / many), size, axis); const tall = Math.floor(clamp(state.lift / 0.07, 0, 12)); for (let i = 0; i < tall; i++) { spot.copy(from).addScaledVector(axis, -state.lift * 0.9 * (i / tall)); puff(false, spot, 0.12 + 0.6 * (i / tall), mix(size, BASE, 0.5 * i / tall), axis); } time = 0.63; burning = 1; };
  const write = (mesh, list) => { const { aAt, aLook, aRoll } = mesh.geometry.attributes; list.forEach((p, i) => { aAt.setXYZW(i, p.at.x, p.at.y, p.at.z, p.wide); aLook.setXYZW(i, p.solid, p.seed, p.wear, 0); const flat = Math.hypot(p.way.x, p.way.z) || 1; aRoll.setXYZW(i, p.way.z / flat, 0, -p.way.x / flat, p.rolls ? -p.roll : p.roll + p.spin); }); mesh.geometry.instanceCount = list.length; for (const a of [aAt, aLook, aRoll]) { a.clearUpdateRanges(); a.addUpdateRange(0, list.length * 4); a.needsUpdate = true; } };
  clear();

  const paint = (dark) => { if (looks === dark) return; looks = dark; const c = LOOKS[dark ? "dark" : "light"]; u.uLit.value.set(c.lit); u.uShade.value.set(c.shade); u.uWarm.value.set(c.warm); u.uEdge.value.set(c.edge); u.uHaze.value = c.haze; u.uDark.value = dark ? 1 : 0; };
  return {
    root,
    set({ power = 0, lift = 0, ground = 0, dark = false }) { state.power = clamp(power); state.lift = Math.max(0, lift); state.ground = ground; state.dark = dark; },
    update(dt, camera) {
      const { power, lift, ground, dark } = state, on = power > 0.003; if (!on && lift < 0.05 && !fresh) clear();
      if (!on && fresh) { for (const m of layers) { m.visible = m.userData.new; if (m.geometry.isInstancedBufferGeometry) m.geometry.instanceCount = 1; } u.uSize.value = u.uWide.value = 0; if (lamp) lamp.intensity = 0; if (camera) paint(dark); return; }
      root.updateWorldMatrix(true, false); root.matrixWorld.decompose(eye, turn, big); const nozzle = u.uNozzle.value.copy(eye), axis = u.uAxis.value.set(0, 1, 0).applyQuaternion(turn), size = big.y || 1; paint(dark);
      if (calm) { dt = 0; if (on) still(nozzle, size, axis); } if (fresh) was.copy(nozzle); fresh = false; time += dt; burning = on ? burning + dt : 0;
      for (const p of puffs) p.age += dt; for (const p of bits) p.age += dt;
      if (on && dt > 0) {
        const near = 1 - part(lift / BASE, 0.3, 0.85), high = part(lift / BASE, 0.06, 0.3), far = was.distanceTo(nozzle), fast = clamp(far / dt / 2.5), rates = [46 * RATE * near * power, (15 * RATE + far / dt / (slim ? 0.095 : 0.07)) * high * power, burning < 0.45 ? 60 * RATE * power : 7 * RATE * near * power];
        rates.forEach((rate, i) => { owed[i] = Math.min(owed[i] + rate * dt, [PUFFS, PUFFS, SPARK][i]); const many = Math.floor(owed[i]); owed[i] -= many; for (let n = 0; n < many; n++) { const k = (n + 1) / many; spot.lerpVectors(was, nozzle, k); if (i === 2) spark(spot, (1 - k) * dt, size); else puff(i === 0, spot, (1 - k) * dt, size, axis, fast); } });
      }
      was.copy(nozzle); order = puffs.filter((p) => p.age < p.life); const live = bits.filter((p) => p.age < p.life);

      const [ax, ay, az] = [u.uRight.value, u.uUp.value, u.uBack.value]; camera.updateWorldMatrix(true, false); camera.matrixWorld.extractBasis(ax, ay, az); u.uSun.value.set(SUN.dot(ax), SUN.dot(ay), SUN.dot(az)); eye.setFromMatrixPosition(camera.matrixWorld);
      for (const p of order) { place(p); p.deep = p.at.dot(az); } order.sort((a, b) => a.deep - b.deep); const middle = nozzle.dot(az); write(behind, order.filter((p) => p.deep < middle)); write(before, order.filter((p) => p.deep >= middle));
      { const { aAt, aWay } = sparks.geometry.attributes; live.forEach((p, i) => { const s = (1 - Math.exp(-2.6 * p.age)) / 2.6, drag = Math.exp(-2.6 * p.age); aAt.setXYZW(i, p.from.x + p.way.x * s, Math.max(ground + 0.01, p.from.y + p.way.y * s - 1.9 * p.age * p.age), p.from.z + p.way.z * s, 1 - p.age / p.life); aWay.setXYZ(i, p.way.x * drag, p.way.y * drag - 3.8 * p.age, p.way.z * drag); }); sparks.geometry.instanceCount = live.length; aAt.needsUpdate = aWay.needsUpdate = true; }

      const flick = 1 + 0.07 * Math.sin(time * 41) + 0.05 * Math.sin(time * 67 + 1), kick = calm ? 0 : Math.exp(-burning * 5) * 0.5, near = Math.exp(-lift * 3.4 / BASE); u.uTime.value = time; u.uSize.value = size; u.uGround.value = ground;
      u.uSide.value.crossVectors(axis, spot.copy(eye).sub(nozzle)).normalize(); u.uPower.value = power * flick; u.uLong.value = mix(0.2, 0.86, power) * (flick + kick); u.uClear.value = lift / size;
      const low = Math.max(ground + 0.05, nozzle.y - 0.24 * size); u.uFire.value.set(nozzle.x - axis.x * 0.24 * size, low, nozzle.z - axis.z * 0.24 * size, on ? power * flick : 0); u.uReach.value = mix(size, BASE, near);
      u.uSpot.value.set(nozzle.x, ground + 0.004, nozzle.z); u.uWide.value = PAD * BASE; u.uHeat.value = power * near * flick; u.uWash.value = power * clamp(1.25 - lift / (0.5 * BASE));
      flame.visible = on; pool.visible = on && near > 0.02; behind.visible = behind.geometry.instanceCount > 0; before.visible = before.geometry.instanceCount > 0; sparks.visible = live.length > 0;
      if (lamp) { lamp.intensity = 1.5 * power * flick * mix(0.4, 1, near); lamp.position.set(0, (low - nozzle.y + 0.08) / size, 0); }
    },
  };
}
