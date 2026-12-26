// Router, shell, role switch and global search.
import {init, S, onChange, ROLES, controls, content, setSnapshotFn} from './store.js';
import {esc, on} from './util.js';
import {summary, snapshotValues, acceptance} from './metrics.js';
import {toast, closeAll, setRole, dialog} from '../../components/ui.js';

const I = { // 20px line icons
  dashboard:'M3 3h6v8H3zM11 3h6v5h-6zM11 10h6v7h-6zM3 13h6v4H3z', implementer:'M3 17V8l7-5 7 5v9M8 17v-5h4v5', auditor:'M9 3a6 6 0 1 0 0 12A6 6 0 0 0 9 3zM13.5 13.5 18 18M6.5 9l2 2 3-4', risks:'M10 3 18 17H2zM10 8v4M10 14.5v.5', controls:'M10 2l7 3v5c0 4-3 7-7 8-4-1-7-4-7-8V5zM7 10l2 2 4-4', soa:'M5 2h7l4 4v12H5zM8 9h5M8 12h5M8 15h3', evidence:'M3 5h5l2 2h7v10H3z', remediation:'M12 3a4 4 0 0 0-4 5l-5 5 3 3 5-5a4 4 0 0 0 5-5l-2 2-3-1-1-3z', negotiation:'M3 4h10v7H7l-4 3zM15 8h2v9l-3-2H8v-2', evaluator:'M10 3v14M4 17h12M4 6h12M4 6l-2 6h4zM16 6l-2 6h4z', disagreement:'M2 5h7v5H5l-3 2zM18 9h-7v5h4l3 2z', acceptance:'M4 3h12v14H4zM7 7h6M7 10h6M7 14l1.5 1.5L12 12', maturity:'M3 17h3v-4H3zM8.5 17h3V9h-3zM14 17h3V4h-3z', incidents:'M10 2v3M4 5l2 2M16 5l-2 2M6 17v-5a4 4 0 0 1 8 0v5M4 17h12', challenges:'M4 18V3h11l-2 4 2 4H4', review:'M6 9a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM14 9a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM2 16c0-3 2-4 4-4s4 1 4 4M10 16c0-3 2-4 4-4s4 1 4 4', journey:'M5 17a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM15 7a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM7 15h6a3 3 0 0 0 0-6H8a3 3 0 0 1 0-4h5', saudi:'M3 17h14M5 17V8h10v9M10 3l6 5H4zM8 17v-5h4v5', documents:'M6 2h8v5M4 7h12v7H4zM6 12h8v6H6z', learning:'M2 6l8-3 8 3-8 3zM5 8v5c3 2 7 2 10 0V8', exams:'M4 3h12v14H4zM7 7l1 1 2-2M12 7h2M7 12l1 1 2-2M12 12h2', interview:'M10 2a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3zM4 10a6 6 0 0 0 12 0M10 16v2', settings:'M4 6h12M4 14h12M8 4v4M13 12v4'};
const NAV = [
  ['Workspaces', [['dashboard','Executive Dashboard'],['implementer','Lead Implementer'],['auditor','Lead Auditor']]],
  ['ISMS records', [['risks','Risk Register'],['controls','Annex A Controls'],['soa','Statement of Applicability'],['evidence','Evidence Repository'],['remediation','Remediation Center']]],
  ['Simulators and workflows', [['negotiation','Management Pressure'],['evaluator','Evidence Quality'],['disagreement','Audit Disagreement'],['acceptance','Risk Acceptance'],['maturity','ISMS Maturity'],['incidents','Incident Simulator'],['challenges','Organizational Challenges']]],
  ['Programme', [['review','Management Review'],['journey','Certification Journey'],['saudi','Saudi Compliance'],['documents','Document Generator']]],
  ['Learning', [['learning','Learning Center'],['exams','Exams and Assessments'],['interview','Interview Preparation']]],
  ['System', [['settings','Settings']]]];
const TITLES = Object.fromEntries(NAV.flatMap(g => g[1]));
const cache = {}, $ = id => document.getElementById(id);
let route = {name: 'dashboard', args: []}, seq = 0;

