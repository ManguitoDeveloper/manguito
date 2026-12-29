import * as THREE from "three";

// The ball he throws at you: he shows his open palm, it stretches out of a light in front of it until his hand can close around it, and it flies at the window, sticks to the glass for a moment and falls off.
const clamp = (v) => Math.min(1, Math.max(0, v)), part = (t, a, b) => clamp((t - a) / (b - a)), soft = (x) => x * x * (3 - 2 * x), mix = (a, b, k) => a + (b - a) * k;
const R = 0.115, FLIES = 0.62, STICKS = 0.2, FALLS = 0.75, BIG = 0.36; // R: in his own size. FLIES, STICKS and FALLS: seconds. BIG: how much of the window's height it covers when it hits the glass

const build = (reflections) => {
  const paint = (color, more) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.28, clearcoat: 0.7, clearcoatRoughness: 0.15, envMap: reflections, ...more }), group = new THREE.Group(), BAND = 0.075;
  const red = paint("#cf1409"), white = paint("#f4f2ec"), black = paint("#17171a", { roughness: 0.4 }), half = (material, from) => new THREE.Mesh(new THREE.SphereGeometry(1, 48, 20, 0, Math.PI * 2, from, Math.PI / 2 - BAND), material);
  const disc = (r, deep, material) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.04, deep, 40), material); m.rotation.x = Math.PI / 2; return m; };
  const ring = disc(0.31, 0.12, black), button = disc(0.2, 0.12, white); ring.position.z = 0.96; button.position.z = 1.005;
  group.add(half(red, 0), half(white, Math.PI / 2 + BAND), new THREE.Mesh(new THREE.SphereGeometry(0.975, 48, 12, 0, Math.PI * 2, Math.PI / 2 - 0.12, 0.24), black), ring, button); group.scale.setScalar(0.001); return group;
};

// Its light: a soft glow, a ring that opens and sparkles that fly off.
const GOLD = "#ffb400", RAYS = 7, picture = (draw) => { const c = document.createElement("canvas"); c.width = c.height = 256; const g = c.getContext("2d"); g.translate(128, 128); draw(g); const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; return map; };
const PICTURES = {
  glow(g) { const fill = g.createRadialGradient(0, 0, 0, 0, 0, 126); fill.addColorStop(0, "rgba(255,252,235,1)"); fill.addColorStop(0.35, "rgba(255,232,150,.85)"); fill.addColorStop(1, "rgba(255,196,40,0)"); g.fillStyle = fill; g.fillRect(-128, -128, 256, 256); },
  ring(g) { g.strokeStyle = GOLD; g.lineWidth = 9; g.arc(0, 0, 116, 0, 7); g.stroke(); },
  spark(g) { g.fillStyle = GOLD; for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 2; g[i ? "lineTo" : "moveTo"](Math.cos(a) * 112, Math.sin(a) * 112); g.quadraticCurveTo(0, 0, Math.cos(a + Math.PI / 2) * 112, Math.sin(a + Math.PI / 2) * 112); } g.fill(); },
};

