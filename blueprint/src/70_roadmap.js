
/* =========================================================
   ROADMAP
   ========================================================= */
const CHEST = `<svg class="chest" viewBox="0 0 64 64" aria-hidden="true"><rect x="8" y="10" width="20" height="14" rx="3" fill="#4ba3e3"/><rect x="36" y="10" width="20" height="14" rx="3" fill="#62b8f0"/><rect x="6" y="20" width="52" height="40" rx="9" fill="#e7b62a"/><rect x="10" y="22" width="44" height="32" rx="7" fill="#f8d55a"/><path d="m32 28 3 6.2 6.8 1-4.9 4.8 1.2 6.8-6.1-3.2-6.1 3.2 1.2-6.8-4.9-4.8 6.8-1z" fill="#f4b70f"/></svg>`;
function openRoadmap() { closeMenus(); renderRoadmap(); $('#roadmap').classList.add('on'); }
function closeRoadmap() { ui.rmEdit = false; $('#roadmap').classList.remove('on'); }
function renderRoadmap(animateFrom) {
  const p = P(), cur = curPhase(), all = p.phases, done = all.filter(f => f.done).length;
  const n = stepNum(cur); const pct = all.length ? done / all.length * 100 : 0;
  const pill = cur.done && done === all.length ? 'ALL PHASES DONE' : n ? `PHASE ${n} OF ${steps().length}` : cur.kind === 'setup' ? 'GETTING STARTED' : 'NEXT CHAPTER';
  let alt = 0;
  const cards = all.map(f => {
    const st = f.done ? 'done' : f.id === cur.id ? 'cur' : 'lock'; const num = stepNum(f); const ic = icon(phaseIcon(f), 40, 2.3);
    const title = `${num ? num + '. ' : ''}${esc(f.title)}`;
    const tk = f.tasks || []; const tdone = tk.filter(t => t.done).length; const msgs = (p.chats[f.id] || []).filter(m => m.role === 'ai').length;
    const meta = (tk.length || msgs) && st !== 'done' ? `<div class="pc-meta">${tk.length ? `<span>${tdone}/${tk.length} tasks</span>` : ''}${msgs ? `<span>${msgs} AI repl${msgs === 1 ? 'y' : 'ies'}</span>` : ''}</div>` : '';
    const edit = ui.rmEdit ? `<div class="edit-ctrls"><button class="ib" data-e="up" ${f.kind !== 'step' ? 'disabled' : ''} title="Move up">${icon('up', 18)}</button><button class="ib" data-e="down" ${f.kind !== 'step' ? 'disabled' : ''} title="Move down">${icon('down', 18)}</button><button class="ib" data-e="edit" title="Edit">${icon('edit', 17)}</button><button class="ib" data-e="del" ${f.kind !== 'step' ? 'disabled' : ''} title="Delete">${icon('trash', 17)}</button></div>` : '';
    if (st === 'done') return `<div class="pcard done ${alt++ % 2 ? 'alt' : ''}" data-ph="${f.id}"><div class="picon" style="width:72px;height:72px">${icon(phaseIcon(f), 34, 2.3)}</div><div class="pc-main"><div class="row"><div><div class="pc-t">${title}</div><div class="pc-done"><i>${icon('check', 16, 3)}</i>COMPLETED!</div></div><button class="b3" data-go="view">View</button></div>${edit}</div></div>`;
    if (st === 'cur') return `<div class="pcard cur" data-ph="${f.id}"><div class="pc-main"><div class="pc-t">${title}</div><div class="pc-d">${esc(f.desc)}</div>${meta}<button class="b3 blue" data-go="cont">Continue</button>${edit}</div><div class="picon">${ic}</div></div>`;
    return `<div class="pcard lock" data-ph="${f.id}"><div class="pc-main"><div class="pc-t">${title}<span class="lk">${icon('lock', 18)}</span></div><div class="pc-d">${esc(f.desc)}</div>${meta}<button class="b3" data-go="jump">Jump here</button>${edit}</div><div class="picon">${ic}</div></div>`;
  }).join('');
  $('#roadmap').innerHTML = `<div class="rm-head"><div class="rm-top"><button class="ib" data-rm="close" title="Close">${icon('x', 30, 2.4)}</button><button class="ib" data-rm="edit" title="Edit roadmap" style="${ui.rmEdit ? 'background:var(--blue);color:#fff' : ''}">${icon(ui.rmEdit ? 'check' : 'edit', 22)}</button></div>
    <div class="rm-mid"><div class="ppill">${pill}</div><button class="rm-title" data-rm="proj"><span>${esc(p.name)}</span>${icon('down', 24, 2.4)}</button></div>
    <div class="prog"><div class="prog-fill" style="width:${animateFrom != null ? animateFrom : pct}%"></div>${CHEST.replace('class="chest"', `class="chest${done === all.length && all.length ? ' won' : ''}"`)}</div></div>
    <div class="rm-list"><div class="rm-inner">${cards}${ui.rmEdit ? `<button class="addph" data-rm="add">${icon('plus', 20)}Add phase</button>` : ''}</div></div>`;
  if (animateFrom != null) requestAnimationFrame(() => requestAnimationFrame(() => { const f = $('#roadmap .prog-fill'); if (f) f.style.width = pct + '%'; }));
  const c = $('#roadmap .pcard.cur'); if (c) requestAnimationFrame(() => { const l = $('#roadmap .rm-list'); l.scrollTop = Math.max(0, c.offsetTop - 18); });
}
$('#roadmap').addEventListener('click', async e => {
  const p = P(); const rm = e.target.closest('[data-rm]')?.dataset.rm;
  if (rm === 'close') return closeRoadmap();
  if (rm === 'edit') { ui.rmEdit = !ui.rmEdit; return renderRoadmap(); }
  if (rm === 'proj') return projectMenu(e.clientX, e.clientY + 24);
  if (rm === 'add') return editPhase(null);
  const card = e.target.closest('[data-ph]'); if (!card) return; const f = p.phases.find(x => x.id === card.dataset.ph);
  const go = e.target.closest('[data-go]')?.dataset.go; const ed = e.target.closest('[data-e]')?.dataset.e;
  if (ed) {
    const i = p.phases.indexOf(f);
    if (ed === 'edit') return editPhase(f);
    if (ed === 'del') { if (await confirmBox(`Delete "${f.title}"?`, 'Its chat stays saved and you can undo this.', 'Delete', true)) { mutate(() => { p.phases.splice(i, 1); if (p.currentPhaseId === f.id) p.currentPhaseId = (p.phases.find(x => !x.done) || p.phases[0]).id; if (ui.viewPhaseId === f.id) ui.viewPhaseId = null; }); } return; }
    if (ed === 'up' || ed === 'down') { const j = ed === 'up' ? i - 1 : i + 1; if (!p.phases[j] || p.phases[j].kind !== 'step') return; mutate(() => { [p.phases[i], p.phases[j]] = [p.phases[j], p.phases[i]]; }); return; }
  }
  if (go === 'cont' || go === 'view') { ui.viewPhaseId = f.id; closeRoadmap(); renderBar(); openSheet(); }
  else if (go === 'jump') { mutate(() => { p.currentPhaseId = f.id; }); ui.viewPhaseId = f.id; closeRoadmap(); renderBar(); openSheet(); }
});
function editPhase(f) {
  const isNew = !f; f = f || { title: '', desc: '', icon: '' }; let ic = f.icon || '';
  const m = modal(`${head(isNew ? 'New phase' : 'Edit phase')}
    <label class="fld"><span>TITLE</span><input class="inp" id="pT" value="${esc(f.title)}" placeholder="Reseller conversations"></label>
    <label class="fld"><span>GOAL (WHAT "DONE" MEANS)</span><textarea class="inp" id="pD" rows="3" placeholder="We talk with 10 resellers and…">${esc(f.desc)}</textarea></label>
    <div class="fld"><span>ICON</span><div class="colors" id="pIc">${['', ...PHASE_ICONS].map(n => `<button type="button" class="cbtn ${ic === n ? 'on' : ''}" data-ic="${n}" style="width:44px"><i style="display:grid;place-items:center;background:var(--card2);color:var(--ink)">${n ? icon(n, 20) : '<small>auto</small>'}</i></button>`).join('')}</div></div>
    ${isNew ? '' : `<label class="fld" style="display:flex;gap:10px;align-items:center"><input type="checkbox" id="pDone" ${f.done ? 'checked' : ''} style="width:20px;height:20px"> <span style="margin:0">Completed</span></label>`}
    <div class="m-actions"><span class="sp"></span><button class="b3 sm" data-close>Cancel</button><button class="b3 sm blue" id="pS">Save</button></div>`);
  $('#pIc', m).addEventListener('click', e => { const b = e.target.closest('[data-ic]'); if (!b) return; ic = b.dataset.ic; $$('[data-ic]', m).forEach(x => x.classList.toggle('on', x === b)); });
  const doSave = () => {
    const title = $('#pT', m).value.trim(); if (!title) { $('#pT', m).focus(); return; }
    const p = P();
    mutate(() => {
      if (isNew) { const nx = p.phases.findIndex(x => x.kind === 'next'); p.phases.splice(nx < 0 ? p.phases.length : nx, 0, { id: uid(), title, desc: $('#pD', m).value.trim(), icon: ic, kind: 'step', done: false, tasks: [] }); }
      else { const o = p.phases.find(x => x.id === f.id); o.title = title; o.desc = $('#pD', m).value.trim(); o.icon = ic; o.done = $('#pDone', m).checked; }
    });
    m.close();
  };
  $('#pS', m).onclick = doSave; saveKey(m, doSave); setTimeout(() => focusEnd($('#pT', m)), 60);
}
function completePhase(id) {
  const p = P(); const f = p.phases.find(x => x.id === id); if (!f || f.done) return;
  const before = p.phases.filter(x => x.done).length / p.phases.length * 100;
  mutate(() => {
    f.done = true;
    if (p.currentPhaseId === id || p.phases.find(x => x.id === p.currentPhaseId)?.done) {
      const i = p.phases.indexOf(f); const nxt = p.phases.slice(i + 1).find(x => !x.done) || p.phases.find(x => !x.done);
      if (nxt) p.currentPhaseId = nxt.id;
    }
  });
  ui.viewPhaseId = null; renderBar(); closeSheet(); haptic(20);
  confetti(); renderRoadmap(before); $('#roadmap').classList.add('on');
  const nx = curPhase(); toast(nx && !nx.done ? `Phase complete. Next up: ${nx.title}` : 'Every phase is done. Huge.', { action: 'Undo', fn: undo });
}
