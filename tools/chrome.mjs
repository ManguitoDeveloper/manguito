import { spawn } from "node:child_process";
import { existsSync, rmSync } from "node:fs";
import { join } from "node:path";

const WINDOWS_CHROME = [
  process.env.PROGRAMFILES && join(process.env.PROGRAMFILES, "Google/Chrome/Application/chrome.exe"),
  process.env["PROGRAMFILES(X86)"] && join(process.env["PROGRAMFILES(X86)"], "Google/Chrome/Application/chrome.exe"),
  process.env.LOCALAPPDATA && join(process.env.LOCALAPPDATA, "Google/Chrome/Application/chrome.exe"),
].filter(Boolean);

const DEFAULT_CHROME = {
  win32: WINDOWS_CHROME.find(existsSync) ?? "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  darwin: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
}[process.platform] ?? "google-chrome";

const CHROME = process.env.CHROME ?? DEFAULT_CHROME;

export function startChrome(folder, flags, options) {
  const child = spawn(CHROME, flags, options);
  const gone = new Promise((r) => { child.once("exit", r); child.once("error", r); });
  const erase = () => rmSync(folder, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  const drop = () => { child.kill("SIGKILL"); erase(); };
  process.on("exit", drop);
  for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"]) process.once(signal, () => process.exit(130));
  let timer;
  const broken = new Promise((_, no) => {
    const fail = (why) => no(new Error(`Chrome did not start (${why}). Set CHROME to a working Chrome; it is now "${CHROME}".`));
    child.once("error", (e) => fail(e.message));
    child.once("exit", (code, signal) => fail(`it stopped with ${signal ?? `code ${code}`}`));
    timer = setTimeout(() => fail("no answer in 20 s"), 20000);
  });
  return {
    child,
    async ready(connect) {
      try { return await Promise.race([connect(), broken]); }
      catch (e) { console.error(e.message); process.exit(1); }
      finally { clearTimeout(timer); }
    },
    async stop() {
      child.kill();
      await gone;
      process.off("exit", drop);
      erase();
    },
  };
}
