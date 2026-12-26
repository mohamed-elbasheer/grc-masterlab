// Application state: seeded from data/*.json, then kept in the browser (localStorage).
import {addDays, today, iso} from './util.js';
const KEY = 'grc-masterlab', VERSION = 1;
export const content = {};           // read-only teaching content
export let S = null;                 // live, editable state
let seed = null, persist = true;
const listeners = new Set();
export const onChange = f => listeners.add(f);

const FILES = ['organization','annex-a','clauses','risks','evidence','incidents','findings','challenges','simulators','learning','journey','saudi','questions','interview'];
const clone = x => JSON.parse(JSON.stringify(x));
const dates = x => typeof x === 'string' ? (/^D[+-]\d+$/.test(x) ? addDays(+x.slice(1)) : x) : Array.isArray(x) ? x.map(dates) : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, dates(v)])) : x;

export async function init() {
  const base = new URL('../../data/', import.meta.url);
  await Promise.all(FILES.map(async f => { const r = await fetch(new URL(f + '.json', base)); if (!r.ok) throw new Error(`Could not load ${f}.json (${r.status})`); content[f] = await r.json(); }));
  seed = buildSeed();
  let saved = null;
  try { saved = JSON.parse(localStorage.getItem(KEY)); } catch { /* storage blocked or damaged: start from demo data */ }
  S = saved?.version === VERSION ? {...clone(seed), ...saved} : clone(seed);
  snapshot(); save(true);
}

