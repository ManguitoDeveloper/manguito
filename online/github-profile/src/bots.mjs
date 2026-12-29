// Photographs Manguibot for the profile and the banners: bots/<state>.webp, cut to him. Run: node src/bots.mjs [state ...]
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { studio } from "../../../brand/logo/avatars/studio.mjs";
import { PYTHON } from "../../../tools/python.mjs";

/** Seconds into each state where he looks best. */
const POSES = { wave: 0.9, happy: 1, excited: 1.1, salute: 0.9, curious: 1.2, thumbsup: 1, wink: 0.6, highfive: 0.8, thanks: 1.2, thinking: 1.4, love: 1.6, neutral: 0.9 };
const CUT = `import sys,io
from PIL import Image
im=Image.open(io.BytesIO(sys.stdin.buffer.read())).convert("RGBA")
im=im.crop(im.getchannel("A").point(lambda v:255 if v>6 else 0).getbbox())
im.thumbnail((1300,1300),Image.LANCZOS)
im.save(sys.argv[1],"WEBP",quality=86,method=6)
print(sys.argv[1].split("/")[-1],im.size)`;

const asked = process.argv.slice(2), names = asked.length ? asked : Object.keys(POSES);
/** A new browser for each one: after two the page stops drawing. Two at a time. */
const worker = async () => {
  for (let name; (name = names.shift()); ) {
    const { him, close } = await studio(), png = (await him([[name, name, POSES[name]]]))[name];
    await close();
    process.stdout.write(execFileSync(PYTHON, ["-c", CUT, fileURLToPath(new URL(`../bots/${name}.webp`, import.meta.url))], { input: png, maxBuffer: 2 ** 27 }));
  }
};
await Promise.all([worker(), worker()]);
process.exit();
