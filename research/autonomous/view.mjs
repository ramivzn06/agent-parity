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
const esc = (v) => String(v).replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";");
const href = (raw, label) => {
  if (!raw) return "";
  const u = new URL(raw, location.href);
  return u.origin === location.origin || u.origin === "https://github.com"
    ? '<a href="' + esc(u.href) + '">' + esc(label) + "</a>"
    : "";
};
const data = {},
  paths = { catalog: "./catalog/tickets.json", runs: "./results.json" };
let query = "",
  page = 0;
function card(r) {
  const ok = r.status === "passed";
  const metric = (title, val) => "<div><dt>" + title + "</dt><dd>" + val + "</dd></div>";
  const verdict = ok ? t("Réussi", "Passed") : t("Échec", "Failed");
  return (
    '<article><div class="row"><h3>' +
    esc(r.model) +
    '</h3><span class="' +
    (ok ? "good" : "bad") +
    '">' +
    verdict +
    "</span></div><dl>" +
    metric(
      t("Tests du ticket", "Ticket tests"),
      esc(r.acceptance) +
        ' / 12<progress aria-label="' +
        t("Tests réussis", "Passed tests") +
        '" max="12" value="' +
        esc(r.acceptance) +
        '"></progress>',
    ) +
    metric(
      t("Régressions", "Regressions"),
      r.files.includes("src/index.js")
        ? esc(r.regressions) + " / 63"
        : "<small>" + t("Source inchangée", "Source unchanged") + "</small>",
    ) +
    metric(t("Durée", "Runtime"), (r.durationMs / 1000).toLocaleString(lang, { maximumFractionDigits: 2 }) + " s") +
    metric(
      t("Coût local", "Local cost"),
      r.costUsd == null ? "<small>" + t("Non mesuré", "Unmeasured") + "</small>" : esc(r.costUsd) + " USD",
    ) +
    "</dl><details><summary>" +
    t("Étapes et fichiers", "Steps and files") +
    "</summary><dl>" +
    (typeof r.validCase === "boolean"
      ? metric(t("Test de régression valide", "Valid regression test"), r.validCase ? t("Oui", "Yes") : t("Non", "No"))
      : "") +
    (typeof r.tested === "boolean"
      ? metric(t("Tests après modification", "Tests after edit"), r.tested ? t("Oui", "Yes") : t("Non", "No"))
      : "") +
    metric("Actions", esc(r.actions)) +
    metric(t("Commandes refusées", "Rejected commands"), esc(r.rejected)) +
    metric("Tokens", esc(r.tokens ?? "—")) +
    "</dl><p>" +
    t("Fichiers modifiés", "Files changed") +
    " · <code>" +
    esc(r.files.join(", ") || t("Aucun", "None")) +
    '</code></p></details><footer class="row"><strong>' +
    (r.submitted
      ? r.files.length
        ? t("Correctif soumis", "Patch submitted")
        : t("Envoi vide", "Empty submission")
      : t("Aucun envoi", "No submission")) +
    "</strong>" +
    href(r.trace, t("Voir la trace JSON", "Open JSON trace") + " ↗") +
    "</footer></article>"
  );
}
function runs() {
  const open = Array.from(document.querySelectorAll("article details"), (d) => d.open);
  $("runs").innerHTML =
    '<div class="row"><h2>' +
    t("Essais locaux", "Local runs") +
    " · lukeed/clsx</h2>" +
    href(paths.runs, t("Résultats JSON", "JSON results") + " ↓") +
    "</div><p><strong>A</strong> · " +
    t("Actions suggérées.", "Suggested actions.") +
    " <strong>B</strong> · " +
    t(
      "Étapes imposées jusqu’à TEST. Le modèle choisit la condition et le résultat attendu, puis décide de soumettre ou de réessayer.",
      "Required steps through TEST. The model chooses the condition and expected output, then decides whether to submit or retry.",
    ) +
    '</p><div class="grid">' +
    data.runs
      .slice()
      .sort((a, b) => a.model.localeCompare(b.model))
      .map(card)
      .join("") +
    '</div><p class="muted">' +
    t(
      "Chaque agent travaille sans intervention humaine avec des commandes guidées. Une régression correspond à un contrôle qui passait avant la modification et échoue ensuite. Un seul ticket ne suffit pas pour classer les modèles.",
      "Each agent works without human intervention using guided commands. A regression is a previously passing check that fails after the change. One task is insufficient to rank models.",
    ) +
    "</p>" +
    href(
      "https://github.com/ramivzn06/agent-parity/tree/main/public-arena/research/autonomous#readme",
      t("Méthode et reproduction", "Methods and replay") + " ↗",
    );
  document.querySelectorAll("article details").forEach((d, i) => (d.open = !!open[i]));
}
function list() {
  const all = data.catalog.filter((r) =>
    (r.title + " " + r.repo + " " + r.instance_id + " " + r.base_commit + " " + (r.issue_url || ""))
      .toLowerCase()
      .includes(query.trim().toLowerCase()),
  );
  const start = page * 10;
  $("count").textContent = all.length
    ? start + 1 + "–" + Math.min(start + 10, all.length) + " / " + all.length
    : t(
        "Aucun résultat. Effacez la recherche ou essayez un autre dépôt.",
        "No results. Clear the search or try another repository.",
      );
  $("prev").disabled = !page;
  $("next").disabled = start + 10 >= all.length;
  const fix = t("Tests à corriger", "Failing tests"),
    keep = t("Tests à préserver", "Passing tests");
  $("list").hidden = !all.length;
  $("list").innerHTML =
    '<div class="line"><span>' +
    t("Dépôt", "Repository") +
    "</span><span>Commit</span><span>" +
    fix +
    "</span><span>" +
    keep +
    "</span><span>GitHub</span></div>" +
    all
      .slice(start, start + 10)
      .map(
        (r) =>
          '<div class="line"><span><strong>' +
          esc(r.repo) +
          '</strong><br><small lang="en">' +
          esc(r.title) +
          "</small></span><span>" +
          href("https://github.com/" + r.repo + "/commit/" + r.base_commit, r.base_commit.slice(0, 7)) +
          '</span><span><small class="mobile">' +
          fix +
          " · </small>" +
          esc(r.fail_to_pass) +
          '</span><span><small class="mobile">' +
          keep +
          " · </small>" +
          esc(r.pass_to_pass) +
          "</span><span>" +
          (r.issue_url ? href(r.issue_url, "Issue #" + r.issue_url.split("/").pop()) + " · " : "") +
          href(r.pr_url, "PR #" + r.pr_url.split("/").pop()) +
          "</span></div>",
      )
      .join("");
}
function catalog() {
  const rows = data.catalog;
  const label = t("Dépôt, titre, numéro ou commit", "Search repository, title, number or commit");
  $("catalog").innerHTML =
    '<div class="row"><h2>SWE-bench Lite</h2><span class="chip">' +
    t("Aucun score officiel", "No official scores") +
    "</span></div><p>" +
    rows.length +
    " tickets · " +
    new Set(rows.map((r) => r.repo)).size +
    t(
      " dépôts. Les nombres de tests proviennent du jeu de données.",
      " repositories. Test counts come from the dataset.",
    ) +
    " " +
    t(
      "Sur psf/requests #2317, seul Qwen 3B a soumis un patch. Il remplace builtin_str par son alias str. Les mêmes tests échouent avec et sans correctif dans Docker hors ligne. ",
      "On psf/requests #2317, only Qwen 3B submitted a patch. It replaces builtin_str with its alias str. The same tests failed with and without the patch in offline Docker. ",
    ) +
    ["0.5B", "1.5B", "3B"]
      .map((size, i) => href("./evidence/requests" + i + "/report.json", size + " JSON"))
      .join(" · ") +
    " · " +
    href("./fleet/requests.json", t("Preuve Docker", "Docker evidence")) +
    " · " +
    href(paths.catalog, t("Catalogue JSON", "JSON catalog") + " ↓") +
    '</p><div class="row"><input id="q" type="search" aria-label="' +
    label +
    '" placeholder="' +
    label +
    '"><button id="clear">' +
    t("Effacer", "Clear") +
    '</button><div id="count" role="status"></div></div><div id="list" class="box"></div><div class="row"><button id="prev">' +
    t("Précédent", "Previous") +
    '</button><button id="next">' +
    t("Suivant", "Next") +
    "</button></div>";
  $("q").value = query;
  $("q").oninput = () => {
    query = $("q").value;
    page = 0;
    list();
  };
  $("clear").onclick = () => {
    $("q").value = "";
    $("q").oninput();
    $("q").focus();
  };
  $("prev").onclick = () => {
    page--;
    list();
  };
  $("next").onclick = () => {
    page++;
    list();
  };
  list();
}
function render(key) {
  const section = $(key);
  section.setAttribute("aria-busy", String(data[key] === undefined));
  if (data[key] === undefined) {
    section.textContent = t("Chargement…", "Loading…");
    return;
  }
  if (data[key] === null) {
    section.innerHTML =
      '<p role="alert">' +
      (key === "runs"
        ? t("Résultats indisponibles.", "Results unavailable.")
        : t("Catalogue indisponible.", "Catalog unavailable.")) +
      "</p><button>" +
      t("Réessayer", "Retry") +
      "</button>";
    section.querySelector("button").onclick = () => load(key);
    return;
  }
  if (key === "runs") runs();
  else catalog();
}
async function load(key) {
  data[key] = undefined;
  render(key);
  try {
    const res = await fetch(paths[key], { cache: "no-store" });
    if (!res.ok) throw Error();
    data[key] = await res.json();
    if (!Array.isArray(data[key]) || !data[key].length) throw Error();
    render(key);
  } catch {
    data[key] = null;
    render(key);
  }
}
function locale() {
  document.documentElement.lang = lang;
  $("lang").value = lang;
  $("lang").setAttribute("aria-label", t("Langue", "Language"));
  document.querySelectorAll("header a,nav a").forEach((a) => {
    const target = new URL(a.href);
    target.searchParams.set("lang", lang);
    a.href = target.href;
  });
  $("intro").textContent = t(
    "Chaque agent doit empêcher les fonctions d’apparaître dans les classes CSS de clsx et ajouter un test qui reproduit le bug. Deux fichiers sont à modifier dans un espace isolé.",
    "Each agent must keep functions out of clsx CSS class names and add a test that reproduces the bug. The task requires changes to two files in an isolated workspace.",
  );
  for (const key of Object.keys(paths)) render(key);
}
$("lang").onchange = () => {
  lang = $("lang").value;
  try {
    localStorage.setItem("parity-lang", lang);
  } catch {}
  url.searchParams.set("lang", lang);
  history.replaceState(null, "", url);
  locale();
};
locale();
Object.keys(paths).forEach(load);
