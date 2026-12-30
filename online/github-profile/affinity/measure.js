// Runs in a finished page and writes down every box, line of text and picture of .sheet with its place, in the order they are drawn.
window.measure = async () => {
  const sheet = document.querySelector(".sheet"), base = sheet.getBoundingClientRect(), out = [], pen = document.createElement("canvas").getContext("2d");
  const place = (r) => ({ x: r.left - base.left, y: r.top - base.top, w: r.width, h: r.height }), clear = (c) => /^rgba\(.*, 0\)$/.test(c), SHARP = 1.25;
  /** What `paint` draws in the box r (with `room` around it), as raw pixels. */
  const pixels = (name, r, room, paint) => {
    const w = Math.ceil((r.w + 2 * room) * SHARP), h = Math.ceil((r.h + 2 * room) * SHARP), c = Object.assign(document.createElement("canvas"), { width: w, height: h }), ctx = c.getContext("2d");
    ctx.scale(SHARP, SHARP); ctx.translate(room, room); paint(ctx);
    const data = ctx.getImageData(0, 0, w, h).data; let text = "";
    for (let i = 0; i < data.length; i += 24576) text += String.fromCharCode(...data.subarray(i, i + 24576));
    return { name, at: [r.x - room, r.y - room, w / SHARP, h / SHARP], size: [w, h], pixels: btoa(text) };
  };
  for (const e of [sheet, ...sheet.querySelectorAll("*")]) {
    const style = getComputedStyle(e), word = e.classList.contains("word"), r = place(e.getBoundingClientRect()), round = Math.min(parseFloat(style.borderTopLeftRadius) || 0, r.w / 2, r.h / 2);
    if (e.className === "shade") {
      out.push({ kind: "shade", name: "Shade", x: e.offsetLeft, y: e.offsetTop, w: e.offsetWidth, h: e.offsetHeight, blur: parseFloat(style.filter.slice(5)) || 0, color: style.backgroundColor });
      continue;
    }
    if (e.localName === "img") {
      const frame = e.closest(".cover"), box = frame ? place(frame.getBoundingClientRect()) : r, fit = style.objectFit === "cover" ? Math.max : Math.min, k = fit(r.w / e.naturalWidth, r.h / e.naturalHeight), w = e.naturalWidth * k, h = e.naturalHeight * k, low = style.objectPosition.endsWith("100%");
      const url = new URL(e.src), raster = pixels(e.className === "him" ? "Manguibot" : e.alt || "Picture", box, 0, (ctx) => { if (frame) { ctx.beginPath(); ctx.roundRect(0, 0, box.w, box.h, parseFloat(getComputedStyle(frame).borderTopLeftRadius)); ctx.clip(); } if (style.filter !== "none") ctx.filter = style.filter; ctx.drawImage(e, r.x - box.x + (r.w - w) / 2, r.y - box.y + (low ? r.h - h : (r.h - h) / 2), w, h); });
      if (url.pathname.endsWith(".svg")) {
        out.push({ kind: "svg", name: e.alt || "Icon", src: url.pathname + url.search, x: low ? r.x + (r.w - w) / 2 : r.x, y: low ? r.y + r.h - h : r.y, w: low ? w : r.w, h: low ? h : r.h, fit: style.objectFit === "cover" ? "cover" : "contain", invert: style.filter.includes("invert"), clip: frame ? { x: box.x, y: box.y, w: box.w, h: box.h, round: parseFloat(getComputedStyle(frame).borderTopLeftRadius) || 0 } : null, fallback: raster });
      } else {
        out.push(raster);
      }
      continue;
    }
    if (!clear(style.backgroundColor)) out.push({ name: e === sheet ? "Background" : e.localName === "section" ? "Card" : "Box", kind: "box", ...r, round, fill: style.backgroundColor });
    for (const node of e.childNodes) {
      if (node.nodeType !== 3 || !node.data.trim()) continue;
      const range = document.createRange(), lines = [];
      for (let i = 0; i < node.length; i++) {
        range.setStart(node, i); range.setEnd(node, i + 1);
        const q = range.getClientRects()[0], last = lines.at(-1);
        if (!q) continue;
        if (last && Math.abs(last.top - q.top) < 2) last.string += node.data[i]; else if (node.data[i].trim()) lines.push({ string: node.data[i], left: q.left, top: q.top });
      }
      pen.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
      const rise = pen.measureText("x").fontBoundingBoxAscent, dots = word && style.webkitBackgroundClip === "text" ? { cell: parseFloat(style.backgroundSize), from: [r.x, r.y], over: [r.w, r.h], fill: getComputedStyle(sheet).getPropertyValue("--word"), alpha: +style.opacity } : null;
      for (const l of lines) out.push({ kind: "text", name: word ? `Word ${out.filter((o) => o.name.startsWith("Word ")).length + 1}` : l.string.trim(), string: l.string.trimEnd(), x: l.left - base.left, y: l.top - base.top + rise, size: parseFloat(style.fontSize), weight: +style.fontWeight, family: style.fontFamily.split(",")[0].replaceAll('"', ""), color: dots ? getComputedStyle(sheet).backgroundColor : style.color, alpha: +style.opacity, dots });
    }
  }
  return JSON.stringify([base.width, base.height, out]);
};
