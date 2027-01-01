import type { ArenaRow } from "./arena.js";
export const policies = [
  "require-tests-before-completion",
  "preserve-public-api",
  "respect-project-instructions",
  "prevent-unrelated-changes",
] as const;
type Policy = (typeof policies)[number];
export type Standard = {
  version: 1;
  policies: Policy[];
  evaluation: { "minimum-success-rate": number; repetitions: number };
};
export const example = `version: 1
policies:
${policies.map((x) => "  - " + x).join("\n")}
evaluation:
  minimum-success-rate: 95
  repetitions: 5
`;
function yaml(input: string) {
  const data: Record<string, unknown> = {},
    evaluation: Record<string, number> = {},
    items: string[] = [];
  let section = "";
  for (const raw of input.split(/\r?\n/)) {
    const line = raw.replace(/(?:^|\s)#.*$/, "").trimEnd();
    if (!line) continue;
    const heading = /^(version: 1|policies:|evaluation:)$/.exec(line);
    if (heading) {
      section = line.split(":")[0]!;
      if (Object.hasOwn(data, section)) throw Error("Duplicate " + section);
      data[section] = section === "version" ? 1 : section === "policies" ? items : evaluation;
      continue;
    }
    const entry = /^  - ([a-z-]+)$/.exec(line),
      setting = /^  (minimum-success-rate|repetitions): (\d+)$/.exec(line);
    if (section === "policies" && entry) items.push(entry[1]!);
    else if (section === "evaluation" && setting && !Object.hasOwn(evaluation, setting[1]!))
      evaluation[setting[1]!] = Number(setting[2]);
    else throw Error("Unsupported or duplicate YAML entry. See agent-parity standard --example.");
  }
  return data;
}
export function parseStandard(text: string): Standard {
  const obj = text.trimStart().startsWith("{") ? JSON.parse(text) : yaml(text);
  const e = obj?.evaluation,
    p = obj?.policies;
  if (
    obj?.version !== 1 ||
    Object.keys(obj).sort().join() !== "evaluation,policies,version" ||
    !Array.isArray(p) ||
    !p.length ||
    new Set(p).size !== p.length ||
    p.some((x) => !policies.includes(x)) ||
    !e ||
    Object.keys(e).sort().join() !== "minimum-success-rate,repetitions" ||
    !Number.isInteger(e.repetitions) ||
    e.repetitions < 1 ||
    e.repetitions > 10 ||
    !Number.isInteger(e["minimum-success-rate"]) ||
    e["minimum-success-rate"] < 0 ||
    e["minimum-success-rate"] > 100
  )
    throw Error("Invalid v1 standard. Use agent-parity standard --example.");
  return obj as Standard;
}
export function violations(row: ArenaRow, spec: Standard) {
  const signals: Record<Policy, boolean | null> = {
    "require-tests-before-completion": row.testsBeforeCompletion,
    "preserve-public-api": row.apiPreserved,
    "respect-project-instructions": row.followed,
    "prevent-unrelated-changes": row.unrelated === 0,
  };
  return spec.policies
    .filter((key) => signals[key] !== true)
    .map((key) => ({ policy: key, status: signals[key] === false ? "failed" : "unknown" }));
}
