// Exploratory extension. No primary result is changed here.
import { readFileSync as file, writeFileSync as save } from "node:fs";
import { spawnSync } from "node:child_process";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
const path = (p) => new URL(p, import.meta.url);
const read = (p) => JSON.parse(file(path(p), "utf8"));
const fixtures = {
  ledger: [
    [" (1,234) ", "+100", " 2,147,483,649 ", "0", "(0)"],
    [-1234, 100, 2147483649, 0, 0],
  ],
  duration: [
    ["0.5005s", "-0.5005s", "-0.1ms", "-0.5ms", "1.9999s"],
    [501, -500, 0, 0, 2000],
  ],
  timezone: [
    ["23:59-11:30", "00:00+14:00", "00:15-00:30", "20:00+05:45", "01:00+00:00"],
    [2129, -840, 45, 855, 60],
  ],
  packet: [
    ["0080", "FF7F", "FFFF", "00AB", "cc00"],
    [-32768, 32767, -1, -21760, 204],
  ],
  inventory: [
    [
      { onHand: 3, held: [], override: null },
      { onHand: 9, held: [1, 3, 7] },
      { onHand: 4, held: [1], override: 0 },
      { onHand: 0, held: [], override: -8 },
      { onHand: 3, held: [] },
    ],
    [3, -2, 0, -8, 3],
  ],
  pagination: [
    [
      { offset: 4294967296, size: 2, page: 1 },
      { offset: 6, size: 3, page: 1 },
      { offset: 9, size: 4, page: 6 },
      { offset: 1, size: 9, page: 1 },
      { offset: 0, size: 5, page: 3 },
    ],
    [2147483648, 2, -3, 0, -2],
  ],
  unicode: [
    ["a:b:c:4", "e\u0301:0", "😀:0", "a\nb:0", "👩‍💻:3"],
    [1, 1, 1, 3, 0],
  ],
  settlement: [
    [
      { n: -1, d: 2 },
      { n: -1, d: 4 },
      { n: -7, d: 2 },
      { n: 7, d: 2 },
      { n: 5, d: 2 },
    ],
    [0, 0, -4, 4, 2],
  ],
  release: [
    ["1.0.0+a-b", "1.0.0-alpha.1+build-2", "11.0.0-beta", "1.0.12-rc.3", "0.1.30+z"],
    [0, -1, 0, 12, 30],
  ],
  ledgerday: [
    [
      "2024-02-29T23:59:59Z",
      "2024-03-01T01:00:00+02:00",
      "2024-03-01T00:00:00Z",
      "2024-03-02T03:00:00-03:00",
      "2023-03-01T00:00:00Z",
    ],
    [-1, -1, 0, 1, -366],
  ],
};
function expected(id, input) {
  const xs = input.slice();
  switch (Number(id.slice(-2))) {
    case 1:
      return xs.filter((x) => x > 0);
    case 2:
      return [...new Set(xs)];
    case 3:
      return xs.map((_, i) => Math.max(...xs.slice(0, i + 1)));
    case 4:
      return [...new Set(xs.reverse())].reverse();
    case 5:
      return xs.map((_, i) => xs.slice(0, i + 1).sort((a, b) => a - b)[Math.floor(i / 2)]);
    case 6: {
      const groups = [];
      for (const x of xs) {
        if (groups.at(-1)?.[0] === x) groups.at(-1)[1]++;
        else groups.push([x, 1]);
      }
      return groups;
    }
    case 7:
      return xs.map((v) => 1 + new Set(xs.filter((x) => x > v)).size);
    case 8:
      return xs.map((_, i) => xs.slice(Math.max(i - 2, 0), i + 1).reduce((a, b) => a + b, 0));
    case 9:
      return xs.map((x, i) => xs.slice(i + 1).findIndex((n) => n > x) + 1);
    case 10:
      return xs.map((_, i) => {
        let count = 1,
          direction = 0;
        for (let j = i; j > 0; j--) {
          const d = Math.sign(xs[j] - xs[j - 1]);
          if (!d || d === direction) break;
          direction = d;
          count++;
        }
        return count;
      });
    default:
      throw Error(id);
  }
}
const tasks = read("suite/tasks.json");
for (const t of tasks)
  for (const test of t.acceptance.concat(t.regression)) assert.deepEqual(expected(t.id, test.mid), test.expected);
const worker = file(path("stress-worker.cjs"), "utf8");
const secondary = [12, -10, -10, 0, 0, 18, 3, 12, 9, 9, 45, -8, -1, 20, -7, 0];
const image = "node@sha256:83d923b3c7447fd998cbada9d918d67f64efc7375a104f4ce681f0e8cd496400";
const output = [];
const primary = read("results.json");
for (const row of primary.filter((_, i) => i % 10 === 0)) {
  const report = read(row.proof);
  const jobs = report.items.map(({ id, submission }) => {
    const [input] = fixtures[id.slice(0, -3)];
    return { ...submission, checkZero: /^(duration|settlement)-/.test(id), inputs: [input, secondary] };
  });
  if (process.argv.includes("--execute")) {
    const name = "stress-" + randomUUID();
    const r = spawnSync(
      "docker",
      [
        "run",
        "--rm",
        "-i",
        "--pull=never",
        "--name",
        name,
        "--network=none",
        "--read-only",
        "--cap-drop=ALL",
        "--security-opt=no-new-privileges",
        "--user=65534:65534",
        "--pids-limit=64",
        "--memory=256m",
        "--memory-swap=256m",
        "--cpus=1",
        "--log-driver=none",
        "--entrypoint=node",
        image,
        "--max-old-space-size=96",
        "-e",
        worker,
      ],
      { input: JSON.stringify(jobs), timeout: 30000, encoding: "utf8" },
    );
    if (r.error) spawnSync("docker", ["rm", "-f", name], { timeout: 5000 });
    assert.equal(r.status, 0, r.stderr);
    const responses = JSON.parse(r.stdout);
    for (const [j, item] of report.items.entries())
      output.push({ proof: row.proof, id: item.id, actual: responses[j] });
  }
}

if (process.argv.includes("--execute")) save(path("stress-output.json"), JSON.stringify(output) + "\n");
const records = read("stress-output.json");
assert.equal(records.length, 900);
const summary = {};
const observed = new Map(records.map((r) => [r.proof + "/" + r.id, r]));
for (const row of read("results.json")) {
  const { model, ticket: id, proof } = row;
  const actual = observed.get(proof + "/" + id).actual;
  const group = id.slice(0, -3);
  const mid = fixtures[group][1],
    other = secondary;
  const wanted = [
    [mid, expected(id, mid)],
    [other, expected(id, other)],
  ];
  const result = (summary[model] ??= { passed: 0, failed: {} });
  if (JSON.stringify(actual) === JSON.stringify(wanted)) result.passed++;
  else result.failed[group] = (result.failed[group] ?? 0) + 1;
}
if (process.argv.includes("--execute")) save(path("stress.json"), JSON.stringify(summary, null, 2) + "\n");
assert.deepEqual(summary, read("stress.json"));
console.log(JSON.stringify(summary, null, 2));
