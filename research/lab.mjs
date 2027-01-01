import { score, variants, splitTasks, compare } from "./sdk.mjs";
const $ = (id) => document.getElementById(id);
const esc = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
  );
const url = new URL(location.href);
let stored;
try {
  stored = localStorage.getItem("parity-lang");
} catch {}
let lang = [url.searchParams.get("lang"), stored, navigator.language.slice(0, 2), "en"].find((x) =>
  ["fr", "en"].includes(x),
);
const t = (fr, en) => (lang === "fr" ? fr : en);
const labels = { api: "API", python: "Python", sql: "SQL", react: "React", tests: "Tests", typescript: "TypeScript" };
const sizes = ["0.5B", "1.5B"];
const pages = ["dev1000", "repos", "optimize", "api"];
const link = (href, label) => '<a href="' + href + '">' + label + " ↗</a>";
const table = (cols, rows) =>
  '<div class="box"><table><thead><tr>' +
  cols.map((c) => "<th>" + c + "</th>").join("") +
  "</tr></thead><tbody>" +
  rows.map((r) => "<tr>" + r.map((v) => "<td>" + v + "</td>").join("") + "</tr>").join("") +
  "</tbody></table></div>";
const get = async (path) => {
  const res = await fetch(path);
  if (!res.ok) throw Error();
  return res.json();
};
let tasks,
  models,
  repo,
  measures,
  domain = "",
  offset = 0,
  localText,
  privateReport,
  error = "";
const ratio = (p, n) => "<b>" + p + " / " + n + '</b><br><meter min="0" max="' + n + '" value="' + p + '"></meter>';
const vname = (id) =>
  ({
    original: t("Originale", "Original"),
    checklist: t("Liste de contrôle", "Checklist"),
    contract: t("Critères", "Criteria"),
  })[id];
