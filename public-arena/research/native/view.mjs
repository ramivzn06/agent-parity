const $ = (id) => document.getElementById(id);
const url = new URL(location.href);
let stored;
try {
  stored = localStorage.getItem("parity-lang");
} catch {}
let lang = [url.searchParams.get("lang"), stored, navigator.language.slice(0, 2), "en"].find((l) =>
  ["fr", "en"].includes(l),
);
const t = (fr, en) => (lang === "fr" ? fr : en);
const models = ["gpt-6.3-astra", "gpt-6.2-astra", "gpt-6.2-sol"];
const tickets = ["clsx", "ms"];
const names = { clsx: "lukeed/clsx", ms: "vercel/ms" };
let data;
function valid(rows) {
  if (!Array.isArray(rows)) return false;
  const seen = new Set();
  for (const r of rows) {
    if (
      !models.includes(r?.model) ||
      !tickets.includes(r.ticket) ||
      ![1, 2, 3].includes(r.repeat) ||
      !["unavailable", "passed", "failed"].includes(r.status)
    )
      return false;
    const key = [r.model, r.ticket, r.repeat].join("/");
    if (seen.has(key)) return false;
    seen.add(key);
  }
  return true;
}
function run(r, i, model, repo) {
  const state = r?.status ?? "unavailable";
  const status = { passed: t("Réussi", "Passed"), failed: t("Échec", "Failed"), unavailable: t("Manquant", "Missing") }[
    state
  ];
  const ms = r?.durationMs;
  const time =
    Number.isFinite(ms) && ms >= 0 && state !== "unavailable"
      ? (ms / 1000).toLocaleString(lang, { maximumFractionDigits: 2 }) + " s"
      : "—";
  const label = t("Essai ", "Run ") + (i + 1);
  const path = r?.proof;
  const evidence =
    typeof path === "string" && /^(?:\.\/)?reports\/[A-Za-z0-9._-]+\.json$/.test(path)
      ? '<a aria-label="' + model + " · " + repo + " · " + label + ' JSON" href="' + path + '">' + label + " ↗</a>"
      : "<span>" + label + "</span>";
  return (
    '<div class="run">' +
    evidence +
    '<strong class="' +
    state +
    '">' +
    status +
    "</strong><span>" +
    time +
    "</span></div>"
  );
}
function group(model, task) {
  const rows = [1, 2, 3].map((n) => data.find((r) => r.model === model && r.ticket === task && r.repeat === n));
  const graded = rows.filter((r) => r && r.status !== "unavailable").length;
  const passed = rows.filter((r) => r?.status === "passed").length;
  return (
    "<section><h4>" +
    names[task] +
    "<span>" +
    (graded ? passed + " / " + graded + t(" validés", " passed") : t("Sans note", "Ungraded")) +
    "</span></h4>" +
    rows.map((r, i) => run(r, i, model, task)).join("") +
    "</section>"
  );
}
function render() {
  document.documentElement.lang = lang;
  $("lang").value = lang;
  $("lang").setAttribute("aria-label", t("Langue", "Language"));
  document.querySelectorAll("nav a,header a").forEach((a) => {
    const dest = new URL(a.href);
    dest.searchParams.set("lang", lang);
    a.href = dest.href;
  });
  document.title = "Agent Parity · " + t("Étude GPT", "GPT study");
  $("title").textContent = t("Trois modèles GPT sur deux tickets", "Three GPT models on two tickets");
  $("ticket").textContent = t(
    "Chaque modèle doit empêcher les fonctions de se glisser dans les classes CSS de clsx et corriger la lecture des durées décimales négatives dans ms.",
    "Each model must keep functions out of CSS class names in clsx and fix parsing of negative decimal durations in ms.",
  );
  $("context").innerHTML = t(
    "<span>Codex · abonnement ChatGPT</span><strong>0 € de frais supplémentaires</strong>",
    "<span>Codex · ChatGPT subscription</span><strong>€0 additional spend</strong>",
  );
  $("outcome").textContent = t("Résultats par ticket", "Results by ticket");
  $("raw").textContent = t("Données JSON", "JSON data");
  $("limits").textContent = t(
    "Chaque ticket prévoit trois essais. Seuls les essais terminés entrent dans le calcul. Cliquez sur un essai pour consulter sa preuve JSON. Ces corrections ciblées ne suffisent pas à classer les modèles sur l’ensemble du développement logiciel.",
    "Three runs are planned per ticket. Only completed runs count towards the total. Select a run to inspect its JSON evidence. These narrow fixes cannot establish a general software engineering ranking.",
  );
  $("docs").innerHTML =
    '<a href="https://github.com/ramivzn06/agent-parity/tree/main/public-arena/research/native">' +
    t("Protocole et reproduction", "Protocol and reproduction") +
    " ↗</a>";
  if (data === undefined) {
    $("board").textContent = t("Chargement…", "Loading…");
    return;
  }
  if (data === null) {
    $("board").innerHTML =
      "<p>" +
      t("Impossible de lire les résultats.", "Unable to load results.") +
      '</p><button id="retry">' +
      t("Réessayer", "Retry") +
      "</button>";
    $("retry").onclick = load;
    return;
  }
  $("board").innerHTML =
    '<div class="grid">' +
    models
      .map((m) => "<article><h3>" + m + "</h3>" + tickets.map((task) => group(m, task)).join("") + "</article>")
      .join("") +
    "</div>";
}
async function load() {
  data = undefined;
  render();
  try {
    const response = await fetch("./results.json", { cache: "no-store" });
    if (!response.ok) throw Error();
    const rows = await response.json();
    data = valid(rows) ? rows : null;
  } catch {
    data = null;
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
