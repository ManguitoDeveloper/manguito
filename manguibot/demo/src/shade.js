import * as THREE from "three";

/** The soft shade under him. It gets smaller and fainter as he goes up, which is what shows that he floats. */
export function createShade(low = -0.03) {
  const dot = document.createElement("canvas"); dot.width = dot.height = 256;
  const g = dot.getContext("2d"), r = g.createRadialGradient(128, 128, 4, 128, 128, 126);
  [[0, 0.34], [0.45, 0.13], [1, 0]].forEach(([a, o]) => r.addColorStop(a, `rgba(58,36,18,${o})`)); g.fillStyle = r; g.fillRect(0, 0, 256, 256);
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1.35, 0.95), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(dot), transparent: true, depthWrite: false }));
  mesh.rotation.x = -Math.PI / 2; mesh.position.y = low;
  return {
    mesh,
    /** over: how far a page carries him above the ground, on top of his own height. */
    under(x, high, z, over = 0) { const up = high + over * 0.35; mesh.position.set(x, low - over, z); mesh.scale.setScalar(1 - Math.min(0.45, up * 0.9)); mesh.material.opacity = 1 - Math.min(0.75, up * 1.7); },
    dispose() { mesh.removeFromParent(); mesh.geometry.dispose(); mesh.material.map.dispose(); mesh.material.dispose(); },
  };
}
