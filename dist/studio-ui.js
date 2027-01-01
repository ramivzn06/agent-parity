import { studioFrench } from "./studio-fr.js";
/** Standalone Studio shell. Project and experiment data enter through GET state only. */
export function studioHtml(nonce) {
    if (!/^[a-zA-Z0-9+/_=-]+$/.test(nonce))
        throw new Error("Invalid Studio nonce");
    return String.raw `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="icon" href="data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjAgMTIwIiB3aWR0aD0iMTIwIiBoZWlnaHQ9IjEyMCI+CiAgPHJlY3QgeD0iMTQiIHk9IjE0IiB3aWR0aD0iNjQiIGhlaWdodD0iNjQiIHJ4PSIxNCIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjM0VGMEEwIiBzdHJva2Utd2lkdGg9IjkiLz4KICA8cmVjdCB4PSI0MiIgeT0iNDIiIHdpZHRoPSI2NCIgaGVpZ2h0PSI2NCIgcng9IjE0IiBmaWxsPSIjM0VGMEEwIi8+Cjwvc3ZnPgo="><title>Agent Parity Studio</title>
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

.brand img{width:156px;height:auto;display:block}.brand .logo-dark,[data-theme=dark] .brand .logo-light{display:none}[data-theme=dark] .brand .logo-dark{display:block}
nav a[aria-current]{border-color:transparent;background:var(--tint)}nav a,.out{padding-block:8px}.navtitle{border-top:1px solid var(--line);margin-top:15px;padding-top:16px}.navtitle:first-child{border:0;margin-top:3px}
.card,.metrics{border-radius:7px}.card>.row{padding-block:15px}.card>.row p:empty,.hero p:empty,.empty p:empty,#app>p:empty{display:none}.button,button,input,select{border-radius:5px}.metric b{font-size:26px}.metric{padding-block:16px}.item .issue{margin:0;padding:0;border:0;text-align:left;background:none;color:var(--blue)}.item .issue:hover{text-decoration:underline}.item p{margin-bottom:0}.item:focus{scroll-margin:80px}.item .row{gap:7px}.item .row code{margin-left:0}.item .row .issue{margin-left:auto}.tag{border-radius:12px;padding:2px 9px}.crumb{margin-bottom:11px}.actions{gap:9px}
dialog::backdrop{background:#12182050}#inspect{margin:0 0 0 auto;height:100dvh;max-height:100dvh;width:min(490px,100%);max-width:100%;border:0;border-left:1px solid var(--line);border-radius:0;padding:24px}#inspect h3{margin-top:22px;border-top:1px solid var(--line);padding-top:16px}#inspect p{white-space:pre-line}#inspect pre{overflow-wrap:anywhere;white-space:pre-wrap}#inspect .row{align-items:center}.inline{border:none;background:none;padding:0;color:var(--blue);font:inherit}#keys .row{margin-bottom:15px}#keys kbd{font-size:13px;padding:3px 8px}.brand{gap:3px}.brand span{margin-left:6px}.external button{width:100%;border:none;background:transparent;font-weight:450}.external button:hover{background:var(--panel)}.external .out{padding-left:12px}.brand img{object-fit:contain}
@media(min-width:851px){body.closed aside{display:none}body.closed{--rail:0px}#menu{display:inline-flex}header{padding-left:12px}.wrap{padding-top:22px}.split{grid-template-columns:1fr 1.15fr}}
@media(max-width:1180px){.split{grid-template-columns:1fr}}
@media(max-width:530px){.brand img{width:130px}#inspect{padding:18px}.metric b{font-size:22px}.item .row .issue{margin:0}}
 .sample{margin-top:20px;display:grid;grid-template-columns:1fr 1fr;gap:26px;align-items:center;border:1px solid var(--line);border-radius:8px;padding:20px;background:var(--soft)}.sample .tag{margin-bottom:9px}.sample .actions{margin-top:14px}.sample pre{background:var(--panel);margin:0;border:1px solid var(--line);padding:16px;line-height:1.75}.sample pre b{color:var(--muted);font-weight:500}.added{background:var(--okbg);color:var(--good);display:block}.sample a,.sample button{font-size:13px}.crumb a:not([href]){cursor:default;text-decoration:none}.statusbar{gap:12px}#openReport{font-size:13px}.tutorial{display:inline-flex;gap:6px;align-items:center}.tutorial svg{width:17px;height:17px} .tutorial span{font-size:12px}#app .hero .actions{flex-wrap:wrap}
@media(max-width:1050px){.sample{grid-template-columns:1fr;gap:14px}.hero .actions{gap:8px}}
@media(max-width:530px){.sample{padding:14px}.sample pre{font-size:11px;padding:10px}.statusbar a.tutorial{display:flex;font-size:12px}.statusbar #status{display:none}.brand img{width:121px}#app .hero .actions{flex-wrap:wrap}.sample .actions{gap:10px}}
#language{width:62px;min-width:0;padding:5px;border:1px solid var(--line);border-radius:5px;color:inherit;background:inherit;font-size:14px}
#language option{color:CanvasText;background:Canvas}
@media(max-width:720px){.statusbar #status,.statusbar a:not(.tutorial){display:none}}
@media(max-width:390px){.statusbar a.tutorial{display:none}.brand img{width:110px}}
</style></head>
<body><header><div class="brand"><button id="menu" title="Toggle sidebar" class="icon" aria-label="Toggle navigation" aria-expanded="false" aria-controls="rail"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 5h18M3 12h18M3 19h18"/></svg></button><img class="logo-light" alt="agent-parity" width="160" height="40" src="data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCA2NDAgMTYwIiB3aWR0aD0iNjQwIiBoZWlnaHQ9IjE2MCI+CiAgPGcgdHJhbnNmb3JtPSJ0cmFuc2xhdGUoMjAgMjApIj4KICAgIDxyZWN0IHg9IjE0IiB5PSIxNCIgd2lkdGg9IjY0IiBoZWlnaHQ9IjY0IiByeD0iMTQiIGZpbGw9Im5vbmUiIHN0cm9rZT0iIzEyQTg2QSIgc3Ryb2tlLXdpZHRoPSI5Ii8+CiAgICA8cmVjdCB4PSI0MiIgeT0iNDIiIHdpZHRoPSI2NCIgaGVpZ2h0PSI2NCIgcng9IjE0IiBmaWxsPSIjMTJBODZBIi8+CiAgPC9nPgogIDx0ZXh0IHg9IjE2MCIgeT0iMTAyIiBmb250LWZhbWlseT0iSmV0QnJhaW5zIE1vbm8sIERlamFWdSBTYW5zIE1vbm8sIG1vbm9zcGFjZSIgZm9udC1zaXplPSI1NiIgZm9udC13ZWlnaHQ9IjYwMCIgZmlsbD0iIzE2MTgxRCI+YWdlbnQtcGFyaXR5PC90ZXh0Pgo8L3N2Zz4="><img class="logo-dark" alt="agent-parity" width="160" height="40" src="data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCA2NDAgMTYwIiB3aWR0aD0iNjQwIiBoZWlnaHQ9IjE2MCI+CiAgPGcgdHJhbnNmb3JtPSJ0cmFuc2xhdGUoMjAgMjApIj4KICAgIDxyZWN0IHg9IjE0IiB5PSIxNCIgd2lkdGg9IjY0IiBoZWlnaHQ9IjY0IiByeD0iMTQiIGZpbGw9Im5vbmUiIHN0cm9rZT0iIzNFRjBBMCIgc3Ryb2tlLXdpZHRoPSI5Ii8+CiAgICA8cmVjdCB4PSI0MiIgeT0iNDIiIHdpZHRoPSI2NCIgaGVpZ2h0PSI2NCIgcng9IjE0IiBmaWxsPSIjM0VGMEEwIi8+CiAgPC9nPgogIDx0ZXh0IHg9IjE2MCIgeT0iMTAyIiBmb250LWZhbWlseT0iSmV0QnJhaW5zIE1vbm8sIERlamFWdSBTYW5zIE1vbm8sIG1vbm9zcGFjZSIgZm9udC1zaXplPSI1NiIgZm9udC13ZWlnaHQ9IjYwMCIgZmlsbD0iI0U4RUNFRiI+YWdlbnQtcGFyaXR5PC90ZXh0Pgo8L3N2Zz4="><span>Studio</span></div>
<div class="statusbar"><select id="language" aria-label="Language"><option value="fr" lang="fr">FR</option><option value="en" lang="en">EN</option></select><a class="tutorial" href="https://ramivzn06.github.io/agent-parity/studio/tutorial.html" target="_blank" rel="noreferrer">Tutorial ↗</a><a href="https://ramivzn06.github.io/agent-parity/" target="_blank" rel="noreferrer">Public Arena ↗</a><span id="status" role="status">Connecting</span><button class="icon" id="theme" aria-label="Toggle dark mode" aria-pressed="false" title="Toggle dark mode"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M20.5 14A9 9 0 0 1 10 3.5 9 9 0 1 0 20.5 14Z"/></svg></button></div></header>
<aside id="rail"><button id="quick" aria-haspopup="dialog"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M17 17l5 5 M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0"/></svg>Quick search <kbd>⌘ K</kbd></button><nav aria-label="Studio"><div class="navtitle">Project</div><a href="#overview"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z"/></svg>Overview</a><a href="#compare"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20V9h5v11z M15 20V4h5v16z"/></svg>Compare agents</a><a href="#live"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12h5l3-9 4 18 3-9h5"/></svg>Live activity</a><div class="navtitle">Evaluation</div><a href="#experiments"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3h8 M10 3v6L4 19q-1 2 2 2h12q3 0 2-2L14 9V3 M8 14h8"/></svg>Experiments</a><a href="#optimize"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8h6m4 0h6M4 16h10m4 0h2M10 6h4v4h-4zM14 14h4v4h-4z"/></svg>Optimize rules</a></nav><div class="external"><a id="dev100Link" class="out" target="_blank" rel="noreferrer" href="https://ramivzn06.github.io/agent-parity/dev100/">Dev100 <span>↗</span></a><a id="styleLink" class="out" target="_blank" rel="noreferrer" href="https://ramivzn06.github.io/agent-parity/styles.html">Compare styles <span>↗</span></a><a class="out" target="_blank" rel="noreferrer" href="https://ramivzn06.github.io/agent-parity/studio/tutorial.html">Full tutorial <span>↗</span></a><button id="hotkeys" class="out">Keyboard shortcuts <kbd>?</kbd></button><a class="out" href="https://github.com/ramivzn06/agent-parity/tree/preview/studio-4/docs" target="_blank" rel="noreferrer">Documentation <span>↗</span></a></div></aside>
<dialog id="palette" aria-labelledby="palTitle"><div class="row"><strong id="palTitle">Quick search</strong><button class="icon" id="closeDialog" aria-label="Close search">✕</button></div><input id="lookup" autocomplete="off" type="search" aria-label="Find a page or a finding" placeholder="Search pages, findings or files…"><div id="matches"></div></dialog>
<dialog id="keys" aria-labelledby="keytitle"><div class="row"><h2 id="keytitle">Keyboard shortcuts</h2><button class="icon" data-close aria-label="Close shortcuts">✕</button></div><div class="row">Quick search <kbd>/</kbd></div><div class="row">Overview <kbd>G H</kbd></div><div class="row">Toggle sidebar <kbd>T S</kbd></div><div class="row">Close panel <kbd>Esc</kbd></div><label><input id="shortcuts" type="checkbox" checked> Single-key shortcuts</label></dialog>
<dialog id="inspect" aria-labelledby="detailtitle"><div class="row"><h2 id="detailtitle"></h2><button class="icon" data-close aria-label="Close details">✕</button></div><div id="body"></div></dialog>
<main class="wrap"><input type="file" id="fileReport" accept=".json,application/json" hidden><div id="error" role="alert" hidden></div><div id="app"><p>Reading local project…</p></div></main>
<footer class="wrap row"><strong>Agent Parity Studio</strong><span>Local workspace</span></footer>
<script nonce="${nonce}">
'use strict';
const web=window.parityOnline;
const french=${JSON.stringify(studioFrench)};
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
</script></body></html>`;
}
//# sourceMappingURL=studio-ui.js.map