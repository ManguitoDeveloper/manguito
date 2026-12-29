import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import model from "../assets/machines.glb";

// The machines and the furniture of the line, modelled in Blender (scripts/machines). Everything painted, plastic or metal shares one material that looks its tone up in a small picture; the wood is the other one.
/** Every tone: colour, roughness, metalness, clearcoat. The order is the one of TONES in scripts/machines/shapes.py. */
const TONES = { black: ["#282c36", 0.6, 0, 0.14], graphite: ["#434955", 0.45, 0, 0.3], steel: ["#aeb5bf", 0.4, 0.94, 0], rubber: ["#1d1e22", 0.88, 0, 0], enamel: ["#dddfe3", 0.3, 0, 0.6], palm: ["#0b6b45", 0.36, 0, 0.5], mango: ["#f56f0b", 0.34, 0, 0.5], sun: ["#ffd91f", 0.38, 0, 0.4], dark: ["#0c0d10", 0.7, 0, 0], paper: ["#f4eddc", 0.85, 0, 0], print: ["#2b5bbd", 0.7, 0, 0], zinc: ["#7f858f", 0.42, 0.85, 0], sea: ["#27568f", 0.3, 0, 0.7], land: ["#d9c48f", 0.5, 0, 0.4], coffee: ["#3b1d0e", 0.12, 0, 0.6], leaf: ["#5fb325", 0.3, 0, 0.5], low: ["#f56f0b", 0.3, 0, 0.5], top: ["#ffb41f", 0.3, 0, 0.5], kraft: ["#c08a52", 0.85, 0, 0], ink: ["#171a21", 0.55, 0, 0.1], lens: ["#0a0d12", 0.08, 0, 1], locker: ["#d8dcdf", 0.29, 0.62, 0.2], shell: ["#5a6371", 0.3, 0.66, 0.2], mark: ["#0b6b45", 0.4, 0, 0.4], mark2: ["#252a34", 0.45, 0, 0.3] };
/** The parts of a machine that stay loose when nobody says which ones. The rest is baked into one piece. */
const LOOSE = { cabinet: ["drawer2"], notes: [] };
const WIDE = 32, UP = new THREE.Vector3(0, 1, 0), clamp = THREE.MathUtils.clamp;

