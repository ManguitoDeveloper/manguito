import { FULL, lines, says } from "../line/src/content.js";

// The production line (../line) as a part of a page. Its words and its buttons are the page's own; the scene is a file of its own (assets/line.js, made by lend.mjs) that works in a thread of its own (hall.js), so building it and drawing it never holds the page.
// He is the foreman there. In the page he goes out of one side of the window and here he comes in from the other, so there is always one of him. app.js says when: here, he may be in it. shown: this scene draws, and the page's does not.
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), OUT = 0.4, IN = 0.75; // OUT and IN: seconds to go and to come
const beside = matchMedia("(min-width: 821px) and (min-height: 481px) and (min-aspect-ratio: 21/20)"); // the words stand beside the picture
const FILE = `assets/line.js?${LINE}`; // LINE: the build puts the print of the file there, so a browser never keeps an old one for a new page
let tag = null, text = null, threads = Boolean(window.Worker && window.OffscreenCanvas && HTMLCanvasElement.prototype.transferControlToOffscreen) && !new URLSearchParams(location.search).has("inpage"); // ?inpage builds it in the page, where its parts are in portfolio.line.scene.api
const LOST = "The production line did not load", inPage = () => (tag ??= new Promise((done, fail) => { const s = document.createElement("script"); s.src = FILE; s.onload = () => done(window.__line); s.onerror = () => { tag = null; s.remove(); fail(new Error(LOST)); }; document.head.append(s); }));
const read = async () => { if (location.protocol === "file:") return `self.__line=${await inPage()};self.__line()`; const r = await fetch(FILE, { priority: "low" }).catch(() => ({ ok: false })); if (!r.ok) throw new Error(LOST); return r.blob(); }; // a page that is only a file on a disk can't read another one, but it can run it
/** Gets the file, long before anyone needs it. */
export const fetchLine = () => (threads ? (text ??= read().then((all) => URL.createObjectURL(new Blob([all], { type: "text/javascript" }))).catch((e) => { text = null; throw e; })) : inPage());
const fonts = () => [...document.styleSheets].flatMap((sheet) => { try { return [...sheet.cssRules]; } catch { return []; } }).filter((r) => r instanceof CSSFontFaceRule).map(({ style }) => ({ family: style.getPropertyValue("font-family").replaceAll('"', ""), weight: style.getPropertyValue("font-weight"), src: style.getPropertyValue("src") }));
const draw = async (src) => { const img = new Image(), c = document.createElement("canvas"); img.src = src; await img.decode(); c.width = img.width; c.height = img.height; c.getContext("2d").drawImage(img, 0, 0); return createImageBitmap(c); };
const canvasFor = (hall) => { const c = document.createElement("canvas"); c.setAttribute("aria-hidden", "true"); hall.append(c); return c; };

/** Both open the scene and give back { tell, drop }. hear(note): what it writes. opened(tell, drop): while it is still being built. */
const openInThread = async (hall, { opened, ...start }, hear) => {
  const url = await fetchLine(), canvas = canvasFor(hall), worker = new Worker(url), tell = (note) => worker.postMessage(note), drop = () => { worker.terminate(); canvas.remove(); };
  await new Promise((done, fail) => {
    worker.onerror = (e) => fail(new Error(e.message)); worker.onmessage = async ({ data }) => { if (data.ready) done(); else if (data.failed) fail(new Error(data.failed)); else if (data.draw) { const picture = await draw(data.src); worker.postMessage({ drawn: data.draw, picture }, [picture]); } else hear(data); };
    const off = canvas.transferControlToOffscreen(); worker.postMessage({ start: { ...start, canvas: off, fonts: fonts() }, lent: window.__lent }, [off]); opened(tell, drop);
  }).catch((e) => { drop(); throw e; });
  return { tell, drop };
};
const openInPage = async (hall, { opened, ...start }, hear) => {
  (await inPage())(); let { quiet } = start; const canvas = canvasFor(hall); opened((note) => { if ("quiet" in note) ({ quiet } = note); }, () => canvas.remove());
  const breathe = () => new Promise((go) => { (function look() { requestAnimationFrame(() => (quiet ? setTimeout(go) : look())); })(); }), { api, take } = await window.__hall.openHall({ ...start, canvas }, hear, breathe);
  return { api, tell(note) { if ("words" in note) window.__words = note.words; else take(note); }, drop() { api.see(false); api.renderer.dispose(); api.renderer.forceContextLoss(); canvas.remove(); } };
};

