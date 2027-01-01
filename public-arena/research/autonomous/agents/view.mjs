const $ = (id) => document.getElementById(id);
let stored;
try {
  stored = localStorage.getItem("parity-lang");
} catch {}
const url = new URL(location.href);
let lang = [url.searchParams.get("lang"), stored, navigator.language.slice(0, 2), "en"].find((x) =>
  ["fr", "en"].includes(x),
);
const t = (fr, en) => (lang === "fr" ? fr : en);
const esc = (x) => String(x).replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";");
const root = "https://github.com/ramivzn06/agent-parity/tree/main/public-arena/research/autonomous/";
const doc = (path, label) => '<a href="' + root + path + '">' + label + " ↗</a>";
const rankable = (r) => r.edited && r.status !== "unavailable";
function compare(a, b) {
  return (
    Number(rankable(b)) - Number(rankable(a)) ||
    Number(b.status === "passed") - Number(a.status === "passed") ||
    b.acceptance - a.acceptance ||
    a.regressions - b.regressions
  );
}
function valid(r) {
  return (
    typeof r?.agent === "string" &&
    ["passed", "failed", "unavailable"].includes(r.status) &&
    typeof r.edited === "boolean" &&
    (r.status !== "passed" || r.edited) &&
    (!rankable(r) ||
      [
        [r.acceptance, 12],
        [r.regressions, 63],
      ].every(([v, max]) => Number.isInteger(v) && v >= 0 && v <= max))
  );
}
let results;
function table() {
  const headers = [
    t("Rang", "Rank"),
    "Agent",
    t("Verdict", "Outcome"),
    t("Tests réussis", "Tests passed"),
    t("Régressions", "Regressions"),
    t("Durée", "Time"),
    t("Preuves", "Evidence"),
  ];
  const reasons = {
    no_patch: t("Aucun correctif", "No patch"),
    connection: t("Connexion indisponible", "Connection unavailable"),
    rejected: t("Modification refusée", "Edit rejected"),
    tests_failed: t("Tests en échec", "Tests failed"),
    passed: "",
  };
  const labels = {
    passed: t("Réussi", "Passed"),
    failed: t("Échec", "Failed"),
    unavailable: t("Indisponible", "Unavailable"),
  };
  let rank;
  const rows = results.map((r, i) => {
    if (!i || compare(results[i - 1], r)) rank = i + 1;
    const proof =
      typeof r.proof === "string" &&
      /^(?:\.\/)?[\w/.-]+\.json$/.test(r.proof) &&
      !r.proof.includes("..") &&
      !r.proof.startsWith("/")
        ? '<a href="' +
          esc(r.proof) +
          '" aria-label="' +
          esc(r.agent) +
          ' · JSON">' +
          t("Rapport", "Report") +
          " ↗</a>"
        : "—";
    const reason = Object.hasOwn(reasons, r.reason) ? reasons[r.reason] : "";
    const ms =
      Number.isFinite(r.durationMs) && r.durationMs > 0
        ? (r.durationMs / 1000).toLocaleString(lang, { maximumFractionDigits: 2 }) + " s"
        : "—";
    const fields = [
      rankable(r) ? rank : "—",
      "<strong>" +
        esc(r.agent) +
        "</strong><small>" +
        esc([r.version, r.model].filter(Boolean).join(" · ")) +
        "</small>",
      '<span class="badge ' +
        r.status +
        '">' +
        labels[r.status] +
        "</span>" +
        (reason ? "<small>" + reason + "</small>" : ""),
      rankable(r)
        ? r.acceptance +
          ' / 12<progress aria-label="' +
          headers[3] +
          '" value="' +
          r.acceptance +
          '" max="12"></progress>'
        : "—",
      rankable(r) ? r.regressions + " / 63" : "—",
      r.status === "unavailable" ? "—" : ms,
      proof,
    ];
    return (
      "<tr>" +
      fields
        .map(
          (s, k) =>
            "<td>" +
            ([0, 3, 4, 5].includes(k) ? '<span aria-hidden="true" class="cell-label">' + headers[k] + " </span>" : "") +
            s +
            "</td>",
        )
        .join("") +
      "</tr>"
    );
  });
  return (
    '<div class="box"><table aria-labelledby="outcome"><thead><tr>' +
    headers.map((s) => '<th scope="col">' + s + "</th>").join("") +
    "</tr></thead><tbody>" +
    rows.join("") +
    "</tbody></table></div>"
  );
}
function render() {
  document.documentElement.lang = lang;
  $("lang").value = lang;
  $("lang").setAttribute("aria-label", t("Langue", "Language"));
  document.querySelectorAll("header a,nav a").forEach((a) => {
    const u = new URL(a.href);
    u.searchParams.set("lang", lang);
    a.href = u.href;
  });
  $("current").textContent = t("Classement", "Leaderboard");
  $("title").textContent = t("Classement des agents sur clsx", "Agent leaderboard for clsx");
  document.title = "Agent Parity · " + $("title").textContent;
  $("ticket").textContent = t(
    "Empêcher les fonctions d’apparaître dans les classes CSS, même dans un tableau imbriqué. Les outils en ligne de commande utilisent le même modèle Qwen en local. Ils reçoivent le code source et peuvent proposer de modifier une seule condition.",
    "Keep functions out of CSS class names, including in nested arrays. The command-line tools use the same local Qwen model. Each receives the source and can propose a change to one condition.",
  );
  $("context").innerHTML =
    "<code>src/index.js</code><span>" +
    t("Un essai classé et un pilote par agent", "One scored run and one pilot per agent") +
    "</span>" +
    '<a href="./ticket.txt">' +
    t("Consigne originale", "Original prompt") +
    "</a>" +
    doc("agents", t("Protocole", "Protocol"));
  $("outcome").textContent = t("Résultats du ticket", "Ticket results");
  $("raw").textContent = t("Données JSON", "JSON data");
  $("limits").textContent = t(
    "Seuls les correctifs évalués sont classés. La réussite prime, puis le nombre de tests réussis sur 12 et enfin le moins de régressions sur 63 contrôles. Les ex æquo partagent le même rang. Les coûts sont inconnus. Ce ticket unique ne mesure pas l’autonomie sur un projet complet.",
    "Only graded patches receive a rank. A passing result comes first, then more tests passed out of 12, then fewer regressions across 63 checks. Ties share a rank. Costs are unknown. This single ticket cannot measure autonomy across an entire project.",
  );
  $("docs").innerHTML =
    doc("private", t("Évaluer un dépôt privé", "Evaluate a private repository")) +
    doc("fleet", t("Exécuter des tickets avec Docker", "Run tickets with Docker"));
  const board = $("board");
  if (results === undefined) {
    board.textContent = t("Chargement…", "Loading…");
    return;
  }
  if (!results) {
    board.innerHTML =
      '<p role="alert">' +
      t(
        "Impossible de charger les résultats. Vérifiez la connexion.",
        "Could not load results. Check your connection.",
      ) +
      '</p><button id="retry">' +
      t("Réessayer", "Retry") +
      "</button>";
    $("retry").onclick = load;
    return;
  }
  board.innerHTML = table();
}
async function load() {
  results = undefined;
  render();
  try {
    const response = await fetch("./results.json", { cache: "no-store" });
    if (!response.ok) throw Error();
    const rows = await response.json();
    if (!Array.isArray(rows) || !rows.length || !rows.every(valid)) throw Error();
    results = rows.sort(compare);
  } catch {
    results = null;
  }
  render();
}
$("lang").onchange = (e) => {
  lang = e.target.value;
  try {
    localStorage.setItem("parity-lang", lang);
  } catch {}
  url.searchParams.set("lang", lang);
  history.replaceState(null, "", url);
  render();
};
load();
