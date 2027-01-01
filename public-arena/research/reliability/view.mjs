const $ = (id) => document.getElementById(id);
const url = new URL(location.href);
let stored;
try {
  stored = localStorage.getItem("parity-lang");
} catch {}
let lang = [url.searchParams.get("lang"), stored, navigator.language.slice(0, 2), "en"].find((x) =>
  ["fr", "en"].includes(x),
);
const t = (fr, en) => (lang === "fr" ? fr : en);
const esc = (v) => String(v).replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";");
const complete = (r) => r.status !== "unavailable";
const passed = (r) => r.status === "passed";
const times = [1, 2, 3];
let rows,
  models,
  level = 0,
  ticket;
const rate = (a, b) => (b ? (a / b).toLocaleString(lang, { style: "percent", maximumFractionDigits: 1 }) : "—");
function validate(data) {
  if (!Array.isArray(data)) throw Error();
  const ids = new Map(),
    seen = new Set();
  for (const r of data) {
    if (
      typeof r?.model !== "string" ||
      !r.model ||
      typeof r.ticket !== "string" ||
      !r.ticket ||
      ![1, 2, 3, 4, 5].includes(r.level) ||
      !times.includes(r.repeat) ||
      !["passed", "failed", "unavailable"].includes(r.status) ||
      (complete(r) &&
        !(r.valid === false && r.status === "failed" && r.regressions === null) &&
        (!Number.isInteger(r.regressions) || r.regressions < 0))
    )
      throw Error();
    const key = JSON.stringify([r.model, r.ticket, r.repeat]);
    if (seen.has(key) || (ids.has(r.ticket) && ids.get(r.ticket) !== r.level)) throw Error();
    seen.add(key);
    ids.set(r.ticket, r.level);
  }
  for (const n of [1, 2, 3, 4, 5]) if ([...ids.values()].filter((x) => x === n).length > 20) throw Error();
  return data;
}
function metric(label, a, b) {
  return (
    '<div class="metric"><dt>' + label + "</dt><dd>" + rate(a, b) + "<small>" + a + " / " + b + "</small></dd></div>"
  );
}
function card(model, subset) {
  const runs = subset.filter((r) => r.model === model && complete(r));
  const n = runs.length,
    capacity = level ? 60 : 300;
  const wins = runs.filter(passed).length;
  const counts = new Map();
  for (const r of runs) {
    const list = counts.get(r.ticket) ?? [];
    list.push(r.status);
    counts.set(r.ticket, list);
  }
  const groups = [...counts.values()].filter((g) => g.length === 3);
  const stable = groups.filter((g) => new Set(g).size === 1).length;
  const solid = groups.filter((g) => g.every((s) => s === "passed")).length;
  return (
    "<article><h3>" +
    esc(model) +
    '</h3><strong class="rate">' +
    rate(wins, n) +
    "</strong><span>" +
    wins +
    " / " +
    n +
    " " +
    t("essais réussis", "runs passed") +
    "</span>" +
    (n
      ? '<meter aria-label="' + t("Réussite", "Pass rate") + '" min="0" max="' + n + '" value="' + wins + '"></meter>'
      : "<br>") +
    "<small>" +
    t("Couverture", "Coverage") +
    " · " +
    n +
    " / " +
    capacity +
    "</small><dl>" +
    metric(
      t("Essais avec régression", "Runs with regressions"),
      runs.filter((r) => r.regressions > 0).length,
      runs.filter((r) => r.regressions !== null).length,
    ) +
    metric(t("Verdict stable", "Stable verdict"), stable, groups.length) +
    metric(t("Trois réussites sur trois", "All three runs passed"), solid, groups.length) +
    "</dl></article>"
  );
}
function showRuns() {
  $("runs").innerHTML = models
    .map((model) => {
      const selected = rows.filter((r) => r.model === model && r.ticket === ticket);
      return (
        "<article><h3>" +
        esc(model) +
        "</h3>" +
        times
          .map((i) => {
            const r = selected.find((x) => x.repeat === i);
            const name = t("Essai ", "Run ") + i;
            const safe = typeof r?.proof === "string" && /^(?:\.\/)?reports\/[\w.-]+\.json$/.test(r.proof);
            const proof = safe
              ? '<a href="' +
                esc(r.proof) +
                '" aria-label="' +
                esc(model + " · " + ticket + " · " + name) +
                '">' +
                name +
                " ↗</a>"
              : name;
            const status =
              !r || !complete(r)
                ? '<span class="muted">' + t("Indisponible", "Unavailable") + "</span>"
                : passed(r)
                  ? '<strong class="good">' + t("Réussi", "Passed") + "</strong>"
                  : '<strong class="bad">' +
                    (r.valid === false ? t("Réponse invalide", "Invalid response") : t("Échec", "Failed")) +
                    "</strong>";
            return '<div class="run">' + proof + status + "</div>";
          })
          .join("") +
        "</article>"
      );
    })
    .join("");
}
let pilot, stress, example;
function supplements() {
  const target = $("supplements");
  if (!rows) {
    target.hidden = true;
    return;
  }
  target.hidden = false;
  const list = Array.isArray(pilot) ? pilot : [];
  const evidence = list
    .map((item) => {
      const link =
        typeof item.proof === "string" && /^[\w./-]+\.json$/.test(item.proof) && !item.proof.includes("..")
          ? '<a href="./real/pilot/' + esc(item.proof) + '">' + t("Preuve", "Evidence") + " ↗</a>"
          : "—";
      const match = example?.observations?.find((r) => r.model === item.model && r.repeat === item.repeat);
      const alt = match ? (match.acceptedOne && match.rejectedTwo ? t("Réussi", "Passed") : t("Échec", "Failed")) : "—";
      const label =
        item.status === "passed"
          ? t("Réussi", "Passed")
          : item.status === "failed"
            ? t("Échec", "Failed")
            : t("Sans note", "Ungraded");
      return (
        "<li><span>" +
        esc(item.model) +
        " · " +
        esc(item.repeat) +
        "</span><strong>" +
        t("Test · ", "Test · ") +
        label +
        "<br>" +
        t("Exemple · ", "Example · ") +
        alt +
        "</strong><span>" +
        esc(item.files ?? "—") +
        t(" fichiers", " files") +
        " · " +
        esc(item.regressions ?? "—") +
        t(" régr.", " regr.") +
        "</span>" +
        link +
        "</li>"
      );
    })
    .join("");
  const scores = models
    .map((model) => {
      const item = stress?.[model];
      if (!Number.isInteger(item?.passed)) return "";
      return (
        "<li><span>" +
        esc(model) +
        "</span><strong>" +
        item.passed +
        " / 300</strong><span>" +
        esc(
          Object.entries(item.failed)
            .map(([domain, count]) => domain + " × " + count)
            .join(", ") || "—",
        ) +
        "</span></li>"
      );
    })
    .join("");
  target.innerHTML =
    "<h2>" +
    t("Cas limites supplémentaires", "Additional edge cases") +
    "</h2><p>" +
    t(
      "Les mêmes correctifs sont vérifiés sur deux nouvelles séries par ticket. Les colonnes indiquent les réussites et les familles en échec. Cette analyse exploratoire, ajoutée après le lancement, ne modifie pas les scores ci-dessus.",
      "The same patches face two new inputs per ticket. Rows show passes and failing families. This exploratory analysis was added after the study began and leaves primary scores unchanged.",
    ) +
    "</p><ul>" +
    (scores || t("Données indisponibles", "Data unavailable")) +
    '</ul><a href="./stress.json">' +
    t("Résultats détaillés", "Detailed results") +
    " ↗</a><h2>Autonomous 100 · pytest #8952</h2><p>" +
    t(
      "Les neuf correctifs satisfont le cas donné en exemple dans le ticket. Cinq passent aussi le test historique. Aucun ne provoque d’échec sur les 52 contrôles de non-régression. Les essais utilisent les dépendances locales de l’image Docker. Le script d’origine exigeait un accès réseau. Aucun score officiel SWE-bench. Le ticket suggérait assert_warnings(count=1), alors que le test impose assert_outcomes(warnings=…). Le contrôle complémentaire de l’exemple vérifie que le code accepte un avertissement et refuse un décompte erroné.",
      "All nine patches pass the example from the ticket. Five also pass the historical test. All preserve the 52 regression checks. Trials use the Docker image’s existing dependencies. The original script required network access. No official SWE-bench score. The ticket suggested assert_warnings(count=1), while the test requires assert_outcomes(warnings=…). The additional example check requires accepting one warning and rejecting an incorrect count.",
    ) +
    "</p><ul>" +
    (evidence || t("Données indisponibles", "Data unavailable")) +
    '</ul><a href="./real/pilot/example.json">' +
    t("Vérification complémentaire de l’exemple", "Additional example check") +
    ' ↗</a> · <a href="https://github.com/ramivzn06/agent-parity/tree/main/public-arena/research/reliability/real/pilot">' +
    t("Correctifs et protocole", "Patches and protocol") +
    " ↗</a>";
}

