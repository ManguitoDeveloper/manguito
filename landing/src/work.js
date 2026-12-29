import * as THREE from "three";

// What he does once his headset is on: a working day in small steps, told as a list of beats. Each beat says where he looks, how he sits, where his hands are and what
// his face says, and how long it takes; everything eases from one beat to the next. The eyes go first and the body follows. Reading is done in short stops along each
// line, with a jump back now and then. All places are measured on the desk, whose own space is the scene's once he is there.
const reach = (x) => { const k = x ** 0.88; return k * k * k * (10 - 15 * k + 6 * k * k); }, // reach: how a hand travels, fastest a little before halfway and gentle at both ends
  any = (a, b) => a + Math.random() * (b - a), chance = (k) => Math.random() < k, pick = (list) => list[Math.floor(Math.random() * list.length)];
const CODE = [[.16, .08, .52], [.27, .14, .70], [.38, .14, .60], [.49, .20, .52], [.60, .20, .78], [.71, .14, .36], [.82, .08, .22]], CHAT = [[.20, .10, .50], [.33, .10, .38], [.50, .46, .88], [.63, .58, .88], [.80, .10, .44]]; // the lines on his two screens: how far down, from, to
const KEYS = { L: new THREE.Vector3(0.3, 0.5, 0.66), R: new THREE.Vector3(-0.3, 0.5, 0.66) }, MONITOR = -0.33, LAPTOP = 0.34, TYPING = -0.13, UP = new THREE.Vector3(0, 1, 0), SIDE = new THREE.Vector3(1, 0, 0);
const PAD = { x: [-0.69, -0.42], z: [0.54, 0.8], keys: 0.78 }, YOURS = 1.3; const ELBOW = [-0.316, 0.29], STRAIGHT = Math.atan2(-0.53, 0.84); // his forearm turns around ELBOW, so his mouse turns with it; STRAIGHT is how it lies in the middle
// PAD: the free table his mouse has, and how far from his middle the keyboard ends. YOURS: seconds he keeps his hand on it after you stop
const CLOSER = { mouse: -0.14, monitor: -0.24, laptop: 0.16 }; // how far he moves over to what he reaches for, so his arms stay short
const REST = { look: null, turn: 0, lean: 0, shift: 0, L: "keys", R: "keys", tap: 0, L_tap: 0, cup: 0, tilt: 0, mood: {} };
const FACE = new THREE.Vector3(0.0, 0.47, 0.69), GRIP = 0.095; // where his mug is when he drinks, and how far from its middle his hands are

/** Three soft wisps over his mug. */
const createSteam = (mug) => {
  const c = document.createElement("canvas"); c.width = c.height = 32; const g = c.getContext("2d"), light = g.createRadialGradient(16, 16, 0, 16, 16, 16); light.addColorStop(0, "rgba(255,255,255,.9)"); light.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = light; g.fillRect(0, 0, 32, 32);
  const map = new THREE.CanvasTexture(c), wisps = [0, 1, 2, 3].map((i) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, color: "#b9c3cf", transparent: true, depthWrite: false, opacity: 0 })); mug.add(s); return { s, at: i / 4 }; });
  return { update(dt, much) { for (const w of wisps) { w.at = (w.at + dt * 0.42) % 1; const k = w.at; w.s.position.set(0.014 * Math.sin(k * 7 + wisps.indexOf(w) * 2), 0.15 + 0.2 * k, 0); w.s.scale.setScalar(0.04 + 0.08 * k); w.s.material.opacity = 0.42 * much * Math.sin(Math.PI * k); } } };
};

