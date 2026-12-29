// Draws the family in a new Affinity document with two workbenches: Presentación looks like index.html, Letras holds one editable curve per letter.
// `node affinity/push.mjs show` repaints only Presentación in the open manguito-font.af and saves it; Letras, with what was changed by hand, stays as it is.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { affinity } from "../../../tools/affinity/client.mjs";

const HERE = new URL(".", import.meta.url);
const read = (file) => JSON.parse(readFileSync(new URL(file, HERE)));
const WEIGHTS = ["Black", "ExtraBold", "Bold", "SemiBold", "Medium", "Regular", "Light", "ExtraLight"];
const SCALE = 0.2, COLUMN = 4400, COLUMNS = 4, ROW = 270, EDGE = 160, GAP = 600, PAGE = 3;
const INK = [5, 58, 38], GUIDE = [245, 111, 11], ONLY = process.argv[2] === "show";
const board = read("../work/board.json");
const groups = (g) => {
  const all = Object.keys(g), one = (test) => all.filter(test), code = (n) => (g[n].code ? String.fromCodePoint(g[n].code) : "");
  const rows = [
    one((n) => /^[A-Z]$/.test(n)).sort(), one((n) => /^[a-z]$/.test(n)).sort(),
    [..."zero one two three four five six seven eight nine".split(" "), "D.leaf", "logo"],
    one((n) => n.length > 1 && /\p{Lu}/u.test(code(n))), one((n) => n.length > 1 && /\p{Ll}|ª|º/u.test(code(n))),
    one((n) => n.includes("_")),
  ];
  const seen = new Set(rows.flat());
  return [...rows, all.filter((n) => !seen.has(n) && g[n].code), all.filter((n) => !seen.has(n) && !g[n].code)];
};

const places = {}, layers = [], titles = [], left = board.width * PAGE + GAP;
let top = 0, tallest = 0;
WEIGHTS.forEach((weight, i) => {
  if (i && i % COLUMNS === 0) top = tallest;
  const glyphs = read(`../work/${weight}.json`), file = `../work/${weight}.guide.json`, guide = existsSync(new URL(file, HERE)) ? read(file) : {};
  const start = left + EDGE + (i % COLUMNS) * COLUMN, end = start + COLUMN - EDGE * 1.5, ours = [], theirs = [];
  let y = top + EDGE + 130;
  titles.push({ name: `Manguito ${weight}`, at: [start, y, 1, 1], d: board.titles[weight], fill: INK });
  places[weight] = {};
  y += 70;
  for (const row of groups(glyphs)) {
    let x = start;
    for (const name of row) {
      const { d, width } = glyphs[name];
      if (x + width * SCALE > end) { x = start; y += ROW; }
      const at = [+x.toFixed(2), y + 200];
      places[weight][name] = [...at, d];
      ours.push({ name, at: [...at, SCALE, -SCALE], d, fill: INK });
      if (guide[name]) theirs.push({ name: `${name} · guía`, at: [...at, SCALE, -SCALE], d: guide[name], stroke: GUIDE, line: 0.8 });
      x += width * SCALE + 46;
    }
    y += ROW + 30;
  }
  tallest = Math.max(tallest, y + EDGE);
  layers.push(["Letras", weight, ours], ...(theirs.length ? [["Letras", `${weight} · guía`, theirs]] : []));
});
layers.unshift(["Letras", "Títulos", titles]);
for (const name of new Set(board.shapes.map((s) => s.layer))) {
  layers.push(["Presentación", name, board.shapes.filter((s) => s.layer === name).map((s) => ({ ...s, at: [0, 0, PAGE, PAGE], line: (s.line ?? 0) * PAGE }))]);
}
const desks = [["Presentación", 0, board.width * PAGE, board.height * PAGE], ["Letras", left, COLUMN * COLUMNS + EDGE / 2, Math.ceil(tallest)]];

