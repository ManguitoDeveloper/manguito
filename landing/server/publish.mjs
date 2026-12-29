import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { refusals } from "./checks.js";

const refuse = (lines) => {
  for (const line of lines) console.error(`Not published: ${line}`);
  process.exit(1);
};

const options = process.argv.slice(2);
if (options.some((option) => option !== "--dry-run")) refuse(["the only option is --dry-run."]);

const path = (file) => fileURLToPath(new URL(file, import.meta.url));
const run = (command, args) => execFileSync(command, args, { cwd: path(".."), stdio: "inherit" });

run(process.execPath, ["build.mjs"]);
run(process.execPath, ["server/out.mjs"]);

const { site, turnstileKey } = await import("../src/content.js");
const { vars, routes } = JSON.parse(readFileSync(path("wrangler.jsonc"), "utf8"));
const lines = refusals({ site, key: turnstileKey, hostname: vars.TURNSTILE_HOSTNAME, route: routes?.[0]?.pattern, html: readFileSync(path("../out/index.html"), "utf8") });
if (lines.length) refuse(lines);

run("wrangler", ["deploy", "--config", path("wrangler.jsonc"), ...options]);
