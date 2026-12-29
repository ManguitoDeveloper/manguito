// The scroll of a page. It only rests where the page looks finished: at the banner, at his desk, at the tools, at each project, at the conversation at the end, at the foot.
// One push of a wheel or trackpad, or one key, goes to the next stop, however hard the push is. A stop with a long text is a stretch: the text moves with the push and stops at its last line, and the next push goes on.
// Nobody has to wait for an animation: another push while the page moves goes on to the stop after that from where it is, and one while he is leaving sends the page off at once and he hurries.
// A finger scrolls freely, and when it lets go between two stops the page finishes the way by itself.
const clamp = (v) => Math.min(1, Math.max(0, v)), soft = (x) => x * x * (3 - 2 * x);
const FLY = 2500, KEEPS = 700, TURNS = 24, HURRY = 3.5, KEYS = { ArrowDown: [1, 0.16], ArrowUp: [-1, 0.16], PageDown: [1, 0.7], PageUp: [-1, 0.7], " ": [1, 0.7] }; // KEEPS: ms of steady pushing that count as the next push. TURNS: how far a finger has to go back before it means it. HURRY: how much faster he leaves when someone does not wait. FLY: ms for the whole flight between the banner and the desk. KEYS: which way, and how much of the window in a long text

/**
 * stops: [{ from, to, card, fly, walk, line }] from the top of the page down. from < to: a stretch. card: a project. fly: you get there from the one before by his flight. walk: he leaves the one before on one side and comes in here on the other. line: the production line, where he works in a scene of its own; line(way) goes to its next step, for a push to the side.
 * To and from the projects he goes first: the page waits until he is out of the window. leave(way): send him off, 1 down the page, -1 back, 0 when the page goes on. gone: he is out of sight. here: he is at the tools (-1), in the part before the projects (0), at them (1) or in the part after (2).
 */