function home() {
  const result = models.map((m) => score(tasks, m.answers));
  return (
    "<h1>Dev1000</h1><p>" +
    link("./reliability/?lang=" + lang, t("Fiabilité · Native 100", "Reliability · Native 100")) +
    " · " +
    link("./native/?lang=" + lang, t("Étude GPT", "GPT study")) +
    " · " +
    link("./autonomous/?lang=" + lang, "Autonomous Arena") +
    " · " +
    link("./autonomous/agents/?lang=" + lang, t("Classement des CLI", "CLI leaderboard")) +
    " · " +
    link("./work/?lang=" + lang, t("Voir Qwen corriger un bug de clsx", "Watch Qwen fix a clsx bug")) +
    "</p><p>" +
    t(
      "Prédire la sortie de 1 000 extraits de code répartis en 50 familles. Chaque modèle reçoit les mêmes trois choix, sans seconde tentative.",
      "Predict the output of 1,000 code snippets across 50 families. Each model gets the same three options and one attempt.",
    ) +
    "</p>" +
    '<div class="actions">' +
    link("./dev1000/tasks.json", t("Jeu de données", "Dataset")) +
    link("./evidence/qwen.json", "Qwen 0.5B JSON") +
    link("./evidence/qwen15.json", "Qwen 1.5B JSON") +
    link("./evidence/manifest.json", t("Modèles", "Models")) +
    "</div>" +
    table(
      [t("Domaine", "Domain"), ...sizes.map((s) => "Qwen2.5-Coder " + s)],
      [
        ["<b>" + t("Ensemble", "Overall") + "</b>", ...result.map((x) => ratio(x.passed, x.total))],
        ...Object.entries(labels).map(([key, label]) => [
          label,
          ...result.map((x) => ratio(x.domains[key].passed, x.domains[key].total)),
        ]),
      ],
    ) +
    "<p>" +
    t(
      "Répondre toujours B donne 334/1 000. Ces exercices synthétiques mesurent la lecture de code. Les cas React portent sur la logique des composants, sans rendu du DOM.",
      "Always answering B scores 334/1,000. These synthetic questions test code reading. React tasks cover component logic without DOM rendering.",
    ) +
    "</p>" +
    '<div class="row"><h2>' +
    t("Explorer les réponses", "Explore answers") +
    '</h2><select aria-label="Domain" id="domain"><option value="">' +
    t("Tous les domaines", "All domains") +
    "</option>" +
    Object.entries(labels)
      .map(([k, v]) => '<option value="' + k + '" ' + (domain === k ? "selected" : "") + ">" + v + "</option>")
      .join("") +
    '</select></div><div id="examples"></div>'
  );
}
function examples() {
  const items = tasks.map((item, i) => ({ item, i })).filter((x) => !domain || x.item.domain === domain);
  $("examples").innerHTML =
    '<div class="box">' +
    items
      .slice(offset, offset + 10)
      .map(
        ({ item: q, i }) =>
          '<details class="line"><summary>' +
          esc(q.id) +
          " · " +
          q.expected +
          " <small>" +
          sizes.map((s, k) => s + " " + (models[k].answers[i].raw.trim() === q.expected ? "✓" : "×")).join(" · ") +
          "</small></summary><pre>" +
          esc(q.prompt) +
          "</pre>" +
          q.choices
            .map(
              (c, j) =>
                '<div class="' +
                ("ABC"[j] === q.expected ? "good" : "") +
                '"><code>' +
                "ABC"[j] +
                ") " +
                esc(c) +
                "</code></div>",
            )
            .join("") +
          "<p>" +
          sizes.map((s, k) => s + " → " + esc(models[k].answers[i].raw || "∅")).join(" · ") +
          "</p></details>",
      )
      .join("") +
    '</div><div class="row"><button id="prev" ' +
    (!offset ? "disabled" : "") +
    ">← " +
    t("Retour", "Back") +
    "</button><span>" +
    (offset + 1) +
    "–" +
    (offset + 10) +
    " / " +
    items.length +
    '</span><button id="next" ' +
    (offset + 10 >= items.length ? "disabled" : "") +
    ">" +
    t("Suite", "Next") +
    " →</button></div>";
  for (const id of ["next", "prev"])
    $(id).onclick = () => {
      offset += id === "next" ? 10 : -10;
      examples();
      $("domain").focus();
    };
}
function repos() {
  const m = repo.models[0];
  return (
    "<h1>Real Repo Arena</h1><p>" +
    link("./reliability/?lang=" + lang, t("Fiabilité · Native 100", "Reliability · Native 100")) +
    " · " +
    link("./native/?lang=" + lang, t("Étude GPT", "GPT study")) +
    " · " +
    link("./autonomous/?lang=" + lang, "Autonomous Arena") +
    " · " +
    link("./autonomous/agents/?lang=" + lang, t("Classement des CLI", "CLI leaderboard")) +
    " · " +
    link("./work/?lang=" + lang, t("Voir Qwen corriger un bug de clsx", "Watch Qwen fix a clsx bug")) +
    "</p><p>" +
    t(
      "Deux corrections historiques, deux lignes candidates par bug et huit tests indépendants par dépôt. Le modèle sélectionne une ligne. Il ne modifie pas le dépôt.",
      "Two historical fixes, two candidate lines per bug and eight independent tests per repository. The model picks a line without editing the repository.",
    ) +
    '</p><div class="box pad"><h2>' +
    esc(m.name) +
    " · " +
    m.passed +
    " / " +
    m.total +
    "</h2>" +
    t(
      "Le modèle a choisi A deux fois. Une réponse constante obtient le même score.",
      "The model picked A twice. A constant answer scores just as well.",
    ) +
    "</div>" +
    repo.cases
      .map(
        (c, i) =>
          '<div class="box pad"><h2>' +
          link(c.url, esc(c.repo)) +
          "</h2><p>" +
          esc(c.title) +
          '</p><div class="row">' +
          t("Tests réussis", "Passing tests") +
          " · " +
          c.before.passed +
          "/" +
          c.before.total +
          " → " +
          c.after.passed +
          "/" +
          c.after.total +
          '<strong class="' +
          (m.rows[i].passed ? "good" : "bad") +
          '">Qwen · ' +
          esc(m.rows[i].choice) +
          (m.rows[i].passed ? " ✓" : " ×") +
          "</strong></div><details><summary>" +
          t("Question exacte", "Exact prompt") +
          "</summary><pre>" +
          esc(c.prompt) +
          "</pre></details></div>",
      )
      .join("") +
    link("./repos/results.json", t("Résultats et sources", "Results and sources"))
  );
}
function optimizer() {
  return (
    "<h1>" +
    t("Tester AGENTS.md", "Test AGENTS.md") +
    "</h1><p>" +
    t(
      "Le navigateur prépare trois versions sans envoyer le fichier. Pour les mesurer avec votre modèle local, lancez la commande dans le dossier research puis ouvrez le rapport ici.",
      "Your browser prepares three variants without sending your file. To measure them with your local model, run the command in the research folder and open the report here.",
    ) +
    "</p>" +
    '<div class="drop" id="drop"><label>' +
    t(
      "Déposez AGENTS.md ici ou choisissez un fichier de 4 Kio maximum.",
      "Drop AGENTS.md here or select a file up to 4 KiB.",
    ) +
    '<br><input type="file" id="file" accept=".md"></label></div><div id="notice" role="alert">' +
    esc(error) +
    "</div>" +
    (localText
      ? variants(localText)
          .map(
            (v, i) =>
              '<details class="line"><summary>' +
              vname(v.id) +
              "</summary><pre>" +
              esc(v.text) +
              '</pre><button data-save="' +
              i +
              '">' +
              t("Télécharger", "Download") +
              "</button></details>",
          )
          .join("")
      : "") +
    "<pre>node local.mjs optimize 19467 Qwen AGENTS.md report.json</pre><label>" +
    t("Rapport local", "Local report") +
    ' <input type="file" id="report" accept=".json"></label><p><button id="clear">' +
    t("Effacer les fichiers de cet onglet", "Clear files from this tab") +
    "</button></p>" +
    "<h2>" +
    t("Validation sur des familles distinctes", "Validation on separate families") +
    "</h2><p>" +
    t(
      "20 cas pour sélectionner une variante, puis 80 autres pour la comparer à l’original. La recommandation exige un gain sans nouvelle erreur.",
      "20 cases select a variant, then 80 separate cases compare it with the original. A recommendation requires improvement without a new failure.",
    ) +
    "</p>" +
    table(
      [t("Source", "Source"), t("Sélection", "Selected"), t("Avant → après", "Before → after"), t("Conserver", "Keep")],
      [...(privateReport ? [privateReport] : []), ...measures].map((r) => [
        measures.includes(r) ? "Qwen " + sizes[measures.indexOf(r)] : t("Mon rapport", "My report"),
        vname(r.selected),
        r.selected === "original"
          ? r.delta.before + " / " + r.delta.total + " · " + t("originale", "original")
          : r.delta.before +
            " → " +
            r.delta.after +
            " / " +
            r.delta.total +
            "<br><small>+" +
            r.delta.gains.length +
            " / −" +
            r.delta.losses.length +
            "</small>",
        vname(r.recommendation),
      ]),
    ) +
    '<div class="actions">' +
    link("./evidence/sample.md", t("Exemple public", "Public sample")) +
    link("./evidence/optimized.json", "0.5B JSON") +
    link("./evidence/optimized15.json", "1.5B JSON") +
    "</div>"
  );
}
function bindFiles() {
  async function read(file, report = false) {
    try {
      if (!file || file.size > (report ? 1048576 : 4096)) throw Error();
      const text = await file.text();
      if (report) {
        const source = JSON.parse(text);
        if (source.suite !== "dev1000-v1" || source.mode !== "optimize" || source.sha256 !== models[0].sha256)
          throw Error();
        privateReport = audit(source.result);
      } else {
        variants(text);
        localText = text;
      }
      error = "";
    } catch {
      error = t(
        "Fichier invalide. Vérifiez le format et la taille, puis réessayez.",
        "Invalid file. Check its format and size, then try again.",
      );
    }
    render();
  }
  $("file").onchange = (e) => read(e.target.files[0]);
  $("report").onchange = (e) => read(e.target.files[0], true);
  $("drop").ondragover = (e) => {
    e.preventDefault();
    $("drop").classList.add("active");
  };
  $("drop").ondragleave = () => $("drop").classList.remove("active");
  $("drop").ondrop = (e) => {
    e.preventDefault();
    read(e.dataTransfer.files[0]);
  };
  $("clear").onclick = () => {
    localText = privateReport = undefined;
    error = "";
    render();
  };
  document.querySelectorAll("[data-save]").forEach(
    (b) =>
      (b.onclick = () => {
        const v = variants(localText)[+b.dataset.save],
          a = document.createElement("a");
        a.href = URL.createObjectURL(new Blob([v.text], { type: "text/markdown" }));
        a.download = "AGENTS-" + v.id + ".md";
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      }),
  );
}
function api() {
  return (
    "<h1>API & SDK</h1><p>" +
    t(
      "Depuis la racine du dépôt, avec Node.js 20 ou plus récent. Le serveur écoute uniquement sur votre ordinateur.",
      "From the repository root with Node.js 20 or later. The server listens on your computer only.",
    ) +
    "</p><pre>cd public-arena/research\\nnode server.mjs 19469</pre><p>" +
    t("Dans un autre terminal", "In another terminal") +
    '</p><pre>curl "http://127.0.0.1:19469/v1/tasks?domain=sql&amp;split=test"</pre><div class="box pad"><h2>JavaScript SDK</h2><pre>import { score, compare, promptFor } from "./sdk.mjs"</pre>' +
    link("./sdk.mjs", "SDK") +
    "</div><h2>OpenAI · Anthropic · Gemini · xAI · DeepSeek</h2><p>" +
    t(
      "Simulation par défaut. Les appels payants exigent un modèle, une clé, une limite et un budget explicites.",
      "Dry run by default. Paid calls require a model, key, limit and explicit budget.",
    ) +
    "</p><pre>node providers/run.mjs --provider openai --model MODEL_ID --limit 5</pre>" +
    link(
      "https://github.com/ramivzn06/agent-parity/tree/main/public-arena/research",
      t("Protocole et installation", "Protocol and setup"),
    )
  );
}
function render() {
  const page = pages.includes(location.hash.slice(1)) ? location.hash.slice(1) : pages[0];
  document.documentElement.lang = lang;
  document.querySelectorAll("header a").forEach((a) => {
    const u = new URL(a.href);
    u.searchParams.set("lang", lang);
    a.href = u;
  });
  $("lang").value = lang;
  $("nav").innerHTML = pages
    .map(
      (p, i) =>
        '<a href="#' +
        p +
        '" ' +
        (p === page ? 'aria-current="page"' : "") +
        ">" +
        ["Dev1000", "Real Repo Arena", "AGENTS.md", "API & SDK"][i] +
        "</a>",
    )
    .join("");
  $("view").innerHTML = { dev1000: home, repos, optimize: optimizer, api }[page]();
  if (page === "dev1000") {
    $("domain").onchange = (e) => {
      domain = e.target.value;
      offset = 0;
      examples();
    };
    examples();
  }
  if (page === "optimize") bindFiles();
}
function audit(r) {
  const { train, test } = splitTasks(tasks);
  const trials = variants("sample").map((v, i) => {
    if (r.trials[i].id !== v.id) throw Error();
    const answers = r.trials[i].answers;
    const result = score(train, answers);
    if (result.missing) throw Error();
    return { id: v.id, passed: result.passed };
  });
  const selected = trials.reduce((a, b) => (a.passed >= b.passed ? a : b)).id;
  const delta = compare(test, r.original, r.candidate);
  if (delta.total !== test.length || (selected === "original" && (delta.gains.length || delta.losses.length)))
    throw Error();
  return {
    selected,
    delta,
    recommendation: delta.after > delta.before && !delta.losses.length ? selected : "original",
  };
}
try {
  const [data, r, a, b, c, d] = await Promise.all(
    [
      "./dev1000/tasks.json",
      "./repos/results.json",
      "./evidence/qwen.json",
      "./evidence/qwen15.json",
      "./evidence/optimized.json",
      "./evidence/optimized15.json",
    ].map(get),
  );
  tasks = data;
  models = [a, b];
  repo = r;
  measures = [audit(c.result), audit(d.result)];
  $("lang").onchange = (e) => {
    lang = e.target.value;
    try {
      localStorage.setItem("parity-lang", lang);
    } catch {}
    const u = new URL(location.href);
    u.searchParams.set("lang", lang);
    history.replaceState(null, "", u);
    render();
  };
  window.onhashchange = render;
  render();
} catch {
  $("view").innerHTML =
    "<p>" +
    t("Chargement impossible.", "Could not load data.") +
    '</p><button id="retry">' +
    t("Réessayer", "Retry") +
    "</button>";
  $("retry").onclick = () => location.reload();
}
