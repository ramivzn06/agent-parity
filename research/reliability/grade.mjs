import fs from 'node:fs';
import {spawnSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {isDeepStrictEqual as same} from 'node:util';
import {randomUUID,createHash} from 'node:crypto';
const path=p=>new URL(p,import.meta.url);
const text=p=>fs.readFileSync(path(p),'utf8').replaceAll('\r\n','\n');
const read=p=>JSON.parse(text(p));
const write=(p,x)=>fs.writeFileSync(path(p),JSON.stringify(x,null,2)+'\n');
const image='node@sha256:83d923b3c7447fd998cbada9d918d67f64efc7375a104f4ce681f0e8cd496400';
const models=read('../native/protocol.json').models;
const tasks=read('suite/tasks.json');
const families=Array.from(new Set(tasks.map(t=>t.id.slice(0,-3))));
const lookup=new Map(tasks.map(t=>[t.id,t]));
const cases=t=>t.acceptance.concat(t.regression);
function run(jobs){
 const name='parity-'+randomUUID();
 const result=spawnSync('docker',['run','--rm','--pull=never','-i','--name',name,'--network=none','--read-only','--cap-drop=ALL','--security-opt=no-new-privileges','--user=65534:65534','--pids-limit=64','--memory=256m','--memory-swap=256m','--cpus=1','--log-driver=none','--entrypoint=node',image,'--max-old-space-size=96','-e',text('worker.cjs')],{input:JSON.stringify(jobs),timeout:30000,maxBuffer:2097152,encoding:'utf8'});
 if(result.error)spawnSync('docker',['rm','-f',name],{timeout:5000});
 if(result.status!==0)throw Error(result.stderr?.slice(-400)||'Docker execution failed');
 const answers=JSON.parse(result.stdout);
 assert.equal(answers.length,jobs.length);
 return answers;
}
function decode(raw){
 try{
 const list=JSON.parse(raw.replace(/^$\n/,'').replace(/^```(?:json)?\s*/,'').replace(/\s*```$/,''));
 return Array.isArray(list)?list:[];
 }catch{return []}
}
function select(items,t){
 const hits=items.filter(x=>x?.id===t.id);
 if(hits.length!==1||!['a','b'].every(k=>typeof hits[0][k]==='string'&&hits[0][k].length<=4096&&hits[0][k].trim()!==t[k].trim()))return null;
 return {a:hits[0].a,b:hits[0].b};
}
function score(t,submission,actual){
 const tests=cases(t);
 assert.equal(actual.length,tests.length);
 const failed=tests.flatMap((c,i)=>same(actual[i],[c.mid,c.expected])?[]:[i]);
 const regressions=failed.filter(i=>i>=t.acceptance.length).length;
 return {status:submission&&!failed.length?'passed':'failed',regressions:submission?regressions:null,failed:submission?failed:[],valid:!!submission};
}
const mode=process.argv[2];
if(mode==='--controls'){
 const refs=read('suite/reference.json');
 for(const t of tasks){
 const ref=refs.find(x=>x.id===t.id);
 const inputs=cases(t).map(c=>c.input);
 const pairs=[[t.a,t.b],[ref.a,ref.b]];
 const [bad,good]=run(pairs.map(([a,b])=>({a,b,inputs})));
 assert.equal(score(t,t,bad).status,'failed');
 assert.equal(score(t,ref,good).status,'passed',t.id);
 }
 console.log('100 control pairs passed');process.exit();
}
const rows=[];
for(let repeat=1;repeat<=3;repeat++)for(let batch=1;batch<=10;batch++)for(const model of models){
 const key=model+'-'+repeat+'-'+batch;
 const rawFile='runs/'+key+'.json';
 if(mode==='--collect'&&(!fs.existsSync(path(rawFile))||!fs.statSync(path(rawFile)).size))continue;
 const raw=read(rawFile);
 const ids=families.map((name,j)=>name+'-'+String((batch-1+j)%10+1).padStart(2,'0'));
 const items=decode(raw.answer??'');
 if(mode==='--collect'&&raw.status!=='completed')continue;
 assert.deepEqual([raw.model,raw.repeat,raw.batch],[model,repeat,batch]);
 const picks=ids.map(id=>select(items,lookup.get(id)));
 const record='reports/'+key+'.json';
 const hash=createHash('sha256').update(text(rawFile)).digest('hex');
 if(mode==='--external'||mode==='--execute'||(mode==='--collect'&&!fs.existsSync(path(record)))){
 const jobs=ids.map((id,i)=>({...picks[i],inputs:cases(lookup.get(id)).map(c=>c.input)}));
 const outputs=run(jobs);
 write(record,{image,source:'../'+rawFile,hash,items:ids.map((id,i)=>({id,submission:picks[i],actual:outputs[i]}))});
 }
 const report=read(record);
 assert.equal(report.hash,hash);assert.equal(report.image,image);assert.equal(report.items.length,10);
 for(const [i,id] of ids.entries()){
 const t=lookup.get(id),item=report.items[i];
 assert.equal(item.id,id);assert.deepEqual(item.submission,picks[i]);
 const grade=score(t,picks[i],item.actual);
 rows.push({model,ticket:id,level:t.level,repeat,...grade,status:raw.status==='completed'?grade.status:'unavailable',proof:record});
 }
}
if(mode==='--collect'){console.log(rows.length);process.exit()}
if(mode==='--external') assert.deepEqual(models,['external']);
assert.equal(rows.length,mode==='--external'?300:900);
if(mode==='--write'||mode==='--external')write('results.json',rows);
assert.deepEqual(rows,read('results.json'));
for(const m of models){
 const r=rows.filter(x=>x.model===m);
 console.log(m,r.filter(x=>x.status==='passed').length,'passed',r.filter(x=>!x.valid).length,'invalid',r.filter(x=>x.regressions>0).length,'regressed');
}