/** root: the section. contact: takes the visitor to the conversation. */
export function createLine({ root, calm, contact }) {
  const which = root.dataset.line, { order: SHORT, full } = lines[which], $ = (s) => root.querySelector(s), hall = $(".hall"), dots = $(".dots"), whole = $(".whole"), [before, next] = root.querySelectorAll(".turn"), count = $(".count");
  let long = Boolean(full), order = long ? FULL : SHORT, k = 0, scene = null, making = null, failed = false, asleep = false, run = false, growing = false, quiet = false, sent = "", there = calm ? 1 : 0, side = -1, cut = false, gone = true, x0 = null, y0 = 0; // there: how much he is in, from 0 to 1. side: the edge he comes and goes by. cut: nobody sees him, so he is at that edge at once. gone: he is out of the window. failed: it did not load, and the next visit to the page tries again. quiet: nothing moves in the page, so the scene may go on being built. sent: what it was last told about him
  const list = () => $(long ? ".long" : ".short");
  const mark = () => {
    [...list().children].forEach((li, i) => { li.classList.toggle("on", i === k); if (i === k) li.setAttribute("aria-current", "step"); else li.removeAttribute("aria-current"); }); [...dots.children].forEach(({ firstChild: b }, i) => { b.classList.toggle("on", i === k); b.classList.toggle("done", i < k); if (i === k) b.setAttribute("aria-current", "step"); else b.removeAttribute("aria-current"); });
    before.disabled = k === 0; next.disabled = k === order.length - 1; for (const tongue of ["en", "es"]) count.querySelector(`[lang="${tongue}"]`).textContent = `${k + 1} ${says.of[tongue]} ${order.length}`;
  };
  const lay = () => {
    root.classList.toggle("whole-line", long); for (const ol of root.querySelectorAll(".steps")) ol.hidden = ol !== list(); if (full) { whole.setAttribute("aria-expanded", long); whole.querySelectorAll("span[data-is]").forEach((s) => { s.hidden = (s.dataset.is === "less") !== long; }); }
    dots.replaceChildren(...[...list().children].map((li, i) => { const item = document.createElement("li"), b = document.createElement("button"); b.type = "button"; b.append(document.createElement("i")); b.firstChild.textContent = i + 1; for (const tongue of ["en", "es"]) b.setAttribute(`data-${tongue}-aria-label`, `${i + 1}. ${li.querySelector(`h3 [lang="${tongue}"]`).textContent}`); b.onclick = () => turn(i); item.append(b); return item; })); speak(); mark();
  };
  const speak = () => {
    const { lang } = document.documentElement; for (const b of dots.querySelectorAll("button")) b.setAttribute("aria-label", b.getAttribute(`data-${lang}-aria-label`));
    clear(); scene?.tell({ lang });
  };
  /** To another step. */
  const turn = (to) => { to = clamp(to, 0, order.length - 1); if (to === k || growing || waiting) return; k = to; mark(); scene?.tell({ go: k }); };
  let waiting = null; const changed = () => new Promise((done) => { waiting = (to) => { waiting = null; done(to); }; scene.tell({ change: true }); });
  /** The long line or the short one. It counts as growing from here on: the scene only says so a moment later, and a second press in between would turn the words and not the scene. */
  const stretch = async () => {
    if (growing || waiting) return; if (scene) { ({ step: k } = await changed()); growing = !calm; } else k = 0; long = !long; order = long ? FULL : SHORT; lay();
  };

  // ---------- the scene ----------
  let tell = null, cancel = null, measured = "", asked = 0, painted = 0, losses = 0; // tell and cancel: how to write to it while it is being built, and how to stop that. losses: how often the graphics card let go of it. It is built again then, twice at most
  /** How far the words go to the right and down, for the scene: what passes behind them is faint there. Not where they are over the picture and not beside it. */
  const clear = () => { const { left, top } = hall.getBoundingClientRect(), all = [...list().querySelectorAll("p")].map((p) => p.getBoundingClientRect()); (scene ?? { tell }).tell?.({ words: beside.matches ? [Math.max(...all.map((r) => r.right)) - left, Math.max(...all.map((r) => r.bottom)) - top] : null }); };
  const size = () => [hall.clientWidth || innerWidth, hall.clientHeight || innerHeight], measure = () => { const now = size(); if (!scene || asleep || now.join() === measured) return; measured = now.join(); clear(); scene.tell({ size: now }); };
  const hear = ({ state, changed: to, painted: n, lost }) => { if (lost) { const tired = ++losses > 2; drop(); failed = tired; return; } if (state) ({ gone, growing } = state); if (to) waiting?.(to); if (n) painted = n; };
  /** Draws once, and waits until that is done. */
  const paint = async () => { const n = ++asked; scene.tell({ paint: n }); while (scene && painted < n) await new Promise(requestAnimationFrame); };
  const load = async () => {
    if (scene || making || failed) return; const mine = (making = {}), was = long, [width, height] = size(); measured = `${width},${height}`;
    const start = () => ({ width, height, ratio: devicePixelRatio, which, long: was, lang: document.documentElement.lang, step: k, calm, quiet, opened(say, stop) { if (making !== mine) stop(); else { tell = say; cancel = stop; say({ quiet }); } } }), on = (note) => { if (making === mine) hear(note); };
    try {
      let made = null; if (threads) made = await openInThread(hall, start(), on).catch((e) => { if (making !== mine || e.message === LOST) throw e; threads = false; console.warn(`The line is built in the page: ${e.message}`); }); made ??= await openInPage(hall, start(), on);
      if (making !== mine) { made.drop(); return; } scene = made; tell = cancel = null; if (long !== was) await changed(); scene?.tell({ go: k }); speak(); measure(); clear(); if (scene) await paint(); if (scene === made) root.classList.add("ready");
    } catch (e) { if (making !== mine) return; console.warn(e.message); failed = true; making = null; }
  };
  /** Frees everything it drew with. */
  const drop = () => { making = null; cancel?.(); tell = cancel = waiting = null; failed = run = growing = asleep = false; sent = ""; root.classList.remove("ready", "growing", "blank"); if (!calm) there = 0; gone = true; scene?.drop(); scene = null; };
  const frame = () => { const now = `${there},${side},${run}`; if (now === sent && !cut) return; scene.tell({ frame: { there, side, cut, run } }); cut = false; sent = now; };
  new ResizeObserver(measure).observe(hall);

  before.onclick = () => turn(k - 1); next.onclick = () => turn(k + 1); if (full) whole.onclick = stretch;
  // "See it again" goes away with its step, so the button of the first step gets the focus
  root.querySelectorAll(".again").forEach((b) => { b.onclick = () => { turn(0); [dots.querySelector("button"), next].find((to) => to.offsetWidth)?.focus({ preventScroll: true }); }; }); root.querySelectorAll(".to-talk").forEach((b) => { b.onclick = contact; });
  root.addEventListener("touchstart", (e) => { x0 = e.touches.length === 1 ? e.touches[0].clientX : null; y0 = e.touches[0].clientY; }, { passive: true });
  root.addEventListener("touchend", (e) => { if (x0 === null) return; const x = e.changedTouches[0].clientX - x0, y = e.changedTouches[0].clientY - y0; x0 = null; if (Math.abs(x) > 36 && Math.abs(x) > Math.abs(y) * 1.4) turn(k - Math.sign(x)); }, { passive: true });
  lay();
  return {
    root, turn: (way) => turn(k + way), load, speak, get gone() { return there === 0 && gone; }, get scene() { return scene; }, /** It is built, or on the way. */ get open() { return Boolean(making); }, get at() { return k; }, get running() { return run; },
    update(dt, { shown, here, from, to, far, still }) {
      if (still !== quiet) { quiet = still; tell?.({ quiet }); } if (!scene) return; root.classList.toggle("growing", growing); if (far !== asleep) { asleep = far; if (far) { run = false; frame(); scene.tell({ asleep }); } else { measured = ""; measure(); } }
      if (calm) return; const waits = there === 0 && gone; if (waits && side !== from) { side = from; cut = true; } if (!here && !waits) side = to; there = clamp(there + (here ? dt / IN : -dt / OUT)); run = shown && !asleep;
      if (!shown && !waits) { root.classList.add("blank"); if (there === 0) { gone = cut = true; frame(); paint().then(() => root.classList.remove("blank")); } } // the page was pulled away from under him: the scene fades, and is back without him
      frame();
    },
    /** Stands still at one moment of a step. Only to look at it. */
    hold(to, seconds) { k = clamp(to, 0, order.length - 1); mark(); scene.tell({ hold: [k, seconds] }); },
    drop,
  };
}
