import { spawn } from "node:child_process";
import { existsSync, mkdirSync, renameSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { FPS, PATHS, asked, atExit, needFfmpeg, open, pool } from "./media.mjs";

const SIZE = 1080;
const FRAMING = {
  movement: [0.12, 0.066, 0.768, 0.768],
  wide: [0.11, -0.12, 1.1, 1.1],
  green: [0.025, 0.075, 0.95, 0.95],
  morph: [0.025, -0.04, 0.96, 0.96],
};
const MOVEMENTS = [
  "neutral", "happy", "excited", "love", "giggle", "surprised", "curious", "thinking", "sad", "angry", "sleepy", "dizzy", "emo",
  "wave", "wavethumb", "highfive", "bye", "thanks", "beg", "thumbsup", "thumbsdown", "clap", "salute", "shrug", "presentright", "presentleft", "sixseven", "wink", "dance", "rock",
  "loading", "success", "alert", "lowbattery", "error", "offline", "off", "on",
];
const HOLDING = {
  "megaphone-shouts": "talks", "megaphone-points": "points", "clipboard-writes": "writes", "clipboard-shows": "shows", "agenda-writes": "notes", "agenda-shows": "agenda",
  phone: "phone", cv: "paper", headset: "headset", stretch: "stretch", flies: "leans",
};
const WIDE = ["megaphone-shouts", "megaphone-points", "cv"];
const GREEN = { hovers: "hovers", waves: "waves", cheers: "cheers", "wide-eyes": "wide", startled: "startle", "eyes-shut": "shut", glad: "glad", focused: "focus", "in-doubt": "doubt", calm: "calm" };

const jobs = [
  ...MOVEMENTS.map((name) => ({ file: `manguibot/${name}`, spec: { plan: "state", name, crop: FRAMING.movement } })),
  ...Object.entries(HOLDING).map(([name, id]) => ({ file: `manguibot/${name}`, spec: { plan: "act", id, crop: WIDE.includes(name) ? FRAMING.wide : FRAMING.movement } })),
  ...Object.entries(GREEN).map(([name, id]) => ({ file: `green-manguito/${name}`, spec: { plan: "green", id, crop: FRAMING.green } })),
  { file: "morph/d-to-manguibot-and-back", spec: { plan: "morph", crop: FRAMING.morph } },
];

const COLOR = "scale=out_color_matrix=bt709:out_range=tv";
const TAGS = ["-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-color_range", "tv", "-map_metadata", "-1", "-an", "-r", String(FPS)];
const encode = (webm, mp4) => [
  "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgba", "-s", `${SIZE}x${SIZE}`, "-r", String(FPS), "-i", "pipe:0",
  "-filter_complex", `[0:v]split[a][b];color=white:s=${SIZE}x${SIZE}:r=${FPS},format=rgba[white];[white][b]overlay=shortest=1:format=rgb,${COLOR},format=yuv420p[mp4];[a]${COLOR},format=yuva420p[webm]`,
  "-map", "[webm]", "-c:v", "libvpx-vp9", "-b:v", "0", "-crf", "42", "-deadline", "good", "-cpu-used", "2", "-row-mt", "1", "-auto-alt-ref", "0", "-g", "150", ...TAGS, "-f", "webm", webm,
  "-map", "[mp4]", "-c:v", "libx264", "-preset", "slow", "-crf", "24", "-profile:v", "high", "-movflags", "+faststart", ...TAGS, "-f", "mp4", mp4,
];

const { again, wanted } = asked(jobs);
needFfmpeg();
const out = (kind, file) => join(PATHS.videos, kind, `${file}.${kind}`);
const todo = wanted.filter((j) => (again || !existsSync(out("webm", j.file)) || !existsSync(out("mp4", j.file))));
const studio = await open();
let next = 0;
const failed = await pool(studio, todo, async (page, { file, spec }) => {
  for (const kind of ["webm", "mp4"]) mkdirSync(dirname(out(kind, file)), { recursive: true });
  const parts = ["webm", "mp4"].map((kind) => `${out(kind, file)}.part`), sink = String(++next);
  const ffmpeg = spawn("ffmpeg", encode(...parts), { stdio: ["pipe", "ignore", "inherit"] });
  const ended = new Promise((r) => ffmpeg.on("close", r));
  const drop = () => { ffmpeg.kill("SIGKILL"); for (const part of parts) rmSync(part, { force: true }); };
  const forget = atExit(drop);
  ffmpeg.stdin.on("error", () => {});
  studio.sinks.set(sink, (frame) => new Promise((r, no) => ffmpeg.stdin.write(frame, (e) => (e ? no(e) : r()))));
  try {
    const made = await page.job({ type: "film", sink, size: SIZE, ...spec });
    ffmpeg.stdin.end();
    if (await ended) throw new Error("ffmpeg could not write it");
    if (made.touched) throw new Error(`something touches the edge of the picture in ${made.touched} frames`);
    for (const [i, kind] of ["webm", "mp4"].entries()) renameSync(parts[i], out(kind, file));
    console.log(`${file} ${made.seconds.toFixed(1)} s`);
  } finally {
    drop();
    forget();
    studio.sinks.delete(sink);
  }
});
studio.close();
console.log(`${todo.length - failed.length} made, ${wanted.length - todo.length} already there, ${failed.length} failed`);
process.exit(failed.length ? 1 : 0);
