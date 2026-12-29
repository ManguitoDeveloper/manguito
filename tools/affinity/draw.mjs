// Draws in the open Affinity: one artboard per name, then curves and pictures on them. boards: [[name, x, y]], all w x h, or [[name, x, y, w, h]] when each has its own size. They go in a new document, or in the open one whose title is given; clear empties that one first. save only works for a document that already has a file.
import { execFileSync } from "node:child_process";
import { existsSync, statSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { affinity } from "./client.mjs";

export function openFile(file, { background = false } = {}) {
  if (process.platform === "win32") return execFileSync("cmd", ["/c", "start", "", file]);
  if (process.platform === "darwin") return execFileSync("open", [...(background ? ["-g"] : []), "-a", "Affinity", file]);
  return execFileSync("xdg-open", [file]);
}

export async function draw(boards, w, h, title, clear, dpi = 72) {
const app = await affinity();
const doc = await app.run(`
const {Document,NewDocumentOptions}=require('/document.js');const {DocumentCommand}=require('/commands.js');const {ShapeNodeDefinition}=require('/nodes.js');
const {UnitType}=require('/units.js');const {Rectangle}=require('/geometry.js');const {ShapeRectangle}=require('/shapes.js');
const o=NewDocumentOptions.createDefault();o.units=UnitType.Pixel;o.width=${w};o.height=${h};o.dpi=${dpi};o.createArtboard=false;
const title=${JSON.stringify(title ?? null)},doc=title?Document.all.find(d=>d.title===title):Document.createFromOptions(o);
if(!doc)throw new Error(title+" is not open");
if(${Boolean(title && clear)}){const {Selection}=require('/selections.js');for(const n of [...doc.currentSpread.children])doc.deleteSelection(Selection.create(doc,n));}
const there=[...doc.currentSpread.children].map(n=>n.userDescription),twice=${JSON.stringify(boards.map(([name]) => name))}.filter(n=>there.includes(n));if(twice.length)throw new Error("Already there, delete first: "+twice.join(", "));
for(const [name,x,y,bw=${w},bh=${h}] of ${JSON.stringify(boards)}){const def=ShapeNodeDefinition.createDefault();def.shape=ShapeRectangle.create();def.setBoundingRectangle(new Rectangle(x,y,bw,bh));def.userDescription=name;doc.executeCommand(DocumentCommand.createAddArtboard(def));}
console.log(doc.sessionUuid);`);

// inside: the name of a shape on the artboard. What goes in it is cut by its edge.
const START = (board, inside) => `
const {Document}=require('/document.js');const {AddChildNodesCommandBuilder}=require('/commands.js');
const doc=Document.all.find(d=>d.sessionUuid==='${doc}'),board=[...doc.currentSpread.children].find(n=>n.userDescription===${JSON.stringify(board)}),into=${inside ? `[...board.children].find(n=>n.userDescription===${JSON.stringify(inside)})` : "board"};`;

/** off: texts more than 0.3 px out of place. Affinity gives the size of the curve for a text on one, so look at those. */
const told = { texts: 0, off: [] };

const shapes = (board, ox, oy, items, inside) => app.run(`${START(board, inside)}
const {ContainerNodeDefinition,PolyCurveNodeDefinition}=require('/nodes.js');const {CurveBuilder,PolyCurve,Transform}=require('/geometry.js');
const {FillDescriptor,GradientFill,GradientFillType,BlendMode}=require('/fills.js');const {Colour,Gradient}=require('/colours.js');const {LineStyleDescriptor}=require('/linestyle.js');
const OX=${ox},OY=${oy},none=FillDescriptor.createNone(),ink=([r,g,b,alpha])=>Colour.createRGBA8({r,g,b,alpha});
const fade=({stops,from:[x,y],to:[u,v],toY,radial})=>{const l=Math.hypot(u-x,v-y)||1,ly=toY?Math.hypot(toY[0]-x,toY[1]-y)||1:l,kind=radial&&Math.abs(ly-l)>1e-3?(GradientFillType.Elliptical??GradientFillType.Radial??GradientFillType.Linear):radial?(GradientFillType.Radial??GradientFillType.Elliptical??GradientFillType.Linear):GradientFillType.Linear;return FillDescriptor.create(GradientFill.create(Gradient.create(stops.map(([position,c])=>({colour:ink(c),position}))),kind),false,Transform.createTranslate(x+OX,y+OY).multiply(Transform.createRotate(Math.atan2(v-y,u-x))).multiply(Transform.createScale(l,ly)),BlendMode.Normal,false);};
const curves=(d,open=false)=>{
  const all=[];
  let c=null;
  const push=(close)=>{if(!c)return;if(close)c.close();all.push(c.createCurve());c=null;};
  for(const [,op,args] of d.matchAll(/([MLCZ])([^MLCZ]*)/g)){
    if(op==='Z'){push(!open);continue;}
    const n=(args.match(/-?[\\d.]+(?:e-?\\d+)?/g)||[]).map((v,k)=>+v+(k%2?OY:OX));
    if(op==='M'){push(!open);c=CurveBuilder.create().beginXY(n[0],n[1]);for(let k=2;k<n.length;k+=2)c.lineToXY(n[k],n[k+1]);}
    else if(op==='C')for(let k=0;k<n.length;k+=6)c.addBezierXY(n[k],n[k+1],n[k+2],n[k+3],n[k+4],n[k+5]);
    else for(let k=0;k<n.length;k+=2)c.lineToXY(n[k],n[k+1]);
  }
  push(!open);
  return all;
};
const node=(s)=>{
  const all=PolyCurve.create();for(const c of curves(s.d,s.open))all.addCurve(c);
  const def=PolyCurveNodeDefinition.create(all,s.stops?fade(s):s.fill?FillDescriptor.createSolid(ink(s.fill)):none,s.stroke?FillDescriptor.createSolid(ink(s.stroke)):none,LineStyleDescriptor.createDefault(s.line||0),none);
  def.userDescription=s.name;return def;
};
const add=(target,list)=>{const b=AddChildNodesCommandBuilder.create();b.setInsertionTarget(target);list(b);doc.executeCommand(b.createCommand(false));};
const {ArtTextNodeDefinition,CurvePathTextNodeDefinition}=require('/nodes.js');const {StoryBuilder}=require('/storybuilder.js');const {StoryDelta}=require('/storydelta.js');const {GlyphAttDoubleType,ParagraphAlignXType}=require('affinity:story');const {LineStyle}=require('/linestyle.js');const {Selection}=require('/selections.js');
const ALIGN={middle:ParagraphAlignXType.Centre,end:ParagraphAlignXType.Right};
const story=({runs,align})=>{const sb=StoryBuilder.create();sb.setToArtisticTextDefaultStyle(doc.dpi,doc.rasterFormat);if(ALIGN[align]!==undefined)sb.applyParagraphDelta(StoryDelta.createAlignX(ALIGN[align]));
  for(const r of runs){for(const delta of [StoryDelta.createPostscriptName(r.font),StoryDelta.createGlyphDouble(GlyphAttDoubleType.Height,r.size),StoryDelta.createGlyphDouble(GlyphAttDoubleType.CharacterSpacing,r.space||0),StoryDelta.createBrushFill(FillDescriptor.createSolid(ink(r.fill))),StoryDelta.createPenFill(r.stroke?FillDescriptor.createSolid(ink(r.stroke)):none),...(r.stroke?[StoryDelta.createGlyphLineStyleDescriptor(LineStyleDescriptor.create(LineStyle.createDefaultWithWeight(r.line),{isBehind:r.behind}))]:[])])sb.applyGlyphDelta(delta);sb.addText(r.string);}
  return sb;};
let texts=0;
const write=(target,s)=>{const t=s.text,x=t.at[0]+OX,y=t.at[1]+OY;let def;
  if(t.on){const way=PolyCurve.create();way.addCurve(curves(t.on,true)[0]);def=CurvePathTextNodeDefinition.createFromStoryBuilder(way,story(t));}else def=ArtTextNodeDefinition.createFromStoryBuilder({x,y},story(t));
  def.userDescription='new text';add(target,b=>b.addNode(def));const put=()=>[...target.children].find(n=>n.userDescription==='new text');
  if(t.turn)doc.applyTransform(Transform.createTranslate(x,y).multiply(Transform.createRotate(t.turn)).multiply(Transform.createTranslate(-x,-y)),Selection.create(doc,put()));
  const [a,c,d,e]=t.ink,cos=Math.cos(t.turn),sin=Math.sin(t.turn),corners=[[a,c],[d,c],[d,e],[a,e]].map(([u,v])=>[u*cos-v*sin+x,u*sin+v*cos+y]),xs=corners.map(p=>p[0]),ys=corners.map(p=>p[1]),box=put().getSpreadBaseBox(false);
  const off=[box.x-Math.min(...xs),box.y-Math.min(...ys),box.x+box.width-Math.max(...xs),box.y+box.height-Math.max(...ys)].map(v=>+v.toFixed(2));texts++;
  if(!t.on&&off.some(v=>Math.abs(v)>0.3))console.log('OFF '+JSON.stringify([s.name,t.runs[0].font,+t.runs[0].size.toFixed(1),t.on?'curved':t.turn?'tilted':'straight',...off]));
  put().userDescription=s.name;};
let run=[];const flush=()=>{if(run.length){const now=run;run=[];add(into,b=>now.forEach(s=>b.addPolyCurveNode(node(s))));}};
for(const s of ${JSON.stringify(items)}){
  if(s.text){flush();write(into,s);continue;}
  if(!s.group){run.push(s);continue;}
  flush();add(into,b=>b.addNode(ContainerNodeDefinition.create('new group')));
  const group=[...into.children].find(n=>n.userDescription==='new group');
  let part=[];const drop=()=>{if(part.length){const now=part;part=[];add(group,b=>now.forEach(p=>b.addPolyCurveNode(node(p))));}};
  for(const p of s.group){if(p.text){drop();write(group,p);}else part.push(p);}
  drop();
  group.userDescription=s.name;
}
flush();console.log('TEXTS '+texts);`).then((said)=>{for(const line of said.split('\n')){if(line.startsWith('TEXTS '))told.texts+=+line.slice(6);if(line.startsWith('OFF '))told.off.push([board,...JSON.parse(line.slice(4))]);}return said;});

const picture = (board, ox, oy, { name, at: [x, y, w], size: [pw, ph], pixels }, inside) => app.run(`${START(board, inside)}
const {ImageNodeDefinition}=require('/nodes.js');const {Bitmap,RasterFormat}=require('/rasterobject.js');const {PixelReaderWriterRGBA8}=require('/pixelaccessor.js');const {Transform}=require('/geometry.js');const {Selection}=require('/selections.js');
const text='${pixels}',code=new Uint8Array(128);[...'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'].forEach((c,i)=>{code[c.charCodeAt(0)]=i;});
const bytes=new Uint8Array(${pw * ph * 4});
for(let i=0,o=0;i<text.length;i+=4){const n=code[text.charCodeAt(i)]<<18|code[text.charCodeAt(i+1)]<<12|code[text.charCodeAt(i+2)]<<6|code[text.charCodeAt(i+3)];bytes[o++]=n>>16;bytes[o++]=n>>8&255;bytes[o++]=n&255;}
const bitmap=Bitmap.create(${pw},${ph},RasterFormat.RGBA8),pen=PixelReaderWriterRGBA8.create(bitmap);
for(let y=0,o=0;y<${ph};y++)for(let x=0;x<${pw};x++,o+=4)if(bytes[o+3])pen.writePixel(x,y,{r:bytes[o],g:bytes[o+1],b:bytes[o+2],alpha:bytes[o+3]});
pen.dispose?.();
const def=ImageNodeDefinition.create(RasterFormat.RGBA8);def.bitmap=bitmap;def.userDescription='new picture';
const b=AddChildNodesCommandBuilder.create();b.setInsertionTarget(into);b.addImageNode(def);doc.executeCommand(b.createCommand(true));
const put=()=>[...into.children].find(n=>n.userDescription==='new picture'),box=put().getSpreadBaseBox(false),k=${w}/box.width;
doc.applyTransform(Transform.createTranslate(${x + ox},${y + oy}).multiply(Transform.createScale(k,k)).multiply(Transform.createTranslate(-box.x,-box.y)),Selection.create(doc,put()));put().userDescription=${JSON.stringify(name)};`);

/** Everything of one artboard, in order. */
const fill = async (board, x, y, items) => {
  let run = [], into;
  const flush = async () => { if (run.length) await shapes(board, x, y, run, into); run = []; };
  for (const item of items) {
    if (item.pixels) { await flush(); await picture(board, x, y, item, item.inside); continue; }
    if (item.inside !== into || run.length > 60) { await flush(); into = item.inside; }
    run.push(item);
  }
  await flush();
};

/** Saves on the Desktop and closes. Affinity sometimes closes without answering, so a finished file there counts as an answer. */
const saveNew = async (name) => {
  const desktop = (await app.run("console.log(require('/application.js').app.userDesktopPath)")).trim() || join(homedir(), "Desktop");
  const file = join(desktop, name), size = () => (existsSync(file) ? statSync(file).size : 0);
  if (size()) throw new Error(`${file} is already there: move it away first`);
  const answer = app.run(`${START("")}const path=${JSON.stringify(file)};doc.saveAs(path);console.log(path);doc.close();`);
  const seen = async () => { for (let before = -1, same = 0; same < 8; await new Promise((r) => setTimeout(r, 1000))) { const now = size(); same = now && now === before ? same + 1 : 0; before = now; } return file; };
  return Promise.race([answer, seen()]);
};

return { doc, told, shapes, picture, fill, saveNew, look: () => app.picture(doc), save: () => app.run(`${START("")}doc.save();console.log(doc.isDirty?"not saved":"saved",doc.path);`) };
}
