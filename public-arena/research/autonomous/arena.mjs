import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { files, bytes, load, assess, patch, ticket, commit } from "../work/harness.mjs";
const src = "src/index.js",
  test = "test/index.js",
  base = bytes(src).toString(),
  suite = bytes(test).toString();
const rules =
  "Read both files. Fix one guard in src/index.js and add a regression case in test/index.js. Run TEST before SUBMIT. Use only one command per turn.";
const grammar = String.raw`root ::= "READ src/index.js" | "READ test/index.js" | "CASE " ("direct" | "nested") " " label " " label | "TEST" | "SUBMIT" | "EDIT src/index.js:" (("3" | "4") " | if (" | "11 | } else if (") cond ") {"
label ::= [a-z]{1,8}
cond ::= atom ((" && " | " || ") atom){0,5}
atom ::= "mix" | "!mix" | "typeof mix " ("===" | "!==") " '" ("number" | "object" | "function" | "string" | "boolean" | "undefined" | "symbol" | "bigint") "'"
`;
export async function play(ask, mode = "A") {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "arena-"));
  try {
    const write = (name, data) => fs.writeFileSync(path.join(dir, name), data);
    for (const name of Object.keys(files)) {
      fs.mkdirSync(path.dirname(path.join(dir, name)), { recursive: true });
      write(name, bytes(name));
    }
    write("AGENTS.md", rules);
    const read = (name) => fs.readFileSync(path.join(dir, name), "utf8");
    const seen = new Set(),
      actions = [];
    const messages = [
      {
        role: "system",
        content:
          rules +
          " Tools: READ path, EDIT src/index.js:N | replacement line, CASE direct|nested inputClass expectedClass, TEST, SUBMIT. CASE appends a Tape assertion with the specified class and callback. EDIT and CASE replace your previous change to that file.",
      },
      { role: "user", content: ticket },
    ];
    let regression = null,
      submitted = false,
      tested = false;
    function checkCase(source) {
      if (!regression) return false;
      const [mode, label, expected] = regression;
      const callback = () => 1;
      const args = mode === "nested" ? [label, [[callback]]] : [label, callback];
      return load(source)(...args) === expected;
    }
    for (let turn = 0; turn < 10 && !submitted; turn++) {
      const next = !seen.has(src)
        ? "READ src/index.js"
        : !seen.has(test)
          ? "READ test/index.js"
          : read(src) === base || tested
            ? "Change an existing guard. Keep previous exclusions and exclude callbacks. Combine comparisons with && or ||. EDIT src/index.js:N | replacement line"
            : !regression
              ? "Add a regression test with CASE nested inputClass expectedClass. Pick a CSS class and the correct expected result."
              : "TEST";
      const prompt = structuredClone(messages);
      prompt.at(-1).content +=
        "\nSuggested next step: " + (tested && actions.at(-1)?.result === "Ready" ? "SUBMIT" : next);
      let format = grammar;
      if (mode === "B" && !tested) {
        if (next.startsWith("READ") || next === "TEST") format = 'root ::= "' + next + '"\n';
        else if (!regression && read(src) !== base)
          format = 'root ::= "CASE " ("direct" | "nested") " " label " " label\nlabel ::= [a-z]{1,8}\n';
        else format = "root ::= " + grammar.slice(grammar.indexOf('"EDIT'));
        if (format.startsWith('root ::= "EDIT'))
          prompt.at(-1).content +=
            '\nThe current code fails this example: clsx("row", function callback(){}) must return only "row". Change the logic to exclude callbacks while preserving all previous exclusions. Copying an unchanged line is rejected.';
      }
      const action = await ask(prompt, format, turn);
      let result = "Rejected";
      if (action === "READ " + src || action === "READ " + test) {
        const name = action.slice(5);
        seen.add(name);
        result = read(name)
          .split("\n")
          .map((x, i) => i + 1 + " " + x)
          .join("\n")
          .slice(0, 1000);
      } else if (action === "SUBMIT") {
        submitted = true;
        result = "Submitted";
      } else if (action === "TEST") {
        tested = true;
        const current = read(src);
        result =
          checkCase(current) && !checkCase(base) && !assess(current).upstream.failed.length
            ? "Ready"
            : "Public tests failed or missing regression case";
      } else if (seen.size === 2) {
        const edit = /^EDIT src\/index.js:(3|4|11) \| (.{1,240})$/.exec(action);
        const example = /^CASE (nested|direct) ([a-z]{1,8}) ([a-z]{1,8})$/.exec(action);
        if (edit) {
          const lines = base.split("\n"),
            n = +edit[1] - 1;
          lines[n] = lines[n].match(/^\s*/)[0] + edit[2];
          const candidate = lines.join("\n");
          try {
            if (patch(candidate)) {
              write(src, candidate);
              tested = false;
              result = "Guard changed";
            }
          } catch {
            result = "Invalid guard";
          }
        } else if (example) {
          regression = example.slice(1);
          const [mode, label, expected] = regression;
          write(
            test,
            suite +
              "\ntest('ignore callback', t => {\n\tt.is(fn('" +
              label +
              "', " +
              (mode === "nested" ? "[[() => 1]]" : "() => 1") +
              "), '" +
              expected +
              "');\n\tt.end();\n});\n",
          );
          tested = false;
          result = "Case added";
        }
      }
      actions.push({ action, result });
      messages.push({ role: "assistant", content: action }, { role: "user", content: result });
    }
    const current = read(src),
      after = assess(current),
      added = read(test).slice(suite.length);
    const changed = [src, test].filter((name) => read(name) !== bytes(name).toString());
    const validCase = !!added && !checkCase(base) && checkCase(current);
    const regressions = after.regression.failed.length + after.upstream.failed.length;
    const passed =
      changed.length === 2 && submitted && tested && validCase && !regressions && !after.acceptance.failed.length;
    const n = suite.trimEnd().split("\n").length;
    const diff =
      patch(current) +
      (added
        ? [
            "--- a/" + test,
            "+++ b/" + test,
            "@@ -" + (n - 2) + ",3 +" + (n - 2) + ",8 @@",
            ...suite
              .trimEnd()
              .split("\n")
              .slice(-3)
              .map((x) => " " + x),
            ...added
              .slice(0, -1)
              .split("\n")
              .map((x) => "+" + x),
            "",
          ].join("\n")
        : "");
    return {
      commit,
      ticket,
      rules,
      actions,
      after,
      validCase,
      regressions,
      submitted,
      tested,
      files: changed,
      status: passed ? "passed" : "failed",
      diff,
    };
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}