const app = await affinity();
const doc = ONLY ? await app.run(`
const {Document}=require('/document.js');const {Selection}=require('/selections.js');const {AddChildNodesCommandBuilder}=require('/commands.js');const {ContainerNodeDefinition}=require('/nodes.js');
const doc=Document.all.find(d=>d.title==='manguito-font');if(!doc)throw new Error('open affinity/manguito-font.af in Affinity first');
const desk=[...doc.currentSpread.children].find(n=>n.userDescription==='Presentación');
for(const n of [...desk.children])doc.deleteSelection(Selection.create(doc,n));
for(const name of ${JSON.stringify(layers.filter(([desk]) => desk === "Presentación").map(([, name]) => name).reverse())}){const b=AddChildNodesCommandBuilder.create();b.setInsertionTarget(desk);b.addNode(ContainerNodeDefinition.create(name));doc.executeCommand(b.createCommand(false));}
console.log(doc.sessionUuid);`) : await app.run(`
const {Document,NewDocumentOptions}=require('/document.js');const {AddChildNodesCommandBuilder,DocumentCommand}=require('/commands.js');const {ContainerNodeDefinition,ShapeNodeDefinition}=require('/nodes.js');
const {UnitType}=require('/units.js');const {Rectangle}=require('/geometry.js');const {ShapeRectangle}=require('/shapes.js');
const o=NewDocumentOptions.createDefault();o.units=UnitType.Pixel;o.width=${desks[0][2]};o.height=${desks[0][3]};o.createArtboard=false;
const doc=Document.createFromOptions(o);
for(const [name,x,w,h] of ${JSON.stringify(desks)}){const def=ShapeNodeDefinition.createDefault();def.shape=ShapeRectangle.create();def.setBoundingRectangle(new Rectangle(x,0,w,h));def.userDescription=name;doc.executeCommand(DocumentCommand.createAddArtboard(def));}
for(const [desk,name] of ${JSON.stringify(layers.map(([desk, name]) => [desk, name]).reverse())}){
  const b=AddChildNodesCommandBuilder.create();b.setInsertionTarget([...doc.currentSpread.children].find(n=>n.userDescription===desk));b.addNode(ContainerNodeDefinition.create(name));doc.executeCommand(b.createCommand(false));
}
console.log(doc.sessionUuid);`);

for (const [desk, layer, list] of layers) {
  if (ONLY && desk !== "Presentación") continue;
  for (let i = 0; i < list.length; i += 80) {
    await app.run(`
const {Document}=require('/document.js');const {AddChildNodesCommandBuilder}=require('/commands.js');const {PolyCurveNodeDefinition}=require('/nodes.js');
const {CurveBuilder,PolyCurve}=require('/geometry.js');const {FillDescriptor}=require('/fills.js');const {Colour}=require('/colours.js');const {LineStyleDescriptor}=require('/linestyle.js');
const doc=Document.all.find(d=>d.sessionUuid==='${doc}');
const layer=[...[...doc.currentSpread.children].find(n=>n.userDescription==='${desk}').children].find(n=>n.userDescription==='${layer}');
const none=FillDescriptor.createNone(),paint=(c)=>c?FillDescriptor.createSolid(Colour.createRGBA8({r:c[0],g:c[1],b:c[2],alpha:255})):none;
const b=AddChildNodesCommandBuilder.create();b.setInsertionTarget(layer);
for(const {name,at:[ox,oy,kx,ky],d,fill,stroke,line,open} of ${JSON.stringify(list.slice(i, i + 80))}){
  const all=PolyCurve.create(),X=v=>ox+v*kx,Y=v=>oy+v*ky;
  for(const part of d.split('Z')){
    if(!part.trim())continue;
    let c=null,px=0,py=0;
    for(const [,op,args] of part.matchAll(/([MLHVC])([^MLHVC]*)/g)){
      const n=(args.match(/-?[\\d.]+(?:e-?\\d+)?/g)||[]).map(Number);
      if(op==='M'){[px,py]=n;c=CurveBuilder.create().beginXY(X(px),Y(py));for(let k=2;k<n.length;k+=2){px=n[k];py=n[k+1];c.lineToXY(X(px),Y(py));}}
      else if(op==='C'){for(let k=0;k<n.length;k+=6){c.addBezierXY(X(n[k]),Y(n[k+1]),X(n[k+2]),Y(n[k+3]),X(n[k+4]),Y(n[k+5]));px=n[k+4];py=n[k+5];}}
      else {const s=op==='L'?2:1;for(let k=0;k<n.length;k+=s){if(op==='L'){px=n[k];py=n[k+1];}else if(op==='H')px=n[k];else py=n[k];c.lineToXY(X(px),Y(py));}}
    }
    if(!open)c.close();
    all.addCurve(c.createCurve());
  }
  const def=PolyCurveNodeDefinition.create(all,paint(fill),paint(stroke),LineStyleDescriptor.createDefault(line||0),none);def.userDescription=name;b.addPolyCurveNode(def);
}
doc.executeCommand(b.createCommand(false));`);
  }
}
if (ONLY) await app.run(`const {Document}=require('/document.js');Document.all.find(d=>d.sessionUuid==='${doc}').save();`);
else writeFileSync(new URL("places.json", HERE), JSON.stringify({ document: doc, scale: SCALE, places }));
const picture = await app.picture(doc);
if (picture) writeFileSync(new URL("../work/affinity.jpg", HERE), Buffer.from(picture, "base64"));
console.log(`${desks.map(([name, , w, h]) => `${name} ${w}×${h}`).join(", ")}, ${layers.reduce((n, [, , l]) => n + l.length, 0)} curves\ndocument ${doc}`);
process.exit();
