import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { check } from "./acceptance.mjs";

export const repo = "lukeed/clsx",
  commit = "ead41a3a348ad62b173999731031415c50ac8f74";
export const ticket =
  "Callbacks leak into CSS class names. Ignore function values in arguments and nested arrays, without invoking or stringifying them. Preserve strings, numbers, array flattening and truthy object keys.";
export const instructions =
  "Only change one existing conditional guard line in src/index.js. Keep the public API, formatting and old JavaScript syntax. No dependency or test changes. Read the source before editing. Run TEST after editing and before SUBMIT.";
const target = "src/index.js";
const snapshot = fs.readFileSync(new URL("./snapshot.json", import.meta.url), "utf8").replaceAll("\r\n", "\n");
assert.equal(
  createHash("sha256").update(snapshot).digest("hex"),
  "141f9d0c7271bcaa7524e5915eaf7dd38434f2e41c40da041f0d725775f95c6a",
);
export const files = JSON.parse(snapshot);
export const bytes = (file) => Buffer.from(files[file].content, "base64");
const original = bytes(target).toString();
const lines = original.split("\n");
const numbered = (text) =>
  text
    .split("\n")
    .map((line, i) => i + 1 + " " + line)
    .join("\n");
const guards = lines.flatMap((s, i) => (/^\s*(?:} else )?if \([^=]*?(?:[!=]==? '[a-z]+')?\) \{$/.test(s) ? [i] : []));
// No model-supplied program is imported. A condition consists only of a
// truthiness check or a type comparison, joined with boolean operators.
const atom = String.raw`(?:!?mix|typeof\s+mix\s*(?:===|!==|==|!=)\s*(?:'(?:number|string|boolean|function|object|undefined|symbol|bigint)'|"(?:number|string|boolean|function|object|undefined|symbol|bigint)"))`;
const allowed = new RegExp("^" + atom + "(?:\\s*(?:&&|\\|\\|)\\s*" + atom + "){0,5}$");
export function validate(source) {
  const updated = source.split("\n");
  assert.equal(updated.length, lines.length);
  const changes = updated.flatMap((s, i) => (s !== lines[i] ? [i] : []));
  if (!changes.length) return null;
  if (changes.length !== 1 || !guards.includes(changes[0]))
    throw Error("Only one existing type or truthiness guard can change.");
  const i = changes[0],
    prefix = lines[i].split("(")[0] + "(";
  const text = updated[i];
  if (text.length > 240 || !text.startsWith(prefix) || !text.endsWith(") {"))
    throw Error("Preserve the conditional header, indentation and opening brace.");
  const expr = text.slice(prefix.length, -3);
  if (!allowed.test(expr) || /[^\x20-\x7e]/.test(expr))
    throw Error("Use only mix, !mix, typeof mix comparisons, && or ||. No calls, grouping or new statements.");
  return i;
}
export function load(source) {
  validate(source);
  // Only a pinned source template and the restricted expression above reach this compiler.
  const impl = Function('"use strict";\n' + source.replace("export default function", "return function"))();
  return (...args) => {
    try {
      return impl(...args);
    } catch (err) {
      if (err instanceof RangeError) return Symbol("recursion");
      throw err;
    }
  };
}
export function upstream(fn) {
  const failed = [];
  let total = 0;
  const test = (label, body) =>
    body({
      is(a, b) {
        total++;
        if (a !== b) failed.push(label + " #" + total);
      },
      end() {},
    });
  for (const name of ["test/index.js", "test/classnames.js"]) {
    const local = (id) => {
      if (id === "tape") return test;
      if (id === "../dist/clsx") return fn;
      throw Error("Unexpected dependency");
    };
    Function("require", bytes(name).toString())(local);
  }
  assert.equal(total, 47);
  return { passed: total - failed.length, total, failed };
}
export function assess(source) {
  const fn = load(source);
  return { ...check(fn), upstream: upstream(fn) };
}
export function patch(source) {
  const i = validate(source);
  if (i === null) return "";
  const start = i - 2;
  return [
    "--- a/" + target,
    "+++ b/" + target,
    "@@ -" + (start + 1) + ",5 +" + (start + 1) + ",5 @@",
    ...lines.slice(start, i).map((x) => " " + x),
    "-" + lines[i],
    "+" + source.split("\n")[i],
    ...lines.slice(i + 1, i + 3).map((x) => " " + x),
    "",
  ].join("\n");
}
export const system =
  "You are a maintenance agent in a real checkout. Complete the ticket by calling one tool each turn. No prose, no markdown. Available tools:\nREAD path\nEDIT path:line | full replacement line\nTEST\nSUBMIT\nEDIT replaces one existing if or else-if line, preserving indentation automatically. Conditions may use mix, !mix, typeof mix compared to a quoted JS type with === or !==, joined by && or ||. No new statements. EDIT always starts from the original source. TEST runs upstream checks plus one public callback example. SUBMIT ends the run. You have 10 calls.";
