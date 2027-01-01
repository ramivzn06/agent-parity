// Fixed, reviewed programs only. No submitted answer or external file is executed.
// Each family yields the actual output and two counterfactual implementations.
import assert from "node:assert/strict";
const out=[];
let state=119169;
function n(max=19){state=(Math.imul(state,1664525)+1013904223)>>>0;return Math.floor(state/4294967296*max)}
const list=(length=7)=>Array.from({length},()=>n(24)-5);
const flags=()=>Array.from({length:10},()=>n(2)===1);
const records=()=>Array.from({length:7},(_,i)=>({id:i+1,done:!!n(2),points:n(18)}));
const words=["red","a b","a/b","a+b","x:y","fr","K&Q","42","1=2","?","A","é","a.b","-1"];
const word=()=>words[n(words.length)];
const text=()=>[word(),word(),word()].join(" ");
const json=x=>JSON.stringify(x);
function family(domain,slug,train,label,inputs,actual,wrong1,wrong2){
 const seen=new Set(),answers=new Set();
 const code=actual.toString().replace(/\s+/g," ");
 for(let tries=0;seen.size<20 && tries<5000;tries++){
 const args=inputs();
 if(seen.has(json(args))) continue;
 const values=[actual,wrong1,wrong2].map(fn=>json(fn(...structuredClone(args))));
 if(new Set(values).size!==3 || values.some(x=>x===undefined))continue;
 seen.add(json(args)); answers.add(values[0]);
 const call="("+code+")("+args.map(x=>json(x)).join(", ")+")";
// Replay the exact rendered program from the fixed functions above, before publication.
// Never run downloaded task JSON or an answer supplied by a model.
assert.equal(json(new Function('"use strict"; return '+call)()), values[0]);
const prompt=label+" Which JSON value does this call return?\n"+call;
 out.push([domain,slug,train,prompt,values]);
 }
 assert.equal(seen.size,20,slug);
 assert.ok(answers.size>=3,slug+" needs more output diversity");
}
const ts=(...args)=>family("typescript",...args);
// Runtime semantics shared by JavaScript and TypeScript. No type-level inference.
ts("window",true,"Read a slice of a zero-based event log.",()=>[list(10),n(4)+1,n(3)+2],
 (log,start,count)=>log.slice(start,start+count),
 (log,start,count)=>log.slice(start-1,start+count-1),
 (log,start,count)=>log.slice(start,start+count+1));
ts("price-order",true,"An order summary displays the cheapest SKUs first.",()=>[list(),n(3)+2],
 (prices,k)=>prices.toSorted((a,b)=>a-b).slice(0,k),
 (prices,k)=>prices.toSorted().slice(0,k),
 (prices,k)=>prices.toSorted((a,b)=>b-a).slice(0,k));
ts("nullish",false,"Resolve feature settings with defaults.",()=>[[null,false,0,"",n(),null,n(4)],n()+1],
 (values,fallback)=>values.map(v=>v??fallback),
 (values,fallback)=>values.map(v=>v||fallback),
 (values,fallback)=>values.filter(Boolean));
ts("deduplication",false,"A cache retains unique identifiers.",()=>[Array.from({length:9},()=>n(6))],
 ids=>[...new Set(ids)],
 ids=>[...new Set(ids)].sort(),
 ids=>ids.filter((x,i)=>ids.lastIndexOf(x)===i));
ts("computed-key",false,"An object merge patches one inventory field.",()=>[{a:n(),b:n(),c:n()},["a","b","c"][n(3)],n()],
 (stock,key,qty)=>({...stock,[key]:qty}),
 (stock,key,qty)=>({...stock,[key]:stock[key]+qty}),
 (stock,key,qty)=>({[key]:qty,...stock}));
ts("bitmask",false,"Select active permission flags.",()=>[n(254)+1,[1,2,4,8,16,32,64,128]],
 (mask,flags)=>flags.filter(f=>(mask&f)!==0),
 (mask,flags)=>flags.filter(f=>(mask&f)===0),
 (mask,flags)=>flags.filter(f=>f<=mask));
ts("chunking",false,"Group entries into consecutive batches.",()=>[list(n(4)+6),n(3)+2],
 (xs,k)=>Array.from({length:Math.ceil(xs.length/k)},(_,i)=>xs.slice(i*k,(i+1)*k)),
 (xs,k)=>Array.from({length:Math.floor(xs.length/k)},(_,i)=>xs.slice(i*k,(i+1)*k)),
 (xs,k)=>Array.from({length:Math.ceil(xs.length/k)},(_,i)=>xs.slice(i*k,(i+1)*k-1)));
ts("invoice-rounding",false,"Calculate tax in cents for fractional prices.",()=>[Array.from({length:8},()=>n(300)+1),[7,13,17,21][n(4)]],
 (prices,pct)=>prices.reduce((sum,p)=>sum+Math.round(p*pct/100),0),
 (prices,pct)=>Math.round(prices.reduce((a,b)=>a+b)*pct/100),
 (prices,pct)=>prices.reduce((sum,p)=>sum+Math.floor(p*pct/100),0));
