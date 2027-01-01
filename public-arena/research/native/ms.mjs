import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";

const source = readFileSync(new URL("../repos/ms/before.cjs", import.meta.url), "utf8").replaceAll("\r\n", "\n");
assert.equal(
  createHash("sha256").update(source).digest("hex"),
  "7c9083207b648e648c4d076e7bd7d85af73daae58738199eb8c20a465dfdcd19",
);
const lines = source.split("\n");
const index = 52;
const original = lines[index];
const pattern = original.slice(original.indexOf("/") + 1, original.lastIndexOf("/"));
const prefix = pattern.slice(0, pattern.indexOf(" *"));
const suffix = pattern.slice(prefix.length);

// Compile only the hash-pinned upstream module. Candidate data reaches RegExp,
// never the JavaScript compiler. Calls below use eight fixed, short strings.
const factory = Function(
  "durationPattern",
  "module",
  source.replace("/" + pattern + "/i.exec(", "durationPattern.exec(") + "\nreturn module.exports;",
);
const target = [
  ["-21.25m", -1275000],
  ["-105.75s", -105750],
  ["-12.5ms", -12.5],
];
const preserve = [
  ["-1.25s", -1250],
  ["8.5s", 8500],
  ["-800ms", -800],
  ["3w", 1814400000],
  ["bad", undefined],
];

// Accept one capture only. No unbounded repetition of groups, backreferences,
// code, lookarounds or arbitrary classes. Bound the digit atoms and branches.
function valid(text) {
  if (!text.startsWith("^(") || !text.endsWith(")") || text.length > 96) return false;
  const body = text.slice(2, -1);
  const token = /\(\?:|\)\??|\||(?:\\d|\[0-9\]|\\\.)[+*?]?|\\?-\?/y;
  let depth = 0,
    atoms = 0,
    bars = 0,
    hasTerm = false;
  while (token.lastIndex < body.length) {
    const found = token.exec(body);
    if (!found) return false;
    const value = found[0];
    if (value === "(?:") {
      if (++depth > 4) return false;
      hasTerm = false;
    } else if (value.startsWith(")")) {
      if (!hasTerm || --depth < 0) return false;
    } else if (value === "|") {
      if (!hasTerm || ++bars > 3) return false;
      hasTerm = false;
    } else {
      if (++atoms > 12) return false;
      hasTerm = true;
    }
  }
  return hasTerm && depth === 0;
}

function patch(answer) {
  return [
    "--- a/index.js",
    "+++ b/index.js",
    "@@ -50,7 +50,7 @@",
    ...lines.slice(index - 3, index).map((line) => " " + line),
    "-" + original,
    "+" + original.replace(prefix, answer),
    ...lines.slice(index + 1, index + 4).map((line) => " " + line),
    "",
  ].join("\n");
}

export function grade(answer) {
  const value = typeof answer === "string" ? answer.trim() : "";
  const allowed = valid(value);
  const edited = allowed && value !== prefix;
  const parse = factory(new RegExp((edited ? value : prefix) + suffix, "i"), {});
  const failures = (cases) => cases.filter(([input, expected]) => parse(input) !== expected).map(([input]) => input);
  const misses = failures(target);
  const broken = failures(preserve);
  const failed = [...misses, ...broken];
  if (!allowed) failed.unshift("invalid_pattern");
  return {
    passed: edited && !failed.length,
    edited,
    acceptance: target.length - misses.length,
    regressions: broken.length,
    diff: edited ? patch(value) : "",
    failed,
  };
}
