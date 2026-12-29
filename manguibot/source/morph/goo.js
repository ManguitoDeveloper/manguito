import * as THREE from "three";
import { DIM } from "./letter.js";
import { shadeInside } from "../../demo/src/shell.js";

const RAMP = [[0, [0.8, 0.085, 0.002]], [0.3, [0.96, 0.225, 0.003]], [0.62, [1, 0.36, 0.004]], [1, [1, 0.43, 0.005]]];
const MOST = 40000;
const smooth = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };

function skinColor(x, y, z, out, i) {
  const t = smooth((-0.32 * x - 0.1 * y + z + 0.1) / 1.12);
  let k = 1; while (k < 3 && t > RAMP[k][0]) k++;
  const [a, from] = RAMP[k - 1], [b, to] = RAMP[k], f = (t - a) / (b - a);
  for (let c = 0; c < 3; c++) out[i + c] = from[c] + (to[c] - from[c]) * f;
}

/** A surface that flows through three measured solids: the letter, a plain mango, the empty coat. Coordinates in the fields are Blender's; the mesh is three's. */
export function createGoo(bytes, { n: [nx, ny, nz], lo, step, band }, { skin, map }) {
  const all = new Int16Array(bytes.slice().buffer), count = nx * ny * nz, A = all.subarray(0, count), B = all.subarray(count, 2 * count), C = all.subarray(2 * count);
  const F = new Float32Array(count), cell = new Int32Array(count), unit = band / 32767;
  const position = new Float32Array(MOST * 3), normal = new Float32Array(MOST * 3), color = new Float32Array(MOST * 3), index = new Uint32Array(MOST * 6);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(position, 3));
  geometry.setAttribute("normal", new THREE.BufferAttribute(normal, 3));
  geometry.setAttribute("color", new THREE.BufferAttribute(color, 3));
  geometry.setIndex(new THREE.BufferAttribute(index, 1));

  const uniforms = { uArt: { value: map }, uMango: { value: 0 } }, hollow = { value: 0 };
  const material = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.3, specularIntensity: 0.84, clearcoat: 0.6, clearcoatRoughness: 0.24, envMap: skin.envMap });
  const base = skin.onBeforeCompile;
  material.onBeforeCompile = (s, r) => {
    base(s, r);
    Object.assign(s.uniforms, uniforms); shadeInside(s, hollow, new THREE.Vector3(0, 0.5, 0), new THREE.Vector3(0.4, 0.47, 0.44), [0.5, 0.8]);
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vSpot;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvSpot = position;");
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform sampler2D uArt; uniform float uMango; varying vec3 vSpot;")
      .replace("#include <color_fragment>", `#include <color_fragment>
        vec2 art = vec2(vSpot.x / 0.0028963 + 256.0, vSpot.y / 0.0028963 + 40.0) / 512.0;
        diffuseColor.rgb = mix(texture2D(uArt, art).rgb * ${DIM.toFixed(2)}, diffuseColor.rgb, uMango);`);
  };
  material.customProgramCacheKey = () => "goo";
  const mesh = new THREE.Mesh(geometry, material);
  mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false;

  const sx = 1, sy = nx, sz = nx * ny, corners = [0, sx, sy, sx + sy, sz, sx + sz, sy + sz, sx + sy + sz];
  const EDGES = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  let shown = -1, opened = -1;

  const slope = (p, o) => { o[0] = F[p + sx] - F[p - sx]; o[1] = F[p + sy] - F[p - sy]; o[2] = F[p + sz] - F[p - sz]; };
  const s = [0, 0, 0];

  return {
    mesh,
    /** k: 0 the letter, 1 the mango. open: 0 the mango, 1 the empty coat. */
    set(k, open) {
      uniforms.uMango.value = smooth((k - 0.15) / 0.7);
      if (k === shown && open === opened) return;
      shown = k; opened = open; hollow.value = smooth(open * 1.6);
      // the letter's corners melt back into the mango early, so nothing sticks out of it as he comes round
      const late = smooth((k - 0.3) / 0.45), margin = 0.2 * (1 - late), round = 0.07 * (1 - late) + 1e-4;
      const shallow = -0.1 / unit; // while it opens, the middle gives way as evenly as the rest
      const swell = 0.028 * Math.sin(Math.PI * k);
      for (let z = 0, p = 0; z < nz; z++) {
        const m = smooth(k * 1.45 - (z / nz) * 0.45), a = (1 - m) * unit, b = m * unit * (1 - open), c = m * unit * open;
        for (const end = p + sz; p < end; p++) {
          let f = A[p] * a + (open && B[p] < shallow ? shallow : B[p]) * b + C[p] * c - swell;
          if (k > 0.3 && k < 1) { const g = B[p] * unit - swell - margin, h = Math.max(0, round - Math.abs(f - g)); f = Math.max(f, g) + (h * h) / (4 * round); }
          F[p] = f;
        }
      }
      let v = 0, t = 0;
      for (let z = 1; z < nz - 2; z++) for (let y = 1; y < ny - 2; y++) for (let x = 1, p = z * sz + y * sy + 1; x < nx - 2; x++, p++) {
        let mask = 0;
        for (let c = 0; c < 8; c++) if (F[p + corners[c]] < 0) mask |= 1 << c;
        if (mask === 0 || mask === 255) { cell[p] = -1; continue; }
        let px = 0, py = 0, pz = 0, hits = 0;
        for (const [a, b] of EDGES) {
          if (((mask >> a) & 1) === ((mask >> b) & 1)) continue;
          const fa = F[p + corners[a]], f = fa / (fa - F[p + corners[b]]);
          px += (a & 1) + ((b & 1) - (a & 1)) * f; py += ((a >> 1) & 1) + (((b >> 1) & 1) - ((a >> 1) & 1)) * f; pz += (a >> 2) + ((b >> 2) - (a >> 2)) * f; hits++;
        }
        px /= hits; py /= hits; pz /= hits;
        let gx = 0, gy = 0, gz = 0, here = 0;
        for (let c = 0; c < 8; c++) {
          const w = (c & 1 ? px : 1 - px) * ((c >> 1) & 1 ? py : 1 - py) * (c >> 2 ? pz : 1 - pz);
          slope(p + corners[c], s); gx += s[0] * w; gy += s[1] * w; gz += s[2] * w; here += F[p + corners[c]] * w;
        }
        const len = Math.hypot(gx, gy, gz) || 1, pull = Math.max(-0.4, Math.min(0.4, (here * 2) / len));
        gx /= len; gy /= len; gz /= len;
        const X = lo[0] + (x + px - gx * pull) * step, Y = lo[1] + (y + py - gy * pull) * step, Z = lo[2] + (z + pz - gz * pull) * step, i = v * 3;
        position[i] = X; position[i + 1] = Z; position[i + 2] = -Y;
        normal[i] = gx; normal[i + 1] = gz; normal[i + 2] = -gy;
        skinColor(X, Y, Z, color, i);
        cell[p] = v++;
        const inside = mask & 1;
        const quad = (a, b, c, d) => { if (inside) { index[t++] = a; index[t++] = b; index[t++] = c; index[t++] = a; index[t++] = c; index[t++] = d; } else { index[t++] = a; index[t++] = c; index[t++] = b; index[t++] = a; index[t++] = d; index[t++] = c; } };
        if (inside !== ((mask >> 1) & 1)) quad(cell[p - sy - sz], cell[p - sz], cell[p], cell[p - sy]);
        if (inside !== ((mask >> 2) & 1)) quad(cell[p - sz - sx], cell[p - sx], cell[p], cell[p - sz]);
        if (inside !== ((mask >> 4) & 1)) quad(cell[p - sx - sy], cell[p - sy], cell[p], cell[p - sx]);
      }
      geometry.setDrawRange(0, t);
      for (const name of ["position", "normal", "color"]) { const a = geometry.attributes[name]; a.clearUpdateRanges(); a.addUpdateRange(0, v * 3); a.needsUpdate = true; }
      geometry.index.clearUpdateRanges(); geometry.index.addUpdateRange(0, t); geometry.index.needsUpdate = true;
    },
  };
}
