"""Rebuild the public test metadata. No reference patch or hints are selected."""
import hashlib
import json
from pathlib import Path
import re
import subprocess
import sys
import duckdb

ROOT = Path(__file__).resolve().parent
REV = '6ec7bb89b9342f664a54a6e0a6ea6501d3437cc2'
SHA = '7a21f37b8bc179c7db5beeb14e88ac538ba283455c776e6b2535bbfb6e3551b4'
PATH = Path(sys.argv[1])
if hashlib.sha256(PATH.read_bytes()).hexdigest() != SHA:
    raise ValueError(f'Expected SWE-bench Lite test parquet from {REV}')
rows = duckdb.read_parquet(str(PATH)).project(
    'instance_id,repo,base_commit,problem_statement,FAIL_TO_PASS,PASS_TO_PASS'
).order('instance_id').fetchall()


def lookup():
    links = {}
    for repo in sorted({r[1] for r in rows}):
        owner, name = repo.split('/')
        ids = [r[0] for r in rows if r[1] == repo]
        for offset in range(0, len(ids), 25):
            batch = ids[offset:offset+25]
            fields = ''.join(
                'p%d:pullRequest(number:%s){title closingIssuesReferences(first:10){nodes{url title}}}' %
                (i, key.rsplit('-', 1)[1]) for i, key in enumerate(batch))
            query = '{repository(owner:"%s",name:"%s"){%s}}' % (owner, name, fields)
            response = json.loads(subprocess.check_output(
                ['gh','api','graphql','-f','query='+query]))['data']['repository']
            for i, key in enumerate(batch):
                pr = response['p%d' % i]
                candidates = pr['closingIssuesReferences']['nodes']
                title = next(r[3].strip().splitlines()[0] for r in rows if r[0] == key)
                matched = [x['url'] for x in candidates if x['title'].strip() == title]
                if len(matched) == 1:
                    links[key] = matched[0]
                elif repo == 'django/django':
                    ticket = re.match(r'^Fixed #(\d+)\b', pr['title'], re.I)
                    if ticket:
                        links[key] = 'https://code.djangoproject.com/ticket/' + ticket[1]
    return links


def dump(path, data):
    path.write_text(json.dumps(data, indent=2, ensure_ascii=False, sort_keys=True)+'\n', encoding='utf8')


cache = ROOT / 'links.json'
if '--refresh-links' in sys.argv:
    dump(cache, lookup())
links = json.loads(cache.read_text())
tickets = []
for key, repo, commit, body, fail, keep in rows:
    tickets.append(dict(instance_id=key, repo=repo, base_commit=commit,
                        issue_url=links.get(key), title=body.strip().splitlines()[0].strip(),
                        pr_url=f'https://github.com/{repo}/pull/{key.rsplit("-",1)[1]}',
                        fail_to_pass=len(json.loads(fail)), pass_to_pass=len(json.loads(keep))))
dump(ROOT / 'tickets.json', tickets)
