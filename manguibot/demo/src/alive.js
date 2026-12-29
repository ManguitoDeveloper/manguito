import * as THREE from "three";

const BODY = { center: new THREE.Vector3(0, 0.5, 0.03), radius: new THREE.Vector3(0.42, 0.49, 0.44) };
const FIDGETS = ["glance", "glance", "rise", "drift", "sink", "curious", "leaf"];
const SLEEP_AFTER = 40;

/**
 * Makes the mascot react to the visitor: follows the pointer, can be poked, petted, pulled, spun dizzy, and gets bored.
 * It only starts states while the mascot is neutral (or in a state it started itself), so the app's own states always win.
 */
export function createAlive({ mascot, camera, element, controls, onEvent = () => {} }) {
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), local = new THREE.Ray(), inverse = new THREE.Matrix4();
  const target = new THREE.Vector3(), head = new THREE.Vector3(), hitAt = new THREE.Vector3(), way = new THREE.Vector3();
  const calmMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const leafA = new THREE.Vector3(), leafB = new THREE.Vector3(), leafLine = new THREE.Line3();
  let coarse = false;
  let movable = true, bored = true, rest = "neutral", on = true, clock = 0, lastSeen = 0, nextFidget = 5, mine = null, mineUntil = Infinity, pokes = [], jabs = [], areas = [element], grab = null, touched = null, following = false;
  let stroke = { dir: 0, turns: [] }, spin = { last: null, sum: 0 }, petReady = 0, spinReady = 0, last = null;

  const free = () => mascot.state === "neutral" || mascot.state === rest || mascot.state === mine;
  const act = (state, event, seconds = Infinity) => {
    if (!free()) return false;
    mascot.play(state); mine = state; mineUntil = clock + seconds;
    onEvent(event);
    return true;
  };
  const aim = (e) => {
    const box = element.getBoundingClientRect();
    ndc.set(((e.clientX - box.left) / box.width) * 2 - 1, 1 - ((e.clientY - box.top) / box.height) * 2);
    ray.setFromCamera(ndc, camera);
    return box;
  };
  // The leaf is thin and always moving, so anything close to it on screen counts.
  const nearLeaf = (overBody) => {
    const box = element.getBoundingClientRect(), px = (v) => { v.project(camera); v.set((v.x * box.width) / 2, (v.y * box.height) / 2, 0); };
    mascot.leafPoint(leafA, 0.02); mascot.leafPoint(leafB, 0.31);
    const size = leafA.distanceTo(leafB);
    px(leafA); px(leafB); head.set((ndc.x * box.width) / 2, (ndc.y * box.height) / 2, 0);
    const reach = overBody ? leafA.distanceTo(leafB) * 0.24 : Math.max(leafA.distanceTo(leafB) * (coarse ? 0.7 : 0.6), coarse ? 48 : 40);
    leafLine.set(leafA, leafB).closestPointToPoint(head, true, target);
    return size > 0 && target.distanceTo(head) < reach;
  };
  const hit = () => {
    local.copy(ray.ray).applyMatrix4(mascot.trunk(inverse).invert());
    const hand = mascot.hands.hit(ray.ray);
    const o = local.origin.clone().sub(BODY.center).divide(BODY.radius), d = local.direction.clone().divide(BODY.radius);
    const a = d.dot(d), b = o.dot(d), c = o.dot(o) - 1, q = b * b - a * c;
    if (nearLeaf(q >= 0)) return "leaf";
    if (q >= 0) local.at((-b - Math.sqrt(q)) / a, hitAt);
    if (hand && (q < 0 || hand.distance < hitAt.distanceTo(local.origin) + 0.06)) { touched = hand; return "hand"; }
    if (q < 0) return null;
    return hitAt.y > 0.72 ? "head" : "body";
  };
  const seen = () => {
    const asleep = mine === "sleepy" && mascot.state === "sleepy";
    lastSeen = clock; nextFidget = Math.max(nextFidget, clock + 5);
    if (asleep) act("surprised", "Woke up");
  };
  const pet = (dx) => {
    const dir = Math.sign(dx);
    if (Math.abs(dx) < 2 || dir === stroke.dir) return;
    stroke.dir = dir; stroke.turns = stroke.turns.filter((t) => clock - t < 1.6); stroke.turns.push(clock);
    if (stroke.turns.length >= 5 && clock > petReady && act("love", "Petted")) { petReady = clock + 6; stroke.turns = []; }
  };
  const circle = (e, box) => {
    head.set(0, 0.6, 0).applyMatrix4(mascot.trunk(inverse)).project(camera);
    const x = e.clientX - box.left - ((head.x + 1) / 2) * box.width, y = e.clientY - box.top - ((1 - head.y) / 2) * box.height;
    if (Math.hypot(x, y) < 40) { spin.last = null; return; }
    const a = Math.atan2(y, x);
    if (spin.last !== null) spin.sum += Math.atan2(Math.sin(a - spin.last), Math.cos(a - spin.last));
    spin.last = a;
    if (Math.abs(spin.sum) > Math.PI * 7 && clock > spinReady && act("dizzy", "Spun around")) { spinReady = clock + 8; spin.sum = 0; }
  };

  const move = (e) => {
    if (!on) return;
    const box = aim(e), what = hit();
    if (last && Math.hypot(e.clientX - last.x, e.clientY - last.y) < 1) return;
    seen(); following = true;
    const dx = last ? e.clientX - last.x : 0, dy = last ? e.clientY - last.y : 0;
    last = { x: e.clientX, y: e.clientY };
    if (grab) {
      grab.moved = Math.max(grab.moved, Math.hypot(e.clientX - grab.x, e.clientY - grab.y));
      if (!movable && !grab.leaf) { pet(dx); return; }
      if (grab.hand) {
        if (grab.moved < 6) return;
        if (!grab.dragging) { grab.dragging = true; onEvent("Holding hands"); }
        ray.ray.intersectPlane(grab.plane, target); mascot.holdHand(grab.hand, target);
        return;
      }
      if (grab.leaf) {
        if (grab.moved < 6) return;
        if (!grab.pulling) { grab.pulling = true; onEvent("Ow, the leaf!"); }
        ray.ray.intersectPlane(grab.leaf, target); mascot.pullLeaf(target, camera.position);
        return;
      }
      mascot.pull((e.clientX - grab.x) / box.height, (grab.y - e.clientY) / box.height);
      pet(dx);
      return;
    }
    if (e.buttons) return;
    if (what === "leaf" && Math.hypot(dx, dy) > 14) mascot.flickLeaf(way.set(dx, -dy, 0).applyQuaternion(camera.quaternion).multiplyScalar(0.02).clampLength(0, 0.6));
    if (what === "head") pet(dx);
    if (e.pointerType === "mouse") circle(e, box);
    element.style.cursor = what === "leaf" || (movable && what === "hand") ? "grab" : what ? "pointer" : "";
  };
  const down = (e) => {
    if (!on || !areas.includes(e.target) || e.button) return;
    coarse = e.pointerType !== "mouse";
    aim(e); seen(); following = true;
    last = { x: e.clientX, y: e.clientY };
    const what = hit();
    if (!what) return;
    if (controls) controls.enabled = false;
    grab = { x: e.clientX, y: e.clientY, at: hitAt.clone(), eye: what === "leaf" || what === "hand" ? null : mascot.eyeAt(ray.ray), what, time: performance.now(), moved: 0 };
    if (what === "leaf") grab.leaf = new THREE.Plane().setFromNormalAndCoplanarPoint(camera.getWorldDirection(way).clone(), mascot.leafPoint(target));
    if (what === "hand") {
      const half = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.position.distanceTo(head.setFromMatrixPosition(mascot.body.matrixWorld));
      mascot.bounds = Math.max(half * camera.aspect - 0.62, 0.15);
      grab.hand = touched.side; grab.plane = new THREE.Plane().setFromNormalAndCoplanarPoint(camera.getWorldDirection(way).clone(), touched.point);
    }
  };
  const release = () => {
    if (!grab) return;
    const g = grab; grab = null;
    if (controls) controls.enabled = true;
    mascot.pull(null);
    if (g.pulling) { mascot.pullLeaf(null); onEvent("Let go of the leaf"); return; }
    if (g.dragging) { onEvent(mascot.dropHand() >= 1.6 ? "Thrown" : "Put down"); return; }
    if (g.hand && g.moved <= 8) {
      if (free()) { mascot.play("highfive", g.hand); mine = "highfive"; mineUntil = Infinity; onEvent("High five!"); } else { mascot.flinch(new THREE.Vector3(g.hand === "R" ? -0.4 : 0.4, 0.4, 0)); onEvent("Tapped a hand"); }
      return;
    }
    if (g.moved > 8 || performance.now() - g.time > 400) { if (g.moved > 60 && movable) onEvent("Pulled and let go"); return; }
    if (g.what === "leaf") { mascot.flickLeaf(way.set(1.6, 0.8, 0).applyQuaternion(camera.quaternion)); onEvent("Leaf flicked"); return; }
    mascot.nudge({ x: -g.at.x * 6, z: -Math.sign(g.at.z) * 1.6, squash: -2.2 });
    mascot.flinch(g.at, g.eye);
    if (g.eye) { // nobody likes a finger in the eye: it hurts, then he gets angry, then he cries
      jabs = jabs.filter((t) => clock - t < 4); jabs.push(clock);
      if (jabs.length >= 8) { act("sad", "Made him cry", 4); mascot.hurt(1.6); jabs = []; }
      else if (jabs.length >= 5) { mascot.hurt(0); act("angry", "Poked in the eye too much", 3.5); }
      else if (jabs.length >= 3) { mascot.hurt(1.5); onEvent("Ow, the eye!"); } else onEvent("Poked in the eye");
      return;
    }
    pokes = pokes.filter((t) => clock - t < 3.5); pokes.push(clock);
    if (pokes.length >= 10) { act("dizzy", "Poked far too much"); pokes = []; }
    else if (pokes.length >= 6) act("angry", "Poked too much", 3.5);
    else if (pokes.length === 3) act("giggle", "Tickled"); else onEvent("Poked");
  };
  const leave = () => { following = false; last = null; spin.last = null; };
  const cancel = () => { grab = null; mascot.pull(null); mascot.pullLeaf(null); mascot.dropHand(); if (controls) controls.enabled = true; };
  const recall = (e) => { if (on && e.target === element) { aim(e); if (!hit()) { mascot.home(); onEvent("Coming back"); } } };
  addEventListener("dblclick", recall);
  addEventListener("pointermove", move, { passive: true });
  addEventListener("pointerdown", down, true);
  addEventListener("pointerup", release);
  addEventListener("pointercancel", cancel);
  document.documentElement.addEventListener("pointerleave", leave);
  addEventListener("blur", leave);

  const fidget = () => {
    const some = bored ? FIDGETS : FIDGETS.filter((f) => f !== "drift" && f !== "curious"), pick = some[Math.floor(Math.random() * some.length)];
    nextFidget = clock + 6 + Math.random() * 8;
    if (calmMotion) return;
    if (pick === "rise") mascot.nudge({ hop: 0.75, squash: 0.5 });
    else if (pick === "sink") mascot.nudge({ hop: -0.6, squash: -0.4 });
    else if (pick === "drift") mascot.stroll(way.set(Math.random() < 0.5 ? -0.42 : 0.42, 0, 0.12));
    else if (pick === "leaf") mascot.flickLeaf(way.set(1.1, 0.4, 0.3));
    else if (pick === "curious" && clock - lastSeen > 8) act("curious", "Got curious");
    else mascot.glance();
  };

  return {
    get enabled() { return on; },
    set enabled(value) { on = value; if (!on) { cancel(); leave(); mascot.lookAt(null); element.style.cursor = ""; if (free() && mascot.state !== "neutral") mascot.play("neutral"); mine = null; } },
    /** false: he still looks, and can be poked, petted and high-fived, but nobody can drag him or his hands. His leaf can always be pulled. */
    get movable() { return movable; },
    set movable(value) { if (grab) cancel(); movable = value; },
    /** false: he never gets bored, so he does not wander off, get curious or fall asleep. */
    get bored() { return bored; }, set bored(value) { bored = value; },
    /** The pose he comes back to after every reaction. */
    get rest() { return rest; },
    set rest(value) { rest = value; },
    /** The elements a touch may start on; at first only the one he was given. */
    get areas() { return areas; }, set areas(value) { areas = value; },
    /** Say hello, for example when the page opens. */
    greet() { act("wave", "Said hello"); },
    /** True when a finger at this point plays with him instead of scrolling the page: anywhere on him, or only on his leaf when he cannot be moved. */
    over(e) { aim(e); const what = hit(); return movable ? what !== null : what === "leaf"; },
    update(dt) {
      clock += dt;
      if (mascot.state === "neutral" && rest !== "neutral" && !grab) mascot.play(rest);
      if (!on) return;
      spin.sum *= Math.exp(-dt * 0.45);
      if (mascot.state !== mine) mine = null;
      else if (clock > mineUntil) { mascot.play(rest); mine = null; }
      if (following && clock - lastSeen < 6) {
        ray.setFromCamera(ndc, camera);
        head.set(0, 0.62, 0).applyMatrix4(mascot.body.matrixWorld);
        const away = camera.getWorldDirection(way), depth = head.clone().sub(camera.position).dot(away);
        const reach = (depth * 0.62) / Math.max(ray.ray.direction.dot(away), 0.1);
        mascot.lookAt(ray.ray.at(reach, target));
      } else mascot.lookAt(null);
      if (!grab && clock - lastSeen > 15 && Math.hypot(mascot.body.position.x, mascot.body.position.z) > 0.15) mascot.home();
      if (mascot.state !== "neutral" || grab) { nextFidget = Math.max(nextFidget, clock + 3); return; }
      if (bored && clock - lastSeen > SLEEP_AFTER) act("sleepy", "Got bored and dozed off");
      else if (clock > nextFidget) fidget();
    },
    dispose() {
      removeEventListener("dblclick", recall);
      removeEventListener("pointermove", move); removeEventListener("pointerdown", down, true); removeEventListener("pointerup", release);
      removeEventListener("pointercancel", cancel); removeEventListener("blur", leave); document.documentElement.removeEventListener("pointerleave", leave);
    },
  };
}
