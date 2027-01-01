import * as online from "./online.js";
window.parityOnline=online;

'use strict';
const web=window.parityOnline;
const by=id=>document.getElementById(id),app=by('app'),statusEl=by('status');
const h=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const date=t=>isNaN(Date.parse(t))?h(t):h(new Date(t).toLocaleString());
const badge=(label,type='')=>'<span class="tag '+type+'">'+h(label)+'</span>';
const metric=(name,value,note)=>'<div class="metric"><div class="label">'+h(name)+'</div><b>'+h(value)+'</b><small>'+h(note)+'</small></div>';
const table=(cols,rows)=>'<div class="scroll" tabindex="0"><table><thead><tr>'+cols.map(c=>'<th scope="col">'+c+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
const block=(title,subtitle,body,action='')=>'<section class="card"><div class="row"><div><h2>'+h(title)+'</h2><p>'+h(subtitle)+'</p></div>'+action+'</div>'+body+'</section>';
const empty=(title,text,link='')=>'<div class="empty"><h3>'+h(title)+'</h3><p>'+h(text)+'</p>'+link+'</div>';
const go=(tab,label)=>'<a class="button primary" href="#'+tab+'">'+label+' →</a>';
const page=(title,text)=>'<h1>'+title+'</h1>';
const exportLink=web?'<button id="exportRecords">Export JSONL ↓</button>':'<a class="button" download href="export">Export JSONL ↓</a>';
let data=null,current='overview',selected='',reps=1,sort='rate',desc=true,taskFilter='',onlyFailed=false,pending=false,loading=false,snapshot='';
function distribution(last){
 if(!last)return '';
 const legend='<div class="legend"><span><i class="first"></i>First pass</span><span><i class="retry"></i>Recovered</span><span><i class="missed"></i>Failed</span></div>';
 const bars=last.ranking.map(r=>{
 const ok=last.rows.filter(x=>x.agent===r.agent&&x.passed&&!x.violations?.length),first=ok.filter(x=>x.firstPass).length,retry=ok.length-first;
 const a=100*first/r.total,b=100*retry/r.total;
 return '<div class="bar"><strong>'+h(r.agent)+'</strong><svg viewBox="0 0 100 1" preserveAspectRatio="none" role="img" aria-label="'+first+' first pass, '+retry+' recovered, '+r.failed+' failed"><title>'+first+' first pass · '+retry+' recovered · '+r.failed+' failed</title><rect width="100" height="1" fill="#c9cdd5"/><rect width="'+a+'" height="1" fill="#2175d9"/><rect x="'+a+'" width="'+b+'" height="1" fill="#f6821f"/></svg><span>'+h(r.passed)+' / '+h(r.total)+'</span></div>';
 }).join('');
 return block('Latest experiment',date(last.time)+' · '+h(last.suite||'Arena'),'<div class="bars">'+bars+'</div><p><a href="#experiments" data-latest>Task results →</a></p>',legend)
}
function sample(){
 if(!web)return '';
 if(data.imported)return '<div class="card"><div class="row"><div><h2>Report open in this tab</h2><p>No upload · Read-only snapshot · Experiments use separate synthetic tasks</p></div><button id="changeDemo">Close report</button></div></div>';
 const ok=data.fixed;
 return '<section class="sample"><div>'+badge('Sample project')+'<h2>'+(ok?'Claude and Codex both find AGENTS.md':'Claude misses a rule Codex can see')+'</h2><p>'+(ok?'The sample import resolves the visibility gap.':'Mentioning AGENTS.md in a sentence does not import it.')+'</p><div class="actions"><button id="changeDemo" class="'+(ok?'':'primary')+'">'+(ok?'Reset example':'Apply sample fix')+'</button><a href="tutorial.html" target="_blank" rel="noreferrer">Tutoriel en français ↗</a></div></div><pre><b>CLAUDE.md</b>\n'+(ok?'<span class="added">+ @AGENTS.md</span>':'')+'  See AGENTS.md\n\n<b>AGENTS.md</b>\n  Use pnpm.\n  Use snake_case for variable names.</pre></section>'
}
function overview(){
 const score=Math.min(100,Math.max(0,Number(data.score)||0)),risk=data.findings.filter(f=>f.severity==='error').length;
 const hero='<div class="hero row"><div><h1>Project overview</h1></div><div class="actions">'+(web?'<button id="openReport">Open report</button>':'<a class="button" href="#compare">Compare agents</a>')+'<a class="button primary" href="#experiments">＋ New experiment</a></div></div>';
 const findings=data.findings.slice().sort((a,b)=>['error','warn','info'].indexOf(a.severity)-['error','warn','info'].indexOf(b.severity)).map(f=>{
 const id=data.findings.indexOf(f);
 return '<div tabindex="-1" id="finding-'+id+'" class="item"><div class="row">'+badge(f.severity==='error'?'Error':f.severity==='warn'?'Warning':'Info',f.severity==='error'?'error':f.severity==='warn'?'warn':'')+'<code>'+h(f.file)+(f.line?':'+h(f.line):'')+'</code><button class="issue" data-issue="'+id+'" aria-label="Details for '+h(f.id)+'">'+h(f.id)+' ›</button></div><p>'+h(f.message)+'</p></div>'
 }).join('');
 const last=data.runs[0];
 const sources=table(['Agent','Project instructions'],data.agents.map(a=>[h(a.name),h(a.instructions)]));
 return hero+sample()+'<div class="metrics">'+metric('Parity score',score+' / 100','Static estimate')+metric('Agents',data.agents.length,'In scope')+metric('Findings',data.findings.length,risk===1?'1 error':risk+' errors')+metric('Experiments',data.runs.length,'In history')+'</div>'+distribution(last)+'<div class="split">'+block('Project findings','',findings||empty('No findings reported','','<a href="#compare">Sources →</a>'))+block('Instruction coverage','Project root',sources,'<a href="#compare">All sources →</a>')+'</div>';
}
function rate(r){const pct=r.total?Math.round(r.passed/r.total*100):0;return '<span class="rate"><progress aria-label="Passed" max="100" value="'+pct+'"></progress>'+pct+'%</span>'}
function run(){return data.runs.find(r=>r.id===selected)||data.runs[0]}
function picker(){return '<label>Run <select id="runId">'+data.runs.map((r,i)=>'<option value="'+h(r.id)+'" '+(r===run()?'selected':'')+'>#'+(data.runs.length-i)+' · '+date(r.time)+'</option>').join('')+'</select></label>'}
function compare(){
 const r=run(),cols={agent:'Agent',rate:'Pass rate',passed:'Passed',recovered:'Recovered',failed:'Failed',unrelated:'Unrelated',durationMs:'Time',costUsd:'Cost'};
 const val=x=>sort==='rate'?(x.total?x.passed/x.total:0):x[sort];
 const rank=r?table(Object.entries(cols).map(([k,v])=>'<button data-sort="'+k+'">'+v+(k===sort?(desc?' ↓':' ↑'):' ↕')+'</button>'),r.ranking.slice().sort((a,b)=>(typeof val(a)==='string'?val(a).localeCompare(val(b)):Number(val(a))-Number(val(b)))*(desc?-1:1)).map(x=>[h(x.agent),rate(x),h(x.passed)+' / '+h(x.total),h(x.recovered),h(x.failed),h(x.unrelated),h(x.durationMs)+' ms',x.costUsd==null?'Unknown':'$'+h(x.costUsd)])):empty('No experiments yet','',go('experiments','Create experiment'));
 return page('Compare agents','')+block('Arena ranking','Final outcomes per agent',rank,r?picker():'')+block('Project sources','Static estimate',table(['Agent','Instructions','Skills','MCP'],data.agents.map(a=>[h(a.name),h(a.instructions),h(a.skills),h(a.mcp)])));
}
function live(){
 return page('Live activity','')+block('Session timeline','Latest event first',data.events.slice().sort((a,b)=>Date.parse(b.time)-Date.parse(a.time)).map(e=>'<div class="timeline item"><time>'+date(e.time)+'</time><span>'+h(e.message)+'</span></div>').join('')||empty('Waiting for activity','',go('experiments','New experiment')),badge(data.busy?'Running':'Idle',data.busy?'warn':'pass'));
}
function cases(){
 const rows=run().rows.filter(x=>(!onlyFailed||!x.passed||x.violations?.length)&&(x.agent+' '+x.task).toLowerCase().includes(taskFilter.toLowerCase()));
 by('cases').innerHTML=rows.length?table(['Agent','Task','Trial','Result','Tests passed','Unrelated','Time'],rows.map(x=>[h(x.agent),'<button class="inline" data-task="'+run().rows.indexOf(x)+'">'+h(x.task)+' ›</button>',h(x.trial),x.violations?.length?badge('Policy gap','error'):x.passed?badge(x.firstPass?'Passed':'Recovered','pass'):badge('Failed','error'),h(x.tests-x.failed)+' / '+h(x.tests),h(x.unrelated),h(x.durationMs)+' ms'])):empty('No matching tasks','','<button id="clear">Clear filters</button>');
}
function experiments(){
 const r=run();
 return page('Experiments','')+block('New Arena run','6 tasks · 2 reference agents · isolated workspace','<div class="actions filters"><label>Repetitions <select id="reps">'+[1,2,3,4,5].map(i=>'<option '+(reps===i?'selected':'')+'>'+i+'</option>').join('')+'</select></label><button class="primary" data-post="run" '+(data.busy||pending?'disabled':'')+'>'+(data.busy?'Running…':'Run experiment')+'</button><a href="#live">Live activity →</a></div>')+(r?block('Task results','','<div class="actions filters"><input type="search" aria-label="Search tasks or agents" id="search" placeholder="Search tasks or agents" value="'+h(taskFilter)+'"><label><input type="checkbox" id="failed" '+(onlyFailed?'checked':'')+'> Failed only</label>'+exportLink+'</div><div id="cases"></div>',picker()):'');
}
function optimize(){
 const o=data.optimization,scored=o&&o.mode==='local-model'&&o.totalTrain>0&&o.totalValidation>0;
 return page('Optimize instructions','')+block('Instruction review',web?'Sample AGENTS.md · template preview only · no model calls':'AGENTS.md · Package manager and naming conventions','<div class="actions filters"><button class="primary" data-post="optimize" '+(data.busy||pending?'disabled':'')+'>Analyze instructions</button><a href="#live">View activity →</a></div>')+(o?block('Review notes',scored?'Local model evaluation':'Preview only · no model scores',o.issues.map(x=>'<div class="item">'+h(x)+'</div>').join('')||'<p>No issues reported.</p>')+block('Variants',scored?'Selection and validation are scored separately.':'Preview only',o.variants.map(v=>'<div class="item"><div class="row"><strong>'+h(v.name)+'</strong>'+(scored?badge('Selection '+v.train+'/'+o.totalTrain+' · Validation '+v.validation+'/'+o.totalValidation):badge('Not evaluated'))+'</div><pre>'+h(v.text)+'</pre></div>').join('')+'<p>'+h(o.recommendation||'No validated change.')+'</p>'):'');
}
const views={overview,compare,live,experiments,optimize};
function render(){
 if(!data)return;
 const active=document.activeElement,focusId=active.id,sortKey=active.dataset.sort;
 const caret=active.id==='search'?active.selectionStart:null;
 app.innerHTML='<div class="crumb"><a href="#overview">Workspace</a><span>/</span><b>'+h(data.project)+'</b><span>/</span>'+h(document.querySelector('nav a[aria-current]')?.textContent)+'</div>'+views[current]();
 if(!web&&current==='live')app.insertAdjacentHTML('beforeend','<p>Client probes · <code>agent-parity session</code>.</p>');
 if(by('cases'))cases();
 if(focusId&&by(focusId)){by(focusId).focus({preventScroll:true});if(caret!==null&&focusId==='search')by(focusId).setSelectionRange(caret,caret)}
 else if(sortKey)Array.from(app.querySelectorAll('[data-sort]')).find(x=>x.dataset.sort===sortKey)?.focus({preventScroll:true});
}
function menu(open){document.body.classList.toggle('open',open);by('menu').setAttribute('aria-expanded',String(open))}
const small=()=>matchMedia('(max-width:850px)').matches;
by('menu').onclick=()=>{if(small())menu(!document.body.classList.contains('open'));else{document.body.classList.toggle('closed');by('menu').setAttribute('aria-expanded',String(!document.body.classList.contains('closed')))}};
by('menu').setAttribute('aria-expanded',String(!small()));
let sequence='',since=0;
by('hotkeys').onclick=()=>by('keys').showModal();
document.querySelectorAll('[data-close]').forEach(x=>x.onclick=()=>x.closest('dialog').close());
const detail=(label,text)=>'<h3>'+h(label)+'</h3><p>'+h(text)+'</p>';
function showDetail(title,text){by('detailtitle').textContent=title;by('body').innerHTML=text;by('inspect').showModal()}
by('body').onclick=async e=>{if(e.target.id!=='copy')return;try{await navigator.clipboard.writeText(by('command').textContent);e.target.textContent='Copied'}catch{const sel=getSelection();sel.selectAllChildren(by('command'));e.target.textContent='Selected'}};

document.addEventListener('click',e=>{if(small()&&!e.target.closest('#menu,#quick')&&(!e.target.closest('aside')||e.target.closest('a')))menu(false)});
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
 if(by('keys').open||by('inspect').open)return;
 if(!by('palette').open&&by('shortcuts').checked&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&!e.target.closest('input,textarea,select,[contenteditable]')){
 const key=e.key.toLowerCase(),combo=performance.now()-since<1000?sequence+key:key;since=performance.now();sequence=key;
 if(key==='?'||key==='/'||combo==='gh'||combo==='ts'){
 e.preventDefault();sequence='';
 if(key==='?')by('hotkeys').click();else if(key==='/')by('quick').click();else if(combo==='gh')location.hash='overview';else by('menu').click();return
 }}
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
 const response=web?{ok:true,json:web.snapshot}:await fetch('state',{cache:'no-store'});
 if(!response.ok)throw Error();
 const next=await response.json(),key=JSON.stringify(next);
 if(offline){problem('');offline=false}
 statusEl.removeAttribute('data-down');
 statusEl.textContent=next.busy?'Running':web?'Browser only':'Connected';
 if(key!==snapshot){
 next.runs.sort((a,b)=>Date.parse(b.time)-Date.parse(a.time));
 data=next;render();snapshot=key;
 }
 }catch{
 offline=true;statusEl.dataset.down='';statusEl.textContent='Offline';problem('Studio is disconnected. Check the terminal. Retrying automatically.');
 }finally{loading=false}
}
by('fileReport').onchange=async e=>{
 const f=e.target.files[0];if(!f||!web)return;e.target.value='';
 try{await web.openReport(f);problem('');await sync()}catch{problem('Invalid file. Open an agent-parity --json report (2 MiB maximum).')}
};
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
 if(web&&b.id==='openReport'){
 showDetail('Open a local report','<p>Generate a snapshot in your repository. Only the selected JSON is read, in memory. Nothing is uploaded.</p><pre>npx agent-parity --json --fail-on none &gt; report.json</pre><button id="browseFile" class="primary">Choose JSON file</button>');by('browseFile').onclick=()=>{by('inspect').close();by('fileReport').click()};return}
 if(web&&b.id==='changeDemo'){web.changeDemo();problem('');await sync();by('changeDemo')?.focus();return}
 if(web&&b.id==='exportRecords'){web.download();return}
 if(b.dataset.issue!==undefined){
 const f=data.findings[Number(b.dataset.issue)];
 showDetail(f.id+' · '+f.file,'<p>'+h(f.message)+'</p>'+detail('Affected agents',f.agents.join(', ')||'Project')+(f.detail?detail('Evidence',f.detail):'')+'<h3>'+(f.preview?'Repair preview':'Rule reference')+'</h3><pre id="command">'+(f.preview?'agent-parity doctor':'agent-parity rules '+h(f.id))+'</pre><button id="copy">Copy command</button>');return
 }
 if(b.dataset.task!==undefined){
 const r=run().rows[Number(b.dataset.task)];
 showDetail(r.task+' · '+r.agent,detail('Instruction',r.instruction)+'<h3>First submission</h3><pre>'+h(r.answer)+'</pre>'+(r.error?detail(r.passed?'First failure':'Failure',r.error):'')+(r.correction?'<h3>Retry</h3><pre>'+h(r.correction)+'</pre>':'')+detail('Final checks',(r.tests-r.failed)+' / '+r.tests+' passed')+(r.violations?.length?detail('Policy exceptions',r.violations.map(v=>v.policy+' · '+v.status).join(', ')):''));
 return
 }
 if(b.dataset.sort){desc=sort===b.dataset.sort?!desc:b.dataset.sort!=='agent';sort=b.dataset.sort;render();return}
 if(b.id==='clear'){onlyFailed=false;taskFilter='';render();by('search').focus();return}
 if(!b.dataset.post||pending||data.busy)return;
 const action=b.dataset.post;pending=true;b.disabled=true;b.textContent='Starting…';problem('');
 try{
 if(web){await new Promise(r=>setTimeout(r,20));web.execute(action,reps);if(action==='run'){selected='';onlyFailed=false;taskFilter=''}return}
 const response=await fetch(action,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(action==='run'?{repetitions:reps}:{})});
 if(!response.ok)throw Error();
 if(action==='run')selected=''
 }catch{problem('Could not start this job. Check live activity and retry when Studio is idle.')}
 finally{pending=false;snapshot='';await sync();render()}
});
window.addEventListener('hashchange',route);route();sync();if(!web)setInterval(sync,1600);
