// Makes every piece: the papers (papers/), the cards (cards/), the posts and banner (posts/), the signature (signature/) and the stickers (stickers/), and their pictures for the slides (assets/pieces/).
// Run: node pieces.mjs [papers|cards|social|stickers|affinity]... Then `pnpm build` for the book.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { startChrome } from "../tools/chrome.mjs";
import { PYTHON } from "../tools/python.mjs";
import { BOOK, data, doc } from "./src/kit.mjs";
import { PAPERS, paper } from "./src/papers.mjs";
import { cardSheet, cards, half, postPage, postcardSheet, postcards, posts, signature, signaturePictures, signatureViews, thanks, thanksSheet } from "./src/pieces.mjs";
import { BOLD, ENGLISH } from "./src/bold.mjs";
import { filmGif, lastFrame } from "./src/signature-gif.mjs";
import { AIR, EDGE, bigSheet, SET, STICKER, alone, check, cutOut, cutter, oneCut, round, sheet, sheetCut, stickerSvg, table } from "./src/stickers.mjs";

const args = process.argv.slice(2), again = args.includes("--again"), want = args.filter((a) => a !== "--again"), on = (what) => !want.length || want.includes(what);
const profile = mkdtempSync(join(tmpdir(), "pieces-")), chrome = startChrome(profile, ["--headless=new", `--user-data-dir=${profile}`, "--no-first-run", "--remote-debugging-port=0", "about:blank"]);
const socket = await chrome.ready(async () => {
  const address = await new Promise((ok) => { let log = ""; chrome.child.stderr.on("data", (d) => { log += d; const at = log.match(/ws:\/\/\S+/); if (at) ok(at[0]); }); });
  const open = new WebSocket(address); await new Promise((ok) => { open.onopen = ok; });
  return open;
});
const calls = new Map(), heard = new Map(); let count = 0;
socket.onmessage = ({ data: text }) => { const m = JSON.parse(text); if (m.id) { const [ok, no] = calls.get(m.id); calls.delete(m.id); m.error ? no(new Error(m.error.message)) : ok(m.result); } else heard.get(m.method)?.(); };
let sessionId; const send = (method, params = {}) => new Promise((ok, no) => { calls.set(++count, [ok, no]); socket.send(JSON.stringify({ id: count, method, params, sessionId })); });
const { targetId } = await send("Target.createTarget", { url: "about:blank" }); ({ sessionId } = await send("Target.attachToTarget", { targetId, flatten: true })); await send("Page.enable");
const work = join(BOOK, "work"); mkdirSync(work, { recursive: true });
const show = async (html, query = "") => { const file = join(work, "piece.html"); writeFileSync(file, html); const loaded = new Promise((ok) => heard.set("Page.loadEventFired", ok)); await send("Page.navigate", { url: `${pathToFileURL(file).href}${query}` }); await loaded; await send("Runtime.evaluate", { expression: "document.fonts.ready.then(()=>Promise.all([...document.images].map((i)=>i.decode())))", awaitPromise: true }); };
const size = (width, height, scale = 1) => send("Emulation.setDeviceMetricsOverride", { width: Math.ceil(width), height: Math.ceil(height), deviceScaleFactor: scale, mobile: false });
const shoot = async (file, clip, format = "webp") => { mkdirSync(join(file, ".."), { recursive: true }); writeFileSync(file, Buffer.from((await send("Page.captureScreenshot", { format, ...(format === "webp" ? { quality: 80 } : {}), clip: { ...clip, scale: 1 }, captureBeyondViewport: true })).data, "base64")); };
const print = async (file) => { mkdirSync(join(file, ".."), { recursive: true }); writeFileSync(file, Buffer.from((await send("Page.printToPDF", { printBackground: true, preferCSSPageSize: true })).data, "base64")); };
const clear = (yes) => send("Emulation.setDefaultBackgroundColorOverride", yes ? { color: { r: 0, g: 0, b: 0, a: 0 } } : {});
const at = (...way) => join(BOOK, ...way), mm = 96 / 25.4;

