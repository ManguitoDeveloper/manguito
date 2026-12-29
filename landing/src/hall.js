import mount from "../line/src/main.js";

// The scene of the line, away from the page. lend.mjs puts it in assets/line.js, and line.js in the page starts that file in a thread of its own, so nothing it reads, builds or draws ever holds the page. A browser that can't draw there runs the same file in the page.
// The two only write to each other. From the page: { frame }, { go }, { lang }, { change }, { size }, { asleep }, { hold }, { paint }. From here: { state }, { changed }, { painted }, { lost }.
const PAST = 0.8; // how far past the edge he waits, in his own size

/** Something of a page that is not here: it takes everything, and nobody sees it. */
const nothing = () => { const own = {}; return new Proxy(() => {}, { get: (_, k) => (k in own ? own[k] : k === Symbol.toPrimitive ? () => "" : k === "children" ? (own.children = [nothing(), nothing(), nothing()]) : (own[k] = nothing())), set: (_, k, v) => { own[k] = v; return true; }, apply: () => nothing() }); };

/** What the code of the scene expects to find around it, for a thread, where there is no page. picture: gets an image that can be drawn. */
export function furnish({ calm, ratio, fonts, picture }) {
  const image = () => {
    const c = new OffscreenCanvas(1, 1); let from = "", done; Object.defineProperties(c, { decode: { value: () => done }, src: { get: () => from, set(v) { from = v; done = picture(v).then((p) => { c.width = p.width; c.height = p.height; c.getContext("2d").drawImage(p, 0, 0); p.close(); c.dispatchEvent(new Event("load")); }); done.catch(() => c.dispatchEvent(new Event("error"))); } } }); return c;
  };
  for (const { family, weight, src } of fonts) self.fonts.add(new FontFace(family, src, { weight }));
  const make = (name) => (name === "canvas" ? new OffscreenCanvas(300, 150) : name === "img" ? image() : nothing());
  self.document = { createElement: make, createElementNS: (_, name) => make(name), documentElement: nothing(), fonts: self.fonts, hidden: false }; self.Image = function Image() { return image(); }; self.devicePixelRatio = ratio;
  self.matchMedia = (query) => ({ matches: calm && query.includes("reduced-motion"), addEventListener() {} }); self.requestAnimationFrame ??= (go) => setTimeout(() => go(performance.now()), 16);
}

/** post: writes to the page. breathe: waits between two pieces of work. Gives back what takes the messages of the page. */
export async function openHall({ canvas, width, height, which, lang, long, step, calm }, post, breathe) {
  const size = (self.__size = { width, height }), heard = [], handle = {}, tongue = nothing(), marks = { "#line": canvas, "#tongue": tongue, "#lines": { children: [] } }; let top = step, turn = () => {}, spoken = lang; // one step is one point of the scroll its own page had
  marks["#stops"] = { clientHeight: 1, style: {}, get scrollTop() { return top; }, set scrollTop(v) { top = v; }, addEventListener(_, fn) { turn = fn; }, scrollTo(to) { top = to.top; turn(); } };
  const api = await mount({ history: { replaceState() {} }, location: { search: `?${new URLSearchParams({ line: which, lang, long: long ? 1 : 0, stop: step + 1 })}` }, IntersectionObserver: class { observe() {} }, addEventListener: (name, fn) => heard.push([name, fn]),
    window: { __pause: breathe, set __line(v) { handle.api = v; }, get __line() { return handle.api; } }, document: { documentElement: nothing(), querySelector: (s) => (marks[s] ??= nothing()), fonts: document.fonts, hidden: false } });
  api.see(false); const { foreman, mascot, camera } = api, move = foreman.update; let there = calm ? 1 : 0, side = -1, cut = false, held = null, gone = !calm, told = "";
  foreman.update = (dt, time, where, place, act) => {
    const half = Math.tan((camera.fov * Math.PI) / 360) * camera.aspect * (camera.position.z - place.z), edge = side * (half + PAST * place.tall), away = (1 - there) ** 2 * (camera.position.x + edge - where - place.x), at = { ...place, x: place.x + away };
    if (there < 0.7 && api.at === top) { held ??= act; act = api.clocks[top] = held; } else held = null; // his work waits while he is away
    if (cut) { cut = false; for (let i = 0; i < 70; i++) move(0.05, time, where, at, act); }
    move(dt, time, where, at, act); gone = !calm && there === 0 && !(side * (mascot.root.position.x - camera.position.x) <= half + 0.6 * place.tall);
    const now = `${gone}${api.growing}`; if (now !== told) { told = now; post({ state: { gone, growing: api.growing } }); }
  };
  canvas.addEventListener("webglcontextlost", () => post({ lost: true })); const go = (to) => { if (to !== top) marks["#stops"].scrollTo({ top: to }); };
  return { api, async take(note) {
    if (note.change) { await api.change(); post({ changed: { step: top, steps: api.order.length } }); }
    if (note.size) { [size.width, size.height] = note.size; heard.forEach(([name, fn]) => { if (name === "resize") fn(); }); api.step(0); }
    if (note.frame) { ({ there, side } = note.frame); cut ||= note.frame.cut; api.see(note.frame.run); }
    if (note.asleep) { api.see(false); canvas.width = canvas.height = 1; }
    if (note.lang && note.lang !== spoken) { spoken = note.lang; tongue.onclick(); if (!calm && !api.running) api.step(0); }
    if (note.go !== undefined) go(note.go);
    if (note.hold) { go(note.hold[0]); api.freeze(...note.hold); }
    if (note.paint) { api.step(0); post({ painted: note.paint }); }
  } };
}
