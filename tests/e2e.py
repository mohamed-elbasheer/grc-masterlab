"""End-to-end tests. Usage: python3 tests/e2e.py [base-url]   (needs: pip install playwright && playwright install chromium)"""
import json, sys, pathlib, tempfile
from playwright.sync_api import sync_playwright
BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8123/'
ROOT = pathlib.Path(__file__).parent.parent
DATA = {f.stem: json.loads(f.read_text()) for f in (ROOT / 'data').glob('*.json')}
passed = failed = 0
def check(name, ok, extra=''):
    global passed, failed
    passed += bool(ok); failed += not ok
    print(('PASS ' if ok else 'FAIL ') + name + (f'  [{extra}]' if extra and not ok else ''))
PAGES = ('dashboard implementer/start implementer/planning implementer/scope implementer/clauses implementer/policies implementer/assets implementer/suppliers implementer/organization auditor/start auditor/fundamentals auditor/programme auditor/execution auditor/sampling auditor/findings auditor/verification risks controls soa evidence remediation negotiation evaluator disagreement acceptance maturity incidents challenges review journey saudi saudi/mapping documents learning learning/compare learning/glossary learning/practice exams exams/cases exams/flashcards exams/wrong exams/progress exams/final-implementer exams/final-auditor interview settings '
    + ' '.join('documents/' + d for d in 'scope risk-report risk-register treatment-plan soa policy audit-plan checklist findings cap evidence assets review incident supplier gap readiness improvement audit-report-AU-01'.split())).split()
