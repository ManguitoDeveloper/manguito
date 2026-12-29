import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { PATHS, asked, atExit, needFfmpeg, open, pool } from "./media.mjs";

const MOODS = {
  neutral: 0.9, happy: 1, excited: 1.1, love: 1.6, giggle: 1, surprised: 0.9, curious: 1.2, thinking: 1.4, sad: 1.4, angry: 1.2, sleepy: 2.2, dizzy: 1.2, emo: 1.6,
  wave: 0.9, wavethumb: 1.3, highfive: 0.55, bye: 1.2, thanks: 1.2, beg: 1.2, thumbsup: 1, thumbsdown: 1, clap: 1, salute: 0.9, shrug: 1, presentright: 1.6, presentleft: 1.6, sixseven: 1.2, wink: 0.6, dance: 1.2, rock: 1.2,
  loading: 1.2, success: 1.7, alert: 1, lowbattery: 1.4, error: 1.2, offline: 1.4, off: 1.6, on: 2.4,
};
const VIEWS = { front: 0, quarter: 31, side: 90, back: 180 };
const HELD = { phone: ["phone", 3.2], cv: ["paper", 2.2], agenda: ["notes", 1.4], clipboard: ["writes", 1.4], megaphone: ["talks", 1.3], headset: ["headset", 2] };
const TRADES = ["explores", "researches", "plans", "explains", "keeps", "designs", "builds", "stores", "reviews", "guards", "tests", "launches"];
const DESK = { "at-desk-front": { az: 0, lift: 0.22 }, "at-desk-side": { az: 80, lift: 0.22 }, "at-desk-above": { az: 0, lift: 1.05 }, "desk-alone": { az: 0, lift: 0.3, alone: true } };
const OBJECTS = {
  "toolbox-closed": { plan: "thing", thing: "toolbox", az: -28, lift: 0.36 },
  "toolbox-open": { plan: "thing", thing: "toolbox", open: true, az: -28, lift: 0.7 },
  "pull-cord": { plan: "thing", thing: "cord", az: 0, lift: 0 },
  "d-with-leaf": { plan: "d" },
};

const jobs = [
  ...Object.entries(MOODS).map(([name, at]) => ({ file: `moods/${name}`, spec: { plan: "mood", name, at } })),
  ...Object.entries(VIEWS).map(([view, turn]) => ({ file: `views/view-${view}`, spec: { plan: "mood", name: "neutral", at: 0.9, turn } })),
  ...Object.entries(VIEWS).map(([view, turn]) => ({ file: `views/green-view-${view}`, spec: { plan: "green", turn } })),
  ...Object.entries(HELD).map(([thing, [id, at]]) => ({ file: `holding/holds-${thing}`, spec: { plan: "held", id, at } })),
  ...Object.entries(DESK).map(([name, how]) => ({ file: `desk/${name}`, spec: { plan: "desk", ...how } })),
  ...TRADES.map((name) => ({ file: `helpers/${name}`, path: "/crew", spec: { name } })),
  { file: "helpers/crowd", spec: { plan: "crowd" } },
  ...Object.entries(OBJECTS).map(([name, spec]) => ({ file: `objects/${name}`, spec })),
];

const { again, wanted } = asked(jobs);
needFfmpeg();
const out = (kind, file) => join(PATHS.pictures, kind, `${file}.${kind}`);
const todo = wanted.filter((j) => (again || !existsSync(out("png", j.file)) || !existsSync(out("webp", j.file))));
const data = (url) => Buffer.from(url.split(",")[1], "base64");
const studio = await open();
const failed = await pool(studio, todo, async (page, { file, path, spec }) => {
  const made = await page.job(spec, path);
  if (made.cut) throw new Error("it touches the edge of its picture");
  for (const kind of ["png", "webp"]) mkdirSync(dirname(out(kind, file)), { recursive: true });
  writeFileSync(out("webp", file), data(made.webp));
  const part = `${out("png", file)}.part`;
  const drop = () => rmSync(part, { force: true }), forget = atExit(drop);
  try {
    execFileSync("ffmpeg", ["-v", "error", "-y", "-f", "png_pipe", "-i", "pipe:0", "-map_metadata", "-1", "-c:v", "png", "-compression_level", "9", "-pred", "mixed", "-pix_fmt", "rgba", "-f", "image2", "-update", "1", part], { input: data(made.png) });
    renameSync(part, out("png", file));
  } finally {
    drop();
    forget();
  }
  console.log(`${file} ${made.width}x${made.height}`);
});
studio.close();
console.log(`${todo.length - failed.length} made, ${wanted.length - todo.length} already there, ${failed.length} failed`);
process.exit(failed.length ? 1 : 0);
