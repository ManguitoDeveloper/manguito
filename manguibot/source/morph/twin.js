// The hero's D, inside Manguibot's scene: same model, same material, same lights. So the D he comes from and the D he goes back to are one and the same.
import * as THREE from "three";

const LAYER = 1, UNIT = 0.95 / 328, GREEN = [1.75, 1.95, 3.2]; // GREEN: how the logo's leaf is lifted in its own light, as in manguibot/source/hero/leaf.js
const soft = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };

/** letter: what the hero hands over, or createLogoLetter() where there is no hero. Call pose() while he is posed, before() just before the stage draws and draw() after it. */
export const createTwin = (stage, letter) => {
  const { renderer, scene, camera, letter: old, goo, leaf, floor } = stage.parts, room = letter.room(renderer), see = (o) => { o.layers.set(LAYER); o.frustumCulled = false; return o; };
  const lights = letter.scene.children.filter((o) => o.isLight).map((from) => { const to = see(from.clone()); scene.add(to); return { from, to }; });
  old.layers.disableAll(); old.add(see(new THREE.Mesh(letter.geometry, letter.material)));

  const over = { transparent: true, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, depthWrite: false };
  // the shape on its way between the letter and the mango wears the letter's material too, and lets go of it as it melts
  const melt = letter.material.clone(); Object.assign(melt, over, { vertexColors: false, map: null });
  melt.onBeforeCompile = (s, r) => {
    letter.material.onBeforeCompile(s, r); s.uniforms.uArt = { value: letter.material.map };
    s.vertexShader = s.vertexShader.replace("vLocalPos = position;", `vLocalPos = vec3(position.x, position.y - ${(216 * UNIT).toFixed(6)}, position.z) / ${UNIT.toFixed(8)};`);
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nuniform sampler2D uArt;").replace("#include <color_fragment>", `
      diffuseColor.rgb *= texture2D(uArt, (vLocalPos.xy + 256.0) / 512.0).rgb;
      float flatness = abs(normalize(vLocalNorm).z), side = 1.0 - flatness; vec3 tint = 1.0 - side * vec3(0.01, 0.07, 0.13);
      vec2 spot = vec2(vLocalPos.x + 256.0, 256.0 - vLocalPos.y); float deep = abs(vLocalPos.z) / 45.0;
      if (spot.x > 170.0 && spot.x < 338.0 && spot.y > 212.0 && spot.y < 404.0) tint *= 1.0 - (1.0 - min(1.0, deep)) * (1.0 - flatness * 0.68) * vec3(0.12, 0.24, 0.32);
      diffuseColor.rgb *= tint;`);
  };
  melt.customProgramCacheKey = () => "melt";
  goo.add(see(new THREE.Mesh(goo.geometry, melt)));

  const green = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.3, clearcoat: 0.18, clearcoatRoughness: 0.1, color: new THREE.Color(...GREEN), ...over });
  const leaves = leaf.map((o) => { const twin = see(new THREE.SkinnedMesh(o.geometry, green)); twin.bind(o.skeleton, o.bindMatrix); o.add(twin); return twin; });

  // the page's own shadow and glow stand under the letter; his shadow takes over as he leaves the ground
  const under = new THREE.Group(), low = [letter.shadow, letter.aura].map((from) => { const to = see(new THREE.Mesh(from.geometry, from.material.clone())); to.renderOrder = -1; under.add(to); return { from, to }; }); under.scale.setScalar(UNIT); scene.add(under);
  const names = ["Stem_Base", "Stem_Tip", "Leaf_Base", "Leaf_Mid", "Leaf_Tip"], bones = !letter.leaf ? [] : names.map((n) => { let from = null; letter.leaf.traverse((o) => { if (o.isBone && o.name === n) from = o; }); return { from, to: stage.mascot.root.getObjectByName(n) }; });
  const share = () => 1 - soft(stage.shape / 0.75);

  const pose = () => { const much = share(); if (much > 0) for (const { from, to } of bones) to.quaternion.slerp(from.quaternion, much); };
  const before = () => {
    const much = share(), { body } = stage.mascot; floor.material.opacity *= 1 - much; under.visible = much > 0 && !twin.shared; under.position.set(body.position.x, 216 * UNIT, body.position.z);
    for (const { from, to } of low) { to.position.copy(from.position); to.rotation.copy(from.rotation); to.scale.set(from === letter.shadow ? 1 - Math.abs(Math.sin(body.rotation.y)) * 0.45 : 1, 1, 1); to.material.opacity = from.material.opacity * much; }
  };
  const draw = () => {
    const much = share(); if (much <= 0) return;
    melt.opacity = green.opacity = much; leaves.forEach((o) => { o.visible = much > 0; });
    for (const { from, to } of lights) { to.position.copy(from.position); to.intensity = from.intensity; }
    renderer.shadowMap.autoUpdate = true; const { toneMapping, toneMappingExposure, autoClear } = renderer, { environment, environmentIntensity } = scene;
    Object.assign(renderer, { toneMapping: THREE.NeutralToneMapping, toneMappingExposure: letter.exposure, autoClear: false }); scene.environment = room; scene.environmentIntensity = letter.scene.environmentIntensity; camera.layers.set(LAYER);
    renderer.render(scene, camera);
    renderer.shadowMap.autoUpdate = false; camera.layers.set(0); Object.assign(renderer, { toneMapping, toneMappingExposure, autoClear }); Object.assign(scene, { environment, environmentIntensity });
  };
  /** shared: the page's own D is on screen too, with its shadow and glow. */
  const twin = { pose, before, draw, shared: false };
  return twin;
};