ts("flatten-tags",false,"Read the tags after flattening one array level.",()=>[[[word(),[word()]],[word(),word()],[[word()]]]],
 groups=>groups.flat(),
 groups=>groups.flat(2),
 groups=>groups.map(g=>g[0]));

const react=(...args)=>family("react",...args);
react("queued-updates",true,"A React handler batches state updates. This pure reducer models the queue, where a number replaces the state.",()=>[n()+1,[n()+1,"inc","inc",n()+1,"inc"]],
 (initial,queue)=>queue.reduce((v,op)=>op==="inc"?v+1:op,initial),
 (initial,queue)=>queue.reduce((v,op)=>op==="inc"?v+1:v+op,initial),
 (initial,queue)=>initial+queue.filter(x=>x==="inc").length);
react("visible-keys",false,"A React list computes the keys for visible rows.",()=>[records(),n(14)+1],
 (rows,min)=>rows.filter(r=>!r.done&&r.points>=min).map(r=>r.id),
 (rows,min)=>rows.filter(r=>r.points>=min).map(r=>r.id),
 (rows,min)=>rows.filter(r=>!r.done).map(r=>r.id));
react("toggle-row",true,"A checkbox calls a React state updater.",()=>[flags(),n(8)+1],
 (checks,i)=>checks.map((v,j)=>j===i?!v:v),
 (checks,i)=>checks.map((v,j)=>j===i-1?!v:v),
 (checks,i)=>checks.map((v,j)=>j===i+1?!v:v));
react("cart-reducer",false,"A cart dispatches quantity changes with a zero floor after every action.",()=>[n(5),list(7).map(x=>x-6)],
 (qty,actions)=>actions.reduce((q,d)=>Math.max(0,q+d),qty),
 (qty,actions)=>Math.max(0,actions.reduce((q,d)=>q+d,qty)),
 (qty,actions)=>actions.reduce((q,d)=>q+Math.max(0,d),qty));
react("derived-totals",false,"A React selector derives two badge counts.",()=>[records()],
 rows=>[rows.filter(r=>r.done).length,rows.filter(r=>!r.done).reduce((a,r)=>a+r.points,0)],
 rows=>[rows.filter(r=>!r.done).length,rows.filter(r=>r.done).reduce((a,r)=>a+r.points,0)],
 rows=>[rows.length,rows.reduce((a,r)=>a+r.points,0)]);
react("controlled-input",false,"An onChange handler normalizes an input field.",()=>[" "+text()+"  ",n(7)+3],
 (raw,max)=>raw.trim().slice(0,max).toLowerCase(),
 (raw,max)=>raw.slice(0,max).trim().toLowerCase(),
 (raw,max)=>raw.trim().toLowerCase().slice(-max));
react("undo-stack",false,"A custom hook keeps a bounded history before undo.",()=>[list(),n(3)+2,n()],
 (past,size,current)=>[...past,current].slice(-size).slice(0,-1),
 (past,size,current)=>past.slice(-size),
 (past,size,current)=>[...past,current].slice(-size));
react("context-override",false,"A context provider merges layout preferences.",()=>[{size:n(10),gap:n(),mode:"auto"},{gap:n(),mode:"dark"}],
 (parent,local)=>({...parent,...local}),
 (parent,local)=>({...local,...parent}),
 (parent,local)=>({...local}));

const api=(...args)=>family("api",...args);
api("query-encoding",true,"Build a URL query using the standard URLSearchParams API.",()=>[text(),n(31)],
 (q,page)=>new URLSearchParams({q,page:String(page)}).toString(),
 (q,page)=>"q="+encodeURIComponent(q)+"&page="+page,
 (q,page)=>"q="+q+"&page="+page);
api("retry-backoff",false,"An API client schedules retry delays in milliseconds.",()=>[n(75)+25,n(500)+100,n(4)+3],
 (base,cap,k)=>Array.from({length:k},(_,i)=>Math.min(cap,base*2**i)),
 (base,cap,k)=>Array.from({length:k},(_,i)=>base*2**i),
 (base,cap,k)=>Array.from({length:k},(_,i)=>Math.min(cap,base*2**(i+1))));
api("cursor-page",false,"A cursor endpoint sends a page and a continuation marker.",()=>[list(8),n(3)+1,n(3)+2],
 (xs,offset,n)=>[xs.slice(offset,offset+n),offset+n],
 (xs,offset,n)=>[xs.slice(offset,offset+n),offset+n-1],
 (xs,offset,n)=>[xs.slice(offset+1,offset+n+1),offset+n+1]);
api("http-retry",false,"Find request indexes selected for retry by this endpoint policy.",()=>[Array.from({length:9},()=>[200,202,400,404,429,500,502,503][n(8)])],
 codes=>codes.flatMap((c,i)=>c===429||c>=500?[i]:[]),
 codes=>codes.flatMap((c,i)=>c>=500?[i]:[]),
 codes=>codes.flatMap((c,i)=>c>=400?[i]:[]));
