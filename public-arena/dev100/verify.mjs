// Read JSON only. Model responses and submitted code are never evaluated.
import fs from "node:fs";
import assert from "node:assert/strict";
import { suite, calibration, question, grade, count, select, styles, sha } from "./protocol.mjs";
import { tasks, revision } from "./tasks.mjs";
const local = (x) => new URL(x, import.meta.url);
const read = (file) => {
  const stat = fs.statSync(file);
  assert.ok(stat.isFile() && stat.size <= 4 * 1024 * 1024, "Expected a JSON file up to 4 MiB");
  return JSON.parse(fs.readFileSync(file, "utf8"));
};
const questions = tasks.map(question);
const baseline = Object.fromEntries(
  [..."ABC"].map((letter) => [letter, questions.filter((q) => q.expected === letter).length]),
);
function score(submission, file) {
  const { name, backend, settings, samples, answers, sha256 } = submission;
  assert.deepEqual(Object.keys(submission).sort(), [
    "answers",
    "backend",
    "name",
    "revision",
    "samples",
    "settings",
    "sha256",
    "suite",
  ]);
  assert.ok(typeof name === "string" && typeof backend === "string" && typeof sha256 === "string");
  assert.equal(submission.suite, suite);
  assert.equal(submission.revision, revision, "Task/prompt revision mismatch");
  assert.match(name, /^[a-zA-Z0-9._-]{1,100}$/);
  assert.match(backend, /^[a-zA-Z0-9._-]{1,100}$/);
  assert.match(sha256, /^[a-f0-9]{64}$/);
  assert.deepEqual(settings, { temperature: 0, seed: 42, max_tokens: 8 });
  for (const [group, n] of [
    [samples, calibration.length],
    [answers, tasks.length],
  ]) {
    assert.deepEqual(Object.keys(group).sort(), [...styles].sort());
    for (const key of styles) assert.ok(Array.isArray(group[key]) && group[key].length === n, "Incomplete " + key);
  }
  const { style, selection } = select(samples);
  const runs = selection.map((entry) => {
    const rows = questions.map((t, i) => grade(t, answers[entry.style][i]));
    return { ...entry, evaluated: count(rows, "passed"), rows };
  });
  const { rows } = runs.find((x) => x.style === style);
  return {
    name,
    file,
    sha256,
    backend,
    ranked: rows.some((r) => r.raw.trim().length > 0),
    evidenceHash: sha(JSON.stringify(submission)),
    style,
    selection: runs.map(({ rows, ...summary }) => summary),
    correct: count(rows, "correct"),
    format: count(rows, "format"),
    passed: count(rows, "passed"),
    costUsd: null,
    unrelated: null,
    rows: rows.map((r, i) => ({
      ...r,
      comparison: runs.map((x) => ({ style: x.style, raw: x.rows[i].raw, passed: x.rows[i].passed })),
    })),
  };
}
const [mode, source] = process.argv.slice(2);
if (mode === "--submission" && source) {
  const { rows, ...summary } = score(read(source), null);
  console.log(JSON.stringify(summary, null, 2));
} else {
  assert.ok(!mode || mode === "--build", "Usage: node verify.mjs [--build | --submission FILE]");
  const models = read(local("models.json")).map((m) => {
    assert.match(m.name, /^[\w.-]+$/);
    const file = "evidence/" + m.name + ".json";
    const record = read(local(file));
    assert.equal(record.name, m.name);
    assert.equal(record.sha256, m.sha256);
    return score(record, file);
  });
  assert.equal(new Set(models.map((m) => m.sha256)).size, models.length);
  models.sort(
    (a, b) => Number(b.ranked) - Number(a.ranked) || b.passed - a.passed || a.name.localeCompare(b.name, "en"),
  );
  const result = { suite, revision, baseline, models };
  const incoming = local("submissions/");
  if (fs.existsSync(incoming)) {
    for (const entry of fs.readdirSync(incoming, { withFileTypes: true })) {
      assert.ok(entry.isFile() && /^[a-zA-Z0-9._-]+\.json$/.test(entry.name), "Expected JSON submission files only");
      const record = read(local("submissions/" + entry.name));
      const submission = score(record, null);
      assert.equal(entry.name, submission.name + ".json");
      console.log("Unverified submission", submission.name, submission.passed);
    }
  }
  const target = local("results.json");
  if (mode === "--build") fs.writeFileSync(target, JSON.stringify(result, null, 2) + "\n");
  else assert.deepEqual(read(target), result);
  console.log("Constant answer scores", baseline);
  for (const m of models) console.log(m.name, m.style, m.passed, m.correct, m.format);
}