function show() {
  supplements();
  $("level").disabled = !rows?.length;
  $("explore").hidden = !rows?.length;
  if (!rows) {
    $("board").innerHTML =
      rows === null
        ? "<p>" +
          t("Résultats illisibles ou inaccessibles.", "Results invalid or unavailable.") +
          '</p><button id="retry">' +
          t("Réessayer", "Retry") +
          "</button>"
        : t("Chargement…", "Loading…");
    if ($("retry")) $("retry").onclick = load;
    return;
  }
  const subset = rows.filter((r) => !level || level === r.level);
  const tickets = [...new Set(subset.map((r) => r.ticket))].sort();
  $("explore").hidden = !tickets.length;
  $("board").innerHTML = models.length
    ? '<div class="cards">' + models.map((m) => card(m, subset)).join("") + "</div>"
    : t("Aucun essai publié.", "No published runs.");
  if (!tickets.includes(ticket)) ticket = subset.find((r) => r.status === "failed")?.ticket ?? tickets[0];
  $("ticket").innerHTML = tickets.map((id) => "<option>" + esc(id) + "</option>").join("");
  $("ticket").value = ticket ?? "";
  showRuns();
}
function render() {
  document.documentElement.lang = lang;
  $("lang").value = lang;
  $("lang").setAttribute("aria-label", t("Langue", "Language"));
  for (const a of document.querySelectorAll("nav a, header a")) {
    const dest = new URL(a.href);
    dest.searchParams.set("lang", lang);
    a.href = dest.href;
  }
  $("lead").textContent = t(
    "Chaque modèle propose deux fonctions JavaScript par ticket. Les tests vérifient la correction et détectent les régressions.",
    "Each model submits two JavaScript functions per ticket. Tests check the requested behavior and whether existing features still work.",
  );
  $("levelLabel").textContent = t("Difficulté", "Difficulty");
  $("level").innerHTML = [0, 1, 2, 3, 4, 5]
    .map(
      (i) =>
        '<option value="' +
        i +
        '">' +
        (i ? t("Niveau ", "Level ") + i : t("Tous les niveaux", "All levels")) +
        "</option>",
    )
    .join("");
  $("level").value = level;
  $("definition").textContent = t(
    "Chaque modèle dispose de trois essais par ticket. Les taux excluent les essais indisponibles. Une réponse invalide compte comme un échec et reste exclue du taux de régression. La stabilité mesure la part des tickets dont les trois verdicts sont identiques, y compris trois échecs. Seuls les tickets avec trois résultats comptent pour les deux derniers indicateurs.",
    "Each model gets three attempts per ticket. Rates exclude unavailable runs. Invalid submissions count as failures and are excluded from regression rates. A stable verdict means all three outcomes agree, including three failures. Only tickets with three results count toward the last two metrics.",
  );
  $("evidence").textContent = t("Résultats par ticket", "Ticket evidence");
  $("ticketLabel").textContent = "Ticket";
  $("proofNote").textContent = t(
    "Chaque lien ouvre les résultats de dix tickets. Recherchez le ticket choisi dans le fichier JSON.",
    "Each link opens results for ten tickets. Find the selected ticket by its ID in the JSON file.",
  );
  $("realTickets").textContent = t("Tickets réels JSON", "Real tickets JSON");
  $("scopeLabel").textContent = t("Périmètre du rapport", "Report scope");
  $("labs").textContent = t(
    "Native 100 regroupe 100 tickets synthétiques de 10 familles, répartis sur cinq niveaux. Les modèles OpenAI reçoivent dix tickets par lot dans une nouvelle session à chaque répétition. Les tests tournent dans Docker.",
    "Native 100 covers 100 synthetic tickets in 10 families across five levels. OpenAI models receive batches of ten tickets with a fresh session per repetition. Tests run in Docker.",
  );
  $("real").innerHTML =
    t(
      "Seul OpenAI a été mesuré. Les accès inclus à Anthropic, Google et xAI ne sont pas confirmés. Les tickets réels de ",
      "This sample excludes Anthropic, Google and xAI. Real tickets from ",
    ) +
    '<a href="https://github.com/ramivzn06/agent-parity/tree/main/public-arena/research/reliability/real">Autonomous 100 ↗</a>' +
    t(" sont traités séparément.", " are evaluated separately.");
  $("raw").textContent = t("Résultats JSON", "Results JSON");
  $("suite").textContent = t("Tickets et tests JSON", "Tickets and tests JSON");
  $("docs").textContent = t("Protocole et reproduction ↗", "Protocol and replay ↗");
  show();
}
async function load() {
  rows = undefined;
  show();
  try {
    const response = await fetch("./results.json", { cache: "no-store" });
    if (!response.ok) throw Error();
    const optional = async (path) => {
      try {
        const r = await fetch(path, { cache: "no-store" });
        return r.ok ? await r.json() : null;
      } catch {
        return null;
      }
    };
    [pilot, stress, example] = await Promise.all([
      optional("./real/pilot/summary.json"),
      optional("./stress.json"),
      optional("./real/pilot/example.json"),
    ]);
    rows = validate(await response.json());
    models = [...new Set(rows.map((r) => r.model))].sort();
  } catch {
    rows = null;
  }
  show();
}
$("level").onchange = (e) => {
  level = Number(e.target.value);
  show();
};
$("ticket").onchange = (e) => {
  ticket = e.target.value;
  showRuns();
};
$("lang").onchange = (e) => {
  lang = e.target.value;
  try {
    localStorage.setItem("parity-lang", lang);
  } catch {}
  url.searchParams.set("lang", lang);
  history.replaceState(null, "", url);
  render();
};
render();
load();
