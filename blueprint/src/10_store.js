
/* =========================================================
   STORAGE: IndexedDB primary, localStorage mirror, snapshots, undo
   ========================================================= */
const KEY = 'blueprint.v1';
let S;
const ui = { sel: null, selEdge: null, connectFrom: null, sheetOpen: false, viewPhaseId: null, rmEdit: false, busy: false, opSnaps: new Map(), auto: null, abort: null, live: null, attach: [] };

const DB = (() => {
  let dbp = null;
  const open = () => dbp || (dbp = new Promise((res, rej) => {
    if (!window.indexedDB) return rej(new Error('No IndexedDB'));
    const r = indexedDB.open('blueprint', 1);
    r.onupgradeneeded = () => { const d = r.result; if (!d.objectStoreNames.contains('kv')) d.createObjectStore('kv'); if (!d.objectStoreNames.contains('img')) d.createObjectStore('img'); };
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); r.onblocked = () => rej(new Error('IndexedDB blocked'));
  }));
  const tx = async (store, mode, fn) => { const db = await open(); return new Promise((res, rej) => { const t = db.transaction(store, mode); const req = fn(t.objectStore(store)); t.oncomplete = () => res(req ? req.result : undefined); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error); }); };
  return {
    get: (s, k) => tx(s, 'readonly', st => st.get(k)),
    set: (s, k, v) => tx(s, 'readwrite', st => st.put(v, k)),
    del: (s, k) => tx(s, 'readwrite', st => st.delete(k)),
    keys: s => tx(s, 'readonly', st => st.getAllKeys()),
  };
})();
let idbOK = true;

function defaultSettings() {
  return {
    name: 'Mason Ngo', theme: 'auto', provider: 'bridge', searchA: true, searchG: false, tipSeen: false,
    keys: { gemini: '', anthropic: '', openai: '' },
    models: { gemini: 'gemini-flash-latest', anthropic: 'auto', openai: 'meta-llama/llama-3.3-70b-instruct:free' },
    openaiBase: 'https://openrouter.ai/api/v1', usage: { in: 0, out: 0, cacheRead: 0 },
  };
}
const defaultSync = () => ({ enabled: false, owner: '', repo: 'blueprint-data', branch: 'main', path: 'blueprint.json', token: '', lastSync: 0, sha: '', base: {}, status: 'off', error: '', uploaded: {} });

