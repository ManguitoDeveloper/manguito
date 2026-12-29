import * as THREE from "three";
import { ORDERS } from "./crew.js";

// The projects. Their cards stand on one line that slides by. The scroll stops at each one, and he glides along under them and reacts to it. He arrives on foot, so to say: out of one side of the window and in at the other.
// Every reaction goes like a person's: first his eyes find the card, then he gathers himself, then it shows, and then he calms down.
const clamp = (v) => Math.min(1, Math.max(0, v)), part = (t, a, b) => clamp((t - a) / (b - a)), soft = (x) => x * x * (3 - 2 * x), glide = (x) => x ** 3 * (x * (6 * x - 15) + 10), mix = (a, b, k) => a + (b - a) * k;
const BODY = 0.95, AWAY = 0.9, OUT = 0.65, IN = 0.95, BACK = 0.85; // AWAY: how far past the edge he is out of sight. OUT and IN: seconds to leave and to arrive. BACK: how far he moves back from his desk, in his own size
/** Up from a to b, there until c, back down at d. */
const there = (t, a, b, c, d) => soft(part(t, a, b)) * (1 - soft(part(t, c, d)));
/** From 0 to 1 with a small jump past it, and how far something gives and swings back when it gets heavier. */
const spring = (t) => (t <= 0 ? 0 : 1 - Math.exp(-11 * t) * (Math.cos(17 * t) + 0.65 * Math.sin(17 * t))), swing = (t) => (t <= 0 ? 0 : Math.exp(-6 * t) * Math.sin(13 * t));
/** How a hand is turned: where its fingers and its thumb point. */
const held = (along, thumb) => { const y = new THREE.Vector3(...along).normalize(), x = new THREE.Vector3(...thumb); x.addScaledVector(y, -x.dot(y)).normalize(); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, x.clone().cross(y))); };
const FLAT = held([-0.12, 1, -0.12], [1, 0.1, 0]), CUP = held([-0.35, 0.92, 0.25], [1, 0.3, 0]), THROW = held([0, 0.9, -0.45], [1, 0, 0]), AFTER = held([0.1, 0.45, 0.9], [1, 0, 0]), AIM = new THREE.Quaternion(), SWUNG = new THREE.Vector3(0.74, 0.66, 0.2), RAISED = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(1, -0.8, 0), 0.7], FIST = { down: [new THREE.Vector3(0.45, -0.25, 0.85), new THREE.Vector3(-0.3, 1, 0.3)], up: [new THREE.Vector3(0.1, 1, 0.2), new THREE.Vector3(-0.9, 0, 0.45)] }; // RAISED: his free fist: where its fingers and its thumb point, where his elbow points and how much it bends. FIST: low in front of him, and up behind him
const SHOWS = 1.2; // when the ball comes out of the light
const CARD = new THREE.Vector3(0.25, 2.2, 1.6), YOU = new THREE.Vector3(0, 0.62, 3), LEFT = new THREE.Vector3(-2.6, 0.6, 1.4), OPEN = new THREE.Vector3(-0.7, 0.25, 1.6), HAND = new THREE.Vector3(), PLACE = new THREE.Vector3();

