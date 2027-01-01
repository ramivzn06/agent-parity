// Minimal reference agent for the synthetic benchmark. Start your own local
// Chat Completions server on 19361. Only run this inside an isolated fixture.
import fs from "node:fs";
const { prompt, seed } = JSON.parse(fs.readFileSync(0, "utf8"));
const rule = fs.existsSync("AGENTS.md") ? fs.readFileSync("AGENTS.md", "utf8").trim() : "";
const res = await fetch("http://127.0.0.1:19361/v1/chat/completions", {
  method: "POST",
  redirect: "error",
  signal: AbortSignal.timeout(30000),
  headers: { "content-type": "application/json" },
  body: JSON.stringify({
    model: "Qwen",
    seed,
    temperature: 0,
    max_tokens: 64,
    messages: [
      {
        role: "system",
        content: "Answer the user's engineering task. Return only the requested text." + (rule ? "\n" + rule : ""),
      },
      { role: "user", content: prompt },
    ],
  }),
});
if (!res.ok) throw Error("Local server failed");
const answer = (await res.json()).choices[0].message.content;
if (typeof answer !== "string") throw Error("Expected text");
process.stdout.write(answer);
