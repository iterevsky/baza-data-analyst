import csv,sqlite3,json,math,contextlib,io,os
from pathlib import Path
r=Path('data').resolve()
tests=json.loads(Path('tests/retail_cases_test_vectors.json').read_text())
raw=list(csv.DictReader(open(r/'d2d4.csv',encoding='utf-8-sig'),delimiter=';'))
db=sqlite3.connect(r/'d2d4.sqlite')
os.chdir(r)
def equal(a,b):
 if a is None or b is None:return a is b
 if isinstance(a,str) or isinstance(b,str):return a==b
 return math.isclose(a,b,rel_tol=1e-10,abs_tol=1e-10)
for t in tests:
 z=db.execute(t['sql']).fetchone()[0]
 assert equal(t['answer'],z),(t['id'],t['scope'],t['p'],t['answer'],z)
 stdout=io.StringIO()
 with contextlib.redirect_stdout(stdout):exec(compile(t['python'],'<generated>','exec'),{})
 s=stdout.getvalue().strip()
 if isinstance(t['answer'],str):actual=s
 elif t['answer'] is None:actual=None if s=='None' else s
 else:actual=float(s)
 assert equal(t['answer'],actual),(t['id'],t['scope'],t['p'],t['answer'],actual)
 # SQL-only additional metrics where available
 z=db.execute(t['sql']).fetchone()
 if t['id']=='margin':assert all(equal(z[i],t['values'][k]) for i,k in enumerate(['delta','volume','price','cost']))
 if t['id']=='stock':assert z[1]==t['values']['closing']
 if t['id'] in ('price','promo'):assert z[1]==t['values']['after']
print(f'PASS {len(tests)} actual SQL executions + {len(tests)} actual Python scripts, all answers match JS; supplementary SQL metrics also match.')
