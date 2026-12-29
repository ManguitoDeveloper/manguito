// One browser for both jobs: him(poses) photographs Manguibot from ../../../manguibot/demo/package on a clear background, frame(html, size) turns a drawing into a PNG
import { mkdtempSync, readFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { extname, join } from "node:path";
import { startChrome } from "../../../tools/chrome.mjs";

const HIM = join(import.meta.dirname, "../../../manguibot/demo/package"), KIND = { ".js": "text/javascript", ".html": "text/html", ".hdr": "application/octet-stream" };
const PAGE = `<!doctype html><style>html,body{margin:0;background:transparent}#him{width:1000px;height:1000px}</style><div id="him"></div><script type="module">import{mountMascot}from"/mascot.standalone.js";window.him=await mountMascot(document.querySelector("#him"),{interactive:false,greet:false,bored:false,shade:false,maxPixelRatio:3});</script>`;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export async function studio() {
  const server = createServer((q, a) => { const path = q.url.split("?")[0]; try { a.setHeader("Content-Type", KIND[extname(path)] ?? "text/html"); a.end(path === "/" ? PAGE : readFileSync(join(HIM, decodeURIComponent(path)))); } catch { a.writeHead(404).end(); } });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const profile = mkdtempSync(join(tmpdir(), "avatars-")), chrome = startChrome(profile, ["--headless=new", "--remote-debugging-port=0", `--user-data-dir=${profile}`, "--no-first-run", "--use-angle=metal", "about:blank"], { stdio: ["ignore", "ignore", "pipe"] });
  const ws = await chrome.ready(async () => {
    const port = await new Promise((r) => chrome.child.stderr.on("data", (d) => { const m = String(d).match(/127\.0\.0\.1:(\d+)\/devtools/); if (m) r(m[1]); }));
    let tab; while (!(tab = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === "page"))) await wait(100);
    const socket = new WebSocket(tab.webSocketDebuggerUrl); await new Promise((r) => { socket.onopen = r; });
    return socket;
  });
  const asked = new Map(); let id = 0;
  ws.onmessage = (e) => { const m = JSON.parse(e.data); asked.get(m.id)?.(m.result ?? m); };
  const send = (method, params = {}) => new Promise((r) => { asked.set(++id, r); ws.send(JSON.stringify({ id, method, params })); }), ask = async (expression) => (await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true })).result?.value;
  await send("Page.enable"); await send("Emulation.setDefaultBackgroundColorOverride", { color: { r: 0, g: 0, b: 0, a: 0 } });
  const picture = async (format = "png") => Buffer.from((await send("Page.captureScreenshot", { format, quality: format === "webp" ? 90 : undefined })).data, "base64"), size = (width, deviceScaleFactor) => send("Emulation.setDeviceMetricsOverride", { width, height: width, deviceScaleFactor, mobile: false });
  return {
    /** poses: [[name, state, seconds into it]]. Gives back { name: png }, 3000 x 3000. */
    async him(poses) {
      await size(1000, 3); await send("Page.navigate", { url: `http://127.0.0.1:${server.address().port}/` }); const shots = {};
      for (let i = 0; i < 200 && !(await ask("Boolean(window.him)")); i++) await wait(100);
      for (const [name, state, seconds] of poses) { await ask('him.play("neutral")'); await wait(1300); await ask(`him.play("${state}")`); await wait(seconds * 1000); shots[name] = await picture(); }
      return shots;
    },
    async frame(svg, width, format) {
      await size(width, 1); await send("Page.navigate", { url: "about:blank" }); await wait(80);
      await ask(`document.body.style.margin=0;document.body.innerHTML=${JSON.stringify(svg)};document.querySelector("svg").style.cssText="display:block;width:100vw;height:100vh";Promise.all([...document.querySelectorAll("image")].map((e)=>{const i=new Image();i.src=e.getAttribute("href");return i.decode()})).then(()=>new Promise((r)=>requestAnimationFrame(()=>requestAnimationFrame(r)))).then(()=>1)`);
      return picture(format);
    },
    /** The paths of a drawing as plain curves with their real gradients, the way draw.mjs wants them. */
    async curves(svg) {
      await send("Page.navigate", { url: "about:blank" }); await wait(80);
      return JSON.parse(await ask(`(()=>{document.body.innerHTML=${JSON.stringify(svg)};const top=document.querySelector("svg"),base=top.getScreenCTM().inverse(),rgb=(c)=>[...c.match(/[\\d.]+/g).slice(0,3).map(Number),255];
        return JSON.stringify([...top.querySelectorAll("g path")].map((e)=>{const m=base.multiply(e.getScreenCTM()),to=(n,x,y)=>[n.a*x+n.c*y+n.e,n.b*x+n.d*y+n.f];
          const d=[...e.getAttribute("d").matchAll(/([MLCZ])([^MLCZ]*)/g)].map(([,op,rest])=>{const v=(rest.match(/-?[\\d.]+/g)||[]).map(Number),out=[];for(let i=0;i<v.length;i+=2)out.push(to(m,v[i],v[i+1]).map((q)=>q.toFixed(2)).join(" "));return op+out.join(" ")}).join("");
          const fade=document.getElementById(getComputedStyle(e).fill.match(/#([^")]+)/)[1]),n=m.multiply(fade.gradientTransform.baseVal.consolidate().matrix);
          return {name:e.closest("[id]").id.replace(/-+$/,""),d,from:to(n,+fade.getAttribute("x1"),+fade.getAttribute("y1")),to:to(n,+fade.getAttribute("x2"),+fade.getAttribute("y2")),stops:[...fade.querySelectorAll("stop")].map((q)=>[+q.getAttribute("offset"),rgb(getComputedStyle(q).stopColor)])}}))})()`));
    },
    async close() { ws.close(); server.close(); await chrome.stop(); },
  };
}
