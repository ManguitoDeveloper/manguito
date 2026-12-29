// The production line (line/) is a file of its own, assets/line.js. The page fetches it once its first screen is done and starts it in a thread of its own (src/line.js, src/hall.js). The models and pictures of Manguibot are in the page already, so the page lends them in window.__lent; the code comes with the file.
// line/src stays as it is. Its main.js is a script for a page of its own, so here it becomes a function, and what it takes from that page (document, the address, the size of the window) comes from src/hall.js.
import { build } from "esbuild";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const LOADS = { ".glb": "dataurl", ".hdr": "dataurl", ".png": "dataurl", ".webp": "dataurl", ".svg": "dataurl" }, lent = []; // lent: the files the scene takes from the page

/** What the page has to import to lend it. packLine() finds out, so it goes first. */
export const lends = () => `${lent.map((path, i) => `import l${i} from ${JSON.stringify(path)};`).join("\n")}\nwindow.__lent = [${lent.map((_, i) => `l${i}`).join()}];`;

/** How the file starts in a thread: it waits for the first message, which brings what the page lends. It is only text here. */
const thread = (open) => {
  let quiet = false, asked = 0; const early = [], drawn = {}, post = (note) => self.postMessage(note);
  const breathe = () => new Promise((go) => { (function look() { setTimeout(() => (quiet ? go() : look()), quiet ? 0 : 40); })(); });
  const picture = async (src) => (src.startsWith("data:image/svg") ? new Promise((go) => { drawn[++asked] = go; post({ draw: asked, src }); }) : createImageBitmap(await (await fetch(src)).blob())); // only a page can draw an svg
  self.onmessage = async ({ data }) => {
    if ("quiet" in data) { ({ quiet } = data); return; } if ("words" in data) { self.__words = data.words; return; } if (data.drawn) { drawn[data.drawn](data.picture); return; } if (!data.start) { if (self.hall) self.hall.take(data); else early.push(data); return; }
    ({ quiet } = data.start); try {
      const probe = new OffscreenCanvas(1, 1).getContext("webgl2"); if (!probe) throw new Error("No WebGL in a thread"); probe.getExtension("WEBGL_lose_context")?.loseContext();
      self.__lent = data.lent; open(); const { furnish, openHall } = self.__hall; furnish({ ...data.start, picture }); self.hall = await openHall(data.start, post, breathe); early.forEach((note) => self.hall.take(note)); post({ ready: true });
    } catch (error) { post({ failed: String(error?.stack ?? error) }); }
  };
};

/** What assets/line.js holds: one function. In the page it only leaves the scene in window.__hall when it is called. */
export async function packLine() {
  const { outputFiles: [js] } = await build({ stdin: { contents: `import { furnish, openHall } from "./src/hall.js"; self.__hall = { furnish, openHall };`, resolveDir: ".", loader: "js" }, bundle: true, minify: true, format: "iife", target: "es2022", write: false, loader: LOADS, alias: { three: resolve("node_modules/three") }, define: { innerWidth: "self.__size.width", innerHeight: "self.__size.height" },
    plugins: [{ name: "line", setup(b) {
      b.onResolve({ filter: /\.(glb|hdr|png|webp|json)$/ }, ({ path, resolveDir }) => { const full = resolve(resolveDir, path); if (full.startsWith(resolve("line"))) return undefined; if (!lent.includes(full)) lent.push(full); return { path: String(lent.indexOf(full)), namespace: "lent" }; });
      b.onLoad({ filter: /.*/, namespace: "lent" }, ({ path }) => ({ contents: `export default self.__lent[${path}];`, loader: "js" }));
      b.onLoad({ filter: /line\/src\/main\.js$/ }, ({ path }) => {
        const lines = readFileSync(path, "utf8").split("\n"), last = lines.findLastIndex((l) => l.startsWith("import ")), body = lines.slice(last + 1).join("\n");
        for (const [hook, does] of [["window.__line =", "leaves its handle"], ["window.__pause", "takes its pause"]]) if (!body.includes(hook)) throw new Error(`line/src/main.js no longer ${does} in ${hook}`); return { contents: `${lines.slice(0, last + 1).join("\n")}\nexport default async function ({ document, window, location, history, addEventListener, IntersectionObserver }) {\n${body}\nreturn window.__line;\n}`, loader: "js" };
      });
    } }] });
  return `self.__line=function(){const open=()=>{${js.text}};if(typeof document!=="undefined")open();else(${thread})(open)};if(typeof document==="undefined")self.__line();`;
}
