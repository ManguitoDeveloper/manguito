import * as THREE from "three";

// Where the hand touches in "presentright" and "presentleft".
const WALL = 0.768, SIDES = { presentright: { at: -1, hand: "Arm_R_Hand" }, presentleft: { at: 1, hand: "Arm_L_Hand" } };

/** The wall he leans on. Only the shade he throws on it is drawn, so it works on any background. */
export function createWall(model, root) {
  const uniforms = { uHand: { value: new THREE.Vector2() }, uBody: { value: new THREE.Vector2() }, uTouch: { value: 0 }, uShown: { value: 0 } };
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.4), new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide,
    vertexShader: `varying vec2 vAt; void main() { vec4 p = modelMatrix * vec4(position, 1.0); vAt = position.xy; gl_Position = projectionMatrix * viewMatrix * p; gl_Position.z = gl_Position.w * 0.99999; }`, // always behind him, even when a fingertip lands past the wall,
    fragmentShader: `
      uniform vec2 uHand, uBody; uniform float uTouch, uShown; varying vec2 vAt;
      float blob(vec2 at, vec2 size) { vec2 q = (vAt - at) / size; return exp(-dot(q, q)); }
      void main() {
        float body = blob(uBody, vec2(0.40, 0.24)) * 0.13;
        float hand = blob(uHand + vec2(0.0, -0.035), vec2(0.24, 0.115)) * 0.20 + blob(uHand + vec2(0.0, -0.01), vec2(0.13, 0.065)) * 0.30;
        float shade = 1.0 - (1.0 - body) * (1.0 - hand * uTouch);
        gl_FragColor = vec4(vec3(0.10, 0.045, 0.02), shade * uShown);
      }`,
  }));
  const bones = Object.fromEntries(Object.values(SIDES).map(({ hand }) => [hand, root.getObjectByName(hand)])), body = root.getObjectByName("Body"), at = new THREE.Vector3();
  let side = null, shown = 0;
  wall.rotation.y = -Math.PI / 2; wall.position.y = 0.6; wall.renderOrder = -1; wall.visible = false; wall.castShadow = false;
  model.add(wall);
  return {
    update(dt, state) {
      const now = SIDES[state];
      if (now && now !== side && shown > 0.02) shown = Math.max(0, shown - dt * 8); // changing sides: fade out first
      else { if (now) side = now; shown += ((now ? 1 : 0) - shown) * Math.min(1, dt * (now ? 7 : 12)); }
      wall.visible = shown > 0.004 && !!side;
      if (!wall.visible) return;
      wall.position.x = side.at * WALL; wall.updateWorldMatrix(true, false);
      const gap = (bone) => { wall.worldToLocal(bone.getWorldPosition(at)); return Math.abs(at.z); };
      const reach = gap(bones[side.hand]); uniforms.uHand.value.set(at.x, at.y);
      const near = 1 - THREE.MathUtils.smoothstep(reach, 0.07, 0.3); uniforms.uTouch.value = near;
      gap(body); uniforms.uBody.value.set(at.x, at.y + 0.26);
      uniforms.uShown.value = shown * (0.35 + 0.65 * near);
    },
  };
}