api("cache-expiry",false,"The API cache expires entries at the exact TTL boundary.",()=>[n(1000),n(20)+1,Array.from({length:6},()=>n(25))],
 (now,ttl,ages)=>ages.map(age=>age>=ttl?null:now+ttl-age),
 (now,ttl,ages)=>ages.map(age=>age>ttl?null:now+ttl-age),
 (now,ttl,ages)=>ages.map(age=>age>=ttl?null:now+ttl));
api("resource-path",false,"Build an API path with escaped segments.",()=>[[word(),word(),word(),word()]],
 parts=>"/v1/"+parts.map(encodeURIComponent).join("/"),
 parts=>"/v1/"+encodeURIComponent(parts.join("/")),
 parts=>"/v1/"+parts.join("/"));
api("response-envelope",false,"An endpoint removes the internal fields of completed rows.",()=>[records()],
 rows=>rows.filter(r=>r.done).map(({id,points})=>({id,points})),
 rows=>rows.filter(r=>!r.done).map(({id,points})=>({id,points})),
 rows=>rows.map(({id,points})=>({id,points})));
api("rate-window",false,"Count requests in the rolling time window.",()=>[Array.from({length:12},()=>n(16)),n(8)+4],
 (ages,window)=>ages.filter(a=>a<window).length,
 (ages,window)=>ages.filter(a=>a<=window).length,
 (ages,window)=>ages.filter(a=>a>=window).length);

const tests=(...args)=>family("tests",...args);
tests("spy-order",true,"A test spy records calls. Identify the arguments from a one-based call index.",()=>[Array.from({length:6},()=>[n(),word()]),n(4)+2],
 (calls,k)=>calls[k-1], (calls,k)=>calls[k], (calls,k)=>calls.at(-k));
tests("fake-clock",false,"A fake clock runs due timers in timestamp order. Output original timer indexes.",()=>[list().map(x=>x+5),n(16)+4],
 (times,now)=>times.map((ms,i)=>({ms,i})).filter(t=>t.ms<=now).sort((a,b)=>a.ms-b.ms).map(t=>t.i),
 (times,now)=>times.flatMap((ms,i)=>ms<=now?[i]:[]),
 (times,now)=>times.flatMap((ms,i)=>ms<now?[i]:[]));
tests("tolerance",false,"A numeric test checks absolute tolerance, returning passing indexes.",()=>[list(9),n(10),n(5)+1],
 (values,ref,eps)=>values.flatMap((v,i)=>Math.abs(v-ref)<=eps?[i]:[]),
 (values,ref,eps)=>values.flatMap((v,i)=>Math.abs(v-ref)<eps?[i]:[]),
 (values,ref,eps)=>values.flatMap((v,i)=>v-ref<=eps?[i]:[]));
tests("fixture-reset",false,"Test setup recreates a mutable fixture before each test.",()=>[list(3),list(4)],
 (setup,adds)=>adds.map(v=>[...setup,v]),
 (setup,adds)=>adds.map((v,i)=>[...setup,...adds.slice(0,i+1)]),
 (setup,adds)=>adds.map(v=>[v,...setup]));
tests("mock-once",false,"A mock returns staged values before falling back to the default.",()=>[list(3),n(),n(4)+5],
 (queue,fallback,k)=>Array.from({length:k},(_,i)=>queue[i]??fallback),
 (queue,fallback,k)=>Array.from({length:k},(_,i)=>queue[i]||fallback),
 (queue,fallback,k)=>Array.from({length:k},(_,i)=>queue[i%queue.length]));
tests("snapshot-keys",false,"A snapshot strips volatile fields and sorts the remaining keys.",()=>[[word(),"time",word(),"id",word()]],
 keys=>keys.filter(k=>k!=="time"&&k!=="id").sort(),
 keys=>keys.filter(k=>k!=="time"&&k!=="id"),
 keys=>keys.filter(k=>k!=="time").sort());
tests("retry-count",false,"The test runner stops on first success or after the attempt limit.",()=>[flags(),n(6)+3],
 (passes,limit)=>passes.slice(0,limit).indexOf(true)+1||limit,
 (passes,limit)=>passes.slice(0,limit).indexOf(true),
 (passes,limit)=>passes.slice(0,limit).filter(Boolean).length);
tests("threshold-gate",false,"A CI gate lists suites whose coverage is below the configured threshold.",()=>[list(10).map(v=>v+75),n(12)+74],
 (scores,min)=>scores.flatMap((s,i)=>s<min?[i]:[]),
 (scores,min)=>scores.flatMap((s,i)=>s<=min?[i]:[]),
 (scores,min)=>scores.flatMap((s,i)=>s>=min?[i]:[]));
console.log(JSON.stringify(out));
