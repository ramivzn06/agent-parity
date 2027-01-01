# Arena · arithmetic-v1

Run `agent-parity arena --json` for six JavaScript function repairs per agent. Use `--repeat 3` to repeat the suite three times. The default runners need no network access, model or paid service.

## Read the result

- **single-edit** searches expressions of the form `a op b`. It returns the first candidate matching all visible examples. If none matches, it returns the original function.
- **repair-search** uses the same first attempt. On a failed check it can also search `(a op b) op c`.
- Both deterministic reference agents read the temporary project instructions and test candidates against examples. Their narrow search spaces intentionally expose different repair capabilities. Neither is an LLM. They do not infer semantics from natural language.

Each attempt starts with a new project containing formula.js, AGENTS.md and README.md. Both agents get the first two examples. A failed submission gets exactly one retry with its previous answer, feedback and the first failing case when available. Six pairs are tested in order, (2,2), (3,7), (1,4), (0,9), (11,14) and (13,13). The last four are withheld from the initial prompt but public here for replication.

| Function      | Contract                                   |
| ------------- | ------------------------------------------ |
| lineTotal     | Unit price times quantity                  |
| remaining     | Quota minus used amount                    |
| midpoint      | Arithmetic mean                            |
| discount      | Percentage of price                        |
| leftover      | Remainder after division into groups       |
| inclusiveDays | Number of days including the two endpoints |

A small parser interprets expressions using JavaScript numeric operators. Only x, y, 0, 1, 2, 100, parentheses and binary + - \* / % are allowed. The limit is 128 characters. There is no eval or dynamic import of the submitted code. Numeric results are checked with strict equality. The harness requires the exact original function template after trimming outer whitespace.

A pass requires all six checks, a valid expression, the public template and zero unrelated changes on the final attempt. Scope checks compare project files by content and count extra top-level entries, with one count per entry. They do not detect transient edits, permission-only changes or activity outside the fixture. The harness measures functional and structural quality for this small arithmetic subset only.

`firstPass` describes the first submission. `answer` contains that submission when valid. `correction` contains the retry when present, including unsuccessful retries. Invalid source is replaced with a placeholder. `error` describes the final failure or the first failure if recovered. `failed`, `unrelated`, `followed` and `apiPreserved` refer to the final attempt. A template violation can fail a task independently of test output. Wall time includes fixture creation, process startup, retry and cleanup. Cost includes both attempts if known. Reference agents report zero service fees. Repeated deterministic tasks are not independent samples.

## Connect a trusted adapter

Run `agent-parity arena --adapter local=./runner.mjs --json`. Supply up to eight named adapters to compare them instead of the default pair. Choose one to ten repetitions. Each task can start two processes. Use only adapters you have reviewed. Node executes them with your OS permissions. A temporary folder and reduced environment are not a security sandbox. Adapters can access private data, use the network or incur costs. Never execute an adapter from an untrusted pull request.

The adapter gets PATH and a temporary HOME and USERPROFILE. Its working directory is the project. Read the files in place. Submit the proposed **full source** through stdout without touching the workspace. Stdin is one JSON object with task, goal, trial, examples (x, y, expected), previous and feedback. The latter two are null on the first attempt. Stdout must be one JSON object with a source string up to 512 characters and optionally a finite nonnegative costUsd up to one billion for this attempt. Output over 65,536 characters, invalid JSON, process errors or a 30-second timeout abort the experiment. Adapters must stop their own subprocesses. No adapter stderr or raw malformed response is retained. Use synthetic data only. Review all records before sharing.

This minimal adapter handles one task and submits the original function on the others.

```js
import fs from "node:fs";
const { task } = JSON.parse(fs.readFileSync(0, "utf8"));
const original = fs.readFileSync("formula.js", "utf8");
const source = task === "lineTotal" ? original.replace("x + y", "x * y") : original;
console.log(JSON.stringify({ source, costUsd: 0 }));
```

External adapters have unknown instruction loading and pre-submission tests. The evaluator's own tests cannot establish the adapter's behavior. Policies requiring that evidence should treat unknown as unverified. Compare only the same suite, policies and repetition settings. Report adapter versions, model identity, execution environment and pricing assumptions with a published result.
