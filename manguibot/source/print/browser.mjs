import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { startChrome } from "../../../tools/chrome.mjs";

export const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export async function withPage({ url, size: [width, height] = [900, 900], phone = false, ready }, work) {
  const folder = mkdtempSync(join(tmpdir(), "print-"));
  const chrome = startChrome(folder, ["--headless=new", "--remote-debugging-port=0", `--user-data-dir=${join(folder, "chrome")}`, "--no-first-run", "--use-angle=metal", `--window-size=${width},${height}`, "about:blank"], { stdio: ["ignore", "ignore", "pipe"] });
  try {
    const ws = await chrome.ready(async () => {
      const port = await new Promise((r) => chrome.child.stderr.on("data", (d) => { const m = String(d).match(/127\.0\.0\.1:(\d+)\/devtools/); if (m) r(m[1]); }));
      let tab;
      while (!(tab = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === "page"))) await wait(100);
      const socket = new WebSocket(tab.webSocketDebuggerUrl);
      await new Promise((r) => { socket.onopen = r; });
      return socket;
    });
    const asked = new Map();
    let id = 0;
    ws.onmessage = ({ data }) => {
      const m = JSON.parse(data);
      if (m.method === "Runtime.exceptionThrown") console.error(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text);
      asked.get(m.id)?.(m.result ?? m);
    };
    const send = (method, params = {}) => new Promise((r) => { asked.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
    const ask = async (expression) => {
      const { result, exceptionDetails: bad } = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
      if (bad) throw new Error(bad.exception?.description ?? bad.text);
      return result.value;
    };
    await send("Runtime.enable");
    await send("Page.enable");
    await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: phone });
    await send("Page.navigate", { url });
    for (let i = 0; !(await ask(ready)); i++) {
      if (i > 400) throw new Error("The page did not open");
      await wait(100);
    }
    await work({ send, ask });
    ws.close();
  } finally {
    await chrome.stop();
  }
}
