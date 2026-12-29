// The icons at the foot of the first screen grow under the pointer in a wave, like the Dock of a Mac: a bell with its top at the pointer.
// How big each one is depends on where it stands when all are small, and the row slides so that what is under the pointer stays under it.
const MOST = 1.55, WORDS = 1.28, WAVE = 1.8, SPEED = 10; // MOST: how much bigger an icon gets, WORDS: the same for the one with a label. WAVE: how wide the bell is, in icons
export function createDock(row) {
  const items = [...row.children].map((el) => ({ el, k: 1, most: el.querySelector(".contact") ? WORDS : MOST })); let u = 0, on = false, running = false, then = 0;
  const measure = () => { let at = 0; for (const it of items) { it.wide = it.el.getBoundingClientRect().width; it.at = at; at += it.wide; } row.whole = at; };
  /** Where the pointer is, counted in icons, so a wide one bends the wave as much as a narrow one. */
  const count = () => { const i = Math.max(0, items.findIndex((it) => u <= it.at + it.wide)); return i + (u - items[i].at) / items[i].wide; };
  const goal = (i, at) => (on ? 1 + (items[i].most - 1) * Math.exp(-(((at - i - 0.5) / WAVE) ** 2)) : 1);
  const draw = (now) => {
    const ease = 1 - Math.exp((-SPEED * Math.min(50, now - then)) / 1000); then = now; let left = false, whole = 0, mine = null; const at = count();
    for (const [i, it] of items.entries()) {
      const to = goal(i, at); it.k += (to - it.k) * ease; if (Math.abs(to - it.k) < 0.002) it.k = to; else left = true;
      if (mine === null && u <= it.at + it.wide) mine = whole + (u - it.at) * it.k; whole += it.wide * it.k; it.el.style.setProperty("--k", it.k);
    }
    row.style.translate = `${u - row.whole / 2 - ((mine ?? whole) - whole / 2)}px 0`; if (left || on) requestAnimationFrame(draw); else { running = false; row.style.translate = ""; }
  };
  row.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse") return; if (!running) measure(); const { left, width } = row.parentElement.getBoundingClientRect();
    u = Math.min(row.whole, Math.max(0, e.clientX - (left + width / 2 - row.whole / 2))); on = true; if (!running) { running = true; then = performance.now(); requestAnimationFrame(draw); }
  });
  row.addEventListener("pointerleave", () => { on = false; });
}
