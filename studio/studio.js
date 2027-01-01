import * as online from "./online.js";
window.parityOnline=online;

'use strict';
const web=window.parityOnline;
const french={"Toggle sidebar":"Afficher ou masquer le volet","Toggle navigation":"Afficher ou masquer la navigation","Toggle dark mode":"Changer de thème","Tutorial ↗":"Tutoriel ↗","Public Arena ↗":"Arena publique ↗","Connecting":"Connexion…","Quick search":"Recherche rapide","Project":"Projet","Overview":"Vue d’ensemble","Compare agents":"Comparer les agents","Live activity":"Activité en direct","Evaluation":"Évaluation","Experiments":"Expériences","Optimize rules":"Optimiser les règles","Compare styles":"Comparer les styles","Full tutorial":"Tutoriel complet","Keyboard shortcuts":"Raccourcis clavier","Close search":"Fermer la recherche","Find a page or a finding":"Trouver une page ou un signalement","Search pages, findings or files…":"Chercher une page, un signalement ou un fichier…","Close shortcuts":"Fermer les raccourcis","Close panel":"Fermer le panneau","Single-key shortcuts":"Raccourcis à une touche","Close details":"Fermer les détails","Reading local project…":"Lecture du projet…","Local workspace":"Espace local","Browser workspace":"Espace dans le navigateur","First pass":"Du premier coup","Recovered":"Après correction","Failed":"Échec","first pass":"du premier coup","recovered":"après correction","failed":"échecs","Latest experiment":"Dernière expérience","Task results →":"Résultats par tâche →","Report open in this tab":"Rapport ouvert dans cet onglet","No upload · Read-only snapshot · Experiments use separate synthetic tasks":"Lecture locale sans envoi. Les expériences utilisent des tâches fictives distinctes.","Close report":"Fermer le rapport","Sample project":"Projet exemple","Claude and Codex both find AGENTS.md":"Claude et Codex trouvent AGENTS.md","Claude misses a rule Codex can see":"Codex voit une règle qui échappe à Claude","The sample import resolves the visibility gap.":"L’import rend les consignes accessibles aux deux agents.","Mentioning AGENTS.md in a sentence does not import it.":"Citer AGENTS.md dans une phrase ne suffit pas à l’importer.","Reset example":"Réinitialiser l’exemple","Apply sample fix":"Appliquer la correction","Project overview":"Vue d’ensemble du projet","Open report":"Ouvrir un rapport","＋ New experiment":"＋ Nouvelle expérience","Details for":"Détails de","Error":"Erreur","Warning":"Avertissement","Project instructions":"Consignes du projet","Parity score":"Score de parité","Static estimate":"Estimation statique","In scope":"Pris en compte","Findings":"Signalements","1 error":"1 erreur","errors":"erreurs","In history":"Dans l’historique","Project findings":"Signalements du projet","No findings reported":"Aucun problème signalé","Instruction coverage":"Couverture des consignes","Project root":"Racine du projet","All sources →":"Toutes les sources →","Run":"Exécution","Pass rate":"Taux de réussite","Passed":"Réussite","Unrelated":"Hors périmètre","Time":"Durée","Cost":"Coût","Unknown":"Inconnu","No experiments yet":"Aucune expérience","Create experiment":"Créer une expérience","Arena ranking":"Classement Arena","Final outcomes per agent":"Résultats finaux par agent","Project sources":"Sources du projet","Instructions":"Consignes","Skills":"Compétences","Session timeline":"Chronologie de la session","Latest event first":"Événement le plus récent en premier","Waiting for activity":"En attente d’activité","New experiment":"Nouvelle expérience","Running":"En cours","Idle":"Au repos","Task":"Tâche","Trial":"Essai","Result":"Résultat","Tests passed":"Tests réussis","Policy gap":"Règle non respectée","No matching tasks":"Aucune tâche correspondante","Clear filters":"Effacer les filtres","New Arena run":"Nouvelle expérience Arena","6 tasks · 2 reference agents · isolated workspace":"6 tâches · 2 agents de référence · espace isolé","Repetitions":"Répétitions","Running…":"En cours…","Run experiment":"Lancer l’expérience","Live activity →":"Activité en direct →","Task results":"Résultats par tâche","Failed only":"Échecs uniquement","Search tasks or agents":"Chercher une tâche ou un agent","Export JSONL ↓":"Exporter en JSONL ↓","Optimize instructions":"Optimiser les consignes","Instruction review":"Analyse des consignes","Sample AGENTS.md · template preview only · no model calls":"Exemple AGENTS.md · aperçu des variantes sans appel à un modèle","AGENTS.md · Package manager and naming conventions":"AGENTS.md · Gestionnaire de paquets et conventions de nommage","Analyze instructions":"Analyser les consignes","View activity →":"Voir l’activité →","Review notes":"Observations","Local model evaluation":"Évaluation du modèle local","Preview only · no model scores":"Aperçu sans évaluation par un modèle","No issues reported.":"Aucun problème signalé.","Variants":"Variantes","Selection and validation are scored separately.":"La sélection et la validation ont chacune leur score.","Preview only":"Aperçu uniquement","Selection":"Sélection","Not evaluated":"Non évalué","No validated change.":"Aucune modification validée.","Workspace":"Espace de travail","Client probes · agent-parity session.":"Tests des clients · agent-parity session.","Copied":"Copié","Selected":"Sélectionné","No results. Try a filename or rule ID.":"Aucun résultat. Essayez un nom de fichier ou un identifiant de règle.","Browser only":"Dans le navigateur","Connected":"Connecté","Offline":"Hors ligne","Studio is disconnected. Check the terminal. Retrying automatically.":"Studio est déconnecté. Vérifiez le terminal. Nouvelle tentative automatique.","Invalid file. Open an agent-parity --json report (2 MiB maximum).":"Fichier invalide. Ouvrez un rapport agent-parity --json de 2 Mio maximum.","Open a local report":"Ouvrir un rapport local","Generate a snapshot in your repository. Only the selected JSON is read, in memory. Nothing is uploaded.":"Créez un rapport dans votre dépôt. Studio lit uniquement le JSON sélectionné en mémoire, sans l’envoyer au serveur.","Choose JSON file":"Choisir un fichier JSON","Affected agents":"Agents concernés","Evidence":"Éléments observés","Repair preview":"Aperçu de la correction","Rule reference":"Référence de la règle","Copy command":"Copier la commande","Instruction":"Consigne","First submission":"Première proposition","First failure":"Premier échec","Failure":"Échec","Retry":"Nouvelle tentative","Final checks":"Vérifications finales","passed":"réussis","Policy exceptions":"Exceptions aux règles","Starting…":"Démarrage…","Could not start this job. Check live activity and retry when Studio is idle.":"Démarrage impossible. Consultez l’activité et réessayez quand Studio sera disponible.","Imported report":"Rapport importé","Sample project · static scan loaded":"Projet exemple · analyse statique chargée","Sample project restored":"Projet exemple restauré","CLAUDE.md · @AGENTS.md added in sample":"CLAUDE.md · @AGENTS.md ajouté à l’exemple","Sample reset · import removed":"Exemple réinitialisé · import supprimé","Report opened in this tab":"Rapport ouvert dans cet onglet","Sample · three directive templates prepared":"Exemple · trois variantes préparées","Arithmetic v1 · reference run started":"Arithmétique v1 · expérience de référence lancée","Run complete":"Expérience terminée","results":"résultats","✗ none":"✗ aucune","Normalized":"Normalisée","Explicit":"Explicite","Checklist":"Liste de contrôle","Preview only. No model was run. Use --local NAME=PORT to evaluate the variants.":"Aperçu sans appel à un modèle. Utilisez --local NAME=PORT pour évaluer les variantes.","CLAUDE.md points at AGENTS.md in prose. Claude Code does not load AGENTS.md from a plain reference; use @AGENTS.md or a symlink.":"CLAUDE.md cite AGENTS.md sans l’importer. Pour que Claude Code charge ce fichier, utilisez @AGENTS.md ou un lien symbolique.","A sentence that mentions AGENTS.md is not an import. Claude Code expands @AGENTS.md, and a symlink makes both names the same file.":"Citer AGENTS.md ne suffit pas. Claude Code importe le contenu avec @AGENTS.md. Un lien symbolique fait pointer les deux noms vers le même fichier.","Client probes":"Tests des clients","Language":"Langue","Agent Parity Studio · Online":"Agent Parity Studio · En ligne"};
const language=document.getElementById('language');
const url=new URL(location.href);
let lang=url.searchParams.get('lang');
const validLanguage=x=>x==='fr'||x==='en';
if(!validLanguage(lang)){try{lang=localStorage.getItem('parity-lang')}catch{}}
if(!validLanguage(lang))lang=navigator.language.startsWith('fr')?'fr':'en';
function tr(key){return lang==='fr'&&Object.hasOwn(french,key)?french[key]:key}
function message(key){return web&&!data.imported?tr(key):key}
function eventText(key){return web?tr(key).split(' · ').map(x=>tr(x)).join(' · ').replace(/^(.+) results$/,(_,n)=>n+' '+tr('results')):key}
function guideLinks(){
 by('dev100Link').href=(web?'../dev100/':'https://ramivzn06.github.io/agent-parity/dev100/')+'?lang='+lang;
 by('styleLink').href=(web?'../styles.html':'https://ramivzn06.github.io/agent-parity/styles.html')+'?lang='+lang;
 for(const link of document.querySelectorAll('a[href$="tutorial.html"],a[href$="tutorial-en.html"]'))
 link.href=link.getAttribute('href').replace(/tutorial(-en)?\.html$/,lang==='fr'?'tutorial.html':'tutorial-en.html');
}
function setupLanguage(){
 const bindings=[];
 const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
 while(walker.nextNode()){
 const node=walker.currentNode,text=node.data,key=text.trim();
 if(Object.hasOwn(french,key))bindings.push(()=>node.data=text.replace(key,tr(key)));
 }
 for(const node of document.querySelectorAll('[title],[aria-label],[placeholder]')){
 for(const attr of ['title','aria-label','placeholder']){
 const key=node.getAttribute(attr);if(key)bindings.push(()=>node.setAttribute(attr,tr(key)));
 }}
 const title=document.title;
 const docs=document.querySelector('a[href$="/studio-4/docs"]');
 function apply(){
 document.documentElement.lang=lang;language.value=lang;document.title=tr(title);
 for(const bind of bindings)bind();
 if(docs)docs.href='https://github.com/ramivzn06/agent-parity/blob/main/'+(lang==='fr'?'README.fr.md':'README.md');
 guideLinks();
 try{localStorage.setItem('parity-lang',lang)}catch{}
 const alert=by('error');if(alert.dataset.key)problem(alert.dataset.key);
 if(data){statusEl.textContent=tr(offline?'Offline':data.busy?'Running':web?'Browser only':'Connected');render()}
 }
 language.onchange=()=>{
 lang=language.value;
 if(web){const next=new URL(location.href);next.searchParams.set('lang',lang);history.replaceState(null,'',next)}
 apply();
 };
 apply();
}


