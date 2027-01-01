/** Standalone Studio shell. Project and experiment data enter through GET state only. */
export function studioHtml(nonce) {
    if (!/^[a-zA-Z0-9+/_=-]+$/.test(nonce))
        throw new Error("Invalid Studio nonce");
    return String.raw `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Agent Parity Studio</title>
<style nonce="${nonce}">
*{box-sizing:border-box}
:root{--ink:#1d2025;--muted:#545962;--line:#dedfe2;--panel:#fff;--soft:#f7f8fa;--blue:#0055bc;--tint:#edf5ff;--orange:#f6821f;--good:#126742;--bad:#a52220;--okbg:#e6f8ef;--badbg:#fff0ee;--amber:#884300;--warnbg:#fff3dd;--rail:232px}
:root[data-theme=dark]{color-scheme:dark;--ink:#f1f3f6;--muted:#b3b9c3;--line:#393e46;--panel:#181b20;--soft:#20252c;--blue:#84bcff;--tint:#213656;--good:#85e0ab;--bad:#ffaaa2;--okbg:#143c30;--badbg:#4e2526;--amber:#ffc183;--warnbg:#462e18}
body{margin:0;color:var(--ink);background:var(--panel);font:14px/1.5 -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;font-variant-numeric:tabular-nums}
[hidden]{display:none!important}a{color:var(--blue);text-decoration:none}a:hover{text-decoration:underline}button,.button,select,input{font:inherit;background:var(--panel);color:var(--ink);border:1px solid var(--line);border-radius:6px;padding:7px 12px;max-width:100%;min-width:0}button,.button{font-weight:550;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:7px;line-height:20px}button:hover,.button:hover{background:var(--soft);border-color:#9b9fa6;text-decoration:none}.primary{background:#0055bc;color:white;border-color:#0055bc}.primary:hover{background:#004397}.button svg,button svg,nav svg{width:18px;height:18px;flex:none}button:disabled{opacity:.6;cursor:wait}input[type=checkbox],progress{accent-color:var(--blue)}:focus-visible{outline:3px solid #388bf0;outline-offset:2px}
header,.brand,.row,.actions,label,.crumb,.statusbar,.legend{display:flex;align-items:center;gap:12px}.row,header{justify-content:space-between}.row,.actions,.legend,label{flex-wrap:wrap}
header{height:60px;background:var(--panel);border-bottom:1px solid var(--line);padding:0 22px;position:sticky;top:0;z-index:5}
.brand{font-size:17px;font-weight:700;letter-spacing:-.6px;gap:9px;white-space:nowrap}.brand span{font-size:13px;font-weight:500;letter-spacing:0;border-left:1px solid var(--line);color:var(--muted);padding-left:12px;margin-left:4px}
#status{font-size:13px;color:var(--muted)}#status:before{content:'';display:inline-block;width:8px;height:8px;background:#1a945e;border-radius:50%;margin-right:7px}#status[data-down]:before{background:#e44932}
#menu{display:none}.icon{padding:7px;border-color:transparent}.statusbar{gap:16px}
aside{position:fixed;inset:60px auto 0 0;width:var(--rail);background:var(--soft);border-right:1px solid var(--line);padding:20px 13px 15px;display:flex;flex-direction:column;overflow:auto;z-index:4}
#quick{width:100%;font-weight:400;color:var(--muted);font-size:13px;justify-content:flex-start;padding:7px 9px}kbd{margin-left:auto;background:var(--soft);border:1px solid var(--line);border-radius:4px;padding:0 5px;font:12px/18px system-ui}
nav a,.out{display:flex;gap:11px;align-items:center;color:var(--ink);padding:9px 11px;margin:2px 0;font-weight:500;border-radius:6px;border-left:3px solid transparent}nav a:hover,.out:hover{background:var(--panel);text-decoration:none}nav a[aria-current]{background:var(--tint);border-color:var(--orange);color:var(--blue);font-weight:620}.navtitle{font-size:12px;font-weight:600;color:var(--muted);padding:24px 14px 6px}.external{margin-top:auto;border-top:1px solid var(--line);padding-top:10px}.out{justify-content:space-between;font-size:13px}
.wrap{margin-left:var(--rail);padding:28px clamp(22px,4vw,70px);max-width:1600px}.crumb,.label{font-size:13px;color:var(--muted);overflow-wrap:anywhere}.crumb{gap:10px;margin-bottom:20px}.crumb b{font-weight:550;color:var(--ink)}.crumb span{color:#8f959f}.crumb a{color:var(--muted)}
main{min-height:calc(100vh - 135px)}h1,h2,h3,p{margin:0;overflow-wrap:anywhere}h1{font-size:29px;letter-spacing:-.85px;line-height:1.25;font-weight:650}h2{font-size:17px;letter-spacing:-.25px;font-weight:620}h3{font-size:15px}p,small,.quiet{color:var(--muted)}p{margin-top:5px}small{font-size:12px}.hero p{max-width:600px}
.metrics,.split{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));border:1px solid var(--line);border-radius:8px;margin-top:24px;overflow:hidden}.metric{padding:18px 22px;min-width:0}.metric+.metric{border-left:1px solid var(--line)}.metric b{display:block;font-size:28px;letter-spacing:-.7px;font-weight:600;margin:3px 0}.metric .label{font-weight:550;color:var(--ink)}.metric small{display:block}.split{grid-template-columns:1.04fr 1fr;border:0;gap:20px;align-items:start;overflow:visible;margin-top:0}
.card{margin-top:20px;border:1px solid var(--line);border-radius:8px;background:var(--panel);min-width:0;overflow:hidden}.card>.row{padding:18px 20px;border-bottom:1px solid var(--line)}.card>.row p{font-size:13px;margin-top:3px}.item,.empty,.filters,.card>p,.card>pre{padding:16px 20px}.item+.item{border-top:1px solid var(--line)}.item code{margin-left:6px}.item p{color:var(--ink);margin:9px 0}.empty p{margin-bottom:14px}.filters{gap:14px}.filters input[type=search]{flex:1;min-width:min(170px,100%)}.card>p{margin:0}.timeline{display:grid;grid-template-columns:185px 1fr;gap:14px;overflow-wrap:anywhere}.timeline time{color:var(--muted)}.tag{font-size:12px;font-weight:550;border-radius:5px;display:inline-block;padding:3px 8px;background:var(--tint);color:var(--blue)}.pass{background:var(--okbg);color:var(--good)}.error,#error{background:var(--badbg);color:var(--bad)}.warn{color:var(--amber);background:var(--warnbg)}#error{padding:14px;margin-bottom:16px;border-radius:6px}
.scroll{overflow:auto}table{width:100%;border-collapse:collapse;font-size:13px;white-space:nowrap}td,th{text-align:left;padding:13px 18px;border-bottom:1px solid var(--line)}tr:last-child td{border-bottom:0}th{background:var(--soft);font-weight:600}th button{border:0;background:transparent;padding:0;font:inherit;color:inherit}tr:hover td{background:var(--soft)}td:first-child{font-weight:550}.rate{display:inline-flex;align-items:center;gap:8px}progress{width:88px;height:9px}
code,pre,time{font:12px/1.6 ui-monospace,Menlo,monospace;overflow-wrap:anywhere}code,pre{background:var(--soft);border-radius:4px;padding:3px 6px}pre{padding:12px;white-space:pre-wrap}footer.wrap{color:var(--muted);font-size:12px;border-top:1px solid var(--line);padding-block:17px}summary{cursor:pointer;color:var(--blue)}
.legend{font-size:12px;color:var(--muted);gap:16px}.legend i{display:inline-block;width:9px;height:9px;border-radius:2px;margin-right:6px}.first{background:#2175d9}.retry{background:#f6821f}.missed{background:#c9cdd5}
.bars{padding:16px 20px;display:grid;gap:18px}.bar{display:grid;grid-template-columns:minmax(100px,160px) 1fr 72px;align-items:center;gap:16px;font-size:13px}.bar strong{overflow-wrap:anywhere}.bar svg{width:100%;height:18px;border-radius:3px}.bar span{text-align:right}
dialog{background:var(--panel);color:var(--ink);border:1px solid var(--line);border-radius:10px;padding:16px;width:min(520px,94vw);margin:12vh auto;box-shadow:0 12px 64px #0002}dialog::backdrop{background:#17233365}dialog input{width:100%;margin-bottom:10px}dialog a{display:block;padding:11px;border-radius:4px;color:var(--ink)}dialog a:hover,dialog a:focus{background:var(--tint);text-decoration:none}dialog .row{margin-bottom:12px}
@media(max-width:1140px){:root{--rail:198px}.split{grid-template-columns:1fr}.metric{padding:14px}.hero .actions{margin-top:6px}}
@media(max-width:850px){:root{--rail:0px}aside{width:235px;display:none;box-shadow:7px 15px 25px #0001}body.open aside{display:flex}#menu{display:inline-flex}header{padding-inline:12px}.wrap{padding:20px}.metrics{grid-template-columns:repeat(2,minmax(0,1fr))}.metric:nth-child(3){border-left:0}.metric:nth-child(n+3){border-top:1px solid var(--line)}}
@media(max-width:530px){.brand span,.statusbar>a{display:none}.statusbar{gap:4px}.brand{font-size:15px;gap:5px}header{gap:4px;padding-inline:5px}#status{font-size:11px}#status:before{margin-right:4px}h1{font-size:24px}.wrap{padding:16px 13px}.card>.row,.item,.empty,.filters,.card>p,.bars{padding:14px}.metric b{font-size:24px}.timeline{grid-template-columns:1fr;gap:4px}.bar{grid-template-columns:1fr auto;gap:6px}.bar svg{grid-row:2;grid-column:1/-1}.metric{padding:12px}.actions{gap:8px}.crumb{margin-bottom:15px}.hero .actions{width:100%}.button,button{padding:8px 10px}.icon{padding:6px}.brand>svg{width:25px}.legend{gap:10px}}
</style></head>
<body><header><div class="brand"><button id="menu" class="icon" aria-label="Toggle navigation" aria-expanded="false" aria-controls="rail"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 5h18M3 12h18M3 19h18"/></svg></button><svg aria-hidden="true" width="32" height="32" viewBox="0 0 32 32"><path d="M1 26 13 5h8L9 26Z" fill="#f6821f"/><path d="M13 26 23 9 31 26Z" fill="#ffad47"/><path d="M19 26 25 16 31 26Z" fill="#e86308"/></svg>Agent Parity <span>Studio</span></div>
<div class="statusbar"><a href="https://ramivzn06.github.io/agent-parity/" target="_blank" rel="noreferrer">Public Arena ↗</a><span id="status" role="status">Connecting</span><button class="icon" id="theme" aria-label="Toggle dark mode" aria-pressed="false" title="Toggle dark mode"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M20.5 14A9 9 0 0 1 10 3.5 9 9 0 1 0 20.5 14Z"/></svg></button></div></header>
<aside id="rail"><button id="quick" aria-haspopup="dialog"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M17 17l5 5 M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0"/></svg>Quick search <kbd>⌘ K</kbd></button><nav aria-label="Studio"><div class="navtitle">Project</div><a href="#overview"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z"/></svg>Overview</a><a href="#compare"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20V9h5v11z M15 20V4h5v16z"/></svg>Compare agents</a><a href="#live"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12h5l3-9 4 18 3-9h5"/></svg>Live activity</a><div class="navtitle">Evaluation</div><a href="#experiments"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3h8 M10 3v6L4 19q-1 2 2 2h12q3 0 2-2L14 9V3 M8 14h8"/></svg>Experiments</a><a href="#optimize"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8h6m4 0h6M4 16h10m4 0h2M10 6h4v4h-4zM14 14h4v4h-4z"/></svg>Optimize rules</a></nav><div class="external"><a class="out" target="_blank" rel="noreferrer" href="https://ramivzn06.github.io/agent-parity/">Public Arena <span>↗</span></a><a class="out" href="https://github.com/ramivzn06/agent-parity/tree/preview/studio-4/docs" target="_blank" rel="noreferrer">Documentation <span>↗</span></a></div></aside>
<dialog id="palette" aria-labelledby="palTitle"><div class="row"><strong id="palTitle">Quick search</strong><button class="icon" id="closeDialog" aria-label="Close search">✕</button></div><input id="lookup" autocomplete="off" type="search" aria-label="Find a page or a finding" placeholder="Search pages, findings or files…"><div id="matches"></div></dialog>
<main class="wrap"><div id="error" role="alert" hidden></div><div id="app"><p>Reading local project…</p></div></main>
<footer class="wrap row"><strong>Agent Parity Studio</strong><span>Observe. Measure. Improve.</span></footer>
<script nonce="${nonce}">
'use strict';
const by=id=>document.getElementById(id),app=by('app'),statusEl=by('status');
const h=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const date=t=>isNaN(Date.parse(t))?h(t):h(new Date(t).toLocaleString());
const badge=(label,type='')=>'<span class="tag '+type+'">'+h(label)+'</span>';
const metric=(name,value,note)=>'<div class="metric"><div class="label">'+h(name)+'</div><b>'+h(value)+'</b><small>'+h(note)+'</small></div>';
const table=(cols,rows)=>'<div class="scroll" tabindex="0"><table><thead><tr>'+cols.map(c=>'<th scope="col">'+c+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
const block=(title,subtitle,body,action='')=>'<section class="card"><div class="row"><div><h2>'+h(title)+'</h2><p>'+h(subtitle)+'</p></div>'+action+'</div>'+body+'</section>';
const empty=(title,text,link='')=>'<div class="empty"><h3>'+h(title)+'</h3><p>'+h(text)+'</p>'+link+'</div>';
const go=(tab,label)=>'<a class="button primary" href="#'+tab+'">'+label+' →</a>';
const page=(title,text)=>'<h1>'+title+'</h1><p>'+text+'</p>';
const exportLink='<a class="button" download href="export">Export JSONL ↓</a>';
let data=null,current='overview',selected='',reps=1,sort='rate',desc=true,taskFilter='',onlyFailed=false,pending=false,loading=false,snapshot='';
function distribution(last){
 if(!last)return '';
 const legend='<div class="legend"><span><i class="first"></i>First pass</span><span><i class="retry"></i>Recovered</span><span><i class="missed"></i>Failed</span></div>';
 const bars=last.ranking.map(r=>{
 const ok=last.rows.filter(x=>x.agent===r.agent&&x.passed&&!x.violations?.length),first=ok.filter(x=>x.firstPass).length,retry=ok.length-first;
 const a=100*first/r.total,b=100*retry/r.total;
 return '<div class="bar"><strong>'+h(r.agent)+'</strong><svg viewBox="0 0 100 1" preserveAspectRatio="none" role="img" aria-label="'+first+' first pass, '+retry+' recovered, '+r.failed+' failed"><title>'+first+' first pass · '+retry+' recovered · '+r.failed+' failed</title><rect width="100" height="1" fill="#c9cdd5"/><rect width="'+a+'" height="1" fill="#2175d9"/><rect x="'+a+'" width="'+b+'" height="1" fill="#f6821f"/></svg><span>'+h(r.passed)+' / '+h(r.total)+'</span></div>';
 }).join('');
 return block('Latest experiment',date(last.time)+' · '+h(last.suite||'Arena'),'<div class="bars">'+bars+'</div><p><a href="#experiments" data-latest>Inspect task results →</a></p>',legend)
}
function overview(){
 const score=Math.min(100,Math.max(0,Number(data.score)||0)),risk=data.findings.filter(f=>f.severity==='error').length;
 const hero='<div class="hero row"><div><h1>Project overview</h1><p>Check which instructions your agents can find and test how they respond.</p></div><div class="actions"><a class="button" href="#compare">Compare agents</a><a class="button primary" href="#experiments">＋ New experiment</a></div></div>';
 const findings=data.findings.slice().sort((a,b)=>['error','warn','info'].indexOf(a.severity)-['error','warn','info'].indexOf(b.severity)).map(f=>'<div tabindex="-1" id="finding-'+data.findings.indexOf(f)+'" class="item">'+badge(f.id+' · '+f.severity,f.severity==='error'?'error':f.severity==='warn'?'warn':'')+' <code>'+h(f.file)+'</code><p>'+h(f.message)+'</p><details><summary>How to investigate</summary><p>Check the evidence with <code>agent-parity rules '+h(f.id)+'</code>. Preview available repairs with <code>agent-parity doctor</code>.</p></details></div>').join('');
 const last=data.runs[0];
 const sources=table(['Agent','Project instructions'],data.agents.map(a=>[h(a.name),h(a.instructions)]));
 return hero+'<div class="metrics">'+metric('Parity score',score+' / 100','Static estimate')+metric('Agents',data.agents.length,'In scope')+metric('Findings',data.findings.length,risk===1?'1 error':risk+' errors')+metric('Experiments',data.runs.length,'In history')+'</div>'+distribution(last)+'<div class="split">'+block('Project findings','Sorted by severity',findings||empty('No findings reported','The score only reflects detected issues.','<a href="#compare">Review sources →</a>'))+block('Instruction coverage','Selected at the project root',sources,'<a href="#compare">All sources →</a>')+'</div>';
}
function rate(r){const pct=r.total?Math.round(r.passed/r.total*100):0;return '<span class="rate"><progress aria-label="Passed" max="100" value="'+pct+'"></progress>'+pct+'%</span>'}
function run(){return data.runs.find(r=>r.id===selected)||data.runs[0]}
function picker(){return '<label>Run <select id="runId">'+data.runs.map((r,i)=>'<option value="'+h(r.id)+'" '+(r===run()?'selected':'')+'>#'+(data.runs.length-i)+' · '+date(r.time)+'</option>').join('')+'</select></label>'}
function compare(){
 const r=run(),cols={agent:'Agent',rate:'Pass rate',passed:'Passed',recovered:'Recovered',failed:'Failed',unrelated:'Unrelated',durationMs:'Time',costUsd:'Cost'};
 const val=x=>sort==='rate'?(x.total?x.passed/x.total:0):x[sort];
 const rank=r?table(Object.entries(cols).map(([k,v])=>'<button data-sort="'+k+'">'+v+(k===sort?(desc?' ↓':' ↑'):' ↕')+'</button>'),r.ranking.slice().sort((a,b)=>(typeof val(a)==='string'?val(a).localeCompare(val(b)):Number(val(a))-Number(val(b)))*(desc?-1:1)).map(x=>[h(x.agent),rate(x),h(x.passed)+' / '+h(x.total),h(x.recovered),h(x.failed),h(x.unrelated),h(x.durationMs)+' ms',x.costUsd==null?'Unknown':'$'+h(x.costUsd)])):empty('No experiments yet','Run the same tasks for each reference agent.',go('experiments','Create experiment'));
 return page('Compare agents','Separate measured task outcomes from estimated file visibility.')+block('Arena ranking','Select a column to sort. Recovery means a failed first attempt later passed.',rank,r?picker():'')+block('Project sources','Static estimate for this repository.',table(['Agent','Instructions','Skills','MCP'],data.agents.map(a=>[h(a.name),h(a.instructions),h(a.skills),h(a.mcp)])));
}
function live(){
 return page('Live activity','Events recorded by Studio. Time is shown in your local timezone.')+block('Session timeline','Latest event first',data.events.slice().sort((a,b)=>Date.parse(b.time)-Date.parse(a.time)).map(e=>'<div class="timeline item"><time>'+date(e.time)+'</time><span>'+h(e.message)+'</span></div>').join('')||empty('Waiting for activity','Start a run to see its recorded events.',go('experiments','New experiment')),badge(data.busy?'Running':'Idle',data.busy?'warn':'pass'));
}
function cases(){
 const rows=run().rows.filter(x=>(!onlyFailed||!x.passed||x.violations?.length)&&(x.agent+' '+x.task).toLowerCase().includes(taskFilter.toLowerCase()));
 by('cases').innerHTML=rows.length?table(['Agent','Task','Result','Tests passed','Unrelated','Time'],rows.map(x=>[h(x.agent),h(x.task),x.violations?.length?badge('Policy gap','error'):x.passed?badge(x.firstPass?'Passed':'Recovered','pass'):badge('Failed','error'),h(x.tests-x.failed)+' / '+h(x.tests),h(x.unrelated),h(x.durationMs)+' ms'])):empty('No matching tasks','Try another search or clear the filters.','<button id="clear">Clear filters</button>');
}
function experiments(){
 const r=run();
 return page('Experiments','Benchmark reference agents on isolated synthetic tasks.')+block('New Arena run','Each repetition evaluates the same task set. Your project stays unchanged.','<div class="actions filters"><label>Repetitions <select id="reps">'+[1,2,3,4,5].map(i=>'<option '+(reps===i?'selected':'')+'>'+i+'</option>').join('')+'</select></label><button class="primary" data-post="run" '+(data.busy||pending?'disabled':'')+'>'+(data.busy?'Running…':'Run experiment')+'</button><a href="#live">View live activity →</a></div>')+(r?block('Task results','Export includes the latest 30 runs.','<div class="actions filters"><input type="search" aria-label="Search tasks or agents" id="search" placeholder="Search tasks or agents" value="'+h(taskFilter)+'"><label><input type="checkbox" id="failed" '+(onlyFailed?'checked':'')+'> Failed only</label>'+exportLink+'</div><div id="cases"></div>',picker()):'');
}
function optimize(){
 const o=data.optimization,scored=o&&o.mode==='local-model'&&o.totalTrain>0&&o.totalValidation>0;
 return page('Optimize instructions','Review candidate rewrites before editing your instructions.')+block('Instruction review','Checks supported directives in AGENTS.md. Start Studio with --local NAME=PORT for model evaluation.','<div class="actions filters"><button class="primary" data-post="optimize" '+(data.busy||pending?'disabled':'')+'>Analyze instructions</button><a href="#live">View activity →</a></div>')+(o?block('Review notes',scored?'Local model evaluation':'Preview only · no model scores',o.issues.map(x=>'<div class="item">'+h(x)+'</div>').join('')||'<p>No issues reported.</p>')+block('Variants',scored?'Selection and validation are scored separately.':'Start a local model evaluation to compare outcomes.',o.variants.map(v=>'<div class="item"><div class="row"><strong>'+h(v.name)+'</strong>'+(scored?badge('Selection '+v.train+'/'+o.totalTrain+' · Validation '+v.validation+'/'+o.totalValidation):badge('Not evaluated'))+'</div><pre>'+h(v.text)+'</pre></div>').join('')+'<p>'+h(o.recommendation||'No recommendation yet.')+'</p>'):'');
}
const views={overview,compare,live,experiments,optimize};
function render(){
 if(!data)return;
 const active=document.activeElement,focusId=active.id,sortKey=active.dataset.sort;
 const caret=active.id==='search'?active.selectionStart:null;
 app.innerHTML='<div class="crumb"><a href="#overview">Projects</a><span>/</span><b>'+h(data.project)+'</b><span>/</span>'+h(document.querySelector('nav a[aria-current]')?.textContent)+'</div>'+views[current]();
 if(current==='live')app.insertAdjacentHTML('beforeend','<p>Record synthetic client evidence in the terminal with <code>agent-parity session</code>.</p>');
 if(by('cases'))cases();
 if(focusId&&by(focusId)){by(focusId).focus({preventScroll:true});if(caret!==null&&focusId==='search')by(focusId).setSelectionRange(caret,caret)}
 else if(sortKey)Array.from(app.querySelectorAll('[data-sort]')).find(x=>x.dataset.sort===sortKey)?.focus({preventScroll:true});
}
function menu(open){document.body.classList.toggle('open',open);by('menu').setAttribute('aria-expanded',String(open))}
by('menu').onclick=()=>menu(!document.body.classList.contains('open'));
document.addEventListener('click',e=>{if(!e.target.closest('#menu,#quick')&&(!e.target.closest('aside')||e.target.closest('a')))menu(false)});
by('theme').onclick=()=>{const dark=document.documentElement.dataset.theme!=='dark';document.documentElement.dataset.theme=dark?'dark':'light';by('theme').setAttribute('aria-pressed',String(dark));try{localStorage.setItem('appearance',dark?'dark':'light')}catch{}};
try{if(localStorage.getItem('appearance')==='dark')by('theme').click()}catch{}
if(!navigator.platform.includes('Mac'))by('quick').querySelector('kbd').textContent='Ctrl K';
function matches(){
 const q=by('lookup').value.trim().toLowerCase();
 const links=Array.from(document.querySelectorAll('nav a'),a=>({url:a.hash,label:a.textContent}));
 (data?.findings||[]).forEach((f,i)=>links.push({url:'#overview',label:f.id+' · '+f.file+' · '+f.message,index:i}));
 by('matches').innerHTML=links.filter(a=>a.label.toLowerCase().includes(q)).slice(0,8).map(a=>'<a href="'+a.url+'" data-hit="'+(a.index??'')+'">'+h(a.label)+'</a>').join('')||'<p>No results. Try a filename or rule ID.</p>';
}
by('quick').onclick=()=>{by('lookup').value='';matches();by('palette').showModal();by('lookup').focus()};
by('lookup').oninput=matches;by('closeDialog').onclick=()=>by('palette').close();
by('matches').onclick=e=>{const a=e.target.closest('a');if(!a)return;e.preventDefault();by('palette').close();menu(false);location.hash=a.hash;route();if(a.dataset.hit!==''){const item=by('finding-'+a.dataset.hit);item?.focus();item?.scrollIntoView({block:'center'})}};
document.addEventListener('keydown',e=>{
 if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){e.preventDefault();by('quick').click()}
 if(e.key==='Escape')menu(false);
 if(!by('palette').open)return;
 if(e.key==='Enter'&&e.target===by('lookup')){e.preventDefault();by('matches').querySelector('a')?.click()}
 if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();const controls=[by('lookup'),...by('matches').querySelectorAll('a')];controls[(controls.indexOf(document.activeElement)+(e.key==='ArrowDown'?1:-1)+controls.length)%controls.length].focus()}
});
function route(){
 current=Object.hasOwn(views,location.hash.slice(1))?location.hash.slice(1):'overview';
 document.querySelectorAll('nav a').forEach(a=>{if(a.hash==='#'+current)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
 render();
}
function problem(message){by('error').textContent=message;by('error').hidden=!message}
let offline=false;
async function sync(){
 if(loading)return;loading=true;
 try{
 const response=await fetch('state',{cache:'no-store'});
 if(!response.ok)throw Error();
 const next=await response.json(),key=JSON.stringify(next);
 if(offline){problem('');offline=false}
 statusEl.removeAttribute('data-down');
 statusEl.textContent=next.busy?'Running':'Connected';
 if(key!==snapshot){
 next.runs.sort((a,b)=>Date.parse(b.time)-Date.parse(a.time));
 data=next;render();snapshot=key;
 }
 }catch{
 offline=true;statusEl.dataset.down='';statusEl.textContent='Offline';problem('Studio is disconnected. Check the terminal. Retrying automatically.');
 }finally{loading=false}
}
app.addEventListener('change',e=>{
 const t=e.target;
 if(t.id==='runId'){selected=t.value;render()}
 if(t.id==='reps')reps=Number(t.value);
 if(t.id==='failed'){onlyFailed=t.checked;cases()}
});
app.addEventListener('input',e=>{if(e.target.id==='search'){taskFilter=e.target.value;cases()}});
app.addEventListener('click',async e=>{
 if(e.target.closest('[data-latest]'))selected='';
 const b=e.target.closest('button');if(!b)return;
 if(b.dataset.sort){desc=sort===b.dataset.sort?!desc:b.dataset.sort!=='agent';sort=b.dataset.sort;render();return}
 if(b.id==='clear'){onlyFailed=false;taskFilter='';render();by('search').focus();return}
 if(!b.dataset.post||pending||data.busy)return;
 const action=b.dataset.post;pending=true;b.disabled=true;b.textContent='Starting…';problem('');
 try{
 const response=await fetch(action,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(action==='run'?{repetitions:reps}:{})});
 if(!response.ok)throw Error();
 if(action==='run')selected=''
 }catch{problem('Could not start this job. Check live activity and retry when Studio is idle.')}
 finally{pending=false;snapshot='';await sync();render()}
});
window.addEventListener('hashchange',route);route();sync();setInterval(sync,1600);
</script></body></html>`;
}
//# sourceMappingURL=studio-ui.js.map