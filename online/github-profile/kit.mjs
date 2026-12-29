// What the profile and the banners share: the three worlds of the landing, its fonts, and a browser that turns a page into pictures.
import { createServer } from "node:http";
import { existsSync, readFileSync, mkdtempSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import { extname, join } from "node:path";
import { stack } from "../../landing/src/content.js";
import { PYTHON } from "../../tools/python.mjs";
import { startChrome } from "../../tools/chrome.mjs";

export const BRAND = join(import.meta.dirname, "../..");
/** word: the big letters behind him. dots: they are made of dots, as on the tech page. */
export const WORLDS = {
  lime: { back: "#8edb5c", word: "#b7ec92", card: "#fffbe8", title: "#053a26", text: "#064a30", shade: "#3f8a2440" },
  night: { back: "#1a1b26", word: "#7aa2f7", dots: true, card: "#24283b", title: "#c0caf5", text: "#c0caf5", shade: "#0b0c1299", dark: true },
  paper: { back: "#fbfbf9", word: "#f56f0b", card: "#18181b", title: "#fbfbf9", text: "#e4e4e0", shade: "#18181b2e", dark: true },
};

/** A tool of the landing (its logo) or any drawing of ../../brand/icons, in the colour of the card. */
export function tool(name, world) {
  if (existsSync(join(BRAND, `landing/logos/${name}.svg`))) return `<img class="tool${world.dark && stack.ink.includes(name) ? " white" : ""}" src="/landing/logos/${name}.svg" alt="${name}">`;
  if (existsSync(join(BRAND, `brand/icons/svg/${name}.svg`))) return `<img class="tool own" data-tint="${world.title}" src="/brand/icons/tinted/${name}.svg?${encodeURIComponent(world.title)}" alt="${name}">`;
  throw new Error(`No logo or icon called "${name}". Look in landing/logos and brand/icons/svg`);
}

export const CSS = `
@font-face { font-family: Manguito; font-weight: 700; src: url(/brand/font/woff2/Manguito-Bold.woff2); }
@font-face { font-family: Manguito; font-weight: 800; src: url(/brand/font/woff2/Manguito-ExtraBold.woff2); }
@font-face { font-family: Manguito; font-weight: 900; src: url(/brand/font/woff2/Manguito-Black.woff2); }
@font-face { font-family: "Nunito Sans"; font-weight: 200 1000; src: url(/brandbook/assets/fonts/NunitoSans.woff2); }
* { box-sizing: border-box; margin: 0; }
html, body { background: transparent; }
body { font-family: "Nunito Sans"; -webkit-font-smoothing: antialiased; }
.sheet { position: relative; overflow: hidden; background: var(--back); color: var(--text); }
.word { position: absolute; white-space: nowrap; font: 900 100px/.74 Manguito; color: var(--word); }
.dots .word { color: transparent; background: radial-gradient(circle closest-side, var(--word) calc(58% - .5px), transparent calc(58% + .5px)) 0 0 / var(--cell) var(--cell); -webkit-background-clip: text; background-clip: text; opacity: .85; padding: .1em 0; margin-top: -.1em; }
h1, h2, h3 { font-family: Manguito; font-weight: 800; color: var(--title); }
.white { filter: invert(1); }`;

/** The colours of a world as CSS variables. */
export const dress = (world) => `--back:${world.back};--word:${world.word};--card:${world.card};--title:${world.title};--text:${world.text};--shade:${world.shade}`;

const KIND = { ".js": "text/javascript", ".html": "text/html", ".svg": "image/svg+xml", ".webp": "image/webp", ".woff2": "font/woff2", ".png": "image/png" };
export const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/** One browser with the brand's files behind it. */
export async function browser() {
  let html = "", shown = 0;
  const server = createServer((q, a) => {
    const { pathname, search } = new URL(q.url, "http://x"), path = decodeURIComponent(pathname);
    if (path === "/") return a.setHeader("Content-Type", "text/html; charset=utf-8").end(html);
    try {
      a.setHeader("Content-Type", KIND[extname(path)] ?? "application/octet-stream");
      if (path.startsWith("/brand/icons/tinted/")) return a.end(readFileSync(join(BRAND, path.replace("tinted", "svg")), "utf8").replaceAll("currentColor", decodeURIComponent(search.slice(1))));
      a.end(readFileSync(join(BRAND, path)));
    } catch { a.writeHead(404).end(); }
  });
  await new Promise((r) => server.listen(Number(process.env.PORT ?? 0), "127.0.0.1", r));
  const profile = mkdtempSync(join(tmpdir(), "github-profile-")), chrome = startChrome(profile, ["--headless=new", "--remote-debugging-port=0", `--user-data-dir=${profile}`, "--no-first-run", "--hide-scrollbars", ...(process.platform === "darwin" ? ["--use-angle=metal"] : []), "about:blank"], { stdio: ["ignore", "ignore", "pipe"] });
  const ws = await chrome.ready(async () => {
    const port = await new Promise((r) => chrome.child.stderr.on("data", (d) => { const m = String(d).match(/127\.0\.0\.1:(\d+)\/devtools/); if (m) r(m[1]); }));
    let tab; while (!(tab = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === "page"))) await wait(100);
    const socket = new WebSocket(tab.webSocketDebuggerUrl); await new Promise((r) => { socket.onopen = r; });
    return socket;
  });
  const asked = new Map(); let id = 0;
  ws.onmessage = (e) => { const m = JSON.parse(e.data); asked.get(m.id)?.(m); };
  const send = (method, params = {}) => new Promise((r, no) => { asked.set(++id, (m) => m.error ? no(new Error(`${method}: ${m.error.message}`)) : r(m.result)); ws.send(JSON.stringify({ id, method, params })); });
  /** A question to a page that is leaving never gets an answer, so it stops waiting after a while. */
  const ask = async (expression, patience = 60000) => { const r = await Promise.race([send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true }), wait(patience).then(() => { throw new Error(`No answer: ${expression.slice(0, 80)}`); })]); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text); return r.result.value; };
  await send("Page.enable"); await send("Emulation.setDefaultBackgroundColorOverride", { color: { r: 0, g: 0, b: 0, a: 0 } });
  return {
    send, ask, origin: `http://127.0.0.1:${server.address().port}`,
    async show(body, width, height, sharp = 2, script = "") {
      html = `<!doctype html><meta charset="utf-8"><style>${CSS}</style>${body}<script>window.page=${++shown};window.ready=document.fonts.ready.then(async()=>{await Promise.all([900,800,700].map(w=>document.fonts.load(w+" 20px Manguito")));await document.fonts.load('20px "Nunito Sans"');await Promise.all([...document.images].map(i=>i.decode()));${script}})</script>`;
      await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: sharp, mobile: false });
      await send("Page.navigate", { url: `http://127.0.0.1:${server.address().port}/?${Math.random()}` });
      for (let i = 0; i < 100 && !(await ask(`window.page===${shown}&&Boolean(window.ready)`, 2000).catch(() => false)); i++) await wait(50);
      await ask("window.ready.then(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))).then(()=>1)");
    },
    picture: async () => Buffer.from((await send("Page.captureScreenshot", { format: "png" })).data, "base64"),
    async close() { ws.close(); server.close(); await chrome.stop(); },
  };
}

/** Saves a PNG as .webp (quality) or as a .png with fewer colours (GitHub's social picture has to stay under 1 MB). */
export const store = (png, file, quality = 88, again = true) => { try { save(png, file, quality); } catch (error) { if (!again) throw error; store(png, file, quality, false); } };
const save = (png, file, quality) => execFileSync(PYTHON, ["-c", `import sys,io
from PIL import Image
im=Image.open(io.BytesIO(sys.stdin.buffer.read()));f=sys.argv[1]
im.convert("RGB").save(f,optimize=True) if f.endswith("png") else im.save(f,"WEBP",quality=int(sys.argv[2]),method=6)`, file, String(quality)], { input: png, maxBuffer: 2 ** 27, timeout: 60000 });
