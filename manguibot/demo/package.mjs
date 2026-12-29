import { build } from "esbuild";
import { copyFileSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
const out = "package", version = JSON.parse(readFileSync("node_modules/three/package.json", "utf8")).version;
mkdirSync(`${out}/assets`, { recursive: true });
const common = { entryPoints: ["src/mount.js"], bundle: true, minify: true, format: "esm", target: "es2022" };
await build({ ...common, outfile: `${out}/mascot.js`, external: ["three"], alias: {}, plugins: [] });
await build({ ...common, outfile: `${out}/mascot.standalone.js` });
for (const [from, to] of [["../../3d/glb/manguibot.small.glb", "mascot.glb"], ...["face.json", "led.png", "reflections.hdr", "symbols_a.png", "symbols_b.png"].map((n) => [n, n])]) copyFileSync(`assets/${from}`, `${out}/assets/${to}`);
writeFileSync(`${out}/package.json`, JSON.stringify({ name: "manguitodev-mascot", version: "1.0.0", private: true, license: "SEE LICENSE IN LICENSE.md", type: "module", main: "mascot.js", types: "mascot.d.ts", exports: { ".": { types: "./mascot.d.ts", default: "./mascot.js" }, "./standalone": { types: "./mascot.d.ts", default: "./mascot.standalone.js" }, "./assets/*": "./assets/*" }, sideEffects: false, peerDependencies: { three: `^${version}` } }, null, 2) + "\n");
writeFileSync(`${out}/LICENSE.md`, [readFileSync("src/package-license.md", "utf8"), ...[["three.js", "node_modules/three/LICENSE"], ["meshoptimizer", "../../node_modules/meshoptimizer/LICENSE.md"]].map(([name, file]) => `## ${name}\n\n\`\`\`text\n${readFileSync(file, "utf8").trim()}\n\`\`\`\n`)].join("\n"));
const states = [...readFileSync("src/mascot.js", "utf8").match(/const POSES = \[([\s\S]*?)\]/)[1].matchAll(/"(\w+)"/g)].map((m) => m[1]);
writeFileSync(`${out}/mascot.d.ts`, `export type MascotState =\n${states.map((s) => `  | "${s}"`).join("\n")};

export interface MascotOptions {
  /** State to start in. Default "neutral". */
  state?: MascotState;
  /** Follows the pointer, can be poked, petted, carried. Default true. */
  interactive?: boolean;
  /** false: he still looks and reacts to touches, but nobody can drag him or his hands. His leaf can always be pulled. Default true. */
  movable?: boolean;
  /** false: he never wanders off, gets curious or falls asleep. Default true. */
  bored?: boolean;
  /** The state he comes back to after every reaction. It has to be one that repeats. Default "neutral". */
  rest?: MascotState;
  /** Waves when it appears. Default: same as interactive. */
  greet?: boolean;
  /** Where the assets folder is served. Default: next to the script. */
  assetsUrl?: string;
  /** Upper limit for sharpness on dense screens. Default 2. */
  maxPixelRatio?: number;
  /** 1 fits the mascot with room to move, higher is closer. */
  zoom?: number;
  /** The soft shade on the ground under him. Default true. */
  shade?: boolean;
  /** Text for screen readers. Default "Mascot". */
  label?: string;
  /** Called with every new state, also when it returns to "neutral". */
  onState?: (state: MascotState) => void;
  /** Called with a short description when the visitor plays with it. */
  onEvent?: (event: string) => void;
}

/** The hollow coat and the screen module. The defaults are his normal look. */
export interface MascotShell {
  /** 0..1, the smooth dark inside of the coat. null: on whenever the screen is not in place. Default null. */
  get hollow(): number;
  set hollow(value: number | null);
  /** 0 his screen, 1 the loose module with its grey shell. Default 0. */
  module: number;
  /** 0..1, size of the screen; 0 leaves the coat empty. Default 1. */
  size: number;
  /** 0..1, light of the face. Default 1. */
  light: number;
  /** 0..1, turns the screen off and on like an old TV: the picture folds into a star of light, then a dot. Default 1. */
  power: number;
  /** How far the glass is pushed out, about -0.05..0.08. Default 0. */
  bulge: number;
  /** How much fatter the coat is, about 0..0.02. Default 0. */
  plump: number;
}

export interface Mascot {
  readonly canvas: HTMLCanvasElement;
  readonly states: readonly MascotState[];
  readonly state: MascotState;
  interactive: boolean;
  movable: boolean;
  bored: boolean;
  rest: MascotState;
  readonly shell: MascotShell;
  play(state: MascotState): void;
  /** Length in seconds, and the part that repeats if it loops. */
  info(state: MascotState): { seconds: number; loop?: [number, number] };
  /** Stops it and frees the memory. */
  dispose(): void;
}

export const STATES: readonly MascotState[];
export function mountMascot(host: HTMLElement, options?: MascotOptions): Promise<Mascot>;
`);
for (const n of ["mascot.js", "mascot.standalone.js", ...["mascot.glb", "face.json", "led.png", "reflections.hdr", "symbols_a.png", "symbols_b.png"].map((x) => `assets/${x}`)]) { const b = readFileSync(`${out}/${n}`); console.log(n.padEnd(26), `${(b.length / 1024).toFixed(0)} KB`.padStart(8), `${(gzipSync(b).length / 1024).toFixed(0)} KB zipped`.padStart(16)); }
