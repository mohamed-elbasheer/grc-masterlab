// Dialogs, forms, tables, tags and messages.
import {S, can, whoCan, ROLES, commit, save} from '../assets/js/store.js';
import {esc, fmt, toCSV, download, on, daysTo, today} from '../assets/js/util.js';
import {TONE} from '../assets/js/metrics.js';

export const tag = (t, tone) => t ? `<span class="tag ${tone ?? TONE[t] ?? ''}">${esc(t)}</span>` : '<span class="mut">-</span>';
export const due = (d, open = true) => { const n = daysTo(d); if (n === null) return '<span class="mut">-</span>'; return open && n < 0 ? `${fmt(d)} ${tag(`${-n} d late`, 'crit')}` : fmt(d); };
export const head = (title, text, acts = '') => `<div class="head"><div><h1>${esc(title)}</h1><p>${text}</p></div><div class="acts">${acts}</div></div>`;
export const kv = pairs => `<dl class="kv">${pairs.filter(Boolean).map(([k, v]) => `<dt>${esc(k)}</dt><dd>${v || '-'}</dd>`).join('')}</dl>`;
export const ul = a => `<ul>${(Array.isArray(a) ? a : [a]).map(x => `<li>${esc(x)}</li>`).join('')}</ul>`;
export const help = text => `<button class="q" type="button" data-help="${esc(text)}" aria-label="Explain">?</button>`;
export const tabs = (base, items, cur) => `<nav class="tabs" aria-label="Section">${items.map(([k, l]) => `<a href="#/${base}/${k}" class="${k === cur ? 'on' : ''}" ${k === cur ? 'aria-current="page"' : ''}>${esc(l)}</a>`).join('')}</nav>`;
export const link = (route, id, label) => `<a href="#/${route}/${encodeURIComponent(id)}">${esc(label ?? id)}</a>`;
const ROUTE = {'R-':'risks','EV':'evidence','F-':'auditor/findings','CA':'remediation','IN':'incidents','CH':'challenges','AU':'auditor/programme','RA':'acceptance','AS':'implementer/assets','SU':'implementer/suppliers'};
export const ref = id => { id = String(id); const r = /^[5-8]\.\d+$/.test(id) ? 'controls' : ROUTE[id.slice(0, 2)]; return r ? link(r, id) : esc(id); };
export const refs = a => (a || []).length ? a.map(ref).join(', ') : '-';

export function toast(msg, o = {}) {
  const t = document.createElement('div'); t.className = 'toast' + (o.bad ? ' bad' : ''); t.textContent = msg;
  if (o.action) { const b = document.createElement('button'); b.textContent = o.action; b.onclick = () => { o.run(); t.remove(); }; t.append(b); }
  document.getElementById('toasts').append(t); setTimeout(() => t.remove(), o.action ? 7000 : 3600);
}
export const setRole = r => { S.role = r; commit(`Switched role to ${ROLES[r]}`); };
// Returns true when the current role may do this, otherwise explains who may.
export function guard(p) {
  if (can(p)) return true; const w = whoCan(p);
  toast(`This is done by the ${w.map(r => ROLES[r]).join(' or ')}.`, {action: `Switch to ${ROLES[w[0]]}`, run: () => setRole(w[0])}); return false;
}
export const lock = p => can(p) ? '' : ' lock';

let lastFocus = null;
export function dialog({title, body, foot = '', side = false, onOpen, onClose}) {
  const root = document.getElementById('overlay'); if (!root.firstChild) lastFocus = document.activeElement;
  const w = document.createElement('div'); w.className = 'ov';
  w.innerHTML = `<div class="dlg ${side ? 'side' : ''}" role="dialog" aria-modal="true" aria-label="${esc(title)}"><header><h2>${esc(title)}</h2><button class="x" type="button" aria-label="Close" data-close>×</button></header><div class="bd">${body}</div>${foot ? `<footer>${foot}</footer>` : ''}</div>`;
  const close = () => { w.remove(); onClose?.(); if (!root.firstChild) lastFocus?.focus?.(); };
  w.addEventListener('mousedown', e => { if (e.target === w) close(); }); on(w, 'click', '[data-close]', close); on(w, 'click', 'a[href^="#/"]', close);
  w.addEventListener('keydown', e => {
    if (e.key === 'Escape') { e.stopPropagation(); close(); }
    if (e.key === 'Tab') { const f = [...w.querySelectorAll('a[href],button,input,select,textarea,summary')].filter(x => !x.disabled && x.offsetParent); if (!f.length) return; const a = f[0], z = f.at(-1); if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } }
  });
  root.append(w); ((!side && w.querySelector('.bd input,.bd select,.bd textarea')) || w.querySelector('.x')).focus(); onOpen?.(w, close); return {el: w, close};
}
export const closeAll = () => { document.getElementById('overlay').innerHTML = ''; };
export const confirmBox = (title, text, yes, run, danger) => dialog({title, body: `<p>${esc(text)}</p>`, foot: `<button class="b" data-close>Cancel</button><button class="b p" data-yes>${esc(yes)}</button>`, onOpen: (w, close) => { w.querySelector('[data-yes]').onclick = () => { close(); run(); }; }});