const DOMAINS = ['Governance','Risk management','Asset management','Identity and access management','Incident management','Supplier security','Vulnerability management','Business continuity','Monitoring','Internal auditing','Management review','Corrective action'];
function buildSeed() {
  const o = content.organization, f = content.findings, lv = (d, date, note, a) => ({id: `MA-${d}-${date}`, dept: d, date, note, scores: Object.fromEntries(DOMAINS.map((k, i) => [k, a[i]]))});
  return dates(clone({
    version: VERSION, role: 'implementer', created: today(),
    config: {bands: {critical: 15, high: 10, medium: 5}, appetite: 9, maturity: ['Initial','Developing','Defined','Managed','Optimized'], maturityTarget: 3, dueSoon: 30},
    profile: o.profile, departments: o.departments, people: o.people, assets: o.assets, suppliers: o.suppliers, policies: o.policies,
    controls: content['annex-a'].map(({id, status, applicable, justification, details, owner, comments}) => ({id, status, applicable, justification, details, owner, comments})),
    risks: content.risks.risks, acceptances: content.risks.acceptances, evidence: content.evidence,
    incidents: content.incidents.map(({id, title, severity, date, status, assets, risks, controls, finding}) => ({id, title, severity, date, status, assets, risks, controls, finding})),
    findings: f.findings, actions: f.actions.map(a => ({...a, verification: a.status === 'Closed' || a.status === 'Verified' ? {cause: 'Yes', fit: 'Yes', proof: 'Yes', retest: 'Yes', effective: 'Yes', decision: 'Accept', note: 'Re-tested with new samples.', date: 'D-15'} : null, approval: a.status === 'Closed' ? {by: 'Abdulrahman Al-Saleh', date: 'D-14'} : null})), audits: f.audits.map(a => ({...a, work: {}})),
    clauses: Object.fromEntries(content.clauses.map(c => [c.id, {status: c.status, note: ''}])),
    journey: {'J-01': true},
    isms: {
      context: {external: 'Client demand for ISO 27001\nNew Saudi rules for private companies (NCNICC-1:2025)\nActive ransomware groups in the region\nSummer heat above 45 degrees threatens cooling (climate change: relevant)', internal: 'Fast growth in healthcare support\nThree legacy servers\nShort IT team in branches\nNew client portal'},
      parties: [['Hospital clients','Protect patient data; breach notice within 24 hours','Yes'],['Employees','Protect personal and pay data','Yes'],['Regulators (SDAIA, NCA)','Follow applicable law and controls','Yes'],['Shareholders','Stable service and controlled cost','Yes'],['Suppliers','Clear security requirements','Yes']],
      objectives: [{name:'Patch critical weaknesses within 14 days',target:'95 percent',now:'69 percent',owner:'IT Operations Manager',due:'D+150'},{name:'Remove leaver access on the last day',target:'100 percent',now:'88 percent',owner:'HR Director',due:'D+90'},{name:'Restore test each quarter',target:'4 per year',now:'1 per year',owner:'IT Operations Manager',due:'D+240'},{name:'Training completed',target:'95 percent',now:'78 percent',owner:'HR Director',due:'D+120'}],
      raci: [['Approve policy and accept high risk','CISO','CEO','Legal','All staff'],['Run risk assessment','Risk owners','CISO','IT, HR, Finance','CEO'],['Access reviews','System owners','IAM Lead','HR','Internal Audit'],['Leaver notice','HR officer','HR Director','Managers','IT'],['Internal audit','Auditors','Internal Audit Manager','CISO','Audit Committee'],['Incident response','SOC','SOC Lead','Legal, IT','CEO']],
      commitment: 'The CEO leads a monthly 30-minute security decision meeting.',
      methodology: 'Risk score = likelihood (1 to 5) x impact (1 to 5). Inherent score ignores controls. Residual score reflects controls as they work today. Workshops are held with process owners. Reviewed yearly and after major change.',
      governance: 'Steering meeting monthly. Management review twice a year. Internal audit programme by risk. Monthly one-page report to the CEO.'},
    scope: {services: ['Healthcare support services','IT services'], sites: ['Riyadh','Dammam'], depts: ['IT','SEC','HR','LEG','PROC','OPS','IA','EXEC'], assets: ['AS-01','AS-02','AS-03','AS-04','AS-05','AS-06','AS-07','AS-09','AS-11','AS-12','AS-15','AS-24'], exclusions: 'Khobar, Jeddah and Jubail offices are planned for phase two. They process no patient data on site.', interfaces: 'Branch offices connect through the Fortinet VPN. Facilities manages the data centre building. Suppliers support ERP, backup and the scheduling application.', approved: 'D-150', approver: 'Abdulrahman Al-Saleh'},
    maturity: [
      lv('ALL','D-360','First assessment',[2,2,1,2,2,1,1,2,1,2,1,1]), lv('ALL','D-180','Half-year review',[3,2,2,2,3,1,2,2,2,3,2,2]), lv('ALL','D-20','Before audit season',[3,3,2,2,3,2,2,2,2,3,2,2]),
      lv('IT','D-20','Workshop with IT',[3,2,3,3,3,2,2,2,2,3,2,2]), lv('HR','D-20','Workshop with HR',[2,2,2,2,3,2,1,2,1,3,2,2]), lv('OPS','D-20','Workshop with Operations',[2,2,1,2,2,2,1,3,1,2,1,2])],
    improvements: [{id:'IM-01',domain:'Supplier security',action:'Assess all key suppliers and add breach notice clause',owner:'Procurement Manager',target:3,due:'D+90',status:'In Progress'},{id:'IM-02',domain:'Asset management',action:'Bring cloud resources into the register',owner:'IT Operations Manager',target:3,due:'D+60',status:'Open'},{id:'IM-03',domain:'Monitoring',action:'Night monitoring service',owner:'SOC Lead',target:3,due:'D+45',status:'In Progress'}],
    reviews: [{id:'MR-01',title:'Management review, first half',date:'D-170',status:'Closed',attendees:'CEO, CISO, IT Director, HR Director, Finance Manager',notes:{previous:'Two of five actions closed.',context:'New client portal planned.',performance:'Training 71 percent.',audits:'No internal audit completed yet.',incidents:'Ransomware exercise planned.',resources:'Budget for EDR approved.',improvement:'Start restore test calendar.'},decisions:'Approve EDR budget. Start internal audit programme.'}],
    reviewActions: [{id:'MA-01',review:'MR-01',action:'Set restore test calendar',owner:'IT Operations Manager',due:'D-60',status:'Open'},{id:'MA-02',review:'MR-01',action:'Name patch owner for each system',owner:'IT Director',due:'D-30',status:'Open'},{id:'MA-03',review:'MR-01',action:'Approve EDR budget',owner:'Chief Executive Officer',due:'D-150',status:'Done'}],
    saudi: Object.fromEntries(content.saudi.frameworks.map(x => [x.id, {decision: x.decision, note: ''}])),
    drafts: {}, learn: {answers: {}, wrong: {}, attempts: [], cards: {}, interview: {}}, sims: {}, stages: {},
    trend: [[-330,8,12,6,1,34,0],[-270,8,12,7,1,41,0],[-210,7,12,8,2,48,0],[-150,7,11,9,2,55,0],[-90,6,12,10,3,62,6],[-45,6,11,10,3,67,14]].map(([d, critical, high, medium, low, impl, findings]) => ({date: `D${d}`, critical, high, medium, low, impl, findings, simulated: true})),
    log: [{t: new Date().toISOString(), role: 'system', what: 'Demo data loaded', ref: ''}],
  }));
}
export {DOMAINS};

