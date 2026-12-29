import { LIMITS, reach, readJson } from "./outside.js";

const ACTION = "book";

export async function checkVisitor(env, token, ip) {
  if (!env.TURNSTILE_SECRET || !env.TURNSTILE_HOSTNAME) return { error: "refused" };
  const body = new URLSearchParams({ secret: env.TURNSTILE_SECRET, response: token });
  if (ip) body.set("remoteip", ip);
  const response = await reach(env.TURNSTILE_URL, { method: "POST", body }, LIMITS.turnstile);
  const result = response?.ok ? await readJson(response) : null;
  if (!result) return { error: "refused" };
  const passed = result.success === true && result.hostname === env.TURNSTILE_HOSTNAME && result.action === ACTION;
  return passed ? {} : { error: "forbidden" };
}
