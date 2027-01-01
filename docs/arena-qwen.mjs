// Trusted example for arithmetic-v1 only. Start llama-server locally first.
import fs from "node:fs";
const input = JSON.parse(fs.readFileSync(0, "utf8"));
const rule = fs.readFileSync("AGENTS.md", "utf8");
const original = fs.readFileSync("formula.js", "utf8");
const examples = process.argv[1].endsWith("-examples.mjs") ? JSON.stringify(input.examples) : "";
const response = await fetch("http://127.0.0.1:19361/v1/chat/completions", {
  method: "POST",
  redirect: "error",
  signal: AbortSignal.timeout(20000),
  headers: { "content-type": "application/json" },
  body: JSON.stringify({
    model: "Qwen",
    seed: 41 + input.trial,
    temperature: 0,
    max_tokens: 96,
    messages: [
      { role: "system", content: rule + " Return only the replacement arithmetic expression, without code fences." },
      {
        role: "user",
        content: [original, input.goal, examples, input.previous, input.feedback].filter(Boolean).join("\n"),
      },
    ],
  }),
});
if (!response.ok) throw Error("Local model unavailable");
const text = (await response.json()).choices[0].message.content.trim();
console.log(JSON.stringify({ source: original.replace(/return .*?;/, () => "return " + text.slice(0, 320) + ";") }));
