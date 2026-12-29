// Runs inside index.html (see shapes.py) and writes down every box, picture and line of text with its place on its slide.
document.fonts.ready.then(() => {
  const ink = document.createElement("canvas").getContext("2d"), clear = (c) => /^rgba\(.*, 0\)$/.test(c), px = parseFloat, corner = (v, w) => px(v) * (v.endsWith("%") ? w / 100 : 1) || 0;
  const slides = [...document.querySelectorAll(window.ROOT ?? ".sheet")].map((slide) => {
    const out = [], boxes = new Map(), base = slide.getBoundingClientRect();
    const place = (r) => ({ x: r.left - base.left, y: r.top - base.top, w: r.width, h: r.height });
    /** The box that cuts a picture, when it sticks out of one that hides what is outside it. Its name gets a number, so there is only one. */
    const cut = (e, r) => {
      for (let up = e.parentElement; up && up !== slide; up = up.parentElement) {
        if (getComputedStyle(up).overflow === "visible" || !boxes.has(up)) continue;
        const b = boxes.get(up);
        if (r.x >= b.x - 1 && r.y >= b.y - 1 && r.x + r.w <= b.x + b.w + 1 && r.y + r.h <= b.y + b.h + 1) return;
        b.cuts ??= `Area ${[...boxes.values()].filter((o) => o.cuts).length + 1}`; b.name = b.cuts;
        return b.name;
      }
    };
    /** The corners a plain box loses to a round one that hides what is outside it, clockwise from the top left. */
    const corners = (e, r) => {
      for (let up = e.parentElement; up && up !== slide; up = up.parentElement) {
        const style = getComputedStyle(up), b = place(up.getBoundingClientRect()), round = Math.min(corner(style.borderTopLeftRadius, b.w), b.w / 2, b.h / 2);
        if (style.overflow === "visible" || !round) continue;
        const left = r.x < b.x + 1, top = r.y < b.y + 1, right = r.x + r.w > b.x + b.w - 1, foot = r.y + r.h > b.y + b.h - 1, all = [left && top, right && top, right && foot, left && foot];
        return all.some(Boolean) ? { corners: all.map((on) => (on ? round : 0)) } : {};
      }
    };
    for (const e of [slide, ...slide.querySelectorAll("*")]) {
      if (e.closest("svg") && e.localName !== "svg" || e.parentElement.closest(".word")) continue;
      const range = document.createRange(); range.selectNodeContents(e);
      const style = getComputedStyle(e), r = place((e.matches(".word") ? range : e).getBoundingClientRect()), name = e === slide ? "Background" : (e.querySelector("b, h3, figcaption") ?? e).textContent.trim() || e.className || e.localName;
      if (!r.w || style.display === "none") continue;
      if (e.localName === "svg" && e.matches(".icon, .eyes")) { out.push({ kind: "icon", name: e.matches(".eyes") ? "Eyes" : "Icon", wide: e.viewBox.baseVal.width, svg: e.outerHTML, ...r, fill: style.color }); continue; }
      if (e.matches(".word")) {
        for (const b of e.querySelectorAll("b")) {
          const bs = getComputedStyle(b), br = place(b.getBoundingClientRect()), tr = document.createRange();
          tr.selectNodeContents(b);
          const q = tr.getClientRects()[0];
          if (!q || !b.textContent.trim()) continue;
          ink.font = `${bs.fontWeight} ${bs.fontSize} ${bs.fontFamily}`;
          const rise = ink.measureText("x").fontBoundingBoxAscent;
          const shadows = bs.textShadow && bs.textShadow !== "none" ? [...bs.textShadow.matchAll(/(-?[\d.]+)px\s+(-?[\d.]+)px\s+[\d.]+px/g)].map(([, sx, sy]) => [+sx, +sy]) : [];
          const hasBg = bs.backgroundImage.startsWith("url") && b.dataset.pattern;
          out.push({ kind: "word-letter", layer: b.className, string: b.textContent, x: q.left - base.left, y: q.top - base.top + rise, size: px(bs.fontSize), space: px(bs.letterSpacing) || 0, weight: +bs.fontWeight, family: bs.fontFamily.split(",")[0].replaceAll('"', ""), color: bs.color, stroke: bs.webkitTextStrokeColor, strokeWidth: px(bs.webkitTextStrokeWidth) || 0, shadows, ...(hasBg ? { pattern: b.dataset.pattern, bgSize: px(bs.backgroundSize), bgAt: bs.backgroundPosition.split(" ").map((v) => (v.endsWith("px") ? px(v) : 0)), box: br } : {}) });
        }
        continue;
      }
      if (e.matches("svg:not(.cross), img[src^='data:image/svg']:not([data-file])")) { out.push({ kind: "art", name: e.getAttribute("aria-label") || e.alt || "Drawing", svg: e.localName === "svg" ? e.outerHTML : new TextDecoder().decode(Uint8Array.from(atob(e.src.split(",")[1]), (c) => c.charCodeAt(0))), ink: style.color, nth: [...document.querySelectorAll(e.localName)].indexOf(e), tag: e.localName, ...r }); continue; }
      if (e.localName === "svg") { out.push({ kind: "cross", name: e.matches(".tick") ? "Tick" : "Cross", ...r, stroke: style.stroke }); continue; }
      if (e.localName === "img") {
        const turned = e.closest("[style*=transform]");
        if (!turned) { const round = Math.min(corner(style.borderTopLeftRadius, r.w), r.w / 2, r.h / 2); if (!clear(style.backgroundColor)) out.push({ kind: "box", name: "Paper", ...r, round, fill: style.backgroundColor }); out.push({ kind: "picture", file: e.dataset.file, ...r, round, cover: style.objectFit === "cover", start: /^0(px|%) 0(px|%)$/.test(style.objectPosition), inside: cut(e, r) }); if (style.outlineStyle !== "none" && px(style.outlineWidth)) out.push({ kind: "frame", name: "Edge", ...r, round, grow: px(style.outlineOffset) + px(style.outlineWidth) / 2, line: px(style.outlineWidth), stroke: style.outlineColor, dashed: false }); continue; }
        const m = new DOMMatrix(getComputedStyle(turned).transform), before = turned.style.transform;
        turned.style.transform = "none";
        const box = place(turned.getBoundingClientRect()), flat = place(e.getBoundingClientRect());
        turned.style.transform = before;
        out.push({ kind: "picture", file: e.dataset.file, ...flat, turn: [m.a, m.b, m.c, m.d], around: [box.x + box.w / 2, box.y + box.h / 2] });
        continue;
      }
      const round = Math.min(corner(style.borderTopLeftRadius, r.w), r.w / 2, r.h / 2), open = round > 0 && style.borderBottomLeftRadius === "0px";
      if (style.backgroundImage.startsWith("linear")) out.push({ kind: "box", name, ...r, round, stops: [...style.backgroundImage.matchAll(/(rgb\([^)]*\)) ([\d.]+)%/g)].map(([, c, at]) => [at / 100, c]) });
      else if (style.backgroundImage.startsWith("url")) out.push({ kind: "tiles", name: `Pattern ${e.dataset.pattern}`, file: `patterns/${e.dataset.pattern}.svg`, ...r, size: px(style.backgroundSize), at: style.backgroundPosition.split(" ").map((v) => (v.endsWith("px") ? px(v) : 0)) });
      else if (!clear(style.backgroundColor)) { out.push({ kind: "box", name, ...r, round, open, ...(round ? {} : corners(e, r)), fill: style.backgroundColor, ...(style.clipPath.startsWith("polygon") ? { edge: style.clipPath.slice(8, -1).split(",").map((p) => p.trim().match(/calc\([^)]*\)|\S+/g).map((v, i) => { const side = i ? r.h : r.w, [, part = 0] = v.match(/([\d.]+)%/) ?? [], [, less = 0] = v.match(/- ([\d.]+)px/) ?? []; return (side * part) / 100 - less; })) } : {}) }); boxes.set(e, out.at(-1)); }
      for (const [side, y] of [["Top", r.y], ["Bottom", r.y + r.h]]) {
        const line = px(style[`border${side}Width`]);
        if (line) out.push({ kind: "box", name: "Line", x: r.x, y: side === "Top" ? y : y - line, w: r.w, h: line, round: 0, fill: style[`border${side}Color`] });
      }
      if (style.outlineStyle !== "none" && px(style.outlineWidth)) out.push({ kind: "frame", name: `${name}, edge`, ...r, round, grow: px(style.outlineOffset) + px(style.outlineWidth) / 2, line: px(style.outlineWidth), stroke: style.outlineColor, dashed: style.outlineStyle === "dashed" });
      for (const node of e.childNodes) {
        if (node.nodeType !== 3 || !node.data.trim()) continue;
        const range = document.createRange(), lines = [];
        for (let i = 0; i < node.length; i++) {
          range.setStart(node, i); range.setEnd(node, i + 1);
          const q = range.getClientRects()[0], last = lines.at(-1);
          if (!q) continue;
          if (last && Math.abs(last.top - q.top) < 2) last.string += node.data[i]; else if (node.data[i].trim()) lines.push({ string: node.data[i], left: q.left, top: q.top });
        }
        ink.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
        const rise = ink.measureText("x").fontBoundingBoxAscent;
        for (const l of lines) if (l.string.trim()) out.push({ kind: "text", string: l.string.trimEnd(), x: l.left - base.left, y: l.top - base.top + rise, size: px(style.fontSize), space: px(style.letterSpacing) || 0, weight: +style.fontWeight, family: style.fontFamily.split(",")[0].replaceAll('"', ""), color: style.color });
      }
    }
    return { id: slide.dataset.id ?? slide.parentElement.id, w: base.width, h: base.height, items: out };
  });
  const pre = document.createElement("pre"); pre.id = "board"; pre.textContent = JSON.stringify(slides); document.body.append(pre);
});
