import { freeTimes } from "./cal.js";
import { fail, json } from "./reply.js";

const cacheFor = (env) => (Number(env.TIMES_CACHE_SECONDS) > 0 ? globalThis.caches?.default : undefined);
const keyFor = (url) => new URL("/api/times", url).href;

export const forgetTimes = async (request, env) => {
  await cacheFor(env)?.delete(keyFor(request.url)).catch(() => {});
};

export async function times(request, env) {
  const cache = cacheFor(env);
  const kept = await cache?.match(keyFor(request.url)).catch(() => undefined);
  if (kept) return json(await kept.json());
  const { times: list, error } = await freeTimes(env);
  if (error) return fail(error);
  await cache?.put(keyFor(request.url), Response.json(list, { headers: { "cache-control": `public, max-age=${Number(env.TIMES_CACHE_SECONDS)}` } })).catch(() => {});
  return json(list);
}
