import assert from "node:assert/strict";
import { test } from "node:test";
import { refusals } from "../checks.js";

const page = (key, site) => `<meta property="og:url" content="${site}/"><script>sitekey:"${key}"</script>`;
const GOOD = { site: "https://example.com", key: "0x4AAAAAAAexample", hostname: "example.com", route: "example.com" };
const KEY = /test key/, HOST = /TURNSTILE_HOSTNAME/, OLD = /old build/;

const CASES = [
  ["everything in place", {}, []],
  ["no key", { key: "" }, [KEY]],
  ["test key that passes", { key: "1x00000000000000000000AA" }, [KEY]],
  ["test key that blocks", { key: "2x00000000000000000000AB" }, [KEY]],
  ["invisible test key", { key: "1x00000000000000000000BB" }, [KEY]],
  ["test key that asks", { key: "3x00000000000000000000FF" }, [KEY]],
  ["no hostname", { hostname: "" }, [HOST]],
  ["another hostname", { hostname: "www.example.com" }, [HOST]],
  ["no route", { route: undefined }, [HOST]],
  ["another route", { route: "www.example.com" }, [HOST]],
  ["no site", { site: "" }, [HOST]],
  ["build with another key", { html: page("0x4AAAAAAAbefore", GOOD.site) }, [OLD]],
  ["build with another site", { html: page(GOOD.key, "https://before.example.com") }, [OLD]],
];

test("refuses to publish with one line for each problem", () => {
  for (const [label, change, expected] of CASES) {
    const settings = { ...GOOD, ...change };
    const lines = refusals({ html: page(settings.key, settings.site), ...settings });
    assert.equal(lines.length, expected.length, `${label}: ${lines}`);
    expected.forEach((pattern, i) => assert.match(lines[i], pattern, label));
  }
});