with sync_playwright() as p:
    b = p.chromium.launch(); ctx = b.new_context(viewport={'width': 1366, 'height': 900}, accept_downloads=True); pg = ctx.new_page(); errs = []
    pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None); pg.on('pageerror', lambda e: errs.append(str(e)))
    def go(r): pg.evaluate("r=>{location.hash='#/_';location.hash='#/'+r}", r); pg.wait_for_timeout(170)
    def role(r): pg.select_option('#role', r); pg.wait_for_timeout(120)
    st = lambda expr: pg.evaluate("e=>{const S=JSON.parse(localStorage.getItem('grc-masterlab'));return eval(e)}", expr)
    dlg = lambda s: pg.locator('.dlg').last.locator(s)
    err = lambda: ' '.join(dlg('.err').all_inner_texts()).strip()
    pg.goto(BASE); pg.wait_for_selector('html[data-ready]')
    # 1. every page, two sizes
    for w, h in ((1366, 900), (390, 844)):
        pg.set_viewport_size({'width': w, 'height': h}); bad = []
        for r in PAGES:
            go(r); t = pg.inner_text('main')
            if len(t) < 80 or pg.evaluate('document.documentElement.scrollWidth-innerWidth') > 1 or any(x in t for x in ('undefined', 'NaN', '[object', 'could not be shown')): bad.append(r)
        check(f'{len(PAGES)} pages open without layout or data faults at {w}px', not bad, bad)
    pg.set_viewport_size({'width': 1366, 'height': 900})
    # 2. role separation
    go('auditor/findings'); pg.click('[data-new]'); check('implementer cannot write findings', pg.locator('.dlg').count() == 0 and 'Lead Auditor' in pg.inner_text('#toasts'))
    # 3. risk validation, save, dashboard and persistence
    go('dashboard'); before = pg.locator('.kpi .v').nth(3).inner_text(); go('risks'); pg.click('[data-new]')
    dlg('[name=title]').fill('Test <img src=x onerror=alert(1)> risk'); dlg('[name=desc]').fill('Cause, event and effect for a test.'); dlg('[name=assets]').select_option(['AS-01']); dlg('[name=threat]').fill('T'); dlg('[name=vuln]').fill('V'); dlg('[name=L]').select_option('2'); dlg('[name=I]').select_option('2'); dlg('[name=rL]').select_option('5'); dlg('[name=rI]').select_option('5'); dlg('[name=owner]').select_option('CISO'); dlg('[name=due]').fill('2030-01-01'); dlg('[name=dept]').select_option('IT'); dlg('[data-save]').click()
    check('residual above inherent is refused', 'higher than inherent' in err(), err())
    dlg('[name=L]').select_option('5'); dlg('[name=I]').select_option('5'); dlg('[data-save]').click(); pg.wait_for_timeout(150)
    check('risk is saved', st('S.risks.length') == 31); go('dashboard'); check('dashboard counts the new risk', int(pg.locator('.kpi .v').nth(3).inner_text()) == int(before) + 1)
    check('user text is escaped', pg.locator('img[src=x]').count() == 0); pg.reload(); pg.wait_for_selector('html[data-ready]'); check('data survives reload', st('S.risks.length') == 31)
    # 4. SoA rules
    go('soa'); pg.fill('#t input[type=search]', 'Secure coding'); pg.locator('[data-e="8.28"]').click(); dlg('[name=applicable]').select_option('No'); dlg('[name=status]').select_option('Not Applicable'); dlg('[name=justification]').fill('Not required'); dlg('[data-save]').click(); check('weak exclusion is refused', 'real reason' in err() and 'R-25' in err(), err()); dlg('[data-close]').first.click()
    # 5. risk acceptance
    go('acceptance/new-R-07'); pg.wait_for_timeout(200); dlg('[name=impact]').fill('Data cannot be restored.'); dlg('[name=alternatives]').fill('Only one'); dlg('[name=justification]').fill('short'); dlg('[name=conditions]').fill('none'); dlg('[name=monitoring]').fill('Weekly'); dlg('[data-save]').click(); check('weak acceptance request is refused', 'two alternatives' in err() and 'fuller reason' in err(), err()); dlg('[data-close]').first.click()
    go('acceptance/RA-03'); pg.wait_for_timeout(200); dlg('[data-d=Approved]').click(); check('implementer cannot approve a risk', 'Executive' in pg.inner_text('#toasts')); role('executive'); go('acceptance/RA-03'); pg.wait_for_timeout(200); dlg('[data-d=Approved]').click(); dlg('[name=know]').select_option('Yes')
    if dlg('[name=why]').count(): dlg('[name=why]').fill('The contract starts in January and isolation is active.')
    dlg('[name=note]').fill('Approved until the managed service starts.'); dlg('[data-save]').last.click(); pg.wait_for_timeout(150)
    check('approval keeps the risk score', st("S.risks.find(r=>r.id=='R-15').status") == 'Accepted' and st("(r=>r.rL*r.rI)(S.risks.find(r=>r.id=='R-15'))") == 16)
    # 6. verification and closure
    role('auditor'); go('auditor/verification'); pg.locator('[data-v="CA-08"]').click()
    for k, v in dict(cause='Yes', fit='Yes', proof='Yes', retest='Not yet testable', effective='Not yet testable', decision='Accept').items(): dlg(f'[name={k}]').select_option(v)
    dlg('[name=note]').fill('The field exists, but only one emergency change since then.'); dlg('[data-save]').click(); check('acceptance without re-test is refused', 'cannot accept' in err(), err())
    dlg('[name=retest]').select_option('Yes'); dlg('[name=effective]').select_option('Yes'); dlg('[data-save]').click(); pg.wait_for_timeout(120); check('action is verified', st("S.actions.find(a=>a.id=='CA-08').status") == 'Verified')
    role('executive'); go('remediation/CA-08'); pg.wait_for_timeout(200); dlg('[data-cl]').click(); pg.wait_for_timeout(120); check('closure closes the linked finding', st("S.findings.find(f=>f.id=='F-09').status") == 'Closed')
    # 7. finding quality rules
    role('auditor'); go('auditor/findings'); pg.click('[data-new]')
    for k, v in dict(title='T', requirement='best practice', evidence='Access is always very poor', gap='g', rationale='r', impact='i').items(): dlg(f'[name={k}]').fill(v)
    for k, v in dict(audit='AU-01', control='5.18', dept='IT', owner='CISO').items(): dlg(f'[name={k}]').select_option(v)
    dlg('[data-save]').click(); check('vague finding is refused', 'Where is it written' in err() and 'numbers' in err(), err()); dlg('[data-close]').first.click()
    # 8. sampling: hidden truth follows the published rule
    go('auditor/sampling')
    for k in ('accounts', 'privileged', 'leavers', 'approvals', 'backups', 'vulns'):
        pg.select_option('#sp', k); pg.wait_for_timeout(80); pg.fill('#sz', '24'); pg.click('[data-draw]'); pg.wait_for_timeout(80); pg.click('[data-chk]'); pg.wait_for_timeout(120)
        rows = [r.locator('td').all_inner_texts() for r in pg.locator('main .tw tbody tr').all()]; wrong = 0
        for r in rows:
            f = r[-1] == 'Fails'
            if k == 'accounts': t = r[3] == 'Off' and not r[4].startswith('Approved, ends')
            elif k == 'privileged': t = int(r[3].split()[0]) > 90 or r[4] == 'Missing' or r[2] == 'Unknown'
            elif k == 'leavers': t = r[3] != r[4]
            elif k == 'backups': t = int(r[5].split()[0]) > int(r[3].split()[0]) or None
            elif k == 'vulns': t = int(r[3]) > (14 if r[1] == 'Critical' else 30) and r[4] != 'Approved'
            else: t = r[1] == r[2] or None
            wrong += t is not None and t != f
        check(f'sampling population "{k}" is consistent', len(rows) == 24 and not wrong, f'{len(rows)} rows, {wrong} wrong')
    # 9. simulators
    role('implementer'); low = []; hi = []
    for n in DATA['simulators']['negotiations']:
        go('negotiation/' + n['id']); pg.fill('#ans', n['strong']); pg.click('[data-go]'); pg.wait_for_timeout(60); hi.append(st(f"S.sims.negotiation['{n['id']}']"))
    check('all 15 strong answers score 70% or more', min(hi) >= 70, hi)
    weak = pg.evaluate("async()=>{const m=await import(new URL('modules/negotiation.js',document.baseURI));return [m.evaluate('No.',['risk']).score,m.evaluate('Ok, I will mark it as accepted. No problem, I will change it, you are the boss and it is only a risk after all, so it is fine with me and I will do it now for you.',['accountability','risk']).score]}"); check('weak answers score low', max(weak) < 45, weak)
    ok = 0
    for d in DATA['simulators']['disagreements']:
        go('disagreement/' + d['id'])
        while pg.locator('[data-see]').count(): pg.locator('[data-see]').first.click(); pg.wait_for_timeout(40)
        pg.click(f"[data-d={d['correct']}]"); pg.wait_for_timeout(40); pg.fill('#w', d['model']); pg.click('[data-go]'); pg.wait_for_timeout(60); ok += 'Correct decision' in pg.inner_text('main')
    check('10 disagreements can be solved from the evidence', ok == 10, ok)
    done = 0
    for c in DATA['incidents']:
        go('incidents/' + c['id'])
        for q in c['decisions']: pg.locator(f"[data-o='{max(range(len(q['options'])), key=lambda i: q['options'][i]['s'])}']").click(); pg.wait_for_timeout(40); pg.click('[data-next]'); pg.wait_for_timeout(50)
        done += 'Your result 100%' in pg.inner_text('main')
    check('15 incidents can be played to the end', done == 15, done)
    go('evaluator/EV-02'); [pg.locator(f'[data-r="{i}-3"]').click() or pg.wait_for_timeout(30) for i in range(7)]; pg.click('[data-go]'); pg.wait_for_timeout(100); check('undated screenshot is insufficient, design only', 'Result: Insufficient' in pg.inner_text('main') and 'Design only' in pg.inner_text('main'))
    # 10. exams
    go('exams'); pg.click('[data-ex=li]'); pg.wait_for_timeout(100); n = 0
    while True:
        n += 1; pg.locator(f"[data-o='{0 if n % 4 else 1}']").click(); pg.wait_for_timeout(15)
        if pg.locator('[data-fin]').count(): pg.click('[data-fin]'); break
        pg.click('[data-g="1"]'); pg.wait_for_timeout(15)
    pg.wait_for_timeout(150); check('exam of 40 is scored correctly', n == 40 and '75% 30 of 40' in pg.inner_text('main').replace('\n', ' '), n); check('mistakes go to the notebook', st('Object.keys(S.learn.wrong).length') == 10)
    for k in ('implementer', 'auditor'):
        go('exams/final-' + k)
        F = pg.evaluate("async k=>{const m=await import(new URL('modules/finals.js',document.baseURI));return m.FINALS[k].stages.map(s=>s.items.map(i=>s.opts[i[1]]))}", k)
        for s in F:
            for i, v in enumerate(s): pg.select_option(f'[data-i="{i}"]', v)
            pg.click('[data-ck]'); pg.wait_for_timeout(50); pg.click('[data-nx]'); pg.wait_for_timeout(80)
        check(f'final challenge ({k}) reaches 100%', '100%' in pg.locator('main .card h2').first.inner_text())
    # 11. certification journey
    go('exams'); go('journey'); pg.click('[data-run=stage2]'); check('stage 2 is blocked before stage 1', 'Stage 1 must end' in pg.inner_text('#toasts')); pg.click('[data-run=stage1]'); pg.wait_for_timeout(100); check('stage 1 finds the seeded weak points', '8.11' in pg.inner_text('main') and 'Business Continuity Policy' in pg.inner_text('main'))
    # 12. export, edit, backup, restore, reset
    go('risks')
    with pg.expect_download() as d: pg.click('[data-x=csv]')
    check('CSV export has all risks', len(pathlib.Path(d.value.path()).read_text('utf-8-sig').splitlines()) >= 32)
    go('documents/scope'); pg.click('[data-ed]'); pg.locator('.doc').press('End'); pg.keyboard.type('EDITED '); pg.click('[data-ed]'); pg.wait_for_timeout(120); check('edited document is kept', 'EDITED' in st("S.drafts['scope'].html"))
    go('settings')
    with pg.expect_download() as d: pg.click('[data-bk]')
    f = tempfile.mktemp('.json'); d.value.save_as(f); pg.click('[data-rs]'); dlg('[data-yes]').click(); pg.wait_for_timeout(150); check('reset brings back demo data', st('S.risks.length') == 30)
    pg.set_input_files('#rf', f); pg.wait_for_timeout(250); check('backup restores the changes', st('S.risks.length') == 31); pathlib.Path(f).write_text('{"app":"x"}'); pg.set_input_files('#rf', f); pg.wait_for_timeout(200); check('foreign file is refused', 'not a GRC MasterLab backup' in pg.inner_text('#toasts') and st('S.risks.length') == 31)
    check('no browser console errors', not errs, errs[:3]); b.close()
print(f'\n{passed} passed, {failed} failed'); sys.exit(1 if failed else 0)
