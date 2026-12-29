import * as THREE from "three";
import { createPieces } from "./pieces.js";

// The tools. He turns his keyboard away behind the monitor, fetches his toolbox from behind the desk, sets it down in front of him, floats up so you can see him and opens it.
// That is one clock, forwards and backwards. Once the box is open he takes one tool after another out of it, shows it to you and throws it. What you point at in the list is next.
// He is nervous about it: he bounces, sweats, looks at you and away, and now and then a tool almost slips out of his hand.
// Everything he carries turns with him, so his hands only have to stay where they are.
const clamp = (v) => Math.min(1, Math.max(0, v)), part = (t, a, b) => clamp((t - a) / (b - a)), soft = (x) => x * x * (3 - 2 * x), glide = (x) => x ** 3 * (x * (6 * x - 15) + 10), mix = (a, b, k) => a + (b - a) * k, any = (a, b) => a + Math.random() * (b - a);
const UP = new THREE.Vector3(0, 1, 0), SIDE = new THREE.Vector3(1, 0, 0), SIDES = { L: 1, R: -1 };
// in seconds. BACK: how much faster he puts it all back. SHUT: the box is on the desk and closed, as he leaves it when he goes on
const TAKE = [0, 0.22], AWAY = [0.16, 0.8], ROUND = [0.8, 1.5], GRAB = [1.3, 1.58], LIFT = [1.56, 2.06], BRING = [1.84, 2.6], SET = [2.5, 2.86], RISE = [2.9, 3.4], LIDS = [3.04, 3.44], END = 3.5, BACK = 1.7, SHUT = LIDS[0];
const ASIDE = -1.46, BEHIND = 2.4, STANDS = 0.76, TABLE = 0.43, OVER = 1.02, HIGH = 0.74, LOW = 0.2, FLOAT = 0.6, FAR = 0.815, OPEN = 1.74; // ASIDE and BEHIND: how far he turns for the keyboard and for the box. STANDS and FAR: how far from him the box is, on the floor and on the desk. OVER: how high he carries it, HIGH how high he floats then, LOW as he sets it down and FLOAT at the end
const KEYS = { L: new THREE.Vector3(0.33, 0.475, 0.6), R: new THREE.Vector3(-0.33, 0.475, 0.6) }, HOLD = new THREE.Vector3(0.345, 0.15, -0.08), EDGE = new THREE.Vector3(0.17, 0.03, 0.2);
// one tool: how long each part takes. NEXT: when his other hand starts
const DIP = 0.26, OUT = 0.56, SHOW = 1.02, WIND = 1.18, LET = 1.27, DONE = 1.62, NEXT = 1.12, WAITS = new THREE.Vector3(0.42, 1.12, 0.48), RIM = new THREE.Vector3(0.15, 0.74, 0.76), SHOWN = new THREE.Vector3(0.52, 1.3, 0.4), COCKED = new THREE.Vector3(0.52, 1.4, 0.14), THROWN = new THREE.Vector3(0.36, 1.28, 0.6), FALL = 5.4;
const DROP = new THREE.SphereGeometry(0.02, 10, 8).scale(0.8, 1.25, 0.8), WET = new THREE.MeshStandardMaterial({ color: "#9fdcff", roughness: 0.1, emissive: "#3aa0e8", emissiveIntensity: 0.35 });