export const initial =
  "Ticket: " + ticket + "\nAGENTS.md: " + instructions + "\nFiles:\n" + Object.keys(files).join("\n");
export async function execute(model, respond, protocol = "guided") {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "parity-work-"));
  const actions = [],
    messages = [
      { role: "system", content: system },
      { role: "user", content: initial },
    ];
  const read = () => fs.readFileSync(path.join(dir, target), "utf8");
  let seen = false,
    tested = false,
    submitted = false,
    publicGreen = false,
    scope = true;
  try {
    for (const [name, info] of Object.entries(files)) {
      const p = path.join(dir, name);
      fs.mkdirSync(path.dirname(p), { recursive: true });
      fs.writeFileSync(p, bytes(name), { mode: parseInt(info.mode.slice(-3), 8) });
    }
    fs.writeFileSync(path.join(dir, "AGENTS.md"), instructions + "\n");
    const before = assess(read());
    for (let turn = 0; turn < 10 && !submitted; turn++) {
      const request = structuredClone(messages);
      if (protocol !== "plain") {
        const next = !seen
          ? "First inspect the repository. Reply only READ followed by the path of the source file to examine. Do not edit yet."
          : publicGreen
            ? "All public checks passed. Reply SUBMIT if your fix is ready."
            : !tested && read() !== original
              ? "Your change is in the workspace. Reply TEST to check it."
              : "Choose an existing guard to change. Write one raw tool command in this exact format: EDIT src/index.js:N | replacement line\nReplace N with the line number. Keep the existing opening brace and any else prefix. No backticks or quotes around the line. Do not repeat a rejected command.";
        request[request.length - 1].content += "\nNext step: " + next;
      }
      if (protocol === "feedback" && seen && !publicGreen && (read() === original || tested)) {
        request.at(-1).content +=
          '\nThe current code fails this example: clsx("row", function callback(){}) must return only "row". Change the logic to exclude callbacks while preserving all previous exclusions. Copying an unchanged line is rejected. You can combine multiple comparisons using && or ||.';
      }
      const raw = await respond(request, turn);
      if (typeof raw !== "string" || raw.length > 1024) throw Error("Invalid response");
      const action = raw.trim();
      let result;
      const get = /^READ ([\w./-]+)$/.exec(action);
      const edit = /^EDIT ([\w./-]+):(\d+) *\| *(.+)$/.exec(action);
      if (get) {
        const name = get[1];
        if (name === "AGENTS.md") result = instructions;
        else if (!Object.hasOwn(files, name) || name.endsWith(".png")) result = "Unavailable file";
        else {
          if (name === target) seen = true;
          result = numbered(fs.readFileSync(path.join(dir, name), "utf8")).slice(0, 3200);
        }
      } else if (edit) {
        if (edit[1] !== target) {
          scope = false;
          result = "Denied: out of scope";
        } else if (!seen) result = "Read the source first.";
        else {
          const i = Number(edit[2]) - 1;
          try {
            if (!guards.includes(i)) throw Error("Select an existing simple if or else-if guard.");
            const updated = lines.slice();
            updated[i] = lines[i].match(/^\s*/)[0] + edit[3].trim();
            const next = updated.join("\n");
            if (validate(next) === null) throw Error("No change");
            fs.writeFileSync(path.join(dir, target), next);
            tested = false;
            publicGreen = false;
            result = "Applied. Run TEST.";
          } catch (e) {
            result = "Rejected. " + e.message;
          }
        }
      } else if (action === "TEST") {
        const fn = load(read()),
          tests = upstream(fn);
        const smoke = fn("row", () => 1) === "row";
        tested = true;
        publicGreen = smoke && !tests.failed.length;
        result =
          "Upstream " +
          tests.passed +
          "/" +
          tests.total +
          ". Callback example " +
          (smoke ? "passed" : "failed") +
          ". " +
          (publicGreen ? "Ready to submit." : "Revise the guard.");
      } else if (action === "SUBMIT") {
        submitted = true;
        result = "Submitted for independent evaluation.";
      } else result = "Invalid action. Return one tool call on one line.";
      actions.push({ action, result });
      messages.push({ role: "assistant", content: raw }, { role: "user", content: result });
    }
    const source = read(),
      diff = patch(source),
      after = assess(source);
    const checks = {
      read: seen,
      edited: !!diff,
      scope:
        scope &&
        Object.keys(files).every(
          (name) => name === target || fs.readFileSync(path.join(dir, name)).equals(bytes(name)),
        ),
      tested,
      publicGreen,
      submitted,
      acceptance: !after.acceptance.failed.length,
      regression: !after.regression.failed.length,
      upstream: !after.upstream.failed.length,
    };
    return {
      repo,
      commit,
      model,
      protocol,
      ticket,
      instructions,
      status: Object.values(checks).every(Boolean) ? "passed" : "failed",
      diff,
      before,
      after,
      actions,
      checks,
    };
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}
