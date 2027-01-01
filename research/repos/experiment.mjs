import { readFileSync, createReadStream, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { isDeepStrictEqual } from "node:util";
import assert from "node:assert/strict";
const local = (file) => new URL(file, import.meta.url);
const read = (file) => readFileSync(local(file), "utf8");
const sources = JSON.parse(read("sources.json"));
const cases = [
  {
    title:
      "Parse negative durations with multiple integer digits before the decimal point. Keep positive and integer inputs working.",
    tests: [
      [["-21.25m"], -1275000],
      [["-105.75s"], -105750],
      [["-12.5ms"], -12.5],
      [["-1.25s"], -1250],
      [["8.5s"], 8500],
      [["-800ms"], -800],
      [["3w"], 1814400000],
      [["bad"], undefined],
    ],
    fixed: "B",
  },
  {
    title:
      "Ignore function values, including callbacks in nested class lists. Keep strings, numbers and conditional class keys.",
    tests: [
      [[() => 1, "pill"], "pill"],
      [[["bar", [Math.abs, "big"]]], "bar big"],
      [[Math.ceil, Math.max], ""],
      [[{ chosen: 1, hidden: false }, 5], "chosen 5"],
      [["primary", true, false], "primary"],
      [[[0, 1, 2], "on"], "1 2 on"],
      [[null, undefined, "ok"], "ok"],
      [[{ x: true }, "y"], "x y"],
    ],
    fixed: "A",
  },
];
async function run(source, phase, tests) {
  const file = source.id + "/" + phase + "." + source.extension;
  const text = read(file);
  assert.equal(createHash("sha256").update(text).digest("hex"), source[phase + "Hash"]);
  const fn = (await import(local(file))).default;
  const failed = [];
  for (const [index, [args, expected]] of tests.entries()) {
    if (!isDeepStrictEqual(fn(...args), expected)) failed.push(index + 1);
  }
  return { text, score: { passed: tests.length - failed.length, total: tests.length, failed } };
}
export async function collect() {
  const results = [];
  for (const [index, source] of sources.entries()) {
    const { title, tests, fixed } = cases[index];
    const before = await run(source, "before", tests),
      after = await run(source, "after", tests);
    assert.ok(before.score.failed.length && !after.score.failed.length);
    const old = before.text.split("\n"),
      repaired = after.text.split("\n");
    const delta = old.map((x, i) => (x === repaired[i] ? null : i)).filter((i) => i !== null);
    assert.equal(delta.length, 1);
    const number = delta[0];
    const options = [old[number].trim(), repaired[number].trim()];
    if (fixed === "A") options.reverse();
    const context = old.slice(number - 3, number + 4);
    context[3] = "/* choose a line */";
    const prompt = [
      "Select the JavaScript line that meets the requirement. Answer with exactly one letter A or B.",
      title,
      context.join("\n"),
      "A: " + options[0],
      "B: " + options[1],
    ].join("\n");
    results.push({ ...source, title, prompt, fixed, before: before.score, after: after.score });
  }
  return results;
}
export function score(items, evidence) {
  const rows = items.map((item, i) => {
    const r = evidence.answers[i];
    assert.equal(r.prompt, item.prompt);
    assert.ok(typeof r.raw === "string" && r.raw.length < 256);
    const choice = r.raw.trim();
    return { id: item.id, choice, passed: choice === item.fixed };
  });
  return { name: evidence.name, passed: rows.filter((r) => r.passed).length, total: rows.length, rows };
}
export function result(items, records) {
  return { suite: "real-repo-v1", cases: items, models: records.map((r) => score(items, r)) };
}
export const settings = { model: "Qwen", seed: 42, temperature: 0, max_tokens: 8 };
export const model = {
  name: "Qwen2.5-Coder-0.5B-Instruct",
  sha256: "1d9614638d18024d0fbb36575a15f1302a3adf044df10345688ec4f6e1c4ff32",
};
export async function measure() {
  const server = "http://127.0.0.1:19467";
  const props = await (await fetch(server + "/props", { redirect: "error" })).json();
  const hash = createHash("sha256");
  for await (const buf of createReadStream(process.argv[2])) hash.update(buf);
  assert.equal(hash.digest("hex"), model.sha256);
  assert.equal(props.model_path, process.argv[2]);
  const items = await collect();
  const answers = [];
  for (const { prompt } of items) {
    const response = await fetch(server + "/v1/chat/completions", {
      method: "POST",
      headers: { "content-type": "application/json" },
      redirect: "error",
      signal: AbortSignal.timeout(60000),
      body: JSON.stringify({ ...settings, messages: [{ role: "user", content: prompt }] }),
    });
    if (!response.ok) throw Error("Local inference failed");
    answers.push({ prompt, raw: (await response.json()).choices[0].message.content });
  }
  const record = { ...model, settings, backend: props.build_info, answers };
  writeFileSync("repo-answers.json", JSON.stringify(record, null, 2) + "\n", { flag: "wx" });
  console.log(score(items, record));
}
