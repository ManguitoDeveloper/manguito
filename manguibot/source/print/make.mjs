import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { PYTHON } from "../../../tools/python.mjs";

const HERE = import.meta.dirname, FIGURES = ["rock", "bookend", "builds", "designs", "explores"], STEPS = ["figure", "parts", "export", "page", "gaps"];
const own = ["bin/python", "Scripts/python.exe"].map((file) => join(HERE, ".venv", file)).find(existsSync), chosen = process.argv.slice(2);
const run = (program, ...args) => execFileSync(program, args, { cwd: HERE, stdio: "inherit" });

if (!existsSync(join(HERE, "work/shapes"))) run(process.execPath, "shapes.mjs");
for (const figure of chosen.length ? chosen : FIGURES) for (const step of STEPS) run(own ?? PYTHON, `${step}.py`, figure);
if (FIGURES.every((figure) => existsSync(join(HERE, `work/page/${figure}.json`)))) run(process.execPath, "page/build.mjs");
