import {S, find, commit, controls} from '../assets/js/store.js';
import {esc, fmt, nextId, on, daysTo} from '../assets/js/util.js';
import {score, resid, band, openRisk, acceptance} from '../assets/js/metrics.js';
import {head, tag, table, form, dialog, guard, lock, kv, refs, due, toast, confirmBox} from '../components/ui.js';
export const bt = n => tag(`${n} ${band(n)}`, {Critical:'crit',High:'ser',Medium:'warn',Low:'good'}[band(n)]);
export const owners = () => [...new Set([...S.people.map(p => p.title), 'IT Operations Manager'])].sort();
const ST = ['Open','In Treatment','Pending Acceptance','Accepted','Closed'], TR = ['Avoid','Mitigate','Transfer','Accept'], EF = ['None','Weak','Partial','Strong'], N = [1, 2, 3, 4, 5];
const fields = () => [
  {k:'title',label:'Risk title',required:true,wide:true},{k:'desc',label:'Description: cause, event, effect',type:'textarea',required:true,hint:'Example: attackers use a server without EDR to encrypt files, and payroll stops.'},
  {k:'assets',label:'Assets',type:'multi',required:true,options:S.assets.map(a => [a.id, `${a.id} ${a.name}`])},{k:'threat',label:'Threat',required:true},{k:'vuln',label:'Vulnerability',required:true},
  {k:'existing',label:'Existing controls',wide:true},{k:'L',label:'Inherent likelihood',type:'select',required:true,num:true,options:N},{k:'I',label:'Inherent impact',type:'select',required:true,num:true,options:N},
  {k:'eff',label:'Control effectiveness today',type:'select',required:true,options:EF,hint:'How well the controls work now, not how they are planned.'},{k:'treatment',label:'Treatment',type:'select',required:true,options:TR},
  {k:'rL',label:'Residual likelihood',type:'select',required:true,num:true,options:N},{k:'rI',label:'Residual impact',type:'select',required:true,num:true,options:N},
  {k:'owner',label:'Risk owner',type:'select',required:true,options:owners()},{k:'due',label:'Due date',type:'date',required:true},{k:'status',label:'Status',type:'select',required:true,options:ST},{k:'dept',label:'Department',type:'select',required:true,options:S.departments.map(d => [d.id, d.name])},
  {k:'controls',label:'Related controls',type:'multi',options:controls().map(c => [c.id, `${c.id} ${c.title}`])}];
