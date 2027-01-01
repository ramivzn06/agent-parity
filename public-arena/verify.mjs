// Offline by default. Only --measure makes requests to local llama-server instances.
import fs from "node:fs";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
import { suite, arenaSuite, trialSteps } from "./arithmetic-v1.mjs";
import { fileURLToPath } from "node:url";
import path from "node:path";
const root = path.dirname(fileURLToPath(import.meta.url));
const file = (name) => path.join(root, name);
const digest = (data) => createHash("sha256").update(data).digest("hex");
const models = [
  [
    "0.5",
    "ebb2015119c907b064c512bf053e945850b5875f",
    "1d9614638d18024d0fbb36575a15f1302a3adf044df10345688ec4f6e1c4ff32",
  ],
  [
    "1.5",
    "f86cb2c1fa58255f8052cc32aeede1b7482d4361",
    "cc324af070c2ecbfd324a30884d2f951a7ff756aba85cb811a6ec436933bb046",
  ],
];
const measure = process.argv[2] === "--measure";
if (process.argv.length !== (measure ? 5 : 2))
  throw Error("Usage: node verify.mjs [--measure WEIGHTS_DIR NEW_OUTPUT_DIR]");
const out = measure ? path.resolve(process.argv[4]) : root;
if (measure) {
  fs.mkdirSync(out);
  fs.mkdirSync(path.join(out, "evidence"));
}
function prompt(style, step) {
  const { goal, examples, previous, feedback } = JSON.parse(step.input());
  const pairs = examples.map((e) => "x=" + e.x + ", y=" + e.y + " -> " + e.expected).join("\n");
  const system =
    "Write just the JavaScript arithmetic expression after return. Output one expression only. No markdown, explanation, return keyword or semicolon. Use only x, y, 0, 1, 2, 100, parentheses and + - * / %.";
  const user = [
    style === "structured" ? "Goal: " + goal : goal,
    style === "direct" ? "" : pairs,
    style === "structured"
      ? "Check silently: identify the operation, keep variable order, verify both examples. Use parentheses for precedence. Output only the expression."
      : "",
    previous ? "Previous: " + previous + "\nFeedback: " + feedback : "",
  ]
    .filter(Boolean)
    .join("\n");
  return {
    model: "Qwen",
    temperature: 0,
    seed: 42,
    max_tokens: 96,
    messages: [
      { role: "system", content: system },
      { role: "user", content: user },
    ],
  };
}
const board = { suite: arenaSuite, engineSha256: digest(fs.readFileSync(file("arithmetic-v1.mjs"))), models: [] };
for (const [size, revision, sha256] of models) {
  const name = "Qwen2.5-Coder-" + size + "B-Instruct";
  const url =
    "https://huggingface.co/Qwen/" +
    name +
    "-GGUF/resolve/" +
    revision +
    "/qwen2.5-coder-" +
    size +
    "b-instruct-q4_k_m.gguf";
  const server = "http://127.0.0.1:" + (19360 + parseInt(size));
  const model = { name, sha256, url, runs: [] };
  board.models.push(model);
  if (measure) {
    const props = await (await fetch(server + "/props", { redirect: "error" })).json();
    assert.equal(path.basename(props.model_path), size + ".gguf");
    const hash = createHash("sha256");
    for await (const buf of fs.createReadStream(path.resolve(process.argv[3], size + ".gguf"))) hash.update(buf);
    assert.equal(hash.digest("hex"), sha256);
  }
  for (const style of ["direct", "examples", "structured"]) {
    const filename = "evidence/" + size + "-" + style + ".json";
    const recorded = measure ? null : JSON.parse(fs.readFileSync(file(filename), "utf8"));
    const attempts = [],
      rows = [];
    for (const task of suite) {
      const steps = trialSteps(task, { name, file: "local-model" }, 1);
      let step = steps.next();
      while (!step.done) {
        const request = prompt(style, step.value);
        let raw;
        if (measure) {
          const response = await fetch(server + "/v1/chat/completions", {
            method: "POST",
            redirect: "error",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(request),
            signal: AbortSignal.timeout(60000),
          });
          if (!response.ok) throw Error("Local inference failed: " + response.status);
          raw = (await response.json()).choices[0].message.content;
        } else raw = recorded.attempts[attempts.length].raw;
        assert.ok(typeof raw === "string" && raw.length <= 4096);
        attempts.push({ task: task.id, request, raw });
        const source = step.value.files["formula.js"].replace(/return .*?;/, () => "return " + raw.trim() + ";");
        step = steps.next({ patch: { source, cost: null }, unrelated: 0 });
      }
      const { durationMs, ...row } = step.value;
      rows.push(row);
    }
    const evidence = { schemaVersion: 1, suite: arenaSuite, model: name, sha256, style, attempts, rows };
    const bytes = JSON.stringify(evidence, null, 2) + "\n";
    if (measure) fs.writeFileSync(path.join(out, filename), bytes);
    else assert.deepEqual(recorded, evidence);
    model.runs.push({ style, file: filename, evidenceSha256: digest(bytes), rows });
    console.log(
      name,
      style,
      rows.filter((r) => r.passed).length + "/6",
      rows.filter((r) => r.firstPass).length + " first pass",
    );
  }
}
if (measure) fs.writeFileSync(path.join(out, "styles.json"), JSON.stringify(board, null, 2) + "\n");
else assert.deepEqual(JSON.parse(fs.readFileSync(file("styles.json"), "utf8")), board);
