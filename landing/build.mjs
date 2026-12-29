// One self-contained page: the hero (../manguibot/source/hero), the morph (../manguibot/source/morph) and the three paths.
// The hero is patched, not copied by hand. A patch that no longer fits stops the build.
import { build } from "esbuild";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { lends, packLine } from "./lend.mjs";
import { dock, doors, frame, fruit, pages, sprite, tabs } from "./src/pages.js";

const read = (f) => readFileSync(f, "utf8"), hero = read("../manguibot/source/hero/hero.part.html");
const between = (a, b, from = 0) => { const i = hero.indexOf(a, from), j = hero.indexOf(b, i + a.length); if (i < 0 || j < 0) throw new Error(`Not in the hero: ${a.slice(0, 60)}`); return hero.slice(i + a.length, j); };
const patch = (text, rows) => rows.reduce((t, [from, to]) => { const n = t.split(from).length - 1; if (n !== 1) throw new Error(`Found ${n} times: ${from.slice(0, 70)}`); return t.replace(from, () => to); }, text);
const inline = (js) => js.replaceAll("</script", "<\\/script");

const heroCss = between("<style>", "</style>"), heroArt = between('<section class="hero">', '<div id="sp-hero">');
const splash = patch(read("src/splash.js"), [["<!--SOUND-->", hero.match(/<audio[^>]*src="([^"]*)"/)[1]]]);
const film = patch(between("<script>", "</script>", hero.indexOf("</audio>")), [
  ["requestAnimationFrame(frame);\n        if (t0 === null)", "requestAnimationFrame(frame);\n        if (host.paused) return;\n        if (t0 === null)"],
  ["var t = (now - t0) / 1000;", "var t = (now - t0) / 1000; host.t = t;"],
  ["if (!reduced && !audio.muted) playSound();\n          requestAnimationFrame(frame);", "if (host.settled) { host.skip(); requestAnimationFrame(frame); return; }\n          if (reduced) { requestAnimationFrame(frame); return; }\n          sound.start(startAt, function () { return (performance.now() - t0) / 1000; }, function (at) { if (t0 === null) t0 = performance.now() - at * 1000; requestAnimationFrame(frame); });"],
  ['tl.fromTo("#sp-hero .reveal",', 'tl.fromTo("#hub .reveal",'],
  ["        mouse: mouse,", "        mouse: mouse, t: 0, paused: false, settled: false, pose: null,\n        skip: function () { t0 = performance.now() - 7300; sound.stop(); },"],
  ['var audio = document.getElementById("sp-audio");', "var sound = window.__splashSound;"],
  ['var replayBtn = document.getElementById("replay-btn");', ""], ['var soundBtn = document.getElementById("sound-btn");', ""],
]);
const cutOut = (text, a, b) => { const i = text.indexOf(a), j = text.indexOf(b, i); if (i < 0 || j < 0) throw new Error(`Not in the film: ${a}`); return text.slice(0, i) + text.slice(j); };
const scene = patch(between('<script type="module">', "</script>", hero.indexOf("</audio>")).replace(/https:\/\/cdn\.jsdelivr\.net\/npm\/three@[\d.]+\/(examples\/[^"]*?)\/\+esm/g, "three/$1").replace(/https:\/\/cdn\.jsdelivr\.net\/npm\/three@[\d.]+\/\+esm/g, "three"), [
  ["VIEW_H = mobile ? Math.max(1080 * 1.25, (1080 * 0.95) / aspect)", "document.body.classList.toggle(\"mobile\", mobile);\n        const room = nest(W, H);\n        VIEW_H = mobile ? room.VIEW_H"],
  ["L.settleY = mobile ? VIEW_H * 0.2 : 0;", "L.settleY = mobile ? VIEW_H * room.y : 0;"],
  ['document.body.classList.contains("dark") ? 0 : S.aura', "document.body.dataset.world ? 0 : S.aura"],
  ["function studioEnvironment() {", "function studioEnvironment(on = renderer) {"],
  ["new THREE.PMREMGenerator(renderer)", "new THREE.PMREMGenerator(on)"],
  ["      pivot.add(new THREE.Mesh(dGeo, dMat));", "      pivot.add(new THREE.Mesh(dGeo, dMat));\n      host.letter = { geometry: dGeo, material: dMat, room: studioEnvironment, scene, exposure: renderer.toneMappingExposure };"],
  ["      anchor.add(aura);", "      anchor.add(aura);\n      Object.assign(host.letter, { shadow, aura, leaf: leaf.group });"],
  ["      layout();\n", "      layout();\n      document.fonts.ready.then(layout);\n"],
  ["// Contact shadow breathes with the float", "host.pose?.({ anchor, pivot, VIEW_H, aspect: W / H });\n        // Contact shadow breathes with the float"],
]);
if (scene.includes("cdn.")) throw new Error("The hero still loads something from the web");

/** Without WebGL the scene of the D stops at its first line, and the page goes on without it (src/flat.js). */
const safe = (text) => { const lines = text.split("\n"), last = lines.findLastIndex((l) => /^\s*import /.test(l)); return `import { nest } from "./src/nest.js"; import { goFlat, wantsFlat } from "./src/flat.js";\n${lines.slice(0, last + 1).join("\n")}\ntry {\nif (wantsFlat()) throw new Error("He could not be built");\n${lines.slice(last + 1).join("\n")}\n} catch (error) { console.error(error); goFlat(window.__splashWeb); }`; };

const line = await packLine();
const bundle = await build({ stdin: { contents: `import "hero-scene"; import "lent"; import "./src/app.js";`, resolveDir: ".", loader: "js" }, bundle: true, minify: true, format: "esm", target: "es2022", write: false, define: { LINE: JSON.stringify(createHash("sha256").update(line).digest("hex").slice(0, 8)) },
  alias: { three: resolve("node_modules/three") }, loader: { ".glb": "dataurl", ".hdr": "dataurl", ".png": "dataurl", ".bin": "binary", ".html": "text" },
  plugins: [{ name: "lent", setup(b) { b.onResolve({ filter: /^lent$/ }, () => ({ path: "lent", namespace: "lends" })); b.onLoad({ filter: /.*/, namespace: "lends" }, () => ({ contents: lends(), resolveDir: ".", loader: "js" })); } }, { name: "hero", setup(b) { b.onResolve({ filter: /^hero-scene$/ }, () => ({ path: "hero", namespace: "hero" })); b.onLoad({ filter: /.*/, namespace: "hero" }, () => ({ contents: safe(scene), resolveDir: ".", loader: "js" })); } }] });

const icon = read("../brand/logo/svg/gradient-d.svg"), avatar = patch(read("../brand/logo/avatars/d-circle.svg"), [['<rect width="1000" height="1000" fill="#18181B"/>', ""]]); // the round avatar of the D, on the colour of the menu
const face = (family, weight, file) => `@font-face{font-family:"${family}";font-weight:${weight};font-display:swap;src:url(data:font/woff2;base64,${readFileSync(file).toString("base64")}) format("woff2")}`;
const fonts = [["Medium", 500], ["SemiBold", 600], ["Bold", 700], ["ExtraBold", 800], ["Black", 900]].map(([name, weight]) => face("Manguito", weight, `../brand/font/woff2/Manguito-${name}.woff2`)).join("")
  + face("Manguito Hand", "100 900", "../brand/font/woff2/ManguitoHand.woff2") + face("Nunito Sans", "200 1000", "node_modules/@fontsource-variable/nunito-sans/files/nunito-sans-latin-wght-normal.woff2") + face("Maple Mono", 500, "node_modules/@fontsource/maple-mono/files/maple-mono-latin-500-normal.woff2");
// the same picture for a low, wide place: the symbol fills the height and Crediman stands beside it
writeFileSync("assets/crediscore-wide.svg", patch(read("assets/crediscore.svg"), [['viewBox="0 0 1120 960" width="1120" height="960"', 'viewBox="0 0 1120 480" width="1120" height="480"'], ['x="110" y="220" width="900" height="521"', 'x="215" y="40" width="690" height="400"'], ['x="690" y="430" width="430" height="556"', 'x="800" y="120" width="330" height="427"']]));
let html = read("src/page.html");
const parts = { "<!--ICON-->": Buffer.from(icon).toString("base64"), "<!--AVATAR-->": Buffer.from(avatar).toString("base64"), "/*FONT*/": fonts, "/*HERO-CSS*/": heroCss, "/*CSS*/": read("src/style.css"), "<!--TABS-->": tabs, "<!--DOORS-->": doors, "<!--DOCK-->": dock, "<!--HERO-->": heroArt, "<!--PAGES-->": sprite + fruit + pages, "/*SPLASH*/": inline(splash),
   ...frame,
  "/*GSAP*/": inline(read("node_modules/gsap/dist/gsap.min.js")), "/*HERO-JS*/": inline(cutOut(cutOut(film, "function playSound()", "function frame(now)"), "replayBtn.addEventListener(", "})();")), "/*APP*/": inline(bundle.outputFiles[0].text) };
for (const [mark, text] of Object.entries(parts)) { if (!html.includes(mark)) throw new Error(`No place for ${mark}`); html = html.replaceAll(mark, () => text); }
writeFileSync("index.html", html); writeFileSync("assets/line.js", line); // the two belong together: when the line does not build, both stay as they were
console.log("index.html", (html.length / 1e6).toFixed(2), "MB, and assets/line.js", Math.round(line.length / 1e3), "KB");
