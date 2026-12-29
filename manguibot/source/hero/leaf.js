// The mascot's stem and leaf, on the logo. Everything here is only about those two pieces.
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { createVine } from "../../demo/src/vine.js";

const UNIT = 0.95 / 328, FOOT = (472 - 256) * UNIT; // one unit of the drawing, in the mascot's size
const GAIN = [1.75, 1.95, 3.2]; // the hero's light is dimmer on green than the mascot's studio
const LIFT = /*LIFT*/1; // drawn flat, his greens need the light they get in 3D

export async function createLeaf(bytes, { flat, body }) { // body: the box around the letter, that a pulled leaf stays in front of
  const { scene: rig } = await new GLTFLoader().parseAsync(bytes, "");
  // His leaf physics runs on a copy that stands still, so the leaf sways in the air but ignores the logo's own turns.
  const sim = new THREE.Group(), shown = new THREE.Group(), look = rig.clone(true), depth = { value: 0.001 };
  const names = ["Stem_Base", "Stem_Tip", "Leaf_Base", "Leaf_Mid", "Leaf_Tip"], pairs = [];
  rig.position.y = -FOOT; sim.add(rig);
  const paint = () => {
    const material = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.3, clearcoat: 0.18, clearcoatRoughness: 0.1, color: new THREE.Color(...GAIN) });
    material.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, { uLeafDepth: depth, uLeafFlat: flat });
      s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nuniform float uLeafDepth;")
        .replace("#include <defaultnormal_vertex>", "objectNormal = normalize(vec3(objectNormal.xy, objectNormal.z / max(uLeafDepth, 0.001)));\n#include <defaultnormal_vertex>")
        .replace("#include <skinning_vertex>", "#include <skinning_vertex>\ntransformed.z *= uLeafDepth;");
      s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nuniform float uLeafFlat;")
        .replace("#include <colorspace_fragment>", `#include <colorspace_fragment>\ngl_FragColor.rgb = mix(gl_FragColor.rgb, linearToOutputTexel(vec4(diffuseColor.rgb * vec3(${GAIN.map((g) => (LIFT / g).toFixed(3))}), 1.0)).rgb, uLeafFlat);`);
    };
    return material;
  };
  const green = paint(), over = paint(); over.polygonOffsetFactor = 0; over.polygonOffsetUnits = -30000; // over: the leaf, drawn over the letter while it is pulled across it
  const bones = {};
  look.traverse((o) => { if (o.isBone) bones[o.name] = o; });
  look.traverse((o) => {
    if (!o.isSkinnedMesh) return;
    o.bind(new THREE.Skeleton(o.skeleton.bones.map((b) => bones[b.name]), o.skeleton.boneInverses), o.bindMatrix);
    o.material = o.name.includes("Leaf") ? over : green; o.frustumCulled = false;
  });
  names.forEach((n) => pairs.push([rig.getObjectByName(n), bones[n]]));
  look.position.y = -FOOT / UNIT; look.scale.setScalar(1 / UNIT); shown.add(look);
  const vine = createVine(rig), at = new THREE.Vector3(), way = new THREE.Vector3(), plane = new THREE.Plane(), ray = new THREE.Raycaster();
  const solid = body.clone().expandByScalar(10), stalk = new THREE.Vector3(), end = new THREE.Vector3(), from = new THREE.Vector3(), toward = new THREE.Vector3(), step = new THREE.Vector3(); solid.min.multiplyScalar(UNIT); solid.max.multiplyScalar(UNIT);
  let last = null, hand = null;
  const toWorld = (v) => shown.localToWorld(v.divideScalar(UNIT));
  const inside = (v) => v.multiplyScalar(UNIT);
  /** Is any of the leaf, drawn straight from its stem to the hand, inside the letter? */
  const cuts = () => { for (let k = 0.1; k <= 1; k += 0.05) if (solid.containsPoint(step.lerpVectors(stalk, end, k))) return true; return false; };
  /** The leaf goes after the hand, and slides towards whoever pulls it until all of it clears the letter. */
  const tow = () => {
    ray.setFromCamera(hand, hand.camera); shown.updateWorldMatrix(true, false); vine.leafPoint(stalk, 0);
    plane.setFromNormalAndCoplanarPoint(way.set(0, 0, 1), toWorld(at.copy(stalk))); if (!ray.ray.intersectPlane(plane, at)) return;
    inside(shown.worldToLocal(at)); inside(shown.worldToLocal(from.copy(hand.camera.position))); toward.subVectors(from, at).normalize();
    let far = 0; for (end.copy(at); cuts() && far < 1.1; end.copy(at).addScaledVector(toward, far)) far += 0.03;
    vine.hold(end, from, THREE.MathUtils.clamp(end.distanceTo(stalk) / Math.max(at.distanceTo(stalk), 0.05), 1, 2));
  };

  return {
    group: shown,
    push(x, y, z = 0) { vine.push(way.set(x, y, z)); },
    /** Turn with the logo. deep: 0 flat, 1 full. */
    update(seconds, rotation, deep) {
      const dt = last === null ? 0 : Math.min(0.05, Math.max(0, seconds - last));
      last = seconds; depth.value = deep; shown.rotation.copy(rotation);
      vine.release(); if (hand) tow(); vine.update(dt, Math.min(1, deep * 1.2)); over.polygonOffset = Boolean(hand) || vine.grip > 0.2;
      for (const [from, to] of pairs) { to.quaternion.copy(from.quaternion); to.scale.copy(from.scale); }
    },
    distance(x, y, camera, w, h) { toWorld(vine.leafPoint(at, 0.13)).project(camera); return Math.hypot(((at.x + 1) / 2) * w - x, ((1 - at.y) / 2) * h - y); },
    pull(x, y, camera, w, h) { hand = { x: (x / w) * 2 - 1, y: 1 - (y / h) * 2, camera }; },
    letGo() { hand = null; vine.letGo(); },
  };
}
