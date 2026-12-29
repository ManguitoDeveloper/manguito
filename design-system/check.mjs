// pnpm check: opens every story on two sizes and four grounds. It looks for accessibility problems, text that doesn't fit and pictures that changed since the last `pnpm check --accept`.
import { execFileSync } from "node:child_process";
import { createReadStream, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { extname, join, normalize } from "node:path";
import { startChrome } from "../tools/chrome.mjs";
import { RULES, spacingProblems } from "./rules.mjs";

const HERE = import.meta.dirname, SITE = join(HERE, "storybook-static"), KEPT = join(HERE, "pictures"), NOW = join(HERE, "work/pictures"), accept = process.argv.includes("--accept");
const TYPE = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".webp": "image/webp", ".woff2": "font/woff2" };
const VIEWS = [["computer", 1200, 800, "paper"], ["phone", 390, 800, "paper"], ["lime", 1200, 800, "lime"], ["mango", 1200, 800, "mango"], ["screen", 1200, 800, "screen"]];
const MOVED = 0.001, wait = (ms) => new Promise((done) => setTimeout(done, ms));

execFileSync("pnpm", ["exec", "storybook", "build", "--quiet", "--disable-telemetry"], { cwd: HERE, stdio: ["ignore", "ignore", "inherit"], env: { ...process.env, STORYBOOK_DISABLE_TELEMETRY: "1" } });
console.log(`Storybook built in ${Math.round(performance.now() / 1000)} s`);
const stories = Object.values(JSON.parse(readFileSync(join(SITE, "index.json"), "utf8")).entries).filter((e) => e.type === "story").map((e) => e.id);
const server = createServer((req, res) => {
  const file = join(SITE, normalize(decodeURIComponent(new URL(req.url, "http://x").pathname)));
  if (!file.startsWith(SITE) || !existsSync(file) || statSync(file).isDirectory()) return res.writeHead(404).end();
  res.writeHead(200, { "content-type": TYPE[extname(file)] ?? "application/octet-stream" }); createReadStream(file).pipe(res);
});
await new Promise((done) => server.listen(0, "127.0.0.1", done));
const root = `http://127.0.0.1:${server.address().port}`, profile = mkdtempSync(join(tmpdir(), "parts-"));
const chrome = startChrome(profile, ["--headless=new", "--force-prefers-reduced-motion", "--remote-debugging-port=0", `--user-data-dir=${profile}`, "--no-first-run", "--hide-scrollbars", "--use-angle=metal", "about:blank"], { stdio: "ignore" });
const axe = readFileSync(join(HERE, "node_modules/axe-core/axe.min.js"), "utf8");

const connect = async (address) => {
  const socket = new WebSocket(address), waiting = new Map(); let id = 0;
  await new Promise((done, fail) => { socket.onopen = done; socket.onerror = fail; });
  socket.onmessage = ({ data }) => { const m = JSON.parse(data); if (m.id) waiting.get(m.id)?.(m); };
  const send = (method, params = {}) => new Promise((done, fail) => { const late = setTimeout(() => fail(new Error(`${method} took more than 20 seconds`)), 20000); waiting.set(++id, (m) => (clearTimeout(late), m.error ? fail(new Error(`${method}: ${m.error.message}`)) : done(m.result))); socket.send(JSON.stringify({ id, method, params })); });
  const run = async (expression) => { const r = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text); return r.result.value; };
  return { send, run, close: () => socket.close() };
};
const READY = `(async()=>{for(let i=0;i<400&&!document.querySelector('.sb-ground');i++)await new Promise(r=>setTimeout(r,25));if(!document.querySelector('.sb-ground'))throw new Error('The story did not open: '+location.search);await document.fonts.ready;await Promise.all([...document.images].map(i=>i.decode().catch(()=>{})));const g=document.querySelector('.sb-ground');g.style.display='none';await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));g.style.display=''})()`;
const LOOK = `(async()=>{await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));await document.fonts.ready;
const wide=document.documentElement.scrollWidth>innerWidth+1?['the page scrolls sideways']:[];const cut=[...document.querySelectorAll('[class^=mg-], [class^=mg-] *')].filter(e=>e.scrollWidth>e.clientWidth+2&&e.clientWidth&&getComputedStyle(e).overflowX!=='visible'&&!e.matches('textarea,select')).map(e=>'cut off: '+e.textContent.slice(0,40));
const small=[...document.querySelectorAll('.sb-ground :is(a,button,input,select,textarea)')].filter(e=>{const r=(e.closest('label')??e).getBoundingClientRect();return r.height<44}).map(e=>'under 44 px: '+(e.textContent||e.name).slice(0,30));
const broken=[...document.images].filter(i=>!i.naturalWidth).map(i=>'missing picture: '+i.src);
const a=await axe.run('.sb-ground',{runOnly:['wcag2a','wcag2aa','wcag21aa','wcag22aa']});return [...wide,...cut,...small,...broken,...${RULES},...a.violations.flatMap(v=>v.nodes.map(n=>v.id+': '+n.target+' '+(n.any[0]?.message??'')))]})()`;
const COMPARE = (a, b) => `(async()=>{const get=async s=>{const i=new Image();i.src=s;await i.decode();const c=new OffscreenCanvas(i.width,i.height).getContext('2d');c.drawImage(i,0,0);return c.getImageData(0,0,i.width,i.height)};const [x,y]=await Promise.all([get('${a}'),get('${b}')]);if(x.width!==y.width||x.height!==y.height)return 1;let n=0;for(let i=0;i<x.data.length;i+=4)if(Math.abs(x.data[i]-y.data[i])+Math.abs(x.data[i+1]-y.data[i+1])+Math.abs(x.data[i+2]-y.data[i+2])>48)n++;return n/(x.width*x.height)})()`;

