import * as THREE from "three";
import { SVGLoader } from "three/examples/jsm/loaders/SVGLoader.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

// Every tool as a solid piece. A logo is cut out of its own drawing in the page, so it is the same one you see in the list: the shapes give the solid and a picture of the drawing gives
// the colours, gradients too. A tool without a logo is a key with its letters.
const SIZE = 0.3, THICK = 0.055, STEP = 0.007, PIXELS = 320, SPREAD = 5, KEYS = ["#ff9a3c", "#8fd0ff", "#8bd744", "#ffd257"]; // STEP: how much higher each shape lies than the one under it
const FLIP = '<filter id="flip" color-interpolation-filters="sRGB"><feColorMatrix values="0.574 -1.43 -0.144 0 1 -0.426 -0.43 -0.144 0 1 -0.426 -1.43 0.856 0 1 0 0 0 1 0"/></filter>'; // light and dark change places, the colours stay

const picture = async (text) => { const img = new Image(); img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(text)}`; await img.decode(); return img; };
const canvas = () => { const c = document.createElement("canvas"); c.width = c.height = PIXELS; return c; };
const texture = (c) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };

export function createPieces({ reflections, dark }) {
  const made = new Map(), material = (map) => new THREE.MeshPhysicalMaterial({ map, roughness: 0.32, clearcoat: 0.5, clearcoatRoughness: 0.15, envMap: reflections, envMapIntensity: 0.35, color: "#d2d2d2" });
  const logo = async ({ logo: name, ink }) => {
    const symbol = document.getElementById(`logo-${name}`), [x, y, w, h] = symbol.getAttribute("viewBox").split(/[ ,]+/).map(Number), flip = ink && dark(), inside = new XMLSerializer().serializeToString(symbol).replace(/^<symbol[^>]*>|<\/symbol>$/g, "");
    const k = SIZE / Math.max(w, h), wrap = (body, size = "") => `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" ${size} viewBox="${x} ${y} ${w} ${h}">${body}</svg>`;
    const img = await picture(wrap(flip ? `${FLIP}<g filter="url(#flip)">${inside}</g>` : inside, `width="${w * 2}" height="${h * 2}"`)), flat = canvas(), c = canvas(), g = c.getContext("2d"); flat.getContext("2d").drawImage(img, 0, 0, PIXELS, PIXELS); // the drawing is painted once and copied from there: one full of blurs stops the page if it is painted every time
    // the colours run a little over the edge, so the sides have the colour of the edge they belong to
    for (let r = SPREAD; r > 0; r--) for (let i = 0; i < 12; i++) g.drawImage(flat, Math.cos(i * 0.5236) * r, Math.sin(i * 0.5236) * r); g.drawImage(flat, 0, 0);
    const mask = symbol.querySelector("mask path"), parts = []; // a drawing that is painted through a mask has the shape of the mask
    new SVGLoader().parse(mask ? wrap(`<path d="${mask.getAttribute("d")}"/>`) : wrap(inside)).paths.forEach((path, i) => {
      if (path.userData.style.fill === "none") return;
      for (const shape of path.toShapes()) parts.push(new THREE.ExtrudeGeometry(shape, { depth: (THICK + Math.min(i, 5) * STEP * 2) / k, bevelEnabled: false, curveSegments: 7 }).translate(0, 0, (-THICK / 2 - Math.min(i, 5) * STEP) / k));
    });
    const solid = mergeGeometries(parts), at = solid.attributes.position, uv = solid.attributes.uv; parts.forEach((p) => p.dispose());
    for (let i = 0; i < at.count; i++) uv.setXY(i, (at.getX(i) - x) / w, 1 - (at.getY(i) - y) / h);
    solid.translate(-x - w / 2, -y - h / 2, 0).rotateX(Math.PI).scale(k, k, k); return { solid, look: material(texture(c)) };
  };
  const key = async ({ letters }, i) => {
    const c = canvas(), g = c.getContext("2d"), size = PIXELS * (letters.length > 2 ? 0.4 : 0.5); g.fillStyle = KEYS[i % KEYS.length]; g.fillRect(0, 0, PIXELS, PIXELS); g.fillStyle = "#16202f"; g.textAlign = "center"; g.font = `900 ${size}px Manguito`;
    g.fillText(letters, PIXELS / 2, PIXELS / 2 + size * 0.34); const s = SIZE * 0.86, solid = new RoundedBoxGeometry(s, s, 0.1, 4, 0.045), at = solid.attributes.position, uv = solid.attributes.uv;
    for (let n = 0; n < at.count; n++) uv.setXY(n, at.getX(n) / s * (at.getZ(n) < 0 ? -1 : 1) + 0.5, at.getY(n) / s + 0.5); return { solid, look: material(texture(c)) };
  };
  return {
    /** Makes a piece ahead of time. */
    ready(tool, i) { const name = `${tool.id}/${tool.ink && dark()}`; if (!made.has(name)) { made.set(name, null); (tool.logo ? logo(tool) : key(tool, i)).then((p) => made.set(name, p), (e) => { console.warn(`The piece of ${tool.id} could not be made:`, e.message); }); return true; } return false; },
    /** A new copy of a piece, or null while it is not made yet. */
    get(tool) { const p = made.get(`${tool.id}/${tool.ink && dark()}`); if (!p) return null; const m = new THREE.Mesh(p.solid, p.look); m.castShadow = true; m.frustumCulled = false; return m; },
  };
}
