"""Rebuild the public benchmark from trusted, local programs. No model call."""
import argparse
import collections
import hashlib
import json
from pathlib import Path
import random
import sqlite3
import subprocess

ROOT = Path(__file__).resolve().parent
rng = random.Random(77925)
cases = json.loads(subprocess.check_output(['node', 'fixtures.mjs'], cwd=ROOT))
assert len(cases) == 660

def compact(value):
    return json.dumps(value, ensure_ascii=False, separators=(',', ':'), allow_nan=False)

def nums():
    return [rng.randrange(-5, 11) for _ in range(9)]

def words():
    return [rng.choice(['api','GET','v2','a','two words','1','xy','v10']) for _ in range(7)]

def add(family, train, label, params, sources):
    seen = set()
    # Sources are constants from this file. Arguments are passed as values.
    programs = [compile(src, '<fixture>', 'eval') for src in sources]
    for _ in range(4000):
        args = params()
        values = [compact(eval(code, {'__builtins__': {
            'sorted': sorted, 'len': len, 'sum': sum, 'enumerate': enumerate,
            'list': list, 'range': range, 'dict': dict, 'zip': zip, 'abs': abs}, **args.copy()}))
                  for code in programs]
        if len(set(values)) < 3 or compact(args) in seen:
            continue
        seen.add(compact(args))
        prompt = label + ' Which JSON value results under Python 3?\n'
        prompt += '\n'.join(f'{k} = {v!r}' for k,v in args.items()) + '\n' + sources[0]
        cases.append(('python', family, train, prompt, values))
        if len(seen) == 20:
            return
    raise ValueError(family)

add('stride', True, 'Sample the event buffer.', lambda: dict(xs=nums(),k=rng.randrange(2,5)),
    ['xs[1::k]', 'xs[::k]', 'xs[::-k]'])
add('negative-division', True, 'Compute page indexes for signed offsets.', lambda: dict(xs=nums(),k=rng.randrange(2,7)),
    ['[x // k for x in xs]', '[x % k for x in xs]', '[abs(x) // k for x in xs]'])
add('stable-sort', False, 'Order filenames by length.', lambda: dict(names=words()),
    ['sorted(names,key=len)', 'sorted(names)', 'sorted(names,key=len,reverse=True)'])
add('zip-truncation', False, 'Pair column headers and fields.', lambda: dict(keys=words(),xs=nums()),
    ['list(zip(keys,xs))', 'list(zip(keys,xs[1:]))', 'list(zip(keys,xs[-len(keys):]))'])
add('enumerate', False, 'Report row numbers containing invalid balances.', lambda: dict(xs=nums(),start=rng.randrange(1,9)),
    ['[i for i,x in enumerate(xs,start) if x<0]', '[i for i,x in enumerate(xs) if x<0]', '[i for i,x in enumerate(xs,start) if x<=0]'])
add('string-split', False, 'Parse only the first few path components.', lambda: dict(path='/'.join(words()),n=rng.randrange(1,4)),
    ["path.split('/',n)", "path.rsplit('/',n)", "path.split('/')[:n+1]"])
add('index-map', False, 'Resolve repeated names in a lookup table. Compare JSON objects ignoring key order.', lambda: dict(keys=words(),xs=nums()),
    ['dict(zip(keys,xs))', 'dict(zip(keys,xs[1:]))', 'dict(zip(keys[::-1],xs))'])
add('sliding-sum', False, 'Compute trailing event totals.', lambda: dict(xs=nums(),k=rng.randrange(2,6)),
    ['[sum(xs[i:i+k]) for i in range(len(xs)-k+1)]','[sum(xs[i:i+k]) for i in range(len(xs)-k)]','[sum(xs[i:i+k]) for i in range(0,len(xs),k)]'])
add('clean-label', False, 'Normalize incoming labels.', lambda: dict(s='  ' + '  '.join(words()) + '   '),
    ["' '.join(s.lower().split())", "s.strip().lower()", "' '.join(s.split())"])

def sql(family,train,label,queries):
    db = sqlite3.connect(':memory:')
    db.execute('CREATE TABLE sale(id INTEGER PRIMARY KEY, team TEXT, qty INTEGER, paid INTEGER)')
    seen=set()
    for _ in range(4000):
        rows=[(i,rng.choice('ABC'),rng.choice([None,1,1,2,3,4,5]),rng.randrange(2)) for i in range(1,8)]
        if compact(rows) in seen:
            continue
        db.execute('DELETE FROM sale')
        db.executemany('INSERT INTO sale VALUES (?,?,?,?)',rows)
        outputs = [compact(db.execute(q).fetchall()) for q in queries]
        if len(set(outputs))!=3:
            continue
        seen.add(compact(rows))
        prompt = label+' Which JSON array of rows does SQLite return?\nsale(id INTEGER PRIMARY KEY, team TEXT, qty INTEGER, paid INTEGER) = '+compact(rows)+'\n'+queries[0]
        cases.append(('sql',family,train,prompt,outputs))
        if len(seen)==20:
            db.close()
            return
    raise ValueError(family)

