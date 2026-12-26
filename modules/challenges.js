import {S, content, commit} from '../assets/js/store.js';
import {esc, on} from '../assets/js/util.js';
import {head, tag, refs, kv, toast} from '../components/ui.js';
import {refresh} from '../assets/js/app.js';
let cur = 'CH-01', open = new Set();
export function render(el, [id]) {
  const L = content.challenges; if (L.some(x => x.id === id)) cur = id; const c = L.find(x => x.id === cur), st = S.sims.challenges ??= {}, m = st[cur] || {}, show = open.has(cur) || m.answer;
  el.innerHTML = head('Organizational Challenge Center', `${L.length} problems that appear in almost every company. Write your plan first, then compare. ${Object.values(st).filter(x => x.answer).length} worked through.`) + `<div class="g g12"><section class="card" style="max-height:82vh;overflow:auto"><ul class="list">${L.map(x => `<li><button class="r ${x.id === cur ? 'on' : ''}" data-pick="${x.id}"><span><b>${x.id.slice(3)}</b> ${esc(x.title)}</span><span class="e">${st[x.id]?.answer ? tag('Done', 'good') : ''}</span></button></li>`).join('')}</ul></section><div><section class="card"><h2>${esc(c.title)}</h2><p style="font-size:16.5px">${esc(c.situation)}</p><p class="mut">Controls: ${refs(c.controls)}</p><label class="fl" for="a">What would you do in the first two weeks?</label><textarea id="a" rows="4">${esc(m.answer)}</textarea><div class="row mt"><button class="b p" data-go>Save and compare</button><button class="b" data-show>Show without answer</button></div></section>
  ${show ? `<section class="card"><h2>Experienced view</h2>${kv([['Root cause', esc(c.root)],['Business impact', esc(c.impact)],['Implementer response', esc(c.implementer)],['Auditor evaluation', esc(c.auditor)],['Required evidence', esc(c.evidence)],['Documentation', esc(c.docs)],['Practical resolution', esc(c.resolution)],['Lesson', `<b>${esc(c.lessons)}</b>`]])}</section>` : ''}</div></div>`;
  on(el, 'click', '[data-pick]', t => { cur = t.dataset.pick; history.replaceState(null, '', '#/challenges'); refresh(); }); on(el, 'click', '[data-show]', () => { open.add(cur); refresh(); });
  on(el, 'click', '[data-go]', () => { const v = el.querySelector('#a').value.trim(); if (v.length < 30) return toast('Write at least one or two full sentences.'); st[cur] = {answer: v}; commit('Challenge answered', cur); });
}
