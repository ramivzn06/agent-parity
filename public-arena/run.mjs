import {runArena} from "./arena.mjs";
const args=process.argv.slice(2);
if(args.length && (args.length!==1||args[0]!=="--qwen"))throw Error("Use node run.mjs or node run.mjs --qwen");
const rows=await runArena({repetitions:2,...(args.length?{adapters:["direct=qwen.mjs","examples=qwen-examples.mjs"]}:{})});
for(const row of rows) console.log(JSON.stringify(row));
