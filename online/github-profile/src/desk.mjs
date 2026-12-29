// Films Manguibot working at his desk, as the landing shows him, one still per frame with a clear background: work/desk/000.png ... The same film goes on both worlds. The clock and the dice are ours, so a new film is the same film. Run: node src/desk.mjs
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { browser, wait } from "../kit.mjs";

const FPS = 12.5, SECONDS = 14, CLIP = { x: 716, y: 306, width: 708, height: 482, scale: 1 };
const { send, ask, origin, close } = await browser();
await send("Emulation.setDeviceMetricsOverride", { width: 1440, height: 900, deviceScaleFactor: 1.5, mobile: false });
await send("Page.addScriptToEvaluateOnNewDocument", { source: `(()=>{let seed=7;Math.random=()=>((seed=(seed*48271)%2147483647)-1)/2147483646;
const real=performance.now.bind(performance),later=window.requestAnimationFrame.bind(window),day=Date.now.bind(Date);let now=0,held=false,queue=[],id=0,start=0;
performance.now=()=>held?now:real();Date.now=()=>held?start+now:day();
window.requestAnimationFrame=(f)=>held?(queue.push(f),++id):later((t)=>held?queue.push(f):f(t));
window.hold=()=>{now=real();start=day()-now;held=true};window.step=(ms)=>{now+=ms;const run=queue;queue=[];run.forEach((f)=>f(now))};})()` });
const out = new URL("../work/desk/", import.meta.url);
rmSync(out, { recursive: true, force: true }); mkdirSync(out, { recursive: true });
await send("Page.navigate", { url: `${origin}/landing/index.html?lang=en#team` });
await wait(9000);
for (let k = 1; k <= 20; k++) { await ask(`window.scrollTo(0,2000*${k}/20);1`); await wait(60); }
await wait(1500);
await ask(`(()=>{hold();const s=document.createElement("style");s.textContent="html,body,body *{visibility:hidden!important;background:transparent!important}html::before,body::before,body::after,html::after{display:none!important}canvas#bot{visibility:visible!important}";document.head.append(s);return 1})()`);
const down = await ask("scrollY");
for (let i = 0; i < FPS * SECONDS; i++) {
  await ask(`${`step(${1000 / FPS / 3});`.repeat(3)}1`);
  writeFileSync(new URL(`${String(i).padStart(3, "0")}.png`, out), Buffer.from((await send("Page.captureScreenshot", { format: "png", clip: { ...CLIP, y: CLIP.y + down } })).data, "base64"));
}
await close();
process.exit();
