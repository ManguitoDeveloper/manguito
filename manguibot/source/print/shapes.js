import { Box3, Matrix4, Vector3 } from "three";

const base64 = (array) => {
  const bytes = new Uint8Array(array.buffer);
  let text = "";
  for (let i = 0; i < bytes.length; i += 32768) text += String.fromCharCode(...bytes.subarray(i, i + 32768));
  return btoa(text);
};

const path = (o, scene) => {
  const names = [];
  for (let a = o; a && a !== scene; a = a.parent) names.unshift(a.name || a.type);
  return names.join("/");
};

export function shapes(root, scene) {
  root.updateMatrixWorld(true);
  scene.updateMatrixWorld(true);
  const back = root.isObject3D ? root.matrixWorld.clone().invert() : new Matrix4(), out = [], v = new Vector3(), one = new Matrix4();
  scene.traverseVisible((o) => {
    if (!o.isMesh || !o.geometry.attributes.position) return;
    const { position } = o.geometry.attributes, { index } = o.geometry, material = [].concat(o.material)[0];
    const faces = Uint32Array.from({ length: index?.count ?? position.count }, (_, i) => index?.getX(i) ?? i);
    for (let copy = 0; copy < (o.isInstancedMesh ? o.count : 1); copy++) {
      const points = new Float32Array(position.count * 3);
      if (o.isInstancedMesh) o.getMatrixAt(copy, one);
      for (let i = 0; i < position.count; i++) {
        o.getVertexPosition(i, v);
        v.applyMatrix4(one).applyMatrix4(o.matrixWorld).applyMatrix4(back).toArray(points, i * 3);
      }
      out.push({ name: path(o, scene), color: material.color ? `#${material.color.getHexString()}` : null, pos: base64(points), idx: base64(faces), box: new Box3().setFromArray(points).getSize(new Vector3()).toArray() });
    }
  });
  return JSON.stringify(out);
}