sql('null-count',True,'Check quantity completeness.',
    ['SELECT '+field+' FROM sale' for field in ['COUNT(qty)','COUNT(*)','COUNT(DISTINCT qty)']])
sql('top-sales',False,'Inspect the two largest sales.',
    ['SELECT id,qty FROM sale ORDER BY '+order+' LIMIT 2' for order in ['qty DESC,id','qty,id','qty DESC,id DESC']])
sql('paid-totals',False,'Compute paid units by team.',
    ['SELECT team,SUM(qty) FROM sale '+condition+' GROUP BY team ORDER BY team' for condition in ['WHERE paid=1','WHERE paid=0','']])
sql('having',False,'Filter teams after grouping.',
    ['SELECT team,COUNT(*) FROM sale GROUP BY team HAVING '+condition+' ORDER BY team' for condition in ['COUNT(*)>=2','COUNT(*)>2','COUNT(qty)>=2']])
sql('null-predicate',False,'Review an inventory exception report.',
    ['SELECT id FROM sale WHERE '+condition+' ORDER BY id' for condition in ['qty<>1','COALESCE(qty,0)<>1','qty=1']])
sql('case-buckets',False,'Compute paid totals including teams with no paid sale.',
    ['SELECT team,SUM(CASE WHEN '+expr+' END) FROM sale GROUP BY team ORDER BY team' for expr in ['paid=1 THEN qty ELSE 0','paid=0 THEN qty ELSE 0','paid=1 THEN 1 ELSE 0']])
sql('offset',True,'Read the second page of sorted inventory.',
    ['SELECT id FROM sale ORDER BY team,id LIMIT 3 OFFSET '+str(offset) for offset in [3,2,4]])
sql('correlation',False,'Find the first recorded sale for each team.',
    ['SELECT id FROM sale a WHERE '+cond+' ORDER BY id' for cond in ['NOT EXISTS (SELECT 1 FROM sale b WHERE b.team=a.team AND b.id<a.id)','NOT EXISTS (SELECT 1 FROM sale b WHERE b.team=a.team AND b.id>a.id)','paid=1']])

def digest(text):
    return hashlib.sha256(text.encode()).hexdigest()

def generate():
    assert len(cases)==1000 and len(set(t[3] for t in cases))==1000
    families=collections.defaultdict(list)
    for domain, family, train, prompt, values in cases:
        assert len(values)==len(set(values))==3
        assert len(set(compact(json.loads(x)) for x in values))==3
        families[(domain,family,train)].append((prompt,values))
    assert len(families)==50
    result=[]
    for group,(key,items) in enumerate(sorted(families.items())):
        domain,family,train=key
        assert len(items)==20 and len(set(vals[0] for _,vals in items))>=3, family
        # Rotate the extra answer positions across families. Shuffle within a family.
        positions=sorted(range(20),key=lambda i:digest(domain+family+str(i)))
        for i,(prompt,values) in enumerate(items):
            pos=(group+positions[i])%3
            options=sorted(values[1:],key=lambda v:digest(prompt+v))
            options.insert(pos,values[0])
            result.append(dict(id=f'{domain}-{family}-{i+1:02}',domain=domain,family=family,
                               split='train' if train else 'test',prompt=prompt,choices=options,
                               expected='ABC'[pos]))
    assert len({q['id'] for q in result})==1000
    assert sum(q['split']=='train' for q in result)==200
    assert not ({q['family'] for q in result if q['split']=='train'} & {q['family'] for q in result if q['split']=='test'})
    return result

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--check',action='store_true')
    args=parser.parse_args()
    result=generate()
    target=ROOT/'tasks.json'
    payload='[\n'+',\n'.join(compact(t) for t in result)+'\n]\n'
    if args.check:
        if target.read_bytes()!=payload.encode():
            raise SystemExit('Dataset mismatch. Review the generator and regenerate tasks.json.')
    else:
        target.write_bytes(payload.encode())
    print('Dev1000',len(result),'tasks',len({t['family'] for t in result}),'families',collections.Counter(t['expected'] for t in result),digest(payload))
