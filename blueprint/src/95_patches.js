
/* =========================================================
   ONE-TIME DATA UPDATES (window.BLUEPRINT_PATCHES from seed.js)
   Each patch runs once per matching project; the marker lives in project.patches so it syncs.
   ========================================================= */
const PATCH_API = {
  section(title, color, rect) { return findSection(title) || makeSection(title, color || 'green', rect); },
  find(prefix) { const p = P(); const t = String(prefix).toLowerCase(); return p.items.find(i => String(i.text || i.title || '').toLowerCase().startsWith(t)) || null; },
  edit(it, ch) { if (it) Object.assign(it, ch); return it; },
  grow(s, it) { if (s && it) growToFit(s, it); },
  note(sec, color, text) { const s = this.section(sec); const dup = P().items.find(i => i.type === 'sticky' && i.text === text); return dup || addNote(s, text, color); },
  doc(sec, title, body, extra = {}) {
    const s = this.section(sec); const ex = P().items.find(i => i.type === 'doc' && i.title === title); if (ex) return ex;
    const h = extra.h || clamp(150 + String(body).split('\n').length * 30, 260, 1100); const r = findSlot(s, 600, h);
    const it = { id: uid(), type: 'doc', title, body, ...r, sec: s.id }; delete extra.h; Object.assign(it, extra); P().items.push(it); growToFit(s, it); return it;
  },
  move(it, s) { if (!it || !s || it.sec === s.id) return; const r = findSlot(s, it.w, it.h); Object.assign(it, { x: r.x, y: r.y, sec: s.id }); },
  edge(a, b, label) { if (a && b) addEdge(a.id, b.id, label); },
  task(phaseTitle, text, who) { const f = P().phases.find(x => x.title === phaseTitle); if (f && !f.tasks.some(t => t.text === text)) f.tasks.push({ id: uid(), text, done: false, who: who === 'ai' ? 'ai' : 'you' }); },
  chat(phaseTitle, text) { const p = P(); const f = p.phases.find(x => x.title === phaseTitle); if (f) (p.chats[f.id] = p.chats[f.id] || []).push({ id: uid(), role: 'ai', text, ts: Date.now() }); },
};
function applyPatches() {
  const list = window.BLUEPRINT_PATCHES || []; const active = S.activeProjectId; const done = [];
  for (const pt of list) for (const p of S.projects) {
    p.patches = p.patches || [];
    if (p.patches.includes(pt.id)) continue;
    let ok = false; try { ok = pt.match(p); } catch (_) {}
    if (!ok) continue;
    const backup = JSON.stringify(p); S.activeProjectId = p.id;
    try { pt.apply(p, PATCH_API); p.patches.push(pt.id); p.updatedAt = Date.now(); done.push(p); }
    catch (e) { console.warn('patch failed', pt.id, e); Object.assign(p, JSON.parse(backup)); }
  }
  S.activeProjectId = active;
  if (done.length) {
    save(); renderCanvas(); renderBar(); if (ui.sheetOpen) renderChat();
    const p = done.find(x => x.id === S.activeProjectId) || done[0];
    const ph = p.phases.find(f => (p.chats[f.id] || []).some(m => m.ts > Date.now() - 60000));
    toast(`Board updated with new research`, { ms: 7000, action: 'See summary', fn: () => { if (p.id !== S.activeProjectId) switchProject(p.id); if (ph) ui.viewPhaseId = ph.id; renderBar(); openSheet(); } });
  }
  return done.length;
}