async function load() {
  let a = null, b = null, rawA = null;
  try { rawA = await DB.get('kv', 'state'); } catch (e) { idbOK = false; console.warn('IDB unavailable', e); }
  let rawB = null; try { rawB = localStorage.getItem(KEY); } catch (_) {}
  const parse = s => { if (!s) return null; try { return JSON.parse(s); } catch (_) { return null; } };
  a = parse(rawA); b = parse(rawB);
  if (rawA && !a) { try { await DB.set('kv', 'corrupt.' + Date.now(), rawA); } catch (_) {} toastLater('Saved data was unreadable. A copy was kept.'); }
  const pick = a && b ? ((b.savedAt || 0) > (a.savedAt || 0) ? b : a) : (a || b);
  if (pick && Array.isArray(pick.projects)) { const wasV1 = pick.v !== 2; S = pick; migrate(); if (wasV1 || pick === b) { if (wasV1) await DB.set('kv', 'v1backup', rawB || rawA).catch(() => {}); persist(); } return; }
  const p = makeSeedProject();
  S = { v: 2, activeProjectId: p.id, projects: [p], deleted: {}, settings: defaultSettings(), sync: defaultSync() };
  migrate(); save(true);
}
function makeSeedProject() {
  if (typeof window.BLUEPRINT_SEED === 'function') return window.BLUEPRINT_SEED();
  return makeProject({ name: 'My startup', idea: '', goal: '' });
}
function migrateProject(p) {
  p.items = (p.items || []).filter(i => i && i.id && i.type);
  p.edges = (p.edges || []).filter(e => e && e.id && e.from && e.to);
  p.phases = (p.phases || []).filter(Boolean); p.chats = p.chats || {};
  for (const f of p.phases) { f.tasks = Array.isArray(f.tasks) ? f.tasks : []; f.kind = f.kind || 'step'; }
  if (!p.phases.find(f => f.id === p.currentPhaseId)) p.currentPhaseId = (p.phases.find(f => !f.done) || p.phases[0] || {}).id;
  p.updatedAt = p.updatedAt || Date.now();
  return p;
}
function migrate() {
  const d = defaultSettings();
  S.v = 2;
  S.settings = Object.assign(d, S.settings || {});
  S.settings.keys = Object.assign(defaultSettings().keys, S.settings.keys || {});
  S.settings.models = Object.assign(defaultSettings().models, S.settings.models || {});
  S.settings.usage = Object.assign(defaultSettings().usage, S.settings.usage || {});
  if (!S.settings.autoModelSet) { if (/^claude-(sonnet|haiku)-/.test(S.settings.models.anthropic)) S.settings.models.anthropic = 'auto'; S.settings.autoModelSet = true; }
  if (/haiku/.test(S.settings.models.anthropic)) S.settings.models.anthropic = 'auto';
  if (S.settings.models.gemini === 'gemini-2.5-flash') S.settings.models.gemini = 'gemini-flash-latest';
  S.sync = Object.assign(defaultSync(), S.sync || {});
  S.deleted = S.deleted || {};
  if (!Array.isArray(S.projects) || !S.projects.length) { const p = makeSeedProject(); S.projects = [p]; S.activeProjectId = p.id; }
  S.projects.forEach(migrateProject);
  if (!S.projects.find(p => p.id === S.activeProjectId)) S.activeProjectId = S.projects[0].id;
}
let saveT = null, saving = false, saveAgain = false;
function save(now) {
  clearTimeout(saveT);
  if (now) persist(); else saveT = setTimeout(persist, 300);
  if (typeof scheduleSync === 'function') scheduleSync();
}
async function persist() {
  if (saving) { saveAgain = true; return; }
  saving = true;
  try {
    S.savedAt = Date.now(); const s = JSON.stringify(S);
    if (idbOK) { try { await DB.set('kv', 'state', s); } catch (e) { idbOK = false; console.warn(e); } }
    try { if (s.length < 4.2e6) localStorage.setItem(KEY, s); else localStorage.removeItem(KEY); }
    catch (e) { if (!idbOK) toast('Could not save: storage is full. Export a backup.'); }
  } finally { saving = false; if (saveAgain) { saveAgain = false; persist(); } }
}
function flushSync() { try { S.savedAt = Date.now(); const s = JSON.stringify(S); if (s.length < 4.2e6) localStorage.setItem(KEY, s); } catch (_) {} persist(); }
addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flushSync(); });
addEventListener('pagehide', flushSync);

/* snapshots: automatic safety copies, restorable from Settings */
async function snapshot(reason) {
  if (!idbOK) return;
  try {
    const list = (await DB.get('kv', 'snaps')) || [];
    list.unshift({ ts: Date.now(), reason, data: JSON.stringify({ projects: S.projects, deleted: S.deleted, activeProjectId: S.activeProjectId }) });
    await DB.set('kv', 'snaps', list.slice(0, 15));
  } catch (e) { console.warn('snapshot failed', e); }
}
async function maybeAutoSnapshot() {
  try { const list = (await DB.get('kv', 'snaps')) || []; if (!list.length || Date.now() - list[0].ts > 6 * 3600e3) snapshot('Automatic'); } catch (_) {}
}

const P = () => S.projects.find(p => p.id === S.activeProjectId);
const getItem = id => P().items.find(i => i.id === id);
const sections = () => P().items.filter(i => i.type === 'section');
const kidsOf = sid => P().items.filter(i => i.sec === sid && i.type !== 'section');
const curPhase = () => { const p = P(); return p.phases.find(f => f.id === p.currentPhaseId) || p.phases[0]; };
const viewPhase = () => { const p = P(); return p.phases.find(f => f.id === ui.viewPhaseId) || curPhase(); };
const phaseById = id => P().phases.find(f => f.id === id);
const steps = () => P().phases.filter(f => f.kind === 'step');

