import http from "node:http";

const AT = { host: "::1", port: 6767 };

/** Runs scripts inside the open Affinity through its own local MCP server. */
export async function affinity() {
  const waiting = new Map();
  let path, text = "", last = 0;
  const post = (message) => new Promise((done, fail) => {
    const body = JSON.stringify(message);
    http.request({ ...AT, path, method: "POST", headers: { "Content-Type": "application/json", "Content-Length": Buffer.byteLength(body) } }, (res) => res.resume().on("end", done)).on("error", fail).end(body);
  });
  await new Promise((done, fail) => {
    http.get({ ...AT, path: "/sse" }, (res) => res.setEncoding("utf8").on("data", (part) => {
      text += part.replace(/\r/g, "");
      for (let cut; (cut = text.indexOf("\n\n")) >= 0;) {
        const event = text.slice(0, cut);
        text = text.slice(cut + 2);
        const data = event.split("\n").filter((l) => l.startsWith("data:")).map((l) => l.slice(5).trim()).join("\n");
        if (/event: endpoint/.test(event)) { path = data; done(); } else if (data) { const m = JSON.parse(data); waiting.get(m.id)?.(m); waiting.delete(m.id); }
      }
    })).on("error", () => fail(new Error("Affinity is not answering: open it and turn on its MCP server")));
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
