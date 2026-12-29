// The D exactly as the hero draws it: same outline, bevel, two-tone colour and gloss.
import * as THREE from "three";
import palette from "../../../brand/logo/palette.json";
import { toCreasedNormals } from "three/examples/jsm/utils/BufferGeometryUtils.js";

export const DIM = 0.88; // the mascot's studio is brighter than the hero's
export const UNIT = 0.95 / 328; // one unit of the 512 drawing, in the mascot's size
const sx = (v) => v - 256, sy = (v) => 256 - v;

function picture() {
  const c = document.createElement("canvas"); c.width = c.height = 2048;
  const g = c.getContext("2d"); g.scale(4, 4);
  const top = g.createRadialGradient(132, 182, 0, 132, 182, 295);
  top.addColorStop(0, palette.upper[0]); top.addColorStop(0.46, palette.upper[1]); top.addColorStop(1, palette.upper[2]);
  g.fillStyle = top; g.fillRect(0, 0, 512, 512);
  const low = g.createLinearGradient(125, 335, 405, 465);
  low.addColorStop(0, palette.lower[0]); low.addColorStop(0.52, palette.lower[1]); low.addColorStop(1, palette.lower[2]);
  g.fillStyle = low; g.beginPath(); g.moveTo(88, 398);
  g.bezierCurveTo(110, 330, 144, 312, 192, 312); g.bezierCurveTo(276, 312, 346, 276, 416, 190);
  g.lineTo(480, 170); g.lineTo(480, 512); g.lineTo(0, 512); g.closePath(); g.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

export function createLetter(skin) {
  const d = new THREE.Shape(), hole = new THREE.Path();
  d.moveTo(sx(146), sy(153)); d.lineTo(sx(252), sy(153));
  d.bezierCurveTo(sx(337), sy(153), sx(403), sy(221), sx(403), sy(308)); d.bezierCurveTo(sx(403), sy(395), sx(337), sy(463), sx(252), sy(463));
  d.lineTo(sx(146), sy(463)); d.bezierCurveTo(sx(125.5), sy(463), sx(109), sy(446.5), sx(109), sy(426));
  d.lineTo(sx(109), sy(190)); d.bezierCurveTo(sx(109), sy(169.5), sx(125.5), sy(153), sx(146), sy(153));
  hole.moveTo(sx(193), sy(220)); hole.quadraticCurveTo(sx(179), sy(220), sx(179), sy(234)); hole.lineTo(sx(179), sy(382));
  hole.quadraticCurveTo(sx(179), sy(396), sx(193), sy(396)); hole.lineTo(sx(240), sy(396));
  hole.bezierCurveTo(sx(291), sy(396), sx(329), sy(358), sx(329), sy(308)); hole.bezierCurveTo(sx(329), sy(258), sx(291), sy(220), sx(240), sy(220));
  hole.lineTo(sx(193), sy(220)); d.holes.push(hole);
  let geometry = new THREE.ExtrudeGeometry(d, { depth: 64, bevelEnabled: true, bevelThickness: 13, bevelSize: 9, bevelSegments: 16, curveSegments: 72 });
  geometry.translate(0, 0, -32);
  geometry = toCreasedNormals(geometry, THREE.MathUtils.degToRad(55));
  const p = geometry.attributes.position, uv = geometry.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + 256) / 512, (p.getY(i) + 256) / 512);
  const map = picture(), material = new THREE.MeshPhysicalMaterial({ map, color: new THREE.Color().setScalar(DIM), roughness: 0.3, clearcoat: 0.65, clearcoatRoughness: 0.14, envMap: skin.envMap });
  material.onBeforeCompile = skin.onBeforeCompile; material.customProgramCacheKey = () => "letter";
  const mesh = new THREE.Mesh(geometry, material);
  mesh.scale.setScalar(UNIT); mesh.position.y = 216 * UNIT; mesh.castShadow = mesh.receiveShadow = true;
  return { mesh, map };
}
