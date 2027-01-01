import path from "node:path";
import { randomBytes } from "node:crypto";
import { explainReport } from "./explain.js";
import type { Report, AgentId } from "./types.js";
import type { RegressionReport } from "./regressions.js";
function h(s: string) {
  return s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export function formatHtml(report: Report, diff?: RegressionReport) {
  const nonce = randomBytes(16).toString("base64");
  const esc = h,
    agents = explainReport(report.root, ".", Object.keys(report.agents) as AgentId[]).agents;
  const files = new Map<string, Map<string, string>>();
  for (const a of agents)
    for (const f of [...a.instructions, ...a.rules]) {
      const row = files.get(f.path) ?? new Map<string, string>();
      row.set(
        a.id,
        f.role === "ignored" || f.role === "shadowed"
          ? "Skipped"
          : f.reason === "conditional"
            ? "Depends"
            : f.role === "import"
              ? "Import"
              : "Loaded",
      );
      files.set(f.path, row);
    }
  const count = (level: string) => report.findings.filter((f) => f.severity === level).length;
  const options = agents.map((a) => `<option value="${h(a.id)}">${h(a.label)}</option>`).join("");
  const table = `<div class="scroll" tabindex="0" role="region" aria-label="Source visibility by agent"><table><thead><tr><th>Project file</th>${agents.map((a) => `<th scope="col" data-col="${h(a.id)}">${h(a.label)}</th>`).join("")}</tr></thead><tbody>${[
    ...files,
  ]
    .map(
      ([file, row]) =>
        `<tr><th scope="row">${h(file)}</th>${agents
          .map((a) => {
            const state = row.get(a.id) ?? "—";
            return `<td data-col="${h(a.id)}"><span class="${state}">${state}</span></td>`;
          })
          .join("")}</tr>`,
    )
    .join("")}</tbody></table></div>`;
  const cards = agents
    .map(
      (a) =>
        `<details data-agent="${h(a.id)}"><summary>${h(a.label)} <small> · ${a.skills.length} skills · ${a.mcp.length} MCP configs</small></summary><ul>${[...a.instructions, ...a.rules].map((f) => `<li><code>${esc(f.path)}</code> · ${esc(f.reason ?? f.role)}</li>`).join("")}</ul><p>Skills · ${h(a.skills.join(", ") || "None")}</p>${a.mcp.map((m) => `<p>MCP · ${h(m.file)} → ${h(m.servers.join(", ") || "None")}</p>`).join("")}</details>`,
    )
    .join("");
  const level = { error: "Error", warn: "Warning", info: "Note" };
  const rank = { error: 0, warn: 1, info: 2 };
  const items = [...report.findings]
    .sort((a, b) => rank[a.severity] - rank[b.severity])
    .map((f) => {
      const repair = f.fix && f.fix.kind !== "manual";
      const labels = f.agents_affected.map((id) => agents.find((a) => a.id === id)?.label ?? id);
      return `<article data-level="${h(f.severity)}" data-agents="${h(f.agents_affected.join(" "))}">
<div class="line"><b class="${h(f.severity)}">${level[f.severity]} · ${h(f.id)}</b> <code>${h(f.file)}${f.line ? ":" + h(String(f.line)) : ""}</code><small>${h(labels.join(", ") || "Project")}</small></div>
<p>${h(f.message)}</p>
${f.detail ? `<details><summary>Evidence</summary>${h(f.detail)}</details>` : ""}
${repair ? `<div class="next">Preview ${f.fix?.kind === "import" ? "import" : "link"} repair <code>agent-parity doctor</code></div>` : `<div class="next">Review check <code>agent-parity rules ${h(f.id)}</code></div>`}
</article>`;
    })
    .join("");
  const changes = diff
    ? `<section id="changes"><h2>Before &amp; after</h2><p>${h(diff.base.slice(0, 8))} → ${h(diff.head)} · score ${diff.before} → ${diff.after} · ${diff.introduced.length} new · ${diff.resolved.length} resolved</p>${diff.agents.map((a) => `<details data-agent="${h(a.id)}"><summary>${h(a.label)} · ${a.before} → ${a.after} sources${a.lost.length ? ` · ${a.lost.length} lost` : ""}</summary><p>Lost · ${h(a.lost.join(", ") || "None")}</p><p>Added · ${h(a.gained.join(", ") || "None")}</p></details>`).join("")}${[...diff.introduced.map((f) => ["New", f.id, f.file]), ...diff.resolved.map((f) => ["Resolved", f.id, f.file])].map((a) => `<p>${h(a.join(" · "))}</p>`).join("")}</section>`
    : "";
  const name = h(path.basename(report.root));
  const stats = (["error", "warn", "info"] as const)
    .map((key) => `<span class="${key}">${count(key)} ${level[key].toLowerCase()}${count(key) === 1 ? "" : "s"}</span>`)
    .join("");
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'nonce-${nonce}'; style-src 'nonce-${nonce}'; base-uri 'none'; form-action 'none'"><title>${name} · Agent parity</title><style nonce="${nonce}">
*{box-sizing:border-box}body{margin:0;background:#f3f6f9;color:#142942;font:16px/1.55 system-ui,sans-serif}main{max-width:1220px;margin:auto;padding:0 4vw 50px;overflow-wrap:anywhere}nav,.line,header,.filters,.stats{display:flex;align-items:center;gap:12px;flex-wrap:wrap}nav{padding:18px 0;font-size:14px}nav b{margin-right:auto;letter-spacing:-.03em;font-size:18px}nav b:before{content:"≡";background:#106454;color:white;padding:2px 8px;border-radius:7px;margin-right:8px}a{color:#175b75;text-underline-offset:4px}header{justify-content:space-between;background:linear-gradient(112deg,#0c233a 22%,#10434b);color:white;padding:clamp(20px,3vw,38px);border-radius:18px}header b{font:600 12px monospace;letter-spacing:1.6px;color:#90eaca}h1{font-size:clamp(28px,4vw,48px);line-height:1.1;letter-spacing:-.045em;margin:10px 0 18px}header strong{font-size:42px;letter-spacing:-.04em}header strong span{font-size:19px;color:#b5d5db}.stats{gap:7px}.stats span,article b,td span{font-size:13px;font-weight:650;border-radius:6px;padding:4px 8px}
section{background:white;border:1px solid #d6e0e6;border-radius:16px;padding:clamp(16px,2.4vw,28px);margin-top:16px;box-shadow:0 2px 5px #16394e05;scroll-margin-top:12px}h2{font-size:23px;margin:0 0 12px;letter-spacing:-.03em}p{margin:10px 0}article p{max-width:86ch}.filters{margin-bottom:18px;align-items:flex-end}.filters label{flex:1 1 155px;font-size:13px;color:#394f65;font-weight:600}.filters label:last-of-type{flex:2 1 230px}select,input,button{background:white;font:16px system-ui;color:#142942;border:1px solid #8398aa;border-radius:8px;padding:9px;min-height:44px;width:100%;margin-top:4px}button{cursor:pointer;color:#115649;border-color:#95b9b2;width:auto;padding-inline:16px;font-weight:600}button:hover,summary:hover{background:#eef9f7}:focus-visible{outline:3px solid #2a72bc;outline-offset:3px}
.scroll{overflow:auto}table{border-collapse:separate;border-spacing:0;width:100%;font-size:14px;white-space:nowrap}th,td{text-align:left;padding:12px 9px;border-bottom:1px solid #e8edeb}th:first-child{max-width:42vw;min-width:110px;white-space:normal;position:sticky;left:0;background:white;box-shadow:2px 0 #edf1f3}tbody th,code{font:14px ui-monospace,monospace}.Loaded,.Import{background:#def7ee;color:#075c48}.Depends,.warn{background:#fff1cf;color:#834c00}.Skipped{background:#eef2f5;color:#465567}.error{background:#ffe5e3;color:#932d22}.info{background:#e2eeff;color:#185282}small,footer,.next{color:#486078;font-size:14px;letter-spacing:normal;font-weight:450}article,details{border-top:1px solid #dce5e2;padding:16px 0}article details{padding:0 0 8px;border:none;font-size:14px}summary{cursor:pointer;font-weight:600;padding:5px 0}.line small{margin-left:auto}footer{margin-top:24px}code{background:#eff3f7;padding:3px 6px;border-radius:5px;max-width:100%}.next code{display:inline-block;background:#e6f5f0;color:#074d3f}article:last-of-type{padding-bottom:0}[hidden]{display:none!important}
@media(max-width:620px){nav b,.line small{width:100%}.line{gap:8px}header strong{font-size:26px}.filters label{flex-basis:100%}button{width:100%}article p{font-size:15px}}
@media print{nav,.filters{display:none}.scroll{overflow:visible}table{white-space:normal;font-size:10px}td,th,td span{padding:2px;font-size:10px}header,header strong span,header b{background:white;color:black}article{break-inside:avoid}}
nav b:before{display:none!important}nav b svg{display:block}section{border-radius:7px;box-shadow:none}body{background:#fff;font-size:14px;color:#1d2025}header{background:#f7f8fa;border:1px solid #dedfe2;border-radius:7px;color:#1d2025}header strong,header strong span,header h1,header .label,header small,header b{color:#1d2025}nav a,summary{color:#0055bc}</style></head><body><main>
<nav aria-label="Report"><b><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 160" width="156" height="39" role="img" aria-label="agent-parity">
  <g transform="translate(20 20)">
    <rect x="14" y="14" width="64" height="64" rx="14" fill="none" stroke="#12A86A" stroke-width="9"/>
    <rect x="42" y="42" width="64" height="64" rx="14" fill="#12A86A"/>
  </g>
  <text x="160" y="102" font-family="JetBrains Mono, DejaVu Sans Mono, monospace" font-size="56" font-weight="600" fill="#16181D">agent-parity</text>
</svg></b><a href="#findings">Findings</a><a href="#matrix">Visibility</a>${changes ? '<a href="#changes">Changes</a>' : ""}<a href="#sources">Sources</a></nav>
<header><div><b>PROJECT OVERVIEW</b><h1>${name}</h1><div class="stats">${stats}</div></div><div><b>PARITY SCORE</b><br><strong>${report.score}<span> / 100</span></strong></div></header>
<p><small>${agents.length} agent${agents.length === 1 ? "" : "s"} · Static estimate at the project root. Advisories do not affect the score.</small></p>
<section id="findings"><h2>Findings <small id="count" aria-live="polite"></small></h2>
<div class="filters"><label>Agent across report<select id="who"><option value="">All agents</option>${options}</select></label><label>Severity<select id="level"><option value="">All levels</option><option value="error">Errors</option><option value="warn">Warnings</option><option value="info">Notes</option></select></label><label>Search findings<input id="query" type="search" placeholder="File, check or advice"></label><button id="reset" type="button">Reset filters</button></div>
${items}<p id="empty" hidden>${items ? "No matching findings." : files.size ? "No findings in this scan. Check individual file scopes with agent-parity trace &lt;file&gt; --explain." : "No project instructions detected. Preview a setup with <code>agent-parity init</code>."}</p></section>
${changes}
<section id="matrix"><h2>Who reads what?</h2>${files.size ? table : "<p>No root instructions found.</p>"}<p><small>Depends = conditional rule · Skipped = excluded or shadowed · — = not discovered</small></p></section>
<section id="sources"><h2>Sources &amp; imports</h2>${cards}</section>
<footer>Offline snapshot · Review file paths and finding text before sharing.</footer></main>
<script nonce="${nonce}">
const by=id=>document.getElementById(id);
function filter(){
 const id=by('who').value,level=by('level').value,q=by('query').value.trim().toLowerCase();
 let n=0;
 document.querySelectorAll('[data-col],[data-agent]').forEach(x=>x.hidden=!!id&&(x.dataset.col||x.dataset.agent)!==id);
 const findings=document.querySelectorAll('article');
 findings.forEach(x=>{
 x.hidden=!!((id&&x.dataset.agents&&!x.dataset.agents.split(' ').includes(id))||(level&&level!==x.dataset.level)||!x.textContent.toLowerCase().includes(q));
 if(!x.hidden)n++
 });
 by('count').textContent=n+' of '+findings.length;
 by('empty').hidden=n!==0;
}
by('reset').addEventListener('click',()=>{for(const key of ['who','level','query'])by(key).value='';filter();by('who').focus()});
document.addEventListener('input',filter);filter();
</script></body></html>`;
}
