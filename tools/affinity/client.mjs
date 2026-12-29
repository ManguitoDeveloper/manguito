import http from "node:http";

const PORT = Number(process.env.AFFINITY_PORT ?? 6767);
const HOSTS = process.env.AFFINITY_HOST ? [process.env.AFFINITY_HOST] : ["127.0.0.1", "::1"];

let open;
/** One connection for the whole run: Affinity stops answering when a script holds too many. */
export const affinity = () => (open ??= reach().catch((e) => { open = undefined; throw e; }));

async function reach() {
  const waiting = new Map();
  let at, path, text = "", last = 0;
  const connect = (host) => new Promise((done, fail) => {
    let settled = false;
    const stop = (err) => { if (!settled) { settled = true; fail(err); } };
    http.get({ host, port: PORT, path: "/sse" }, (res) => {
      if (res.statusCode && res.statusCode >= 400) { res.resume(); return stop(new Error(`HTTP ${res.statusCode}`)); }
      res.setEncoding("utf8").on("data", (part) => {
        text += part.replace(/\r/g, "");
        for (let cut; (cut = text.indexOf("\n\n")) >= 0;) {
          const event = text.slice(0, cut);
          text = text.slice(cut + 2);
          const data = event.split("\n").filter((l) => l.startsWith("data:")).map((l) => l.slice(5).trim()).join("\n");
          if (/event: endpoint/.test(event)) { path = data; if (!settled) { settled = true; done(); } }
          else if (data) { const m = JSON.parse(data); waiting.get(m.id)?.(m); waiting.delete(m.id); }
        }
      }).on("error", stop);
    }).on("error", stop);
  });
  for (const host of HOSTS) {
    try { await connect(host); at = { host, port: PORT }; break; } catch {}
  }
  if (!at) throw new Error("Affinity is not answering: open it and turn on its MCP server");
  const post = (message) => new Promise((done, fail) => {
    const body = JSON.stringify(message);
    http.request({ ...at, path, method: "POST", headers: { "Content-Type": "application/json", "Content-Length": Buffer.byteLength(body) } }, (res) => res.resume().on("end", done)).on("error", fail).end(body);
  });
  const ask = (method, params) => new Promise((done, fail) => { waiting.set(++last, done); post({ jsonrpc: "2.0", id: last, method, params }).catch(fail); });
  const tool = async (name, args) => (await ask("tools/call", { name, arguments: args })).result;
  await ask("initialize", { protocolVersion: "2025-11-25", capabilities: {}, clientInfo: { name: "manguito-type", version: "1" } });
  await post({ jsonrpc: "2.0", method: "notifications/initialized" });
  await tool("read_sdk_documentation_topic", { filename: "preamble" });
  return {
    async run(script) {
      const result = await tool("execute_script", { script });
      const said = (result?.content ?? []).map((c) => c.text ?? "").join("\n");
      if (result?.isError || /^\w*Error: /m.test(said)) throw new Error(said);
      return said.trim();
    },
    picture: async (document, spread = 0) => (await tool("render_spread", { document_session_uuid: document, spread_index: spread })).content.find((c) => c.type === "image")?.data,
  };
}
