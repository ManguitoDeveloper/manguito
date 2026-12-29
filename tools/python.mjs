import { existsSync } from "node:fs";
import { join } from "node:path";

const VENV = ["bin/python", "Scripts/python.exe"].map((file) => join(import.meta.dirname, "../brand/font/.venv", file)).find(existsSync);
export const PYTHON = process.env.PYTHON ?? VENV ?? "python3";