function nav() {
  const m = summary(), n = {remediation: m.overdueActions, acceptance: S.acceptances.filter(a => acceptance(a) === 'Pending Approval').length};
  const y = $('nav').scrollTop;
  $('nav').innerHTML = `<a class="brand" href="#/dashboard"><img src="assets/icons/favicon.svg" alt=""><div><b>GRC MasterLab</b><span>ISO 27001 in practice</span></div></a>${NAV.map(([h, items]) => `<h6>${h}</h6>${items.map(([k, l]) => `<a class="i ${route.name === k ? 'on' : ''}" href="#/${k}" ${route.name === k ? 'aria-current="page"' : ''}><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${I[k]}"/></svg>${l}${n[k] ? `<span class="n" title="${k === 'remediation' ? 'Overdue actions' : 'Waiting for approval'}">${n[k]}</span>` : ''}</a>`).join('')}`).join('')}<div style="height:20px;flex:none"></div>`;
  $('nav').scrollTop = y;
}
function top() {
  $('top').innerHTML = `<button class="b s burger" aria-label="Open menu" id="burger">Menu</button><div class="gs"><input type="search" id="gsearch" placeholder="Search risks, controls, findings, terms" aria-label="Search everything" autocomplete="off"><div class="res" hidden></div></div><div class="role"><label for="role">Working as</label><select id="role">${Object.entries(ROLES).map(([k, l]) => `<option value="${k}">${l}</option>`).join('')}</select></div>`;
  $('role').value = S.role; $('role').onchange = e => { setRole(e.target.value); toast(`You now work as ${ROLES[S.role]}.`); };
  $('burger').onclick = () => { $('nav').classList.add('open'); $('scrim').classList.add('open'); };
  const box = $('top').querySelector('.res'), inp = $('gsearch');
  inp.oninput = () => {
    const q = inp.value.trim().toLowerCase(); if (q.length < 2) { box.hidden = true; return; }
    const hit = (rows, r, kind, t = x => x.title, id = x => x.id) => rows.filter(x => `${id(x)} ${t(x)}`.toLowerCase().includes(q)).slice(0, 5).map(x => `<a href="#/${r}/${encodeURIComponent(id(x))}"><span><b>${esc(id(x))}</b> ${esc(t(x))}</span><small>${kind}</small></a>`);
    const h = [...hit(S.risks, 'risks', 'Risk'), ...hit(controls(), 'controls', 'Control'), ...hit(S.findings, 'auditor/findings', 'Finding'), ...hit(S.evidence, 'evidence', 'Evidence'), ...hit(S.actions, 'remediation', 'Action'), ...hit(content.incidents, 'incidents', 'Incident'), ...hit(content.clauses, 'implementer/clauses', 'Clause'), ...content.learning.glossary.filter(g => g.term.toLowerCase().includes(q)).slice(0, 4).map(g => `<a href="#/learning/glossary"><span><b>${esc(g.term)}</b> ${esc(g.meaning)}</span><small>Term</small></a>`)];
    box.innerHTML = h.slice(0, 18).join('') || '<div class="empty">Nothing found.</div>'; box.hidden = false;
  };
  inp.onkeydown = e => { if (e.key === 'Escape') { box.hidden = true; inp.value = ''; } if (e.key === 'Enter') box.querySelector('a')?.click(); };
  on(box, 'click', 'a', () => { box.hidden = true; inp.value = ''; });
}
async function render(focus) {
  const my = ++seq, main = $('main'); nav();
  try {
    const mod = cache[route.name] ??= await import(`../../modules/${route.name}.js`); if (my !== seq) return;
    const el = document.createElement('div'); await mod.render(el, route.args); if (my !== seq) return;
    main.replaceChildren(el); document.title = `${TITLES[route.name]} | GRC MasterLab`;
    if (focus) { scrollTo(0, 0); main.focus({preventScroll: true}); }
  } catch (e) { console.error(e); main.innerHTML = `<div class="note crit"><p><b>This page could not be shown.</b> ${esc(e.message)}</p><p>Your data is safe. Reload the page, or open Settings to export a backup.</p></div>`; }
}
export const refresh = () => render(false);
function go() {
  const [name, ...args] = location.hash.replace(/^#\/?/, '').split('/').map(decodeURIComponent);
  route = {name: TITLES[name] ? name : 'dashboard', args}; closeAll(); $('nav').classList.remove('open'); $('scrim').classList.remove('open'); render(true);
}
const tip = () => {
  const t = $('tip'); document.addEventListener('mousemove', e => { const x = e.target.closest?.('[data-tip]'); if (!x) { t.hidden = true; return; } t.textContent = x.dataset.tip; t.hidden = false; const r = t.getBoundingClientRect(); t.style.left = Math.min(e.clientX + 14, innerWidth - r.width - 8) + 'px'; t.style.top = (e.clientY + 18 + r.height > innerHeight ? e.clientY - r.height - 10 : e.clientY + 18) + 'px'; });
  document.addEventListener('click', e => { const h = e.target.closest('[data-help]'); if (h) { e.preventDefault(); dialog({title: 'What this means', body: `<p class="pre">${esc(h.dataset.help)}</p>`}); } else if (!e.target.closest('.gs')) document.querySelector('.gs .res')?.setAttribute('hidden', ''); });
};
(async () => {
  const sc = document.createElement('div'); sc.id = 'scrim'; sc.className = 'scrim'; sc.onclick = () => { $('nav').classList.remove('open'); sc.classList.remove('open'); }; document.body.append(sc);
  document.addEventListener('storage-problem', () => toast('Your browser does not allow saving. Changes last until you close this page. Export a backup in Settings.', {bad: true}));
  setSnapshotFn(snapshotValues);
  try { await init(); } catch (e) { console.error(e); $('main').innerHTML = `<div class="note crit"><p><b>The data could not be loaded.</b> ${esc(e.message)}</p><p>If you opened the file directly, start a local web server instead. See the README.</p></div>`; return; }
  top(); tip(); onChange(() => { $('role').value = S.role; render(false); });
  addEventListener('hashchange', go); go(); document.documentElement.dataset.ready = '1';
})();