/** beats: [when, what he does]. move: where he goes, in his own size. look: at what. ends: when he is himself again. lift: how high his free hand is, on the right of the page; his wink lifts the other one, which is behind the card then. hand: where his other hand goes, holds: how much of the ball is in it, throws: when he lets it go, tall: how far the ball is stretched up, open: how far that hand is turned to hold it, turned: which way, big: how close to you it seems, reach: how much longer his arm gets, fit: how far his fingers have closed around the ball, other: where his other hand swings, closed, lights: when it lights up and how much. */
export const ACTS = {
  // he greets you like the man on the card: one hand waves, the other one gives a thumbs up
  greet: { ends: 4.4, beats: [[0.35, "gather"], [0.55, "wavethumb"]], look: (t) => (t < 0.55 ? CARD : YOU), move: (t, card) => { const k = there(t, 0.45, 0.95, 3.5, 4.2); return { x: Math.max(0.06, 0.86 - card.edge) * k, y: 0.05 * k }; } },
  // his agents get their orders: he takes out a megaphone and calls them, little manguitos pop up in a row, salute and go to work on the card (crew.js). He makes room for them when there is little
  orders: { ends: ORDERS.over, crew: true, beats: [[0.35, "megaphone"], [ORDERS.call - 0.14, "gather"], [ORDERS.call, "shout"], [ORDERS.straight - 0.1, "shout"], [ORDERS.go - 0.12, "gather"], [ORDERS.go, "point"], [ORDERS.again - 0.1, "gather"], [ORDERS.again, "shout"], [ORDERS.again + 0.95, "away"]], look: (t) => (t < 0.35 ? CARD : t > ORDERS.again + 1 ? YOU : null), move: (t, card) => ({ x: -card.back * there(t, 0.3, 0.8, ORDERS.again + 0.9, ORDERS.over - 0.05) }) },
  // he looks the building over, writes down what he finds, and shows you the page with its code
  notes: { ends: 6.4, beats: [[0.35, "clipboard"], [1.5, "write"], [1.75, "write"], [2, "write"], [2.9, "write"], [3.1, "write"], [3.35, "write"], [3.6, "write"], [4.1, "gather"], [4.2, "stamp"], [6, "away"]], look: (t) => (t < 1.35 || (t > 2.25 && t < 2.85) ? CARD : t > 4.2 ? YOU : null), move: (t, card) => { const k = there(t, 0.3, 0.9, 5.6, 6.3); return { x: Math.min(0.12, card.edge * 0.1) * k, y: 0.05 * there(t, 2.2, 2.45, 2.7, 2.9), turn: 0.12 * there(t, 2.2, 2.45, 2.75, 2.9) }; } },
  // a game: he shows you his open palm, a ball stretches out of the light in front of it and his hand closes around it, and he throws it at you with his whole body
  ball: { ends: 5.4, beats: [[0.4, "gather"], [SHOWS + 0.12, "excited"], [2.3, "gather"], [3.75, "giggle"]], look: (t) => (t < 0.4 ? CARD : t < SHOWS + 0.4 ? OPEN : YOU), hand: (t) => {
    if (t < 0.42 || t > 3.55) return null; const at = HAND.set(-0.5, 0.2, 0.05), to = (x, y, z, a, b) => at.lerp(PLACE.set(x, y, z), soft(part(t, a, b)));
    to(-0.72, 0.7, 0.66, 0.42, 0.95); at.y -= 0.04 * there(t, 0.92, 1.08, 1.1, 1.26) + 0.07 * swing(t - SHOWS); to(-0.62, 0.84, -0.02, 1.95, 2.28); to(-0.42, 0.32, 1.1, 2.3, 2.44); return at;
  }, other: (t) => { if (t < 2 || t > 3.5) return null; return PLACE.set(0.56, 0.3, 0.2).lerp(SWUNG, soft(part(t, 2.28, 2.5))); },
  open: (t) => there(t, 0.45, 0.85, 3.4, 3.7), turned: (t, aim) => aim.slerpQuaternions(FLAT, CUP, soft(part(t, SHOWS - 0.04, SHOWS + 0.16))).slerp(THROW, soft(part(t, 1.95, 2.28))).slerp(AFTER, soft(part(t, 2.44, 2.62))), reach: (t) => 0.55 * there(t, 0.5, 0.95, 1.95, 2.2) + 1.1 * there(t, 2.3, 2.44, 3.3, 3.65), fit: (t) => soft(part(t, SHOWS - 0.04, SHOWS + 0.12)), big: (t) => there(t, 0.5, 0.95, 3.3, 3.65) + 0.5 * there(t, 2.3, 2.44, 3.3, 3.65), holds: (t) => spring(t - SHOWS - 0.05), tall: (t) => spring((t - SHOWS) * 1.15), lights: [[SHOWS, 1]], throws: 2.44,
  move: (t) => { const show = there(t, 0.4, 0.95, 1.85, 2.25), wind = there(t, 1.95, 2.28, 2.3, 2.42), over = there(t, 2.3, 2.46, 3.25, 3.75); return { turn: 0.1 * show - 0.38 * wind + 0.42 * over, roll: 0.04 * show - 0.12 * wind + 0.17 * over, bow: 0.05 * show - 0.14 * wind + 0.34 * over, y: 0.05 * wind + 0.05 * over }; } },
  // not his to tell: he checks that nobody is looking, slips behind the card, peeks out from it and winks. With room beside the card he leans out from its right side; on a phone he hangs from it upside down
  hide: { ends: 5.4, behind: 0.9, lift: (t, card) => (card.room > 0.85 && t > 2.65 && t < 4.4 ? there(t, 2.7, 3.05, 4, 4.35) : null), beats: [[0.75, "gather"], [2.65, "wink"]], look: (t) => (t < 0.4 ? LEFT : t < 0.85 ? CARD : t < 1.8 ? null : YOU), move: (t, card) => {
    const gone = there(t, 0.9, 1.6, 4.4, 5.3), peek = there(t, 1.95, 2.45, 4.05, 4.45);
    if (card.room > 0.85) return { x: there(t, 0.7, 1.25, 4.5, 5.2) * (card.right + mix(-0.6, 0.27, peek)), y: gone * (card.bottom + 0.75), roll: -0.27 * peek, turn: 0.12 * peek };
    const over = there(t, 1.3, 1.85, 4.3, 4.8); return { x: over * ((card.left + card.right) / 2 - 0.1), y: gone * (card.bottom + 0.2 + 1.15 * over) - 1.12 * peek - 0.08 * there(t, 0.6, 0.85, 0.9, 1.1), roll: -Math.PI * over - 0.08 * peek };
  } },
};
const STILL = { x: 0, y: 0, turn: 0, roll: 0, bow: 0 };

