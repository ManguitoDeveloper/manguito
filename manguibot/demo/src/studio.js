import * as THREE from "three";

// Blender (x, y, z) -> three (x, z, -y)
const at = (x, y, z) => new THREE.Vector3(x, z, -y);
const CENTRE = at(0, 0, 0.45);

// A little lower than in Blender: point lights hit harder than Blender's wide soft boxes.
const STUDIO = [
  { pos: at(-1.95, -1.35, 3.45), watts: 74, color: [1, 0.98, 0.94], shadow: true },
  { pos: at(-0.3, -0.4, 3.2), watts: 19, color: [1, 0.99, 0.95] },
  { pos: at(2.4, -1.8, 1.3), watts: 26.04, color: [1, 0.97, 0.92] },
  { pos: at(0.6, 2.6, 2.1), watts: 38.44, color: [1, 0.96, 0.88] },
];
const SKIN = [
  { pos: at(-1.5, -1.3, 1.7), watts: 14, size: [0.6, 1.3] },
  { pos: at(-1.3, 1.6, 1.5), watts: 17, size: [0.9, 1.4] },
  { pos: at(1.4, 1.5, 1.3), watts: 12, size: [0.7, 1.3] },
];

export function addStudioLights(scene) {
  scene.add(new THREE.AmbientLight(0xffffff, Math.PI * 0.78));
  for (const l of [...STUDIO, ...SKIN]) {
    const color = new THREE.Color().setRGB(...(l.color || [1, 1, 1]));
    const light = l.shadow ? new THREE.SpotLight(color, l.watts / Math.PI, 0, 0.3, 0.5) : new THREE.PointLight(color, l.watts / Math.PI);
    light.position.copy(l.pos);
    if (l.shadow) {
      light.target.position.copy(CENTRE);
      scene.add(light.target);
      light.castShadow = true;
      light.shadow.mapSize.set(1024, 1024);
      light.shadow.radius = 9;
      light.shadow.camera.near = 2;
      light.shadow.camera.far = 6;
      light.shadow.normalBias = 0.02;
      light.shadow.intensity = 0.4;
    }
    scene.add(light);
  }
}

/** Reflections only: the painted studio, plus the three soft boxes that only the skin sees. */
export function createReflections(renderer, hdr) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const bake = (withSkinLights) => {
    const scene = new THREE.Scene();
    scene.add(new THREE.Mesh(new THREE.SphereGeometry(20, 64, 32), new THREE.ShaderMaterial({
      side: THREE.BackSide, uniforms: { map: { value: hdr } },
      vertexShader: "varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
      fragmentShader: "uniform sampler2D map; varying vec3 d; void main(){ vec3 n = normalize(d); vec2 uv = vec2(atan(n.x,-n.z)/6.2831853+0.5, asin(clamp(n.y,-1.0,1.0))/3.14159265+0.5); gl_FragColor = vec4(textureLod(map, uv, 0.0).rgb, 1.0); }",
    })));
    if (withSkinLights) for (const l of SKIN) {
      const card = new THREE.Mesh(new THREE.PlaneGeometry(...l.size), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
      card.material.color.setScalar(l.watts / (Math.PI * l.size[0] * l.size[1]));
      card.position.copy(l.pos).sub(CENTRE);
      card.lookAt(0, 0, 0);
      scene.add(card);
    }
    return pmrem.fromScene(scene, 0, 0.1, 100, { size: 512 }).texture;
  };
  const maps = { studio: bake(false), skin: bake(true) };
  pmrem.dispose();
  return maps;
}

/** Lights shade the surface, reflections come only from the reflection map (same split as in Blender). */
export function splitLight(shader) {
  const maps = "radiance = vec3(0.0); clearcoatRadiance = vec3(0.0);\n" + THREE.ShaderChunk.lights_fragment_maps.replace("irradiance += getIBLIrradiance( geometryNormal );", "");
  const phys = THREE.ShaderChunk.lights_physical_pars_fragment
    .replace("reflectedLight.directSpecular += irradiance * specularBRDF * material.multiScatteringCompensation;", "")
    .replace("clearcoatSpecularDirect += ccIrradiance * BRDF_GGX_Clearcoat( directLight.direction, geometryViewDir, geometryClearcoatNormal, material );", "");
  shader.fragmentShader = shader.fragmentShader
    .replace("#include <lights_fragment_maps>", maps)
    .replace("#include <lights_physical_pars_fragment>", phys);
}