export function createSteps({ stops, work, free, leave, gone, here }) {
  const root = document.documentElement, bare = CSS.supports("animation-timeline: scroll()"), touch = () => matchMedia("(hover: none)").matches, jump = (top) => scrollTo({ top, behavior: "instant" });
  let glide = null, waits = null, aim = null, place = 0, spent = false, edge = 0, last = 0, moved = 0, was = 0, before = 0, rises = 0, top = 0, low = 0, stamp = 0, stepped = 0, sent = 0, peak = 0, locked = false, flat = null, across = 0, along = 0, against = 0, dense = false, begun = false; // begun: a new push has started, but not yet clear which way. aim: where a long text is going. spent: this push has done its work, the rest of it does nothing
  let y0 = 0, down = true, held = false, pulled = false, fingers = 0, rest = 0, asked = 0, stood = [0, 0], tick = 0, wide = innerWidth; // pulled: someone drags the line on the edge. asked: when someone last scrolled in any way. peak: the hardest moment of this push. top and low: how fast it was at most, and at least after that. stepped: when the last step began. stood: the last stop it rested at, and how far along it. flat: this push goes to the side; across and along: how far it went each way lately. against: how far it went back. dense: it comes from a trackpad, many small events
  const on = (y) => stops().findIndex((s) => y >= s.from - 2 && y <= s.to + 2), note = (y = scrollY) => { const i = on(y), s = stops()[i]; if (s) stood = [i, s.to > s.from ? clamp((y - s.from) / (s.to - s.from)) : 0]; return i; }, first = () => stops().findIndex((s) => s.card);
  /** The places where he walks: from the tools to the field, into the projects and out of them to the end, and to the line and back wherever a page has it. a and b: where he is before and after (here). i: the stop it leads to. low and high: where the page is before and after. */
  const gates = () => { const all = stops(), w = work(), c = first(), f = all.findIndex((s) => s.walk), l = all.findIndex((s) => s.line), e = all.findLastIndex((s) => s.card) + 1; return w && c > 0 ? [...(l > 0 && f > 0 ? [{ a: -2, b: -1.5, i: l, low: all[l - 1].to, high: all[l].from }, { a: -1.5, b: -1, i: l + 1, low: all[l].to, high: all[l + 1].from }] : []), ...(f > 0 ? [{ a: -1, b: 0, i: f, low: all[f - 1].to, high: all[f].from }] : []), ...(l > 0 && f < 0 ? [{ a: 0, b: 0.5, i: l, low: w.pre, high: all[l].from }, { a: 0.5, b: 1, i: c, low: all[l].to, high: w.at }] : [{ a: 0, b: 1, i: c, low: w.pre, high: w.at }]), { a: 1, b: 2, i: e, low: all[e - 1].to, high: all[e].from }] : []; };
  /** Some pushes can't be held back by their events (they began while the page was busy): then the page is locked until they run out. */
  const lock = () => { if (locked || !bare) return; locked = true; root.style.overflow = "hidden"; (function wait() { if (free() && (glide || waits || performance.now() - last < 180)) { requestAnimationFrame(wait); return; } locked = false; root.style.overflow = ""; })(); };
  const stay = () => { aim = null; if (glide) { glide = null; root.style.scrollSnapType = ""; } };
  const go = (to, fly, i) => {
    const from = scrollY, on1 = Boolean(glide); stepped = performance.now(); const far = Math.abs(to - from); aim = null; if (far < 1) { jump(to); moved = performance.now(); return; }
    const me = glide = { to, i, way: Math.sign(to - from), fly, rate: 1, t: 0, born: performance.now() }, ms = fly ? Math.max(700, FLY * Math.min(1, far / fly)) : on1 ? Math.min(620, 340 + far * 0.3) : Math.min(1000, 380 + far * 0.6), whole = fly && far > fly * 0.9; root.style.scrollSnapType = "none"; let then = performance.now();
    (function step() {
      if (glide !== me) return; if (!free()) { stay(); return; } const now = performance.now(); me.t = Math.min(1, me.t + (Math.min(50, now - then) * me.rate) / ms); then = now;
      jump(from + (to - from) * (whole ? 0.35 * me.t + 0.65 * soft(me.t) : 1 - (1 - me.t) ** (fly ? 1.8 : 3.2))); if (me.t < 1) { requestAnimationFrame(step); return; }
      stay(); moved = performance.now(); note();
    })();
  };
  const depart = (gate, way, quick) => {
    const w = work(), t0 = performance.now(), me = waits = { way, quick, off: false }, y = quick ? scrollY : way > 0 ? Math.min(scrollY, gate.low + innerHeight * 0.15) : Math.max(scrollY, gate.high - innerHeight * 0.1); stay(); if (bare) root.style.overflow = "hidden"; leave(way);
    const end = () => { waits = null; if (!locked) root.style.overflow = ""; };
    (function wait() {
      if (me.off || !free() || work() !== w) { end(); leave(0); if (me.off && free() && work() === w) { const i = way > 0 ? gate.i - 1 : gate.i; go(way > 0 ? stops()[i].to : stops()[i].from, 0, i); } return; } // someone changed their mind: back to where it was
      if (Math.abs(scrollY - y) > 1) jump(y);
      if (!me.quick && !gone() && performance.now() - t0 < 3000) { requestAnimationFrame(wait); return; } if (!gone()) leave(way * HURRY); end(); const i = way > 0 ? gate.i : gate.i - 1; go(way > 0 ? stops()[i].from : stops()[i].to, 0, i); const mine = ++sent, there = () => scrollY > gate.high - innerHeight * 0.5 === way > 0;
      requestAnimationFrame(function on() { if (waits || mine !== sent) return; if (glide && !(gone() && there())) requestAnimationFrame(on); else leave(0); }); // he comes in as soon as he can, even if the page still goes on
    })();
  };
  /** To the stop i, coming from the one before it (way 1) or after it (way -1). */
  const visit = (i, way, quick) => {
    const all = stops(), s = all[i]; if (!s) return; const gate = gates().find((g) => (way > 0 ? i === g.i && here() !== g.b : i === g.i - 1 && here() !== g.a)); if (gate) { depart(gate, way, quick); return; }
    const flight = all[way > 0 ? i : i + 1]?.fly && all[i + (way > 0 ? 0 : 1)]; go(way > 0 ? s.from : s.to, flight ? flight.from - all[flight === s ? i - 1 : i].to : 0, i);
  };
  /** Someone does not wait: on from where the page is, or back. */
  const hurry = (way) => {
    if (waits) { stepped = performance.now(); if (way === waits.way) waits.quick = true; else waits.off = true; return; } const all = stops(), y = scrollY, back = way > 0 ? all.findIndex((s) => s.from > y + 1) : all.findLastIndex((s) => s.to < y - 1);
    visit(way === glide.way && glide.i !== undefined ? glide.i + way : back, way, true);
  };
  /** One stop further. Between two stops it is the one that lies that way. */
  const step = (way) => { const all = stops(), y = scrollY, i = on(y); visit(i >= 0 ? i + way : way > 0 ? all.findIndex((s) => s.from > y) : all.findLastIndex((s) => s.to < y), way); };
  /** Moves a long text. True if it had room to go that way. */
  const read = (by, keys) => {
    const s = stops()[on(scrollY)], from = aim ?? scrollY; if (!s || s.to - s.from < 4 || (by > 0 ? from >= s.to - 1 : from <= s.from + 1)) return false;
    let next = Math.min(s.to, Math.max(s.from, from + by)); if (keys && Math.abs((by > 0 ? s.to : s.from) - next) < innerHeight * 0.08) next = by > 0 ? s.to : s.from; // the last bit never costs a key of its own
    if (next === s.to || next === s.from) moved = performance.now(); if (aim === null) place = scrollY; aim = next; if (tick) return true; let then = performance.now();
    tick = requestAnimationFrame(function move() { if (aim === null || !free()) { tick = 0; aim = null; return; } const now = performance.now(); place += (aim - place) * (1 - Math.exp((then - now) / 55)); then = now; if (Math.abs(aim - place) < 0.4) { jump(aim); aim = null; tick = 0; return; } jump(place); tick = requestAnimationFrame(move); });
    return true;
  };
  addEventListener("wheel", (e) => {
    if (!free() || e.ctrlKey || !stops().length) return; const box = e.target.closest?.("textarea"); if (box && box.scrollHeight > box.clientHeight + 1) return;
    const unit = e.deltaMode ? 30 : 1, dx = Math.abs(e.deltaX) * unit, dy = Math.abs(e.deltaY) * unit, now = performance.now(), gap = e.timeStamp - stamp, fades = Math.exp(-gap / 120), all = stops(), i = on(scrollY); last = now; stamp = e.timeStamp;
    if (gap > 180) { flat = null; against = 0; } across = across * fades + dx; along = along * fades + dy; if (flat === null ? across + along > 7 : flat ? along > across * 2 : across > along * 2) flat = across > along * 1.2; // a hand is never quite straight: a push keeps to its line until it clearly leaves it
    if ((flat ?? dx > dy) && !all[i]?.card && !all[i]?.line && !glide && !waits) return; if (e.cancelable) e.preventDefault(); else lock(); const by = (flat ? e.deltaX : e.deltaY) * unit, way = Math.sign(by), size = Math.abs(by), late = gap > 180 && dense && was > 0.3 && size > was * gap * 0.3;
    if (!late && (gap > 400 || (gap > 180 && size >= before * 0.98))) begun = true; if (flat === null || !way) return; // a gentle push starts with steps too small to tell its line: it still is a new one
    if (way === edge) against = 0; else if (gap <= 180 && (against += size) < TURNS) return; else against = 0; // nor does it lift off without slipping back a little
    const fast = size / Math.max(8, Math.min(gap, late ? gap : 180)); dense = late || gap < 60; // late: the page stood still for a moment and this is all that came meanwhile. A push fades out: only a pause, or two events in a row that are clearly faster, is a new one
    if ((gap > 180 && !late) || way !== edge) { top = low = fast; rises = 0; } else { const mean = (fast + was) / 2; top = Math.max(top, mean); low = mean < top * 0.75 ? Math.min(low, mean) : top; rises = low < top && fast > Math.max(1.5, low * 1.6) ? rises + 1 : 0; }
    const pause = begun || way !== edge, again = rises > 1; begun = false; was = fast; if (again) { top = low = fast; rises = 0; } if (pause || again) peak = 0; peak = Math.max(peak, size); const steady = size >= 30 && size >= peak * 0.7, near = (n) => all[n]?.card || all[n - way]?.card; asked = now; before = size; edge = way;
    const keeps = steady && now - stepped > KEEPS, fresh = pause || again || (steady && now - moved > (near(i) ? 0 : 1000) && now - stepped > KEEPS); // again: it was fading out and got faster, so it is another push. keeps: you simply keep going
    if (waits || (glide && !glide.fly)) { if ((pause || again || (keeps && (waits || near(glide.i)))) && (now - stepped > 90 || way !== (waits || glide).way) && !(flat && !all[glide?.i + way]?.card)) hurry(way); spent = true; return; }
    if (glide) { if (glide.fly && way === glide.way && steady && now - glide.born > 900) glide.rate = 2; if (!pause && !again) return; if (way === glide.way) glide.rate = 2; else { const { fly } = glide; stay(); down = way > 0; const n = way > 0 ? all.findIndex((s) => s.from > scrollY) : all.findLastIndex((s) => s.to < scrollY); go(way > 0 ? all[n].from : all[n].to, fly); } spent = true; return; } // in his flight another push hurries him, and one the other way turns him around
    if (fresh) spent = false; if (spent) return;
    if (flat) { if (all[i]?.line) { all[i].line(way); stepped = moved = now; } else if (all[i + way]?.card) visit(i + way, way); spent = true; return; } // a push to the side stays among the projects
    if (read(by)) return; if (aim === null) { if (fresh) step(way); spent = true; }
  }, { passive: false });
  addEventListener("keydown", (e) => {
    const key = KEYS[e.key]; if (e.defaultPrevented || e.altKey || e.metaKey || e.ctrlKey || !free() || e.target.closest?.("textarea, input") || (e.key === " " && e.target.closest?.("button, a"))) return; if (!key) { if (e.key === "Home" || e.key === "End") { asked = performance.now(); e.preventDefault(); if (waits) return; stay(); jump(e.key === "Home" ? 0 : stops().at(-1).to); } return; }
    asked = performance.now(); e.preventDefault(); const way = e.shiftKey ? -key[0] : key[0]; if (glide || waits) { if (glide?.fly) { if (!e.repeat && way === glide.way) glide.rate = 2; } else if (!e.repeat || performance.now() - stepped > 350) hurry(way); return; } if (read(way * key[1] * innerHeight, true)) return; if (e.repeat && performance.now() - moved < 400) return; if (aim === null) step(way);
  });
  // a finger: the page is its own while it touches. A push to the side goes to the project beside
  let x0 = 0, y1 = 0, side = false, late = false; // late: this finger came while he was leaving. It counts even if the page has gone on by the time it lets go
  addEventListener("touchstart", (e) => { fingers = e.touches.length; clearTimeout(rest); late = Boolean(waits); if (!waits) stay(); side = fingers === 1 && Boolean(e.target.closest?.(".pin")); x0 = e.touches[0].clientX; y1 = e.touches[0].clientY; }, { passive: true });
  addEventListener("touchmove", (e) => { asked = performance.now(); if (waits && e.cancelable) e.preventDefault(); }, { passive: false });
  for (const name of ["touchend", "touchcancel"]) addEventListener(name, (e) => {
    fingers = e.touches.length; asked = performance.now(); later(); const x = e.changedTouches[0].clientX - x0, y = e.changedTouches[0].clientY - y1, all = stops(), i = on(scrollY); if (late && (waits || (glide && glide.way === Math.sign(y))) && name === "touchend" && Math.abs(y) > 30 && Math.abs(y) > Math.abs(x)) { hurry(-Math.sign(y)); return; } if (!side || name === "touchcancel" || glide || waits || !free() || Math.abs(x) < 36 || Math.abs(x) < Math.abs(y) * 1.4 || !all[i]?.card) return; side = false;
    const way = -Math.sign(x); if (all[i + way]?.card) visit(i + way, way);
  }, { passive: true });
  addEventListener("pointerdown", (e) => { held = e.pointerType === "mouse"; pulled = Boolean(e.target.closest?.(".rail")); if (pulled) stay(); }, true); for (const name of ["pointerup", "pointercancel"]) addEventListener(name, () => { held = false; if (pulled) asked = performance.now(); later(); }, true);
  const later = () => { clearTimeout(rest); rest = setTimeout(settle, 140); };
  addEventListener("scroll", () => {
    const y = scrollY, w = work(); if (y !== y0) down = y > y0; y0 = y; later();
    if (!w || glide || waits || aim !== null || !free() || (held && pulled) || (visualViewport && visualViewport.height < innerHeight * 0.8)) return; // with the keyboard of a phone open the page moves by itself
    const gate = gates().find((g) => (down ? here() === g.a && y > g.low + innerHeight * 0.04 && y < g.high - innerHeight * 0.1 : here() === g.b && y < g.high - innerHeight * 0.03 && y > g.low)); if (gate) depart(gate, down ? 1 : -1);
  }, { passive: true });
  /** Nothing moves any more. If that is between two stops, it goes on: the way it was going, or back if it had hardly left. */
  const settle = () => {
    const all = stops(), y = scrollY; if (!all.length || glide || waits || held || fingers || aim !== null || !free() || (visualViewport && visualViewport.height < innerHeight * 0.8)) return; const i = note(y); if (i >= 0) { const s = all[i], left = down ? s.to - y : y - s.from; if (!touch() && !pulled && left > 2 && left < innerHeight * 0.1 && performance.now() - asked < 1500) go(down ? s.to : s.from); pulled = false; return; } // the last lines of a text never cost a push of their own
    const b = all.findIndex((s) => s.from > y), a = b < 0 ? all.length - 1 : b - 1; if (a < 0) return; if (b < 0) { go(all[a].to); return; }
    const left = y - all[a].to, right = all[b].from - y, free4all = pulled || performance.now() - asked > 1500, on1 = free4all ? right < left : down ? left > innerHeight * 0.06 : right < innerHeight * 0.06; pulled = false; visit(on1 ? b : a, on1 ? 1 : -1);
  };
  /** The page got longer or shorter: back to the stop it was at. */
  const back = () => { const s = stops()[stood[0]]; if (s && !glide && !waits) jump(s.from + (s.to - s.from) * stood[1]); };
  addEventListener("resize", () => { if ((touch() && innerWidth === wide) || !free()) return; wide = innerWidth; requestAnimationFrame(back); });
  /** To the start of the stop i, from close by. */
  const home = (i) => { const s = stops()[i]; if (s && !waits && Math.abs(scrollY - s.from) > 1) go(s.from, 0, i); };
  return { back, home };
}
