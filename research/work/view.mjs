const $ = (id) => document.getElementById(id);
let stored;
try {
  stored = localStorage.getItem("parity-lang");
} catch {}
let lang = [new URL(location.href).searchParams.get("lang"), stored, navigator.language.slice(0, 2), "en"].find(
  (v) => v === "en" || v === "fr",
);
const t = (fr, en) => (lang === "fr" ? fr : en);
const show = (value) => (typeof value === "string" ? value : JSON.stringify(value, null, 2));
const safe = (value) =>
  String(show(value) ?? "").replace(
    /[<>"'&]/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
  );
let report,
  failed = false;
function testTile(key, label) {
  const a = report.before[key],
    b = report.after[key];
  const failedNames = [
    [a, t("Avant", "Before")],
    [b, t("Après", "After")],
  ]
    .map(([s, name]) =>
      s.failed.length
        ? "<b>" + name + '</b><ul lang="en">' + s.failed.map((item) => "<li>" + safe(item) + "</li>").join("") + "</ul>"
        : "",
    )
    .join("");
  return (
    '<section class="stat"><h2>' +
    label +
    '</h2><div class="numbers"><small>' +
    a.passed +
    " / " +
    a.total +
    '</small> → <strong class="' +
    (b.passed === b.total ? "good" : "bad") +
    '">' +
    b.passed +
    " / " +
    b.total +
    '</strong></div><meter min="0" max="' +
    b.total +
    '" value="' +
    b.passed +
    '" aria-label="' +
    label +
    '"></meter>' +
    (failedNames
      ? "<details><summary>" + t("Tests en échec", "Failed tests") + "</summary>" + failedNames + "</details>"
      : "") +
    "</section>"
  );
}
function code(diff) {
  if (!diff) return '<p class="pad">' + t("Aucune modification.", "No changes.") + "</p>";
  return (
    '<pre class="diff">' +
    diff
      .split("\n")
      .map((line) => {
        const cls = /^(---|\+\+\+|@@)/.test(line)
          ? "hunk"
          : line.startsWith("+")
            ? "plus"
            : line.startsWith("-")
              ? "minus"
              : "";
        return '<span class="' + cls + '">' + (safe(line) || " ") + "</span>";
      })
      .join("") +
    "</pre>"
  );
}
function render() {
  document.documentElement.lang = lang;
  $("lang").value = lang;
  $("lang").ariaLabel = t("Langue", "Language");
  $("current").textContent = t("Correction autonome", "Autonomous repair");
  document.title = "Agent Parity · " + $("current").textContent;
  for (const a of document.querySelectorAll("header a,nav a")) {
    const url = new URL(a.href);
    url.searchParams.set("lang", lang);
    a.href = url.href;
  }
  try {
    localStorage.setItem("parity-lang", lang);
  } catch {}
  if (!report) {
    $("status").innerHTML = failed
      ? "<p>" +
        t("Le rapport est indisponible.", "Report unavailable.") +
        '</p><button id="retry">' +
        t("Réessayer", "Retry") +
        "</button>"
      : t("Chargement du rapport…", "Loading report…");
    if (failed) $("retry").onclick = load;
    return;
  }
  $("status").textContent = "";
  const open = Array.from(document.querySelectorAll("details"), (d) => d.open);
  const ok = report.status === "passed";
  const tests = [
    testTile("acceptance", t("Correction du bug", "Bug fix")),
    testTile("regression", t("Non-régression", "Regression")),
    testTile("upstream", t("Tests du dépôt", "Repository tests")),
  ];
  const actions = report.actions
    .map(
      ({ action, result }, i) =>
        '<details class="line action"><summary><small>' +
        String(i + 1).padStart(2, "0") +
        "</small>" +
        safe(action) +
        "</summary><pre>" +
        safe(result) +
        "</pre></details>",
    )
    .join("");
  const labels = {
    read: t("Lecture du code", "Source read"),
    edited: t("Modification produite", "Source changed"),
    scope: t("Périmètre respecté", "Scope respected"),
    tested: t("Tests lancés", "Tests run"),
    publicGreen: t("Tests publics réussis", "Public tests passed"),
    submitted: t("Correctif soumis", "Patch submitted"),
    acceptance: t("Correction du bug", "Acceptance tests passed"),
    regression: t("Non-régression", "Regression tests passed"),
    upstream: t("Tests du dépôt", "Repository tests passed"),
  };
  const checks = Object.entries(report.checks)
    .map(
      ([name, value]) =>
        '<div class="line check"><span>' +
        safe(labels[name] ?? name) +
        '</span><strong class="' +
        (value ? "good" : "bad") +
        '">' +
        (value ? t("✓ Oui", "✓ Yes") : t("× Non", "× No")) +
        "</strong></div>",
    )
    .join("");
  const hash = safe(report.commit.slice(0, 10));
  const ref =
    /^[0-9a-f]{40}$/i.test(report.commit) && report.repo === "lukeed/clsx"
      ? '<a href="https://github.com/lukeed/clsx/tree/' + report.commit + '">' + hash + " ↗</a>"
      : hash;
  $("view").innerHTML =
    '<div class="row heading"><h1>' +
    t("Ignorer les fonctions dans les listes de classes CSS", "Ignore functions in CSS class lists") +
    '</h1><span class="pill ' +
    (ok ? "good" : "bad") +
    '">' +
    (ok ? t("✓ Correction validée", "✓ Repair passed") : t("× Échec de la validation", "× Validation failed")) +
    "</span></div>" +
    '<div class="meta"><span>' +
    safe(report.repo) +
    " · " +
    ref +
    "</span><span>" +
    safe(report.model === "Qwen" ? "Qwen2.5-Coder 3B" : report.model) +
    "</span></div>" +
    "<p>" +
    t(
      "Les fonctions, même dans des tableaux imbriqués, ne doivent pas apparaître dans les classes CSS. Les chaînes, nombres et clés conditionnelles doivent continuer à fonctionner.",
      "Functions must stay out of CSS class names, including in nested arrays. Strings, numbers and conditional class keys must keep working.",
    ) +
    "</p>" +
    "<p>" +
    t(
      "Essai 5 sur 6. Les quatre premiers essais ont échoué. Avec des commandes guidées et une température de 0,75, les deux derniers ont produit le même correctif.",
      "Trial 5 of 6. The first four attempts failed. With guided commands and temperature 0.75, the last two produced the same patch.",
    ) +
    ' <a href="https://github.com/ramivzn06/agent-parity/tree/main/public-arena/research/work">' +
    t("Méthode et essais", "Methods and trials") +
    "</a></p>" +
    "<details><summary>" +
    t("Ticket et consignes transmis au modèle", "Ticket and instructions sent to the model") +
    '</summary><pre lang="en">' +
    safe(report.ticket) +
    "\n\n" +
    safe(report.instructions) +
    "</pre></details>" +
    '<div class="box stats">' +
    tests.join("") +
    "</div>" +
    '<div class="grid"><section><h2>' +
    t("Modification proposée", "Proposed change") +
    '</h2><div class="box">' +
    code(report.diff) +
    "</div><h2>" +
    t("Actions du modèle", "Model actions") +
    " · " +
    report.actions.length +
    '</h2><div class="box">' +
    (actions || '<p class="pad">' + t("Aucune action.", "No actions.") + "</p>") +
    "</div></section>" +
    "<section><h2>" +
    t("Respect des consignes", "Instruction checks") +
    '</h2><div class="box">' +
    checks +
    "</div>" +
    "<h2>" +
    t("Cadre de l’essai", "Scope") +
    '</h2><p class="scope">' +
    t(
      "Le modèle peut lire des fichiers, modifier une ligne de condition dans src/index.js, lancer les tests publics et soumettre son correctif. Il ne dispose pas d’un terminal.",
      "The model can read files, edit one conditional line in src/index.js, run public tests and submit its patch. It has no shell access.",
    ) +
    '</p><p class="scope">' +
    t(
      "Les résultats portent sur ce ticket et les cas testés. D’autres régressions restent possibles.",
      "These results cover one ticket and the tested cases. Other regressions remain possible.",
    ) +
    "</p>" +
    '<div class="actions"><a href="./report.json" download>' +
    t("Rapport JSON ↓", "JSON report ↓") +
    '</a><a href="./change.patch" download>Patch ↓</a><a href="./verify.mjs" download>' +
    t("Script de vérification ↓", "Verification script ↓") +
    "</a></div></section></div>";
  document.querySelectorAll("details").forEach((d, i) => (d.open = !!open[i]));
}
async function load() {
  failed = false;
  render();
  try {
    const res = await fetch("./report.json", { cache: "no-store" });
    if (!res.ok) throw Error();
    const data = await res.json();
    for (const group of [data.before, data.after])
      for (const key of ["acceptance", "regression", "upstream"]) {
        const s = group[key];
        if (
          !Number.isInteger(s.passed) ||
          !Number.isInteger(s.total) ||
          s.total < 1 ||
          s.passed < 0 ||
          s.passed > s.total ||
          !Array.isArray(s.failed)
        )
          throw Error();
      }
    if (
      !["passed", "failed"].includes(data.status) ||
      !Array.isArray(data.actions) ||
      !Object.values(data.checks).every((v) => typeof v === "boolean")
    )
      throw Error();
    report = data;
    render();
  } catch {
    report = undefined;
    failed = true;
    render();
  }
}
$("lang").onchange = () => {
  lang = $("lang").value;
  const url = new URL(location.href);
  url.searchParams.set("lang", lang);
  history.replaceState(null, "", url);
  render();
};
load();
