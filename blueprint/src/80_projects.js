
/* =========================================================
   PROJECTS + HOME (Today view)
   ========================================================= */
const TEMPLATE = [
  ['Build roadmap', 'We turn the idea into a step by step roadmap to first revenue.', 'setup'],
  ['Problem deep dive', 'We map exactly who has the problem, how they handle it today and where it hurts most.'],
  ['Competitor scan', 'We know who else solves this, what they charge and where their users complain.'],
  ['Feasibility check', 'We confirm the platforms, data and tools we depend on actually allow what we plan to build.'],
  ['Wedge and MVP scope', 'We pick our angle and the smallest product worth building first.'],
  ['Waitlist landing page', 'We put a live landing page online that pitches our angle and collects signups.'],
  ['Customer conversations', 'We talk with real potential users to test the pain and fill the waitlist.'],
  ['Pricing', "We decide what's free, what's paid and the price, based on competitors and feedback."],
  ['Build the MVP', 'We build a working first version that delivers the core promise.'],
  ['Beta with real users', 'Real users try the MVP on real work and we fix what blocks them.'],
  ['Payments', 'We get checkout working so users can actually pay.'],
  ['First 10 customers', 'We convert beta users and the waitlist into the first 10 paying customers.'],
  ['Plan next phases', 'We take stock of where the project stands and map out the phases that come next.', 'next'],
];
function makeProject({ name, idea, goal }) {
  const phases = TEMPLATE.map(([t, d, k]) => ({ id: uid(), title: t, desc: d, kind: k || 'step', done: false, tasks: [] }));
  const items = []; const S2 = (title, color, x, y, w, h) => { const s = { id: uid(), type: 'section', title, color, x, y, w, h }; items.push(s); return s; };
  const core = S2(name, 'blue', 0, 0, 780, 520);
  if (goal) items.push({ id: uid(), type: 'sticky', color: 'blue', text: `**Goal:** ${goal}`, x: 40, y: 40, w: 234, h: 234, sec: core.id });
  if (idea) items.push({ id: uid(), type: 'sticky', color: 'yellow', text: idea, x: 312, y: 40, w: 234, h: 234, sec: core.id });
  S2('Problem and customers', 'green', 900, 0, 840, 520); S2('Founder', 'orange', 0, 680, 660, 320); S2('Resources', 'orange', 800, 680, 400, 320); S2('Parking lot', 'pink', 1340, 680, 400, 320);
  return { id: uid(), name, idea, goal, createdAt: Date.now(), updatedAt: Date.now(), phases, currentPhaseId: phases[0].id, chats: {}, items, edges: [], view: null };
}
function switchProject(id) {
  if (id === S.activeProjectId) return; S.activeProjectId = id; clearUndo(); ui.sel = null; ui.selEdge = null; ui.viewPhaseId = null; ui.opSnaps.clear(); ui.connectFrom = null;
  hideToolbar(); persistSoon(); renderCanvas(); restoreView(); renderBar(); if (ui.sheetOpen) renderChat(); if ($('#roadmap').classList.contains('on')) renderRoadmap();
}
function projectMenu(cx, cy) {
  menu(cx, cy, [...S.projects.map(p => [`<span class="sw" style="background:var(--yellow);display:grid;place-items:center;color:#fff;font-size:12px;font-weight:700">${esc(initials(p.name)[0] || '?')}</span>${esc(p.name)}${p.id === S.activeProjectId ? icon('check', 16) : ''}`, () => switchProject(p.id)]), '-', [icon('plus') + 'New project', () => newProject()], [icon('home') + 'All projects', () => { closeRoadmap(); openHome(); }]]);
}
function openHome() { closeMenus(); select(null); renderHome(); $('#home').classList.add('on'); }
function closeHome() { $('#home').classList.remove('on'); }
function renderHome() {
  const list = [...S.projects].sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  const p = P(); const cur = p.phases.find(f => f.id === p.currentPhaseId) || p.phases[0]; const st = p.phases.filter(f => f.kind === 'step'); const n = st.indexOf(cur) + 1;
  const yours = (cur.tasks || []).filter(t => !t.done && t.who !== 'ai').slice(0, 3), ai = (cur.tasks || []).filter(t => !t.done && t.who === 'ai').length;
  const sy = S.sync;
  $('#home').innerHTML = `<div class="home-head"><h1>Today</h1><div style="display:flex;gap:8px;align-items:center">${sy.enabled ? `<button class="ib" data-h="sync" title="Sync now">${icon('refresh')}</button>` : ''}<button class="ib" data-h="settings" title="Settings">${icon('sliders')}</button><button class="b3 blue sm" data-h="new">${icon('plus', 18, 2.6)}New</button></div></div>
    <div class="home-list"><div class="home-inner">
      <div class="today"><div class="k">${esc(p.name.toUpperCase())} · ${n ? `PHASE ${n} OF ${st.length}` : cur.kind === 'setup' ? 'GETTING STARTED' : 'NEXT CHAPTER'}</div><h2>${esc(cur.title)}</h2><p>${esc(cur.desc)}</p>
        ${yours.length ? `<ul class="tl">${yours.map(t => `<li>${icon('users', 16)}${esc(t.text)}</li>`).join('')}</ul>` : ''}
        <div class="btns"><button class="b3 blue sm" data-h="cont">Continue</button>${ai ? `<button class="b3 sm" data-h="auto">${icon('bolt', 16)}Autopilot ${ai} AI task${ai > 1 ? 's' : ''}</button>` : ''}<button class="b3 sm" data-h="map">${icon('map', 16)}Roadmap</button></div></div>
      <div class="home-sub">PROJECTS</div>
      ${list.map(p => {
      const d = p.phases.filter(f => f.done).length, cur = p.phases.find(f => f.id === p.currentPhaseId); const st = p.phases.filter(f => f.kind === 'step'); const n = st.indexOf(cur) + 1;
      const notes = p.items.filter(i => i.type !== 'section').length;
      return `<div class="pj ${p.id === S.activeProjectId ? 'on' : ''}" data-p="${p.id}"><div class="pj-ic">${esc(initials(p.name)[0] || '?')}</div><div class="pj-main"><div class="pj-t">${esc(p.name)}</div>
        <div class="pj-s">${cur ? (n ? `Phase ${n} of ${st.length}: ` : '') + esc(cur.title) : ''} · ${notes} item${notes === 1 ? '' : 's'} · ${ago(p.updatedAt)}</div>
        <div class="mini"><i style="width:${p.phases.length ? d / p.phases.length * 100 : 0}%"></i></div></div>
        <button class="ib" data-pm="${p.id}" title="Project options">${icon('more')}</button></div>`; }).join('')}
      <div class="home-foot">${sy.enabled ? `<span style="display:inline-flex;gap:6px;align-items:center"><span class="syncdot ${sy.status === 'ok' ? 'ok' : sy.status === 'err' ? 'err' : sy.status === 'busy' ? 'busy' : ''}"></span>Synced with GitHub ${ago(sy.lastSync)}</span>${sy.status === 'err' && sy.error ? `<br>${esc(sy.error)}` : ''}` : 'Saved on this device. Turn on Sync in Settings to use it on your Mac and iPhone and let Claude Code edit it.'}</div></div></div>`;
}
$('#home').addEventListener('click', e => {
  const h = e.target.closest('[data-h]')?.dataset.h;
  if (h === 'new') return newProject(); if (h === 'settings') return openSettings(); if (h === 'sync') { syncNow({ manual: true }); return; }
  if (h === 'cont') { closeHome(); ui.viewPhaseId = null; renderBar(); openSheet(); return; }
  if (h === 'auto') { closeHome(); autopilot(P().currentPhaseId); return; }
  if (h === 'map') { closeHome(); openRoadmap(); return; }
  const pm = e.target.closest('[data-pm]'); if (pm) { e.stopPropagation(); return projOptions(pm.dataset.pm, e.clientX, e.clientY); }
  const c = e.target.closest('[data-p]'); if (c) { switchProject(c.dataset.p); closeHome(); }
});
function projOptions(id, cx, cy) {
  const p = S.projects.find(x => x.id === id);
  menu(cx - 90, cy, [[icon('edit') + 'Rename / edit', () => editProject(p)], [icon('copy') + 'Duplicate', () => { const c = JSON.parse(JSON.stringify(p)); c.id = uid(); c.name += ' copy'; c.updatedAt = Date.now(); S.projects.push(c); save(); renderHome(); }],
    [icon('md') + 'Share as Markdown', () => shareText(p.name, projectMarkdown(p))], '-', [`<span style="color:var(--red);display:flex;gap:12px;align-items:center">${icon('trash')}Delete project</span>`, () => deleteProject(p)]]);
}
async function deleteProject(p) {
  if (!await confirmBox(`Delete "${p.name}"?`, 'This removes its board, roadmap and chats' + (S.sync.enabled ? ' from every synced device.' : ' from this device.'), 'Delete', true)) return;
  if (!await confirmBox('Are you sure?', `Second confirmation: "${p.name}" can only come back from a backup or Settings > History.`, 'Yes, delete forever', true)) return;
  await snapshot('Before deleting ' + p.name);
  S.projects = S.projects.filter(x => x.id !== p.id); S.deleted[p.id] = Date.now();
  if (!S.projects.length) S.projects.push(makeProject({ name: 'My startup', idea: '', goal: '' }));
  if (S.activeProjectId === p.id) { S.activeProjectId = ''; switchProject(S.projects[0].id); }
  save(true); renderHome(); toast('Project deleted');
}
function editProject(p, isNew) {
  p = p || { name: '', idea: '', goal: '' };
  const m = modal(`${head(isNew ? 'New project' : 'Edit project')}
    <label class="fld"><span>NAME</span><input class="inp" id="nN" value="${esc(p.name)}" placeholder="Resell OS"></label>
    <label class="fld"><span>THE IDEA IN ONE OR TWO SENTENCES</span><textarea class="inp" id="nI" rows="3" placeholder="An AI app that…">${esc(p.idea)}</textarea></label>
    <label class="fld"><span>GOAL</span><input class="inp" id="nG" value="${esc(p.goal)}" placeholder="First revenue: 10 paying subscribers"></label>
    ${isNew ? '<p class="hint">You get a starter roadmap and board. In the first phase, ask the AI to tailor the roadmap to your idea.</p>' : ''}
    <div class="m-actions"><span class="sp"></span><button class="b3 sm" data-close>Cancel</button><button class="b3 sm blue" id="nS">${isNew ? 'Create' : 'Save'}</button></div>`);
  const doSave = () => {
    const name = $('#nN', m).value.trim(); if (!name) { $('#nN', m).focus(); return; }
    const idea = $('#nI', m).value.trim(), goal = $('#nG', m).value.trim();
    if (isNew) { const np = makeProject({ name, idea, goal }); S.projects.push(np); save(); switchProject(np.id); closeHome(); closeRoadmap(); m.close(); openSheet(); setTimeout(() => fitAll(false), 60); return; }
    const real = S.projects.find(x => x.id === p.id); real.name = name; real.idea = idea; real.goal = goal; real.updatedAt = Date.now();
    save(); renderBar(); renderHome(); if ($('#roadmap').classList.contains('on')) renderRoadmap(); m.close();
  };
  $('#nS', m).onclick = doSave; saveKey(m, doSave); setTimeout(() => focusEnd($('#nN', m)), 60);
}
const newProject = () => editProject(null, true);
function projectMarkdown(p) {
  const st = p.phases.filter(x => x.kind === 'step'); const n = f => { const i = st.indexOf(f); return i >= 0 ? `${i + 1}. ` : ''; };
  return `# ${p.name}\n\n${p.idea ? `**Idea:** ${p.idea}\n\n` : ''}${p.goal ? `**Goal:** ${p.goal}\n\n` : ''}## Roadmap\n${p.phases.map(f => `- [${f.done ? 'x' : ' '}] ${n(f)}${f.title}: ${f.desc}${(f.tasks || []).length ? '\n' + f.tasks.map(t => `    - [${t.done ? 'x' : ' '}] ${t.text} (${t.who === 'ai' ? 'AI' : 'you'})`).join('\n') : ''}`).join('\n')}\n\n# Board\n${boardText(p, false)}\n`;
}
