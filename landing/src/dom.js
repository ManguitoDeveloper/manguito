/** h("button.solid", { onclick }, "Send"): an element with its classes, its properties and what is inside. */
export const h = (tag, props = {}, ...inside) => {
  const [name, ...classes] = tag.split("."), e = document.createElement(name); if (name === "button") e.type = "button"; if (classes.length) e.className = classes.join(" ");
  for (const [k, v] of Object.entries(props)) { if (v === undefined || v === null || v === false) continue; if (k.startsWith("on")) e.addEventListener(k.slice(2), v); else if (k === "value") e.value = v; else e.setAttribute(k, v === true ? "" : v); }
  e.append(...inside.flat().filter((x) => x !== undefined && x !== null && x !== false)); return e;
};
/** One of the brand's icons. They wait in the sprite of the page (ICONS in pages.js). */
export const icon = (name) => { const s = document.createElementNS("http://www.w3.org/2000/svg", "svg"), use = document.createElementNS("http://www.w3.org/2000/svg", "use"); s.setAttribute("aria-hidden", "true"); use.setAttribute("href", `#icon-${name}`); s.append(use); return s; };
export const press = (e, on) => { e.setAttribute("aria-pressed", String(on)); return e; };

/** A small menu under (or over) the button in box. items: [key, icon, text]. */
export const menu = (box, items, pick) => {
  if (box.querySelector(".menu")) { box.querySelector(".menu").shut(); return; } const opener = box.querySelector("[aria-haspopup]");
  const list = h("div.menu", { role: "menu" }, items.map(([key, sign, text]) => h("button", { role: "menuitem", tabindex: -1, onclick: () => { list.shut(); pick(key); } }, icon(sign), text))), out = (e) => { if (!box.contains(e.target)) list.shut(); };
  list.shut = () => { list.remove(); opener.setAttribute("aria-expanded", "false"); removeEventListener("pointerdown", out, true); };
  list.addEventListener("keydown", (e) => {
    const all = [...list.children], i = all.indexOf(document.activeElement), to = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: all.length - 1 }[e.key];
    if (e.key === "Escape" || e.key === "Tab") { list.shut(); opener.focus({ preventScroll: true }); if (e.key === "Escape") e.preventDefault(); } else if (to !== undefined) { e.preventDefault(); all[(to + all.length) % all.length].focus({ preventScroll: true }); }
  });
  box.append(list); opener.setAttribute("aria-expanded", "true"); if (box.getBoundingClientRect().bottom + list.offsetHeight + 12 > innerHeight) list.classList.add("up"); addEventListener("pointerdown", out, true); list.firstChild.focus({ preventScroll: true });
};
