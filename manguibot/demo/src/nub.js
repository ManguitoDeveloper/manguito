import * as THREE from "three";

const CENTRE = new THREE.Vector3(0, 0.29, -0.5);
// Same falloff as nub_weights() in source/body/mango_back.py: how much of the nub's swing each point follows.
const GLSL = `
uniform vec3 uNub;
float nubPull(vec3 p) {
  float up = (p.y - 0.30) / (p.y > 0.30 ? 0.34 : 0.30), side = p.x / 0.36;
  return 0.8 * smoothstep(-0.08, 0.42, -p.z) * exp(-side * side - up * up);
}
`;

/** Moving bones slides the nub sideways but keeps its old surface direction, so it would be lit as if it still faced back. */
export function createNub(root) {
  const uniform = { value: new THREE.Vector3() };
  let toBody, tail, toTail;
  const all = new THREE.Matrix4();
  return {
    patch(shader) {
      shader.uniforms.uNub = uniform;
      shader.vertexShader = shader.vertexShader.replace("#include <common>", "#include <common>" + GLSL).replace("#include <beginnormal_vertex>", `#include <beginnormal_vertex>
  float pulled = nubPull(position);
  vec3 slope = vec3(nubPull(position + vec3(0.004, 0.0, 0.0)), nubPull(position + vec3(0.0, 0.004, 0.0)), nubPull(position + vec3(0.0, 0.0, 0.004))) - pulled;
  slope /= 0.004;
  objectNormal = normalize(objectNormal - slope * dot(uNub, objectNormal) / max(1.0 + dot(slope, uNub), 0.25));`);
    },
    update() {
      if (!tail) {
        let skin; root.traverse((o) => { if (o.isSkinnedMesh && o.name.includes("Hoodie")) skin = o.skeleton; });
        const at = (name) => skin.bones.findIndex((b) => b.name === name);
        tail = skin.bones[at("Tail")]; toBody = skin.boneInverses[at("Body")].clone().invert(); toTail = skin.boneInverses[at("Tail")];
      }
      tail.updateMatrix();
      all.multiplyMatrices(toBody, tail.matrix).multiply(toTail);
      uniform.value.copy(CENTRE).applyMatrix4(all).sub(CENTRE);
    },
  };
}
