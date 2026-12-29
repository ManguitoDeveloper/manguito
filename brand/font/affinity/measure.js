// Runs inside index.html (see board.py) and writes down every box and line of text with its place, so Affinity can draw the same page.
document.fonts.ready.then(() => {
  const out = [];
  const layerOf = (e) => e.closest("[data-layer]")?.dataset.layer ?? "Página";
  const clear = (c) => /^rgba\(.*, 0\)$|^transparent$/.test(c);
  const text = (e, string, left, baseline, style, name) => out.push({ kind: "text", layer: layerOf(e), name: name ?? string.trim(), string, x: left, y: baseline + scrollY, size: parseFloat(style.fontSize), weight: +style.fontWeight, features: style.fontFeatureSettings, color: style.color });
  const box = (e, r, style, name) => {
    const w = parseFloat(style.borderTopWidth), only = parseFloat(style.borderBottomWidth), radius = Math.min(parseFloat(style.borderTopLeftRadius) || 0, r.height / 2);
    const at = { layer: layerOf(e), name, x: r.left, y: r.top + scrollY, w: r.width, h: r.height, radius };
    if (!clear(style.backgroundColor)) out.push({ kind: "box", ...at, fill: style.backgroundColor });
    if (w && !only && !clear(style.borderTopColor)) out.push({ kind: "box", ...at, name: `${name} · línea`, h: w, radius: 0, fill: style.borderTopColor });
    else if (w && !clear(style.borderTopColor)) out.push({ kind: "box", ...at, name: `${name} · borde`, stroke: style.borderTopColor, line: w });
    else if (only && !w && !clear(style.borderBottomColor)) out.push({ kind: "box", ...at, name: `${name} · línea`, y: at.y + r.height - only, h: only, radius: 0, fill: style.borderBottomColor });
  };
  const ink = document.createElement("canvas").getContext("2d");
  const rise = (style) => { ink.font = `${style.fontWeight} ${style.fontSize} Manguito`; return ink.measureText("x").fontBoundingBoxAscent; };
  for (const e of document.body.querySelectorAll("header, header *, section, section *")) {
    if (e.closest("option,script,title")) continue;
    const style = getComputedStyle(e), r = e.getBoundingClientRect(), tag = e.localName;
    if (!r.width || style.display === "none" || style.visibility === "hidden") continue;
    const name = e.getAttribute("aria-label") || e.id || e.className?.baseVal || e.className || tag;
    if (tag === "img") { out.push({ kind: "logo", layer: layerOf(e), name: "Logo", x: r.left, y: r.top + scrollY, w: r.width }); continue; }
    if (tag === "text") {
      if (e.id !== "glyph") continue;
      const k = e.ownerSVGElement.getBoundingClientRect(), z = k.width / 1000, wide = e.getComputedTextLength() * z;
      out.push({ kind: "text", layer: layerOf(e), name: "Vista previa", string: e.textContent, x: k.left + 500 * z - wide / 2, y: k.top + scrollY + 610 * z, size: 640 * z, weight: +style.fontWeight, features: "normal", color: style.fill });
      continue;
    }
    if (e.closest("svg")) continue;
    if (tag === "input" && e.type === "range") {
      const mid = r.top + scrollY + r.height / 2, part = (e.value - e.min) / (e.max - e.min), knob = r.left + 8 + part * (r.width - 16), layer = layerOf(e);
      out.push({ kind: "box", layer, name: "Tamaño · carril", x: r.left, y: mid - 3.5, w: r.width, h: 7, radius: 3.5, fill: "rgb(225,225,225)" }, { kind: "box", layer, name: "Tamaño · lleno", x: r.left, y: mid - 3.5, w: knob - r.left, h: 7, radius: 3.5, fill: style.color }, { kind: "box", layer, name: "Tamaño · control", x: knob - 8, y: mid - 8, w: 16, h: 16, radius: 8, fill: style.color });
      continue;
    }
    box(e, r, style, name);
    if (tag === "input" && e.type === "checkbox") { out.push({ kind: "box", layer: layerOf(e), name: "Interruptor · punto", x: r.left + 2.3, y: r.top + scrollY + 2, w: 12.6, h: 12.6, radius: 6.3, fill: "rgb(255,255,255)" }); continue; }
    if (tag === "select" || tag === "input") {
      const said = tag === "select" ? e.selectedOptions[0].textContent : e.placeholder, inner = document.createElement("span");
      const size = parseFloat(style.fontSize), room = r.width - parseFloat(style.paddingLeft) * 2 - (tag === "select" ? 24 : 0);
      ink.font = `${style.fontWeight} ${style.fontSize} Manguito`;
      let cut = said;
      while (ink.measureText(cut).width > room) cut = cut.slice(0, -1);
      text(e, cut.trimEnd(), r.left + parseFloat(style.paddingLeft) + 2, r.top + parseFloat(style.paddingTop) + (r.height - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom)) / 2 + size * 0.33, tag === "input" ? { fontSize: style.fontSize, fontWeight: style.fontWeight, fontFeatureSettings: "normal", color: "rgb(117,117,117)" } : style);
      if (tag === "select") out.push({ kind: "arrow", layer: layerOf(e), name: "Flecha", x: r.right - 16, y: r.top + scrollY + r.height / 2, color: style.color });
      continue;
    }
    for (const node of e.childNodes) {
      if (node.nodeType !== 3 || !node.data.trim()) continue;
      const range = document.createRange(), lines = [];
      for (let i = 0; i < node.length; i++) {
        range.setStart(node, i); range.setEnd(node, i + 1);
        const [q] = range.getClientRects();
        if (!q) continue;
        const last = lines.at(-1);
        if (last && Math.abs(last.top - q.top) < 2) last.string += node.data[i];
        else lines.push({ string: node.data[i], left: q.left, top: q.top });
      }
      for (const line of lines) if (line.string.trim()) text(e, line.string.trimEnd(), line.left, line.top + rise(style), style);
    }
  }
  const pre = document.createElement("pre");
  pre.id = "board";
  pre.textContent = JSON.stringify({ width: document.documentElement.clientWidth, height: document.documentElement.scrollHeight, items: out });
  document.body.append(pre);
});