/* ---------- undo ---------- */
const undoStack = [], redoStack = [];
const snap = () => { const p = P(); return JSON.stringify({ items: p.items, edges: p.edges, phases: p.phases, currentPhaseId: p.currentPhaseId }); };
function restoreSnap(str) { const o = JSON.parse(str), p = P(); p.items = o.items; p.edges = o.edges || []; p.phases = o.phases; p.currentPhaseId = o.currentPhaseId; p.updatedAt = Date.now(); }
function pushUndo(s) { undoStack.push({ pid: P().id, s: s || snap() }); if (undoStack.length > 100) undoStack.shift(); redoStack.length = 0; updUndo(); }
function undo() { const u = undoStack.pop(); if (!u) return; if (u.pid !== P().id) { undoStack.length = 0; updUndo(); return; } redoStack.push({ pid: u.pid, s: snap() }); restoreSnap(u.s); afterChange(); }
function redo() { const r = redoStack.pop(); if (!r) return; if (r.pid !== P().id) { redoStack.length = 0; updUndo(); return; } undoStack.push({ pid: r.pid, s: snap() }); restoreSnap(r.s); afterChange(); }
function updUndo() { $('#bUndo').disabled = !undoStack.length; $('#bRedo').disabled = !redoStack.length; }
function clearUndo() { undoStack.length = 0; redoStack.length = 0; updUndo(); }
function mutate(fn, { record = true } = {}) { if (record) pushUndo(); fn(P()); P().updatedAt = Date.now(); afterChange(); }
function afterChange() {
  const p = P();
  if (p.edges.length) { const ids = new Set(p.items.map(i => i.id)); p.edges = p.edges.filter(e => ids.has(e.from) && ids.has(e.to)); }
  save(); if (ui.sel && !getItem(ui.sel)) ui.sel = null; if (ui.selEdge && !p.edges.find(e => e.id === ui.selEdge)) ui.selEdge = null;
  renderCanvas(); renderBar(); if ($('#roadmap').classList.contains('on')) renderRoadmap(); if (ui.sheetOpen) { renderPhaseCard(); renderStrip(); } updUndo();
  if ($('#home').classList.contains('on')) renderHome();
}

/* ---------- markdown (tiny, safe) ---------- */
function inline(s) {
  return esc(s)
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>')
    .replace(/(^|[^*\w])\*([^*\n]+)\*(?!\w)/g, '$1<i>$2</i>')
    .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>')
    .replace(/(^|[\s(])(https?:\/\/[^\s<)]+[^\s<).,;:!?'"])/g, '$1<a href="$2" target="_blank" rel="noopener">$2</a>');
}
function md(src) {
  const lines = String(src || '').replace(/\r/g, '').split('\n'); let out = '', list = null, para = [], table = null, code = null;
  const flushP = () => { if (para.length) { out += '<p>' + para.map(inline).join('<br>') + '</p>'; para = []; } };
  const flushL = () => { if (list) { out += `</${list}>`; list = null; } };
  const flushT = () => { if (table) { out += '<div class="tbl"><table>' + table.map((r, i) => '<tr>' + r.map(c => i === 0 ? `<th>${inline(c)}</th>` : `<td>${inline(c)}</td>`).join('') + '</tr>').join('') + '</table></div>'; table = null; } };
  for (const ln of lines) {
    if (code !== null) { if (/^\s*```/.test(ln)) { out += `<pre><code>${esc(code)}</code></pre>`; code = null; } else code += (code ? '\n' : '') + ln; continue; }
    const t = ln.trim(); let m;
    if (/^```/.test(t)) { flushP(); flushL(); flushT(); code = ''; continue; }
    if (/^\|.*\|$/.test(t)) { flushP(); flushL(); if (/^\|[\s:|-]+\|$/.test(t)) continue; (table = table || []).push(t.slice(1, -1).split('|').map(c => c.trim())); continue; } else flushT();
    if (!t) { flushP(); flushL(); continue; }
    if ((m = t.match(/^#{1,6}\s+(.*)/))) { flushP(); flushL(); out += `<h4>${inline(m[1])}</h4>`; continue; }
    if ((m = t.match(/^[-*•]\s+(?:\[( |x)\]\s+)?(.*)/i))) { flushP(); if (list !== 'ul') { flushL(); out += '<ul>'; list = 'ul'; } out += `<li>${m[1] ? (m[1].toLowerCase() === 'x' ? '☑ ' : '☐ ') : ''}${inline(m[2])}</li>`; continue; }
    if ((m = t.match(/^\d+[.)]\s+(.*)/))) { flushP(); if (list !== 'ol') { flushL(); out += '<ol>'; list = 'ol'; } out += `<li>${inline(m[1])}</li>`; continue; }
    flushL(); para.push(t);
  }
  if (code !== null) out += `<pre><code>${esc(code)}</code></pre>`;
  flushP(); flushL(); flushT(); return out;
}