// Schema form. Field: {k,label,type,options,required,hint,wide,min,max,disabled}
const opt = (o, v) => { const [val, lab] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(val)}" ${(Array.isArray(v) ? v.includes(val) : String(v ?? '') === String(val)) ? 'selected' : ''}>${esc(lab)}</option>`; };
export const field = (f, v) => {
  const id = 'f-' + f.k, at = `id="${id}" name="${f.k}" ${f.required ? 'required' : ''} ${f.disabled ? 'disabled' : ''} ${f.hint ? `aria-describedby="${id}-h"` : ''}`;
  const c = f.type === 'textarea' ? `<textarea ${at} rows="${f.rows || 3}">${esc(v)}</textarea>`
    : f.type === 'select' ? `<select ${at}>${f.required ? '' : '<option value="">-</option>'}${f.options.map(o => opt(o, v)).join('')}</select>`
    : f.type === 'multi' ? `<select ${at} multiple>${f.options.map(o => opt(o, v || [])).join('')}</select>`
    : `<input ${at} type="${f.type || 'text'}" value="${esc(v)}" ${f.min != null ? `min="${f.min}"` : ''} ${f.max != null ? `max="${f.max}"` : ''}>`;
  return `<div class="${f.wide || ['textarea', 'multi'].includes(f.type) ? 'w' : ''}"><label for="${id}">${esc(f.label)}${f.required ? ' *' : ''}</label>${c}${f.hint || f.type === 'multi' ? `<small id="${id}-h">${esc(f.hint || 'Hold Ctrl or Cmd to choose more than one.')}</small>` : ''}<span class="err" data-err="${f.k}"></span></div>`;
};
export const readForm = (el, fields) => Object.fromEntries(fields.map(f => { const i = el.querySelector(`[name="${f.k}"]`); return [f.k, f.type === 'multi' ? [...i.selectedOptions].map(o => o.value) : f.type === 'number' || f.num ? +i.value : i.value.trim()]; }));
export function form({title, fields, value = {}, intro = '', validate, onSave, saveLabel = 'Save'}) {
  return dialog({title, body: `${intro}<form class="f" novalidate>${fields.map(f => field(f, value[f.k])).join('')}</form>`, foot: `<button class="b" data-close>Cancel</button><button class="b p" data-save>${esc(saveLabel)}</button>`, onOpen: (w, close) => {
    const go = () => {
      const v = readForm(w, fields), errs = {};
      for (const f of fields) { const x = v[f.k]; if (f.required && (x === '' || x == null || (Array.isArray(x) && !x.length))) errs[f.k] = 'Please fill this in.'; else if (f.type === 'number' && ((f.min != null && x < f.min) || (f.max != null && x > f.max) || Number.isNaN(x))) errs[f.k] = `Use a number from ${f.min} to ${f.max}.`; }
      Object.assign(errs, validate?.(v) || {}); w.querySelectorAll('[data-err]').forEach(e => { e.textContent = errs[e.dataset.err] || ''; });
      const first = Object.keys(errs)[0]; if (first) { w.querySelector(`[name="${first}"]`)?.focus(); return; }
      if (onSave(v) !== false) close();
    };
    w.querySelector('[data-save]').onclick = go; w.querySelector('form').onsubmit = e => { e.preventDefault(); go(); };
  }});
}

