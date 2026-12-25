"""Compare a Chrome ZIP + JSON report against the matching agent output folder."""
import sys,zipfile,json,collections
from pathlib import Path
d=Path(sys.argv[1]);a=json.loads((d/'report.json').read_text());b=json.loads(Path(sys.argv[3]).read_bytes())
for kind in ('done','failed','review','total'):assert a['summary'][kind]==b['summary'][kind]
def states(x):return collections.Counter((row['original'],row['state']) for row in x['files'])
assert states(a)==states(b)
with zipfile.ZipFile(d/'hasil.zip') as x,zipfile.ZipFile(sys.argv[2]) as y:
 assert x.testzip() is None and y.testzip() is None
 assert len(set(x.namelist()))==len(x.namelist())==len(y.namelist())==a['summary']['done']
 assert set(x.namelist())==set(y.namelist())=={r['output']['name'] for r in b['files'] if r['state']=='done'}
 for name in x.namelist():
  assert x.read(name)==y.read(name)==(d/name).read_bytes(),name
  assert b'PRIVATE_' not in x.read(name)
 print('Chrome and agent reports',b['summary'])
 print('Exact file matches',len(x.namelist()))
