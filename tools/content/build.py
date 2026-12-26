"""Compile the plain-text content in tools/content into the JSON files the app loads (data/*.json)."""
import json, pathlib, sys
H = pathlib.Path(__file__).parent
OUT = H.parent.parent / 'data'
def sections(name):
    out, cur, cols = {}, None, []
    for n, line in enumerate((H/name).read_text(encoding='utf-8').splitlines(), 1):
        if not line.strip() or line.startswith('#'): continue
        if line.startswith('['):
            key, first = line[1:].split('] ', 1); cur = out.setdefault(key, []); cols = first.split('|'); continue
        v = line.split('|')
        if len(v) != len(cols): sys.exit(f'{name}:{n} expected {len(cols)} fields, found {len(v)}')
        cur.append({c.rstrip('*'): ([x.strip() for x in x_.split(';') if x.strip()] if c.endswith('*') else x_.strip()) for c, x_ in zip(cols, v)})
    return out
def num(rows, *ks):
    for r in rows:
        for k in ks: r[k] = int(r[k])
def split(s): return [x.strip() for x in s.split(';') if x.strip()]
rec = sections('records.txt') | sections('evidence.txt')
num(rec['departments'],'staff'); num(rec['assets'],'C','I','A'); num(rec['risks'],'L','I','rL','rI'); num(rec['suppliers'],'score')
for a in rec['assets']: a['supports'] = a['supports'].strip('|')
THEME = {'5':'Organizational','6':'People','7':'Physical','8':'Technological'}
controls = []
for f in ('controls-a.txt','controls-b.txt'):
    for line in (H/f).read_text(encoding='utf-8').splitlines():
        if line.startswith('#') or not line.strip(): continue
        i,t,o,x,g,m,e,q,own,pol,st,gap = [s.strip() for s in line.split('|')]
        controls.append(dict(id=i,title=t,theme=THEME[i[0]],objective=o,explanation=x,guidance=split(g),measures=split(m),evidenceExpected=split(e),questions=split(q),owner=own,policies=split(pol),status=st,gap=gap,
            applicable=st!='Not Applicable',justification='',details='',comments=[],isNew=i in ('5.7','5.23','5.30','7.4','8.9','8.10','8.11','8.12','8.16','8.23','8.28')))
C = {c['id']:c for c in controls}
rc = {c:[] for c in C}
for r in rec['risks']:
    for c in r['controls']: rc[c].append(r['id'])
for c in controls:
    rs = rc[c['id']]
    c['justification'] = ('Needed to treat ' + ', '.join(rs)) if rs else 'Baseline control needed by policy, client contracts or law'
    if c['applicable']: c['details'] = c['gap'] or '; '.join(c['measures'])
C['8.30']['justification'] = 'No development is outsourced. Confirmed by the Development Lead and Procurement. Review if this changes.'
C['8.11']['justification'] = 'Not required'
qs = []
for f in ('q1.txt','q2.txt'):
    for line in (H/f).read_text(encoding='utf-8').splitlines():
        if line.startswith('#') or not line.strip(): continue
        t,tr,k,q,a,w1,w2,w3,ex,eg,tk = [s.strip() for s in line.split('|')]
        qs.append(dict(id=f'E{len(qs)+1:03d}',topic=t,track=tr,kind=k,q=q,options=[a]+[w.split('~')[0].strip() for w in (w1,w2,w3)],why=[ex]+[w.split('~')[1].strip() for w in (w1,w2,w3)],example=eg,takeaway=tk))
sim, learn = sections('simulators.txt'), sections('learning.txt')
for x in learn['comparisons']: x['rows'] = [r.split('~') for r in x['rows']]
ns = {}; exec((H/'incidents.py').read_text(encoding='utf-8'), ns)
files = {
 'organization': dict(profile=dict(name='Gulf Integrated Services Company',short='GISC',industry='IT Services, Healthcare Support, Facilities Management and Enterprise Operations',employees=1200,hq='Riyadh',branches=['Khobar','Jeddah','Dammam','Jubail'],technology=['Microsoft 365','Microsoft Entra ID','On-premises Active Directory','Azure','VMware','Fortinet firewalls','Endpoint protection and EDR','ServiceNow ITSM','Third-party cloud services'],mission='Reliable support services for hospitals, companies and public sites across the Kingdom.'),
   departments=rec['departments'],people=rec['people'],assets=rec['assets'],suppliers=rec['suppliers'],policies=learn['policies']),
 'annex-a': controls, 'clauses': sections('clauses.txt')['clauses'], 'risks': dict(risks=rec['risks'],acceptances=rec['acceptances']),
 'evidence': rec['evidence'], 'incidents': ns['I'], 'findings': dict(findings=rec['findings'],actions=rec['actions'],audits=rec['audits']),
 'challenges': sections('challenges.txt')['challenges'], 'simulators': sim,
 'learning': {k:learn[k] for k in ('concepts','comparisons','glossary','dayOne')},
 'journey': learn['journey'], 'saudi': dict(frameworks=learn['saudi'],mapping=learn['mapping']),
 'questions': dict(questions=qs,cases=sections('cases.txt')['cases']), 'interview': sections('interview.txt')['interview'] }
# ---- integrity checks -------------------------------------------------------
def need(cond, msg):
    if not cond: sys.exit('CHECK FAILED: ' + msg)
ids = lambda rows: {r['id'] for r in rows}
themes = [sum(c['theme']==t for c in controls) for t in THEME.values()]
need(themes == [37,8,14,34], f'Annex A themes {themes}')
R,A,E,F,AC,P = ids(rec['risks']),ids(rec['assets']),ids(rec['evidence']),ids(rec['findings']),ids(rec['actions']),ids(learn['policies'])
for r in rec['risks']:
    need(set(r['assets'])<=A and set(r['controls'])<=set(C), r['id']); need(r['rL']*r['rI']<=r['L']*r['I'], r['id']+' residual above inherent')
for e in rec['evidence']: need((not e['control'] or e['control'] in C) and (not e['risk'] or e['risk'] in R) and len(e['q'])==7, e['id'])
for f in rec['findings']: need(f['control'] in C and (not f['action'] or f['action'] in AC), f['id'])
for a in rec['actions']: need(not a['finding'] or a['finding'] in F, a['id'])
for i in ns['I']: need(set(i['controls'])<=set(C) and set(i['risks'])<=R and set(i['assets'])<=A and (not i['finding'] or i['finding'] in F), i['id'])
for x in files['challenges']+learn['mapping']+learn['policies']: need(set(x['controls'])<=set(C), str(x)[:60])
for c in controls: need(set(c['policies'])<=P, c['id']+' policy')
for q in qs: need(len(set(q['options']))==4 and all(q['why']) and q['example'] and q['takeaway'], q['id']+q['q'])
mins = dict(risks=(R,30),findings=(F,20),evidence=(E,40),actions=(AC,20),incidents=(ns['I'],15),challenges=(files['challenges'],20),assets=(A,20),departments=(rec['departments'],10),suppliers=(rec['suppliers'],10),interview=(files['interview'],100),questions=(qs,200),negotiations=(sim['negotiations'],15),disagreements=(sim['disagreements'],10),glossary=(learn['glossary'],50))
for k,(v,m) in mins.items(): need(len(v)>=m, f'{k}: {len(v)} < {m}')
OUT.mkdir(exist_ok=True)
for k,v in files.items(): (OUT/f'{k}.json').write_text(json.dumps(v,ensure_ascii=False,indent=1),encoding='utf-8')
print('OK', {k:len(v) for k,(v,_) in mins.items()})
