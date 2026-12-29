import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { PYTHON } from "../../tools/python.mjs";

const at = (path) => fileURLToPath(new URL(path, import.meta.url));
const CUT = `
import sys
from PIL import Image
poses = [Image.open(path).convert("RGBA") for path in sys.argv[2:]]
left, top, right, bottom = zip(*(pose.getbbox() for pose in poses))
side = round(max(max(right) - min(left), max(bottom) - min(top)) * 1.04)
x, y = (min(left) + max(right) - side) >> 1, (min(top) + max(bottom) - side) >> 1
sheet = Image.new("RGBA", (186 * len(poses), 186))
for i, pose in enumerate(poses):
    sheet.paste(pose.crop((x, y, x + side, y + side)).resize((186, 186), Image.LANCZOS), (186 * i, 0))
sheet.save(sys.argv[1], quality=60, alpha_quality=85, method=6)
`;
execFileSync(PYTHON, ["-I", "-c", CUT, at("files/manguibot.webp"), ...["wave", "thumbsup", "highfive"].map((name) => at(`../../manguibot/pictures/webp/moods/${name}.webp`))], { stdio: "inherit" });
