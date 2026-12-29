const TEST_KEY = /^[123]x0{20}[A-F]{2}$/;

const hostOf = (site) => URL.parse(site)?.host;

const CHECKS = [
  [({ key }) => !key || TEST_KEY.test(key), "turnstileKey in src/content.js is empty or a Cloudflare test key."],
  [({ site, hostname, route }) => !hostname || hostname !== hostOf(site) || route !== hostname, "TURNSTILE_HOSTNAME or the route in server/wrangler.jsonc is empty or is not the host of site in src/content.js."],
  [({ site, key, html }) => !html.includes(key) || !html.includes(`content="${site}/"`), "out/index.html does not have the current key and site: it is an old build."],
];

export const refusals = (settings) => CHECKS.filter(([fails]) => fails(settings)).map(([, line]) => line);