const check = id => v => {
  const e = {}; if (v.rL * v.rI > v.L * v.I) e.rL = 'Residual cannot be higher than inherent.';
  if (v.eff === 'None' && v.rL * v.rI < v.L * v.I) e.eff = 'With no effective control, residual must equal inherent.';
  if (v.eff === 'Weak' && v.L * v.I - v.rL * v.rI > v.L * v.I * .4) e.eff = 'Weak controls cannot lower the score this much. Raise the residual score, or show why the control is stronger.';
  if (v.status === 'Accepted' && !S.acceptances.some(a => a.risk === id && acceptance(a) === 'Approved')) e.status = 'A risk is accepted only after approval in the Risk Acceptance workflow.';
  return e;
};
export function edit(id) {
  if (!guard('risk')) return; const r = id && find('risks', id);
  form({title: r ? `Edit ${r.id}` : 'New risk', fields: fields(), value: r || {L:3,I:3,rL:3,rI:3,eff:'None',status:'Open',treatment:'Mitigate',assets:[],controls:[]}, validate: check(id), onSave: v => {
    if (r) { const b = resid(r); Object.assign(r, v); commit(`Risk updated${b !== resid(r) ? `: residual ${b} to ${resid(r)}` : ''}`, r.id); } else { const n = {id: nextId(S.risks, 'R-'), ...v}; S.risks.push(n); commit('Risk created', n.id); } toast('Risk saved.'); }});
}
export function show(id) {
  const r = find('risks', id); if (!r) return; const ev = S.evidence.filter(e => e.risk === id), ac = S.acceptances.filter(a => a.risk === id), inc = S.incidents.filter(i => i.risks.includes(id));
  dialog({title: `${r.id} ${r.title}`, side: true, body: `<p>${esc(r.desc)}</p>${resid(r) > S.config.appetite && openRisk(r) ? `<div class="note warn"><p>The residual score is above the limit of ${S.config.appetite}. It needs a dated plan, or approval by the right authority.</p></div>` : ''}${kv([
    ['Inherent risk', `${bt(score(r))} <span class="mut">likelihood ${r.L} × impact ${r.I}</span>`],['Control effectiveness', esc(r.eff)],['Residual risk', `${bt(resid(r))} <span class="mut">likelihood ${r.rL} × impact ${r.rI}</span>`],['Assets', r.assets.map(a => esc(`${a} ${find('assets', a)?.name || ''}`)).join('<br>')],['Threat', esc(r.threat)],['Vulnerability', esc(r.vuln)],['Existing controls', esc(r.existing)],['Treatment', esc(r.treatment)],['Owner', esc(r.owner)],['Due', due(r.due, openRisk(r))],['Status', tag(r.status)],['Controls', refs(r.controls)],['Evidence', refs(ev.map(e => e.id))],['Incidents', refs(inc.map(e => e.id))],['Acceptance', ac.map(a => `${refs([a.id])} ${tag(acceptance(a))}`).join(', ')]])}`,
    foot: `<button class="b d${lock('risk')}" data-del>Delete</button><button class="b${lock('requestAcceptance')}" data-acc>Request acceptance</button><button class="b p${lock('risk')}" data-ed>Edit</button>`,
    onOpen: (w, close) => { w.querySelector('[data-ed]').onclick = () => { close(); edit(id); }; w.querySelector('[data-acc]').onclick = () => { if (guard('requestAcceptance')) { close(); location.hash = `#/acceptance/new-${id}`; } };
      w.querySelector('[data-del]').onclick = () => { if (!guard('risk')) return; if (ev.length || ac.length || inc.length) return toast('This risk is linked to evidence, incidents or an acceptance. Close it instead, so the history stays complete.', {bad: true}); confirmBox('Delete risk?', `${r.id} will be removed. You can only bring it back from a backup.`, 'Delete risk', () => { close(); S.risks = S.risks.filter(x => x !== r); commit('Risk deleted', id); }); }; }});
}
export function render(el, [id]) {
  el.innerHTML = head('Risk Register', `Score = likelihood × impact. Limits: critical ${S.config.bands.critical}, high ${S.config.bands.high}, medium ${S.config.bands.medium}. Open a row for details.`, `<a class="b" href="#/documents/risk-report">Risk report</a><button class="b p${lock('risk')}" data-new>New risk</button>`) + '<div id="t"></div>';
  const cells = []; for (const m of ['residual', 'inherent']) for (let l = 5; l; l--) for (let i = 5; i; i--) if (S.risks.some(r => m === 'residual' ? r.rL === l && r.rI === i : r.L === l && r.I === i)) cells.push([`${m}:${l}-${i}`, `${m} ${l} × ${i}`]);
  const cell = {k:'cell',label:'Matrix cell',options:cells,test:(r, v) => r.cellR === v || r.cellI === v};
  table(el.querySelector('#t'), {id:'risks', name:'risk-register', onRow: show, rows: () => S.risks.map(r => ({...r, cellR: `residual:${r.rL}-${r.rI}`, cellI: `inherent:${r.L}-${r.I}`, lvl: band(resid(r))})),
    filters: [{k:'lvl',label:'Residual level',options:['Critical','High','Medium','Low']},{k:'status',label:'Status',options:ST},{k:'treatment',label:'Treatment',options:TR},{k:'dept',label:'Department',options:S.departments.map(d => [d.id, d.name])},cell],
    cols: [{k:'id',label:'ID'},{k:'title',label:'Risk'},{k:'owner',label:'Owner'},{k:'L',label:'Inherent',sort:score,fmt:r => bt(score(r)),csv:score},{k:'eff',label:'Controls'},{k:'rL',label:'Residual',sort:resid,fmt:r => bt(resid(r)),csv:resid},{k:'treatment',label:'Treatment'},{k:'due',label:'Due',fmt:r => due(r.due, openRisk(r))},{k:'status',label:'Status',fmt:r => tag(r.status)},{k:'controls',label:'ISO controls',fmt:r => refs(r.controls)}]});
  on(el, 'click', '[data-new]', () => edit()); if (id) setTimeout(() => show(id));
}
