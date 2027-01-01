// Start the same local backend for every model. Only benchmark prompts leave this process.
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { setTimeout as delay } from "node:timers/promises";
import { createHash } from "node:crypto";
import { calibration, generate, question, select, styles, suite } from "./protocol.mjs";
import { tasks, revision } from "./tasks.mjs";
const models = JSON.parse(fs.readFileSync(new URL("./models.json", import.meta.url)));
const [weights, out, only] = process.argv.slice(2);
if (!weights || !out || (only && !models.some((m) => m.name === only)))
  throw Error("node measure.mjs WEIGHTS_DIR NEW_OUTPUT_DIR [MODEL_NAME]");
fs.mkdirSync(out, { recursive: true });
const url = "http://127.0.0.1:19427";
const settings = { temperature: 0, seed: 42, max_tokens: 8 };
async function ask(content) {
  const res = await fetch(url + "/v1/chat/completions", {
    method: "POST",
    redirect: "error",
    headers: { "content-type": "application/json" },
    signal: AbortSignal.timeout(60000),
    body: JSON.stringify({ model: "dev100", ...settings, messages: [{ role: "user", content }] }),
  });
  if (!res.ok) throw Error("Local inference failed " + res.status);
  const reply = await res.json();
  const raw = reply.choices[0].message.content;
  if (typeof raw !== "string") throw Error("Missing final response");
  return raw;
}
async function batch(items, style) {
  const answers = [];
  for (let i = 0; i < items.length; i += 8) {
    answers.push(...(await Promise.all(items.slice(i, i + 8).map((t) => ask(generate(style, question(t)))))));
  }
  return answers;
}
for (const { name, sha256 } of models) {
  if (only && only !== name) continue;
  const target = path.join(out, name + ".json"),
    file = path.resolve(weights, name + ".gguf");
  if (fs.existsSync(target)) throw Error("Choose a fresh destination");
  const hash = createHash("sha256");
  for await (const buf of fs.createReadStream(file)) hash.update(buf);
  if (hash.digest("hex") !== sha256) throw Error("Weight mismatch " + name);
  const child = spawn(
    "llama-server",
    [
      "-m",
      file,
      "--host",
      "127.0.0.1",
      "--port",
      "19427",
      "-c",
      "8192",
      "-np",
      "8",
      "--alias",
      "dev100",
      "--reasoning",
      "off",
    ],
    { stdio: ["ignore", "ignore", "inherit"] },
  );
  const stopped = once(child, "exit");
  try {
    let props;
    for (let i = 0; i < 120 && !props; i++) {
      if (child.exitCode !== null) throw Error("llama-server exited");
      await delay(500);
      try {
        const res = await fetch(url + "/props", { redirect: "error", signal: AbortSignal.timeout(2000) });
        if (res.ok) props = await res.json();
      } catch {}
    }
    if (props?.model_path !== file) throw Error("Unexpected local server");
    const samples = {},
      answers = {};
    for (const style of styles) samples[style] = await batch(calibration, style);
    const chosen = select(samples).style;
    console.log(name, chosen, "selected");
    for (const style of styles) {
      answers[style] = await batch(tasks, style);
      console.log(name, style, answers[style].filter((x, i) => x.trim() === question(tasks[i]).expected).length);
    }
    fs.writeFileSync(
      target,
      JSON.stringify(
        { suite, revision, name, sha256, backend: props.build_info, settings, samples, answers },
        null,
        2,
      ) + "\n",
      { flag: "wx" },
    );
  } finally {
    if (child.exitCode === null) {
      child.kill();
      await stopped;
    }
  }
}
