import { spawn } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { networkInterfaces } from "node:os";
import { fileURLToPath } from "node:url";
import { createFake, MODES } from "./fake.js";
import "./out.mjs";
import { turnstileKey } from "../src/content.js";

const page = new URL("../out/index.html", import.meta.url), ALWAYS_PASSES = "1x00000000000000000000AA";
writeFileSync(page, readFileSync(page, "utf8").replaceAll(turnstileKey, ALWAYS_PASSES));

const port = Number(process.env.PORT ?? 8787), fakePort = Number(process.env.FAKE_PORT ?? 8788);
const fake = createFake(), fakeUrl = `http://127.0.0.1:${fakePort}`;

const server = createServer(async (incoming, outgoing) => {
  const gone = new AbortController();
  outgoing.on("close", () => gone.abort());
  try {
    const chunks = [];
    for await (const chunk of incoming) chunks.push(chunk);
    const body = chunks.length ? Buffer.concat(chunks) : undefined;
    const response = await fake.handle(new Request(new URL(incoming.url, fakeUrl), { method: incoming.method, body, signal: gone.signal }));
    outgoing.writeHead(response.status, Object.fromEntries(response.headers));
    outgoing.end(Buffer.from(await response.arrayBuffer()));
  } catch {
    outgoing.destroy();
  }
});

await new Promise((resolve, reject) => server.once("error", reject).listen(fakePort, "127.0.0.1", resolve));

const local = { CAL_URL: fakeUrl, TURNSTILE_URL: `${fakeUrl}/siteverify`, TURNSTILE_HOSTNAME: "localhost", TURNSTILE_SECRET: "local-fake-secret", TIMES_CACHE_SECONDS: "0" };
const wrangler = spawn("wrangler", ["dev", "--config", fileURLToPath(new URL("wrangler.jsonc", import.meta.url)), "--ip", "0.0.0.0", "--port", String(port), "--show-interactive-dev-session=false", ...Object.entries(local).flatMap(([key, value]) => ["--var", `${key}:${value}`])], {
  stdio: "inherit",
  env: { ...process.env, WRANGLER_SEND_METRICS: "false", WRANGLER_HIDE_BANNER: "true", CLOUDFLARE_CF_FETCH_ENABLED: "false", X_LOCAL_EXPLORER: "false" },
});

const addresses = Object.values(networkInterfaces()).flat().filter((a) => a.family === "IPv4" && !a.internal).map((a) => `http://${a.address}:${port}`);
console.log(`\nPage: http://localhost:${port}  (network: ${addresses.join(", ") || "none"})\nSimulate: curl '${fakeUrl}/_mode?set=<${MODES.join("|")}>'\n`);

wrangler.on("exit", (code) => process.exit(code ?? 0));
for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, () => wrangler.kill(signal));
