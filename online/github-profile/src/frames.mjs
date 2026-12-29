// Films Manguibot saying hello, one still per frame with a clear background: work/wave/000.png ... The page's clock is ours, so every frame is exactly 1/20 s after the one before.
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { browser, wait } from "../kit.mjs";

const FPS = 20, SECONDS = 5, out = new URL("../work/wave/", import.meta.url);
rmSync(out, { recursive: true, force: true }); mkdirSync(out, { recursive: true });
const { send, ask, show, picture, close } = await browser();
await send("Page.addScriptToEvaluateOnNewDocument", { source: `(()=>{const real=performance.now.bind(performance),later=window.requestAnimationFrame.bind(window),day=Date.now.bind(Date);let now=0,held=false,queue=[],id=0;
performance.now=()=>held?now:real();Date.now=()=>held?start+now:day();let start=0;
window.requestAnimationFrame=(f)=>held?(queue.push(f),++id):later((t)=>held?queue.push(f):f(t));
window.hold=()=>{now=real();start=day()-now;held=true};window.step=(ms)=>{now+=ms;const run=queue;queue=[];run.forEach((f)=>f(now))};})()` });
await show(`<div id="him" style="width:600px;height:600px"></div><script type="module">import{mountMascot}from"/manguibot/demo/package/mascot.standalone.js";window.him=await mountMascot(document.querySelector("#him"),{interactive:false,greet:false,bored:false,shade:false,maxPixelRatio:2});</script>`, 600, 600, 1.5);
for (let i = 0; i < 200 && !(await ask("Boolean(window.him)")); i++) await wait(100);
await wait(1200); await ask("hold();him.play('wave');1");
for (let i = 0; i < FPS * SECONDS; i++) {
  await ask(`step(${1000 / FPS / 2});step(${1000 / FPS / 2});1`);
  let png = await picture();
  while (png.length < 20000) { await ask("step(0);1"); png = await picture(); } // now and then the browser hands over the page before he is on it
  writeFileSync(new URL(`${String(i).padStart(3, "0")}.png`, out), png);
}
await close();
process.exit();
