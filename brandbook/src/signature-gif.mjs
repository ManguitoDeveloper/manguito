import { execFileSync, spawn } from "node:child_process";
import { mkdirSync, renameSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { PYTHON } from "../../tools/python.mjs";

const SCRIPT = join(import.meta.dirname, "signature-gif.py");
const FILM = { type: "film", plan: "morph", lean: true, sink: "signature", size: 720, crop: [-0.06, -0.08, 1.12, 1.12] };

export const lastFrame = (gif) => execFileSync(PYTHON, [SCRIPT, "last", gif]);

export async function filmGif(out) {
  const { atExit, open } = await import("../../manguibot/source/media.mjs");
  mkdirSync(dirname(out), { recursive: true });
  const studio = await open(), page = await studio.browser();
  const part = `${out}.part`;
  const maker = spawn(PYTHON, [SCRIPT, "make", part], { stdio: ["pipe", "inherit", "inherit"] }), ended = new Promise((ok) => maker.on("close", ok));
  const drop = () => { maker.kill("SIGKILL"); rmSync(part, { force: true }); };
  const forget = atExit(drop);
  maker.stdin.on("error", () => {});
  studio.sinks.set(FILM.sink, (frame) => new Promise((ok, no) => maker.stdin.write(frame, (e) => (e ? no(e) : ok()))));
  try {
    const made = await page.job(FILM);
    if (made.touched) throw new Error(`something touches the edge of the picture in ${made.touched} frames`);
    maker.stdin.end();
    if ((await ended) !== 0) throw new Error("The signature GIF could not be made");
    renameSync(part, out);
  } finally {
    drop();
    await ended;
    rmSync(part, { force: true });
    forget();
    await page.close();
    studio.close();
  }
}
