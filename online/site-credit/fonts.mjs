import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { BRAND, NAME, WORDS } from "./src/words.mjs";
import { PYTHON } from "../../tools/python.mjs";
const at = (path) => fileURLToPath(new URL(path, import.meta.url));
const words = Object.values(WORDS).join(""), plain = "kern,ccmp,mark";
const lettersOf = (text) => [...new Set(text)].sort().join("");
const FILES = [
  ["Bold", "manguito", words + NAME, plain],
  ["Black", "manguito-name", words + NAME, plain],
  ["SemiBold", "manguito-mini", words, plain],
  ["Black", "manguito-mini-name", BRAND, `${plain},calt`],
];
for (const [weight, out, text, features] of FILES)
  execFileSync(PYTHON, ["-m", "fontTools.subset", at(`../../brand/font/woff2/Manguito-${weight}.woff2`), `--text=${lettersOf(text)}`, "--flavor=woff2", `--layout-features=${features}`, "--no-hinting", `--output-file=${at(`files/${out}.woff2`)}`], { stdio: "inherit" });