const only = process.argv.slice(2).find((a) => !a.startsWith("--")) ?? "", problems = spacingProblems(readFileSync(join(HERE, "src/parts.css"), "utf8")), picture = (file) => `data:image/png;base64,${readFileSync(file).toString("base64")}`;
let fresh = 0;
try {
  const page = await chrome.ready(async () => {
    let port; while (!port) { await wait(100); if (existsSync(join(profile, "DevToolsActivePort"))) port = readFileSync(join(profile, "DevToolsActivePort"), "utf8").split("\n")[0]; }
    const tab = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((x) => x.type === "page");
    return connect(tab.webSocketDebuggerUrl);
  });
  rmSync(NOW, { recursive: true, force: true }); mkdirSync(NOW, { recursive: true }); mkdirSync(KEPT, { recursive: true });
  await page.send("Page.enable");
  await page.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
  await page.send("Page.addScriptToEvaluateOnNewDocument", { source: axe });
  for (const story of stories.filter((id) => id.includes(only))) {
    await page.send("Emulation.setDeviceMetricsOverride", { width: 1200, height: 800, deviceScaleFactor: 1, mobile: false });
    await page.send("Page.navigate", { url: `${root}/iframe.html?id=${story}&viewMode=story&globals=a11y.manual:!true` });
    await page.run(READY);
    for (const [name, width, height, ground] of VIEWS) {
      const file = `${story}--${name}.png`;
      await page.send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: false });
      await page.run(`document.querySelector('.sb-ground').dataset.ground = '${ground}'`);
      for (const text of await page.run(LOOK)) problems.push(`${story} on ${name}: ${text}`);
      const shoot = async () => (await page.send("Page.captureScreenshot", { format: "png" })).data, keep = (shot) => writeFileSync(join(NOW, file), Buffer.from(shot, "base64"));
      // Chrome first draws a small, tilted picture quickly and sharpens it a moment later, so a picture that looks different only counts when two in a row are the same.
      const settled = async (last) => { for (let i = 0; i < 8; i++) { await wait(120); const next = await shoot(); if (next === last) break; last = next; } return last; };
      const first = await shoot(); keep(accept ? await settled(first) : first);
      if (!existsSync(join(KEPT, file))) { fresh++; if (!accept) problems.push(`${story} on ${name}: no accepted picture yet`); continue; }
      const compare = () => page.run(COMPARE(picture(join(KEPT, file)), picture(join(NOW, file))));
      let moved = await compare(); if (moved > MOVED && !accept) { keep(await settled(first)); moved = await compare(); }
      if (moved > MOVED && !accept) problems.push(`${story} on ${name}: looks different, ${(moved * 100).toFixed(1)}% of it`);
    }
  }
  page.close();
} finally {
  server.close(); await chrome.stop();
}
if (accept) { if (!only) { rmSync(KEPT, { recursive: true, force: true }); mkdirSync(KEPT); } for (const file of readdirSync(NOW)) writeFileSync(join(KEPT, file), readFileSync(join(NOW, file))); }
console.log([...new Set(problems)].join("\n") || "Everything fits, reads well and looks the same.");
console.log(`${stories.length} stories, ${stories.length * VIEWS.length} pictures${accept ? `, accepted (${fresh} new)` : ""}`);
process.exitCode = problems.length ? 1 : 0;
