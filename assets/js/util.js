// Small helpers shared by every module.
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const iso = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
export const today = () => iso(new Date());
export const addDays = (n, from = new Date()) => { const d = new Date(from); d.setDate(d.getDate() + n); return iso(d); };
export const daysTo = s => s && /^\d{4}-/.test(s) ? Math.round((new Date(s + 'T00:00') - new Date(today() + 'T00:00')) / 864e5) : null;
export const fmt = s => s && /^\d{4}-\d\d-\d\d/.test(s) ? new Date(s.slice(0,10) + 'T00:00').toLocaleDateString('en-GB', {day:'numeric',month:'short',year:'numeric'}) : (s || '-');
export const pct = (a, b) => b ? Math.round(a / b * 100) : 0;
export const by = (rows, k) => rows.reduce((o, r) => { const v = typeof k === 'function' ? k(r) : r[k]; (o[v] ??= []).push(r); return o; }, {});
export const count = (rows, k) => Object.fromEntries(Object.entries(by(rows, k)).map(([a, b]) => [a, b.length]));
export const uniq = a => [...new Set(a)].filter(Boolean);
export const nextId = (rows, prefix, pad = 2) => prefix + String(Math.max(0, ...rows.map(r => +(String(r.id).match(/(\d+)$/)?.[1] || 0))) + 1).padStart(pad, '0');
export const shuffle = (a, rnd = Math.random) => { const x = [...a]; for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [x[i], x[j]] = [x[j], x[i]]; } return x; };
export const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export function download(name, text, type = 'text/plain') {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], {type})); a.download = name;
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
export function toCSV(rows, cols) {
  // Prefix formula characters so a spreadsheet does not run text typed by a user.
  const cell = v => { v = Array.isArray(v) ? v.join('; ') : String(v ?? ''); if (/^[=+@\t]|^-\D/.test(v)) v = "'" + v; return /[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v; };
  return '\ufeff' + [cols.map(c => cell(c.label)), ...rows.map(r => cols.map(c => cell(c.csv ? c.csv(r) : r[c.k])))].map(l => l.join(',')).join('\r\n');
}
export const on = (el, type, sel, fn) => el.addEventListener(type, e => { const t = e.target.closest(sel); if (t && el.contains(t)) fn(t, e); });
