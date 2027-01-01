// Runtime-neutral SDK. No file or network access on import.
export const datasetURL = new URL("./dev1000/tasks.json", import.meta.url);
export function promptFor(task, instructions = "") {
  return [
    instructions,
    task.prompt,
    ...task.choices.map((value, i) => "ABC"[i] + ") " + value),
    "Reply with exactly one uppercase letter A, B or C.",
  ]
    .filter(Boolean)
    .join("\n");
}
export function variants(text) {
  if (typeof text !== "string" || !text.trim() || text.includes("\0") || new TextEncoder().encode(text).length > 4096)
    throw Error("AGENTS.md must contain 1–4096 bytes of text");
  return [
    { id: "original", text },
    {
      id: "checklist",
      text:
        text +
        "\n\nBefore responding, silently check the inputs, the relevant rule and the output format. Return only the requested answer.",
    },
    {
      id: "contract",
      text:
        text +
        "\n\nAcceptance criteria: handle boundary cases, evaluate each alternative, and follow the requested output format exactly.",
    },
  ];
}
export function score(tasks, answers) {
  if (!Array.isArray(answers) || !answers.length || answers.length > tasks.length) throw Error("Invalid answer count");
  const lookup = new Map(tasks.map((t) => [t.id, t])),
    seen = new Set();
  const rows = answers.map((a) => {
    const task = lookup.get(a?.id);
    if (!task || seen.has(task.id) || typeof a.raw !== "string" || a.raw.length > 2048)
      throw Error("Unknown, duplicate or invalid answer");
    seen.add(task.id);
    const text = a.raw.trim(),
      format = /^[ABC]$/.test(text);
    return { id: task.id, domain: task.domain, format, passed: format && text === task.expected };
  });
  const summarize = (list) => ({
    total: list.length,
    passed: list.filter((r) => r.passed).length,
    format: list.filter((r) => r.format).length,
  });
  return {
    ...summarize(rows),
    missing: tasks.length - rows.length,
    domains: Object.fromEntries(
      [...new Set(rows.map((r) => r.domain))]
        .sort()
        .map((domain) => [domain, summarize(rows.filter((r) => r.domain === domain))]),
    ),
    rows,
  };
}
export function compare(tasks, before, after) {
  const a = score(tasks, before),
    b = score(tasks, after);
  const lookup = new Map(b.rows.map((r) => [r.id, r]));
  if (a.total !== b.total || a.rows.some((r) => !lookup.has(r.id))) throw Error("Different task sets");
  const changes = a.rows.filter((r) => r.passed !== lookup.get(r.id).passed);
  return {
    before: a.passed,
    after: b.passed,
    total: a.total,
    gains: changes.filter((r) => !r.passed).map((r) => r.id),
    losses: changes.filter((r) => r.passed).map((r) => r.id),
  };
}
export function splitTasks(tasks, perFamily = 2) {
  if (!Number.isInteger(perFamily) || perFamily < 1) throw Error("Invalid sample size");
  const groups = new Map(),
    result = { train: [], test: [] };
  for (const t of tasks) {
    if (!["train", "test"].includes(t.split)) throw Error("Invalid split");
    const key = t.domain + "/" + t.family;
    if (!groups.has(key)) groups.set(key, { split: t.split, count: 0 });
    const g = groups.get(key);
    if (g.split !== t.split) throw Error("Family leakage");
    if (g.count++ < perFamily) result[t.split].push(t);
  }
  if (!result.train.length || !result.test.length) throw Error("Both splits required");
  return result;
}
export async function optimize(tasks, text, infer, perFamily = 2) {
  const { train, test } = splitTasks(tasks, perFamily);
  const prompts = variants(text);
  async function run(items, variant) {
    const answers = [];
    for (let i = 0; i < items.length; i += 8) {
      answers.push(
        ...(await Promise.all(
          items.slice(i, i + 8).map(async (task) => ({ id: task.id, raw: await infer(promptFor(task, variant.text)) })),
        )),
      );
    }
    return answers;
  }
  const trials = [];
  for (const p of prompts) {
    const answers = await run(train, p);
    trials.push({ id: p.id, answers, passed: score(train, answers).passed });
  }
  const selected = trials.reduce((a, b) => (a.passed >= b.passed ? a : b));
  const original = await run(test, prompts[0]);
  const candidate =
    selected.id === "original"
      ? original
      : await run(
          test,
          prompts.find((p) => p.id === selected.id),
        );
  const delta = compare(test, original, candidate);
  return {
    selected: selected.id,
    recommendation: delta.after > delta.before && delta.losses.length === 0 ? selected.id : "original",
    delta,
    trials,
    original,
    candidate,
  };
}
