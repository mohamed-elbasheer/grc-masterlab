import {S, content, controls} from '../assets/js/store.js';
import {esc, fmt, count, pct, on} from '../assets/js/util.js';
import {summary, band, resid, score, openRisk, openAction, overdue, CLASSES, controlStats} from '../assets/js/metrics.js';
import {head, tag, help, due, link, ref, presetFilter} from '../components/ui.js';
import {hbars, stacked, lines, heatmap, SEV, SERIES} from '../components/charts.js';
let hm = 'residual';
export function render(el) {
  const m = summary(), open = S.risks.filter(openRisk), f = resid;
  const k = (l, v, h, r, info) => `<div class="kpi"><a href="#/${r}"><div class="l">${l}</div><div class="v">${v}</div><div class="h">${h}</div></a>${help(info)}</div>`;
  const cls = count(S.findings.filter(x => x.status !== 'Closed'), 'cls');
  const act = {Open: 0, 'In Progress': 0, 'Submitted for Verification': 0, Done: 0}; S.actions.forEach(a => { act[openAction(a) ? (act[a.status] != null ? a.status : 'Open') : 'Done']++; });
  const themes = ['Organizational', 'People', 'Physical', 'Technological'], cs = controls();
  const pts = S.trend.slice(-14).map(t => ({x: new Date(t.date + 'T00:00').toLocaleDateString('en-GB', {month: 'short', year: '2-digit'}), label: fmt(t.date) + (t.simulated ? ' (simulated history)' : ''), vals: {Critical: t.critical, High: t.high, Medium: t.medium, Implementation: t.impl}}));
  const next = [...S.risks].filter(openRisk).sort((a, b) => f(b) - f(a) || score(b) - score(a)).slice(0, 6);
  el.innerHTML = head('Executive Dashboard', `${esc(S.profile.name)}. All figures come from the records in this application and change when you change them.`, '<a class="b" href="#/documents/readiness">Readiness report</a><a class="b p" href="#/review">Management review</a>') +
  `<div class="kpis">
  ${k('ISMS progress', m.overall + '%', `Clauses ${m.cl}%, controls ${m.c.pct}%`, 'journey', `Weighted view of the programme.\n35% clause readiness (${m.cl}%)\n45% control implementation (${m.c.pct}%)\n20% journey gates passed (${m.stepOk} of 13)\n\nThis is an internal planning figure. It is not a certification score.`)}
  ${k('Control implementation', m.c.pct + '%', `${m.c.implemented} in place, ${m.c.partial} partial`, 'controls', 'Average over applicable controls.\nImplemented counts 100%, Partially Implemented and Under Review count 50%, the rest 0%.')}
  ${k('Critical and high risks', m.crit + m.high, `${m.crit} critical, ${m.high} high`, 'risks', `Open risks by residual score.\nCritical: ${S.config.bands.critical} or more. High: ${S.config.bands.high} to ${S.config.bands.critical - 1}.\nYou can change the limits in Settings.`)}
  ${k('Open risks', m.openRisks, `of ${S.risks.length} recorded`, 'risks', 'All risks whose status is not Closed. Accepted risks stay open, because acceptance does not remove a risk.')}
  ${k('Open audit findings', m.openFindings, `${m.majors} major`, 'auditor/findings', 'Findings that are not closed, all classes together.')}
  ${k('Overdue actions', m.overdueActions, 'past deadline', 'remediation', 'Corrective actions with a deadline before today that are not Verified or Closed.')}
  ${k('Evidence to review', m.evidenceWaiting, `${m.evidenceExpired} past review date`, 'evidence', 'Evidence records with status Under Review. The second number counts records whose review date has passed.')}
  ${k('Next audit', m.audits[0] ? fmt(m.audits[0].start).replace(/ \d{4}$/, '') : 'None', m.audits[0] ? esc(m.audits[0].title) : 'Nothing planned', 'auditor/programme', 'The earliest audit with status Planned and a start date from today on.')}
  ${k('Recent incidents', m.incidents.length, 'in the last 90 days', 'incidents', 'Incident records with a date within the last 90 days.')}
  ${k('Review actions', m.reviewActions.length, 'not done', 'review', 'Actions from management reviews that are not done.')}
  </div>
  <div class="g g2">
   <section class="card"><div class="row"><h2>Risk heatmap</h2><span class="sp"></span><button class="b s ${hm === 'inherent' ? 'on' : ''}" data-hm="inherent">Inherent</button><button class="b s ${hm === 'residual' ? 'on' : ''}" data-hm="residual">Residual</button>${help('Inherent: before controls. Residual: with controls as they work today. Click a cell to see its risks.')}</div><div class="mt">${heatmap((l, i) => open.filter(r => hm === 'residual' ? r.rL === l && r.rI === i : r.L === l && r.I === i), band)}</div></section>
   <section class="card"><h2>Highest residual risks</h2><ul class="list">${next.map(r => `<li><a href="#/risks/${r.id}"><span><b>${r.id}</b> ${esc(r.title)}<br><span class="mut sm">${esc(r.owner)}, due ${due(r.due)}</span></span><span class="e">${tag(`${f(r)} ${band(f(r))}`, {Critical:'crit',High:'ser',Medium:'warn',Low:'good'}[band(f(r))])}</span></a></li>`).join('')}</ul></section>
   <section class="card"><h2>Controls by theme</h2>${stacked(themes.map(t => { const s = controlStats(cs.filter(c => c.theme === t)); return {l: t, vals: {Implemented: s.implemented, Partial: s.partial + s.review, 'Not in place': s.none, 'Not applicable': s.na}}; }), [['Implemented', '#1757ac'], ['Partial', '#6aabf1'], ['Not in place', '#f47230'], ['Not applicable', '#c3ccd7']], {aria: 'Control status by theme'})}<p class="mut sm mt mb0">${m.c.applicable} applicable of ${m.c.total}. ${m.c.none} not in place. ${m.c.na} not applicable.</p></section>
   <section class="card"><h2>Open findings by class</h2>${hbars(CLASSES.slice(0, 4).map(c => ({l: c, v: cls[c] || 0})), {label: 190, aria: 'Open findings by class'})}<h2 class="mt">Remediation</h2>${hbars(Object.entries(act).map(([l, v]) => ({l: l === 'Done' ? 'Verified or closed' : l, v})), {label: 190, max: S.actions.length, aria: 'Corrective actions by status'})}</section>
   <section class="card"><h2>Risk trend</h2>${lines(pts, [['Critical', SEV.Critical], ['High', '#f47230'], ['Medium', '#00b894']], {aria: 'Open risks by residual level over time'})}<p class="mut sm mt mb0">Points before today's first visit are simulated history. Later points are measured in this browser once a day.</p></section>
   <section class="card"><h2>Control implementation over time</h2>${lines(pts, [['Implementation', SERIES[0]]], {max: 100, unit: '%', aria: 'Control implementation percent over time'})}<p class="mut sm mt mb0">Internal target before Stage 2: all controls for high risks work and have proof.</p></section>
   <section class="card"><h2>Recent incidents</h2><ul class="list">${m.incidents.slice(0, 5).map(i => `<li><a href="#/incidents/${i.id}"><span><b>${i.id}</b> ${esc(i.title)}<br><span class="mut sm">${fmt(i.date)}, ${esc(i.status)}</span></span><span class="e">${tag(i.severity)}</span></a></li>`).join('') || '<li class="empty">None.</li>'}</ul></section>
   <section class="card"><h2>Needs attention</h2><ul class="list">${[...S.actions.filter(a => overdue(a.deadline, openAction(a))).map(a => [`remediation/${a.id}`, a.id, a.title, due(a.deadline)]), ...m.reviewActions.map(a => ['review', a.id, a.action, due(a.due)]), ...m.audits.slice(0, 2).map(a => ['auditor/programme', a.id, a.title, fmt(a.start)])].slice(0, 7).map(([r, i, t, d]) => `<li><a href="#/${r}"><span><b>${i}</b> ${esc(t)}</span><span class="e sm">${d}</span></a></li>`).join('')}</ul></section>
  </div>`;
  on(el, 'click', '[data-hm]', t => { hm = t.dataset.hm; el.innerHTML = ''; render(el); });
  on(el, 'click', '[data-cell]', t => { presetFilter('risks', {cell: `${hm}:${t.dataset.cell}`}); location.hash = '#/risks'; });
}