export function createWork({ desk, mascot, flash }) {
  const node = (n) => { const o = desk.getObjectByName(n); o.updateMatrix(); return o; }, screens = { monitor: node("Monitor_Screen").matrix, laptop: node("Laptop_Screen").matrix }, frame = node("Monitor").matrix, base = node("Laptop_Base").matrix, mug = node("Mug"), stands = mug.position.clone(), near = Math.atan2(stands.x - 0.33, stands.z) + 0.6, mouse = node("Mouse"), table = mouse.position.y;
  const spot = (screen, u, v) => (screen === "monitor" ? new THREE.Vector3((u - 0.5) * 0.547, 0.904 - v * 0.338, 0.06) : new THREE.Vector3((u - 0.5) * 0.42, 0.131 - v * 0.262, 0.02)).applyMatrix4(screens[screen]);
  const edge = new THREE.Vector3(0.2, 0.945, 0).applyMatrix4(frame), over = new THREE.Vector3(0, -0.25, -1).transformDirection(frame), under = new THREE.Vector3(0, -1, 0.2).transformDirection(frame), pad = new THREE.Vector3(-0.02, 0.075, 0.09).applyMatrix4(base), chin = new THREE.Vector3(0.17, 0.56, 0.62);
  // how his right hand lies on what it holds: along is where his fingers point, thumb the side of his thumb, shape how far they close
  const ahead0 = new THREE.Vector3(-0.53, -0.12, 0.84).normalize(), inside0 = new THREE.Vector3(0.84, 0, 0.53), ahead = ahead0.clone(), inside = inside0.clone(), HOLDS = { monitor: { along: over, thumb: under, shape: 0.75 }, mouse: { along: ahead, thumb: inside, shape: 0.2 } };
  const onMouse0 = new THREE.Vector3(0, 0.07, 0).addScaledVector(ahead, 0.06).addScaledVector(inside, 0.055), onMouse = onMouse0.clone(), flatMouse = mouse.quaternion.clone(), twist = new THREE.Quaternion(); // from his mouse to the middle of his closed hand, when his palm is on it
  const now = { ...REST }, eased = { turn: 0, lean: 0, shift: 0, tap: 0, L_tap: 0 }, mood = {}, pointer = new THREE.Vector2(0.5, 0.5), dot = new THREE.Vector2(0.5, 0.5), spotOn = mouse.position.clone(), yourMouse = { x: 0.5, y: 0.5, at: -9 }, speed = new THREE.Vector2(), arm = mouse.position.clone(), slide = new THREE.Vector3(), look = new THREE.Vector3();
  const hands = Object.fromEntries(["L", "R"].map((side) => [side, { place: "keys", from: KEYS[side].clone(), at: KEYS[side].clone(), out: KEYS[side].clone(), aim: new THREE.Vector3(), was: KEYS[side].clone(), k: 1, takes: 0.4 }]));
  let day = null, left = 0, clock = 0, click = 0, roll = 0, yaw = 0, move = null, blinkIn = 0, cup = 0, tip = 0, clear = false, brought = 1; const steam = createSteam(mug);

  mouse.position.set((PAD.x[0] + PAD.x[1]) / 2, table, (PAD.z[0] + PAD.z[1]) / 2);

  // Your mouse moves his. You see him from the front, so what is right for you is left for him: his pointer goes the other way, as it would on a real table.
  addEventListener("pointermove", (e) => { if (e.pointerType !== "mouse" || !day) return; yourMouse.x = e.clientX / innerWidth; yourMouse.y = e.clientY / innerHeight; yourMouse.at = clock; }, { passive: true });
  addEventListener("pointerdown", (e) => { if (e.pointerType === "mouse" && day && clock - yourMouse.at < YOURS) { click = 1; flash(0.5); } }, { passive: true });

  /** One move of his mouse, the way people do it: a quick reach along a slight curve that lands a bit off, a breath, and a small correction. */
  const glide = (u, v) => {
    const from = dot.clone(), to = new THREE.Vector2(u, v), far = from.distanceTo(to), lands = from.clone().lerp(to, chance(0.25) ? any(1.03, 1.07) : any(0.88, 0.97)), aside = new THREE.Vector2(from.y - to.y, to.x - from.x).multiplyScalar(any(-0.09, 0.09)), first = 0.14 + 0.115 * Math.log2(far / 0.06 + 1);
    pointer.copy(to); move = { t: 0, legs: [{ from, to: lands, aside, at: 0, takes: first }, { from: lands, to, aside: new THREE.Vector2(), at: first + any(0.05, 0.1), takes: any(0.15, 0.22) }] };
  };
  function* there() { while (move) yield { for: 0.03 }; yield { for: any(0.07, 0.14) }; } // until it has arrived, and the moment before he clicks

  // ---------- the beats ----------
  const at = (screen, u, v) => () => spot(screen, u, v), cursor = { row: 1, u: 0.2 };
  function* read(screen, rows, { slow = 1, every = {} } = {}) {
    for (const [v, a, b] of rows) {
      for (let u = a + 0.03; u < b; u += any(0.1, 0.17)) {
        yield { for: any(0.19, 0.31) * slow, look: at(screen, u, v), ...every };
        if (chance(0.2)) yield { for: any(0.16, 0.26) * slow, look: at(screen, Math.max(a, u - any(0.12, 0.2)), v) };
      }
      if (chance(0.3)) mascot.blink();
    }
  }
  function* type(seconds, { quick = 1, face = { face_focused: 0.55 } } = {}) {
    const line = CODE[(cursor.row = 1 + Math.floor(Math.random() * 5))]; cursor.u = line[1];
    if (chance(0.7)) yield { for: any(0.28, 0.45), look: () => look.set(any(-0.2, 0.2), 0.46, 0.6), turn: TYPING * 0.5, lean: 0.05, shift: 0, L: "keys", R: "keys", tap: quick, mood: face };
    for (let t = 0; t < seconds;) {
      const run = any(0.5, 1.3); // a burst, then a breath
      yield { for: run, look: () => spot("monitor", Math.min(line[2] + 0.1, (cursor.u += 0.0022 * quick)), line[0]), turn: TYPING, lean: 0.02, shift: 0, L: "keys", R: "keys", tap: quick, mood: face };
      const rest = any(0.12, 0.4); yield { for: rest, tap: 0 }; t += run + rest;
    }
  }
  const lines = (n) => { const i = Math.floor(Math.random() * (CODE.length - n)); return CODE.slice(i, i + n); };
  function* code() {
    yield { for: 0.3, look: at("monitor", 0.3, 0.27), turn: MONITOR, lean: 0.03, L: "keys", R: "mouse", tap: 0, mood: { face_focused: 0.45 } };
    yield* read("monitor", lines(1)); const [v, , b] = pick(CODE); yield { for: 0.12, look: at("monitor", b, v) }; glide(b, v); yield* read("monitor", lines(1)); yield* type(any(1.8, 2.8));
  }
  function* scroll() {
    yield { for: 0.42, look: at("monitor", 0.5, 0.45), turn: MONITOR, lean: 0.03, L: "keys", R: "mouse", tap: 0, mood: { face_curious: 0.35 } };
    for (let i = 0; i < 2; i++) { const [v, a, b] = pick(CODE), u = any(a, b); yield { for: any(0.14, 0.2), look: at("monitor", u, v) }; glide(u, v); yield* there(); click = 1; flash(0.5); yield { for: any(0.2, 0.35) }; for (let n = 2 + Math.floor(any(0, 3)); n--;) { roll = 1; flash(0.15); yield { for: any(0.13, 0.2), look: at("monitor", 0.35, 0.45) }; } yield* read("monitor", lines(1)); }
  }
  // something is wrong: he leans in, holds the screen, finds it, fixes it, runs it and waits
  function* bug() {
    yield { for: 0.5, look: at("monitor", 0.45, 0.5), turn: MONITOR, lean: 0.02, L: "keys", mood: { face_skeptical: 0.9 }, tap: 0 };
    yield { for: 0.6, look: at("monitor", 0.35, 0.6), turn: MONITOR - 0.14, lean: 0.19, shift: -0.12, R: "monitor", mood: { face_skeptical: 0.7, face_focused: 0.3 } };
    yield* read("monitor", [CODE[4], CODE[3], CODE[4]], { slow: 1.25 });
    yield { for: 0.55, look: at("monitor", 0.48, 0.6), mood: { face_surprised: 0.75 } }; mascot.nudge({ squash: 1.1 });
    yield* type(any(1.4, 2), { quick: 1.5, face: { face_focused: 0.8 } });
    yield { for: 0.4, look: at("monitor", 0.8, 0.12), turn: MONITOR, R: "mouse", tap: 0, mood: { face_curious: 0.4 } }; glide(0.8, 0.12); yield* there(); click = 1; flash(0.7);
    yield { for: any(0.9, 1.3), look: at("monitor", 0.5, 0.5), lean: 0.09, mood: { face_curious: 0.8 } }; flash(1.4); mascot.nudge({ squash: 1.5 });
    yield { for: 1.3, look: at("monitor", 0.5, 0.4), lean: -0.05, R: "keys", mood: { face_happy: 1 } };
  }
  function* message() {
    yield { for: 0.4, look: at("laptop", 0.2, 0.2), turn: LAPTOP, lean: 0.03, L: "laptop", R: "keys", tap: 0, mood: { face_curious: 0.5 } };
    yield* read("laptop", CHAT.slice(0, 2)); yield { for: any(0.5, 0.8), mood: { face_smile: 1 } };
    yield { for: 0.42, look: () => look.copy(pad), mood: { face_smile: 0.7 } };
    yield { for: any(1, 1.6), look: at("laptop", 0.7, 0.63), L_tap: 1 }; yield { for: 0.3, L_tap: 0 };
    yield* read("laptop", CHAT.slice(3)); yield { for: 0.4, L: "keys", mood: { face_smile: 0.4 } };
  }
  function* think() {
    yield { for: 0.35, look: at("monitor", 0.6, 0.3), turn: MONITOR * 0.7, tap: 0, mood: { face_focused: 0.5 } };
    yield { for: any(1.1, 1.6), look: () => look.set(-0.5, 1.25, 1.4), turn: -0.1, lean: -0.06, L: "chin", mood: { face_curious: 0.7 } }; mascot.blink();
    yield { for: any(0.7, 1.1), look: () => look.set(0.45, 1.2, 1.4), turn: 0.08 };
    yield { for: 0.4, look: at("monitor", 0.3, 0.4), turn: MONITOR, lean: 0.02, L: "keys", mood: { face_smile: 0.6 } };
  }
  function* visitor() { yield { for: any(1.6, 2.2), look: null, turn: 0, lean: 0, L: "keys", R: "keys", tap: 0, mood: { face_smile: 0.9 } }; }
  // he takes his mug from his own side (near: how far around it that is from the side), then holds it with both hands, drinks with his eyes shut, and looks at you over it
  function* coffee() {
    yield { for: 0.45, look: () => look.copy(mug.position), turn: 0.3, lean: 0.05, L: "mug", R: "keys", tap: 0, mood: { face_smile: 0.5 } };
    yield { for: 0.5, turn: 0.05, lean: 0.02, R: "mug", cup: 1 };
    for (let n = 0; n < 2; n++) {
      yield { for: 0.35, look: () => look.set(0, 0.7, 1.4), lean: -0.06, tilt: 1, mood: { face_happy: 1 } };
      for (let i = 0; i < 3; i++) { mascot.nudge({ squash: 0.55 }); yield { for: 0.24 }; }
      yield { for: n ? 0.7 : 0.9, look: null, lean: 0.02, tilt: 0, mood: { face_smile: 1 } };
    }
    mascot.nudge({ squash: -0.8 }); yield { for: 0.6, look: () => look.copy(stands), turn: 0.28, lean: 0.05, R: "keys", cup: 0, mood: { face_happy: 0.7 } };
    yield { for: 0.3, L: "keys", turn: 0 };
  }
  const acts = { coffee, code, scroll, bug, message, think, you: visitor, type: () => type(4) };
  function* only(name) { for (;;) yield* acts[name](); }
  function* work() { for (;;) { yield* code(); yield* coffee(); yield* scroll(); yield* bug(); yield* visitor(); yield* message(); yield* code(); yield* think(); yield* type(any(2, 3)); yield* message(); yield* scroll(); yield* visitor(); } }

  // ---------- what the beats turn into ----------
  /** From the desk to his own space: the page turns and leans him after his arms are in place, so that is taken off here. */
  const own = (v) => { v.x -= eased.shift; return v.applyAxisAngle(UP, -eased.turn).applyAxisAngle(SIDE, -eased.lean); }, way = (v, out) => out.copy(v).applyAxisAngle(UP, -eased.turn).applyAxisAngle(SIDE, -eased.lean);
  const place = (side, name, out) => {
    const i = side === "L" ? 0 : 1, beat = clock * (8.5 + i * 1.3) * (1 + 0.25 * Math.max(0, eased.tap - 1)) + i, tap = 0.035 * Math.max(0, Math.sin(beat));
    if (name === "mouse") return out.copy(spotOn).add(onMouse).setY(table + onMouse.y - 0.006 * click);
    if (name === "mug") return out.copy(mug.position).add(slip.set(side === "L" ? GRIP + 0.045 * Math.max(0, 1 - 1.5 * cup) : -GRIP, 0.065, 0.02).applyAxisAngle(UP, near * (1 - cup)));
    if (name === "monitor") return out.copy(edge); if (name === "chin") return out.copy(chin).setY(chin.y + 0.012 * Math.sin(clock * 5));
    if (name === "laptop") { out.copy(pad); out.y += tap * eased.L_tap; out.x += 0.03 * Math.sin(clock * 2.3) * eased.L_tap; return out; }
    out.copy(KEYS[side]); out.x = side === "L" ? Math.max(0.02, out.x + 0.8 * Math.min(0, eased.shift)) : Math.min(-0.02, out.x + 0.8 * Math.max(0, eased.shift)); out.y += tap * Math.min(1, eased.tap); out.x += 0.035 * Math.sin(clock * 1.9 + i * 2) * Math.min(1, eased.tap); return out;
  };
  const led = { look: () => spot("monitor", pointer.x, pointer.y), turn: MONITOR, lean: 0.03, shift: 0, L: "keys", R: "mouse", tap: 0, L_tap: 0, mood: { face_curious: 0.35 } }; let does = now;
  const slip = new THREE.Vector3(), target = new THREE.Vector3(), seen = new THREE.Vector3(), grip = { close: 0, shape: 0, along: new THREE.Vector3(), thumb: new THREE.Vector3() }, lies = { along: ahead.clone(), thumb: inside.clone(), shape: 0 };
  return {
    /** Added to how the page holds him: turned, leaning forward, and moved to the side. */
    get turn() { return eased.turn; }, get lean() { return eased.lean; }, get shift() { return eased.shift; },
    /** What he looks at, or null for whoever is there. */
    get gaze() { return day && does.look ? own(seen.copy(does.look())) : null; },
    /** How much longer than normal his arms may get: the top of the screen is far. */
    get long() { return 2.9 + 0.7 * grip.close; },
    /** His mug is back on the table. */
    get free() { return clear; },
    /** One act over and over, to look at it closely. */
    begin(name) { day = only(name); left = 0; },
    /** Where his mouse is. */
    get mouse() { return mouse.position; }, get yaw() { return yaw; },
    /** Where a hand should be on the desk. */
    goal: (side) => hands[side].at,
    /** Where a hand is. */
    hand: (side) => hands[side].out,
    /** How his right hand closes, for the top of the screen. */
    get grip() { return grip; },
    /** on: he is at the desk with his headset on. */
    update(dt, on, leave = false) {
      clock += dt; if (on && !day) { day = work(); left = 0; } if (!on && day) { day = null; Object.assign(now, REST); }
      const yours = day && clock - yourMouse.at < YOURS; if (yours) { pointer.set(1 - yourMouse.x, 1 - yourMouse.y); led.lean = 0.03 + 0.1 * yourMouse.y; led.turn = MONITOR + 0.05 * (yourMouse.x - 0.5); led.shift = 0.05 * (yourMouse.x - 0.5); move = null; } does = yours ? led : now; // while you move it his own day waits
      if (cup > 0.02 && (does.L !== "mug" || leave)) does = { ...does, L: "mug", cup: 0, tilt: 0 }; clear = cup < 0.02; // he never lets go of his mug in the air
      if (hands.L.place === "mug" && hands.L.k === 1 || cup > 0) { const to = does.cup || 0; cup = Math.min(1, Math.max(0, cup + Math.sign(to - cup) * dt / 0.5)); if (Math.abs(to - cup) < dt / 0.4) cup = to; } tip += ((cup > 0.8 ? does.tilt || 0 : 0) - tip) * (1 - Math.exp(-dt * 9));
      { const k = cup * cup * (3 - 2 * cup); mug.position.lerpVectors(stands, FACE, k); mug.position.y += 0.1 * Math.sin(Math.PI * k) + 0.07 * tip; mug.position.z -= 0.03 * tip; mug.rotation.set(-0.95 * tip, 0.5 * k, 0); steam.update(dt, 1 - tip); }
      if (day && !yours && mascot.state === "neutral") for (left -= dt; left <= 0;) { const was = now.turn; Object.assign(now, day.next().value); left += now.for; if (Math.abs(now.turn - was) > 0.25) blinkIn = 0.12; }
      if (blinkIn > 0 && (blinkIn -= dt) <= 0) mascot.blink();
      for (const [k, speed] of [["turn", 5.5], ["lean", 5], ["shift", 5], ["tap", 14], ["L_tap", 14]]) eased[k] += (does[k] + (k === "shift" ? (CLOSER[does.R] || 0) + (CLOSER[does.L] || 0) : 0) - eased[k]) * (1 - Math.exp(-dt * speed));
      for (const k of new Set([...Object.keys(mood), ...Object.keys(does.mood)])) { mood[k] = (mood[k] || 0) + ((does.mood[k] || 0) - (mood[k] || 0)) * (1 - Math.exp(-dt * 11)); if (mood[k] < 0.004 && !does.mood[k]) delete mood[k]; } mascot.mood = mood;
      click *= Math.exp(-dt * 11); roll *= Math.exp(-dt * 13); const holds = hands.R.place === "mouse" && hands.R.k === 1; if (holds) {
        if (move) { move.t += dt; slide.set(dot.x, dot.y, 0); for (const leg of move.legs) if (move.t >= leg.at) { const s = reach(Math.min(1, (move.t - leg.at) / leg.takes)); dot.lerpVectors(leg.from, leg.to, s).addScaledVector(leg.aside, Math.sin(Math.PI * s)); } speed.set(dot.x - slide.x, dot.y - slide.y).divideScalar(Math.max(dt, 0.001)); const last = move.legs[1]; if (move.t > last.at + last.takes) move = null; }
        else for (let n = 0; n < 4; n++) { const h = dt / 4; speed.x += ((pointer.x - dot.x) * 676 - speed.x * 50) * h; speed.y += ((pointer.y - dot.y) * 676 - speed.y * 50) * h; dot.addScaledVector(speed, h); } // your hand's move, with the weight of his
      }
      spotOn.set(PAD.x[1] + (PAD.x[0] - PAD.x[1]) * dot.x, table, PAD.z[1] + (PAD.z[0] - PAD.z[1]) * dot.y); const far = Math.hypot(spotOn.x, spotOn.z); if (far < PAD.keys) { spotOn.x *= PAD.keys / far; spotOn.z *= PAD.keys / far; } // never onto the keyboard
      // the wrist goes first and the forearm catches up: small moves are all wrist, big ones turn around his elbow
      arm.lerp(spotOn, 1 - Math.exp(-dt * 7)); const bend = Math.atan2(spotOn.x - ELBOW[0], spotOn.z - ELBOW[1]) - STRAIGHT + THREE.MathUtils.clamp((spotOn.x - arm.x) * 3.2, -0.3, 0.3); yaw += (bend - yaw) * (1 - Math.exp(-dt * 26));
      ahead.copy(ahead0).setY(ahead0.y - 0.2 * click - 0.16 * roll).normalize().applyAxisAngle(UP, yaw); inside.copy(inside0).applyAxisAngle(UP, yaw); onMouse.copy(onMouse0).applyAxisAngle(UP, yaw);
      if (holds) { mouse.quaternion.copy(flatMouse).premultiply(twist.setFromAxisAngle(UP, yaw)); mascot.hands.palm("R", slide); slide.sub(onMouse).setY(table); mouse.position.lerp(slide, 1 - Math.exp(-dt * 30)); } // it goes where his hand really is
      for (const side of ["L", "R"]) {
        const h = hands[side]; if (does[side] !== h.place) { h.place = does[side]; h.from.copy(h.at); h.k = 0; h.takes = 0.3 + 0.28 * Math.min(1, h.at.distanceTo(place(side, h.place, target))); }
        h.k = Math.min(1, h.k + dt / h.takes); h.at.lerpVectors(h.from, place(side, h.place, target), reach(h.k)); if (h.k < 1) h.at.y += 0.09 * Math.sin(Math.PI * reach(h.k));
        // his arm bends its own way and ends a little off: what is missing is added until he touches it
        if (day) h.aim.addScaledVector(mascot.hands.palm(side, target).sub(h.was).negate(), 1 - Math.exp(-dt * 16)).clampLength(0, 0.45); else h.aim.multiplyScalar(Math.exp(-dt * 9));
        h.was.copy(h.at); own(h.out.copy(h.at).add(h.aim));
      }
      if (hands.L.place === "mug" && cup > 0) { mascot.hands.palm("L", slide).sub(slip.set(GRIP + 0.045 * Math.max(0, 1 - 1.5 * cup), 0.065, 0.02).applyAxisAngle(UP, near * (1 - cup))); brought += ((cup < 1 ? 1 : 0) - brought) * (1 - Math.exp(-dt * 7)); mug.position.lerp(slide, Math.min(1, 5 * cup) * brought); } else brought = 1; // it goes with his hand, never ahead of it
      const held = HOLDS[hands.R.place], k = 1 - Math.exp(-dt * 14); grip.close += ((held ? 1 : 0) - grip.close) * k; if (held) { const jump = grip.close < 0.1 ? 1 : grip.close > 0.95 ? 1 - Math.exp(-dt * 32) : k; lies.along.lerp(held.along, jump); lies.thumb.lerp(held.thumb, jump); lies.shape += (held.shape - lies.shape) * jump; }
      grip.shape = lies.shape * grip.close; way(lies.along, grip.along); way(lies.thumb, grip.thumb);
    },
  };
}
