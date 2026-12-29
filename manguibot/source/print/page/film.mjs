import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { withPage } from "../browser.mjs";

const PRINT = join(import.meta.dirname, "../../../3d/print"), VIDEOS = { rock: "manguibot", bookend: "bookend", builds: "builder", designs: "designer", explores: "explorer" };
const HOLD = 45, PER_STEP = 40, END = 100, names = process.argv.slice(2);

mkdirSync(join(PRINT, "videos"), { recursive: true });
for (const name of names.length ? names : Object.keys(VIDEOS)) {
  const folder = mkdtempSync(join(tmpdir(), "film-"));
  await withPage({ url: `${pathToFileURL(join(PRINT, "assembly.html")).href}?figure=${name}`, size: [1080, 1080], ready: "document.body?.dataset.ready==='1'" }, async ({ send, ask }) => {
    await ask(`film.open(${JSON.stringify(name)})`);
    const build = (await ask("film.steps()")) * PER_STEP, total = HOLD + build + END;
    for (let f = 0; f < total; f++) {
      const t = f / total;
      await ask(`film.shot(${Math.min(1, Math.max(0, (f - HOLD) / build))},${-48 + 62 * t},${15 - 5 * t})`);
      const { data } = await send("Page.captureScreenshot", { format: "jpeg", quality: 95 });
      writeFileSync(join(folder, `${String(f).padStart(4, "0")}.jpg`), Buffer.from(data, "base64"));
    }
  });
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-framerate", "30", "-i", join(folder, "%04d.jpg"), "-c:v", "libx264", "-crf", "18", "-preset", "medium", "-pix_fmt", "yuv420p", "-movflags", "+faststart", join(PRINT, "videos", `${VIDEOS[name]}.mp4`)]);
  rmSync(folder, { recursive: true, force: true });
  console.log(`${VIDEOS[name]}.mp4`);
}