let calc = null; export const setSnapshotFn = f => { calc = f; };
function snapshot() { // one live measurement per day, so the trend charts grow with real use
  if (!calc) return; const now = {date: today(), ...calc(S)}; S.trend = S.trend.filter(t => t.date !== now.date); S.trend.push(now); if (S.trend.length > 60) S.trend.splice(0, S.trend.length - 60);
}
export function save(quiet) {
  if (!quiet) snapshot();
  try { if (persist) localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { persist = false; document.dispatchEvent(new CustomEvent('storage-problem', {detail: e})); }
  if (!quiet) listeners.forEach(f => f());
}
export function commit(what, ref = '') { S.log.unshift({t: new Date().toISOString(), role: S.role, what, ref}); S.log.length = Math.min(S.log.length, 400); save(); }
export const reset = () => { S = clone(buildSeed()); snapshot(); commit('Demo data reset'); };
export function restore(text) {
  const x = JSON.parse(text);
  if (x?.app !== 'grc-masterlab' || x.state?.version !== VERSION) throw new Error('This file is not a GRC MasterLab backup of this version.');
  for (const k of ['risks','controls','evidence','findings','actions','assets','audits','policies','log']) if (!Array.isArray(x.state[k])) throw new Error(`The backup is incomplete: ${k} is missing.`);
  if (x.state.controls.length !== 93) throw new Error('The backup does not contain all 93 controls.');
  S = {...clone(buildSeed()), ...x.state}; commit('Backup restored');
}
export const backup = () => JSON.stringify({app: 'grc-masterlab', exported: new Date().toISOString(), state: S}, null, 1);
const idx = {}; export const ctl = id => { idx.c ??= Object.fromEntries(content['annex-a'].map(c => [c.id, c])); const st = S.controls.find(c => c.id === id); return st && {...idx.c[id], ...st}; };
export const controls = () => S.controls.map(c => ctl(c.id));
export const find = (k, id) => S[k].find(x => x.id === id);

// Role permissions. The two lead roles share data but not authority.
export const ROLES = {implementer: 'Lead Implementer', auditor: 'Lead Auditor', executive: 'Executive'};
const CAN = {
  implementer: ['isms','control','risk','evidence','action','policy','register','incident','requestAcceptance','review','maturity','saudi'],
  auditor: ['audit','finding','verify','reviewEvidence'],
  executive: ['approveRisk','approveClosure','review','maturity'],
};
export const can = p => CAN[S.role].includes(p);
export const whoCan = p => Object.keys(CAN).filter(r => CAN[r].includes(p));
