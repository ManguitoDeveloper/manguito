import { existsSync } from "node:fs";
import { join } from "node:path";

const CANDIDATES = process.platform === "win32" ? ["Scripts/python.exe", "bin/python"] : ["bin/python", "Scripts/python.exe"];
const VENV = CANDIDATES.map((file) => join(import.meta.dirname, "../brand/font/.venv", file)).find(existsSync);
export const PYTHON = process.env.PYTHON ?? VENV ?? (process.platform === "win32" ? "python" : "python3");