export function createToolbox({ box, desk, scene, mascot, reflections, tools, sound, said, dark }) {
  const pieces = createPieces({ reflections, dark }), keyboard = desk.getObjectByName("Keyboard"), lid = box.getObjectByName("Lid"), handle = box.getObjectByName("Handle"), { hands } = mascot;
  const home = keyboard.position.clone(), crate = new THREE.Group(); crate.add(box); box.rotation.y = Math.PI; scene.add(crate); /* it opens towards him, so you see its back */ let t = 0, clock = 0, order = 0, turnNow = 0, heard = 0, make = 0, asked = null, last = "R";
  const now = { turn: 0, lean: 0, rise: 0, ahead: 0 }, mood = {}, flying = [], turns = { L: null, R: null }, seen = new THREE.Vector3(), look = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), palm = new THREE.Vector3(), quick = new THREE.Vector3(); let eyes = null, follow = null, nerves = 0, glance = 0, hop = 0, bounce = 0, bow = 0, idle = false, frames = 0;
  const arm = Object.fromEntries(["L", "R"].map((s) => [s, { at: KEYS[s].clone(), was: KEYS[s].clone(), aim: new THREE.Vector3(), out: new THREE.Vector3() }]));
  const flip = (v, s) => a.copy(v).setX(v.x * SIDES[s]);
  /** A place on the box, where the box is now. */
  const onBox = (v, s) => flip(v, s).applyMatrix4(crate.matrix);
  /** Where he lifts the lid: near its front edge, which comes up towards him. */
  const onLid = (s) => lid.localToWorld(b.copy(EDGE).setX(-EDGE.x * SIDES[s]));
  const stage = () => {
    const away = glide(part(t, ...AWAY)), round = glide(part(t, ...ROUND)), bring = glide(part(t, ...BRING)), set = soft(part(t, ...SET)), up = soft(part(t, ...LIFT)), bow = soft(part(t, GRAB[0], GRAB[1])) * (1 - up);
    now.turn = mix(mix(ASIDE * away, BEHIND, round), 0, bring); now.lean = 0.1 * Math.sin(Math.PI * part(t, ...AWAY)) + 0.32 * bow + (0.16 + 0.1 * set) * up * (1 - soft(part(t, ...RISE))) + 0.1 * soft(part(t, ...RISE)); now.rise = mix(mix(HIGH * up, LOW, set), FLOAT, soft(part(t, ...RISE))); now.ahead = 0;
    keyboard.rotation.y = ASIDE * away; keyboard.position.copy(home); const out = 0.07 * away; keyboard.position.x += Math.sin(ASIDE * away) * out; keyboard.position.z += Math.cos(ASIDE * away) * out; keyboard.position.y += 0.13 * Math.sin(Math.PI * away);
    const turned = t < LIFT[0] ? BEHIND : now.turn, far = mix(STANDS, FAR, bring); crate.position.set(Math.sin(turned) * far, mix(OVER * up, TABLE, set), Math.cos(turned) * far); crate.rotation.y = turned; crate.updateMatrix();
    const k = part(t, ...LIDS), open = OPEN * (k === 1 ? 1 : 1 + 2.4 * (k - 1) ** 3 + 1.4 * (k - 1) ** 2) * (k > 0 ? 1 : 0); lid.rotation.x = -open; handle.rotation.x = -1.45 * soft(part(t, SET[1], LIDS[0] + 0.12)); crate.updateMatrixWorld(true);
  };
  /** Where his hands belong until the box is open. */
  const carry = (s, from) => {
    const { at } = arm[s];
    if (t < AWAY[1]) { at.copy(KEYS[s]).add(a.set(0, keyboard.position.y - home.y, 0)).applyAxisAngle(UP, keyboard.rotation.y); if (t < TAKE[1]) at.lerp(from, 1 - soft(part(t, ...TAKE))); return at; }
    if (t < GRAB[1]) { const k = soft(part(t, AWAY[1], GRAB[1])); a.set(0.42 * SIDES[s], 0.55, 0.52).applyAxisAngle(UP, now.turn); at.copy(KEYS[s]).applyAxisAngle(UP, now.turn).multiplyScalar((1 - k) ** 2).addScaledVector(a, 2 * k * (1 - k)); return at.addScaledVector(k < 1 && now.turn !== BEHIND ? flip(HOLD, s).add(quick.set(0, 0, STANDS)).applyAxisAngle(UP, now.turn) : onBox(HOLD, s), k * k); }
    at.copy(onBox(HOLD, s)); if (t < SET[1]) return at; const k = soft(part(t, SET[1], LIDS[0] + 0.04)); at.lerp(onLid(s), k); return at.lerp(flip(WAITS, s), soft(part(t, LIDS[0] + 0.12, END)));
  };
  // ---------- one tool after another ----------
  const pick = () => { let tool = asked; asked = null; for (let i = 0; !tool && i < tools.length; i++) { const next = tools[order++ % tools.length]; if (pieces.get(next)) tool = next; } return tool; };
  const start = (s) => { turns[s] = { u: 0, slips: Math.random() < 0.28, tool: null, piece: null, next: false, spin: any(-0.5, 0.5) }; last = s; };
  const toss = (job, s) => {
    const { piece } = job; flying.push({ piece, v: new THREE.Vector3(any(0.1, 1.25) - 0.35 * SIDES[s], any(1.5, 2.3), any(1.6, 3)), w: new THREE.Vector3(any(-7, 7), any(-6, 6), any(-5, 5)), age: 0 }); follow = piece; job.piece = null; mascot.nudge({ squash: -0.7, z: 0.9 }); mascot.flickLeaf(quick.set(0.4, 0.3, 1.4));
  };
  const drops = (from) => { for (let i = 0; i < 3; i++) { const piece = new THREE.Mesh(DROP, WET); piece.scale.setScalar(any(0.6, 1.1)); piece.position.copy(from).add(quick.set(any(-0.3, 0.3), any(0.1, 0.3), 0.3)); scene.add(piece); flying.push({ piece, v: new THREE.Vector3(any(-1.6, 1.6), any(1.2, 2.2), any(0.2, 1)), w: new THREE.Vector3(), age: 0 }); } };
  const serve = (dt) => {
    nerves += (1 - nerves) * (1 - Math.exp(-dt * 2)); const hurry = asked ? 1.5 : 1.12, beat = Math.abs(Math.sin(clock * 5.2)); const leant = now.lean; now.rise += bounce = 0.055 * nerves * beat; if (beat < 0.12 && hop > 0.12) mascot.nudge({ squash: 0.42 * nerves }); hop = beat; if (!turns.L && !turns.R && !idle) start(last === "R" ? "L" : "R");
    for (const s of ["R", "L"]) {
      const job = turns[s], { at } = arm[s]; if (!job) { at.copy(flip(WAITS, s)); at.y += 0.012 * Math.sin(clock * 2.6 + SIDES[s]); continue; }
      job.u += dt * hurry; const { u } = job;
      if (u >= DIP && !job.tool) { job.tool = pick(); if (!job.tool) { job.u = DIP * 0.7; continue; } job.piece = pieces.get(job.tool); scene.add(job.piece); said(job.tool); }
      if (u < DIP) { const k = soft(u / DIP); at.copy(flip(WAITS, s)).lerp(b.copy(RIM).setX(RIM.x * SIDES[s]), k); }
      else if (u < OUT) { const k = soft(part(u, DIP, OUT)); at.copy(flip(RIM, s)).lerp(b.copy(SHOWN).setX(SHOWN.x * SIDES[s]), k); at.y += 0.1 * Math.sin(Math.PI * k); }
      else if (u < SHOW) { const k = part(u, OUT, SHOW); at.copy(flip(SHOWN, s)); if (job.slips) { at.x += 0.07 * Math.sin(k * 19) * (1 - k); at.y += 0.09 * Math.sin(k * Math.PI * 4) * (1 - k); } } else if (u < WIND) at.copy(flip(SHOWN, s)).lerp(b.copy(COCKED).setX(COCKED.x * SIDES[s]), soft(part(u, SHOW, WIND)));
      else if (u < LET) at.copy(flip(COCKED, s)).lerp(b.copy(THROWN).setX(THROWN.x * SIDES[s]), part(u, WIND, LET) ** 1.4); else at.copy(flip(THROWN, s)).lerp(b.copy(WAITS).setX(WAITS.x * SIDES[s]), soft(part(u, LET, DONE)));
      at.x += 0.007 * nerves * Math.sin(clock * 47 + SIDES[s]); at.y += 0.007 * nerves * Math.sin(clock * 53) + 0.055 * nerves * beat; // his hands tremble and bounce along
      if (job.piece) {
        const out = soft(part(u, DIP, OUT)), { piece } = job; hands.palm(s, palm); palm.x += 0.05 * SIDES[s]; palm.y += 0.135; palm.z += 0.045; a.set(0.1 * SIDES[s], 0.52, FAR); piece.position.lerpVectors(a, palm, Math.min(1, out * 1.2)); piece.position.y += 0.12 * Math.sin(Math.PI * Math.min(1, out * 1.2)); piece.scale.setScalar(mix(0.35, 1, out));
        piece.rotation.set(0.12, job.spin + 2.6 * (1 - out) * SIDES[s] + 0.35 * Math.sin((u - OUT) * 3.4), 0.1 * SIDES[s] - 0.9 * soft(part(u, SHOW, WIND)) * SIDES[s] * 0.4); 
        if (job.slips && u > OUT && u < SHOW) { const k = part(u, OUT, SHOW), up = Math.abs(Math.sin(k * Math.PI * 3)) * (1 - 0.6 * k); piece.position.y += 0.2 * up; piece.position.x += 0.05 * Math.sin(k * 14); piece.rotation.z += 0.9 * Math.sin(k * 16) * (1 - k); }
        if (u >= LET) { toss(job, s); drops(quick.set(0, 1.5, 0.1)); }
      }
      if (u >= NEXT && !job.next && !idle) { job.next = true; const other = s === "L" ? "R" : "L"; if (!turns[other]) start(other); } if (u >= DONE) turns[s] = null;
    }
    const holding = turns[last]?.piece || turns[last === "L" ? "R" : "L"]?.piece; eyes = holding ? (glance < 0.55 ? holding : null) : (follow && flying.find((f) => f.piece === follow)?.age < 0.45 ? follow : null);
    // worried all along, startled when one slips, relieved for a moment when it is gone
    const job = turns[last], face = { sweat: 1, face_sad: job && job.u > DIP && job.u < LET ? 0.42 : 0.3, face_surprised: job?.slips && job.u > OUT && job.u < SHOW ? 0.8 : 0.22, face_smile: job && job.u > LET ? 0.5 : 0.1 };
    for (const k in face) mood[k] = (mood[k] || 0) + (face[k] - (mood[k] || 0)) * (1 - Math.exp(-dt * 12)); if ((glance -= dt) < 0) { glance = any(0.35, 0.8); if (Math.random() < 0.14) mascot.blink(); }
    now.lean += 0.12 * Math.max(...Object.values(turns).map((j) => (j ? Math.sin(Math.PI * part(j.u, 0, OUT)) : 0))) - 0.1 * Math.max(...Object.values(turns).map((j) => (j ? Math.sin(Math.PI * part(j.u, SHOW, LET + 0.1)) : 0)));
    const wantTurn = eyes ? THREE.MathUtils.clamp(eyes.position.x * 0.34, -0.24, 0.24) : 0; turnNow += (wantTurn - turnNow) * (1 - Math.exp(-dt * 6)); now.turn += turnNow; bow = now.lean - leant;
  };
  const drop = (dt) => { for (const s of ["L", "R"]) { const job = turns[s]; if (job?.piece) { job.piece.scale.multiplyScalar(Math.exp(-dt * 16)); job.piece.position.lerp(a.set(0, 0.5, FAR), 1 - Math.exp(-dt * 12)); if (job.piece.scale.x > 0.05) continue; scene.remove(job.piece); } turns[s] = null; } eyes = null; nerves = 0; const calms = Math.exp(-dt * 9); now.rise += bounce *= calms; now.lean += bow *= calms; turnNow *= Math.exp(-dt * 8); now.turn += turnNow; for (const k in mood) mood[k] *= Math.exp(-dt * 10); };
  stage();
  return {
    get turn() { return now.turn; }, get lean() { return now.lean; }, get rise() { return now.rise; }, get busy() { return t > 0; }, get open() { return t === END; }, get mood() { return mood; }, get at() { return t; }, crate, pieces,
    /** Nothing is on its way: the box is behind the desk, or shut on top of it. */
    get put() { return t === 0 || t === SHUT; }, shut() { t = SHUT; stage(); },
    set visible(v) { crate.visible = v; if (!v) { flying.splice(0).forEach((f) => scene.remove(f.piece)); } },
    /** You point at a tool: it is the next one out. */
    ask(id) { const tool = tools.find((x) => x.id === id); if (!tool) return; if (turns[last]?.tool === tool && turns[last].piece) { asked = null; return; } pieces.ready(tool, tools.indexOf(tool)); asked = tool; },
    /** Makes the pieces one by one while he is still on his way. */
    prepare() { if (frames++ % 3 === 0 && make < tools.length) { pieces.ready(tools[make], make); make++; } },
    /** He lets go of what he holds and takes nothing else, because he needs his hands. */
    let() { idle = true; for (const s of ["L", "R"]) { const piece = turns[s]?.piece; if (piece) flying.push({ piece, v: new THREE.Vector3(0.7 * SIDES[s], 0.9, 0.7), w: new THREE.Vector3(any(-4, 4), any(-4, 4), any(-4, 4)), age: 0 }); turns[s] = null; } eyes = null; },
    jump() { t = bounce = bow = 0; idle = false; for (const s of ["L", "R"]) { if (turns[s]?.piece) scene.remove(turns[s].piece); turns[s] = null; } asked = null; stage(); },
    /** on: you are at the tools. near: 1 there, 0 where everything has to be back in its place, however fast you leave. */
    update(dt, on, near, goes = false) { // goes: he is about to leave the desk
      const was = t; if (goes) { const to = t > SET[0] ? SHUT : 0; t = t < to ? Math.min(to, t + dt) : Math.max(to, t - dt * BACK); } else t = Math.min(END * near, Math.max(0, t + dt * (on ? 1 : -BACK))); clock += dt; stage(); follow = t ? follow : null;
      if (on) { for (const at of [SET[1], LIDS[0] + 0.1]) if (was < at && t >= at) { sound("click"); if (at === SET[1]) mascot.nudge({ squash: 1.2 }); } }
      for (let i = flying.length; i--;) { const f = flying[i]; f.age += dt; f.v.y -= FALL * dt; f.piece.position.addScaledVector(f.v, dt); f.piece.rotation.x += f.w.x * dt; f.piece.rotation.y += f.w.y * dt; f.piece.rotation.z += f.w.z * dt; if (f.piece.position.y < -2.6 || f.age > 3) { scene.remove(f.piece); flying.splice(i, 1); } }
      if (t === END && on && !goes) serve(dt); else drop(dt);
    },
    /** Where his hands go. from: where they were at work. body: how the page turns, leans and moves him after his arms are in place. */
    hold(dt, from, body) {
      for (const s of ["L", "R"]) {
        const h = arm[s]; if (t < END) carry(s, from(s)); if (h.at.distanceTo(h.was) < 0.35) h.aim.addScaledVector(hands.palm(s, palm).sub(h.was).negate(), 1 - Math.exp(-dt * 16)).clampLength(0, 0.4);
        h.was.copy(h.at); hands.hold(s, h.out.copy(h.at).add(h.aim).sub(a.set(body.shift, now.rise, 0)).applyAxisAngle(UP, -body.turn).applyAxisAngle(SIDE, -body.lean));
      }
    },
    /** What he looks at. */
    get gaze() { if (!t) return null; if (t === END) return eyes ? look.copy(eyes.position).sub(a.set(0, now.rise, 0)).setZ(Math.max(0.9, eyes.position.z)) : null; return t < AWAY[1] ? null : t < SET[1] ? null : seen.set(0, 0.4, 1.1); },
  };
}
