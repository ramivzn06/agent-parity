import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

const read = (file) => readFileSync(new URL(file, import.meta.url), "utf8").replaceAll("\r\n", "\n");
const raw = read("tickets.json");
assert.equal(
  createHash("sha256").update(raw).digest("hex"),
  "cf5054894318be3a1667b96f378b9d8f681d9851aa27e940e755e8d4d6783baf",
);
const tickets = JSON.parse(raw);
const links = JSON.parse(read("links.json"));
assert.equal(tickets.length, 300);
assert.equal(new Set(tickets.map((t) => t.repo)).size, 12);
assert.equal(Object.keys(links).length, 249);
let previous = "";
for (const t of tickets) {
  assert.ok(t.instance_id > previous);
  previous = t.instance_id;
  assert.match(t.base_commit, /^[a-f0-9]{40}$/);
  const number = t.instance_id.split("-").at(-1);
  assert.match(number, /^[1-9]\d*$/);
  assert.equal(t.instance_id, t.repo.replace("/", "__") + "-" + number);
  assert.equal(t.pr_url, "https://github.com/" + t.repo + "/pull/" + number);
  assert.equal(t.issue_url, links[t.instance_id] ?? null);
  if (t.issue_url) {
    const prefix =
      t.repo === "django/django"
        ? "https://code.djangoproject.com/ticket/"
        : "https://github.com/" + t.repo + "/issues/";
    assert.ok(t.issue_url.startsWith(prefix));
    assert.match(t.issue_url.slice(prefix.length), /^[1-9]\d*$/);
  }
  assert.ok(t.title.trim());
  assert.ok(Number.isInteger(t.fail_to_pass) && t.fail_to_pass > 0);
  assert.ok(Number.isInteger(t.pass_to_pass) && t.pass_to_pass >= 0);
}
assert.equal(tickets.filter((t) => t.issue_url).length, 249);
assert.equal(tickets.filter((t) => !t.pass_to_pass).length, 6);
console.log("SWE-bench Lite metadata verified (300 instances, 12 repositories, 249 issue links).");