const by=id=>document.getElementById(id),app=by('app'),statusEl=by('status');
const h=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const date=t=>isNaN(Date.parse(t))?h(t):h(new Date(t).toLocaleString(lang));
const badge=(label,type='')=>'<span class="tag '+type+'">'+h(label)+'</span>';
const metric=(name,value,note)=>'<div class="metric"><div class="label">'+h(name)+'</div><b>'+h(value)+'</b><small>'+h(note)+'</small></div>';
const table=(cols,rows)=>'<div class="scroll" tabindex="0"><table><thead><tr>'+cols.map(c=>'<th scope="col">'+c+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
const block=(title,subtitle,body,action='')=>'<section class="card"><div class="row"><div><h2>'+h(title)+'</h2><p>'+h(subtitle)+'</p></div>'+action+'</div>'+body+'</section>';
const empty=(title,text,link='')=>'<div class="empty"><h3>'+h(title)+'</h3><p>'+h(text)+'</p>'+link+'</div>';
const go=(tab,label)=>'<a class="button primary" href="#'+tab+'">'+label+' →</a>';
const page=(title,text)=>'<h1>'+title+'</h1>';
const exportLink=()=>web?'<button id="exportRecords">'+tr('Export JSONL ↓')+'</button>':'<a class="button" download href="export">'+tr('Export JSONL ↓')+'</a>';
let data=null,current='overview',selected='',reps=1,sort='rate',desc=true,taskFilter='',onlyFailed=false,pending=false,loading=false,snapshot='';
function distribution(last){
 if(!last)return '';
 const legend='<div class="legend"><span><i class="first"></i>'+tr('First pass')+'</span><span><i class="retry"></i>'+tr('Recovered')+'</span><span><i class="missed"></i>'+tr('Failed')+'</span></div>';
 const bars=last.ranking.map(r=>{
 const ok=last.rows.filter(x=>x.agent===r.agent&&x.passed&&!x.violations?.length),first=ok.filter(x=>x.firstPass).length,retry=ok.length-first;
 const a=100*first/r.total,b=100*retry/r.total;
 return '<div class="bar"><strong>'+h(r.agent)+'</strong><svg viewBox="0 0 100 1" preserveAspectRatio="none" role="img" aria-label="'+first+' '+tr('first pass')+', '+retry+' '+tr('recovered')+', '+r.failed+' '+tr('failed')+'"><title>'+first+' '+tr('first pass')+' · '+retry+' '+tr('recovered')+' · '+r.failed+' '+tr('failed')+'</title><rect width="100" height="1" fill="#c9cdd5"/><rect width="'+a+'" height="1" fill="#2175d9"/><rect x="'+a+'" width="'+b+'" height="1" fill="#f6821f"/></svg><span>'+h(r.passed)+' / '+h(r.total)+'</span></div>';
 }).join('');
 return block(tr('Latest experiment'),date(last.time)+' · '+h(last.suite||'Arena'),'<div class="bars">'+bars+'</div><p><a href="#experiments" data-latest>'+tr('Task '+tr('results')+' →')+'</a></p>',legend)
}
function sample(){
 if(!web)return '';
 if(data.imported)return '<div class="card"><div class="row"><div><h2>'+tr('Report open in this tab')+'</h2><p>'+tr('No upload · Read-only snapshot · '+tr('Experiments')+' use separate synthetic tasks')+'</p></div><button id="changeDemo">'+tr('Close report')+'</button></div></div>';
 const ok=data.fixed;
 return '<section class="sample"><div>'+badge(tr('Sample project'))+'<h2>'+(ok?tr('Claude and Codex both find AGENTS.md'):tr('Claude misses a rule Codex can see'))+'</h2><p>'+(ok?tr('The sample import resolves the visibility gap.'):tr('Mentioning AGENTS.md in a sentence does not import it.'))+'</p><div class="actions"><button id="changeDemo" class="'+(ok?'':'primary')+'">'+(ok?tr('Reset example'):tr('Apply sample fix'))+'</button><a href="tutorial.html" target="_blank" rel="noreferrer">'+tr('Tutorial ↗')+'</a></div></div><pre><b>CLAUDE.md</b>\n'+(ok?'<span class="added">+ @AGENTS.md</span>':'')+'  See AGENTS.md\n\n<b>AGENTS.md</b>\n  Use pnpm.\n  Use snake_case for variable names.</pre></section>'
}
function overview(){
 const score=Math.min(100,Math.max(0,Number(data.score)||0)),risk=data.findings.filter(f=>f.severity==='error').length;
 const hero='<div class="hero row"><div><h1>'+tr('Project overview')+'</h1></div><div class="actions">'+(web?'<button id="openReport">'+tr('Open report')+'</button>':'<a class="button" href="#compare">'+tr('Compare agents')+'</a>')+'<a class="button primary" href="#experiments">'+tr('＋ New experiment')+'</a></div></div>';
 const findings=data.findings.slice().sort((a,b)=>['error','warn','info'].indexOf(a.severity)-['error','warn','info'].indexOf(b.severity)).map(f=>{
 const id=data.findings.indexOf(f);
 return '<div tabindex="-1" id="finding-'+id+'" class="item"><div class="row">'+badge(f.severity==='error'?tr('Error'):f.severity==='warn'?tr('Warning'):'Info',f.severity==='error'?'error':f.severity==='warn'?'warn':'')+'<code>'+h(f.file)+(f.line?':'+h(f.line):'')+'</code><button class="issue" data-issue="'+id+'" aria-label="'+tr('Details for')+' '+h(f.id)+'">'+h(f.id)+' ›</button></div><p>'+h(message(f.message))+'</p></div>'
 }).join('');
 const last=data.runs[0];
 const sources=table(['Agent',tr('Project instructions')],data.agents.map(a=>[h(a.name),h(tr(a.instructions))]));
 return hero+sample()+'<div class="metrics">'+metric(tr('Parity score'),score+' / 100',tr('Static estimate'))+metric('Agents',data.agents.length,tr('In scope'))+metric(tr('Findings'),data.findings.length,risk===1?tr('1 error'):risk+' '+tr('errors'))+metric(tr('Experiments'),data.runs.length,tr('In history'))+'</div>'+distribution(last)+'<div class="split">'+block(tr('Project findings'),'',findings||empty(tr('No findings reported'),'','<a href="#compare">Sources →</a>'))+block(tr('Instruction coverage'),tr('Project root'),sources,'<a href="#compare">'+tr('All sources →')+'</a>')+'</div>';
}
function rate(r){const pct=r.total?Math.round(r.passed/r.total*100):0;return '<span class="rate"><progress aria-label="'+tr('Passed')+'" max="100" value="'+pct+'"></progress>'+pct+'%</span>'}
function run(){return data.runs.find(r=>r.id===selected)||data.runs[0]}
function picker(){return '<label>'+tr('Run')+' <select id="runId">'+data.runs.map((r,i)=>'<option value="'+h(r.id)+'" '+(r===run()?'selected':'')+'>#'+(data.runs.length-i)+' · '+date(r.time)+'</option>').join('')+'</select></label>'}
function compare(){
 const r=run(),cols={agent:'Agent',rate:tr('Pass rate'),passed:tr('Passed'),recovered:tr('Recovered'),failed:tr('Failed'),unrelated:tr('Unrelated'),durationMs:tr('Time'),costUsd:tr('Cost')};
 const val=x=>sort==='rate'?(x.total?x.passed/x.total:0):x[sort];
 const rank=r?table(Object.entries(cols).map(([k,v])=>'<button data-sort="'+k+'">'+v+(k===sort?(desc?' ↓':' ↑'):' ↕')+'</button>'),r.ranking.slice().sort((a,b)=>(typeof val(a)==='string'?val(a).localeCompare(val(b)):Number(val(a))-Number(val(b)))*(desc?-1:1)).map(x=>[h(x.agent),rate(x),h(x.passed)+' / '+h(x.total),h(x.recovered),h(x.failed),h(x.unrelated),h(Number(x.durationMs).toLocaleString(lang,{maximumFractionDigits:2}))+' ms',x.costUsd==null?tr('Unknown'):'$'+h(x.costUsd)])):empty(tr('No experiments yet'),'',go('experiments',tr('Create experiment')));
 return page(tr('Compare agents'),'')+block(tr('Arena ranking'),tr('Final outcomes per agent'),rank,r?picker():'')+block(tr('Project sources'),tr('Static estimate'),table(['Agent',tr('Instructions'),tr('Skills'),'MCP'],data.agents.map(a=>[h(a.name),h(tr(a.instructions)),h(a.skills),h(a.mcp)])));
}
function live(){
 return page(tr('Live activity'),'')+block(tr('Session timeline'),tr('Latest event first'),data.events.slice().sort((a,b)=>Date.parse(b.time)-Date.parse(a.time)).map(e=>'<div class="timeline item"><time>'+date(e.time)+'</time><span>'+h(eventText(e.message))+'</span></div>').join('')||empty(tr('Waiting for activity'),'',go('experiments',tr('New experiment'))),badge(data.busy?tr('Running'):tr('Idle'),data.busy?'warn':'pass'));
}
function cases(){
 const rows=run().rows.filter(x=>(!onlyFailed||!x.passed||x.violations?.length)&&(x.agent+' '+x.task).toLowerCase().includes(taskFilter.toLowerCase()));
 by('cases').innerHTML=rows.length?table(['Agent',tr('Task'),tr('Trial'),tr('Result'),tr('Tests passed'),tr('Unrelated'),tr('Time')],rows.map(x=>[h(x.agent),'<button class="inline" data-task="'+run().rows.indexOf(x)+'">'+h(x.task)+' ›</button>',h(x.trial),x.violations?.length?badge(tr('Policy gap'),'error'):x.passed?badge(x.firstPass?tr('Passed'):tr('Recovered'),'pass'):badge(tr('Failed'),'error'),h(x.tests-x.failed)+' / '+h(x.tests),h(x.unrelated),h(Number(x.durationMs).toLocaleString(lang,{maximumFractionDigits:2}))+' ms'])):empty(tr('No matching tasks'),'','<button id="clear">'+tr('Clear filters')+'</button>');
}
function experiments(){
 const r=run();
 return page(tr('Experiments'),'')+block(tr('New Arena run'),tr('6 tasks · 2 reference agents · isolated workspace'),'<div class="actions filters"><label>'+tr('Repetitions')+' <select id="reps">'+[1,2,3,4,5].map(i=>'<option '+(reps===i?'selected':'')+'>'+i+'</option>').join('')+'</select></label><button class="primary" data-post="run" '+(data.busy||pending?'disabled':'')+'>'+(data.busy?tr('Running…'):tr('Run experiment'))+'</button><a href="#live">'+tr('Live activity →')+'</a></div>')+(r?block(tr('Task results'),'','<div class="actions filters"><input type="search" aria-label="'+tr('Search tasks or agents')+'" id="search" placeholder="'+tr('Search tasks or agents')+'" value="'+h(taskFilter)+'"><label><input type="checkbox" id="failed" '+(onlyFailed?'checked':'')+'> '+tr('Failed only')+'</label>'+exportLink()+'</div><div id="cases"></div>',picker()):'');
}
function optimize(){
 const o=data.optimization,scored=o&&o.mode==='local-model'&&o.totalTrain>0&&o.totalValidation>0;
 return page(tr('Optimize instructions'),'')+block(tr('Instruction review'),web?tr('Sample AGENTS.md · template preview only · no model calls'):tr('AGENTS.md · Package manager and naming conventions'),'<div class="actions filters"><button class="primary" data-post="optimize" '+(data.busy||pending?'disabled':'')+'>'+tr('Analyze instructions')+'</button><a href="#live">'+tr('View activity →')+'</a></div>')+(o?block(tr('Review notes'),scored?tr('Local model evaluation'):tr('Preview only · no model scores'),o.issues.map(x=>'<div class="item">'+h(tr(x))+'</div>').join('')||'<p>'+tr('No issues reported.')+'</p>')+block(tr('Variants'),scored?tr('Selection and validation are scored separately.'):tr('Preview only'),o.variants.map(v=>'<div class="item"><div class="row"><strong>'+h(tr(v.name))+'</strong>'+(scored?badge(tr('Selection')+' '+v.train+'/'+o.totalTrain+' · Validation '+v.validation+'/'+o.totalValidation):badge(tr('Not evaluated')))+'</div><pre>'+h(v.text)+'</pre></div>').join('')+'<p>'+h(o.recommendation||tr('No validated change.'))+'</p>'):'');
}
const views={overview,compare,live,experiments,optimize};
function render(){
 if(!data)return;
 const active=document.activeElement,focusId=active.id,sortKey=active.dataset.sort;
 const caret=active.id==='search'?active.selectionStart:null;
 app.innerHTML='<div class="crumb"><a href="#overview">'+tr('Workspace')+'</a><span>/</span><b>'+h(web?tr(data.project):data.project)+'</b><span>/</span>'+h(document.querySelector('nav a[aria-current]')?.textContent)+'</div>'+views[current]();
 if(!web&&current==='live')app.insertAdjacentHTML('beforeend','<p>'+tr('Client probes')+' · <code>agent-parity session</code>.</p>');
 if(by('cases'))cases();guideLinks();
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
function taskInstruction(r){
 const goals={lineTotal:'Multipliez le prix unitaire x par la quantité y.',remaining:'Soustrayez la quantité utilisée y du quota x.',midpoint:'Calculez la moyenne arithmétique de x et y.',discount:'Calculez y pour cent de x.',leftover:'Calculez le reste de la division de x objets en groupes de y.',inclusiveDays:'Comptez les jours de x à y, bornes incluses.'};
 if(!web||lang!=='fr'||!Object.hasOwn(goals,r.task))return detail(tr('Instruction'),r.instruction);
 return detail('Consigne',goals[r.task]+' Modifiez uniquement l’expression renvoyée dans formula.js. Conservez la fonction publique et ses paramètres. Utilisez uniquement x, y, 0, 1, 2, 100, les parenthèses et + - * / %. Ne créez et ne modifiez aucun autre fichier.')+'<details><summary>Consigne originale</summary><p>'+h(r.instruction)+'</p></details>';
}
function showDetail(title,text){by('detailtitle').textContent=title;by('body').innerHTML=text;by('inspect').showModal()}
by('body').onclick=async e=>{if(e.target.id!=='copy')return;try{await navigator.clipboard.writeText(by('command').textContent);e.target.textContent=tr('Copied')}catch{const sel=getSelection();sel.selectAllChildren(by('command'));e.target.textContent=tr('Selected')}};

document.addEventListener('click',e=>{if(small()&&!e.target.closest('#menu,#quick')&&(!e.target.closest('aside')||e.target.closest('a')))menu(false)});
by('theme').onclick=()=>{const dark=document.documentElement.dataset.theme!=='dark';document.documentElement.dataset.theme=dark?'dark':'light';by('theme').setAttribute('aria-pressed',String(dark));try{localStorage.setItem('appearance',dark?'dark':'light')}catch{}};
try{if(localStorage.getItem('appearance')==='dark')by('theme').click()}catch{}
if(!navigator.platform.includes('Mac'))by('quick').querySelector('kbd').textContent='Ctrl K';
function matches(){
 const q=by('lookup').value.trim().toLowerCase();
 const links=Array.from(document.querySelectorAll('nav a'),a=>({url:a.hash,label:a.textContent}));
 (data?.findings||[]).forEach((f,i)=>links.push({url:'#overview',label:f.id+' · '+f.file+' · '+message(f.message),index:i}));
 by('matches').innerHTML=links.filter(a=>a.label.toLowerCase().includes(q)).slice(0,8).map(a=>'<a href="'+a.url+'" data-hit="'+(a.index??'')+'">'+h(a.label)+'</a>').join('')||'<p>'+tr('No results. Try a filename or rule ID.')+'</p>';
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
function problem(message){by('error').dataset.key=message;by('error').textContent=tr(message);by('error').hidden=!message}
let offline=false;
async function sync(){
 if(loading)return;loading=true;
 try{
 const response=web?{ok:true,json:web.snapshot}:await fetch('state',{cache:'no-store'});
 if(!response.ok)throw Error();
 const next=await response.json(),key=JSON.stringify(next);
 if(offline){problem('');offline=false}
 statusEl.removeAttribute('data-down');
 statusEl.textContent=next.busy?tr('Running'):web?tr('Browser only'):tr('Connected');
 if(key!==snapshot){
 next.runs.sort((a,b)=>Date.parse(b.time)-Date.parse(a.time));
 data=next;render();snapshot=key;
 }
 }catch{
 offline=true;statusEl.dataset.down='';statusEl.textContent=tr('Offline');problem('Studio is disconnected. Check the terminal. Retrying automatically.');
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
 showDetail(tr('Open a local report'),'<p>'+tr('Generate a snapshot in your repository. Only the selected JSON is read, in memory. Nothing is uploaded.')+'</p><pre>npx agent-parity --json --fail-on none &gt; report.json</pre><button id="browseFile" class="primary">'+tr('Choose JSON file')+'</button>');by('browseFile').onclick=()=>{by('inspect').close();by('fileReport').click()};return}
 if(web&&b.id==='changeDemo'){web.changeDemo();problem('');await sync();by('changeDemo')?.focus();return}
 if(web&&b.id==='exportRecords'){web.download();return}
 if(b.dataset.issue!==undefined){
 const f=data.findings[Number(b.dataset.issue)];
 showDetail(f.id+' · '+f.file,'<p>'+h(message(f.message))+'</p>'+detail(tr('Affected agents'),f.agents.join(', ')||tr('Project'))+(f.detail?detail(tr('Evidence'),message(f.detail)):'')+'<h3>'+(f.preview?tr('Repair preview'):tr('Rule reference'))+'</h3><pre id="command">'+(f.preview?'agent-parity doctor':'agent-parity rules '+h(f.id))+'</pre><button id="copy">'+tr('Copy command')+'</button>');return
 }
 if(b.dataset.task!==undefined){
 const r=run().rows[Number(b.dataset.task)];
 showDetail(r.task+' · '+r.agent,taskInstruction(r)+'<h3>'+tr('First submission')+'</h3><pre>'+h(r.answer)+'</pre>'+(r.error?detail(r.passed?tr('First failure'):tr('Failure'),lang==='fr'&&web?r.error.replace(/^Input (.+) expected /,'Entrée $1 · résultat attendu '):r.error):'')+(r.correction?'<h3>'+tr('Retry')+'</h3><pre>'+h(r.correction)+'</pre>':'')+detail(tr('Final checks'),(r.tests-r.failed)+' / '+r.tests+' '+tr('passed'))+(r.violations?.length?detail(tr('Policy exceptions'),r.violations.map(v=>v.policy+' · '+v.status).join(', ')):''));
 return
 }
 if(b.dataset.sort){desc=sort===b.dataset.sort?!desc:b.dataset.sort!=='agent';sort=b.dataset.sort;render();return}
 if(b.id==='clear'){onlyFailed=false;taskFilter='';render();by('search').focus();return}
 if(!b.dataset.post||pending||data.busy)return;
 const action=b.dataset.post;pending=true;b.disabled=true;b.textContent=tr('Starting…');problem('');
 try{
 if(web){await new Promise(r=>setTimeout(r,20));web.execute(action,reps);if(action==='run'){selected='';onlyFailed=false;taskFilter=''}return}
 const response=await fetch(action,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(action==='run'?{repetitions:reps}:{})});
 if(!response.ok)throw Error();
 if(action==='run')selected=''
 }catch{problem('Could not start this job. Check live activity and retry when Studio is idle.')}
 finally{pending=false;snapshot='';await sync();render()}
});
setupLanguage();window.addEventListener('hashchange',route);route();sync();if(!web)setInterval(sync,1600);