const strip = (colour) => { const data = new Uint8Array(WIDE * 4).fill(255), c = new THREE.Color(); Object.values(TONES).forEach(([tone, rough, metal, coat], i) => { if (colour) { c.set(tone); c.getRGB(c, THREE.SRGBColorSpace); data.set([c.r * 255, c.g * 255, c.b * 255], i * 4); } else data.set([coat * 255, rough * 255, metal * 255], i * 4); }); const t = new THREE.DataTexture(data, WIDE, 1); if (colour) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; };
/** The belt's own surface: small ribs across it, and a dash of paint along both edges, so you see it run. One picture is SPAN long. */
const SPAN = 0.34, weave = (wide) => {
  const draw = (w, h, colour) => { const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d"), t = new THREE.CanvasTexture(c); g.fillStyle = colour; g.fillRect(0, 0, w, h); t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.ClampToEdgeWrapping; t.anisotropy = 8; return { g, t }; };
  const { g, t: map } = draw(256, 256, "#20242e"), { g: b, t: bump } = draw(256, 256, "#808080"), px = 256 / wide; map.colorSpace = THREE.SRGBColorSpace;
  for (let x = 0; x < 256; x += 8) { b.fillStyle = "#c8c8c8"; b.fillRect(x, 0, 4, 256); g.fillStyle = "rgba(255,255,255,.028)"; g.fillRect(x, 0, 4, 256); }
  for (const y of [0.026 * px, 256 - 0.026 * px]) { g.fillStyle = "#e9c11c"; g.fillRect(40, y - 0.0065 * px, 112, 0.013 * px); b.fillStyle = "#a0a0a0"; b.fillRect(0, y - 0.012 * px, 256, 0.024 * px); }
  return new THREE.MeshStandardMaterial({ map, bumpMap: bump, bumpScale: 1.2, roughness: 0.86 });
};

/** pause: waits between two pieces of the work, so whoever draws gets a turn. */
export async function createMachines({ reflections, pause = async () => {} }) {
  const file = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(model), orm = strip(false), shared = { envMap: reflections, envMapIntensity: 0.8, clearcoatRoughness: 0.2 };
  // the light that comes back from the ground is lime here, and the studio around him is too: metal and paint keep how bright it is, and little of its colour
  const GREY = "vec3( 0.3, 0.55, 0.15 )", CALM = [["lights_pars_begin", "mix( hemiLight.groundColor,", `mix( mix( vec3( dot( hemiLight.groundColor, ${GREY} ) ), hemiLight.groundColor, 0.2 ),`], ["envmap_physical_pars_fragment", "envMapColor.rgb * envMapIntensity", `mix( vec3( dot( envMapColor.rgb, ${GREY} ) ), envMapColor.rgb, 0.2 ) * envMapIntensity`]];
  const calm = (look) => { look.onBeforeCompile = (o) => { for (const [chunk, from, to] of CALM) o.fragmentShader = o.fragmentShader.replace(`#include <${chunk}>`, THREE.ShaderChunk[chunk].replaceAll(from, to)); }; look.customProgramCacheKey = () => "calm"; return look; };
  const paint = new THREE.MeshPhysicalMaterial({ ...shared, map: strip(true), roughnessMap: orm, metalnessMap: orm, clearcoatMap: orm, metalness: 1, roughness: 1, clearcoat: 1, name: "paint" }), wood = new THREE.MeshPhysicalMaterial({ ...shared, color: "#fcf4c2", envMapIntensity: 0.35, roughness: 0.56, clearcoat: 0.1, specularIntensity: 0.5, specularColor: "#ffd9a0", name: "pine" }), glass = new THREE.MeshPhysicalMaterial({ ...shared, color: "#dfeaf2", roughness: 0.05, transparent: true, opacity: 0.22, clearcoat: 1, depthWrite: false, name: "glass" }), lamp = new THREE.MeshPhysicalMaterial({ ...shared, color: "#3a2a14", roughness: 0.2, clearcoat: 1, name: "lamp" }), sheet = new THREE.MeshStandardMaterial({ color: "#f4eddc", roughness: 0.8, name: "sheet" }), looks = { paint, pine: wood, glass, lamp, sheet }; Object.values(looks).forEach(calm);
  // painted sheet metal is never quite flat: the light on it changes a little from one end of a panel to the other. Only the tones that are half metal, the lockers, have it
  const still = paint.onBeforeCompile; paint.onBeforeCompile = (o) => { still(o); o.vertexShader = o.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vAt;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvAt = position;"); o.fragmentShader = o.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vAt;").replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\nif ( metalnessFactor > 0.4 && metalnessFactor < 0.7 ) normal = normalize( normal + mat3( viewMatrix ) * vec3( sin( vAt.x * 11.0 + vAt.y * 4.0 ), sin( vAt.y * 9.0 - vAt.x * 5.0 + 1.0 ), 0.0 ) * 0.22 );"); }; paint.customProgramCacheKey = () => "sheet metal";
  await pause(); const nodes = new Map(); file.scene.traverse((o) => { if (o.isMesh && o.material.name === "pine" && !wood.map) { wood.map = o.material.map; wood.map.anisotropy = 8; } }); for (const o of file.scene.children) nodes.set(o.name, o);
  // in the file all parts are one piece: how far up its uv is tells which part a face belongs to
  const cut = new Map(), packed = []; nodes.get("pack").traverse((o) => { if (o.isMesh) packed.push(o); }); for (const o of packed) { const { index, attributes: { position, normal, uv } } = o.geometry, of = (i) => Math.round((0.5 - uv.getY(i)) / 4), by = new Map(); for (let i = 0; i < index.count; i += 3) { const id = of(index.getX(i)); if (!by.has(id)) by.set(id, []); by.get(id).push(index.getX(i), index.getX(i + 1), index.getX(i + 2)); }
    for (const [id, list] of by) { await pause(); const g = new THREE.BufferGeometry(), at = new Float32Array(list.length * 3), to = new Float32Array(list.length * 3), pic = new Float32Array(list.length * 2); list.forEach((v, i) => { at.set([position.getX(v), position.getY(v), position.getZ(v)], i * 3); to.set([normal.getX(v), normal.getY(v), normal.getZ(v)], i * 3); pic.set([uv.getX(v), uv.getY(v) + id * 4], i * 2); }); g.setAttribute("position", new THREE.BufferAttribute(at, 3)); g.setAttribute("normal", new THREE.BufferAttribute(to, 3)); g.setAttribute("uv", new THREE.BufferAttribute(pic, 2)); cut.set(id, [...(cut.get(id) ?? []), [o.material.name, g]]); } }

  // ---------- from the file to pieces that are ready to draw ----------
  const plain = (g, matrix) => { const out = g.index ? g.toNonIndexed() : g.clone(), made = new THREE.BufferGeometry(); for (const [n, size] of [["position", 3], ["normal", 3], ["uv", 2]]) { const a = out.attributes[n], data = new Float32Array(a.count * size); for (let i = 0; i < a.count; i++) { data[i * size] = a.getX(i); data[i * size + 1] = a.getY(i); if (size > 2) data[i * size + 2] = a.getZ(i); } made.setAttribute(n, new THREE.BufferAttribute(data, size)); } made.applyMatrix4(matrix); if (matrix.determinant() < 0) for (const a of Object.values(made.attributes)) for (let i = 0; i < a.count; i += 3) for (let k = 0; k < a.itemSize; k++) { const p = (i + 1) * a.itemSize + k, q = p + a.itemSize, v = a.array[p]; a.array[p] = a.array[q]; a.array[q] = v; } return made; };
  const BACK = new THREE.Matrix4().makeScale(1, 1, -1), pieces = (o) => cut.get(o.userData.id) ?? [];
  /** All of one part, with the bolts and the feet it only has notes of, as [material, geometry] rows. */
  const rows = (o, matrix, out = []) => {
    const own = pieces(o).map((r) => [...r, new THREE.Matrix4()]);
    for (const note of (o.userData.more ?? "").split(";").filter(Boolean)) { const [kind, ...v] = note.split(" "), [x, y, z, a, b, c, k] = v.map(Number), m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromUnitVectors(UP, new THREE.Vector3(a, b, c)), new THREE.Vector3(k, k, k)); for (const r of pieces(nodes.get("repeats").children.find((n) => n.name === `repeats-${kind}`))) own.push([...r, m]); }
    for (const [name, g, m] of own) { out.push([name, plain(g, matrix.clone().multiply(m))]); if (o.userData.twice) out.push([name, plain(g, matrix.clone().multiply(BACK).multiply(m))]); } return out;
  };
  const drawn = (list) => { const by = new Map(); for (const [name, g] of list) by.set(name, [...(by.get(name) ?? []), g]); return [...by].map(([name, all]) => [name, mergeGeometries(all)]); }, show = (list, look = looks) => list.map(([name, g]) => { const m = new THREE.Mesh(g, look[name]); m.castShadow = !["glass", "sheet"].includes(name); m.receiveShadow = name !== "glass"; if (name === "glass") m.renderOrder = 2; return m; });
  const kept = new Map(), of = (name) => { const o = nodes.get(name); if (!o) throw new Error(`No machine called ${name}`); return o; }, key = (o) => o.name.slice(o.name.indexOf("-") + 1), isPart = (o) => o.name.includes("-");
  /** One part on its own: its pieces, around its own origin. */
  const piece = (name, part) => { const id = `${name}-${part}`; if (!kept.has(id)) { let found = null; of(name).traverse((o) => { if (o.name === id) found = o; }); if (!found) throw new Error(`No part called ${id}`); kept.set(id, drawn(rows(found, new THREE.Matrix4()))); } return kept.get(id); };

  const get = (name, { loose = LOOSE[name] } = {}) => {
    const root = new THREE.Group(), parts = {}, id = `${name}|${loose?.join() ?? "*"}`, plan = kept.get(id) ?? (() => {
      const still = [], free = [], walk = (o, matrix, under) => { for (const c of o.children.filter(isPart)) { const k = key(c), own = !loose || loose.includes(k), m = matrix.clone().multiply(new THREE.Matrix4().compose(c.position, c.quaternion, c.scale)); if (own) { free.push({ k, under, at: m, pieces: piece(name, k) }); walk(c, new THREE.Matrix4(), k); } else { rows(c, m, under ? free.find((f) => f.k === under).more ??= [] : still); walk(c, m, under); } } };
      walk(of(name), new THREE.Matrix4(), null); for (const f of free) if (f.more) f.pieces = drawn([...f.pieces, ...f.more]); const made = { still: drawn(still), free }; kept.set(id, made); return made;
    })();
    root.name = name; for (const o of show(plan.still)) root.add(o); for (const { k, under, at, pieces } of plan.free) { const list = show(pieces), o = list.length === 1 ? list[0] : new THREE.Group().add(...list); o.name = k; at.decompose(o.position, o.quaternion, o.scale); parts[k] = o; (under ? parts[under] : root).add(o); } return { root, parts };
  };

  // ---------- belts ----------
  /** The skin of a belt: a loop around two drums, drawn along the way it runs, so moving the picture moves the belt. Its top is y = 0. */
  const skin = (half, r, thick, look) => {
    const TURN = 14, n = (TURN + 1) * 2 + 1, geometry = new THREE.BufferGeometry(), at = [], uv = [], normal = [], index = [], ring = [[half, 0], [half, -thick], [-half, -thick], [-half, 0]];
    for (const [k, [z, y]] of ring.entries()) for (let j = 0; j < 2; j++) { const [z2] = ring[(k + 1) % 4], side = k % 2 === 0, edge = j ? ring[(k + 1) % 4] : [z, y]; for (let i = 0; i < n; i++) { at.push(0, 0, 0); normal.push(0, 0, 0); uv.push(0, 0); } geometry.userData[`${k}${j}`] = [edge, side ? Math.sign(z) : 0, k === 1 ? -1 : k === 3 ? 1 : 0, z2]; }
    for (let k = 0; k < 4; k++) for (let i = 0; i < n - 1; i++) { const a = (k * 2) * n + i, b = (k * 2 + 1) * n + i; index.push(a, b, a + 1, b, b + 1, a + 1); }
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(at, 3)); geometry.setAttribute("normal", new THREE.Float32BufferAttribute(normal, 3)); geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); geometry.setIndex(index);
    const mesh = new THREE.Mesh(geometry, look); mesh.receiveShadow = true; mesh.castShadow = true; mesh.frustumCulled = false;
    /** From x = a to x = b, the middles of its drums. */
    const reach = (a, b) => { const L = b - a, bend = Math.PI * r, way = []; for (let i = 0; i <= TURN; i++) { const t = (Math.PI * i) / TURN; way.push([a - Math.sin(t) * r, -r - Math.cos(t) * r, Math.PI + t, bend * (i / TURN) - bend]); } for (let i = 0; i <= TURN; i++) { const t = (Math.PI * i) / TURN; way.push([b + Math.sin(t) * r, -r + Math.cos(t) * r, t, L + bend * (i / TURN)]); } way.push([a, -2 * r, Math.PI, L * 2 + bend]);
      const p = geometry.attributes.position, q = geometry.attributes.normal, w = geometry.attributes.uv; for (let k = 0; k < 4; k++) for (let j = 0; j < 2; j++) { const [[z, y], nz, ny] = geometry.userData[`${k}${j}`]; way.forEach(([x, h, t, s], i) => { const c = (k * 2 + j) * n + i, sx = Math.sin(t), sy = Math.cos(t); p.setXYZ(c, x + sx * y, h + sy * y, z); q.setXYZ(c, sx * ny, sy * ny, nz); w.setXY(c, s / SPAN, ny > 0 ? 0.5 - z / (half * 2) : 0.5); }); } p.needsUpdate = q.needsUpdate = w.needsUpdate = true; };
    return { mesh, reach };
  };
  const many = (pieces, count, scene) => pieces.map(([name, g]) => { const o = new THREE.InstancedMesh(g, looks[name], count); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; scene.add(o); return o; }), m = new THREE.Matrix4(), flip = new THREE.Matrix4().makeScale(-1, 1, 1);
  const turned = (pieces) => pieces.map(([name, g]) => [name, plain(g, flip)]);

  return {
    get, piece, looks,
    /** The conveyor, used like createBelt() in belt.js. most: the furthest it can ever reach. */
    belt({ scene, most, from: FROM = -2.5 }) {
      const TOP = 0.46, HALF = 0.272, R = 0.085, LEG = 1.9, STEP = 0.42; let TO = 1, LONG = TO - FROM; const look = calm(weave(HALF * 2)), cloth = skin(HALF, R, 0.011, look); cloth.mesh.position.y = TOP + 0.01; scene.add(cloth.mesh);
      const rails = show(piece("belt", "rails"))[0], left = show(piece("belt", "end"))[0], right = show(turned(piece("belt", "end")))[0], drums = [0, 1].map(() => show(piece("belt", "drum"))[0]), motor = show(piece("belt", "motor"))[0], stop = show(piece("belt", "stop"))[0], tray = new THREE.Group().add(...show(piece("belt", "tray"))); rails.position.x = left.position.x = drums[0].position.x = motor.position.x = FROM; rails.frustumCulled = false; for (const d of drums) d.position.y = TOP - 0.075; motor.position.y = TOP - 0.075; stop.position.set(FROM + 0.8, TOP - 0.078, 0.3715); scene.add(rails, left, right, ...drums, motor, stop, tray);
      const mostLegs = Math.ceil((most - FROM) / LEG) + 2, mostRolls = Math.ceil((most - FROM) / STEP), legs = many(piece("belt", "legs"), mostLegs, scene), hung = many(piece("belt", "hung"), mostLegs, scene), rolls = many(piece("belt", "roller"), mostRolls, scene); for (const o of rolls) for (let i = 0; i < mostRolls; i++) o.setMatrixAt(i, m.makeTranslation(FROM + 0.3 + i * STEP, TOP - 0.031, 0));
      const belt = {
        plate: tray, high: TOP + 0.036, look, get reach() { return LONG; }, get middle() { return (FROM + TO) / 2; },
        stretch(to) {
          if (Math.abs(to - TO) < 1e-5) return; TO = to; LONG = TO - FROM; right.position.x = drums[1].position.x = TO; rails.scale.x = LONG; cloth.reach(FROM, TO); const count = Math.min(mostLegs, Math.max(2, Math.round((LONG - 1.1) / LEG) + 1)), step = (LONG - 1.1) / (count - 1);
          for (let i = 0; i < count; i++) { m.makeTranslation(FROM + 0.55 + i * step, 0, 0); for (const o of legs) o.setMatrixAt(i, m); m.makeTranslation(FROM + 0.55 + (i + 0.5) * step, TOP - 0.184, 0); for (const o of hung) o.setMatrixAt(i, m); } for (const o of legs) o.count = count; for (const o of hung) o.count = count - 1; for (const o of [...legs, ...hung]) o.instanceMatrix.needsUpdate = true; for (const o of rolls) o.count = clamp(Math.floor((LONG - 0.4) / STEP), 1, mostRolls);
        },
        /** x: where the tray is, and how far the belt has run. */
        go(x) { look.map.offset.x = look.bumpMap.offset.x = -(((x / SPAN) % 1) + 1) % 1; for (const d of drums) d.rotation.z = -x / R; tray.position.set(x, TOP + 0.012, 0); },
      };
      cloth.reach(FROM, TO); rails.scale.x = LONG; right.position.x = drums[1].position.x = TO; return belt;
    },
    /** A short belt that stands on its own, used like strip() in more.js. high: how high its top is, dir: which way it runs, back: a plate on its rail with an arrow to the left. */
    lane(long, { high, dir = 1, back = false }) {
      const root = new THREE.Group(), look = calm(weave(0.32)), R = 0.05, cloth = skin(0.16, R, 0.008, look), a = -long / 2, still = [], add = (part, matrix) => { for (const [name, g] of piece("lane", part)) still.push([name, plain(g, matrix)]); }; cloth.reach(a, -a);
      add("rails", new THREE.Matrix4().makeScale(long, 1, 1).setPosition(a, 0, 0)); add("end", new THREE.Matrix4().makeTranslation(a, 0, 0)); add("end", new THREE.Matrix4().makeScale(-1, 1, 1).setPosition(-a, 0, 0)); for (let x = a + 0.13; x < -a - 0.1; x += 0.165) add("roller", new THREE.Matrix4().makeTranslation(x, -0.0305, 0)); for (const x of [a + 0.17, -a - 0.17]) add("post", new THREE.Matrix4().makeTranslation(x, -high, 0)); if (back) for (const x of [-0.42, 0.42]) add("sign", new THREE.Matrix4().makeTranslation(x, -0.052, 0.2185));
      const drums = [a, -a].map((x) => { const d = show(piece("lane", "drum"))[0]; d.position.set(x, -0.05, 0); return d; }); root.add(...show(drawn(still)), cloth.mesh, ...drums);
      return { root, go(off) { look.map.offset.x = look.bumpMap.offset.x = -(((off * dir) / SPAN) % 1); for (const d of drums) d.rotation.z = (-off * dir) / R; } };
    },
  };
}
