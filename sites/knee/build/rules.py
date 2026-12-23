"""Turns the patterns in the project's tools/weak_labels.py into data/rules.json for the browser, and checks that both give the same answer.

Run:  python sites/knee/build/rules.py <path to a clone of harshil-sri/rsna-knee>
Python's \\b and \\w know every alphabet and JavaScript's do not, so those two are spelled out.
"""
import json, os, re, subprocess, sys
clone = sys.argv[1]; sys.dont_write_bytecode = True
sys.path.insert(0, os.path.join(clone, 'tools'))
import weak_labels as w
here = os.path.dirname(os.path.abspath(__file__))
L = r'\p{L}\p{N}_'
B = f'(?:(?<![{L}])(?=[{L}])|(?<=[{L}])(?![{L}]))'

def convert(p):
    out, i = '', 0
    while i < len(p):
        if p[i] == '\\':
            c = p[i + 1]; out += {'b': B, 'w': f'[{L}]', "'": "'"}.get(c, '\\' + c); i += 2
        elif p[i] in 'i\u0131': out += '[i\u0131]'; i += 1       # Python treats the dotted and dotless i as one letter
        else: out += p[i]; i += 1
    return out

names = [n for n in dir(w) if isinstance(getattr(w, n), re.Pattern)]
rules = {n: convert(getattr(w, n).pattern) for n in names}
json.dump(dict(labels=w.LABEL_COLS, rules=rules), open(os.path.join(here, '..', 'data', 'rules.json'), 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
print(len(names), 'patterns')

def parity(texts, name):
    want = [[w.parse_report(t)[c] for c in w.LABEL_COLS] for t in texts]
    js = "const fs=require('fs');global.window={};require(process.argv[1]);const R=window.KneeRules(JSON.parse(fs.readFileSync(process.argv[2],'utf8')));const t=JSON.parse(fs.readFileSync(0,'utf8'));process.stdout.write(JSON.stringify(t.map(x=>{const r=R.read(x).labels;return R.labels.map(l=>r[l])})))"
    r = subprocess.run(['node', '-e', js, os.path.join(here, '..', 'rules.js'), os.path.join(here, '..', 'data', 'rules.json')], input=json.dumps(texts), capture_output=True, text=True, encoding='utf8')
    if r.returncode: print(r.stderr[-1500:]); sys.exit(1)
    got = json.loads(r.stdout); bad = [i for i, (a, b) in enumerate(zip(want, got)) if a != b]
    print(f'{name}: {len(texts)} texts, {len(bad)} differ'); return bad, want, got

own = [l.rstrip('\n').replace('\\n', '\n') for l in open(os.path.join(here, 'sentences.txt'), encoding='utf8') if l.strip() and not l.startswith('#')]
bad, want, got = parity(own, 'sentences written for this site')
for i in bad: print('  ', own[i], want[i], got[i])
hit = {c: sum(v[j] > 0 for v in want) for j, c in enumerate(w.LABEL_COLS)}; print('  times each label fired', hit)
if len(sys.argv) > 2:                                      # optional, local only: count mismatches on the real reports, print no text
    import pandas as pd
    t = pd.read_csv(sys.argv[2])['Report'].tolist(); n = 0
    for k in range(0, len(t), 500): n += len(parity(t[k:k + 500], f'reports {k}')[0])
    print('all reports:', len(t), 'mismatches', n)
sys.exit(1 if bad else 0)