// Table with search, filters, sorting, paging and export. View state is remembered per table id.
const TS = {};
export function table(el, {id, cols, rows, filters = [], onRow, actions = '', size = 20, empty = 'No records match.', name = id, initial = {}}) {
  const st = TS[id] ??= {q: '', f: {...initial}, sort: null, dir: 1, page: 0}; const get = typeof rows === 'function' ? rows : () => rows;
  el.innerHTML = `<div class="bar np"><input type="search" placeholder="Search" aria-label="Search table" value="${esc(st.q)}">${filters.map(f => `<select data-f="${f.k}" aria-label="${esc(f.label)}"><option value="">${esc(f.label)}: all</option>${f.options.map(o => opt(o, st.f[f.k])).join('')}</select>`).join('')}${actions}<button class="b s" data-x="csv">CSV</button><button class="b s" data-x="json">JSON</button><span class="cnt" aria-live="polite"></span></div><div class="tw"><table><thead><tr>${cols.map(c => `<th class="${c.num ? 'num' : ''}"><button type="button" data-s="${c.k}">${esc(c.label)}<span></span></button></th>`).join('')}</tr></thead><tbody></tbody></table></div><div class="pg np"></div>`;
  const val = (c, r) => c.sort ? c.sort(r) : r[c.k];
  const view = () => {
    let x = get(); const q = st.q.toLowerCase();
    if (q) x = x.filter(r => (JSON.stringify(r) + cols.map(c => c.csv ? c.csv(r) : '').join(' ')).toLowerCase().includes(q));
    for (const f of filters) if (st.f[f.k]) x = x.filter(r => f.test ? f.test(r, st.f[f.k]) : String(f.get ? f.get(r) : r[f.k]) === st.f[f.k]);
    if (st.sort) { const c = cols.find(c => c.k === st.sort); if (c) x = [...x].sort((a, b) => { const p = val(c, a), s = val(c, b); return (typeof p === 'number' && typeof s === 'number' ? p - s : String(p ?? '').localeCompare(String(s ?? ''), 'en', {numeric: true})) * st.dir; }); }
    return x;
  };
  const draw = () => {
    const x = view(), pages = Math.max(1, Math.ceil(x.length / size)); st.page = Math.min(st.page, pages - 1);
    el.querySelector('tbody').innerHTML = x.slice(st.page * size, (st.page + 1) * size).map(r => `<tr ${onRow ? `class="c" data-id="${esc(r.id)}" tabindex="0"` : ''}>${cols.map((c, i) => `<td class="${c.num ? 'num' : ''}${i === 0 ? ' tid' : ''}">${c.fmt ? c.fmt(r) : esc(r[c.k])}</td>`).join('')}</tr>`).join('') || `<tr><td colspan="${cols.length}" class="empty">${esc(empty)}</td></tr>`;
    el.querySelector('.cnt').textContent = `${x.length} of ${get().length}`;
    el.querySelectorAll('th').forEach((h, i) => { const on = cols[i].k === st.sort; h.setAttribute('aria-sort', on ? (st.dir > 0 ? 'ascending' : 'descending') : 'none'); h.querySelector('span').textContent = on ? (st.dir > 0 ? ' ↑' : ' ↓') : ''; });
    el.querySelector('.pg').innerHTML = pages > 1 ? `<button class="b s" data-p="-1" ${st.page ? '' : 'disabled'}>Previous</button>Page ${st.page + 1} of ${pages}<button class="b s" data-p="1" ${st.page < pages - 1 ? '' : 'disabled'}>Next</button>` : '';
  };
  el.querySelector('input[type=search]').oninput = e => { st.q = e.target.value; st.page = 0; draw(); };
  on(el, 'change', '[data-f]', t => { st.f[t.dataset.f] = t.value; st.page = 0; draw(); });
  on(el, 'click', '[data-s]', t => { if (st.sort === t.dataset.s) st.dir *= -1; else { st.sort = t.dataset.s; st.dir = 1; } draw(); });
  on(el, 'click', '[data-p]', t => { st.page += +t.dataset.p; draw(); });
  on(el, 'click', '[data-x]', t => { const x = view(); t.dataset.x === 'csv' ? download(`${name}-${today()}.csv`, toCSV(x, cols), 'text/csv') : download(`${name}-${today()}.json`, JSON.stringify(x, null, 1), 'application/json'); toast(`${x.length} rows exported.`); });
  if (onRow) { on(el, 'click', 'tr.c', (t, e) => { if (!e.target.closest('a,button')) onRow(t.dataset.id); }); on(el, 'keydown', 'tr.c', (t, e) => { if (e.key === 'Enter' && e.target === t) onRow(t.dataset.id); }); }
  draw();
}
export const presetFilter = (id, f) => { TS[id] = {q: '', f, sort: null, dir: 1, page: 0}; };
export {save};