export function createProjects({ stage, canvas, ball, things, crew }) {
  const { mascot } = stage, now = { ...STILL }, from = { ...STILL }; let k = 0, way = 1, u = 0, glides = 0, shown = null, act = null, t = 0, beat = 0, fade = 1, cards = [], work = null, wall = null, lifted = false, thrown = false, shut = 0, fit = 0; // shut: how much his hand belongs to the ball, and fit: how far it is closed around it. wall: the card he is behind
  /** He is drawn over the page, so to be behind a card its shape is cut out of the drawing. */
  const cut = () => {
    if (!wall) { if (canvas.style.clipPath) canvas.style.clipPath = ""; return; } const { left: x, top: y, right: X, bottom: Y } = wall.getBoundingClientRect(), r = parseFloat(getComputedStyle(wall).borderTopLeftRadius) || 0;
    canvas.style.clipPath = `path(evenodd, "M0 0H${innerWidth}V${innerHeight}H0Z M${x + r} ${y}H${X - r}A${r} ${r} 0 0 1 ${X} ${y + r}V${Y - r}A${r} ${r} 0 0 1 ${X - r} ${Y}H${x + r}A${r} ${r} 0 0 1 ${x} ${Y - r}V${y + r}A${r} ${r} 0 0 1 ${x + r} ${y}Z")`;
  };
  const palm = new THREE.Vector3(), FRONT = new THREE.Vector3(0, 0, 1);
  /** Lifts the hand on the right of the page and keeps the other one down. His arms are set before the page moves and turns him, and by then he only leans. */
  const arms = (up, room) => {
    const { hands, body } = mascot, hold = (side, x, y, z) => hands.hold(side, palm.set(x, y, z).applyAxisAngle(FRONT, body.rotation.z).add(body.position));
    if (up === null) { if (lifted) hands.drop(); lifted = false; return; } lifted = true; const wide = part(room, 1, 1.25); // wide: he can stretch his arm out before the window ends
    hold("L", mix(0.5, mix(0.56, 0.77, wide), up) + 0.1 * Math.sin(Math.PI * up) * wide + 0.03 * Math.sin(t * 9) * up, mix(0.19, mix(0.86, 0.7, wide), up), 0.04 + 0.1 * Math.sin(Math.PI * up)); hold("R", -0.48, 0.18, 0);
  };
  const { most } = mascot.hands, open = { close: 0, big: 0, swung: 0, along: new THREE.Vector3(), thumb: new THREE.Vector3() }; let lit = 0; // open: how far his hand is turned, and where its fingers and its thumb point then
  const carry = (act, dt) => {
    const up = act?.open?.(t) ?? 0; if (up) mascot.hands.most = most + up * act.reach(t); else if (open.close) mascot.hands.most = most;
    if (up) { act.turned(t, AIM); open.along.set(0, 1, 0).applyQuaternion(AIM); open.thumb.set(1, 0, 0).applyQuaternion(AIM); }
    const off = 1 - Math.exp(-dt * 14); open.big = act?.big ? act.big(t) : open.big * (1 - off); open.swung += ((act?.other?.(t) ? 1 : 0) - open.swung) * off; if (act?.other) RAISED.slice(0, 2).forEach((v, i) => v.lerpVectors(FIST.down[i], FIST.up[i], soft(part(t, 2.26, 2.48)))); if (open.swung > 0.004) mascot.hands.grip("L", open.swung, ...RAISED); else if (open.swung) { open.swung = 0; mascot.hands.grip("L", 0); }
    open.close = up || (open.close < 0.004 ? 0 : open.close * Math.exp(-dt * 14));
    const at = act?.hand?.(t); if (act?.fit) fit = act.fit(t); shut += ((at && !thrown && t > 0.6 ? 1 : 0) - shut) * (1 - Math.exp(-dt * 18)); if (!act?.hand) return false; if (!thrown) { ball.hold(act.holds(t), act.tall(t)); const next = act.lights[lit]; if (next && t >= next[0]) { lit++; ball.light(next[1]); mascot.nudge({ squash: -0.5 * next[1] }); } } if (!thrown && t >= act.throws) { thrown = true; ball.throw(); mascot.nudge({ squash: -0.9, z: 1.1 }); mascot.flickLeaf(new THREE.Vector3(0.3, 0.3, 1.5)); }
    if (!at) return false; const { hands, body } = mascot; hands.hold("R", palm.copy(at).applyAxisAngle(FRONT, body.rotation.z).add(body.position)); const free = act.other(t); if (free) hands.hold("L", palm.copy(free).applyAxisAngle(FRONT, body.rotation.z).add(body.position), 0.95); else hands.drop("L"); lifted = true; return true;
  };
  /** What a beat of an act means for the thing in his hands. */
  const CUES = { megaphone: () => things.take("megaphone"), clipboard: () => things.take("clipboard"), shout: () => things.shout(), point: () => things.shout(true), write: () => things.write(0.5), stamp: () => { things.done(true); things.show(true); mascot.play("happy"); }, away: () => { things.put(); if (mascot.state !== "neutral") mascot.play("neutral"); } };
  const quit = () => { if (act?.hand) ball.drop(); if (act?.crew || act === ACTS.notes) things.put(); if (act && beat && mascot.state !== "neutral") mascot.play("neutral"); if (act) { Object.assign(from, now); from.turn %= 2 * Math.PI; if (from.turn > Math.PI) from.turn -= 2 * Math.PI; fade = 0; } act = null; };
  return {
    /** What he adds to where he stands: sideways, up, turned and leaning. */
    get pose() { return now; },
    get gaze() { return act ? act.look(t) : null; }, get shut() { return shut; }, get fit() { return fit; }, get open() { return open; }, get acting() { return Boolean(act); },
    /** -2 at his desk with the text, when the line comes between it and the tools, -1 with the tools, 0 in the part before the projects, 1 at them, 2 in the part after. Half way between two of them he is out of sight, or at the line. */
    get k() { return k; }, set k(v) { k = v; }, get way() { return k < -1 && k > -1.5 ? -way : way; }, // back at his desk from the line, he comes in from the right again
    /** How fast he goes, from 0 to 1. */
    get speed() { const f = k - Math.floor(k); return k === 1 ? glides : f === 0 || f === 0.5 ? 0 : clamp(f < 0.5 ? f * 7 : (1 - f) * 4.5); },
    /** How far along the projects he is, from 0 to 1. */
    get along() { return cards.length > 1 ? u / (cards.length - 1) : 0; },
    walk(dt, to) {
      if (k === to) return; way = Math.sign(to - k); const f = k - (way < 0 ? Math.ceil(k) - 1 : Math.floor(k)), by = (dt * 0.5) / (f < 0.5 || (f === 0.5 && way < 0) ? OUT : IN), was = k; k = Math.abs(to - k) <= by ? to : k + way * by;
      const unseen = Math.floor(was) + 0.5; if (way * (unseen - was) >= 0 && way * (k - unseen) > 0 && way * (to - unseen) > 0.5) k = Number.isInteger(to) ? to - way * 0.5 : to; // nobody sees him, so he passes by whatever is in between
    },
    /** Where he is on the way: out on the right of one place, in from the left of the other. desk: there is one in front of him, so he moves back first and passes behind it. */
    place(a, b, desk = false) {
      const side = (s) => (AWAY * s.tall) / BODY / (innerWidth / innerHeight);
      const from = k - Math.ceil(k) + 1, f = desk && k < -1 && from >= 0.5 ? 1 - from : from; if (f < 0.5 || (desk && k === -1.5)) { const g = f * 2; return { ...a, x: mix(a.x, 1 + side(a), (desk ? part(g, 0.14, 1) : g) ** 2), back: desk ? BACK * soft(part(g, 0, 0.42)) : 0 }; } return { ...b, x: mix(b.x, -side(b), (2 - f * 2) ** 2) };
    },
    set work(w) { if (w?.el !== work?.el) { shown = null; cards = w ? [...w.el.querySelectorAll(".card")] : []; } work = w; },
    /** y: how far the page is scrolled. free: he has nothing else to do. shot: where he stands. */
    update(dt, y, free, shot) {
      if (!work) return; const before = u, goal = Math.min(cards.length - 1, Math.max(0, (y - work.at) / work.step)); u = Math.abs(goal - u) > 1.5 ? goal : u + (goal - u) * (1 - Math.exp(-dt * 16)); if (Math.abs(goal - u) < 0.002) u = goal; const i = Math.round(u), near = y > work.at - innerHeight * 1.1 && y < work.at + work.long + innerHeight * 1.1;
      const v = dt ? (u - before) / dt : 0; glides = Math.abs(v) > 0.12 && Math.abs(u - before) < 1 ? clamp(Math.abs(v) * 0.55) : 0; if (glides && k === 1) way = Math.sign(v);
      if (near) {
        work.track.style.transform = `translateX(${-u * work.pitch}px)`;
        cards.forEach((card, n) => { const far = Math.min(1, Math.abs(n - u)); card.style.transform = `scale(${1 - 0.07 * far})`; card.style.opacity = 1 - 0.45 * far; card.classList.toggle("on", n === i); });
      }
      const here = free && k === 1 && y > work.at - innerHeight * 0.12 && y < work.at + work.long + innerHeight * 0.12, still = Math.abs(u - i) < 0.06;
      if (!here || (act && shown !== i && Math.abs(u - shown) > 0.3)) { quit(); if (!here && (y < work.at - innerHeight * 0.4 || y > work.at + work.long + innerHeight * 0.4)) shown = null; }
      if (here && still && shown !== i) { quit(); shown = i; act = ACTS[cards[i].dataset.act]; t = beat = lit = 0; thrown = false; mascot.tint("rise", document.body.dataset.view === "idea" ? "#59a873" : "#ffffff"); }
      if (act) {
        t += dt; for (; act.beats[beat] && t >= act.beats[beat][0]; beat++) { const what = act.beats[beat][1]; if (what === "gather") mascot.nudge({ squash: 1.6 }); else if (CUES[what]) CUES[what](); else mascot.play(what); }
        if (t > act.ends) act = null;
      }
      fade = Math.min(1, fade + dt / 0.45); if (act?.behind && t > act.behind) wall = cards[shown]; else if (fade === 1) wall = null;
      let card = null; if (act) { const unit = (shot.tall * innerHeight) / BODY, b = cards[shown].getBoundingClientRect(), x = shot.x * innerWidth, y = shot.foot * innerHeight; card = { window: (innerWidth - x) / unit, edge: x / unit, room: (innerWidth - b.right) / unit, left: (b.left - x) / unit, right: (b.right - x) / unit, top: (y - b.top) / unit, bottom: (y - b.bottom) / unit }; if (act.crew) card.back = crew.room({ right: card.window, left: card.edge }).back; } // where the card is, seen from his feet, in his own size. room: how much window there is on its right, edge: how much on his left
      crew.update(dt, act?.crew ? t : null, card, innerHeight / (2 * Math.tan((stage.parts.camera.fov * Math.PI) / 360)) * stage.sharp);
      if (!carry(act, dt)) arms(act?.lift?.(t, card) ?? null, card?.room);
      const to = act ? { ...STILL, ...act.move(t, card) } : STILL, f = soft(fade); for (const key in now) now[key] = mix(from[key], to[key], f); if (fade === 1) Object.assign(from, STILL); cut();
    },
    /** Straight to a card, for someone who comes with the keyboard. */
    show(card) { if (!work) return; const top = work.at + cards.indexOf(card) * work.step; if (Math.abs(scrollY - top) > 2) scrollTo({ top, behavior: "instant" }); },
    reset() { wall = null; cut(); arms(null); k = 0; act = null; shown = null; fade = 1; Object.assign(now, STILL); Object.assign(from, STILL); },
  };
}