export function createBall({ stage, scene, reflections }) {
  const hand = stage.mascot.root.getObjectByName("Arm_R_Hand"), up = new THREE.Vector3(), ball = build(reflections), { mascot, parts: { camera } } = stage, from = new THREE.Vector3(), to = new THREE.Vector3(), way = new THREE.Vector3(), look = new THREE.Vector3(); let held = 0, high = 0, size = R, age = -1, drops = false, warm = 3; // warm: it is drawn a few times at the start, too small to see, so nothing has to be prepared when he takes it out
  scene.add(ball);
  const paints = new Set(); ball.traverse((o) => { if (o.material) { o.material.emissive.set("#fff3cf"); o.material.emissiveIntensity = 0; paints.add(o.material); } }); let shine = 9, power = 0; // shine: seconds since it lit up, power: how much
  const maps = Object.fromEntries(Object.entries(PICTURES).map(([name, draw]) => [name, picture(draw)])), sprite = (name) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: maps[name], transparent: true, depthWrite: false, toneMapped: false, opacity: 0 })); s.renderOrder = 8; scene.add(s); return s; };
  const glow = sprite("glow"), ring = sprite("ring"), sparks = Array.from({ length: RAYS }, () => sprite("spark")), lights = [glow, ring, ...sparks];
  const gleam = (dt) => {
    if (warm > 0) { for (const s of lights) { s.visible = true; s.scale.setScalar(0.001); } return; }
    shine += dt; const on = shine < 0.7 && ball.visible, late = 1 - soft(part(shine, 0.05, 0.42)); for (const m of paints) m.emissiveIntensity = on ? 1.5 * late : 0; for (const s of lights) s.visible = on; if (!on) return;
    const out = 1 - (1 - part(shine, 0, 0.6)) ** 3, size = R * (0.5 + power); for (const s of lights) s.position.copy(ball.position);
    glow.scale.setScalar(size * (2.6 + 0.8 * out)); glow.material.opacity = 0.95 * late; ring.scale.setScalar(size * (1.5 + 1.7 * out)); ring.material.opacity = (1 - part(shine, 0.12, 0.55)) * power;
    sparks.forEach((s, i) => { const a = (i / RAYS) * Math.PI * 2 + 0.4, far = size * (0.8 + (i % 2 ? 1.05 : 0.75) * out); way.set(Math.cos(a) * far, Math.sin(a) * far, 0).applyQuaternion(camera.quaternion); s.position.add(way); s.scale.setScalar(size * (i % 2 ? 0.42 : 0.62) * (1 - part(shine, 0.2, 0.68))); s.material.opacity = 1; });
  };
  /** The place right in front of the window where it covers BIG of its height. y: how high, from -1 to 1. */
  const glass = (out, y) => { const near = R / (BIG * Math.tan((camera.fov * Math.PI) / 360)); camera.getWorldDirection(way); out.set(0, y, 0.5).unproject(camera).sub(camera.position); return out.multiplyScalar(near / out.dot(way)).add(camera.position); };
  const place = (dt) => {
    if (warm > 0) { warm--; ball.position.set(0, 0.5, 0); ball.visible = true; return; } if (age < 0 && !held) ball.visible = false; if (!ball.visible) return;
    if (age < 0) {
      if (drops) { held -= dt / 0.18; if (held <= 0) { held = 0; drops = false; ball.visible = false; return; } } mascot.root.updateMatrixWorld(true); const big = hand.scale.x, fits = (mascot.ballAt.size * hand.getWorldScale(up).x) / big; hand.localToWorld(ball.position.copy(mascot.ballAt.middle).divideScalar(big));
      size = fits; ball.scale.set(fits * held, fits * high, fits * held).clampScalar(0.001, 1); ball.rotation.set(0.18, 0.1, -0.12); return;
    }
    drops = false; age += dt; const f = part(age, 0, FLIES), stuck = part(age, FLIES, FLIES + 0.07) * (1 - soft(part(age, FLIES + 0.07, FLIES + STICKS))), fall = Math.max(0, age - FLIES - STICKS); glass(to, 0.12 - 0.05 * part(age, FLIES, FLIES + STICKS) - 7 * fall * fall);
    const near = f ** 1.5; ball.position.lerpVectors(from, to, near); ball.position.y += 0.1 * Math.sin(Math.PI * f) * (1 - near); ball.rotation.set(-Math.PI * 4 * (1 - f) + 2.2 * fall, 0, 0.5 * (1 - f) + 0.9 * fall); const now = mix(size, R, f); ball.scale.set(now * (1 + 0.13 * stuck), now * (1 + 0.13 * stuck), now * (1 - 0.3 * stuck));
    if (age > FLIES + STICKS + FALLS) { age = -1; ball.visible = false; }
  };
  return {
    get flying() { return age >= 0; }, get at() { return held || age >= 0 ? look.copy(ball.position) : null; },
    /** big: how much of it is there, 1 is all. tall: how far it is stretched up. He holds it from now on. */
    hold(big, tall) { held = big; high = tall; if (age < 0) ball.visible = big > 0; },
    /** It lights up. much: 0 to 1. */
    light(much) { shine = 0; power = much; },
    throw() { if (age >= 0 || !held) return; age = 0; from.copy(ball.position); held = 0; },
    /** He stops in the middle of it: what he holds is gone, what is in the air flies on. */
    drop() { if (age < 0 && held) drops = true; },
    /** Call it when he is where he will be drawn. */
    dress(dt) { place(dt); gleam(dt); const { at, size } = mascot.solid; if (ball.visible && warm <= 0) { at.copy(ball.position); size.copy(ball.scale); } else size.setScalar(0); },
  };
}
