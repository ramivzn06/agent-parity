import fs from "node:fs";
import path from "node:path";
import { execute } from "./harness.mjs";
const [port, model, out, protocol = "feedback"] = process.argv.slice(2);
if (!/^\d{4,5}$/.test(port) || +port < 1024 || +port > 65535 || !model || !out)
  throw Error("node run.mjs PORT MODEL NEW_DIRECTORY");
fs.mkdirSync(out);
const settings = { model, temperature: 0.75, seed: 42, max_tokens: 128 };
if (!["plain", "guided", "structured", "feedback"].includes(protocol)) throw Error("Unknown protocol");
const grammarEnabled = ["structured", "feedback"].includes(protocol);
const grammar = `root ::= "READ src/index.js" | "TEST" | "SUBMIT" | "EDIT src/index.js:" (("3" | "4") " | if (" | "11 | } else if (") cond ") {"
cond ::= atom ((" && " | " || ") atom){0,5}
atom ::= "mix" | "!mix" | "typeof mix " ("===" | "!==") " '" ("number" | "object" | "function" | "string" | "boolean" | "undefined" | "symbol" | "bigint") "'"
`;
const responses = [];
const result = await execute(
  model,
  async (messages, index) => {
    const res = await fetch("http://127.0.0.1:" + port + "/v1/chat/completions", {
      method: "POST",
      headers: { "content-type": "application/json" },
      redirect: "error",
      signal: AbortSignal.timeout(60000),
      body: JSON.stringify({ ...settings, messages, grammar: grammarEnabled ? grammar : undefined }),
    });
    if (!res.ok) throw Error("Model unavailable: " + res.status);
    const raw = (await res.json()).choices[0].message.content;
    responses.push(raw);
    console.log(index + 1, JSON.stringify(raw));
    return raw;
  },
  protocol,
);
for (const [file, data] of Object.entries({
  "answers.json": { settings, responses, protocol, grammar: grammarEnabled ? grammar : undefined },
  "report.json": result,
  "change.patch": result.diff,
})) {
  fs.writeFileSync(path.join(out, file), typeof data === "string" ? data : JSON.stringify(data, null, 2) + "\n");
}
console.log(result.status, result.checks);
process.exitCode = result.status === "passed" ? 0 : 1;
