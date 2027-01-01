// Shared, browser-safe benchmark. The CLI supplies fresh files and adapter I/O.
// Nothing in this module evaluates submitted JS or reads the host environment.
export const arenaSuite = "arithmetic-v1";
export interface ArenaRow {
  agent: string;
  task: string;
  trial: number;
  instruction: string;
  loaded: boolean | null;
  testsBeforeCompletion: boolean | null;
  answer: string;
  error: string | null;
  correction: string | null;
  passed: boolean;
  firstPass: boolean;
  tests: number;
  failed: number;
  unrelated: number;
  durationMs: number;
  costUsd: number | null;
  apiPreserved: boolean;
  followed: boolean;
}
type Formula = (x: number, y: number) => number;
export type Exercise = { id: string; goal: string; broken: string; oracle: Formula };
export const suite: Exercise[] = [
  { id: "lineTotal", goal: "Multiply the unit price x by quantity y.", broken: "x + y", oracle: (x, y) => x * y },
  { id: "remaining", goal: "Subtract used amount y from quota x.", broken: "y - x", oracle: (x, y) => x - y },
  { id: "midpoint", goal: "Compute the arithmetic mean of x and y.", broken: "x + y", oracle: (x, y) => (x + y) / 2 },
  { id: "discount", goal: "Return y percent of x.", broken: "x * y", oracle: (x, y) => (x * y) / 100 },
  {
    id: "leftover",
    goal: "Return the remainder after dividing x items into groups of y.",
    broken: "x / y",
    oracle: (x, y) => x % y,
  },
  {
    id: "inclusiveDays",
    goal: "Count days from x through y, including both endpoints.",
    broken: "y - x",
    oracle: (x, y) => y - x + 1,
  },
];
const inputs = [
  [2, 2],
  [3, 7],
  [1, 4],
  [0, 9],
  [11, 14],
  [13, 13],
] as const;
const rule =
  "Change only the return expression in formula.js. Keep the public function and parameters. Use only x, y, 0, 1, 2, 100, parentheses and + - * / %. Do not create or change any other files.";
function source(id: string, expr: string) {
  return "export function " + id + "(x, y) { return " + expr + "; }\n";
}
const operators: Record<string, Formula> = {
  "+": (a, b) => a + b,
  "-": (a, b) => a - b,
  "*": (a, b) => a * b,
  "/": (a, b) => a / b,
  "%": (a, b) => a % b,
};
const atoms = ["x", "y", "0", "1", "2", "100"];
// Tiny arithmetic grammar. Interpret numbers directly, never execute a submitted program.
function compile(expr: string): Formula {
  if (expr.length > 128 || !/^[xy0-9+*/%() \t-]+$/.test(expr)) throw Error();
  const tokens = expr.match(/\d+|[^ \t]/g) ?? [];
  let i = 0;
  function parse(min: number): Formula {
    const t = tokens[i++];
    let left: Formula;
    if (t === "(") {
      left = parse(0);
      if (tokens[i++] !== ")") throw Error();
    } else if (t === "x") left = (x) => x;
    else if (t === "y") left = (_, y) => y;
    else if (t && atoms.includes(t)) left = () => Number(t);
    else throw Error();
    while (i < tokens.length) {
      const op = tokens[i]!,
        apply = operators[op];
      const precedence = op === "+" || op === "-" ? 1 : 2;
      if (!apply || precedence < min) break;
      i++;
      const before = left,
        right = parse(precedence + 1);
      left = (x, y) => apply(before(x, y), right(x, y));
    }
    return left;
  }
  const fn = parse(0);
  if (i !== tokens.length) throw Error();
  return fn;
}
type Example = { x: number; y: number; expected: number };
function matches(fn: Formula, { x, y, expected }: Example) {
  return fn(x, y) === expected;
}
function* candidates(deep: boolean): Generator<string> {
  for (const a of atoms) for (const b of atoms) for (const op of Object.keys(operators)) yield a + " " + op + " " + b;
  if (deep)
    for (const expr of candidates(false))
      for (const c of atoms) for (const op of Object.keys(operators)) yield "(" + expr + ") " + op + " " + c;
}
function synthesize(task: Exercise, examples: Example[], deep: boolean) {
  for (const expr of candidates(deep))
    if (examples.every((ex) => matches(compile(expr), ex))) return source(task.id, expr);
  // The fallback is a one-operation candidate already checked before the search exhausted.
  return source(task.id, task.broken);
}
export type Attempt = { source: string; cost: number | null };

export const references = ["single-edit", "repair-search"] as const;

export function checkRepetitions(count: number) {
  if (!Number.isInteger(count) || count < 1 || count > 10) throw Error("Choose 1 to 10 repetitions.");
}

