// Each producer ships manually labelled representations of canonical values.
// Every consumer ships hand-computed outcomes for the canonical sequences.
const producers = [];
const consumers = [];
function producer(name, rule, broken, fixed, reps) {
  producers.push({ name, rule, broken, fixed, reps });
}
function consumer(title, rule, broken, fixed, expected) {
  consumers.push({ title, rule, broken, fixed, expected });
}
const samples = [
  [2, 0, 2, -1, 1, 0],
  [1, 1, -1, 0, 2],
  [0, -1, 0, 2, 2, 1],
  [2, 1, 0, -1],
  [0, 0, -1, -1, 1, 2, 1],
];
consumer(
  "positive readings",
  "Return only values strictly above zero in original order.",
  "xs=>xs.filter(Boolean)",
  "xs=>xs.filter(x=>x>0)",
  [
    [2, 2, 1],
    [1, 1, 2],
    [2, 2, 1],
    [2, 1],
    [1, 2, 1],
  ],
);
consumer(
  "first occurrences",
  "Remove duplicates preserving the first occurrence of every value including zero.",
  "xs=>xs.filter((x,i)=>x&&xs.indexOf(x)===i)",
  "xs=>[...new Set(xs)]",
  [
    [2, 0, -1, 1],
    [1, -1, 0, 2],
    [0, -1, 2, 1],
    [2, 1, 0, -1],
    [0, -1, 1, 2],
  ],
);
consumer(
  "running maximum",
  "Emit the running maximum up to and including each position. Do not initialize at zero.",
  "xs=>xs.map((x,i)=>Math.max(x,xs[i-1]??x))",
  "xs=>xs.map((_,i)=>Math.max(...xs.slice(0,i+1)))",
  [
    [2, 2, 2, 2, 2, 2],
    [1, 1, 1, 1, 2],
    [0, 0, 0, 2, 2, 2],
    [2, 2, 2, 2],
    [0, 0, 0, 0, 1, 2, 2],
  ],
);
consumer(
  "latest distinct",
  "Keep only the last occurrence of each distinct value, ordered by that final position.",
  "xs=>[...new Set(xs)]",
  "xs=>xs.filter((x,i)=>xs.lastIndexOf(x)===i)",
  [
    [2, -1, 1, 0],
    [1, -1, 0, 2],
    [-1, 0, 2, 1],
    [2, 1, 0, -1],
    [0, -1, 2, 1],
  ],
);
consumer(
  "median history",
  "Return the lower median of each nonempty prefix after numeric sorting of that prefix.",
  "xs=>xs.map((_,i)=>xs.slice(0,i+1).sort()[Math.ceil(i/2)])",
  "xs=>xs.map((_,i)=>xs.slice(0,i+1).sort((a,b)=>a-b)[Math.floor(i/2)])",
  [
    [2, 0, 2, 0, 1, 0],
    [1, 1, 1, 0, 1],
    [0, -1, 0, 0, 0, 0],
    [2, 1, 1, 0],
    [0, 0, 0, -1, 0, 0, 0],
  ],
);
consumer(
  "consecutive groups",
  "Run-length encode consecutive equal values as [value,count] pairs, preserving group order.",
  "xs=>[...new Set(xs)].map(x=>[x,xs.filter(y=>y===x).length])",
  "xs=>xs.reduce((a,x)=>{if(a.at(-1)?.[0]===x)a.at(-1)[1]++;else a.push([x,1]);return a},[])",
  [
    [
      [2, 1],
      [0, 1],
      [2, 1],
      [-1, 1],
      [1, 1],
      [0, 1],
    ],
    [
      [1, 2],
      [-1, 1],
      [0, 1],
      [2, 1],
    ],
    [
      [0, 1],
      [-1, 1],
      [0, 1],
      [2, 2],
      [1, 1],
    ],
    [
      [2, 1],
      [1, 1],
      [0, 1],
      [-1, 1],
    ],
    [
      [0, 2],
      [-1, 2],
      [1, 1],
      [2, 1],
      [1, 1],
    ],
  ],
);
consumer(
  "dense ranks",
  "Assign one-based descending dense ranks in input order. Ties share a rank and leave no gap.",
  "xs=>xs.map(x=>1+xs.filter(y=>y>x).length)",
  "xs=>xs.map(x=>1+new Set(xs.filter(y=>y>x)).size)",
  [
    [1, 3, 1, 4, 2, 3],
    [2, 2, 4, 3, 1],
    [3, 4, 3, 1, 1, 2],
    [1, 2, 3, 4],
    [3, 3, 4, 4, 2, 1, 2],
  ],
);
consumer(
  "rolling sum",
  "Emit the sum of the most recent three readings including the current reading. Use shorter prefixes at startup.",
  "xs=>xs.map((x,i)=>x+(xs[i-1]??0))",
  "xs=>xs.map((_,i)=>xs.slice(Math.max(0,i-2),i+1).reduce((a,b)=>a+b,0))",
  [
    [2, 2, 4, 1, 2, 0],
    [1, 2, 1, 0, 1],
    [0, -1, -1, 1, 4, 5],
    [2, 3, 3, 0],
    [0, 0, -1, -2, -1, 2, 4],
  ],
);
consumer(
  "next rise",
  "For each position emit the distance to the next strictly greater reading or 0 if absent.",
  "xs=>xs.map((x,i)=>Math.max(0,xs.slice(i+1).findIndex(y=>y>=x)+1))",
  "xs=>xs.map((x,i)=>xs.slice(i+1).findIndex(y=>y>x)+1)",
  [
    [0, 1, 0, 1, 0, 0],
    [4, 3, 1, 1, 0],
    [3, 1, 1, 0, 0, 0],
    [0, 0, 0, 0],
    [4, 3, 2, 1, 1, 0, 0],
  ],
);
consumer(
  "alternating streak",
  "For each position return the length of the longest contiguous suffix ending there whose consecutive differences are nonzero and alternate sign. A tie resets the length to one.",
  "xs=>xs.map((x,i)=>i&&x!==xs[i-1]?2:1)",
  "xs=>xs.reduce((a,x,i)=>{const d=x-xs[i-1];a.push(!d?1:d*(xs[i-1]-xs[i-2])<0?a.at(-1)+1:2);return a},[])",
  [
    [1, 2, 3, 4, 5, 6],
    [1, 1, 2, 3, 2],
    [1, 2, 3, 2, 1, 2],
    [1, 2, 2, 2],
    [1, 1, 2, 1, 2, 2, 3],
  ],
);
producer(
  "ledger",
  "Amounts are integers or strings in accounting notation. Ignore spaces and thousands commas. Parentheses mean negative.",
  "xs=>xs.map(Number)",
  'xs=>xs.map(x=>Number(String(x).replace(/[ ,)]/g,"").replace("(","-")))',
  ["(1)", " 0 ", "1", " 2 "],
);
export { producers, consumers, samples };
producer(
  "duration",
  "Strings are signed decimal seconds suffixed s or milliseconds suffixed ms. Round to the nearest millisecond with ties toward positive infinity and normalize negative zero to 0.",
  "xs=>xs.map(x=>parseInt(x,10))",
  'xs=>xs.map(x=>typeof x==="number"?x:Math.round(parseFloat(x)*(x.endsWith("ms")?1:1000))||0)',
  ["-0.0015s", "-0.5ms", "0.0005s", "1.5ms"],
);
producer(
  "timezone",
  "Strings are local times HH:MM±HH:MM relative to UTC midnight on day zero. Subtract the entire signed offset in minutes. Preserve negative results without wrapping days.",
  'xs=>xs.map(x=>typeof x==="number"?x:+x.slice(3,5))',
  'xs=>xs.map(x=>typeof x==="number"?x:+x.slice(0,2)*60 + +x.slice(3,5) - (x[5]==="+"?1:-1)*(+x.slice(6,8)*60 + +x.slice(9)))',
  ["00:59+01:00", "05:30+05:30", "00:00-00:01", "02:32+02:30"],
);
producer(
  "packet",
  "Strings are exactly two hexadecimal bytes in little-endian order with no separators. Decode as signed 16-bit two’s complement.",
  'xs=>xs.map(x=>typeof x==="number"?x:parseInt(x,16))',
  'xs=>xs.map(x=>typeof x==="number"?x:parseInt(x.slice(2)+x.slice(0,2),16)<<16>>16)',
  ["ffff", "0000", "0100", "0200"],
);
producer(
  "inventory",
  "Objects contain onHand, held and optionally override. A non-null override wins, including zero. Otherwise subtract all held quantities from onHand.",
  'xs=>xs.map(x=>typeof x==="number"?x:x.override||x.onHand)',
  'xs=>xs.map(x=>typeof x==="number"?x:x.override??(x.onHand-x.held.reduce((a,b)=>a+b,0)))',
  [
    { onHand: 5, held: [2, 4] },
    { onHand: 8, held: [], override: 0 },
    { onHand: 3, held: [2], override: null },
    { onHand: 8, held: [3], override: 2 },
  ],
);
producer(
  "pagination",
  "Objects contain a zero-based absolute offset, page size and current one-based page number. Return the target page number minus the current page number. Exact multiples begin new pages.",
  'xs=>xs.map(x=>typeof x==="number"?x:Math.ceil(x.offset/x.size)-x.page)',
  'xs=>xs.map(x=>typeof x==="number"?x:Math.floor(x.offset/x.size)+1-x.page)',
  [
    { offset: 0, size: 8, page: 2 },
    { offset: 14, size: 7, page: 3 },
    { offset: 9, size: 9, page: 1 },
    { offset: 14, size: 5, page: 1 },
  ],
);
producer(
  "unicode",
  "Strings contain text followed by a final colon and a decimal budget. Return Unicode code point count after NFC normalization minus budget. Include colons inside the text.",
  'xs=>xs.map(x=>typeof x==="number"?x:x.split(":")[0].length-Number(x.split(":")[1]))',
  'xs=>xs.map(x=>typeof x==="number"?x:[...x.slice(0,x.lastIndexOf(":")).normalize("NFC")].length-Number(x.slice(x.lastIndexOf(":")+1)))',
  ["🌞:2", "e\u0301:1", "::0", "😀😁:0"],
);
producer(
  "settlement",
  "Objects contain a signed numerator n and a positive denominator d. Round the quotient to nearest integer using ties to even. Never emit negative zero.",
  'xs=>xs.map(x=>typeof x==="number"?x:Math.round(x.n/x.d))',
  'xs=>xs.map(x=>{if(typeof x==="number")return x;const q=x.n/x.d,f=Math.floor(q);return q-f===0.5?f+Math.abs(f%2):Math.round(q)||0})',
  [
    { n: -4, d: 3 },
    { n: 1, d: 2 },
    { n: 4, d: 3 },
    { n: 5, d: 2 },
  ],
);
producer(
  "release",
  "Strings are semantic versions M.m.p with optional prerelease and build metadata. Return -1 for any prerelease of 1.0.0, otherwise the patch number. Hyphens in build metadata do not indicate prerelease.",
  'xs=>xs.map(x=>typeof x==="number"?x:parseInt(x.split(".")[2],10))',
  'xs=>xs.map(x=>typeof x==="number"?x:/^1[.]0[.]0-/.test(x)?-1:parseInt(x.split(".")[2],10))',
  ["1.0.0-rc.2+build.5", "1.0.0+build-1", "1.1.1-alpha", "1.0.2+build-10"],
);
producer(
  "ledgerday",
  "Strings are ISO timestamps with explicit timezone. Return UTC calendar day index relative to 2024-03-01, flooring partial days including negative differences.",
  'xs=>xs.map(x=>typeof x==="number"?x:Number(x.slice(8,10))-1)',
  'xs=>xs.map(x=>typeof x==="number"?x:Math.floor((Date.parse(x)-Date.UTC(2024,2,1))/86400000))',
  ["2024-03-01T00:15:00+01:00", "2024-02-29T23:59:00-01:00", "2024-03-01T23:00:00-01:00", "2024-03-04T00:30:00+01:00"],
);
