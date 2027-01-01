// Runs only inside a disposable Docker container. No expected values here.
const vm = require("node:vm");
const fs = require("node:fs");
const jobs = JSON.parse(fs.readFileSync(0, "utf8"));
const answers = jobs.map(({ a, b, inputs, checkZero }) => {
  const results = [];
  for (const input of inputs) {
    try {
      const program = new vm.Script(
        '"use strict"; const a=(\n' +
          a +
          "\n); const b=(\n" +
          b +
          "\n); const mid=a(" +
          JSON.stringify(input) +
          "); const first=JSON.stringify(mid,(_,v)=>Object.is(v,-0)&&" +
          Boolean(checkZero) +
          '?"negative zero":v);const out=b(mid); JSON.stringify([first,JSON.stringify(out)])',
      );
      const raw = program.runInNewContext(Object.create(null), {
        timeout: 100,
        contextCodeGeneration: { strings: false, wasm: false },
        microtaskMode: "afterEvaluate",
      });
      if (typeof raw !== "string" || raw.length > 4096) throw Error();
      const [mid, out] = JSON.parse(raw);
      results.push([JSON.parse(mid), JSON.parse(out)]);
    } catch {
      results.push(null);
    }
  }
  return results;
});
process.stdout.write(JSON.stringify(answers));
