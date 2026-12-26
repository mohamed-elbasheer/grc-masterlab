// Every number on a dashboard or report is calculated here from live data.
import {S, controls} from './store.js';
import {daysTo, pct, count} from './util.js';
export const score = r => r.L * r.I, resid = r => r.rL * r.rI;
export const band = (n, c = S.config.bands) => n >= c.critical ? 'Critical' : n >= c.high ? 'High' : n >= c.medium ? 'Medium' : 'Low';
export const TONE = {Critical:'crit',High:'ser',Medium:'warn',Low:'good',Implemented:'good','Partially Implemented':'warn','Not Implemented':'crit','Not Started':'crit','Under Review':'info','Not Applicable':'',
  'Major Nonconformity':'crit','Minor Nonconformity':'ser',Observation:'warn','Opportunity for Improvement':'info',Conformity:'good',Open:'warn','In Progress':'info','In Treatment':'info','Submitted for Verification':'info',Verified:'good',Closed:'good',Rejected:'crit',Approved:'good','Pending Approval':'warn',Expired:'crit',Accepted:'good',Reopened:'crit',Current:'good','Due soon':'warn','Review Overdue':'crit',Completed:'good',Planned:'info',Reporting:'warn','In Execution':'info',Done:'good','Pending Acceptance':'warn',Investigating:'crit',Monitoring:'info',Overdue:'crit',Draft:''};
export const STATUSES = ['Not Started','Not Implemented','Partially Implemented','Implemented','Under Review','Not Applicable'];
export const CLASSES = ['Major Nonconformity','Minor Nonconformity','Observation','Opportunity for Improvement','Conformity'];
export const openRisk = r => r.status !== 'Closed';
export const openAction = a => !['Closed','Verified'].includes(a.status);
export const overdue = (d, open) => open && daysTo(d) !== null && daysTo(d) < 0;
export const validity = e => { const d = daysTo(e.review); return d === null ? 'Current' : d < 0 ? 'Expired' : d <= S.config.dueSoon ? 'Due soon' : 'Current'; };
export const acceptance = a => a.status === 'Approved' && daysTo(a.expiry) < 0 ? 'Expired' : a.status;
export const policyState = p => daysTo(p.review) < 0 ? 'Review Overdue' : p.status === 'Review Overdue' ? 'Approved' : p.status;
const W = {Implemented: 1, 'Under Review': .5, 'Partially Implemented': .5};
export function controlStats(rows = controls()) {
  const app = rows.filter(c => c.applicable), n = count(app, 'status');
  return {total: rows.length, applicable: app.length, na: rows.length - app.length, implemented: n.Implemented || 0, partial: n['Partially Implemented'] || 0, review: n['Under Review'] || 0,
    none: (n['Not Implemented'] || 0) + (n['Not Started'] || 0), pct: Math.round(app.reduce((a, c) => a + (W[c.status] || 0), 0) / (app.length || 1) * 100)};
}
export const clausePct = () => { const v = Object.values(S.clauses); return Math.round(v.reduce((a, c) => a + (W[c.status] || 0), 0) / v.length * 100); };
export const weakReason = t => (t || '').trim().length < 25 || /^(not (required|needed|applicable)|n\/?a|none|too expensive)\W*$/i.test((t || '').trim());

