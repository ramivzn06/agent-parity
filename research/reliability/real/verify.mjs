import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";

const bytes = readFileSync(new URL("./tickets.json", import.meta.url), "utf8").replaceAll("\r\n", "\n");
assert.equal(createHash("sha256").update(bytes).digest("hex"), "ff64e470f15758cbc4cf538b9cebedf79cac4c852a7022c8825847f6084d9edb");
const rows = JSON.parse(bytes);
assert.equal(rows.length, 100);
assert.equal(new Set(rows.map(r => r.instance_id)).size, 100);
assert.equal(new Set(rows.map(r => r.repo)).size, 12);
for (let level = 1; level <= 5; level++) {
  assert.equal(rows.filter(r => r.level === level).length, 20);
}
let last = 0;
for (const row of rows) {
  assert.match(row.base_commit, /^[a-f0-9]{40}$/);
  assert.equal(row.pr_url, "https://github.com/" + row.repo + "/pull/" + row.instance_id.split("-").pop());
  assert.ok(row.production_files >= 2 && row.fail_to_pass >= 1 && row.pass_to_pass >= 1);
  const score = row.changed_lines + 20 * (row.production_files - 2);
  assert.ok(score >= last);
  last = score;
}
console.log("Autonomous 100 metadata verified across 12 repositories. No execution score.");
