import { h } from "./dom.js";
const NS = "http://www.w3.org/2000/svg", SIN = 0.66, COS = Math.sqrt(1 - SIN * SIN);
/** The outline of a message, body and tail in one line. The wall on the left runs down into the tail, and the notch under it lies on the round corner. w, t: how wide and tall. r: the corner. */
export const outline = (w, t, r) => {
  const p = (x, y) => `${(x * r).toFixed(2)} ${(t + y * r).toFixed(2)}`, nx = 1 - SIN, ny = COS - 1, turn = `A${r} ${r} 0 0 1`;
  return `M${r} 0H${w - r}${turn} ${w} ${r}V${t - r}${turn} ${w - r} ${t}H${r}${turn} ${p(nx, ny)}C${p(nx - 0.2, ny + 0.15)} ${p(-0.1, 0.03)} ${p(-0.4, 0.015)}C${p(-0.49, 0.01)} ${p(-0.51, -0.1)} ${p(-0.43, -0.14)}C${p(-0.15, -0.28)} ${p(0, -0.55)} ${p(0, -0.95)}V${r}${turn} ${r} 0Z`;
};
const seen = new ResizeObserver((all) => { for (const { target } of all) shape(target); });
const shape = (e) => { const w = e.offsetWidth, t = e.offsetHeight; if (w && t) e.querySelector("path").setAttribute("d", outline(w, t, Math.min(parseFloat(getComputedStyle(e).borderTopLeftRadius), t / 2))); };
/** A message with its tail: .says is his, on the left, and .mine the visitor's, on the right. */
export const bubble = (tag, props, ...inside) => { const svg = document.createElementNS(NS, "svg"); svg.setAttribute("aria-hidden", "true"); svg.append(document.createElementNS(NS, "path")); const e = h(tag, props, svg, ...inside); seen.observe(e); return e; };
