import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";

const read = (file) => readFileSync(new URL(file, import.meta.url), "utf8").replaceAll("\r\n", "\n");
const observed = JSON.parse(read("observation.json"));
const ticket = JSON.parse(read("../tickets.json")).find((t) => t.instance_id === "pytest-dev__pytest-8952");
const upstream = JSON.parse(read("graded.json"));
const offline = JSON.parse(read("local.json"));
assert.equal(offline.protocol, "offline-local-source-v1");
for (const trial of [upstream, offline]) {
  const patch = read("candidate.patch");
  assert.equal(trial.instance_id, ticket.instance_id);
  assert.equal(observed.base_commit, ticket.base_commit);
  assert.equal(trial.agent, observed.modelRequested);
  assert.equal(observed.patchSha256, createHash("sha256").update(patch).digest("hex"));
  assert.equal(trial.patchSha256, observed.patchSha256);
  assert.equal(trial.baseline.image, trial.candidate.image);
  assert.equal(trial.baseline.base_commit, ticket.base_commit);
  assert.equal(trial.candidate.base_commit, ticket.base_commit);
  for (const name of ["FAIL_TO_PASS", "PASS_TO_PASS"]) {
    const tests = ["baseline", "candidate"].map((run) => trial[run].tests[name]);
    const ids = tests.map((group) => [...group.failure, ...group.success].sort());
    assert.deepEqual(ids[0], ids[1]);
    assert.equal(new Set(ids[0]).size, ticket[name.toLowerCase()]);
  }
  const healthy =
    !trial.baseline.networkBlocked &&
    !trial.candidate.networkBlocked &&
    !trial.baseline.tests.PASS_TO_PASS.failure.length &&
    trial.baseline.tests.FAIL_TO_PASS.failure.length;
  const passed =
    !trial.candidate.tests.PASS_TO_PASS.failure.length && !trial.candidate.tests.FAIL_TO_PASS.failure.length;
  assert.equal(trial.status, healthy ? (passed ? "passed" : "failed") : "ungraded");
  console.log(trial.instance_id, trial.status);
}
for (const side of ["baseline", "candidate"]) assert.deepEqual(upstream[side].tests, offline[side].tests);

const rows = [];
for (const model of ["gpt-6.3-astra", "gpt-6.2-astra", "gpt-6.2-sol"]) {
  for (let repeat = 1; repeat <= 3; repeat++) {
    const prefix = model === "gpt-6.3-astra" && repeat === 1 ? "" : "runs/" + model + "-" + repeat + "/";
    const proof = prefix + "local.json";
    const grade = JSON.parse(read(proof));
    assert.equal(grade.agent, model);
    assert.equal(grade.instance_id, ticket.instance_id);
    assert.equal(grade.protocol, offline.protocol);
    if (grade.error === "session_failed") {
      assert.equal(grade.status, "ungraded");
      rows.push({
        model,
        repeat,
        status: grade.status,
        durationMs: null,
        acceptance: null,
        regressions: null,
        files: 0,
        proof,
      });
      continue;
    }
    const session = JSON.parse(read(prefix + "observation.json"));
    const diff = read(prefix + "candidate.patch");
    assert.equal(session.modelRequested, model);
    assert.equal(session.agent, observed.agent);
    assert.equal(session.base_commit, ticket.base_commit);
    assert.equal(session.tree, observed.tree);
    assert.equal(createHash("sha256").update(diff).digest("hex"), session.patchSha256);
    assert.equal(grade.patchSha256, session.patchSha256);
    assert.ok(session.durationMs > 0);
    const files = diff.match(/^diff --git /gm)?.length ?? 0;
    let acceptance = null,
      regressions = null;
    if (grade.error === "evaluation_failed") {
      assert.equal(grade.status, "ungraded");
    } else {
      assert.equal(grade.datasetSha256, offline.datasetSha256);
      for (const side of ["baseline", "candidate"]) {
        assert.equal(grade[side].base_commit, ticket.base_commit);
        assert.equal(grade[side].image, offline.baseline.image);
        for (const name of ["FAIL_TO_PASS", "PASS_TO_PASS"]) {
          const tests = grade[side].tests[name];
          const original = offline.baseline.tests[name];
          assert.deepEqual(
            [...tests.success, ...tests.failure].sort(),
            [...original.success, ...original.failure].sort(),
          );
        }
      }
      const healthy =
        !grade.baseline.networkBlocked &&
        !grade.candidate.networkBlocked &&
        grade.baseline.tests.PASS_TO_PASS.failure.length === 0 &&
        grade.baseline.tests.FAIL_TO_PASS.failure.length === 1;
      if (healthy) {
        acceptance = grade.candidate.tests.FAIL_TO_PASS.success.length;
        regressions = grade.candidate.tests.PASS_TO_PASS.failure.length;
        assert.equal(grade.status, acceptance === 1 && regressions === 0 ? "passed" : "failed");
      } else assert.equal(grade.status, "ungraded");
    }
    rows.push({
      model,
      repeat,
      status: grade.status,
      durationMs: session.durationMs,
      acceptance,
      regressions,
      files,
      proof,
    });
  }
}
if (process.argv.includes("--write")) {
  const { writeFileSync } = await import("node:fs");
  writeFileSync(new URL("./summary.json", import.meta.url), JSON.stringify(rows, null, 2) + "\n");
}
assert.deepEqual(rows, JSON.parse(read("summary.json")));
console.log(
  rows.filter((r) => r.status === "passed").length,
  "passed,",
  rows.filter((r) => r.status === "ungraded").length,
  "ungraded out of 9",
);
const example = JSON.parse(read("example.json"));
assert.equal(example.protocol, "post-hoc-public-example-v1");
assert.equal(example.image, offline.candidate.image);
assert.equal(example.observations.length, rows.length);
for (const [index, item] of example.observations.entries()) {
  const row = rows[index];
  assert.equal(item.model, row.model);
  assert.equal(item.repeat, row.repeat);
  assert.equal(item.patchSha256, JSON.parse(read(row.proof)).patchSha256);
  assert.equal(typeof item.acceptedOne, "boolean");
  assert.equal(typeof item.rejectedTwo, "boolean");
}
console.log(
  "Post hoc example passed",
  example.observations.filter((r) => r.acceptedOne && r.rejectedTwo).length,
  "of 9",
);
