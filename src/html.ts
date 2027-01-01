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
  const options = agents.map((a) => `<option value="${a.id}">${h(a.label)}</option>`).join("");
  const table = `<div class="scroll"><table><thead><tr><th>Project file</th>${agents.map((a) => `<th data-col="${a.id}">${h(a.label)}</th>`).join("")}</tr></thead><tbody>${[
    ...files,
  ]
    .map(
      ([file, row]) =>
        `<tr><th scope="row">${h(file)}</th>${agents
          .map((a) => {
            const state = row.get(a.id) ?? "—";
            return `<td data-col="${a.id}"><span class="${state}">${state}</span></td>`;
          })
          .join("")}</tr>`,
    )
    .join("")}</tbody></table></div>`;
  const cards = agents
    .map(
      (a) =>
        `<details data-agent="${a.id}"><summary>${h(a.label)} <small> · ${a.skills.length} skills · ${a.mcp.length} MCP configs</small></summary><ul>${[...a.instructions, ...a.rules].map((f) => `<li><code>${esc(f.path)}</code> · ${esc(f.reason ?? f.role)}</li>`).join("")}</ul><p>Skills · ${h(a.skills.join(", ") || "None")}</p>${a.mcp.map((m) => `<p>MCP · ${h(m.file)} → ${h(m.servers.join(", ") || "None")}</p>`).join("")}</details>`,
    )
    .join("");
  const items = report.findings
    .map(
      (f) =>
        `<article data-level="${f.severity}" data-agents="${f.agents_affected.join(" ")}"><b class="${f.severity}">${h(f.id)} · ${f.severity}</b><code>${h(f.file)}${f.line ? ":" + f.line : ""}</code><p>${h(f.message)}</p>${f.detail ? `<small>${h(f.detail)}</small>` : ""}${f.fix && f.fix.kind !== "manual" ? `<p>Preview the repair <code>agent-parity --fix --dry-run</code></p>` : ""}</article>`,
    )
    .join("");
  const changes = diff
    ? `<section><h2>Before &amp; after</h2><p>${h(diff.base.slice(0, 8))} → ${h(diff.head)} · score ${diff.before} → ${diff.after} · ${diff.introduced.length} new · ${diff.resolved.length} resolved</p>${diff.agents.map((a) => `<details data-agent="${a.id}"><summary>${h(a.label)} · ${a.before} → ${a.after} sources</summary><p>Lost · ${h(a.lost.join(", ") || "None")}</p><p>Added · ${h(a.gained.join(", ") || "None")}</p></details>`).join("")}${[...diff.introduced.map((f) => ["New", f.id, f.file]), ...diff.resolved.map((f) => ["Resolved", f.id, f.file])].map((a) => `<p>${h(a.join(" · "))}</p>`).join("")}</section>`
    : "";
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'nonce-${nonce}'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'"><title>${h(path.basename(report.root))} · Agent parity</title><style>
*{box-sizing:border-box}body{margin:0;background:#f4f6f5;color:#172e32;font:16px/1.55 system-ui,sans-serif}main{max-width:1270px;margin:auto;padding:28px 4vw 60px}header{background:#102e33;color:white;padding:clamp(20px,4vw,48px);border-radius:20px;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}header b{font:600 13px monospace;letter-spacing:2px;color:#8ef0c2}h1{font-size:clamp(28px,4vw,52px);line-height:1.1;letter-spacing:-.045em;margin:14px 0}header strong{font-size:54px;color:#a6f2cf}strong span{font-size:19px;color:white}section{border:1px solid #d6dfdb;background:white;border-radius:16px;padding:clamp(15px,2.4vw,30px);margin-top:20px;overflow-wrap:anywhere}h2{font-size:23px;margin:0 0 12px;letter-spacing:-.03em}p{margin:8px 0}nav{display:flex;flex-wrap:wrap;gap:12px;margin:22px 0;align-items:center}select,input{font:inherit;background:white;border:1px solid #acbdb7;border-radius:8px;padding:9px;max-width:100%}.scroll{overflow:auto}table{border-collapse:collapse;width:100%;font-size:14px;white-space:nowrap}th,td{text-align:left;padding:13px 10px;border-bottom:1px solid #e8edeb}th:first-child{max-width:44vw;white-space:normal}tbody th,code{font:14px ui-monospace,monospace}td span,b,code{border-radius:5px;padding:4px 6px}.Loaded,.Import,.info{background:#def7ee;color:#075c48}.Depends,.warn{background:#fff1cf;color:#834c00}.Skipped,.error{background:#ffe5e3;color:#932d22}small,footer{color:#486366;font-size:14px}article,details{border-top:1px solid #dce5e2;padding:16px 0}article b{font:600 13px monospace;margin-right:8px}summary{cursor:pointer;font-weight:600}footer{margin-top:24px}code{background:#f0f3f5}header,code{overflow-wrap:anywhere}article code{display:inline-block;max-width:100%}input{width:100%}[hidden]{display:none!important}@media print{nav,input,select{display:none}.scroll{overflow:visible}table{white-space:normal;font-size:10px}td,th{padding:3px}}
</style></head><body><main>
<header><div><b>AGENT PARITY / PROJECT REPORT</b><h1>${h(path.basename(report.root))}</h1>${agents.length} agents · ${count("error")} error${count("error") === 1 ? "" : "s"} · ${count("warn")} warning${count("warn") === 1 ? "" : "s"} · ${count("info")} note${count("info") === 1 ? "" : "s"}</div><strong>${report.score}<span> / 100</span></strong></header>
<nav><label>Show <select id="who"><option value="">All agents</option>${options}</select></label><small>Static estimate at the project root · no model calls</small></nav>
${changes}
<section><h2>Who reads what?</h2>${files.size ? table : "<p>No root instructions found. Preview a setup with <code>agent-parity init</code>.</p>"}<p><small>Depends = conditional rule · Skipped = excluded or shadowed · — = not discovered</small></p></section>
<section><h2>Findings <small id="count" aria-live="polite"></small></h2><nav><select aria-label="Severity" id="level"><option value="">All levels</option><option value="error">Errors</option><option value="warn">Warnings</option><option value="info">Notes</option></select><label>Search <input id="query" type="search" placeholder="File, rule or advice"></label></nav>${items}<p id="empty">No matching findings.</p></section>
<section><h2>Sources &amp; imports</h2>${cards}</section>
<footer>Agent parity · Offline snapshot. Review file paths and finding text before sharing.</footer></main>
<script nonce="${nonce}">const by=id=>document.getElementById(id);function filter(){const id=by('who').value,level=by('level').value,q=by('query').value.toLowerCase();let n=0;document.querySelectorAll('[data-col],[data-agent]').forEach(x=>x.hidden=!!id&&(x.dataset.col||x.dataset.agent)!==id);document.querySelectorAll('article').forEach(x=>{x.hidden=!!((id&&x.dataset.agents&&!x.dataset.agents.split(' ').includes(id))||(level&&level!==x.dataset.level)||!x.textContent.toLowerCase().includes(q));if(!x.hidden)n++});by('count').textContent='· '+n;by('empty').hidden=n!==0}document.addEventListener('input',filter);filter();</script></body></html>`;
}
