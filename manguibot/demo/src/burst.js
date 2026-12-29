import * as THREE from "three";

/** A quick ring of lines, for the slap of a high five. */
export function createBurst(root) {
  const c = document.createElement("canvas"); c.width = c.height = 256;
  const g = c.getContext("2d"); g.translate(128, 128); g.lineCap = "round"; g.strokeStyle = "#ff8a00"; g.lineWidth = 13;
  for (let i = 0; i < 10; i++) { g.rotate(Math.PI / 5); g.beginPath(); g.moveTo(0, i % 2 ? 74 : 66); g.lineTo(0, i % 2 ? 98 : 114); g.stroke(); }
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthTest: false, toneMapped: false }));
  sprite.visible = false; sprite.renderOrder = 10; root.add(sprite);
  let age = 1;
  return {
    at(world) { sprite.position.copy(root.worldToLocal(world)); age = 0; sprite.visible = true; },
    update(dt) {
      if (!sprite.visible) return;
      age += dt / 0.34;
      if (age >= 1) { sprite.visible = false; return; }
      sprite.scale.setScalar(0.24 + 0.34 * (1 - (1 - age) ** 3)); sprite.material.opacity = Math.min(1, (1 - age) * 2.2);
    },
  };
}
