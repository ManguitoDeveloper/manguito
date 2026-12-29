// Reads the curves back from the open Affinity document; the glyphs changed by hand become edits/<weight>.json, which build.py prefers.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { affinity } from "../../../tools/affinity/client.mjs";

const HERE = new URL(".", import.meta.url);
const { document: last, scale, places } = JSON.parse(readFileSync(new URL("places.json", HERE)));
const app = await affinity();
const round = (v) => +v.toFixed(1);
const numbers = (d) => {
  const out = [];
  let x = 0, y = 0;
  for (const [, op, args] of d.matchAll(/([MLHVC])([^MLHVCZ]*)/g)) {
    const n = (args.match(/-?[\d.]+(?:e-?\d+)?/g) ?? []).map(Number);
    if (op === "H") for (x of n) out.push([x, y]);
    else if (op === "V") for (y of n) out.push([x, y]);
    else for (let i = 0; i < n.length; i += 2) out.push([x, y] = [n[i], n[i + 1]]);
  }
  return out;
};
const same = (a, b) => {
  const near = (p, list) => list.some((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 1);
  const [p, q] = [numbers(a), numbers(b)];
  return p.every((point) => near(point, q)) && q.every((point) => near(point, p));
};

for (const [weight, spots] of Object.entries(places)) {
  const read = JSON.parse(await app.run(`
const {Document}=require('/document.js');
const doc=Document.all.find(d=>d.sessionUuid==='${last}')||Document.all.find(d=>/^Manguito\\b/.test(d.title));
if(!doc)throw new Error('open Manguito.af in Affinity first');
const desk=[...doc.currentSpread.children].find(n=>n.userDescription==='Letras')||doc.currentSpread;
const layer=[...desk.children].find(n=>n.userDescription==='${weight}'),out={};
for(const node of layer.children){
  if(!node.isPolyCurveNode)continue;
  const at=node.baseToSpreadTransform,parts=[];
  for(let i=0;i<node.polyCurve.curveCount;i++)parts.push([...node.polyCurve.at(i).beziers].map(b=>[b.start,b.c1,b.c2,b.end].map(p=>at.applyToPoint(p)).map(p=>[p.x,p.y])));
  out[node.userDescription]=parts;
}
console.log(JSON.stringify(out));`));
  const file = new URL(`../edits/${weight}.json`, HERE);
  const edits = existsSync(file) ? JSON.parse(readFileSync(file)) : {};
  const changed = [];
  for (const [name, parts] of Object.entries(read)) {
    if (!spots[name]) continue;
    const [ox, oy, placed] = spots[name];
    const at = ([x, y]) => `${round((x - ox) / scale)} ${round((oy - y) / scale)}`;
    const d = parts.map((part) => `M${at(part[0][0])}` + part.map(([a, b, c, e]) => {
      const flat = Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-4 && Math.hypot(c[0] - e[0], c[1] - e[1]) < 1e-4;
      return flat ? `L${at(e)}` : `C${at(b)} ${at(c)} ${at(e)}`;
    }).join("") + "Z").join("");
    if (!same(d, placed)) { edits[name] = d; changed.push(name); }
  }
  if (changed.length) { mkdirSync(new URL("../edits/", HERE), { recursive: true }); writeFileSync(file, JSON.stringify(edits, null, 1)); }
  console.log(`${weight}: ${Object.keys(read).length} read, changed: ${changed.join(" ") || "none"}`);
}
process.exit();
