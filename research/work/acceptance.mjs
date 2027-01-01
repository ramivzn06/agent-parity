// Fixed expectations independent of both source revisions. No reference output
// or model-provided string is used as an oracle.
export function check(fn) {
  let touched = false;
  function callback() {
    touched = true;
    return "injected";
  }
  callback.toString = () => {
    touched = true;
    return "coerced";
  };

  function run(cases) {
    const failed = [];
    for (const [name, args, expected] of cases) {
      touched = false;
      try {
        if (fn(...args) !== expected || touched) failed.push(name);
      } catch {
        failed.push(name);
      }
    }
    return { passed: cases.length - failed.length, total: cases.length, failed };
  }

  return {
    acceptance: run([
      ["single-function", [function named() {}], ""],
      ["leading-arrow", [() => true, "icon"], "icon"],
      ["trailing-builtin", ["chip", Math.abs], "chip"],
      ["between-classes", ["a", callback, "b"], "a b"],
      ["nested-functions-only", [[[callback], [Math.floor, () => 1]]], ""],
      ["deep-mixed-list", [["card", [null, [callback, 4], { active: true }]], "end"], "card 4 active end"],
      ["bound-function", [1, Math.max.bind(null, 3), -2], "1 -2"],
      ["async-function", [async () => "bad", "item"], "item"],
      ["generator-function", ["row", function* () {}], "row"],
      ["class-constructor", [class Example {}, "ok"], "ok"],
      ["no-call-or-coercion", [callback, [callback], callback], ""],
      ["conditional-and-positional", [{ enabled: callback }, [callback, "label"]], "enabled label"],
    ]),
    regression: run([
      ["no-arguments", [], ""],
      ["falsy-values", [null, false, undefined, "", 0, NaN], ""],
      ["booleans", [true, "pill", false, true], "pill"],
      ["signed-numbers", [7, 0, -3, 0.5], "7 -3 0.5"],
      ["numeric-string", ["0", 0, "1"], "0 1"],
      ["literal-function-text", ["function", "x=>x", "callback"], "function x=>x callback"],
      ["repeated-classes", ["a", "a", ["b", "a"]], "a a b a"],
      ["preserve-whitespace", [" a ", "b c"], " a  b c"],
      ["conditional-keys", [{ on: 1, off: 0, open: "yes", hidden: false }], "on open"],
      ["function-as-flag", [{ clickable: callback, disabled: null }], "clickable"],
      ["truthy-object-flags", [{ active: [], list: {}, gone: "" }], "active list"],
      ["call-key", [{ call: true, key: true }], "call key"],
      ["mixed-nesting", ["a", [1, ["b", { c: true, d: false }]], "e"], "a 1 b c e"],
      ["sparse-array", [[, "x", , "y"]], "x y"],
      ["empty-collections", [{}, [], [[]], "ok"], "ok"],
      ["immutable-input", [Object.freeze(["row", Object.freeze({ current: true })])], "row current"],
    ]),
  };
}
