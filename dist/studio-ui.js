/** Standalone Studio shell. Project and experiment data enter through GET state only. */
export function studioHtml(nonce) {
    if (!/^[a-zA-Z0-9+/_=-]+$/.test(nonce))
        throw new Error("Invalid Studio nonce");
    return String.raw `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Agent Parity Studio</title>
<style nonce="${nonce}">
*{box-sizing:border-box}body{margin:0;background:#f4f6fa;color:#131f39;font:15px/1.53 -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}a{color:#2245b0;text-decoration:none}a:hover{text-decoration:underline}
.wrap{width:min(1160px,93%);margin:auto}header{background:#101a31;color:white}header .wrap,.brand,.row,nav,.actions{display:flex;align-items:center;gap:14px;flex-wrap:wrap}
header .wrap,.row{justify-content:space-between}.brand{font-weight:750;font-size:18px;letter-spacing:-.7px;gap:8px}.brand span{color:#a7b6d5;font-weight:450}
nav{gap:4px}nav a{font-size:14px;color:#c2cee7;font-weight:550;padding:23px 15px 20px;border-bottom:3px solid transparent}nav a[aria-current]{color:white;border-color:#76edc8}
#status{font-size:12px;color:#dce7ff}#status:before,.pip:before{content:'';display:inline-block;width:7px;height:7px;border-radius:50%;background:#76edc8;margin-right:8px}#status[data-down]:before{background:#ff986a}
main{padding:34px 0 64px}h1,h2,h3,p{margin:0;overflow-wrap:anywhere}h1{font-size:clamp(28px,4vw,40px);letter-spacing:-1.6px;line-height:1.2}h2{font-size:19px;letter-spacing:-.45px}h3{font-size:15px}p,small,.quiet{color:#586782}p{margin-top:5px}
.label,th{font:650 11px/1.5 ui-monospace,Menlo,monospace;text-transform:uppercase;letter-spacing:1.1px;color:#51627f}.label{margin-bottom:8px}
.hero{background:radial-gradient(ellipse at 82% 10%,#244b7a 0,transparent 58%),linear-gradient(112deg,#142240,#12213f);border-radius:20px;position:relative;overflow:hidden;padding:32px 38px;color:white}
.hero .label{color:#85eed1}.hero p{color:#d2dff4;max-width:560px}.hero .actions{margin-top:22px}.hero>div{position:relative;max-width:70%}.hero .mesh{position:absolute;right:0;bottom:0;height:100%;width:61%;opacity:.48;pointer-events:none}
.hero .dial{width:182px;margin-right:3%;max-width:32%}.dial text{fill:white;text-anchor:middle;font-weight:650;font-size:45px;letter-spacing:-2px}.dial text.score{letter-spacing:1px;font-size:11px;fill:#dce7ff}
.button,button,select,input{font:inherit;font-size:14px;color:#192945;padding:10px 15px;line-height:1.45;background:white;border-radius:9px;border:1px solid #c9d2e3;max-width:100%}button,.button{font-weight:620;cursor:pointer;display:inline-block}.primary{color:white;background:#2d4dcc;border-color:#2d4dcc}.hero .primary{background:#81efd1;border-color:#81efd1;color:#10243f}.hero .alt{color:white;font-weight:560;font-size:14px}
button:hover,.button:hover{filter:brightness(.94);text-decoration:none}button:disabled{opacity:.55;cursor:wait}:focus-visible{outline:3px solid #d87e06;outline-offset:3px}
.card,.metric{background:white;border:1px solid #dce3ee;box-shadow:0 2px 3px #12265004;border-radius:15px;min-width:0}.card{padding:23px;margin-top:20px}.metrics,.split{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px;margin-top:18px}.metric{padding:17px 21px}.metric b{font-size:27px;line-height:1.2;letter-spacing:-1px;margin-right:9px}.split{grid-template-columns:1.35fr 1fr}.split>.card{margin-top:0}
.scroll{overflow:auto;margin-top:16px}table{width:100%;text-align:left;border-collapse:collapse;font-size:14px;font-variant-numeric:tabular-nums}th,td{border-bottom:1px solid #e6ebf4;padding:12px 10px}td{vertical-align:middle;overflow-wrap:anywhere;min-width:75px}td:first-child{font-weight:600;min-width:130px}tr:last-child td{border:0}tbody tr:hover{background:#f7f9ff}th{white-space:nowrap;background:#f7f9fc}th button{border:none;background:none;padding:0;font:inherit;color:#2047b9;text-transform:inherit}
.item{border-top:1px solid #e5eaf2;padding:15px 0;overflow-wrap:anywhere}.item:first-of-type{margin-top:13px}.item:last-child{padding-bottom:0}.tag{display:inline-block;border-radius:6px;padding:3px 8px;font-size:12px;line-height:1.4;font-weight:650;background:#edf2ff;color:#2d4aaa}.pass{background:#dbf8ed;color:#006248}.error{background:#ffebe6;color:#9e311b}.warn{background:#fff1cf;color:#805413}
code,time,pre{font:13px/1.55 ui-monospace,Menlo,monospace;overflow-wrap:anywhere}pre{white-space:pre-wrap;background:#f4f7fc;padding:14px;border-radius:8px}time{color:#526280}.empty{padding:22px 0 8px}.empty p{margin-bottom:15px}.actions{gap:12px}.filters{margin-top:16px}.filters input{flex:1;min-width:140px}#error{background:#ffebe6;color:#892817;padding:12px;border-radius:8px;margin-bottom:18px}label{font-size:14px;font-weight:600}select{font-weight:450}.timeline{display:grid;grid-template-columns:minmax(95px,auto) 1fr;gap:14px}.timeline span{border-left:2px solid #97c4ee;padding-left:14px}.rate{display:flex;gap:8px;align-items:center;white-space:nowrap}progress{width:66px;accent-color:#196f66;height:12px}
footer{padding:20px 0;border-top:1px solid #dae1ed;font-size:13px;color:#536684}summary{cursor:pointer;font-weight:600}summary:hover{color:#2d4dcc}
@media(max-width:980px){header .wrap{padding-top:15px;gap:5px}nav{order:3;width:100%;justify-content:space-between}nav a{padding:12px 6px}.hero{padding:25px}.hero .dial{margin:0}.split{grid-template-columns:1fr}}
@media(max-width:680px){main{padding-top:18px}.hero{padding:20px}.hero>div{max-width:100%}.hero .dial{width:114px;order:-1}.hero .mesh{width:100%}.metrics{gap:7px}.metric{padding:12px 9px}.metric b{display:block;font-size:22px}.metric .label{font-size:10px;letter-spacing:.3px}.card{padding:16px}.brand{font-size:16px}.brand svg{width:26px}nav{gap:0}nav a{font-size:12px;padding:12px 1px}.actions{gap:9px}#status{font-size:11px}.row{gap:10px}td{min-width:95px}.timeline{grid-template-columns:1fr;gap:4px}.dial text.score{font-size:14px}}
@media(prefers-reduced-motion:no-preference){button,.button{transition:filter .15s}}
</style></head>
<body><header><div class="wrap"><div class="brand"><svg aria-hidden="true" width="32" height="32" viewBox="0 0 32 32"><rect width="32" height="32" fill="#80efd1" rx="9"/><path d="M7 22L15 8H20L12 22ZM16 22L22 12L25 17L22 22Z" fill="#14233e"/></svg>Agent Parity <span>Studio</span></div>
<nav aria-label="Studio"><a href="#overview">Overview</a><a href="#compare">Compare</a><a href="#live">Live</a><a href="#experiments">Experiments</a><a href="#optimize">Optimize</a></nav><span id="status" role="status">Connecting</span></div></header>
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
const page=(title,text)=>'<div class="label">'+h(data.project)+'</div><h1>'+title+'</h1><p>'+text+'</p>';
const exportLink='<a class="button" download href="export">Export JSONL ↓</a>';
let data=null,current='overview',selected='',reps=1,sort='rate',desc=true,taskFilter='',onlyFailed=false,pending=false,loading=false,snapshot='';
function mesh(){
 let paths='';for(let i=0;i<19;i++)paths+='<path d="M0 '+(252-i*3)+' C170 '+(220-i*8)+' 310 '+(38+i*15)+' 458 '+(127-i*3)+' S650 '+(90-i*9)+' 740 '+(15+i*8)+'" />';
 return '<svg class="mesh" aria-hidden="true" viewBox="0 0 740 250" preserveAspectRatio="none" fill="none" stroke="#6ad9e3" stroke-width=".75">'+paths+'</svg>';
}
function overview(){
 const score=Math.min(100,Math.max(0,Number(data.score)||0)),risk=data.findings.filter(f=>f.severity==='error').length;
 const hero='<div class="hero row">'+mesh()+'<div><div class="label">Project overview</div><h1>'+h(data.project)+'</h1><p>Static analysis of project instructions. The score counts reported issues and cannot confirm model behavior.</p><div class="actions">'+go('experiments','New experiment')+'<a class="alt" href="#compare">Compare agents ↗</a></div></div><svg class="dial" viewBox="0 0 180 180" role="img" aria-label="Parity score '+score+' out of 100"><circle cx="90" cy="90" r="79" fill="#162844" stroke="#365272" stroke-width="9"/><circle cx="90" cy="90" r="79" fill="none" stroke="#81efd1" stroke-width="9" pathLength="100" stroke-dasharray="'+score+' 100" transform="rotate(-90 90 90)" stroke-linecap="round"/><text x="90" y="98">'+score+'</text><text x="90" y="121" class="score">PARITY / 100</text></svg></div>';
 const findings=data.findings.slice().sort((a,b)=>['error','warn','info'].indexOf(a.severity)-['error','warn','info'].indexOf(b.severity)).map(f=>'<div class="item">'+badge(f.id+' · '+f.severity,f.severity==='error'?'error':f.severity==='warn'?'warn':'')+' <code>'+h(f.file)+'</code><p>'+h(f.message)+'</p></div>').join('');
 const last=data.runs[0];
 return hero+'<div class="metrics">'+metric('Agents',data.agents.length,'in scope')+metric('Findings',data.findings.length,risk===1?'1 error':risk+' errors')+metric('Experiments',data.runs.length,'in history')+'</div><div class="split">'+block('Project findings','Highest severity first',findings||empty('No findings reported','Inspect the available sources before assuming coverage.','<a href="#compare">Review project sources →</a>'))+block('Latest experiment',last?String(new Date(last.time).toLocaleString()):'Synthetic coding tasks',last?table(['Agent','Pass rate'],last.ranking.map(r=>[h(r.agent),rate(r)]))+'<p><a href="#compare">Inspect results →</a></p>':empty('Ready for a first run','Compare reference agents on the same tasks without changing your project.',go('experiments','Set up a run')))+'</div>';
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
 return page('Experiments','Benchmark reference agents on isolated synthetic tasks.')+block('New Arena run','Each repetition evaluates the same task set. Your project stays unchanged.','<div class="actions filters"><label>Repetitions <select id="reps">'+[1,2,3,4,5].map(i=>'<option '+(reps===i?'selected':'')+'>'+i+'</option>').join('')+'</select></label><button class="primary" data-post="run" '+(data.busy||pending?'disabled':'')+'>'+(data.busy?'Running…':'Run experiment')+'</button><a href="#live">View live activity →</a></div>')+(r?block('Task results','Export includes all recorded runs.','<div class="actions filters"><input type="search" aria-label="Search tasks or agents" id="search" placeholder="Search tasks or agents" value="'+h(taskFilter)+'"><label><input type="checkbox" id="failed" '+(onlyFailed?'checked':'')+'> Failed only</label>'+exportLink+'</div><div id="cases"></div>',picker()):'');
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
 app.innerHTML=views[current]();
 if(current==='live')app.insertAdjacentHTML('beforeend','<p>Inspect recorded sessions in the terminal with <code>agent-parity session</code>.</p>');
 if(by('cases'))cases();
 if(focusId&&by(focusId)){by(focusId).focus({preventScroll:true});if(caret!==null&&focusId==='search')by(focusId).setSelectionRange(caret,caret)}
 else if(sortKey)Array.from(app.querySelectorAll('[data-sort]')).find(x=>x.dataset.sort===sortKey)?.focus({preventScroll:true});
}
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