try {
  if (on("papers")) for (const name of Object.keys(PAPERS)) {
    const html = paper(name); mkdirSync(at("papers"), { recursive: true }); writeFileSync(at("papers", `${name}.html`), html);
    await send("Emulation.setEmulatedMedia", { media: "print" }); await size(794, 1123, 1.6);
    for (const lang of ["en", "es"]) { await show(html, `?lang=${lang}`); await shoot(at("assets/pieces", `${name}-${lang}.webp`), { x: 0, y: 0, width: 794, height: 1123 }); }
    await send("Emulation.setEmulatedMedia", { media: "" });
  }
  if (on("cards")) for (const lang of ["en", "es"]) for (const [name, html, w, h, all] of [["business-cards", cardSheet(lang), 91, 61, cards], ["thanks-card", thanksSheet(lang), 156, 106, thanks], ["postcards", postcardSheet(lang), 156, 106, postcards]]) {
    const sides = all(lang).map(([id]) => id); await size(w * mm, h * mm * sides.length, 3); await show(html); await print(at("cards", `${name}-${lang}.pdf`));
    for (const [i, side] of sides.entries()) await shoot(at("assets/pieces", `${side}-${lang}.webp`), { x: 3 * mm, y: (i * h + 3) * mm, width: (w - 6) * mm, height: (h - 6) * mm });
  }
  if (on("social") || on("posts")) for (const lang of ["en", "es"]) for (const [name, w, h, html] of posts(lang, data)) { await size(w, h); await show(postPage(html)); await shoot(at("posts", `${name}-${lang}.png`), { x: 0, y: 0, width: w, height: h }, "png"); await shoot(at("assets/pieces", `${name}-${lang}.webp`), { x: 0, y: 0, width: w, height: h }); }
  if (on("social") || on("stickers")) {
    await clear(true); const cuts = {}, fine = 12, all = [...SET, ...BOLD, ...ENGLISH];
    for (const [name, art, plate] of all) {
      await size(400, 400, 1); await show(alone(art)); const { result: box } = await send("Runtime.evaluate", { returnByValue: true, expression: `(()=>{const r=document.querySelector(".art").getBoundingClientRect();return [r.width,r.height]})()` });
      const [w, h] = box.value.map((v) => v + 2 * AIR * mm); await size(w, h, fine / mm); const { data: png } = await send("Page.captureScreenshot", { format: "png", clip: { x: 0, y: 0, width: w, height: h, scale: 1 } });
      const trace = async (edge, join) => { const { result, exceptionDetails } = await send("Runtime.evaluate", { awaitPromise: true, returnByValue: true, expression: `(${cutter})("data:image/png;base64,${png}",${fine},${edge},${join})` }); if (exceptionDetails) throw new Error(`${name}: ${exceptionDetails.exception?.description}`); return result.value; };
      const word = art.includes('class="word'); cuts[name] = { ...await trace(EDGE, word ? 3 : 2.2), plate: plate && (await trace(0, word ? 5 : 1.2)).d };
    }
    writeFileSync(join(work, "cuts.json"), JSON.stringify(cuts)); check(cuts); for (const kind of ["png", "svg"]) rmSync(at("stickers", kind), { recursive: true, force: true }); await size(120 * mm, 120 * mm, 6);
    mkdirSync(at("stickers/svg"), { recursive: true });
    for (const one of all) { const cut = cuts[one[0]]; await show(doc("auto", `body{background:none}${STICKER}`, cutOut(one, cut))); await shoot(at("stickers/png", `${one[0]}.png`), { x: 0, y: 0, width: cut.w * mm, height: cut.h * mm }, "png"); const whole = stickerSvg(one, cut) ?? oneCut(cut); writeFileSync(at("stickers/svg", `${one[0]}.svg`), whole); mkdirSync(join(work, "stickers-text"), { recursive: true }); writeFileSync(join(work, "stickers-text", `${one[0]}.svg`), whole); }
    execFileSync(PYTHON, ["-c", "import sys; from pathlib import Path; sys.path.insert(0, str(Path(sys.argv[1]).resolve())); from svg_curves import outline_svg_text\nfor p in sorted(Path(sys.argv[2]).glob('*.svg')):\n t = p.read_text(encoding='utf-8')\n if '<text' in t:\n  p.write_text(outline_svg_text(t), encoding='utf-8')", join(BOOK, "../tools/affinity"), at("stickers/svg")], { stdio: "inherit" });
    await size(148 * mm, 122 * mm, 4); await show(table(cuts)); await shoot(at("stickers/all-stickers.png"), { x: 0, y: 0, width: 148 * mm, height: 122 * mm }, "png"); await size(148 * mm, 122 * mm, 2.4); await shoot(at("assets/pieces/stickers.webp"), { x: 0, y: 0, width: 148 * mm, height: 122 * mm });
    await size(111 * mm, 308 * mm, 3); await show(sheet(cuts)); await print(at("stickers/print-pdf/sticker-sheet.pdf")); writeFileSync(at("stickers/svg/sticker-sheet-cut.svg"), sheetCut(cuts)); for (const [i, name] of ["sheet", "cut"].entries()) await shoot(at("assets/pieces", `sticker-${name}.webp`), { x: 3 * mm, y: (3 + i * 154) * mm, width: 105 * mm, height: 148 * mm });
    const spots = JSON.parse(readFileSync(at("src/spots.json"), "utf8")); await size(210 * mm, 594 * mm, 2.2); for (const lang of ["es", "en"]) { await show(bigSheet(cuts, all, spots[`sheet-${lang}`] ?? [])); await print(at(`stickers/print-pdf/sticker-sheet-bold-${lang}.pdf`)); await shoot(at(`assets/pieces/sticker-sheet-bold-${lang}.webp`), { x: 0, y: 0, width: 210 * mm, height: 297 * mm }); }
    await size(66 * mm, 132 * mm, 4); for (const lang of ["en", "es"]) { await show(round(lang, half[lang])); await print(at("stickers/print-pdf", `sticker-round-${lang}.pdf`)); await shoot(at("assets/pieces", `sticker-round-${lang}.webp`), { x: 3 * mm, y: 3 * mm, width: 60 * mm, height: 60 * mm }); }
    await clear(false);
  }
  if (on("social") || on("signature")) {
    const gif = at("signature", "signature-him.gif"); if (again || !existsSync(gif)) await filmGif(gif); else console.log("kept signature-him.gif; --again films it again");
    await clear(true); for (const [name, [width, height, scale, html]] of Object.entries(signaturePictures)) { await size(width, height, scale); await show(`<body style="margin:0">${html}`); await shoot(at("signature", `signature-${name}.png`), { x: 0, y: 0, width, height }, "png"); }
    await clear(false); const still = `data:image/png;base64,${lastFrame(gif).toString("base64")}`;
    const whole = (html, moving = data("signature/signature-him.gif")) => html.replace(/src="(signature-\w+\.(?:png|gif))"/g, (_, file) => `src="${file.endsWith(".gif") ? moving : data(`signature/${file}`)}"`);
    for (const lang of ["en", "es"]) {
      writeFileSync(at("signature", `signature-${lang}.html`), `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>ManguitoDev email signature</title></head><body style="margin:16px">${signature(lang)}</body></html>\n`);
      writeFileSync(at("signature", `signature-views-${lang}.html`), whole(signatureViews(lang)));
      await size(1320, 900, 2); await show(whole(signatureViews(lang), still)); const { result } = await send("Runtime.evaluate", { returnByValue: true, expression: `[...document.querySelectorAll(".desk,.phone")].map((e)=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height}})` });
      for (const [i, view] of ["computer", "phone"].entries()) await shoot(at("assets/pieces", `signature-${view}-${lang}.webp`), result.value[i]);
    }
  }
  if (on("affinity")) { // the same pages, for affinity/shapes.py to measure
    const list = [], out = join(work, "affinity"); mkdirSync(out, { recursive: true }); const keep = (set, id, root, html, page) => { const file = `${set}-${id}.html`; writeFileSync(join(out, file), html); list.push({ set, id, root, file, page }); };
    for (const lang of ["en", "es"]) for (const name of Object.keys(PAPERS)) keep("paperwork", `${name} ${lang}`, ".sheet", paper(name).replace("new URLSearchParams(location.search)", `new URLSearchParams("lang=${lang}")`));
    for (const lang of ["en", "es"]) for (const [i, [id]] of cards(lang).entries()) if (lang === "en" || id.endsWith("back")) keep("cards", `${id}${id.endsWith("back") ? ` ${lang}` : ""}`, `.card:nth-of-type(${i + 1})`, cardSheet(lang));
    for (const lang of ["en", "es"]) for (const [i, [id]] of thanks(lang).entries()) keep("cards", `${id} ${lang}`, `.note:nth-of-type(${i + 1})`, thanksSheet(lang));
    for (const lang of ["en", "es"]) for (const [i, [id]] of postcards(lang).entries()) if (lang === "en" || i) keep("cards", `${id}${i ? ` ${lang}` : ""}`, `.postcard:nth-of-type(${i + 1})`, postcardSheet(lang));
    for (const lang of ["en", "es"]) for (const [id, , , html] of posts(lang, data)) keep("social", `${id} ${lang}`, id === "banner" ? ".banner" : ".post", postPage(html));
    writeFileSync(join(out, "list.json"), JSON.stringify(list));
  }
  if (on("affinity") || on("patterns")) for (const name of ["eyes", "crowd", "words", "icons", "strip"]) { const [w, h] = name === "strip" ? [400, 3000] : [1200, 1200]; await size(w, h); await show(`<body style="margin:0"><img width="${w}" height="${h}" src="${data(`patterns/${name}.svg`)}">`); await shoot(at("../brand/patterns/png", `${name}.png`), { x: 0, y: 0, width: w, height: h }, "png"); }
} finally { socket.close(); await chrome.stop(); rmSync(join(work, "piece.html"), { force: true }); }
console.log("done:", want.join(", ") || "everything");
