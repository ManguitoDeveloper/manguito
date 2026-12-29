import { cpSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";
import { fileURLToPath } from "node:url";

const FILES = ["index.html", "Daniel-Hernandez-CV.pdf", "Daniel-Hernandez-CV-ES.pdf", "THIRD-PARTY.txt", "assets"];
const HEADERS = "/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n  X-Frame-Options: DENY\n  Strict-Transport-Security: max-age=31536000\n";

const landing = fileURLToPath(new URL("..", import.meta.url)), out = join(landing, "out");
rmSync(out, { recursive: true, force: true });
mkdirSync(out);
for (const file of FILES) cpSync(join(landing, file), join(out, file), { recursive: true, filter: (from) => !basename(from).startsWith(".") });
writeFileSync(join(out, "_headers"), HEADERS);
console.log("Copied the page to landing/out/");