// Internal gates for the certification journey. They look at the same data the auditor would ask for.
export function gates() {
  const cs = controls(), exc = cs.filter(c => !c.applicable), badExc = exc.filter(c => weakReason(c.justification)), noOwner = S.risks.filter(r => !r.owner), last = S.reviews.filter(r => r.status === 'Closed').sort((a, b) => a.date < b.date ? 1 : -1)[0];
  const hi = S.risks.filter(r => openRisk(r) && resid(r) > S.config.appetite), noPlan = hi.filter(r => overdue(r.due, true) || (r.treatment === 'Accept' && !S.acceptances.some(a => a.risk === r.id && acceptance(a) === 'Approved')));
  const pol = S.policies.filter(p => policyState(p) === 'Review Overdue'), hot = cs.filter(c => c.applicable && S.risks.some(r => openRisk(r) && resid(r) >= S.config.bands.critical && r.controls.includes(c.id))), hotBad = hot.filter(c => !W[c.status]);
  const good = S.evidence.filter(e => e.status === 'Accepted' && validity(e) !== 'Expired'), impl = cs.filter(c => c.status === 'Implemented'), noEv = impl.filter(c => !good.some(e => e.control === c.id));
  const done = S.audits.filter(a => ['Completed','Reporting'].includes(a.status)), majors = S.findings.filter(f => f.cls === 'Major Nonconformity' && f.status !== 'Closed'), stuck = majors.filter(f => { const a = S.actions.find(x => x.id === f.action); return !a || overdue(a.deadline, openAction(a)) || a.status === 'Open'; });
  const req = ['previous','context','parties','performance','audits','nonconformities','risk','improvement'], miss = last ? req.filter(k => !(last.notes[k] || '').trim()) : req;
  const train = S.isms.objectives.find(o => /train/i.test(o.name)), trainOk = train && parseInt(train.now) >= parseInt(train.target);
  const st = id => S.stages[id]?.outcome;
  const g = (ok, detail) => ({ok, detail});
  return {
    'J-01': g(!!S.isms.commitment.trim(), S.isms.commitment.trim() ? 'Commitment is recorded in ISMS planning.' : 'No commitment recorded.'),
    'J-02': g(clausePct() > 0, `Clause readiness is ${clausePct()} percent. ${Object.values(S.clauses).filter(c => c.status !== 'Implemented').length} clauses still have a gap.`),
    'J-03': g(!!S.scope.approved, S.scope.approved ? 'Scope is approved.' : 'Scope was changed and needs approval.'),
    'J-04': g(!noOwner.length && S.risks.length > 0, noOwner.length ? `${noOwner.length} risks have no owner.` : `${S.risks.length} risks have owner and score.`),
    'J-05': g(!noPlan.length, noPlan.length ? `${noPlan.length} risks above appetite are overdue or accepted without valid approval: ${noPlan.map(r => r.id).join(', ')}.` : 'All risks above appetite have a dated plan or valid acceptance.'),
    'J-06': g(!badExc.length, badExc.length ? `Weak reason for exclusion: ${badExc.map(c => c.id).join(', ')}.` : 'All exclusions have a real reason.'),
    'J-07': g(!pol.length, pol.length ? `Review overdue: ${pol.map(p => p.title).join(', ')}.` : 'All policies are inside their review date.'),
    'J-08': g(!hotBad.length, hotBad.length ? `Controls for critical risks not started: ${hotBad.map(c => c.id).join(', ')}.` : 'Controls for critical risks are at least partly in place.'),
    'J-09': g(noEv.length <= impl.length * .5, `${impl.length - noEv.length} of ${impl.length} implemented controls have accepted and current evidence. At least half are needed for this gate.`),
    'J-10': g(!!trainOk, train ? `Training is at ${train.now}. Target is ${train.target}.` : 'No training objective.'),
    'J-11': g(done.length >= 4, `${done.length} internal audits carried out in this cycle.`),
    'J-12': g(!!last && !miss.length && daysTo(last.date) > -365, last ? (miss.length ? `The last review has no record for: ${miss.join(', ')}.` : 'The last review covers the inputs.') : 'No management review is closed.'),
    'J-13': g(!stuck.length, stuck.length ? `Major findings without timely progress: ${stuck.map(f => f.id).join(', ')}.` : 'All major findings are progressing.'),
    'J-14': g(st('stage1') === 'Ready for Stage 2', st('stage1') ? `Last simulated result: ${st('stage1')}.` : 'Run the Stage 1 simulation.'),
    'J-15': g(st('stage2') === 'Recommend certification', st('stage2') ? `Last simulated result: ${st('stage2')}.` : 'Run the Stage 2 simulation.'),
    'J-16': g(st('decision') === 'Granted (simulated)', st('decision') || 'The decision follows Stage 2.'),
    'J-17': g(false, 'Starts after certification.'), 'J-18': g(false, 'Before the end of year three.'),
  };
}
export function summary() {
  const c = controlStats(), g = gates(), stepOk = Object.values(g).slice(0, 13).filter(x => x.ok).length, cl = clausePct(), rs = S.risks.filter(openRisk), rb = count(rs, r => band(resid(r)));
  const open = S.findings.filter(f => f.status !== 'Closed');
  return {c, g, stepOk, cl, overall: Math.round(cl * .35 + c.pct * .45 + pct(stepOk, 13) * .2), openRisks: rs.length, bands: rb, crit: rb.Critical || 0, high: rb.High || 0, openFindings: open.length, majors: open.filter(f => f.cls === 'Major Nonconformity').length,
    overdueActions: S.actions.filter(a => overdue(a.deadline, openAction(a))).length, evidenceWaiting: S.evidence.filter(e => e.status === 'Under Review').length, evidenceExpired: S.evidence.filter(e => validity(e) === 'Expired').length,
    audits: S.audits.filter(a => a.status === 'Planned' && daysTo(a.start) >= 0).sort((a, b) => a.start < b.start ? -1 : 1), incidents: S.incidents.filter(i => daysTo(i.date) >= -90).sort((a, b) => a.date < b.date ? 1 : -1), reviewActions: S.reviewActions.filter(a => a.status !== 'Done')};
}
export const snapshotValues = st => { const rs = st.risks.filter(openRisk), n = count(rs, r => band(resid(r), st.config.bands)); return {critical: n.Critical || 0, high: n.High || 0, medium: n.Medium || 0, low: n.Low || 0, impl: controlStats(st.controls).pct, findings: st.findings.filter(f => f.status !== 'Closed').length}; };
