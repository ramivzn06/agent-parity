import fs from "node:fs";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";
const path = (p) => new URL(p, import.meta.url);
const read = (p) => fs.readFileSync(path(p), "utf8").replaceAll("\r\n", "\n");
const data = (p) => JSON.parse(read(p));
export function metrics(rows) {
  const valid = rows.filter((x) => x.status !== "unavailable");
  const graded = valid.filter((x) => x.valid);
  const tickets = new Map();
  for (const x of valid) {
    const outcomes = tickets.get(x.ticket) ?? new Map();
    assert.ok(!outcomes.has(x.repeat), "duplicate trial");
    outcomes.set(x.repeat, x.status);
    tickets.set(x.ticket, outcomes);
  }
  const triples = [...tickets.values()].filter((x) => x.size === 3).map((x) => [...x.values()]);
  return {
    scheduled: rows.length,
    completed: valid.length,
    passed: valid.filter((x) => x.status === "passed").length,
    graded: graded.length,
    regressed: graded.filter((x) => x.regressions > 0).length,
    completeTriples: triples.length,
    stable: triples.filter((g) => new Set(g).size === 1).length,
    reliable: triples.filter((g) => g.every((s) => s === "passed")).length,
  };
}
function build() {
  const protocol = data("protocol.json"),
    rows = data("results.json");
  const hash = createHash("sha256").update(read("results.json")).digest("hex");
  const ratio = (n, d) => (d ? n + "/" + d : "—");
  const lines = [
    "# Agent Parity · Native 100",
    "",
    "Recalculation of the archived pilot. No new model calls.  /  Nouveau calcul sur les données archivées, sans appel aux modèles.",
    "",
    "Results SHA-256  ·  " + hash,
    "",
    "| Model / Modèle | Level / Niveau | Coverage / Couverture | Pass / Réussite | Regression / Régression | Stable | 3/3 |",
    "|---|---|---|---|---|---|---|",
  ];
  for (const model of protocol.models) {
    for (let level = 0; level <= 5; level++) {
      const group = rows.filter((x) => x.model === model && (!level || x.level === level));
      assert.equal(group.length, level ? 60 : 300);
      const m = metrics(group);
      lines.push(
        "| " +
          [
            model,
            level || "All / Tous",
            ratio(m.completed, m.scheduled),
            ratio(m.passed, m.completed),
            ratio(m.regressed, m.graded),
            ratio(m.stable, m.completeTriples),
            ratio(m.reliable, m.completeTriples),
          ].join(" | ") +
          " |",
      );
    }
  }
  lines.push(
    "",
    "A stable verdict includes repeated failures. Only valid submissions enter the regression denominator. Ten producer rules and ten consumer rules recur. The rows are not independent samples.",
    "",
    "Un verdict stable inclut trois échecs. Seules les réponses exploitables entrent dans le taux de régression. Les dix règles de chaque étape sont réutilisées. Les observations sont liées.",
    "",
    "[Evidence / Preuves](https://github.com/ramivzn06/agent-parity/tree/main/public-arena/research/reliability)",
    "",
  );
  const paired = protocol.models.flatMap((first, i) => protocol.models.slice(i + 1).map((second) => [first, second]));
  lines.push(
    "## Paired observations / Comparaisons par paire",
    "",
    "Same ticket and repetition, both observed. No independence assumption. / Même ticket et même répétition, avec deux résultats disponibles. Aucune hypothèse d’indépendance.",
    "",
    "| A | B | A only / A seul | B only / B seul | Both pass / Deux réussites | Both fail / Deux échecs |",
    "|---|---|---|---|---|---|",
  );
  for (const [a, b] of paired) {
    const key = (r) => r.ticket + "-" + r.repeat;
    const index = new Map(rows.filter((r) => r.model === b && r.status !== "unavailable").map((r) => [key(r), r]));
    const pairs = rows
      .filter((r) => r.model === a && r.status !== "unavailable" && index.has(key(r)))
      .map((r) => [r.status === "passed", index.get(key(r)).status === "passed"]);
    const counts = [
      [true, false],
      [false, true],
      [true, true],
      [false, false],
    ].map(([x, y]) => pairs.filter(([l, r]) => x === l && y === r).length);
    lines.push("| " + [a, b, ...counts].join(" | ") + " |");
  }
  lines.push("");
  const pilot = data("real/pilot/summary.json"),
    example = data("real/pilot/example.json").observations;
  lines.push(
    "## Autonomous 100 · pytest #8952",
    "",
    "| Model / Modèle | Offline historical test / Test historique local | Ticket example / Exemple du ticket | Runs with regressions / Essais avec régression |",
    "|---|---|---|---|",
  );
  for (const model of protocol.models) {
    const subset = pilot.filter((t) => t.model === model),
      other = example.filter((t) => t.model === model);
    assert.equal(subset.length, 3);
    assert.equal(other.length, 3);
    lines.push(
      "| " +
        [
          model,
          ratio(subset.filter((t) => t.status === "passed").length, 3),
          ratio(other.filter((t) => t.acceptedOne && t.rejectedTwo).length, 3),
          ratio(subset.filter((t) => t.regressions > 0).length, 3),
        ].join(" | ") +
        " |",
    );
  }
  lines.push(
    "",
    "The historical test requires assert_outcomes(warnings=…). The post hoc example checks assert_warnings(count=1) and rejection of an incorrect count. One ticket, 52 regression checks, modified offline installation. No official SWE-bench score.",
    "",
    "Le test historique exige assert_outcomes(warnings=…). Le contrôle ajouté ensuite vérifie assert_warnings(count=1) et le refus d’un décompte incorrect. Un seul ticket, 52 contrôles de non-régression et une installation adaptée au mode hors ligne. Aucun score officiel SWE-bench.",
    "",
  );
  return lines.join("\n");
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const result = build();
  if (process.argv.includes("--write")) fs.writeFileSync(path("REPORT.md"), result);
  assert.equal(read("REPORT.md"), result);
  process.stdout.write(result);
}