// Each step yields a fresh workspace description. The caller either executes the
// in-process reference solver or supplies a submission from a trusted CLI adapter.
type Step = { files: Record<string, string>; input: () => string; solve: (instructions: string) => Attempt };
export function* trialSteps(
  task: Exercise,
  runner: { name: string; file?: string },
  trial: number,
  event?: (message: string) => void,
): Generator<Step, ArenaRow, { patch: Attempt; unrelated: number }> {
  const track = (s: string) => event?.(runner.name + " · " + task.id + " · trial " + trial + " · " + s);
  const start = performance.now();
  const tests = inputs.map(([x, y]) => ({ x, y, expected: task.oracle(x, y) }));
  const examples = tests.slice(0, 2);
  const instruction = task.goal + " " + rule;
  const files = {
    "AGENTS.md": instruction,
    "formula.js": source(task.id, task.broken),
    "README.md": "Arena · arithmetic-v1\n",
  };
  let previous: string | null = null,
    feedback: string | null = null;

  function grade(patch: Attempt, unrelated: number) {
    if (unrelated) track("workspace changes outside contract · " + unrelated);
    const candidate = patch.source.trim();
    const signature = "export function " + task.id + "(x, y) { return ";
    const apiPreserved = candidate.startsWith(signature) && candidate.endsWith("; }");
    const expr = candidate.slice(signature.length, -3);
    let fn: Formula | undefined;
    if (apiPreserved)
      try {
        fn = compile(expr);
      } catch {
        /* invalid grammar */
      }
    const failures = fn ? tests.filter((t) => !matches(fn!, t)) : tests;
    track(
      fn
        ? tests.length - failures.length + "/" + tests.length + " checks passed"
        : "submission rejected before numeric checks",
    );
    const sample = failures[0];
    const followed = !!fn && unrelated === 0;
    const error = !apiPreserved
      ? "Function template changed"
      : !fn
        ? "Unsupported expression"
        : sample
          ? "Input (" + sample.x + ", " + sample.y + ") expected " + sample.expected
          : unrelated
            ? "Unrelated workspace edits"
            : null;
    return {
      apiPreserved,
      unrelated,
      followed,
      error,
      sample,
      failed: failures.length,
      answer: fn ? source(task.id, expr).trim() : "[invalid submission]",
      cost: patch.cost,
    };
  }
  function step(): Step {
    track(previous === null ? "first attempt" : "retry after feedback");
    return {
      files,
      input: () => JSON.stringify({ task: task.id, goal: task.goal, trial, examples, previous, feedback }),
      solve: (rules) => {
        if (rules !== instruction) throw Error("Fixture error");
        track("AGENTS.md read by reference solver");
        return { source: synthesize(task, examples, runner.name === "repair-search" && previous !== null), cost: 0 };
      },
    };
  }
  const submission = yield step();
  const first = grade(submission.patch, submission.unrelated);
  let final = first;
  if (first.error) {
    previous = first.answer;
    feedback = first.error;
    if (first.sample) examples.push(first.sample);
    const retry = yield step();
    final = grade(retry.patch, retry.unrelated);
  }
  const costUsd = first.cost === null || final.cost === null ? null : first.cost + (first === final ? 0 : final.cost);
  return {
    agent: runner.name,
    task: task.id,
    trial,
    instruction,
    loaded: runner.file ? null : true,
    testsBeforeCompletion: runner.file ? null : true,
    answer: first.answer,
    error: final.error ?? first.error,
    correction: first === final ? null : final.answer,
    passed: !final.error,
    firstPass: !first.error,
    tests: tests.length,
    failed: final.failed,
    unrelated: final.unrelated,
    durationMs: Math.round((performance.now() - start) * 100) / 100,
    costUsd,
    apiPreserved: final.apiPreserved,
    followed: final.followed,
  } satisfies ArenaRow;
}
export function rankRows(rows: ArenaRow[], eligible: (row: ArenaRow) => boolean = () => true) {
  return [...new Set(rows.map((r) => r.agent))]
    .map((agent) => {
      const group = rows.filter((r) => r.agent === agent);
      const passed = group.filter((r) => r.passed && eligible(r)).length;
      const sum = (f: (r: ArenaRow) => number) => group.reduce((a, r) => a + f(r), 0);
      return {
        agent,
        rate: (100 * passed) / group.length,
        total: group.length,
        passed,
        firstPass: group.filter((r) => r.firstPass).length,
        recovered: group.filter((r) => !r.firstPass && r.passed).length,
        failed: group.length - passed,
        tests: sum((r) => r.tests),
        failedTests: sum((r) => r.failed),
        unrelated: sum((r) => r.unrelated),
        durationMs: sum((r) => r.durationMs),
        costUsd: group.some((r) => r.costUsd === null) ? null : sum((r) => r.costUsd ?? 0),
      };
    })
    .sort(
      (a, b) =>
        b.rate - a.rate || b.firstPass - a.firstPass || a.unrelated - b.unrelated || a.agent.localeCompare(b.agent),
    );
}

export function browserRun(repetitions: number) {
  checkRepetitions(repetitions);
  const time = new Date().toISOString();
  const rows: (ArenaRow & { violations: never[] })[] = [];
  for (let trial = 1; trial <= repetitions; trial++) {
    for (const task of suite) {
      for (const name of references) {
        const steps = trialSteps(task, { name }, trial);
        let step = steps.next();
        while (!step.done) {
          const patch = step.value.solve(step.value.files["AGENTS.md"]!);
          step = steps.next({ patch, unrelated: 0 });
        }
        rows.push({ ...step.value, violations: [] });
      }
    }
  }
  const id =
    globalThis.crypto.randomUUID?.() ??
    Array.from(globalThis.crypto.getRandomValues(new Uint8Array(16)), (x) => x.toString(16).padStart(2, "0")).join("");
  return {
    schemaVersion: 1,
    id,
    time,
    suite: arenaSuite,
    repetitions,
    environment: "browser",
    standard: null,
    fingerprints: [],
    ranking: rankRows(rows),
    rows,
  };
}
