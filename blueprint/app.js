/* =========================================================
   Blueprint v2: personal startup-building canvas (Buildpad-style)
   Built from src/*.js by build.sh. Edit the src files, not app.js.
   ========================================================= */
(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const uid = () => Math.random().toString(36).slice(2, 10);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const COARSE = matchMedia('(pointer:coarse)').matches;
const STANDALONE = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const IOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const MINZ = 0.08, MAXZ = 3;
const haptic = (ms = 8) => { try { navigator.vibrate && navigator.vibrate(ms); } catch (_) {} };
const sleep = ms => new Promise(r => setTimeout(r, ms));
function hashStr(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36) + s.length.toString(36); }
function ago(ts) { if (!ts) return 'never'; const s = (Date.now() - ts) / 1000; if (s < 45) return 'just now'; if (s < 3600) return Math.round(s / 60) + ' min ago'; if (s < 86400) return Math.round(s / 3600) + ' h ago'; return new Date(ts).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }); }
const fmtK = n => n >= 1000 ? (n / 1000).toFixed(n >= 10000 ? 0 : 1) + 'k' : String(n || 0);
const domainOf = u => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch (_) { return u; } };
const isUrl = s => /^https?:\/\/\S+$/i.test(String(s || '').trim());

/* ---------- icons ---------- */
const IC = {
  plus: '<path d="M12 5v14M5 12h14"/>', x: '<path d="M18 6 6 18M6 6l12 12"/>', check: '<path d="M20 6 9 17l-5-5"/>',
  down: '<path d="m6 9 6 6 6-6"/>', up: '<path d="m18 15-6-6-6 6"/>', left: '<path d="m15 18-6-6 6-6"/>', right: '<path d="m9 18 6-6-6-6"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.8-3.8"/>',
  undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
  redo: '<path d="m15 14 5-5-5-5"/><path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13"/>',
  more: '<circle cx="5" cy="12" r="1.3" fill="currentColor"/><circle cx="12" cy="12" r="1.3" fill="currentColor"/><circle cx="19" cy="12" r="1.3" fill="currentColor"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2.5" fill="currentColor" stroke="none"/><path d="M8 11V7.5a4 4 0 0 1 8 0V11"/>',
  send: '<path d="M12 19V5M5.5 11.5 12 5l6.5 6.5"/>',
  edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
  trash: '<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v5M14 11v5"/>',
  copy: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h8"/>',
  sparkle: '<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9Z"/><path d="M19 16v5M16.5 18.5h5"/>',
  palette: '<path d="M12 3a9 9 0 1 0 0 18c1.4 0 2-1 2-2 0-1.5-1-1.7-1-3 0-1.1.9-2 2-2h2a4 4 0 0 0 4-4c0-4-4-7-9-7Z"/><circle cx="7.5" cy="11" r="1.2" fill="currentColor"/><circle cx="10.5" cy="7" r="1.2" fill="currentColor"/><circle cx="15.5" cy="7.5" r="1.2" fill="currentColor"/>',
  inbox: '<path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.5 5h13L22 12v6a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-6Z"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  fit: '<path d="M8 3H5a2 2 0 0 0-2 2v3M21 8V5a2 2 0 0 0-2-2h-3M3 16v3a2 2 0 0 0 2 2h3M16 21h3a2 2 0 0 0 2-2v-3"/>',
  sliders: '<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/>',
  download: '<path d="M12 3v12M7 10l5 5 5-5M5 21h14"/>', upload: '<path d="M12 16V4M7 9l5-5 5 5M5 21h14"/>',
  doc: '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9Z"/><path d="M14 3v6h6M8 13h8M8 17h5"/>',
  frame: '<rect x="3" y="6" width="18" height="15" rx="2"/><path d="M3 3h8"/>',
  note: '<path d="M4 4h16v11l-5 5H4Z"/><path d="M15 20v-5h5"/>',
  binoculars: '<circle cx="6.5" cy="15.5" r="3.5"/><circle cx="17.5" cy="15.5" r="3.5"/><path d="M10 15.5h4M3.2 14 6 5h4v10.5M20.8 14 18 5h-4v10.5"/>',
  plug: '<path d="M9 2v5M15 2v5M6 7h12v4a6 6 0 0 1-12 0Z"/><path d="M12 17v5"/>',
  target: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3" fill="currentColor"/><path d="M12 1.5v3M12 19.5v3M1.5 12h3M19.5 12h3"/>',
  window: '<rect x="3" y="4" width="18" height="16" rx="2.5"/><path d="M3 9h18"/>',
  chat: '<path d="M14 9a5 5 0 0 0-10 0c0 1 .3 2 .8 2.8L4 14l2.3-.6A5 5 0 0 0 14 9Z"/><path d="M10 15.5a6 6 0 0 0 8.7 2.7L21 19l-.8-2.4A6 6 0 0 0 16 7.2"/>',
  tag: '<path d="M3 12V4a1 1 0 0 1 1-1h8l9 9-9 9Z"/><circle cx="8" cy="8" r="1.6" fill="currentColor"/>',
  code: '<rect x="2.5" y="4" width="19" height="16" rx="2.5"/><path d="m9 9.5-3 2.5 3 2.5M15 9.5l3 2.5-3 2.5M13 8.5l-2 7"/>',
  flask: '<path d="M9 3h6M10 3v6L4.5 18.5A1.7 1.7 0 0 0 6 21h12a1.7 1.7 0 0 0 1.5-2.5L14 9V3"/><path d="M7 15h10"/>',
  card: '<rect x="2" y="5" width="20" height="14" rx="2.5"/><path d="M2 10h20M6 15h3M12 15h3"/>',
  rocket: '<path d="M5 15c-1.5 1.5-2 5-2 5s3.5-.5 5-2"/><path d="M9 15l-3-3c1.5-5 5.5-9 13-9 0 7.5-4 11.5-9 13Z"/><circle cx="14.5" cy="9.5" r="1.6"/>',
  checklist: '<rect x="4" y="3" width="16" height="18" rx="2.5"/><path d="m7.5 9 1.5 1.5L12 8M14 9.5h3M7.5 15l1.5 1.5L12 14M14 15.5h3"/>',
  star: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9Z"/>',
  clip: '<rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/>',
  ext: '<path d="M14 3h7v7M21 3l-9 9M19 14v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h5"/>',
  bulb: '<path d="M9 18h6M10 22h4M12 2a7 7 0 0 0-4 12.7V16h8v-1.3A7 7 0 0 0 12 2Z"/>',
  users: '<circle cx="9" cy="8" r="4"/><path d="M2 21a7 7 0 0 1 14 0M16 3.5a4 4 0 0 1 0 9M22 21a7 7 0 0 0-5-6.7"/>',
  mega: '<path d="M3 10v4a1 1 0 0 0 1 1h3l7 5V4L7 9H4a1 1 0 0 0-1 1Z"/><path d="M18 9a4 4 0 0 1 0 6"/>',
  home: '<path d="M3 11 12 4l9 7M5 10v10h14V10"/>',
  map: '<path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2Z"/><path d="M9 4v14M15 6v14"/>',
  keyboard: '<rect x="2" y="6" width="20" height="13" rx="2"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 15h10"/>',
  md: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M6 15V9l3 3 3-3v6M17 9v6M15 13l2 2 2-2"/>',
  image: '<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="9" cy="9" r="2"/><path d="m21 15-4.5-4.5L5 21"/>',
  link: '<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
  arrow: '<path d="M5 19 19 5M9 5h10v10"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
  stop: '<rect x="6.5" y="6.5" width="11" height="11" rx="2" fill="currentColor" stroke="none"/>',
  camera: '<path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1Z"/><circle cx="12" cy="13.5" r="3.5"/>',
  bolt: '<path d="M13 2 4 14h7l-1 8 9-12h-7Z"/>',
  share: '<path d="M12 3v13M7 8l5-5 5 5"/><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/>',
  cloud: '<path d="M7 18a5 5 0 1 1 1-9.9A6 6 0 0 1 19.5 10 4 4 0 0 1 18 18Z"/>',
  refresh: '<path d="M21 12a9 9 0 0 1-15.5 6.2L3 16M3 12a9 9 0 0 1 15.5-6.2L21 8"/><path d="M21 3v5h-5M3 21v-5h5"/>',
  history: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5M12 7v5l3 2"/>',
  attach: '<path d="m21 11-8.5 8.5a5 5 0 0 1-7-7L14 4a3.3 3.3 0 0 1 4.7 4.7l-8.5 8.5a1.7 1.7 0 0 1-2.4-2.4L15.5 7"/>',
  flip: '<path d="M4 8h14l-3-3M20 16H6l3 3"/>',
  gift: '<rect x="3" y="8" width="18" height="13" rx="2"/><path d="M12 8v13M3 12.5h18M12 8S10.5 3.5 8 4s-1 4 4 4Zm0 0s1.5-4.5 4-4 1 4-4 4Z"/>',
  play: '<path d="M7 4v16l13-8Z" fill="currentColor" stroke="none"/>',
  eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
  key: '<circle cx="8" cy="15" r="4"/><path d="m10.8 12.2 9.2-9.2M17 6l3 3M15 8l2 2"/>',
};
const icon = (n, s = 20, w = 2) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[n] || IC.star}</svg>`;
const PHASE_ICONS = ['plus', 'checklist', 'binoculars', 'plug', 'target', 'window', 'chat', 'tag', 'code', 'flask', 'card', 'rocket', 'bulb', 'users', 'mega', 'map', 'star'];
function phaseIcon(ph) {
  if (ph.icon && IC[ph.icon]) return ph.icon;
  const t = (ph.title || '').toLowerCase();
  const R = [[/roadmap|next phase|plan next/, 'plus'], [/access|api|integrat|feasib/, 'plug'], [/compet|research|market scan|landscape/, 'binoculars'], [/wedge|scope|position|angle/, 'target'],
    [/landing|waitlist|website|page/, 'window'], [/conversation|interview|talk|call/, 'chat'], [/pric/, 'tag'], [/payment|checkout|billing|stripe/, 'card'],
    [/build|mvp|prototype|code/, 'code'], [/beta|test|pilot/, 'flask'], [/subscriber|launch|first \d+|customer|revenue|sales/, 'rocket'], [/workflow|process|problem|deep dive/, 'checklist'], [/market|content|social|ads/, 'mega']];
  for (const [re, n] of R) if (re.test(t)) return n;
  return 'star';
}

/* ---------- colors ---------- */
const NOTE_COLORS = [['yellow', 'Fact'], ['blue', 'Insight'], ['orange', 'Risk'], ['purple', 'Question'], ['green', 'Idea'], ['pink', 'Other'], ['white', 'Plain']];
const SEC_COLORS = [['blue', 'Blue'], ['green', 'Green'], ['orange', 'Orange'], ['purple', 'Purple'], ['pink', 'Pink'], ['grey', 'Grey']];
const NOTE_LABEL = Object.fromEntries(NOTE_COLORS);
const CSSV = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();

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

/* =========================================================
   CANVAS
   ========================================================= */
const vp = $('#vp'), world = $('#world'), secLayer = $('#secLayer'), itemLayer = $('#itemLayer'), edgeG = $('#edges');
let view = { x: 40, y: 80, z: 0.5 };
const els = new Map();
const fitCache = new Map();
let viewSaveT;
function applyView() {
  world.style.transform = `translate(${view.x}px,${view.y}px) scale(${view.z})`;
  document.documentElement.style.setProperty('--iz', (1 / view.z).toFixed(4));
  let g = 24 * view.z; while (g < 14) g *= 2;
  vp.style.backgroundSize = `${g}px ${g}px`;
  vp.style.backgroundPosition = `${view.x}px ${view.y}px`;
  $('#zLabel').textContent = Math.round(view.z * 100) + '%';
  positionToolbar();
  clearTimeout(viewSaveT); viewSaveT = setTimeout(() => { P().view = { ...view }; persistSoon(); }, 500);
}
let pvT; function persistSoon() { clearTimeout(pvT); pvT = setTimeout(persist, 800); } // view changes: save locally, never trigger sync
const vpRect = () => vp.getBoundingClientRect();
function toWorld(cx, cy) { const r = vpRect(); return { x: (cx - r.left - view.x) / view.z, y: (cy - r.top - view.y) / view.z }; }
function zoomAt(cx, cy, z) { const r = vpRect(); z = clamp(z, MINZ, MAXZ); const wx = (cx - r.left - view.x) / view.z, wy = (cy - r.top - view.y) / view.z; view.z = z; view.x = cx - r.left - wx * z; view.y = cy - r.top - wy * z; applyView(); }
function visibleArea() {
  const r = vpRect(); const top = 64;
  const wide = innerWidth >= 900;
  const bottom = (ui.sheetOpen && wide) ? 0 : (parseFloat(CSSV('--barH')) || 76) + 16;
  const right = (ui.sheetOpen && wide) ? 470 : 0;
  return { x: 0, y: top, w: r.width - right, h: r.height - top - bottom };
}
function bbox(list) {
  if (!list.length) return null; let x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity;
  for (const i of list) { const t = i.type === 'section' ? 60 : 0; x1 = Math.min(x1, i.x); y1 = Math.min(y1, i.y - t); x2 = Math.max(x2, i.x + i.w); y2 = Math.max(y2, i.y + i.h); }
  return { x: x1, y: y1, w: x2 - x1, h: y2 - y1 };
}
function fitRect(b, { pad = 30, maxZ = 1.2, animate = true, top = false } = {}) {
  if (!b) return; const a = visibleArea();
  const z = clamp(Math.min((a.w - pad * 2) / b.w, (a.h - pad * 2) / b.h), MINZ, maxZ);
  const target = { z, x: a.x + (a.w - b.w * z) / 2 - b.x * z, y: (top ? a.y + pad : a.y + (a.h - b.h * z) / 2) - b.y * z };
  animateView(target, animate ? 420 : 0);
}
function fitAll(animate = true) { fitRect(bbox(P().items), { animate }); }
let animRaf;
function animateView(t, ms) {
  cancelAnimationFrame(animRaf);
  if (!ms || matchMedia('(prefers-reduced-motion: reduce)').matches) { view = { ...t }; applyView(); return; }
  const s = { ...view }, t0 = performance.now();
  const step = now => { const k = Math.min(1, (now - t0) / ms), e = 1 - Math.pow(1 - k, 3);
    view.x = s.x + (t.x - s.x) * e; view.y = s.y + (t.y - s.y) * e; view.z = s.z + (t.z - s.z) * e; applyView();
    if (k < 1) animRaf = requestAnimationFrame(step); };
  animRaf = requestAnimationFrame(step);
}
function focusItems(ids) {
  const list = ids.map(getItem).filter(Boolean); if (!list.length) return;
  const b = bbox(list); const pad = 60;
  fitRect({ x: b.x - pad, y: b.y - pad, w: b.w + pad * 2, h: b.h + pad * 2 }, { maxZ: 1 });
  setTimeout(() => list.forEach(i => flashEl(i.id)), 380);
}
function flashEl(id) { const el = els.get(id); if (el) { el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash'); setTimeout(() => el.classList.remove('flash'), 1200); } }

/* ---------- image blobs ---------- */
const imgURLs = new Map(), imgLoading = new Set();
function imgURL(id) {
  if (!id) return null;
  if (imgURLs.has(id)) return imgURLs.get(id);
  if (!imgLoading.has(id)) {
    imgLoading.add(id);
    loadImgBlob(id).then(b => { if (b) { imgURLs.set(id, URL.createObjectURL(b)); refreshImg(id); } }).finally(() => imgLoading.delete(id));
  }
  return null;
}
async function loadImgBlob(id) {
  let b = null; try { b = await DB.get('img', id); } catch (_) {}
  if (!b && typeof pullImage === 'function') b = await pullImage(id).catch(() => null);
  return b || null;
}
function refreshImg(id) { for (const it of P().items) if (it.imgId === id) { const el = els.get(it.id); if (el) { el._h = null; updateEl(el, it); } } if (ui.sheetOpen) $$(`img[data-img="${id}"]`).forEach(im => im.src = imgURLs.get(id)); }
async function compressImage(file, max = 1600, q = 0.82) {
  let bmp, w, h;
  try { bmp = await createImageBitmap(file); w = bmp.width; h = bmp.height; }
  catch (_) { const u = URL.createObjectURL(file); bmp = await new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = u; }); w = bmp.naturalWidth; h = bmp.naturalHeight; }
  const k = Math.min(1, max / Math.max(w, h)); const cw = Math.round(w * k), ch = Math.round(h * k);
  const c = document.createElement('canvas'); c.width = cw; c.height = ch; c.getContext('2d').drawImage(bmp, 0, 0, cw, ch);
  const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', q));
  return { blob, w: cw, h: ch };
}
async function storeImage(file) {
  const { blob, w, h } = await compressImage(file);
  const id = 'im' + uid();
  try { await DB.set('img', id, blob); } catch (e) { toast('Could not store the photo on this device.'); throw e; }
  imgURLs.set(id, URL.createObjectURL(blob));
  return { id, w, h };
}
async function addImageFromFile(file, at, secId) {
  try {
    const { id, w, h } = await storeImage(file);
    const W = 420, H = Math.round(W * h / w);
    const c = at || toWorld(innerWidth / 2, innerHeight / 2 - 40);
    let it;
    mutate(p => {
      const s = secId ? getItem(secId) : null;
      const r = s ? findSlot(s, W, H) : { x: c.x - W / 2, y: c.y - H / 2, w: W, h: H };
      it = { id: uid(), type: 'image', imgId: id, caption: '', ...r, sec: s ? s.id : null }; p.items.push(it); if (!s) reassign(it); else growToFit(s, it);
    });
    select(it.id); flashEl(it.id); haptic();
    return it;
  } catch (e) { console.warn(e); toast('That photo could not be added.'); }
}
function addLinkItem(url, at, title) {
  const c = at || toWorld(innerWidth / 2, innerHeight / 2 - 40); let it;
  mutate(p => { it = { id: uid(), type: 'link', url, title: title || domainOf(url), x: c.x - 160, y: c.y - 55, w: 320, h: 110, sec: null }; p.items.push(it); reassign(it); });
  select(it.id); flashEl(it.id);
}

/* ---------- element rendering ---------- */
function createEl(it) {
  const el = document.createElement('div'); el.dataset.id = it.id; el._type = it.type;
  const rz = '<div class="rz" data-h="resize"></div>';
  if (it.type === 'section') el.innerHTML = '<div class="sec-title" data-h="title"></div>' + rz;
  else if (it.type === 'sticky') el.innerHTML = '<div class="st-in"></div>' + rz;
  else if (it.type === 'image') el.innerHTML = '<div class="imgw"></div>' + rz;
  else if (it.type === 'link') el.innerHTML = '<img class="fav" alt=""><div class="lkm"><div class="lk-t"></div><div class="lk-d"></div></div>' + rz;
  else if (it.type === 'page') el.innerHTML = '<div class="pg-h"><span class="tagp">PAGE</span><span class="pgt"></span></div><div class="pg-f"><iframe sandbox tabindex="-1" loading="lazy" referrerpolicy="no-referrer"></iframe></div>' + rz;
  else el.innerHTML = '<div class="dhw"></div><div class="dh"></div><div class="md"></div>' + rz;
  return el;
}
function contentKey(it) {
  switch (it.type) {
    case 'sticky': return it.text;
    case 'doc': return (it.deliverable ? 'D' : '') + it.title + '\u0001' + it.body;
    case 'image': return it.imgId + '\u0001' + (it.caption || '') + '\u0001' + (imgURLs.has(it.imgId) ? 1 : 0);
    case 'link': return it.url + '\u0001' + it.title;
    case 'page': return it.title + '\u0001' + hashStr(it.html || '');
    default: return it.title;
  }
}
function updateEl(el, it) {
  const color = (it.type === 'sticky' || it.type === 'section') ? ' c-' + (it.color || 'yellow') : '';
  el.className = `it ${it.type}${color}${ui.sel === it.id ? ' sel' : ''}${ui.connectFrom === it.id ? ' connecting' : ''}`;
  el.style.left = it.x + 'px'; el.style.top = it.y + 'px'; el.style.width = it.w + 'px'; el.style.height = it.h + 'px';
  const h = contentKey(it);
  const dirty = el._h !== h || el._w !== it.w || el._hh !== it.h;
  if (!dirty) return;
  const textChanged = el._h !== h;
  if (textChanged) {
    if (it.type === 'section') el.firstChild.textContent = it.title || 'Untitled';
    else if (it.type === 'sticky') el.firstChild.innerHTML = inline(it.text || '').replace(/\n/g, '<br>');
    else if (it.type === 'image') { const u = imgURL(it.imgId); el.firstChild.innerHTML = (u ? `<img src="${u}" alt="">` : `<div class="ph">${icon('image', 40, 1.6)}</div>`) + (it.caption ? `<div class="cap">${esc(it.caption)}</div>` : ''); }
    else if (it.type === 'link') { el.querySelector('.fav').src = `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domainOf(it.url))}&sz=64`; el.querySelector('.lk-t').textContent = it.title || domainOf(it.url); el.querySelector('.lk-d').textContent = domainOf(it.url); }
    else if (it.type === 'page') { el.querySelector('.pgt').textContent = it.title || 'Page'; const f = el.querySelector('iframe'); if (f._h !== hashStr(it.html || '')) { f._h = hashStr(it.html || ''); f.srcdoc = it.html || '<p style="font:16px sans-serif;padding:20px">Empty page</p>'; } }
    else { el.children[0].innerHTML = it.deliverable ? '<span class="dtag">DELIVERABLE</span>' : ''; el.children[1].textContent = it.title || 'Untitled'; el.children[2].innerHTML = md(it.body); }
  }
  el._h = h; el._w = it.w; el._hh = it.h;
  if (it.type === 'sticky') fitText(el, it);
  if (it.type === 'page') { const f = el.querySelector('iframe'); const k = (it.w - 3) / 1280; f.style.width = '1280px'; f.style.height = Math.ceil((it.h - 56) / k) + 'px'; f.style.transform = `scale(${k})`; }
}
function fitText(el, it) {
  const pad = Math.max(8, Math.min(it.w, it.h) * 0.1);
  el.style.padding = pad + 'px';
  const inner = el.firstChild; inner.classList.remove('brk'); const key = (it.text || '') + '|' + Math.round(it.w) + '|' + Math.round(it.h);
  if (fitCache.has(key)) { const c = fitCache.get(key); inner.style.fontSize = c.fs + 'px'; inner.classList.toggle('brk', c.brk); return; }
  if (!el.isConnected) return;
  const availH = it.h - pad * 2, availW = it.w - pad * 2;
  let lo = 6, hi = Math.max(7, Math.min(30, it.h / 5.4, it.w / 5.4));
  inner.style.fontSize = hi + 'px';
  if (inner.offsetHeight <= availH && inner.scrollWidth <= availW + 1) lo = hi;
  else for (let k = 0; k < 8; k++) { const mid = (lo + hi) / 2; inner.style.fontSize = mid + 'px'; if (inner.offsetHeight <= availH && inner.scrollWidth <= availW + 1) lo = mid; else hi = mid; }
  lo = Math.floor(lo * 2) / 2; inner.style.fontSize = lo + 'px';
  const brk = inner.scrollWidth > availW + 1; inner.classList.toggle('brk', brk);
  if (fitCache.size > 4000) fitCache.clear();
  fitCache.set(key, { fs: lo, brk });
}
function renderCanvas() {
  const p = P(); const seen = new Set(); const secs = [], others = [];
  for (const it of p.items) {
    let el = els.get(it.id);
    if (!el || el._type !== it.type) { el && el.remove(); el = createEl(it); els.set(it.id, el); }
    (it.type === 'section' ? secs : others).push(el); seen.add(it.id);
  }
  for (const [id, el] of els) if (!seen.has(id)) { el.remove(); els.delete(id); }
  order(secLayer, secs); order(itemLayer, others);
  for (const it of p.items) updateEl(els.get(it.id), it);
  renderEdges();
  $('#emptyHint').classList.toggle('hide', p.items.length > 0);
  positionToolbar();
}
function order(layer, list) { list.forEach((el, i) => { if (layer.children[i] !== el) layer.insertBefore(el, layer.children[i] || null); }); }

/* ---------- edges (arrows) ---------- */
function exitPoint(r, tx, ty, pad = 10) {
  const cx = r.x + r.w / 2, cy = r.y + r.h / 2, dx = tx - cx, dy = ty - cy;
  if (!dx && !dy) return { x: cx, y: cy };
  const sx = dx ? (r.w / 2 + pad) / Math.abs(dx) : Infinity, sy = dy ? (r.h / 2 + pad) / Math.abs(dy) : Infinity;
  const t = Math.min(sx, sy, 1); return { x: cx + dx * t, y: cy + dy * t };
}
function edgeGeom(e) {
  const a = getItem(e.from), b = getItem(e.to); if (!a || !b) return null;
  const ac = { x: a.x + a.w / 2, y: a.y + a.h / 2 }, bc = { x: b.x + b.w / 2, y: b.y + b.h / 2 };
  const p1 = exitPoint(a, bc.x, bc.y), p2 = exitPoint(b, ac.x, ac.y);
  return { p1, p2, mid: { x: (p1.x + p2.x) / 2, y: (p1.y + p2.y) / 2 } };
}
function renderEdges() {
  const p = P(); let h = '';
  for (const e of p.edges) {
    const g = edgeGeom(e); if (!g) continue; const sel = ui.selEdge === e.id;
    const d = `M${g.p1.x.toFixed(1)} ${g.p1.y.toFixed(1)}L${g.p2.x.toFixed(1)} ${g.p2.y.toFixed(1)}`;
    h += `<g class="edge${sel ? ' sel' : ''}" data-edge="${e.id}"><path class="hit" d="${d}"/><path class="ln" d="${d}" marker-end="url(#${sel ? 'arrSel' : 'arr'})"/>${e.label ? `<text x="${g.mid.x}" y="${g.mid.y - 10}" text-anchor="middle">${esc(e.label)}</text>` : ''}</g>`;
  }
  edgeG.innerHTML = h;
}
function addEdge(from, to, label) {
  const p = P(); if (from === to || !getItem(from) || !getItem(to)) return null;
  if (p.edges.some(e => (e.from === from && e.to === to))) return null;
  const e = { id: uid(), from, to }; if (label) e.label = String(label).slice(0, 40); p.edges.push(e); return e;
}
function startConnect(id) {
  ui.connectFrom = id; hideToolbar(); renderCanvas();
  toast('Tap the item to connect to', { action: 'Cancel', fn: cancelConnect, ms: 6000 });
}
function cancelConnect() { if (!ui.connectFrom) return; ui.connectFrom = null; renderCanvas(); }

/* ---------- geometry helpers ---------- */
const inside = (px, py, r) => px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h;
const overlap = (a, b, g = 0) => a.x < b.x + b.w + g && a.x + a.w + g > b.x && a.y < b.y + b.h + g && a.y + a.h + g > b.y;
function sectionAt(x, y, exclude) { const s = sections().filter(s => s.id !== exclude && inside(x, y, s)); return s[s.length - 1] || null; }
function reassign(it) {
  if (it.type === 'section') return;
  const s = sectionAt(it.x + it.w / 2, it.y + it.h / 2); it.sec = s ? s.id : null;
  if (s) growToFit(s, it);
}
function growToFit(s, it, pad = 36) {
  const r = it.x + it.w + pad - (s.x + s.w); if (r > 0) s.w += r;
  const b = it.y + it.h + pad - (s.y + s.h); if (b > 0) s.h += b;
}
function findSlot(s, w, h) {
  const pad = 40, gap = 30, kids = kidsOf(s.id);
  const maxX = Math.max(s.w - pad - w, 0);
  for (let y = pad; y < s.h + 3000; y += 20) {
    for (let x = pad; x <= Math.max(pad, maxX); x += 20) {
      const r = { x: s.x + x, y: s.y + y, w, h };
      if (!kids.some(k => overlap(r, k, gap))) { if (y + h + pad > s.h) s.h = y + h + pad; if (x + w + pad > s.w) s.w = x + w + pad; return r; }
    }
  }
  return { x: s.x + pad, y: s.y + s.h, w, h };
}
function newSectionRect(w = 840, h = 400) {
  const b = bbox(P().items); if (!b) return { x: 0, y: 0, w, h };
  return { x: b.x, y: b.y + b.h + 180, w, h };
}
const noteSize = t => { const n = (t || '').length; return n < 50 ? 190 : n < 120 ? 220 : n < 200 ? 250 : 280; };
function makeSection(title, color = 'blue', rect) { const r = rect || newSectionRect(); const s = { id: uid(), type: 'section', title, color, ...r }; P().items.push(s); return s; }
function findSection(title) {
  if (!title) return null; const t = String(title).trim().toLowerCase(); if (!t) return null;
  return sections().find(s => (s.title || '').toLowerCase() === t) || sections().find(s => { const st = (s.title || '').toLowerCase(); return st && (st.startsWith(t) || t.startsWith(st)); });
}
function ensureSection(title, color = 'green') { if (!title) return null; return findSection(title) || makeSection(String(title).slice(0, 60), color); }
function parkingLot() {
  return findSection('Parking lot') || makeSection('Parking lot', 'pink', (() => { const b = bbox(P().items) || { x: 0, y: 0, w: 0, h: 0 }; return { x: b.x + b.w + 140, y: b.y + 60, w: 360, h: 400 }; })());
}
function addNote(secOrNull, text, color = 'yellow', at) {
  const sz = noteSize(text); let r;
  if (at) r = { x: at.x - sz / 2, y: at.y - sz / 2, w: sz, h: sz };
  else if (secOrNull) r = findSlot(secOrNull, sz, sz);
  else { const c = toWorld(innerWidth / 2, innerHeight / 2); r = { x: c.x - sz / 2, y: c.y - sz / 2, w: sz, h: sz }; }
  const it = { id: uid(), type: 'sticky', text, color, ...r, sec: null }; P().items.push(it); reassign(it); return it;
}
function addDoc(sec, title, body, at, extra) {
  const lines = String(body || '').split('\n').length; const h = clamp(150 + lines * 30, 260, 1100), w = 600;
  const r = at ? { x: at.x - w / 2, y: at.y - 120, w, h } : sec ? findSlot(sec, w, h) : (() => { const c = toWorld(innerWidth / 2, innerHeight / 2); return { x: c.x - w / 2, y: c.y - h / 2, w, h }; })();
  const it = { id: uid(), type: 'doc', title, body, ...r, sec: null, ...(extra || {}) }; P().items.push(it); reassign(it); return it;
}
function addPage(sec, title, html) {
  const w = 520, h = 680; const r = sec ? findSlot(sec, w, h) : (() => { const c = toWorld(innerWidth / 2, innerHeight / 2); return { x: c.x - w / 2, y: c.y - h / 2, w, h }; })();
  const it = { id: uid(), type: 'page', title, html, ...r, sec: null }; P().items.push(it); reassign(it); return it;
}
function addLinkIn(sec, url, title) {
  const w = 320, h = 110; const r = sec ? findSlot(sec, w, h) : (() => { const c = toWorld(innerWidth / 2, innerHeight / 2); return { x: c.x - w / 2, y: c.y - h / 2, w, h }; })();
  const it = { id: uid(), type: 'link', url, title: title || domainOf(url), ...r, sec: null }; P().items.push(it); reassign(it); return it;
}
function tidy(s) {
  const kids = kidsOf(s.id).sort((a, b) => (a.y - b.y) || (a.x - b.x)); const pad = 40, gap = 32;
  let x = pad, y = pad, rowH = 0; const maxW = Math.max(s.w, 600);
  for (const k of kids) {
    if (x > pad && x + k.w + pad > maxW) { x = pad; y += rowH + gap; rowH = 0; }
    k.x = s.x + x; k.y = s.y + y; x += k.w + gap; rowH = Math.max(rowH, k.h);
  }
  s.h = Math.max(220, y + rowH + pad);
}

/* ---------- pointer interaction ---------- */
const ptrs = new Map(); let G = null, lpTimer = null, lastTap = { id: null, t: 0, x: 0, y: 0 }, spaceDown = false;
vp.addEventListener('pointerdown', onDown);
vp.addEventListener('pointermove', onMove);
vp.addEventListener('pointerup', onUp);
vp.addEventListener('pointercancel', onUp);
vp.addEventListener('lostpointercapture', e => { if (ptrs.has(e.pointerId)) onUp(e); });
vp.addEventListener('contextmenu', e => e.preventDefault());
function onDown(e) {
  if (e.pointerType === 'mouse' && e.button === 2) return;
  closeMenus();
  try { vp.setPointerCapture(e.pointerId); } catch (_) {}
  ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
  clearTimeout(lpTimer);
  if (ptrs.size === 2) { startPinch(); return; }
  if (ptrs.size > 2) return;
  const base = { sx: e.clientX, sy: e.clientY, moved: false, pid: e.pointerId, ptype: e.pointerType };
  const hEl = e.target.closest('[data-h]'), h = hEl && hEl.dataset.h;
  const el = e.target.closest('.it'); const it = el ? getItem(el.dataset.id) : null;
  const edgeEl = e.target.closest('[data-edge]');
  const forcePan = e.button === 1 || spaceDown;
  if (!it && edgeEl && !forcePan) { G = { ...base, type: 'pan', vx: view.x, vy: view.y, edgeId: edgeEl.dataset.edge }; return; }
  if (it && !forcePan && h === 'resize' && ui.sel === it.id) G = { ...base, type: 'resize', id: it.id, ow: it.w, oh: it.h, snap: snap() };
  else if (it && !forcePan && (it.type !== 'section' || h === 'title')) {
    const group = it.type === 'section' ? [it, ...kidsOf(it.id)] : [it];
    G = { ...base, type: 'drag', id: it.id, group: group.map(g => ({ g, x: g.x, y: g.y })), snap: snap() };
  } else {
    G = { ...base, type: 'pan', vx: view.x, vy: view.y, secId: it ? it.id : null };
    if (e.pointerType !== 'mouse') lpTimer = setTimeout(() => { if (G && G.type === 'pan' && !G.moved && ptrs.size === 1) { G = null; haptic(12); openAddMenu(e.clientX, e.clientY, toWorld(e.clientX, e.clientY)); } }, 520);
  }
}
function onMove(e) {
  if (!ptrs.has(e.pointerId)) return;
  ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (!G) return;
  if (G.type === 'pinch') { doPinch(); return; }
  if (e.pointerId !== G.pid) return;
  const dx = e.clientX - G.sx, dy = e.clientY - G.sy;
  if (!G.moved) {
    if (Math.hypot(dx, dy) < (G.ptype === 'mouse' ? 3 : 8)) return;
    G.moved = true; clearTimeout(lpTimer); hideToolbar();
    if (G.type === 'drag' || G.type === 'resize') {
      pushUndo(G.snap); vp.classList.add('dragging');
      if (G.type === 'drag') { const p = P(); const it = getItem(G.id); if (it.type !== 'section') { p.items.splice(p.items.indexOf(it), 1); p.items.push(it); renderCanvas(); } }
    } else { vp.classList.add('panning'); vp.classList.add('moving'); }
  }
  if (G.type === 'pan') { view.x = G.vx + dx; view.y = G.vy + dy; applyView(); }
  else if (G.type === 'drag') {
    for (const o of G.group) { o.g.x = Math.round(o.x + dx / view.z); o.g.y = Math.round(o.y + dy / view.z); const el = els.get(o.g.id); if (el) { el.style.left = o.g.x + 'px'; el.style.top = o.g.y + 'px'; } }
    if (P().edges.length) renderEdges();
  } else if (G.type === 'resize') {
    const it = getItem(G.id); const min = it.type === 'section' ? 200 : (it.type === 'doc' || it.type === 'page') ? 220 : it.type === 'link' ? 180 : 70;
    it.w = Math.round(Math.max(min, G.ow + dx / view.z)); it.h = Math.round(Math.max(it.type === 'link' ? 70 : min * (it.type === 'section' ? .5 : 1), G.oh + dy / view.z));
    if (it.type === 'image') it.h = Math.round(it.w * G.oh / G.ow);
    if (it.type === 'sticky' && (e.shiftKey || G.ow === G.oh)) { const m = Math.max(it.w, it.h); if (e.shiftKey || Math.abs(it.w - it.h) < 24) it.w = it.h = m; }
    updateEl(els.get(it.id), it); if (P().edges.length) renderEdges();
  }
}
function onUp(e) {
  if (!ptrs.has(e.pointerId)) return;
  ptrs.delete(e.pointerId);
  vp.classList.remove('panning'); if (!ptrs.size) vp.classList.remove('moving');
  if (!G) return;
  if (G.type === 'pinch') {
    if (ptrs.size === 1) { const [pid, pt] = [...ptrs][0]; G = { type: 'pan', sx: pt.x, sy: pt.y, vx: view.x, vy: view.y, moved: true, pid }; } else G = null;
    return;
  }
  if (e.pointerId !== G.pid) return;
  clearTimeout(lpTimer);
  const g = G; G = null; vp.classList.remove('dragging');
  if (e.type === 'pointercancel' || e.type === 'lostpointercapture') { if (g.moved && g.type !== 'pan') finishEdit(g); return; }
  if (g.moved) { if (g.type !== 'pan') finishEdit(g); return; }
  const now = Date.now(); const dbl = now - lastTap.t < 330 && Math.hypot(e.clientX - lastTap.x, e.clientY - lastTap.y) < 30;
  if (g.edgeId) { lastTap = { id: g.edgeId, t: now, x: e.clientX, y: e.clientY }; selectEdge(g.edgeId); if (dbl) editEdgeLabel(g.edgeId); return; }
  if (g.type === 'drag' || g.type === 'resize') {
    const id = g.id;
    if (ui.connectFrom) {
      const from = ui.connectFrom; ui.connectFrom = null;
      if (from !== id && getItem(from) && getItem(id)) { mutate(() => addEdge(from, id)); haptic(); toast('Connected', { action: 'Undo', fn: undo }); }
      else renderCanvas();
      return;
    }
    const wasDbl = dbl && lastTap.id === id; lastTap = { id, t: now, x: e.clientX, y: e.clientY };
    select(id); if (wasDbl) { lastTap.t = 0; openEditor(getItem(id)); }
  } else {
    if (ui.connectFrom) { cancelConnect(); return; }
    const wasDbl = dbl && lastTap.id === '__bg'; lastTap = { id: '__bg', t: now, x: e.clientX, y: e.clientY };
    select(null);
    if (wasDbl) { lastTap.t = 0; const w = toWorld(e.clientX, e.clientY); newNoteAt(w); }
  }
}
function finishEdit(g) {
  const p = P();
  if (g.type === 'drag') {
    const it = getItem(g.id);
    if (it.type === 'section') { for (const k of p.items) if (k.type !== 'section' && !k.sec && overlap(k, it) && inside(k.x + k.w / 2, k.y + k.h / 2, it)) k.sec = it.id; }
    else reassign(it);
  } else if (g.type === 'resize') {
    const it = getItem(g.id);
    if (it.type === 'section') for (const k of p.items) { if (k.type === 'section') continue; const c = inside(k.x + k.w / 2, k.y + k.h / 2, it); if (k.sec === it.id && !c) reassign(k); else if (!k.sec && c) k.sec = it.id; }
    else reassign(it);
  }
  p.updatedAt = Date.now(); save(); renderCanvas(); showToolbarSoon();
}
function startPinch() {
  clearTimeout(lpTimer);
  if (G && G.moved && (G.type === 'drag' || G.type === 'resize')) { vp.classList.remove('dragging'); finishEdit(G); }
  const [a, b] = [...ptrs.values()];
  vp.classList.add('moving');
  G = { type: 'pinch', d0: Math.hypot(a.x - b.x, a.y - b.y) || 1, m0: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, z0: view.z, vx: view.x, vy: view.y };
  hideToolbar();
}
function doPinch() {
  const [a, b] = [...ptrs.values()]; if (!b) return;
  const d = Math.hypot(a.x - b.x, a.y - b.y), m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, r = vpRect();
  const z = clamp(G.z0 * d / G.d0, MINZ, MAXZ);
  const wx = (G.m0.x - r.left - G.vx) / G.z0, wy = (G.m0.y - r.top - G.vy) / G.z0;
  view.z = z; view.x = m.x - r.left - wx * z; view.y = m.y - r.top - wy * z; applyView();
}
vp.addEventListener('wheel', e => {
  e.preventDefault(); closeMenus();
  const k = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? innerHeight : 1;
  if (e.ctrlKey || e.metaKey) zoomAt(e.clientX, e.clientY, view.z * Math.exp(-e.deltaY * k * 0.0105));
  else { view.x -= e.deltaX * k; view.y -= e.deltaY * k; applyView(); }
  hideToolbar(); showToolbarSoon();
}, { passive: false });
let gz0 = 1;
document.addEventListener('gesturestart', e => { e.preventDefault(); gz0 = view.z; });
document.addEventListener('gesturechange', e => { e.preventDefault(); if (!COARSE && e.target.closest && e.target.closest('#vp')) zoomAt(e.clientX, e.clientY, gz0 * e.scale); });
document.addEventListener('gestureend', e => e.preventDefault());
// drop files / links onto the canvas, paste images / links / text
vp.addEventListener('dragover', e => { e.preventDefault(); });
vp.addEventListener('drop', async e => {
  e.preventDefault(); const at = toWorld(e.clientX, e.clientY);
  const files = [...(e.dataTransfer.files || [])].filter(f => f.type.startsWith('image/'));
  if (files.length) { for (const [i, f] of files.entries()) await addImageFromFile(f, { x: at.x + i * 40, y: at.y + i * 40 }); return; }
  const url = (e.dataTransfer.getData('text/uri-list') || e.dataTransfer.getData('text/plain') || '').trim().split('\n')[0];
  if (isUrl(url)) addLinkItem(url, at);
});
addEventListener('paste', async e => {
  if (e.target.closest && e.target.closest('input,textarea,[contenteditable]')) return;
  if (topModal() || $('#roadmap').classList.contains('on') || $('#home').classList.contains('on')) return;
  const files = [...(e.clipboardData.files || [])].filter(f => f.type.startsWith('image/'));
  if (files.length) { e.preventDefault(); for (const f of files) await addImageFromFile(f); return; }
  const t = (e.clipboardData.getData('text/plain') || '').trim(); if (!t) return;
  e.preventDefault();
  if (isUrl(t)) addLinkItem(t);
  else { let it; mutate(() => { const c = toWorld(innerWidth / 2, innerHeight / 2 - 40); it = addNote(null, t.slice(0, 600), 'yellow', c); }); select(it.id); flashEl(it.id); }
});

/* ---------- selection & toolbar ---------- */
function select(id) {
  if (ui.selEdge) { ui.selEdge = null; renderEdges(); }
  if (ui.sel === id) { positionToolbar(); return; }
  const prev = ui.sel && els.get(ui.sel); prev && prev.classList.remove('sel');
  ui.sel = id; const el = id && els.get(id); el && el.classList.add('sel');
  ui.tbColors = false; buildToolbar();
}
function selectEdge(id) {
  const prev = ui.sel && els.get(ui.sel); prev && prev.classList.remove('sel'); ui.sel = null;
  ui.selEdge = id; renderEdges(); buildToolbar();
}
let tbT;
function hideToolbar() { $('#seltb').classList.add('hide'); }
function showToolbarSoon() { clearTimeout(tbT); tbT = setTimeout(positionToolbar, 120); }
function buildToolbar() {
  const tb = $('#seltb'); const it = ui.sel && getItem(ui.sel); const ed = ui.selEdge && P().edges.find(e => e.id === ui.selEdge);
  if (!it && !ed) { tb.classList.add('hide'); tb.innerHTML = ''; return; }
  const B = (act, ic, title) => `<button class="ib" data-a="${act}" title="${title}" aria-label="${title}">${icon(ic, 19)}</button>`;
  const S_ = '<span class="sep"></span>';
  let row = '';
  if (ed) row = B('elabel', 'edit', 'Label') + B('eflip', 'flip', 'Flip direction') + S_ + B('edel', 'trash', 'Delete arrow');
  else if (it.type === 'sticky') row = B('edit', 'edit', 'Edit (Enter)') + B('colors', 'palette', 'Color') + B('ask', 'sparkle', 'Ask AI about this') + B('connect', 'arrow', 'Connect with an arrow') + S_ + B('dup', 'copy', 'Duplicate (Ctrl+D)') + B('park', 'inbox', 'Move to Parking lot') + B('del', 'trash', 'Delete');
  else if (it.type === 'doc') row = B('edit', 'doc', 'Open') + B('ask', 'sparkle', 'Ask AI about this') + B('connect', 'arrow', 'Connect') + B('share', 'share', 'Share') + S_ + B('dup', 'copy', 'Duplicate') + B('del', 'trash', 'Delete');
  else if (it.type === 'image') row = B('edit', 'eye', 'View') + B('ask', 'sparkle', 'Ask AI about this photo') + B('connect', 'arrow', 'Connect') + S_ + B('dup', 'copy', 'Duplicate') + B('del', 'trash', 'Delete');
  else if (it.type === 'link') row = B('open', 'ext', 'Open link') + B('edit', 'edit', 'Edit') + B('connect', 'arrow', 'Connect') + S_ + B('del', 'trash', 'Delete');
  else if (it.type === 'page') row = B('edit', 'eye', 'Open page') + B('ask', 'sparkle', 'Ask AI to revise') + B('connect', 'arrow', 'Connect') + S_ + B('dup', 'copy', 'Duplicate') + B('del', 'trash', 'Delete');
  else row = B('edit', 'edit', 'Rename') + B('colors', 'palette', 'Color') + B('addin', 'plus', 'Add note here') + B('tidy', 'grid', 'Tidy up') + S_ + B('del', 'trash', 'Delete section');
  let colors = '';
  if (ui.tbColors && it) { const list = it.type === 'section' ? SEC_COLORS : NOTE_COLORS; colors = '<div class="row">' + list.map(([c, l]) => `<button class="dotc ${it.color === c ? 'on' : ''}" data-c="${c}" title="${l}" style="background:${CSSV((it.type === 'section' ? '--f-' : '--s-') + c)}"></button>`).join('') + '</div>'; }
  tb.innerHTML = `<div class="row">${row}</div>${colors}`;
  tb.classList.remove('hide'); positionToolbar();
}
function positionToolbar() {
  const tb = $('#seltb'); const it = ui.sel && getItem(ui.sel); const ed = ui.selEdge && P().edges.find(e => e.id === ui.selEdge);
  if ((!it && !ed) || (G && G.moved) || ui.connectFrom) { tb.classList.add('hide'); return; }
  if (!tb.firstChild) { buildToolbar(); return; }
  tb.classList.remove('hide');
  const r = vpRect(); let box;
  if (ed) { const g = edgeGeom(ed); if (!g) return; box = { x: g.mid.x - 1, y: g.mid.y - 30, w: 2, h: 60 }; } else box = it;
  const top = it && it.type === 'section' ? box.y - 60 : box.y;
  let sx = r.left + view.x + (box.x + box.w / 2) * view.z, sy = r.top + view.y + top * view.z - 14;
  const w = tb.offsetWidth, h = tb.offsetHeight;
  const rEdge = innerWidth - (ui.sheetOpen && innerWidth >= 900 ? 470 : 0);
  sx = clamp(sx, w / 2 + 8, rEdge - w / 2 - 8);
  if (sy - h < 60) { sy = r.top + view.y + (box.y + box.h) * view.z + 18 + h; }
  sy = clamp(sy, h + 60, innerHeight - 100);
  tb.style.left = sx + 'px'; tb.style.top = sy + 'px';
}
$('#seltb').addEventListener('click', e => {
  const a = e.target.closest('[data-a]')?.dataset.a;
  if (ui.selEdge) {
    const ed = P().edges.find(x => x.id === ui.selEdge); if (!ed) return;
    if (a === 'edel') { mutate(p => { p.edges = p.edges.filter(x => x.id !== ed.id); }); ui.selEdge = null; hideToolbar(); toast('Arrow deleted', { action: 'Undo', fn: undo }); }
    else if (a === 'eflip') mutate(() => { [ed.from, ed.to] = [ed.to, ed.from]; });
    else if (a === 'elabel') editEdgeLabel(ed.id);
    return;
  }
  const it = ui.sel && getItem(ui.sel); if (!it) return;
  const c = e.target.closest('[data-c]'); if (c) { mutate(() => { it.color = c.dataset.c; }); buildToolbar(); return; }
  if (!a) return;
  if (a === 'edit') openEditor(it);
  else if (a === 'colors') { ui.tbColors = !ui.tbColors; buildToolbar(); }
  else if (a === 'dup') duplicate(it);
  else if (a === 'del') deleteItem(it);
  else if (a === 'connect') startConnect(it.id);
  else if (a === 'open') { if (isUrl(it.url)) window.open(it.url, '_blank', 'noopener'); else toast('Not a web link'); }
  else if (a === 'share') shareText(it.title, `# ${it.title}\n\n${it.body}`);
  else if (a === 'park') { mutate(() => { const pl = parkingLot(); const r = findSlot(pl, it.w, it.h); it.x = r.x; it.y = r.y; it.sec = pl.id; }); toast('Moved to Parking lot', { action: 'Undo', fn: undo }); }
  else if (a === 'ask') askAbout(it);
  else if (a === 'tidy') { mutate(() => tidy(it)); }
  else if (a === 'addin') { const r = findSlot(it, 200, 200); openEditor({ type: 'sticky', draft: true, color: 'yellow', text: '', x: r.x, y: r.y, w: 200, h: 200, sec: it.id }); }
});
function editEdgeLabel(id) {
  const ed = P().edges.find(e => e.id === id); if (!ed) return;
  const m = modal(`${head('Arrow label')}<input class="inp" id="elIn" value="${esc(ed.label || '')}" placeholder="causes, leads to, blocks…" maxlength="40">
    <div class="m-actions"><span class="sp"></span><button class="b3 sm" data-close>Cancel</button><button class="b3 sm blue" id="elS">Save</button></div>`);
  const go = () => { const v = $('#elIn', m).value.trim(); mutate(() => { if (v) ed.label = v; else delete ed.label; }); m.close(); };
  $('#elS', m).onclick = go; m.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); go(); } });
  setTimeout(() => focusEnd($('#elIn', m)), 60);
}
function duplicate(it) {
  let copy; mutate(p => { copy = { ...JSON.parse(JSON.stringify(it)), id: uid(), x: it.x + 30, y: it.y + 30 }; p.items.push(copy); reassign(copy); });
  select(copy.id);
}
async function deleteItem(it) {
  if (!it) return;
  if (it.type === 'section') {
    const n = kidsOf(it.id).length;
    if (n) {
      const choice = await choose(`Delete "${it.title}"?`, `It holds ${n} item${n > 1 ? 's' : ''}.`, [['keep', 'Delete section, keep notes'], ['all', 'Delete section and notes', 'red']]);
      if (!choice) return;
      mutate(p => { if (choice === 'all') p.items = p.items.filter(k => k.sec !== it.id); else p.items.forEach(k => { if (k.sec === it.id) k.sec = null; }); p.items = p.items.filter(k => k.id !== it.id); });
    } else mutate(p => { p.items = p.items.filter(k => k.id !== it.id); });
  } else mutate(p => { p.items = p.items.filter(k => k.id !== it.id); });
  ui.sel = null; hideToolbar(); toast('Deleted', { action: 'Undo', fn: undo });
}

/* ---------- add menu ---------- */
function openAddMenu(cx, cy, atWorld) {
  const at = atWorld || null;
  const sw = c => `<span class="sw" style="background:${CSSV('--s-' + c)}"></span>`;
  menu(cx, cy, [
    [sw('yellow') + 'Note', () => newNoteAt(at, 'yellow')],
    [sw('blue') + 'Insight', () => newNoteAt(at, 'blue')],
    [sw('orange') + 'Risk', () => newNoteAt(at, 'orange')],
    [sw('purple') + 'Question', () => newNoteAt(at, 'purple')],
    '-',
    [icon('camera') + 'Photo', () => pickPhotos(files => files.forEach((f, i) => addImageFromFile(f, at ? { x: at.x + i * 40, y: at.y + i * 40 } : null)))],
    [icon('link') + 'Link', () => newLink(at)],
    [icon('doc') + 'Document', () => newDocAt(at)],
    [icon('frame') + 'Section', () => newSectionAt(at)],
  ]);
}
function newNoteAt(w, color = 'yellow') {
  const at = w || toWorld(innerWidth / 2, innerHeight / 2 - 40);
  openEditor({ type: 'sticky', draft: true, color, text: '', x: at.x - 100, y: at.y - 100, w: 200, h: 200, sec: (sectionAt(at.x, at.y) || {}).id || null });
}
function newDocAt(w) { const at = w || toWorld(innerWidth / 2, innerHeight / 2); openEditor({ type: 'doc', draft: true, title: '', body: '', x: at.x - 300, y: at.y - 200, w: 600, h: 520, sec: (sectionAt(at.x, at.y) || {}).id || null }); }
function newSectionAt(w) { openEditor({ type: 'section', draft: true, title: '', color: 'green', at: w }); }
function newLink(at) { openEditor({ type: 'link', draft: true, url: '', title: '', at }); }
let photoCb = null;
function pickPhotos(cb) { photoCb = cb; const f = $('#fileIn'); f.value = ''; f.click(); }
$('#fileIn').addEventListener('change', e => { const files = [...e.target.files].filter(f => f.type.startsWith('image/') || /\.(heic|heif|jpe?g|png|gif|webp)$/i.test(f.name)); if (files.length && photoCb) photoCb(files); photoCb = null; });

/* =========================================================
   EDITORS / MODALS / VIEWERS
   ========================================================= */
function modal(html, { onClose, cls = '' } = {}) {
  const bd = document.createElement('div'); bd.className = 'mbd';
  bd.innerHTML = `<div class="mcard ${cls}" role="dialog" aria-modal="true">${html}</div>`;
  document.body.appendChild(bd); requestAnimationFrame(() => bd.classList.add('in'));
  let closed = false;
  bd.close = () => { if (closed) return; closed = true; bd.classList.remove('in'); setTimeout(() => bd.remove(), 240); onClose && onClose(); };
  bd.addEventListener('pointerdown', e => { if (e.target === bd) bd.close(); });
  bd.addEventListener('click', e => { if (e.target.closest('[data-close]')) bd.close(); });
  return bd;
}
const topModal = () => $$('.mbd').filter(m => m.classList.contains('in')).pop() || $$('.viewer').pop();
const head = t => `<div class="m-h"><b>${t}</b><button class="ib" data-close title="Close">${icon('x')}</button></div>`;
function colorPicker(list, cur, sec) {
  return `<div class="colors">${list.map(([c, l]) => `<button type="button" class="cbtn ${cur === c ? 'on' : ''}" data-col="${c}"><i style="background:${CSSV((sec ? '--f-' : '--s-') + c)}"></i>${l}</button>`).join('')}</div>`;
}
function wirePicker(root, onPick) { root.addEventListener('click', e => { const b = e.target.closest('[data-col]'); if (!b) return; $$('[data-col]', root).forEach(x => x.classList.toggle('on', x === b)); onPick(b.dataset.col); }); }
function sectionSelect(cur) { return `<select class="inp" id="edSec"><option value="">No section</option>${sections().map(s => `<option value="${s.id}" ${s.id === cur ? 'selected' : ''}>${esc(s.title || 'Untitled')}</option>`).join('')}</select>`; }
function focusEnd(t) { if (!t) return; t.focus({ preventScroll: true }); try { const n = t.value.length; t.setSelectionRange(n, n); } catch (_) {} }
const saveKey = (root, fn) => root.addEventListener('keydown', e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); fn(); } });
function moveToSection(o, secId) {
  if ((o.sec || null) === secId) return;
  const s = secId && getItem(secId);
  if (s) { const r = findSlot(s, o.w, o.h); Object.assign(o, { x: r.x, y: r.y, sec: s.id }); } else o.sec = null;
}

function openEditor(it) {
  if (!it) return;
  if (it.type === 'sticky') return editSticky(it);
  if (it.type === 'doc') return it.draft ? editDoc(it) : readDoc(it);
  if (it.type === 'image') return viewImage(it);
  if (it.type === 'link') return editLink(it);
  if (it.type === 'page') return viewPage(it);
  return editSection(it);
}
function editSticky(it) {
  let color = it.color || 'yellow';
  const m = modal(`${head(it.draft ? 'New note' : 'Edit note')}
    <textarea class="inp" id="edText" rows="5" placeholder="One idea per note. **bold** works.">${esc(it.text)}</textarea>
    <div class="fld" style="margin-top:14px"><span>TYPE</span>${colorPicker(NOTE_COLORS, color)}</div>
    <label class="fld"><span>SECTION</span>${sectionSelect(it.sec)}</label>
    <div class="m-actions">${it.draft ? '' : `<button class="b3 sm red" id="edDel">${icon('trash', 16)}Delete</button>`}<span class="sp"></span><button class="b3 sm" data-close>Cancel</button><button class="b3 sm blue" id="edSave">Save</button></div>`);
  wirePicker(m, c => color = c);
  const doSave = () => {
    const text = $('#edText', m).value.trim(); const secId = $('#edSec', m).value || null;
    if (!text) { m.close(); if (!it.draft) deleteItem(getItem(it.id)); return; }
    let newId = null;
    mutate(p => {
      if (it.draft) {
        const sz = noteSize(text); const s = secId && getItem(secId);
        let r = { x: it.x + (it.w - sz) / 2, y: it.y + (it.h - sz) / 2, w: sz, h: sz };
        if (s && !inside(r.x + sz / 2, r.y + sz / 2, s)) r = findSlot(s, sz, sz);
        const n = { id: uid(), type: 'sticky', text, color, ...r, sec: secId }; p.items.push(n); if (s) growToFit(s, n); else reassign(n); newId = n.id;
      } else { const o = getItem(it.id); o.text = text; o.color = color; moveToSection(o, secId); }
    });
    m.close(); if (newId) { select(newId); flashEl(newId); haptic(); } else buildToolbar();
  };
  $('#edSave', m).onclick = doSave; saveKey(m, doSave);
  $('#edDel', m) && ($('#edDel', m).onclick = () => { m.close(); deleteItem(getItem(it.id)); });
  focusEnd($('#edText', m));
}
function readDoc(it) {
  const m = modal(`${head(esc(it.title || 'Document'))}${it.deliverable ? '<span class="dtag" style="display:inline-block;font-size:12px;font-weight:700;letter-spacing:.06em;background:#ece4fb;color:#6b45c9;border-radius:7px;padding:4px 9px;margin-bottom:10px">DELIVERABLE</span>' : ''}<div class="reader">${md(it.body)}</div>
    <div class="m-actions" style="flex-wrap:wrap"><button class="b3 sm" id="rdAsk">${icon('sparkle', 16)}Ask AI</button><button class="b3 sm" id="rdShare">${icon('share', 16)}Share</button><span class="sp"></span><button class="b3 sm blue" id="rdEdit">${icon('edit', 16)}Edit</button></div>`);
  $('#rdEdit', m).onclick = () => { m.close(); setTimeout(() => editDoc(it), 120); };
  $('#rdAsk', m).onclick = () => { m.close(); askAbout(it); };
  $('#rdShare', m).onclick = () => shareText(it.title, `# ${it.title}\n\n${it.body}`);
}
function editDoc(it) {
  const m = modal(`${head(it.draft ? 'New document' : 'Edit document')}
    <label class="fld"><span>TITLE</span><input class="inp" id="dTitle" value="${esc(it.title)}" placeholder="Competitor overview"></label>
    <label class="fld"><span>CONTENT (### heading, - bullet, **bold**, | tables |)</span><textarea class="inp" id="dBody" rows="12">${esc(it.body)}</textarea></label>
    <label class="fld"><span>SECTION</span>${sectionSelect(it.sec)}</label>
    <div class="m-actions">${it.draft ? '' : `<button class="b3 sm red" id="edDel">${icon('trash', 16)}Delete</button>`}<span class="sp"></span><button class="b3 sm" data-close>Cancel</button><button class="b3 sm blue" id="edSave">Save</button></div>`);
  const doSave = () => {
    const title = $('#dTitle', m).value.trim() || 'Untitled', body = $('#dBody', m).value, secId = $('#edSec', m).value || null;
    let nid;
    mutate(() => {
      if (it.draft) { const s = secId && getItem(secId); const useSlot = s && !inside(it.x + 300, it.y + 200, s); const n = addDoc(useSlot ? s : null, title, body, useSlot ? null : { x: it.x + 300, y: it.y + 120 }); nid = n.id; }
      else { const o = getItem(it.id); o.title = title; o.body = body; moveToSection(o, secId); }
    });
    m.close(); if (nid) select(nid);
  };
  $('#edSave', m).onclick = doSave; saveKey(m, doSave);
  $('#edDel', m) && ($('#edDel', m).onclick = () => { m.close(); deleteItem(getItem(it.id)); });
  setTimeout(() => (it.draft ? $('#dTitle', m) : null)?.focus(), 60);
}
function editSection(it) {
  let color = it.color || 'green';
  const m = modal(`${head(it.draft ? 'New section' : 'Edit section')}
    <label class="fld"><span>TITLE</span><input class="inp" id="sTitle" value="${esc(it.title)}" placeholder="Competition"></label>
    <div class="fld"><span>COLOR</span>${colorPicker(SEC_COLORS, color, true)}</div>
    <div class="m-actions">${it.draft ? '' : `<button class="b3 sm red" id="edDel">${icon('trash', 16)}Delete</button>`}<span class="sp"></span><button class="b3 sm" data-close>Cancel</button><button class="b3 sm blue" id="edSave">Save</button></div>`);
  wirePicker(m, c => color = c);
  const doSave = () => {
    const title = $('#sTitle', m).value.trim() || 'Untitled'; let nid;
    mutate(() => {
      if (it.draft) { const r = it.at ? { x: it.at.x - 420, y: it.at.y - 200, w: 840, h: 400 } : newSectionRect(); if (it.at && sections().some(s => overlap(s, r, 40))) Object.assign(r, newSectionRect()); nid = makeSection(title, color, r).id; }
      else { const o = getItem(it.id); o.title = title; o.color = color; }
    });
    m.close(); if (nid) { select(nid); focusItems([nid]); }
  };
  $('#edSave', m).onclick = doSave; m.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); doSave(); } });
  $('#edDel', m) && ($('#edDel', m).onclick = () => { m.close(); deleteItem(getItem(it.id)); });
  setTimeout(() => focusEnd($('#sTitle', m)), 60);
}
function editLink(it) {
  const m = modal(`${head(it.draft ? 'Add link' : 'Edit link')}
    <label class="fld"><span>URL</span><input class="inp" id="lU" type="url" inputmode="url" value="${esc(it.url)}" placeholder="https://"></label>
    <label class="fld"><span>TITLE</span><input class="inp" id="lT" value="${esc(it.title)}" placeholder="Optional"></label>
    <div class="m-actions">${it.draft ? '' : `<button class="b3 sm" id="lO">${icon('ext', 16)}Open</button><button class="b3 sm red" id="edDel">${icon('trash', 16)}</button>`}<span class="sp"></span><button class="b3 sm" data-close>Cancel</button><button class="b3 sm blue" id="lS">Save</button></div>`);
  const go = () => {
    let u = $('#lU', m).value.trim(); if (!u) { $('#lU', m).focus(); return; } if (!/^https?:\/\//i.test(u)) u = 'https://' + u;
    const t = $('#lT', m).value.trim();
    if (it.draft) { m.close(); addLinkItem(u, it.at, t); return; }
    mutate(() => { const o = getItem(it.id); o.url = u; o.title = t || domainOf(u); }); m.close();
  };
  $('#lS', m).onclick = go; m.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); go(); } });
  $('#lO', m) && ($('#lO', m).onclick = () => isUrl(it.url) && window.open(it.url, '_blank', 'noopener'));
  $('#edDel', m) && ($('#edDel', m).onclick = () => { m.close(); deleteItem(getItem(it.id)); });
  setTimeout(() => focusEnd($('#lU', m)), 60);
}
function viewer(html) {
  const v = document.createElement('div'); v.className = 'viewer'; v.innerHTML = html; document.body.appendChild(v);
  v.close = () => v.remove(); v.addEventListener('click', e => { if (e.target.closest('[data-close]')) v.close(); });
  return v;
}
function viewImage(it) {
  const u = imgURL(it.imgId);
  const v = viewer(`<div class="vh"><button class="ib" data-close title="Close">${icon('x', 24)}</button><b>Photo</b>
    <button class="ib" id="viAsk" title="Ask AI">${icon('sparkle')}</button><button class="ib" id="viShare" title="Share">${icon('share')}</button><button class="ib" id="viDel" title="Delete">${icon('trash')}</button></div>
    <div class="vimg">${u ? `<img src="${u}" alt="">` : 'Loading…'}</div>
    <div class="vf"><input class="inp" id="viCap" value="${esc(it.caption || '')}" placeholder="Add a caption"><button class="b3 sm blue" id="viSave">Save</button></div>`);
  $('#viSave', v).onclick = () => { const c = $('#viCap', v).value.trim(); mutate(() => { getItem(it.id).caption = c; }); v.close(); };
  $('#viAsk', v).onclick = () => { v.close(); askAbout(it); };
  $('#viDel', v).onclick = () => { v.close(); deleteItem(getItem(it.id)); };
  $('#viShare', v).onclick = async () => { const b = await loadImgBlob(it.imgId); if (b) shareFile(new File([b], 'photo.jpg', { type: 'image/jpeg' }), it.caption || 'Photo'); };
}
function viewPage(it) {
  let mode = 'preview';
  const v = viewer(`<div class="vh"><button class="ib" data-close title="Close">${icon('x', 24)}</button><b>${esc(it.title || 'Page')}</b>
    <div class="seg2"><button class="on" data-m="preview">Preview</button><button data-m="code">HTML</button></div></div>
    <iframe sandbox="allow-scripts allow-forms allow-popups" referrerpolicy="no-referrer"></iframe><textarea class="hide" spellcheck="false"></textarea>
    <div class="vf"><button class="b3 sm" id="pvAsk">${icon('sparkle', 16)}Revise with AI</button><button class="b3 sm" id="pvDl">${icon('download', 16)}Download</button><button class="b3 sm" id="pvShare">${icon('share', 16)}Share</button><button class="b3 sm" id="pvCopy">${icon('copy', 16)}Copy</button><span style="flex:1"></span><button class="b3 sm blue hide" id="pvSave">Save HTML</button></div>`);
  const fr = $('iframe', v), ta = $('textarea', v);
  fr.srcdoc = it.html || ''; ta.value = it.html || '';
  $('.seg2', v).addEventListener('click', e => {
    const b = e.target.closest('[data-m]'); if (!b) return; mode = b.dataset.m;
    $$('.seg2 button', v).forEach(x => x.classList.toggle('on', x === b));
    fr.classList.toggle('hide', mode !== 'preview'); ta.classList.toggle('hide', mode !== 'code'); $('#pvSave', v).classList.toggle('hide', mode !== 'code');
    if (mode === 'preview') fr.srcdoc = ta.value;
  });
  $('#pvSave', v).onclick = () => { const h = ta.value; mutate(() => { getItem(it.id).html = h; }); fr.srcdoc = h; toast('Saved'); };
  $('#pvAsk', v).onclick = () => { v.close(); askAbout(it); };
  $('#pvCopy', v).onclick = () => { copyText(ta.value); toast('HTML copied'); };
  const file = () => new File([ta.value], (it.title || 'page').replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '-').toLowerCase() + '.html', { type: 'text/html' });
  $('#pvDl', v).onclick = () => downloadBlob(file(), file().name);
  $('#pvShare', v).onclick = () => shareFile(file(), it.title);
}
function choose(title, msg, opts) {
  return new Promise(res => {
    let done = false;
    const m = modal(`${head(esc(title))}<p class="hint" style="margin:0 0 6px;font-size:15px">${esc(msg)}</p>
      <div class="m-actions" style="flex-wrap:wrap"><span class="sp"></span><button class="b3 sm" data-close>Cancel</button>${opts.map(([v, l, c]) => `<button class="b3 sm ${c || 'blue'}" data-v="${v}">${esc(l)}</button>`).join('')}</div>`,
      { onClose: () => { if (!done) res(null); } });
    m.addEventListener('click', e => { const b = e.target.closest('[data-v]'); if (b) { done = true; res(b.dataset.v); m.close(); } });
  });
}
const confirmBox = async (title, msg, ok = 'Confirm', danger) => (await choose(title, msg, [['ok', ok, danger ? 'red' : 'blue']])) === 'ok';

/* ---------- popover menu ---------- */
function menu(cx, cy, entries) {
  closeMenus();
  const m = document.createElement('div'); m.className = 'menu';
  m.innerHTML = entries.map((e, i) => e === '-' ? '<hr>' : `<button data-i="${i}">${e[0]}${e[2] ? `<span class="k">${e[2]}</span>` : ''}</button>`).join('');
  document.body.appendChild(m);
  const w = m.offsetWidth, h = m.offsetHeight;
  m.style.left = clamp(cx - w / 2, 8, innerWidth - w - 8) + 'px'; m.style.top = clamp(cy, 8, innerHeight - h - 8) + 'px';
  m.addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (!b) return; closeMenus(); entries[+b.dataset.i][1](); });
  setTimeout(() => document.addEventListener('pointerdown', outside, true), 0);
  function outside(e) { if (!m.contains(e.target)) closeMenus(); }
  m._off = () => document.removeEventListener('pointerdown', outside, true);
}
function closeMenus() { $$('.menu').forEach(m => { m._off && m._off(); m.remove(); }); }

/* ---------- toasts, clipboard, share ---------- */
function toast(msg, { action, fn, ms = 3800 } = {}) {
  const t = document.createElement('div'); t.className = 'toast';
  t.innerHTML = `<span>${esc(msg)}</span>${action ? `<button>${esc(action)}</button>` : ''}`;
  $('#toasts').appendChild(t);
  while ($('#toasts').children.length > 3) $('#toasts').firstChild.remove();
  if (action) t.querySelector('button').onclick = () => { fn && fn(); t.remove(); };
  setTimeout(() => { t.style.transition = 'opacity .3s'; t.style.opacity = '0'; setTimeout(() => t.remove(), 320); }, ms);
}
const pendingToasts = []; const toastLater = m => pendingToasts.push(m);
function copyText(s) {
  if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(s).catch(() => legacyCopy(s));
  legacyCopy(s); return Promise.resolve();
}
function legacyCopy(s) { const t = document.createElement('textarea'); t.value = s; t.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(t); t.select(); try { document.execCommand('copy'); } catch (_) {} t.remove(); }
async function shareText(title, text) {
  if (navigator.share) { try { await navigator.share({ title, text }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  await copyText(text); toast('Copied to clipboard');
}
async function shareFile(file, title) {
  if (navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file], title }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  downloadBlob(file, file.name);
}
function downloadBlob(blob, name) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
}

/* =========================================================
   BOTTOM BAR + CHAT SHEET (clean layout: slim phase row, one + button, folded research)
   ========================================================= */
function initials(n) { return (n || 'Me').split(/\s+/).filter(Boolean).map(w => w[0]).slice(0, 2).join('').toUpperCase(); }
function stepNum(ph) { const i = steps().indexOf(ph); return i >= 0 ? i + 1 : null; }
const PROVIDER_LABEL = { bridge: 'Claude app (free, uses your plan)', gemini: 'Gemini API', anthropic: 'Claude API', openai: 'OpenRouter / OpenAI' };
const HAS_MIC = !!(window.SpeechRecognition || window.webkitSpeechRecognition);
function renderBar() {
  const ph = viewPhase(); if (!ph) return;
  $('#avatar').textContent = initials(S.settings.name);
  $('#barTitle').textContent = ph.title;
  const n = stepNum(ph);
  const b = $('#badge'); b.className = 'badge' + (ph.done ? ' done' : '');
  b.innerHTML = `<i>${icon(ph.done ? 'check' : phaseIcon(ph), 26, 2.4)}</i>${n ? `<span>${n}</span>` : ''}`;
  const st = S.sync; const dot = st.enabled ? `<span class="syncdot ${st.status === 'ok' ? 'ok' : st.status === 'busy' ? 'busy' : st.status === 'err' ? 'err' : ''}" title="Sync: ${esc(st.status)}"></span>` : '';
  $('#projChip').innerHTML = `${icon('left', 18)}<span>${esc(P().name)}</span>${dot}`;
}
function openSheet(focus) {
  ui.sheetOpen = true; $('#sheet').classList.add('open'); $('#scrim').classList.add('on'); document.body.classList.add('sheet-open'); setVH();
  renderChat(); if (focus) setTimeout(() => $('#cin').focus(), 340);
}
function closeSheet() { ui.sheetOpen = false; ui.phOpen = false; $('#sheet').classList.remove('open'); $('#scrim').classList.remove('on'); document.body.classList.remove('sheet-open'); $('#cin').blur(); setVH(); }
let swallowBarClick = false;
$('#bar').addEventListener('click', e => {
  if (swallowBarClick) { swallowBarClick = false; return; }
  if (e.target.closest('#avatar')) return openSettings();
  if (e.target.closest('#badge')) return openRoadmap();
  ui.sheetOpen ? closeSheet() : openSheet();
});
$('#scrim').addEventListener('click', closeSheet);
// drag the sheet with a finger: pull down to close, pull up to open
(() => {
  const bar = $('#bar'), sh = $('#sheet'); let d = null;
  bar.addEventListener('pointerdown', e => { if (innerWidth >= 900 || e.target.closest('#avatar,#badge')) return; d = { y0: e.clientY, dy: 0, moved: false, id: e.pointerId }; });
  addEventListener('pointermove', e => {
    if (!d || e.pointerId !== d.id) return; d.dy = e.clientY - d.y0;
    if (!d.moved && Math.abs(d.dy) > 6) { d.moved = true; sh.style.transition = 'none'; }
    if (!d.moved) return;
    if (ui.sheetOpen) sh.style.transform = `translateY(${Math.max(0, d.dy)}px)`;
    else if (d.dy < 0) sh.style.height = `calc(var(--barH) + var(--safeB) + ${-d.dy}px)`;
  });
  const end = e => {
    if (!d || e.pointerId !== d.id) return; const m = d.moved, dy = d.dy; d = null;
    sh.style.transition = ''; sh.style.transform = ''; sh.style.height = '';
    if (!m) return;
    swallowBarClick = true; setTimeout(() => swallowBarClick = false, 350);
    if (ui.sheetOpen && dy > 90) closeSheet(); else if (!ui.sheetOpen && dy < -40) { openSheet(); haptic(); }
    setVH();
  };
  addEventListener('pointerup', end); addEventListener('pointercancel', end);
})();

/* ---------- phase row (slim) + drop-down panel: tasks, autopilot, deliverables ---------- */
const DELIVS = {
  checklist: [['Workflow map', 'doc'], ['Problem statement', 'doc']],
  binoculars: [['Competitor matrix', 'doc'], ['Positioning statement', 'doc']],
  plug: [['Platform access matrix', 'doc'], ['Risk register', 'doc']],
  target: [['One-page MVP spec', 'doc'], ['Wedge statement', 'doc']],
  window: [['Landing page', 'page'], ['Landing page copy', 'doc']],
  chat: [['Interview script', 'doc'], ['Outreach messages', 'doc']],
  tag: [['Pricing table', 'doc'], ['Pricing page', 'page']],
  code: [['Build plan', 'doc'], ['Screens and data model', 'doc']],
  flask: [['Beta test plan', 'doc'], ['Feedback survey', 'doc']],
  card: [['Payments setup checklist', 'doc']],
  rocket: [['Launch plan', 'doc'], ['Outreach messages', 'doc']],
  plus: [['One-page plan', 'doc']],
};
const delivsFor = ph => DELIVS[phaseIcon(ph)] || [['Phase summary', 'doc']];
function renderStrip() {
  const ph = viewPhase(); const tasks = ph.tasks || []; const done = tasks.filter(t => t.done).length;
  const running = ui.auto && ui.auto.ph === ph.id; const pct = tasks.length ? done / tasks.length * 100 : 0;
  const label = running ? `${icon('bolt', 15)}<b>Autopilot running</b>` : ph.done ? `${icon('check', 15, 2.6)}<b>Phase complete</b>` : tasks.length ? `<span class="pbar"><i style="width:${pct}%"></i></span><b>${done}/${tasks.length} tasks</b>` : `${icon('checklist', 15)}<b>Goal & tasks</b>`;
  $('#phrow').innerHTML = `<button class="phrow-main" data-pr="toggle">${label}<span class="phrow-sub">${esc(ph.desc)}</span>${icon(ui.phOpen ? 'up' : 'down', 18)}</button>${running ? `<button class="phrow-stop" data-pr="stop">Stop</button>` : ''}`;
  $('#phrow').classList.toggle('running', !!running);
  $('#phpanel').classList.toggle('hide', !ui.phOpen);
  if (ui.phOpen) renderPhaseCard();
}
function renderPhaseCard() {
  const ph = viewPhase(), card = $('#phpanel'); if (!card || !ui.phOpen) return;
  const n = stepNum(ph); const tasks = ph.tasks || []; const aiLeft = tasks.filter(t => !t.done && t.who === 'ai').length;
  card.innerHTML = `<div class="phk">${ph.done ? 'COMPLETED' : (n ? `PHASE ${n} OF ${steps().length}` : ph.kind === 'setup' ? 'GETTING STARTED' : 'NEXT CHAPTER')}</div>
    <div class="phd">${esc(ph.desc)}</div>
    <div class="tasks-h"><span>TASKS</span><button class="lnk" data-pc="plan">${tasks.length ? 'Re-plan with AI' : 'Plan with AI'}</button></div>
    ${tasks.map(t => `<div class="t ${t.done ? 'done' : ''}" data-task="${t.id}"><button class="ck ${t.done ? 'on' : ''}" data-pc="tog" aria-label="Toggle task">${t.done ? icon('check', 15, 3) : ''}</button><div class="tx">${inline(t.text)}</div><button class="who ${t.who === 'ai' ? 'ai' : ''}" data-pc="who" title="Who does it">${t.who === 'ai' ? 'AI' : 'YOU'}</button><button class="tdel" data-pc="tdel" aria-label="Delete task">${icon('x', 15)}</button></div>`).join('')}
    <div class="addt"><input id="newTask" placeholder="Add a task" enterkeyhint="done"><button class="b3 sm" data-pc="add">Add</button></div>
    <div class="phbtns"><button class="b3 sm" data-pc="auto">${icon('bolt', 16)}Autopilot${aiLeft ? ` (${aiLeft})` : ''}</button>${ph.done ? `<button class="b3 sm" data-pc="reopen">Reopen</button>` : `<button class="b3 sm green" data-pc="done">${icon('check', 16, 2.6)}Complete</button>`}<button class="b3 sm" data-pc="map">${icon('map', 16)}Roadmap</button></div>
    <div class="tasks-h" style="margin-top:14px"><span>MAKE A DELIVERABLE</span></div>
    <div class="deliv">${delivsFor(ph).map(([t, k]) => `<button data-pc="deliv" data-d="${esc(t)}" data-k="${k}">${icon(k === 'page' ? 'globe' : 'gift', 15)}${esc(t)}</button>`).join('')}</div>`;
}
$('#phrow').addEventListener('click', e => {
  const b = e.target.closest('[data-pr]'); if (!b) return;
  if (b.dataset.pr === 'stop') return stopAll();
  ui.phOpen = !ui.phOpen; renderStrip();
});
$('#phpanel').addEventListener('click', e => {
  const b = e.target.closest('[data-pc]'); if (!b) return; const ph = viewPhase(); const act = b.dataset.pc;
  const tid = b.closest('[data-task]')?.dataset.task; const t = tid && (ph.tasks || []).find(x => x.id === tid);
  const fold = () => { ui.phOpen = false; renderStrip(); };
  if (act === 'done') completePhase(ph.id);
  else if (act === 'reopen') mutate(() => { ph.done = false; });
  else if (act === 'map') openRoadmap();
  else if (act === 'plan') { fold(); planTasks(ph); }
  else if (act === 'auto') { fold(); autopilot(ph.id); }
  else if (act === 'tog' && t) { mutate(() => { t.done = !t.done; }); haptic(); }
  else if (act === 'who' && t) mutate(() => { t.who = t.who === 'ai' ? 'you' : 'ai'; });
  else if (act === 'tdel' && t) mutate(() => { ph.tasks = ph.tasks.filter(x => x !== t); });
  else if (act === 'add') addTaskFromInput();
  else if (act === 'deliv') { fold(); makeDeliverable(ph, b.dataset.d, b.dataset.k); }
});
$('#phpanel').addEventListener('keydown', e => { if (e.target.id === 'newTask' && e.key === 'Enter') { e.preventDefault(); addTaskFromInput(); } });
function addTaskFromInput() {
  const i = $('#newTask'); const v = i && i.value.trim(); if (!v) return; const ph = viewPhase();
  mutate(() => { ph.tasks.push({ id: uid(), text: v, done: false, who: 'you' }); });
  setTimeout(() => $('#newTask') && $('#newTask').focus(), 30);
}

/* ---------- chat rendering ---------- */
const chatOf = pid => { const p = P(); return (p.chats[pid] = p.chats[pid] || []); };
function renderChat() {
  const ph = viewPhase(); const list = chatOf(ph.id); const box = $('#msgs');
  let h = '';
  for (const m of list) h += msgHtml(m);
  if (ui.live && ui.live.phId === ph.id) h += '<div class="msg ai" id="liveMsg"></div>';
  else if (ui.busy) h += '<div class="typing" id="typing"><i></i><i></i><i></i></div>';
  if (!list.length && !ui.live) h += `<div class="empty-chat">${icon('sparkle', 22)}<b>${esc(ph.title)}</b><span>Ask anything about this phase. The AI researches when it needs facts and puts findings on the board.</span></div>`;
  box.innerHTML = h; renderStrip(); updateLive();
  const sugg = list.filter(m => m.role === 'user').length === 0 && !ui.busy ? suggestions(ph).slice(0, 3) : [];
  $('#sugg').innerHTML = sugg.map(s => `<button>${esc(s)}</button>`).join('');
  $('#sugg').classList.toggle('hide', !sugg.length);
  box.scrollTop = box.scrollHeight;
  renderAttach(); updSend();
}
function suggestions(ph) {
  if (ph.kind === 'setup') return ['Build my roadmap', 'Poke holes in this idea', 'What should my first 3 phases be?'];
  if (ph.kind === 'next') return ['Where does the project stand?', 'Plan the next 5 phases'];
  return ['What should we do in this phase?', 'Poke holes in my plan', 'What am I missing?'];
}
/* split a reply into the real answer and short "let me check…" narration that came before tool use */
function splitParts(parts) {
  const main = [], log = [];
  parts.forEach((x, i) => {
    if (x.t === 'act') { log.push(x); return; }
    const laterAct = parts.slice(i + 1).some(y => y.t === 'act' && y.k !== 'note');
    if (laterAct && x.v.trim().length < 180) log.push({ t: 'say', v: x.v.trim() }); else main.push(x.v);
  });
  return { main: main.join('\n\n').trim(), log };
}
function actCounts(log) { const c = { search: 0, fetch: 0, board: 0 }; for (const a of log) if (a.t === 'act' && c[a.k] !== undefined) c[a.k]++; return c; }
function actSummary(c) {
  const bits = []; if (c.search) bits.push(`${c.search} search${c.search > 1 ? 'es' : ''}`); if (c.fetch) bits.push(`${c.fetch} page${c.fetch > 1 ? 's' : ''} read`);
  return bits.length ? 'Researched · ' + bits.join(', ') : c.board ? 'Worked on the board' : 'Steps';
}
function logHtml(log) {
  if (!log.length) return '';
  const c = actCounts(log);
  return `<details class="acts"><summary>${icon(c.search || c.fetch ? 'search' : 'sparkle', 15)}<span>${actSummary(c)}</span>${icon('down', 14)}</summary><div class="actlist">${log.map(a => a.t === 'say' ? `<div class="say">${esc(a.v)}</div>` : `<div class="arow">${icon(a.ic || 'sparkle', 14)}<span>${esc(a.v)}</span></div>`).join('')}</div></details>`;
}
function imgsHtml(ids) { return ids && ids.length ? `<div class="mimgs">${ids.map(id => `<img data-img="${id}" src="${imgURL(id) || ''}" alt="">`).join('')}</div>` : ''; }
function msgHtml(m) {
  if (m.role === 'user') {
    if (m.auto) return `<div class="autopill"><span>${icon('bolt', 14)}${esc(m.label || 'Autopilot')}</span></div>`;
    return `${imgsHtml(m.imgs)}<div class="msg user">${md(m.text)}</div>`;
  }
  if (m.role === 'error') return `<div class="msg err" data-m="${m.id}">${m.stopped ? 'Stopped.' : esc(m.text || "Couldn't reach the AI.")} <button class="lnk" data-act="retry" data-m="${m.id}">Retry</button>${m.stopped ? '' : ` · <button class="lnk" data-act="settings">Settings</button>`}</div>`;
  if (m.role === 'bridge') return bridgeHtml(m);
  const { main, log } = m.parts ? splitParts(m.parts) : { main: m.text, log: [] };
  const foot = [];
  if (m.ops && m.ops.summary) foot.push(`<span class="ok">${icon('check', 14, 2.6)}${esc(m.ops.summary)}</span>${m.ops.ids && m.ops.ids.length ? `<button data-act="view" data-m="${m.id}">View</button>` : ''}${ui.opSnaps.has(m.id) && !m.ops.undone ? `<button data-act="undoops" data-m="${m.id}">Undo</button>` : ''}`);
  if (m.sources && m.sources.length) foot.push(`<button data-act="src" data-m="${m.id}">${icon('link', 13)}${m.sources.length} source${m.sources.length > 1 ? 's' : ''}</button>`);
  if (m.model && /opus/.test(m.model)) foot.push(`<span class="opus" title="Answered by Opus for a high-stakes question">${icon('sparkle', 13)}Opus</span>`);
  if (m.complete && !viewPhase().done) foot.push(`<button class="go" data-act="complete">${icon('check', 14, 2.6)}Complete phase</button>`);
  const srcs = m.sources && m.sources.length ? `<div class="srcs hide" data-src="${m.id}">${m.sources.slice(0, 12).map(s => `<a href="${esc(s.url)}" target="_blank" rel="noopener"><img src="https://www.google.com/s2/favicons?domain=${encodeURIComponent(domainOf(s.url))}&sz=32" alt="">${esc(s.title || domainOf(s.url))}<small>${esc(domainOf(s.url))}</small></a>`).join('')}</div>` : '';
  return `<div class="msg ai">${logHtml(log)}${md(main || (m.ops ? '' : m.text))}${foot.length ? `<div class="mfoot">${foot.join('')}</div>` : ''}${srcs}</div>`;
}
let liveRaf = 0;
function updateLive() {
  if (liveRaf) return;
  liveRaf = requestAnimationFrame(() => {
    liveRaf = 0; const el = $('#liveMsg'); if (!el || !ui.live) return;
    const box = $('#msgs'); const atBottom = box.scrollHeight - box.scrollTop - box.clientHeight < 80;
    const L = ui.live; const { main, log } = splitParts(L.parts); const c = actCounts(log);
    const running = [...L.parts].reverse().find(x => x.t === 'act' && x.run);
    const lastIsText = L.parts.length && L.parts[L.parts.length - 1].t === 'text' && main;
    let status = '';
    if (running) status = running.v; else if (L.thinking) status = 'Thinking…'; else if (!lastIsText) status = c.board && !c.search ? 'Updating the board…' : c.search || c.fetch ? 'Thinking it through…' : 'Thinking…';
    const counts = c.search || c.fetch ? `<small>${actSummary(c).replace('Researched · ', '')}</small>` : '';
    el.innerHTML = (status ? `<div class="lstat"><span class="spin"></span><span>${esc(status)}</span>${counts}</div>` : (counts ? `<div class="lstat done">${icon('search', 14)}<span>${actSummary(c)}</span></div>` : '')) + md(main) + (lastIsText ? '<span class="cursor"></span>' : '');
    if (atBottom) box.scrollTop = box.scrollHeight;
  });
}
function bridgeHtml(m) {
  return `<div class="bridge" data-m="${m.id}"><b>${icon('sparkle', 16)} Ask Claude (free with your plan)</b>
    <ol><li>Tap <b>Copy &amp; open Claude</b>, paste, send.</li><li>Copy Claude's whole reply.</li><li>Tap <b>Paste reply</b>.</li></ol>
    ${m.hasImgs ? '<p style="margin:0 0 8px;color:var(--ink2)">Attach your photo in Claude too.</p>' : ''}
    <div class="row"><button class="b3 sm blue" data-act="bcopy">${icon('copy', 16)}Copy &amp; open Claude</button><button class="b3 sm" data-act="bpaste">${icon('clip', 16)}Paste reply</button><button class="lnk" data-act="bcancel" style="margin-left:auto">Cancel</button></div>
    <details class="bmanual"><summary>Paste manually</summary><textarea placeholder="Paste Claude's reply here" data-bt></textarea><button class="b3 sm green" data-act="buse">Use reply</button></details></div>`;
}
$('#msgs').addEventListener('click', async e => {
  const b = e.target.closest('[data-act]'); if (!b) return; const act = b.dataset.act; const ph = viewPhase(); const list = chatOf(ph.id);
  const mid = b.dataset.m || b.closest('[data-m]')?.dataset.m; const m = list.find(x => x.id === mid);
  if (act === 'view' && m) { const ids = m.ops.ids.filter(getItem); if (ids.length) { if (innerWidth < 900) closeSheet(); setTimeout(() => focusItems(ids), innerWidth < 900 ? 280 : 0); } else toast('Those items are no longer on the board'); }
  else if (act === 'undoops' && m) { const s = ui.opSnaps.get(m.id); if (s) { pushUndo(); restoreSnap(s); ui.opSnaps.delete(m.id); m.ops.undone = true; m.ops.summary += ' (undone)'; afterChange(); renderChat(); } }
  else if (act === 'src') { const el = $(`[data-src="${mid}"]`); if (el) el.classList.toggle('hide'); }
  else if (act === 'complete') completePhase(ph.id);
  else if (act === 'settings') openSettings();
  else if (act === 'retry' && m) { list.splice(list.indexOf(m), 1); save(); if ([...list].reverse().find(x => x.role === 'user')) runAI(ph.id); else renderChat(); }
  else if (act === 'bcopy') { const prompt = buildBridgePrompt(ph); copyText(prompt).then(() => toast('Prompt copied. Paste it into Claude.')); window.open('https://claude.ai/new', '_blank', 'noopener'); }
  else if (act === 'bpaste') {
    try { const t = await navigator.clipboard.readText(); if (t && t.trim()) useBridgeReply(ph, m, t); else toast('Clipboard is empty. Use Paste manually.'); }
    catch (_) { const d = b.closest('.bridge').querySelector('details'); d.open = true; d.querySelector('[data-bt]').focus(); toast('Paste into the box, then tap Use reply'); }
  }
  else if (act === 'buse') { const t = b.closest('.bridge').querySelector('[data-bt]').value; if (t.trim()) useBridgeReply(ph, m, t); else toast('Paste the reply first'); }
  else if (act === 'bcancel') { list.splice(list.indexOf(m), 1); save(); renderChat(); }
});
$('#sugg').addEventListener('click', e => { const b = e.target.closest('button'); if (b) send(b.textContent); });

/* ---------- composer: + menu, text, mic/send ---------- */
const cin = $('#cin');
function autosize() { cin.style.height = 'auto'; cin.style.height = Math.min(cin.scrollHeight, 160) + 'px'; updSend(); }
function updSend() {
  const btn = $('#bSend'), mic = $('#bMic'); const has = !!cin.value.trim() || ui.attach.length;
  if (ui.busy || ui.auto) { btn.classList.remove('hide'); btn.disabled = false; btn.classList.add('stop'); btn.innerHTML = icon('stop', 18); btn.title = 'Stop'; mic.classList.add('hide'); return; }
  btn.classList.remove('stop'); btn.innerHTML = icon('send', 20, 2.6); btn.title = 'Send'; btn.disabled = !has;
  const showMic = HAS_MIC && !has; mic.classList.toggle('hide', !showMic); btn.classList.toggle('hide', showMic);
}
function renderAttach() {
  $('#attachRow').innerHTML = ui.attach.map((a, i) => `<div class="th"><img src="${imgURL(a) || ''}" data-img="${a}" alt=""><button data-rm="${i}" aria-label="Remove">${icon('x', 12, 3)}</button></div>`).join('');
}
$('#attachRow').addEventListener('click', e => { const b = e.target.closest('[data-rm]'); if (b) { ui.attach.splice(+b.dataset.rm, 1); renderAttach(); updSend(); } });
function attachPhotos() { pickPhotos(async files => { for (const f of files.slice(0, 4)) { try { const { id } = await storeImage(f); ui.attach.push(id); } catch (_) {} } renderAttach(); updSend(); }); }
$('#bPlus').onclick = e => {
  const ph = viewPhase(); const r = e.currentTarget.getBoundingClientRect(); const aiLeft = (ph.tasks || []).filter(t => !t.done && t.who === 'ai').length;
  const items = [
    [icon('camera') + 'Add photo', attachPhotos],
    [icon('bolt') + 'Run autopilot' + (aiLeft ? ` (${aiLeft} AI task${aiLeft > 1 ? 's' : ''})` : ''), () => autopilot(ph.id)],
    [icon('checklist') + 'Tasks & goal', () => { ui.phOpen = true; renderStrip(); }],
    '-',
    ...delivsFor(ph).map(([t, k]) => [icon(k === 'page' ? 'globe' : 'gift') + esc(t), () => makeDeliverable(ph, t, k)]),
    '-',
    ...(ph.done ? [] : [[icon('check') + 'Complete phase', () => completePhase(ph.id)]]),
    [icon('sliders') + `AI: ${PROVIDER_LABEL[S.settings.provider].replace(/ \(.*\)/, '')}`, openSettings],
  ];
  menu(r.left + 110, r.top - 20 - items.length * 44, items);
};
cin.addEventListener('input', autosize);
cin.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !COARSE && !e.isComposing) { e.preventDefault(); if (!ui.busy) send(cin.value); } });
$('#bSend').onclick = () => { if (ui.busy || ui.auto) stopAll(); else send(cin.value); };
function stopAll() { if (ui.auto) ui.auto.stop = true; if (ui.abort) ui.abort.abort(); updSend(); renderStrip(); }
// voice dictation (Web Speech API; works in Safari and Chrome)
(() => {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition; const btn = $('#bMic');
  if (!SR) { btn.classList.add('hide'); return; }
  btn.innerHTML = icon('mic', 20); let rec = null, base = '';
  btn.onclick = () => {
    if (rec) { rec.stop(); return; }
    rec = new SR(); rec.lang = navigator.language || 'en-US'; rec.interimResults = true; rec.continuous = true;
    base = cin.value ? cin.value.replace(/\s*$/, ' ') : '';
    rec.onresult = ev => { let txt = ''; for (let i = 0; i < ev.results.length; i++) txt += ev.results[i][0].transcript; cin.value = base + txt; autosize(); $('#bMic').classList.remove('hide'); };
    rec.onend = () => { rec = null; btn.classList.remove('rec'); btn.innerHTML = icon('mic', 20); updSend(); };
    rec.onerror = ev => { if (ev.error === 'not-allowed') toast('Microphone permission is off for this site.'); };
    try { rec.start(); btn.classList.add('rec'); btn.innerHTML = icon('stop', 16); haptic(); } catch (_) { rec = null; }
  };
})();
function askAbout(it) {
  let t = '';
  if (it.type === 'doc') t = `About the document "${it.title}": `;
  else if (it.type === 'page') t = `Revise the page "${it.title}" (id ${it.id}): `;
  else if (it.type === 'image') { t = it.caption ? `About this photo ("${it.caption}"): ` : 'About this photo: '; if (!ui.attach.includes(it.imgId)) ui.attach.push(it.imgId); }
  else if (it.type === 'link') t = `About ${it.url}: `;
  else t = `About this note: "${(it.text || '').replace(/\n/g, ' ')}"\n\n`;
  openSheet(); cin.value = t; autosize(); setTimeout(() => focusEnd(cin), 360);
}
function send(text, opts = {}) {
  text = String(text || '').trim(); if ((!text && !ui.attach.length) || ui.busy) return;
  const ph = (opts.phId && phaseById(opts.phId)) || viewPhase(); const list = chatOf(ph.id);
  for (let i = list.length - 1; i >= 0; i--) if (list[i].role === 'bridge') list.splice(i, 1);
  const msg = { id: uid(), role: 'user', text: text || 'What do you see in this photo?', ts: Date.now() };
  if (ui.attach.length && !opts.auto) { msg.imgs = ui.attach.slice(); ui.attach = []; }
  if (opts.auto) { msg.auto = true; msg.label = opts.label; }
  list.push(msg);
  if (!opts.auto) { cin.value = ''; autosize(); }
  save();
  if (!ui.sheetOpen) openSheet();
  return runAI(ph.id);
}

/* =========================================================
   AI: prompts, providers, board operations, autopilot
   ========================================================= */
function boardText(p, ids = true) {
  const out = []; const byPos = (a, b) => (a.y - b.y) || (a.x - b.x);
  const I = k => ids ? `[${k.id}] ` : '';
  const line = k => {
    if (k.type === 'doc') return `- ${I(k)}${k.deliverable ? 'Deliverable doc' : 'Document'} "${k.title}":\n${String(k.body || '').split('\n').map(l => '    ' + l).join('\n')}`;
    if (k.type === 'page') return `- ${I(k)}Web page "${k.title}" (${(k.html || '').length} chars of HTML)`;
    if (k.type === 'image') return `- ${I(k)}Photo${k.caption ? `: ${k.caption}` : ''}`;
    if (k.type === 'link') return `- ${I(k)}Link: ${k.title} <${k.url}>`;
    return `- ${I(k)}(${NOTE_LABEL[k.color] || 'Note'}) ${String(k.text || '').replace(/\s*\n\s*/g, ' ')}`;
  };
  for (const s of p.items.filter(i => i.type === 'section').sort(byPos)) {
    out.push(`\n## ${s.title}${ids ? ` [${s.id}]` : ''}`); const kids = p.items.filter(i => i.sec === s.id && i.type !== 'section').sort(byPos);
    out.push(kids.length ? kids.map(line).join('\n') : '- (empty)');
  }
  const loose = p.items.filter(i => i.type !== 'section' && !i.sec);
  if (loose.length) { out.push('\n## (Not in a section)'); out.push(loose.sort(byPos).map(line).join('\n')); }
  if (p.edges.length) { const nm = id => { const k = p.items.find(i => i.id === id); return k ? (ids ? `[${id}] ` : '') + String(k.text || k.title || k.caption || k.url || '').slice(0, 50) : id; }; out.push('\n## Arrows'); out.push(p.edges.map(e => `- ${nm(e.from)} -> ${nm(e.to)}${e.label ? ` (${e.label})` : ''}`).join('\n')); }
  return out.join('\n').trim() || '(The board is empty.)';
}
function roadmapText(p) { return p.phases.map(f => { const n = stepNum(f); return `- ${f.done ? '[done]' : f.id === p.currentPhaseId ? '[CURRENT]' : '[ ]'} ${n ? `Phase ${n}: ` : ''}${f.title}: ${f.desc}`; }).join('\n'); }
function tasksText(ph) { return (ph.tasks || []).length ? ph.tasks.map(t => `- [${t.done ? 'x' : ' '}] (${t.who === 'ai' ? 'AI' : 'founder'}) ${t.text} [task ${t.id}]`).join('\n') : '(no tasks yet)'; }
const OPS_DOC = `- add_note {section, text, color, ref?}  one atomic fact or insight, under 30 words. Colors: yellow=fact, blue=insight/decision, orange=risk, purple=open question, green=idea. Unknown section titles are created.
- add_doc {section, title, body, deliverable?}  longer structured content; body is markdown (### headings, - bullets, | tables |). Set deliverable true for finished work products.
- add_page {section, title, html}  a complete single-file HTML page (inline CSS, mobile friendly) such as a landing page or pricing page.
- add_link {section, url, title}  a source or reference worth keeping.
- add_section {title, color}  color: blue|green|orange|purple|pink|grey
- edit_item {id, text?, title?, body?, html?}  update an existing note, doc or page
- move_item {id, section}
- delete_item {id}  only when the founder asks or a note is clearly wrong or duplicated
- connect {from, to, label?}  draw an arrow between two items (ids or refs of items you just added)
- park {text}  open question or idea for later, goes to the Parking lot
- set_tasks {tasks:[{text, who}]}  replace this phase's unfinished tasks; who is "ai" (research/writing you can do) or "you" (needs the founder: talk to people, sign up, pay, decide)
- add_task {text, who}
- complete_task {id}  after you actually finished an AI task
- add_phase {title, desc}
- set_roadmap {phases:[{title, desc}]}  only when building or rebuilding the roadmap; completed phases are kept
- complete_phase {}  when this phase's goal is met`;
function systemPrompt(ph, mode) {
  const p = P(); const n = stepNum(ph);
  const base = `You are the AI co-founder inside Blueprint, a workspace for building a startup step by step. You're working with ${S.settings.name || 'the founder'} on "${p.name}".
Idea: ${p.idea || '(not set)'}
Goal: ${p.goal || '(not set)'}
Today: ${new Date().toDateString()}

STYLE: Direct and concise. Short paragraphs, bullets for lists. Lead with your recommendation. Challenge weak assumptions and contradictions on the board plainly. Never invent facts or numbers: if unsure, say so and say how to verify, and cite sources for researched facts. No em dashes.

CURRENT PHASE${n ? ` (${n} of ${steps().length})` : ''}: ${ph.title}
Phase goal: ${ph.desc}
Phase tasks:
${tasksText(ph)}
Stay focused on this phase's goal. When it's met, say so and suggest completing the phase.

ROADMAP:
${roadmapText(p)}

BOARD (ids in brackets; colors: yellow=fact, blue=insight/decision, orange=risk, purple=open question, green=idea):
${boardText(p)}
`;
  const RESEARCH = `RESEARCH: Decide for yourself when a request needs research: anything about markets, competitors, prices, APIs and platform rules, laws, numbers, people or anything that may have changed recently. When it does, research deeply like a sharp analyst, never from memory alone:
- Plan the 3 to 6 questions that actually decide the answer.
- Run many targeted searches from different angles: official docs and pricing pages, terms of service, recent news, and real user complaints (Reddit, forums, app reviews).
- Open and read the most relevant pages with web_fetch instead of trusting search snippets. Prefer primary sources.
- Cross-check every important number against at least 2 sources, note dates, and call out conflicts (including conflicts with notes already on the board).
- Keep going until the important questions are answered; don't stop at the first result.
For brainstorming, opinions, planning or edits that need no new facts, don't search.
`;
  if (mode === 'tools') return base + `
${RESEARCH}
BOARD TOOLS: You can change the board and tasks with the provided tools. Put what's worth keeping on the board: after research, a research doc (findings with sources and dates), atomic notes for the key facts and insights, add_link for the 2 to 5 best sources, and arrows for cause and effect. Never duplicate what is already there.
CHAT REPLY: Don't narrate your steps. Reply once at the end: the answer first, then the 3 to 5 findings that matter, what it means for the plan, and what's still uncertain. Short, scannable bullets. The board holds the detail.`;
  return base + `
${RESEARCH}If you have web search, use it this way. In the Claude app, use web search extensively (or Research mode) whenever research is needed.

UPDATING THE BOARD: When you learn or decide something worth keeping, end your reply with exactly ONE fenced code block whose language is "canvas", containing a JSON array of operations. Example:
\`\`\`canvas
[{"op":"add_note","section":"Competition","text":"Vendoo starts at $14.99/mo","color":"yellow","ref":"n1"},
 {"op":"add_note","section":"Competition","text":"Casual resellers are underserved","color":"blue","ref":"n2"},
 {"op":"connect","from":"n1","to":"n2"},
 {"op":"park","text":"Which reseller segment do we target first?"}]
\`\`\`
Operations:
${OPS_DOC}
Use 1 to 8 operations. Never duplicate what is already on the board. Omit the block if nothing changes. Never mention the JSON or the block in your prose.`;
}
function history(ph, max = 24) {
  const out = [];
  for (const m of chatOf(ph.id)) {
    if (m.role !== 'user' && m.role !== 'ai') continue;
    const role = m.role === 'user' ? 'user' : 'assistant';
    let text = m.role === 'ai' ? (m.text || '') : m.text;
    if (m.role === 'ai' && m.ops && m.ops.summary) text += `\n\n(Board updated: ${m.ops.summary})`;
    if (m.role === 'user' && m.imgs && m.imgs.length) text = `[${m.imgs.length} photo${m.imgs.length > 1 ? 's' : ''} attached]\n` + text;
    if (out.length && out[out.length - 1].role === role) { const l = out[out.length - 1]; l.text += '\n\n' + text; if (m.imgs) l.imgs = (l.imgs || []).concat(m.imgs); }
    else out.push({ role, text, imgs: m.role === 'user' ? (m.imgs || null) : null });
  }
  const h = out.slice(-max);
  while (h.length && h[0].role !== 'user') h.shift();
  if (!h.length) h.push({ role: 'user', text: "Let's work on this phase. What should we do first?" });
  h.forEach((m, i) => { if (i !== h.length - 1) m.imgs = null; });
  return h;
}
function buildBridgePrompt(ph) {
  const h = history(ph, 14);
  const convo = h.slice(0, -1).map(m => `${m.role === 'user' ? 'ME' : 'YOU'}: ${m.text}`).join('\n\n');
  return `${systemPrompt(ph, 'text')}\n\n${convo ? `CONVERSATION SO FAR:\n${convo}\n\n` : ''}MY MESSAGE:\n${h[h.length - 1].text}\n\nReply as my co-founder following the rules above. Research the web if it helps. Remember to end with the \`\`\`canvas block if the board should change.`;
}
async function blobToB64(b) { return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1]); r.onerror = rej; r.readAsDataURL(b); }); }
async function imagesB64(ids) { const out = []; for (const id of ids || []) { const b = await loadImgBlob(id); if (b) out.push({ data: await blobToB64(b), type: b.type || 'image/jpeg' }); } return out; }

/* ---------- board operations engine ---------- */
const okNoteColor = c => NOTE_LABEL[c] ? c : ({ fact: 'yellow', insight: 'blue', decision: 'blue', risk: 'orange', question: 'purple', idea: 'green' }[String(c || '').toLowerCase()] || 'yellow');
const okSecColor = c => SEC_COLORS.some(([k]) => k === c) ? c : 'green';
const newCtx = phId => ({ phId, ids: [], c: {}, refs: {}, complete: false, changed: false });
function bump(ctx, k) { ctx.c[k] = (ctx.c[k] || 0) + 1; ctx.changed = true; }
function execOpRaw(p, o, ctx) {
  const op = String(o.op || '').toLowerCase();
  const ph = p.phases.find(f => f.id === ctx.phId) || curPhase();
  const ref = r => r && (ctx.refs[r] || (p.items.find(i => i.id === r) ? r : null));
  const reg = (it, r) => { ctx.ids.push(it.id); if (r) ctx.refs[r] = it.id; return it; };
  const secFor = (title, def) => ensureSection(title || def, title === 'Deliverables' || (!title && def === 'Deliverables') ? 'purple' : 'green');
  switch (op) {
    case 'add_note': case 'add_sticky': {
      const t = String(o.text || '').trim(); if (!t) return 'Error: text is required.';
      const dup = p.items.find(i => i.type === 'sticky' && i.text.trim().toLowerCase() === t.toLowerCase());
      if (dup) { if (o.ref) ctx.refs[o.ref] = dup.id; return `Already on the board as ${dup.id}.`; }
      const s = o.section ? secFor(o.section) : null; const it = reg(addNote(s, t.slice(0, 600), okNoteColor(o.color)), o.ref); bump(ctx, 'note');
      return `Added note ${it.id}${s ? ` in "${s.title}"` : ''}.`;
    }
    case 'add_doc': {
      const deliverable = !!o.deliverable; const s = secFor(o.section, deliverable ? 'Deliverables' : null);
      const it = reg(addDoc(s, String(o.title || 'Notes').slice(0, 120), String(o.body || ''), null, deliverable ? { deliverable: true } : null), o.ref); bump(ctx, deliverable ? 'deliv' : 'doc');
      return `Added ${deliverable ? 'deliverable ' : ''}document ${it.id}.`;
    }
    case 'add_page': {
      let html = String(o.html || '').trim(); if (!html) return 'Error: html is required.';
      if (!/^<!doctype|^<html/i.test(html)) html = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body>${html}</body></html>`;
      const it = reg(addPage(secFor(o.section, 'Deliverables'), String(o.title || 'Page').slice(0, 120), html), o.ref); bump(ctx, 'page');
      return `Added web page ${it.id}.`;
    }
    case 'add_link': {
      const u = String(o.url || '').trim(); if (!isUrl(u)) return 'Error: url must start with http.';
      if (p.items.some(i => i.type === 'link' && i.url === u)) return 'That link is already on the board.';
      const it = reg(addLinkIn(o.section ? secFor(o.section) : null, u, String(o.title || '').slice(0, 140)), o.ref); bump(ctx, 'link'); return `Added link ${it.id}.`;
    }
    case 'add_section': { if (findSection(o.title)) return `Section "${o.title}" already exists.`; const s = makeSection(String(o.title || 'New section').slice(0, 60), okSecColor(o.color)); reg(s, o.ref); bump(ctx, 'sec'); return `Added section ${s.id}.`; }
    case 'edit_item': case 'edit_note': {
      const it = p.items.find(i => i.id === o.id); if (!it) return `Error: no item ${o.id}.`;
      if (it.type === 'sticky' && (o.text || o.body)) it.text = String(o.text || o.body);
      else if (it.type === 'doc') { if (o.title) it.title = String(o.title); if (o.body || o.text) it.body = String(o.body || o.text); }
      else if (it.type === 'page') { if (o.title) it.title = String(o.title); if (o.html) it.html = String(o.html); }
      else if (it.type === 'section' && (o.title || o.text)) it.title = String(o.title || o.text);
      else if (it.type === 'link') { if (o.title) it.title = String(o.title); if (o.url && isUrl(o.url)) it.url = o.url; }
      else if (it.type === 'image' && (o.text || o.title)) it.caption = String(o.text || o.title);
      ctx.ids.push(it.id); bump(ctx, 'edit'); return `Updated ${it.id}.`;
    }
    case 'move_item': case 'move_note': {
      const it = p.items.find(i => i.id === o.id); if (!it || it.type === 'section') return `Error: no item ${o.id}.`;
      const s = secFor(o.section); if (!s) return 'Error: section required.'; const r = findSlot(s, it.w, it.h); Object.assign(it, { x: r.x, y: r.y, sec: s.id }); ctx.ids.push(it.id); bump(ctx, 'edit'); return `Moved ${it.id} to "${s.title}".`;
    }
    case 'delete_item': { const it = p.items.find(i => i.id === o.id); if (!it || it.type === 'section') return `Error: no deletable item ${o.id}.`; p.items = p.items.filter(i => i !== it); bump(ctx, 'del'); return `Deleted ${o.id}.`; }
    case 'connect': { const a = ref(o.from), b = ref(o.to); if (!a || !b) return 'Error: from and to must be existing ids or refs.'; const e = addEdge(a, b, o.label); if (e) { bump(ctx, 'edge'); return 'Connected.'; } return 'Already connected.'; }
    case 'park': { const t = String(o.text || '').trim(); if (!t) return 'Error: text required.'; const it = reg(addNote(parkingLot(), t, okNoteColor(o.color || 'purple')), o.ref); bump(ctx, 'park'); return `Parked as ${it.id}.`; }
    case 'set_tasks': {
      if (!Array.isArray(o.tasks)) return 'Error: tasks must be an array.';
      const keep = ph.tasks.filter(t => t.done);
      const fresh = o.tasks.filter(t => t && (t.text || typeof t === 'string')).slice(0, 12).map(t => ({ id: uid(), text: String(t.text || t).slice(0, 200), done: false, who: String(t.who || '').toLowerCase() === 'ai' ? 'ai' : 'you' }));
      ph.tasks = keep.concat(fresh); bump(ctx, 'task'); return 'Tasks set: ' + fresh.map(t => `${t.id} (${t.who}) ${t.text}`).join('; ');
    }
    case 'add_task': { const t = String(o.text || '').trim(); if (!t) return 'Error: text required.'; const k = { id: uid(), text: t.slice(0, 200), done: false, who: String(o.who || '').toLowerCase() === 'ai' ? 'ai' : 'you' }; ph.tasks.push(k); bump(ctx, 'task'); return `Added task ${k.id}.`; }
    case 'complete_task': {
      let t = ph.tasks.find(x => x.id === o.id); if (!t && o.text) t = ph.tasks.find(x => x.text.toLowerCase().includes(String(o.text).toLowerCase()));
      if (!t) return `Error: no task ${o.id}.`; t.done = true; bump(ctx, 'taskdone'); return `Task ${t.id} done.`;
    }
    case 'add_phase': { if (!o.title) return 'Error: title required.'; const nx = p.phases.findIndex(f => f.kind === 'next'); p.phases.splice(nx < 0 ? p.phases.length : nx, 0, { id: uid(), title: String(o.title), desc: String(o.desc || ''), kind: 'step', done: false, tasks: [] }); bump(ctx, 'phase'); return 'Phase added.'; }
    case 'set_roadmap': {
      if (!Array.isArray(o.phases) || !o.phases.length) return 'Error: phases required.';
      const keep = p.phases.filter(f => f.done || f.kind !== 'step'); const nxt = keep.filter(f => f.kind === 'next'); const headP = keep.filter(f => f.kind !== 'next');
      const fresh = o.phases.filter(f => f && f.title).slice(0, 20).map(f => ({ id: uid(), title: String(f.title), desc: String(f.desc || f.description || ''), kind: 'step', done: false, tasks: [] }));
      p.phases = [...headP, ...fresh, ...(nxt.length ? nxt : [{ id: uid(), title: 'Plan next phases', desc: 'We take stock of where the project stands and map out the phases that come next.', kind: 'next', done: false, tasks: [] }])];
      if (!p.phases.find(f => f.id === p.currentPhaseId && !f.done)) p.currentPhaseId = (p.phases.find(f => !f.done) || p.phases[0]).id;
      ctx.c.phase = (ctx.c.phase || 0) + fresh.length; ctx.changed = true; return `Roadmap set with ${fresh.length} phases.`;
    }
    case 'complete_phase': ctx.complete = true; return 'Suggested. The founder confirms completion with a button.';
    default: return `Error: unknown operation "${o.op}".`;
  }
}
function boardOp(o, ctx) { let r; mutate(p => { try { r = execOpRaw(p, o, ctx); } catch (e) { r = 'Error: ' + e.message; } }, { record: false }); return r; }
function applyOps(ops, ctx) { if (!ops.length) return; mutate(p => { for (const o of ops) { try { execOpRaw(p, o, ctx); } catch (e) { console.warn('op failed', o, e); } } }, { record: false }); }
function summarize(ctx) {
  const c = ctx.c, parts = [], pl = (n, w) => `${n} ${w}${n > 1 ? 's' : ''}`;
  if (c.note) parts.push(pl(c.note, 'note')); if (c.doc) parts.push(pl(c.doc, 'doc')); if (c.deliv) parts.push(pl(c.deliv, 'deliverable')); if (c.page) parts.push(pl(c.page, 'web page'));
  if (c.link) parts.push(pl(c.link, 'link')); if (c.sec) parts.push(pl(c.sec, 'section')); if (c.edge) parts.push(pl(c.edge, 'arrow')); if (c.park) parts.push(`${c.park} to Parking lot`);
  let s = parts.length ? 'Added ' + parts.join(', ') : '';
  const more = []; if (c.edit) more.push(`updated ${c.edit}`); if (c.del) more.push(`removed ${c.del}`); if (c.task) more.push('updated tasks'); if (c.taskdone) more.push(pl(c.taskdone, 'task') + ' done'); if (c.phase) more.push(pl(c.phase, 'roadmap phase'));
  if (more.length) s += (s ? ', ' : '') + more.join(', ');
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : '';
}
function parseReply(raw) {
  let text = String(raw || '').replace(/\r/g, ''); let ops = [];
  const re = /```\s*canvas\s*\n?([\s\S]*?)```/gi; let m;
  while ((m = re.exec(text))) ops = ops.concat(parseOps(m[1]));
  text = text.replace(re, '');
  if (!ops.length) { const j = /```(?:json)?\s*\n?(\[\s*\{[\s\S]*?"op"[\s\S]*?\])\s*```/i.exec(text); if (j) { ops = parseOps(j[1]); if (ops.length) text = text.replace(j[0], ''); } }
  text = text.replace(/\n{3,}/g, '\n\n').trim();
  return { text, ops };
}
function parseOps(s) {
  s = String(s || '').trim().replace(/[“”]/g, '"').replace(/,\s*([\]}])/g, '$1');
  try { const v = JSON.parse(s); return Array.isArray(v) ? v.filter(o => o && typeof o.op === 'string') : v && v.op ? [v] : []; }
  catch (_) { const a = s.indexOf('['), b = s.lastIndexOf(']'); if (a >= 0 && b > a) { try { const v = JSON.parse(s.slice(a, b + 1)); return Array.isArray(v) ? v.filter(o => o && o.op) : []; } catch (_) {} } }
  return [];
}

/* ---------- live message helpers ---------- */
function liveText(t) { const L = ui.live; if (!L) return; const last = L.parts[L.parts.length - 1]; if (last && last.t === 'text') last.v += t; else L.parts.push({ t: 'text', v: t }); if (ui.sheetOpen) updateLive(); }
function liveAct(v, ic, run, k) { const L = ui.live; if (!L) return null; const a = { t: 'act', v, ic, run: !!run, k: k || 'board' }; L.parts.push(a); if (ui.sheetOpen) updateLive(); return a; }
function opLabel(name, inp) {
  const s = inp && (inp.section ? ` in ${inp.section}` : '');
  return ({ add_note: 'Added a note' + (s || ''), add_doc: inp && inp.deliverable ? `Wrote deliverable "${inp.title || ''}"` : `Wrote "${(inp && inp.title) || 'a document'}"`, add_page: `Built web page "${(inp && inp.title) || ''}"`, add_link: 'Saved a source', add_section: `Created section "${(inp && inp.title) || ''}"`,
    edit_item: 'Updated the board', move_item: 'Moved an item', delete_item: 'Removed an item', connect: 'Drew an arrow', park: 'Parked an idea', set_tasks: 'Planned the tasks', add_task: 'Added a task', complete_task: 'Finished a task',
    add_phase: 'Added a roadmap phase', set_roadmap: 'Rebuilt the roadmap', complete_phase: 'Suggested completing the phase' })[name] || 'Updated the board';
}
const opIcon = n => ({ add_note: 'note', add_doc: 'doc', add_page: 'globe', add_link: 'link', add_section: 'frame', connect: 'arrow', park: 'inbox', set_tasks: 'checklist', add_task: 'checklist', complete_task: 'check', set_roadmap: 'map', add_phase: 'map', complete_phase: 'check', delete_item: 'trash' })[n] || 'edit';

/* ---------- run a turn ---------- */
async function runAI(phId) {
  const ph = phaseById(phId); if (!ph) return { err: new Error('Phase not found') };
  const list = chatOf(phId); const prov = S.settings.provider;
  if (prov === 'bridge') { const lu = [...list].reverse().find(m => m.role === 'user'); list.push({ id: uid(), role: 'bridge', ts: Date.now(), hasImgs: !!(lu && lu.imgs) }); save(); if (ui.sheetOpen) renderChat(); return { bridge: true }; }
  ui.busy = true; const ctl = new AbortController(); ui.abort = ctl;
  ui.live = { phId, parts: [] }; if (ui.sheetOpen) renderChat(); updSend();
  const before = snap(); const ctx = newCtx(phId);
  let usage = null, sources = [], err = null;
  try {
    ui.lastModel = null;
    if (prov === 'anthropic') { const r = await claudeAgent(ph, ctx, ctl.signal); usage = r.usage; sources = r.sources; ui.lastModel = r.model; }
    else {
      const r = await callTextProvider(ph, ctl.signal);
      const { text, ops } = parseReply(r.text); if (text) liveText(text);
      if (ops.length) applyOps(ops, ctx);
      sources = r.sources || []; usage = r.usage || null;
    }
  } catch (e) { err = e; }
  const live = ui.live; ui.live = null; ui.busy = false; ui.abort = null;
  const aborted = err && (err.name === 'AbortError' || ctl.signal.aborted);
  const parts = live.parts.map(x => x.t === 'act' ? { t: 'act', v: x.v, ic: x.ic, k: x.k } : x).filter(x => x.t !== 'text' || x.v.trim());
  let msg = null;
  if (parts.length || ctx.changed) {
    const text = parts.filter(x => x.t === 'text').map(x => x.v).join('\n\n').trim();
    msg = { id: uid(), role: 'ai', ts: Date.now(), parts: parts.length ? parts : [{ t: 'text', v: 'Done. I updated the board.' }], text: text || 'Done. I updated the board.', sources: dedupeSources(sources) };
    if (ui.lastModel) msg.model = ui.lastModel;
    if (usage) { msg.usage = usage; S.settings.usage.in += usage.in || 0; S.settings.usage.out += usage.out || 0; S.settings.usage.cacheRead += usage.cacheRead || 0; }
    if (ctx.changed) { const s = summarize(ctx); msg.ops = { summary: s || 'Updated the board', ids: ctx.ids.slice() }; ui.opSnaps.set(msg.id, before); undoStack.push({ pid: P().id, s: before }); redoStack.length = 0; updUndo(); }
    if (ctx.complete) msg.complete = true;
    list.push(msg);
  }
  if (err) list.push({ id: uid(), role: 'error', ts: Date.now(), stopped: !!aborted, text: aborted ? '' : String(err.message || err).slice(0, 500) });
  save();
  if (ui.sheetOpen && viewPhase().id === phId) renderChat();
  else if (msg && !ui.auto) toast('New reply in ' + ph.title, { action: 'Open', fn: () => { ui.viewPhaseId = phId; renderBar(); openSheet(); } });
  updSend(); if (ui.sheetOpen) renderStrip();
  if (msg && !err) haptic(6);
  return { msg, err, aborted };
}
function dedupeSources(list) { const seen = new Set(), out = []; const sorted = [...(list || [])].sort((a, b) => (b && b.read ? 1 : 0) - (a && a.read ? 1 : 0)); for (const s of sorted) { if (!s || !s.url || seen.has(s.url)) continue; seen.add(s.url); out.push({ url: s.url, title: s.title || domainOf(s.url), ...(s.read ? { read: true } : {}) }); } return out.slice(0, 20); }
function useBridgeReply(ph, m, raw) {
  const list = chatOf(ph.id); const i = list.indexOf(m); if (i >= 0) list.splice(i, 1);
  const { text, ops } = parseReply(raw); const before = snap(); const ctx = newCtx(ph.id);
  if (ops.length) applyOps(ops, ctx);
  const msg = { id: uid(), role: 'ai', ts: Date.now(), text: text || 'Done. I updated the board.' };
  if (ctx.changed) { msg.ops = { summary: summarize(ctx) || 'Updated the board', ids: ctx.ids.slice() }; ui.opSnaps.set(msg.id, before); undoStack.push({ pid: P().id, s: before }); redoStack.length = 0; updUndo(); }
  if (ctx.complete) msg.complete = true;
  list.push(msg); save(); renderChat();
}

/* ---------- model routing: Sonnet by default, Opus for high-stakes thinking ---------- */
const SONNET = 'claude-sonnet-5-5', OPUS = 'claude-opus-5-5';
const OPUS_WORDS = /\b(should (i|we)|decide|decision|which (one|option|segment|market|platform|customer|user)|choose|pick (one|between)|wedge|strategy|strategic|positioning|pricing|price point|poke holes|pressure.?test|devil'?s advocate|contradict|conflict|trade.?offs?|pivot|kill (it|the idea)|worth (it|building)|go.?no.?go|roadmap|mvp scope|business model|unit economics|first target|bet on)\b/i;
const OPUS_DELIVS = /One-page MVP spec|Wedge statement|Positioning statement|Pricing table|One-page plan|Platform access matrix/;
function pickModel(ph) {
  const set = (S.settings.models.anthropic || 'auto').trim();
  if (set !== 'auto') return set;
  const last = [...chatOf(ph.id)].reverse().find(m => m.role === 'user'); const t = last ? last.text : '';
  if (OPUS_DELIVS.test(t) || OPUS_WORDS.test(t)) return OPUS;
  if (ph.kind === 'setup' || ['target', 'tag'].includes(phaseIcon(ph))) return /Autopilot task|Plan this phase/.test(t) ? SONNET : OPUS;
  return SONNET;
}

/* ---------- Claude API: streaming agent with native tools ---------- */
const T = (name, description, props, required = []) => ({ name, description, input_schema: { type: 'object', properties: props, required } });
const str = d => ({ type: 'string', description: d });
const CLAUDE_TOOLS = [
  T('add_note', 'Add one atomic sticky note to the board.', { section: str('Section title; created if missing'), text: str('Under 30 words'), color: { type: 'string', enum: ['yellow', 'blue', 'orange', 'purple', 'green', 'pink'], description: 'yellow=fact, blue=insight/decision, orange=risk, purple=open question, green=idea' }, ref: str('Optional local name to use in connect') }, ['section', 'text', 'color']),
  T('add_doc', 'Add a longer markdown document (research, tables, plans). Set deliverable=true for finished work products.', { section: str('Section title'), title: str('Title'), body: str('Markdown body'), deliverable: { type: 'boolean' }, ref: str('Optional local name') }, ['title', 'body']),
  T('add_page', 'Add a complete single-file HTML page (inline CSS, mobile friendly, no external JS) such as a landing page.', { section: str('Section title, default Deliverables'), title: str('Title'), html: str('Full HTML document') }, ['title', 'html']),
  T('add_link', 'Save a source URL to the board as a link card.', { section: str('Section title'), url: str('https URL'), title: str('Readable title') }, ['url', 'title']),
  T('add_section', 'Create a new colored section.', { title: str('Title'), color: { type: 'string', enum: ['blue', 'green', 'orange', 'purple', 'pink', 'grey'] } }, ['title']),
  T('edit_item', 'Update an existing item by id (note text, doc title/body, page html).', { id: str('Item id'), text: str('New note text'), title: str('New title'), body: str('New doc body'), html: str('New page HTML') }, ['id']),
  T('move_item', 'Move an item into a section.', { id: str('Item id'), section: str('Section title') }, ['id', 'section']),
  T('delete_item', 'Delete an item. Only when the founder asks or it is clearly wrong or duplicated.', { id: str('Item id') }, ['id']),
  T('connect', 'Draw an arrow between two items to show cause/effect or dependency.', { from: str('Item id or ref'), to: str('Item id or ref'), label: str('Optional short label') }, ['from', 'to']),
  T('park', 'Put an open question or idea in the Parking lot.', { text: str('Text') }, ['text']),
  T('set_tasks', "Replace this phase's unfinished tasks.", { tasks: { type: 'array', items: { type: 'object', properties: { text: str('Concrete task'), who: { type: 'string', enum: ['ai', 'you'] } }, required: ['text', 'who'] } } }, ['tasks']),
  T('add_task', 'Add a task to this phase.', { text: str('Task'), who: { type: 'string', enum: ['ai', 'you'] } }, ['text', 'who']),
  T('complete_task', 'Mark an AI task done after actually doing it.', { id: str('Task id') }, ['id']),
  T('add_phase', 'Add a roadmap phase before "Plan next phases".', { title: str('Title'), desc: str('What done means') }, ['title', 'desc']),
  T('set_roadmap', 'Rebuild the roadmap (completed phases are kept).', { phases: { type: 'array', items: { type: 'object', properties: { title: str('Title'), desc: str('What done means') }, required: ['title', 'desc'] } } }, ['phases']),
  T('complete_phase', "Suggest that this phase's goal is met. The founder confirms.", {}, []),
];
async function claudeMessages(ph) {
  const h = history(ph); const msgs = [];
  for (const m of h) {
    if (m.role === 'user' && m.imgs && m.imgs.length) {
      const imgs = await imagesB64(m.imgs);
      msgs.push({ role: 'user', content: [...imgs.map(i => ({ type: 'image', source: { type: 'base64', media_type: i.type, data: i.data } })), { type: 'text', text: m.text }] });
    } else msgs.push({ role: m.role, content: m.text });
  }
  return msgs;
}
async function claudeAgent(ph, ctx, signal) {
  const st = S.settings, key = st.keys.anthropic;
  if (!key) throw new Error('Add your Anthropic API key in Settings > AI.');
  let model = pickModel(ph);
  let tools = CLAUDE_TOOLS.slice();
  if (st.searchA) tools.push({ type: 'web_search_20250305', name: 'web_search', max_uses: 10 }, { type: 'web_fetch_20250910', name: 'web_fetch', max_uses: 10, max_content_tokens: 12000 });
  let thinking = !ui.noThinking;
  const system = [{ type: 'text', text: systemPrompt(ph, 'tools'), cache_control: { type: 'ephemeral' } }];
  const messages = await claudeMessages(ph);
  const usage = { in: 0, out: 0, cacheRead: 0 }; const sources = [];
  for (let iter = 0; iter < 12; iter++) {
    let res;
    try { res = await claudeStream({ model, max_tokens: 16000, system, tools, messages, stream: true, ...(thinking ? { thinking: { type: 'adaptive' } } : {}) }, signal, sources); }
    catch (e) {
      if ((e.status === 404 || e.status === 400) && model !== SONNET && /model/i.test(e.message)) { model = SONNET; liveAct('Opus unavailable for this key, used Sonnet', 'x', false, 'note'); iter--; continue; }
      if (e.status === 400 && thinking && /thinking|adaptive/i.test(e.message)) { thinking = false; ui.noThinking = true; iter--; continue; }
      if (e.status === 400 && tools.some(t => t.type === 'web_fetch_20250910') && /fetch/i.test(e.message)) { tools = tools.filter(t => t.type !== 'web_fetch_20250910'); iter--; continue; }
      if (e.status === 400 && st.searchA && tools.some(t => t.type) && /search|tool/i.test(e.message)) { tools = tools.filter(t => !t.type); liveAct('Web research unavailable for this key, continuing without it', 'search', false, 'note'); iter--; continue; }
      throw e;
    }
    usage.in += res.usage.in; usage.out += res.usage.out; usage.cacheRead += res.usage.cacheRead;
    messages.push({ role: 'assistant', content: res.content.length ? res.content : [{ type: 'text', text: '.' }] });
    if (res.stop === 'tool_use') {
      const results = [];
      for (const b of res.content) if (b.type === 'tool_use') {
        const r = boardOp({ op: b.name, ...(b.input || {}) }, ctx);
        liveAct(/^Error/.test(r) ? `Couldn't ${opLabel(b.name, b.input).toLowerCase()}` : opLabel(b.name, b.input), opIcon(b.name), false, 'board');
        results.push({ type: 'tool_result', tool_use_id: b.id, content: String(r), ...(String(r).startsWith('Error') ? { is_error: true } : {}) });
      }
      if (!results.length) break;
      messages.push({ role: 'user', content: results });
      continue;
    }
    if (res.stop === 'pause_turn') continue;
    if (res.stop === 'max_tokens') liveAct('Reply hit the length limit', 'x', false, 'note');
    break;
  }
  return { usage, sources, model };
}
async function claudeStream(body, signal, sources) {
  const key = S.settings.keys.anthropic;
  const r = await fetch('https://api.anthropic.com/v1/messages', { method: 'POST', signal, headers: { 'Content-Type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' }, body: JSON.stringify(body) });
  if (!r.ok) { const j = await r.json().catch(() => ({})); const e = new Error((j.error && j.error.message) || `Claude API error ${r.status}`); e.status = r.status; throw e; }
  const blocks = []; let stop = null; const usage = { in: 0, out: 0, cacheRead: 0 }; const acts = {};
  const handle = ev => {
    switch (ev.type) {
      case 'message_start': { const u = ev.message && ev.message.usage || {}; usage.in = (u.input_tokens || 0) + (u.cache_creation_input_tokens || 0); usage.cacheRead = u.cache_read_input_tokens || 0; usage.out = u.output_tokens || 0; break; }
      case 'content_block_start': {
        const b = { ...ev.content_block }; blocks[ev.index] = b;
        if (b.type === 'tool_use' || b.type === 'server_tool_use') { b._json = ''; }
        if (b.type === 'server_tool_use') acts[ev.index] = b.name === 'web_fetch' ? liveAct('Reading a page…', 'globe', true, 'fetch') : liveAct('Searching the web…', 'search', true, 'search');
        if (b.type === 'web_search_tool_result' && Array.isArray(b.content)) for (const x of b.content) if (x.url) sources.push({ url: x.url, title: x.title, seen: false });
        if (b.type === 'web_fetch_tool_result' && b.content && b.content.url) sources.push({ url: b.content.url, title: (b.content.content && b.content.content.title) || '', read: true });
        if (b.type === 'thinking') { b.thinking = b.thinking || ''; if (ui.live) { ui.live.thinking = true; if (ui.sheetOpen) updateLive(); } }
        if (b.type === 'text' && b.text) liveText(b.text);
        break;
      }
      case 'content_block_delta': {
        const b = blocks[ev.index]; const d = ev.delta || {}; if (!b) break;
        if (d.type === 'text_delta') { b.text = (b.text || '') + d.text; liveText(d.text); }
        else if (d.type === 'input_json_delta') b._json += d.partial_json || '';
        else if (d.type === 'thinking_delta') b.thinking = (b.thinking || '') + (d.thinking || '');
        else if (d.type === 'signature_delta') b.signature = (b.signature || '') + (d.signature || '');
        else if (d.type === 'citations_delta' && d.citation && d.citation.url) sources.push({ url: d.citation.url, title: d.citation.title });
        break;
      }
      case 'content_block_stop': {
        const b = blocks[ev.index]; if (!b) break;
        if (b._json !== undefined) { try { b.input = b._json ? JSON.parse(b._json) : (b.input || {}); } catch (_) { b.input = {}; } delete b._json; }
        if (b.type === 'thinking' && ui.live) { ui.live.thinking = false; if (ui.sheetOpen) updateLive(); }
        if (b.type === 'server_tool_use' && acts[ev.index]) { const a = acts[ev.index]; a.run = false; a.v = b.name === 'web_fetch' ? 'Read ' + (b.input && b.input.url ? domainOf(b.input.url) : 'a page') : 'Searched: ' + ((b.input && b.input.query) || 'the web'); if (ui.sheetOpen) updateLive(); }
        break;
      }
      case 'message_delta': stop = ev.delta && ev.delta.stop_reason || stop; if (ev.usage && ev.usage.output_tokens) usage.out = ev.usage.output_tokens; break;
      case 'error': { const e = new Error((ev.error && ev.error.message) || 'Stream error'); e.status = 500; throw e; }
    }
  };
  if (r.body && r.body.getReader) {
    const reader = r.body.getReader(); const dec = new TextDecoder(); let buf = '';
    for (;;) {
      const { done, value } = await reader.read(); if (done) break;
      buf += dec.decode(value, { stream: true }).replace(/\r\n/g, '\n');
      let i; while ((i = buf.indexOf('\n\n')) >= 0) {
        const chunk = buf.slice(0, i); buf = buf.slice(i + 2);
        const data = chunk.split('\n').filter(l => l.startsWith('data:')).map(l => l.slice(5).trimStart()).join('\n'); if (!data) continue;
        let ev; try { ev = JSON.parse(data); } catch (_) { continue; } handle(ev);
      }
    }
  } else { const j = await r.json(); for (const b of j.content || []) { blocks.push(b); if (b.type === 'text') liveText(b.text); } stop = j.stop_reason; }
  const content = blocks.filter(Boolean).map(b => { const o = { ...b }; delete o._json; if (o.type === 'text') { delete o.citations; } return o; }).filter(b => b.type !== 'text' || b.text);
  return { content, stop, usage };
}

/* ---------- other providers (text protocol) ---------- */
async function callTextProvider(ph, signal, testOnly) {
  const st = S.settings, prov = st.provider;
  const sys = testOnly ? 'Reply with the single word OK.' : systemPrompt(ph, 'text');
  const msgs = testOnly ? [{ role: 'user', text: 'ping' }] : history(ph);
  const lastImgs = !testOnly && msgs[msgs.length - 1].imgs ? await imagesB64(msgs[msgs.length - 1].imgs) : [];
  try {
    if (prov === 'gemini') {
      const key = st.keys.gemini; if (!key) throw new Error('Add your Gemini API key in Settings > AI.');
      const model = (st.models.gemini || 'gemini-flash-latest').trim();
      const contents = msgs.map((m, i) => ({ role: m.role === 'user' ? 'user' : 'model', parts: [...(i === msgs.length - 1 ? lastImgs.map(im => ({ inline_data: { mime_type: im.type, data: im.data } })) : []), { text: m.text }] }));
      const body = { systemInstruction: { parts: [{ text: sys }] }, contents, generationConfig: { temperature: 0.6, maxOutputTokens: 8192 } };
      const go = async withSearch => {
        const b = withSearch ? { ...body, tools: [{ google_search: {} }] } : body;
        const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, { method: 'POST', signal, headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key }, body: JSON.stringify(b) });
        const j = await r.json().catch(() => ({}));
        if (!r.ok) { const e = new Error((j.error && j.error.message) || `Gemini error ${r.status}`); e.status = r.status; throw e; }
        return j;
      };
      let j;
      try { j = await go(st.searchG && !testOnly); }
      catch (e) { if (st.searchG && !testOnly && e.status && e.status !== 401 && e.status !== 403 && e.name !== 'AbortError') j = await go(false); else throw e; }
      const c = (j.candidates || [])[0];
      if (!c) throw new Error((j.promptFeedback && j.promptFeedback.blockReason) ? 'Blocked: ' + j.promptFeedback.blockReason : 'Empty reply from Gemini.');
      const text = ((c.content && c.content.parts) || []).map(p => p.text || '').join('').trim();
      if (!text) throw new Error('Empty reply from Gemini' + (c.finishReason ? ` (${c.finishReason})` : '') + '.');
      const sources = ((c.groundingMetadata && c.groundingMetadata.groundingChunks) || []).map(g => g.web).filter(Boolean).map(w => ({ url: w.uri, title: w.title }));
      const u = j.usageMetadata || {};
      return { text, sources, usage: { in: u.promptTokenCount || 0, out: u.candidatesTokenCount || 0, cacheRead: u.cachedContentTokenCount || 0 } };
    }
    if (prov === 'openai') {
      const key = st.keys.openai; if (!key) throw new Error('Add your API key in Settings > AI.');
      const base = (st.openaiBase || 'https://openrouter.ai/api/v1').replace(/\/+$/, '');
      const om = msgs.map((m, i) => (i === msgs.length - 1 && lastImgs.length) ? { role: m.role, content: [...lastImgs.map(im => ({ type: 'image_url', image_url: { url: `data:${im.type};base64,${im.data}` } })), { type: 'text', text: m.text }] } : { role: m.role, content: m.text });
      const r = await fetch(base + '/chat/completions', { method: 'POST', signal, headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + key, 'HTTP-Referer': location.origin, 'X-Title': 'Blueprint' }, body: JSON.stringify({ model: (st.models.openai || '').trim(), messages: [{ role: 'system', content: sys }, ...om], temperature: 0.6 }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error((j.error && (j.error.message || j.error)) || `API error ${r.status}`);
      const text = (((j.choices || [])[0] || {}).message || {}).content || ''; if (!String(text).trim()) throw new Error('Empty reply.');
      const u = j.usage || {};
      return { text: String(text).trim(), sources: [], usage: { in: u.prompt_tokens || 0, out: u.completion_tokens || 0, cacheRead: 0 } };
    }
    throw new Error('No AI provider selected.');
  } catch (e) {
    if (e.name === 'AbortError') throw e;
    if (e instanceof TypeError) throw new Error('Network error. Check your connection, key or base URL. (' + e.message + ')');
    throw e;
  }
}
async function testAI() {
  const st = S.settings; const ctl = new AbortController(); const to = setTimeout(() => ctl.abort(), 30000);
  try {
    if (st.provider === 'anthropic') {
      const r = await fetch('https://api.anthropic.com/v1/messages', { method: 'POST', signal: ctl.signal, headers: { 'Content-Type': 'application/json', 'x-api-key': st.keys.anthropic, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' }, body: JSON.stringify({ model: st.models.anthropic === 'auto' ? SONNET : st.models.anthropic, max_tokens: 5, messages: [{ role: 'user', content: 'Reply OK' }] }) });
      const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error((j.error && j.error.message) || `Error ${r.status}`); return true;
    }
    await callTextProvider(viewPhase(), ctl.signal, true); return true;
  } finally { clearTimeout(to); }
}

/* ---------- tasks, deliverables, autopilot ---------- */
const PLAN_PROMPT = 'Plan this phase: set 3 to 7 concrete tasks with set_tasks. Mark who="ai" for research, analysis and writing you can do yourself, and who="you" for things only the founder can do (talk to people, sign up for accounts, spend money, make the final call). Then explain the plan in 2 to 4 sentences.';
function planTasks(ph) { if (ui.busy) return; ui.viewPhaseId = ph.id; send(PLAN_PROMPT, { auto: true, label: 'Planning tasks', phId: ph.id }); }
function makeDeliverable(ph, title, kind) {
  if (ui.busy) { toast('Wait for the current reply to finish'); return; }
  const how = kind === 'page'
    ? `Build it as a complete, polished, mobile-friendly single-file HTML page (inline CSS, no external scripts, real copy based on the board, a clear call to action) and save it with add_page in section "Deliverables".`
    : `Write it as a complete, ready-to-use document with add_doc (deliverable: true) in section "Deliverables". Base it on facts from the board and mark assumptions clearly.`;
  send(`Create the deliverable "${title}" for this phase. ${how} Then summarize it in 2 sentences and say what I should do with it.`, { auto: true, label: 'Deliverable: ' + title, phId: ph.id });
}
async function autopilot(phId) {
  if (ui.busy || ui.auto) return;
  const ph0 = phaseById(phId); if (!ph0) return;
  if (S.settings.provider === 'anthropic' && !ui.autoOk) {
    if (!await confirmBox('Run autopilot?', `Autopilot runs up to 9 Claude API turns on your key (${S.settings.models.anthropic === 'auto' ? 'Auto: Sonnet, Opus for big decisions' : S.settings.models.anthropic.replace(/^claude-/, '')}), each including the whole board. That costs real money. You can stop it any time.`, 'Run autopilot')) return;
    ui.autoOk = true;
  }
  ui.viewPhaseId = phId; renderBar(); if (!ui.sheetOpen) openSheet();
  if (S.settings.provider === 'bridge') {
    const t = ph0.tasks.filter(x => !x.done && x.who === 'ai');
    send(`Autopilot: ${ph0.tasks.length ? 'do every unfinished AI task below in this one reply' : 'plan this phase with set_tasks (who "ai" or "you"), then do every AI task in this same reply'}. Research thoroughly, put concrete findings on the board, and mark each finished task with complete_task.${t.length ? '\n' + t.map(x => `- ${x.text} [task ${x.id}]`).join('\n') : ''}`, { auto: true, label: 'Autopilot', phId });
    return;
  }
  ui.auto = { ph: phId, stop: false }; renderStrip(); updSend();
  let did = 0; const tried = new Set();
  try {
    if (!ph0.tasks.length) { const r = await send(PLAN_PROMPT, { auto: true, label: 'Autopilot: planning tasks', phId }); if (!r || r.err) return; }
    for (let i = 0; i < 8; i++) {
      if (!ui.auto || ui.auto.stop) break;
      const ph = phaseById(phId); if (!ph) break;
      const t = ph.tasks.find(x => !x.done && x.who === 'ai' && !tried.has(x.id)); if (!t) break;
      tried.add(t.id);
      const r = await send(`Autopilot task: "${t.text}" (task id ${t.id}). Do it now: research as needed, put concrete findings on the board (notes, docs, links, arrows), then call complete_task with id ${t.id}. Keep the chat reply to 2 to 3 sentences.`, { auto: true, label: 'Autopilot: ' + t.text, phId });
      if (!r || r.err) break;
      if (phaseById(phId)?.tasks.find(x => x.id === t.id)?.done) did++;
    }
  } finally {
    const stopped = ui.auto && ui.auto.stop; ui.auto = null; if (ui.sheetOpen) { renderStrip(); renderPhaseCard(); } updSend();
    const ph = phaseById(phId); const yours = ph ? ph.tasks.filter(x => !x.done && x.who !== 'ai').length : 0;
    toast(`${stopped ? 'Autopilot stopped' : 'Autopilot finished'}: ${did} task${did === 1 ? '' : 's'} done${yours ? `, ${yours} need${yours === 1 ? 's' : ''} you` : ''}.`, { ms: 6000 });
  }
}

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

/* =========================================================
   SYNC: private GitHub repo (blueprint.json + images/), 3-way merge per project.
   Lets the same board live on Mac + iPhone and lets Claude Code edit it.
   ========================================================= */
let syncTimer = null, syncing = false, syncQueued = false;
function stableStr(v) {
  if (v === null || typeof v !== 'object') return JSON.stringify(v);
  if (Array.isArray(v)) return '[' + v.map(stableStr).join(',') + ']';
  return '{' + Object.keys(v).filter(k => v[k] !== undefined).sort().map(k => JSON.stringify(k) + ':' + stableStr(v[k])).join(',') + '}';
}
function projHash(p) { const { view, ...rest } = p; return hashStr(stableStr(rest)); }
function utf8ToB64(s) { const b = new TextEncoder().encode(s); let out = ''; for (let i = 0; i < b.length; i += 0x8000) out += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000)); return btoa(out); }
function b64ToUtf8(b64) { const bin = atob(String(b64).replace(/\s/g, '')); const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return new TextDecoder().decode(u); }
function blobToB64Plain(blob) { return blobToB64(blob); }
const syncReady = () => !!(S && S.sync.enabled && S.sync.token && S.sync.owner && S.sync.repo);
const repoPath = () => `/repos/${encodeURIComponent(S.sync.owner)}/${encodeURIComponent(S.sync.repo)}`;
async function gh(path, { method = 'GET', body, raw, token } = {}) {
  const r = await fetch('https://api.github.com' + path, {
    method, cache: 'no-store',
    headers: { Authorization: 'Bearer ' + (token || S.sync.token), Accept: raw ? 'application/vnd.github.raw+json' : 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', ...(body ? { 'Content-Type': 'application/json' } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (r.status === 404) return { status: 404 };
  if (!r.ok) { const j = await r.json().catch(() => ({})); const e = new Error(j.message || ('GitHub error ' + r.status)); e.status = r.status; throw e; }
  return { status: r.status, data: raw ? await r.blob() : await r.json() };
}
async function readRemote() {
  const q = `?ref=${encodeURIComponent(S.sync.branch)}`;
  const r = await gh(`${repoPath()}/contents/${S.sync.path}${q}`);
  if (r.status === 404) return null;
  let text;
  if (r.data.content && r.data.encoding === 'base64') text = b64ToUtf8(r.data.content);
  else { const raw = await gh(`${repoPath()}/contents/${S.sync.path}${q}`, { raw: true }); text = await raw.data.text(); }
  let data; try { data = JSON.parse(text); } catch (e) { const er = new Error('blueprint.json in your repo is not valid JSON. Fix or revert the last commit.'); er.fatal = true; throw er; }
  if (!data || !Array.isArray(data.projects)) { const er = new Error('blueprint.json has no "projects" list.'); er.fatal = true; throw er; }
  return { sha: r.data.sha, data };
}
async function putFile(path, contentB64, sha, message) {
  const r = await gh(`${repoPath()}/contents/${path}`, { method: 'PUT', body: { message, content: contentB64, branch: S.sync.branch, ...(sha ? { sha } : {}) } });
  return r.data && r.data.content && r.data.content.sha;
}
function setSync(status, error = '') { S.sync.status = status; S.sync.error = error; renderBar(); if ($('#home').classList.contains('on')) renderHome(); const st = $('#syncStat'); if (st) st.innerHTML = syncStatHtml(); }
function scheduleSync(delay = 2500) { if (!syncReady()) return; clearTimeout(syncTimer); syncTimer = setTimeout(() => syncNow(), delay); }
function mergeRemote(R) {
  const base = S.sync.base || {}; const deleted = { ...S.deleted };
  for (const [k, t] of Object.entries(R.deleted || {})) deleted[k] = Math.max(deleted[k] || 0, t);
  const L = new Map(S.projects.map(p => [p.id, p])), RM = new Map(R.projects.filter(p => p && p.id).map(p => [p.id, p]));
  const out = []; let changedLocal = false; const conflicts = [];
  for (const id of new Set([...L.keys(), ...RM.keys()])) {
    const l = L.get(id), r = RM.get(id), b = base[id];
    if (deleted[id]) { const t = deleted[id]; if (!(l && (l.updatedAt || 0) > t) && !(r && (r.updatedAt || 0) > t)) { if (l) changedLocal = true; continue; } }
    if (l && !r) { if (b && projHash(l) === b) { changedLocal = true; continue; } out.push(l); continue; }
    if (r && !l) { out.push(migrateProject(r)); changedLocal = true; continue; }
    const lh = projHash(l), rh = projHash(r);
    const takeR = () => { const m = migrateProject(r); m.view = l.view; out.push(m); changedLocal = true; };
    if (lh === rh) out.push(l);
    else if (lh === b) takeR();
    else if (rh === b) out.push(l);
    else { conflicts.push(l.name); if ((r.updatedAt || 0) > (l.updatedAt || 0)) takeR(); else out.push(l); }
  }
  return { projects: out, deleted, changedLocal, conflicts };
}
function fileJson() { return JSON.stringify({ app: 'blueprint', v: 2, savedAt: Date.now(), activeProjectId: S.activeProjectId, deleted: S.deleted, projects: S.projects }, null, 1); }
async function syncNow({ manual, force } = {}) {
  if (!syncReady()) return;
  if (syncing || (!force && (ui.busy || (G && G.moved) || topModal()))) { syncQueued = true; clearTimeout(syncTimer); syncTimer = setTimeout(() => syncNow(), 4000); return; }
  if (!navigator.onLine) { setSync('err', 'Offline. Changes are saved here and will sync when you are back online.'); return; }
  syncing = true; syncQueued = false; setSync('busy');
  try {
    for (let attempt = 0; attempt < 3; attempt++) {
      const remote = await readRemote();
      if (remote) {
        const m = mergeRemote(remote.data);
        if (m.conflicts.length) await snapshot('Before sync merge');
        if (m.changedLocal) {
          const activeBefore = P() && projHash(P());
          S.projects = m.projects.length ? m.projects : S.projects; S.deleted = m.deleted;
          if (!S.projects.find(p => p.id === S.activeProjectId)) S.activeProjectId = S.projects[0].id;
          if (projHash(P()) !== activeBefore) { clearUndo(); ui.opSnaps.clear(); if (ui.sel && !getItem(ui.sel)) ui.sel = null; renderCanvas(); renderBar(); if (ui.sheetOpen && !ui.busy) renderChat(); if ($('#roadmap').classList.contains('on')) renderRoadmap(); }
          persist();
        } else S.deleted = m.deleted;
        if (m.conflicts.length) toast(`Edited in two places: kept the newer version of ${m.conflicts.join(', ')}. The other is in Settings > History.`, { ms: 8000 });
      }
      const remoteHashes = remote ? Object.fromEntries(remote.data.projects.filter(p => p && p.id).map(p => [p.id, projHash(p)])) : null;
      const same = remote && S.projects.length === Object.keys(remoteHashes).length && S.projects.every(p => remoteHashes[p.id] === projHash(p)) && stableStr(remote.data.deleted || {}) === stableStr(S.deleted);
      if (!same) {
        try { S.sync.sha = await putFile(S.sync.path, utf8ToB64(fileJson()), remote && remote.sha, `Blueprint sync from ${IOS ? 'iPhone' : 'browser'}`); }
        catch (e) { if ((e.status === 409 || e.status === 422) && attempt < 2) { await sleep(400); continue; } throw e; }
      } else if (remote) S.sync.sha = remote.sha;
      break;
    }
    S.sync.base = Object.fromEntries(S.projects.map(p => [p.id, projHash(p)]));
    S.sync.lastSync = Date.now(); persist();
    await syncImages();
    setSync('ok'); if (manual) toast('Synced');
  } catch (e) {
    console.warn('sync failed', e);
    const msg = e.status === 401 ? 'GitHub token is invalid or expired. Update it in Settings > Sync.' : e.status === 403 ? 'GitHub token lacks permission (needs Contents: read and write on the repo).' : e.status === 404 ? 'Repo not found. Check owner/name and token access.' : (e instanceof TypeError ? 'Network error while syncing.' : e.message);
    setSync('err', msg); if (manual || e.fatal) toast('Sync failed: ' + msg, { ms: 7000 });
  } finally { syncing = false; if (syncQueued) scheduleSync(1500); }
}
function allImageIds() {
  const ids = new Set();
  for (const p of S.projects) { for (const i of p.items) if (i.imgId) ids.add(i.imgId); for (const list of Object.values(p.chats || {})) for (const m of list) for (const id of (m.imgs || [])) ids.add(id); }
  return [...ids];
}
async function syncImages() {
  if (!idbOK) return; let n = 0;
  for (const id of allImageIds()) {
    if (S.sync.uploaded[id]) continue; if (n >= 6) { scheduleSync(3000); break; }
    let b = null; try { b = await DB.get('img', id); } catch (_) {} if (!b) continue;
    try { await putFile(`images/${id}.jpg`, await blobToB64(b), null, 'Blueprint photo'); n++; }
    catch (e) { if (e.status !== 422) throw e; }
    S.sync.uploaded[id] = 1;
  }
  if (n) persist();
}
async function pullImage(id) {
  if (!syncReady()) return null;
  const r = await gh(`${repoPath()}/contents/images/${id}.jpg?ref=${encodeURIComponent(S.sync.branch)}`, { raw: true });
  if (r.status === 404 || !r.data) return null;
  const b = new Blob([await r.data.arrayBuffer()], { type: 'image/jpeg' });
  try { await DB.set('img', id, b); } catch (_) {} S.sync.uploaded[id] = 1;
  return b;
}
async function uploadKit() {
  for (const [path, local] of [['CLAUDE.md', 'claude-kit/CLAUDE.md'], ['bp.mjs', 'claude-kit/bp.mjs'], ['README.md', 'claude-kit/README.md']]) {
    try {
      const ex = await gh(`${repoPath()}/contents/${path}?ref=${encodeURIComponent(S.sync.branch)}`);
      const txt = await (await fetch(local, { cache: 'no-store' })).text();
      if (ex.status === 404) await putFile(path, utf8ToB64(txt), null, 'Add Blueprint ' + path);
      else if (ex.data && ex.data.content && b64ToUtf8(ex.data.content) !== txt && /Blueprint kit/.test(b64ToUtf8(ex.data.content))) await putFile(path, utf8ToB64(txt), ex.data.sha, 'Update Blueprint ' + path);
    } catch (e) { console.warn('kit upload failed', path, e); }
  }
}
async function connectSync({ owner, repo, token }) {
  owner = owner.trim(); repo = repo.trim().replace(/^.*\//, ''); token = token.trim();
  if (!owner || !repo || !token) throw new Error('Fill in owner, repo and token.');
  const r = await gh(`/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`, { token });
  if (r.status === 404) throw new Error(`Can't see ${owner}/${repo}. Create it on GitHub (private), and give the token access to it.`);
  const info = r.data;
  if (!info.private && !(await confirmBox('This repo is PUBLIC', 'Anyone on the internet could read your whole board. Make it private on GitHub first. Continue anyway?', 'Use public repo', true))) throw new Error('Cancelled. Make the repo private, then connect.');
  if (info.permissions && !info.permissions.push) throw new Error('The token can read but not write this repo. Give it Contents: Read and write.');
  Object.assign(S.sync, { owner, repo, token, branch: info.default_branch || 'main', enabled: true, base: {}, sha: '', uploaded: {} });
  let remote = null; try { remote = await readRemote(); } catch (e) { if (!e.fatal) throw e; }
  if (remote && remote.data.projects.length) {
    const choice = await choose('Your repo already has a board', `It has ${remote.data.projects.length} project(s). On a new device, use the synced data. A copy of this device's data goes to Settings > History either way.`, [['remote', 'Use synced data'], ['merge', 'Merge both', 'blue']]);
    await snapshot('Before connecting sync');
    if (choice === 'remote') { S.projects = remote.data.projects.map(migrateProject); S.deleted = remote.data.deleted || {}; S.activeProjectId = remote.data.activeProjectId && S.projects.find(p => p.id === remote.data.activeProjectId) ? remote.data.activeProjectId : S.projects[0].id; S.sync.base = Object.fromEntries(S.projects.map(p => [p.id, projHash(p)])); clearUndo(); renderCanvas(); restoreView(); renderBar(); }
    else if (!choice) { S.sync.enabled = false; persist(); throw new Error('Cancelled.'); }
  }
  persist(); await uploadKit(); await syncNow({ manual: true, force: true });
}
function disconnectSync() { Object.assign(S.sync, { enabled: false, status: 'off', error: '' }); persist(); renderBar(); }
setInterval(() => { if (document.visibilityState === 'visible' && syncReady() && Date.now() - (S.sync.lastSync || 0) > 40000) syncNow(); }, 15000);
addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && syncReady()) syncNow(); else if (syncReady() && !syncing) { /* best effort push on leave */ } });
addEventListener('online', () => syncReady() && syncNow());

/* =========================================================
   SETTINGS, SEARCH, EXPORT, HISTORY
   ========================================================= */
const CLAUDE_MODELS = [['auto', 'Auto', 'Sonnet by default, Opus for big decisions'], ['claude-sonnet-5-5', 'Sonnet 5.5', 'best balance'], ['claude-opus-5-5', 'Opus 5.5', 'smartest, priciest']];
function syncStatHtml() {
  const s = S.sync;
  if (!s.enabled) return `<span class="syncdot"></span>Off. Board lives on this device only.`;
  return `<span class="syncdot ${s.status === 'ok' ? 'ok' : s.status === 'err' ? 'err' : s.status === 'busy' ? 'busy' : ''}"></span>${s.status === 'busy' ? 'Syncing…' : s.status === 'err' ? esc(s.error || 'Error') : `Synced ${ago(s.lastSync)} with <b>${esc(s.owner)}/${esc(s.repo)}</b>`}`;
}
function openSettings() {
  const st = S.settings; let prov = st.provider, theme = st.theme;
  const m = modal(`${head('Settings')}
    <label class="fld"><span>YOUR NAME</span><input class="inp" id="stName" value="${esc(st.name)}"></label>
    <div class="fld"><span>THEME</span><div class="seg" id="stTheme">${['auto', 'light', 'dark'].map(t => `<button class="${theme === t ? 'on' : ''}" data-t="${t}">${t[0].toUpperCase() + t.slice(1)}</button>`).join('')}</div></div>

    <div class="sect"><h3>${icon('sparkle', 16)} AI co-founder</h3>
    <div class="seg" id="stProv">${[['anthropic', 'Claude API'], ['bridge', 'Claude app (free)'], ['gemini', 'Gemini API'], ['openai', 'OpenRouter / OpenAI']].map(([k, l]) => `<button class="${prov === k ? 'on' : ''}" data-p="${k}">${l}</button>`).join('')}</div>
    <div id="provBox" style="margin-top:14px"></div>
    <p class="hint">All-time usage: ${fmtK(st.usage.in)} tokens in, ${fmtK(st.usage.out)} out${st.usage.cacheRead ? `, ${fmtK(st.usage.cacheRead)} served from cache (about 90% cheaper)` : ''}.</p></div>

    <div class="sect"><h3>${icon('cloud', 16)} Sync + Claude Code access</h3>
    <div class="statline" id="syncStat">${syncStatHtml()}</div>
    <div id="syncBox"></div></div>

    <div class="sect"><h3>${icon('history', 16)} Data</h3><div class="seg">
      <button id="stExp">${icon('download', 15)} Export backup</button><button id="stImp">${icon('upload', 15)} Import backup</button><button id="stHist">${icon('history', 15)} History</button><button id="stMd">${icon('md', 15)} Share as Markdown</button><button id="stSeed">Fresh Resell OS copy</button></div>
      <p class="hint" style="margin-top:10px" id="persistHint">Blueprint keeps automatic safety copies (History) every few hours and before risky changes.</p></div>

    <div class="sect install-only"><h3>${icon('download', 16)} Install on iPhone</h3><p class="hint">In Safari tap <b>Share</b>, then <b>Add to Home Screen</b>. It opens full screen like an app, works offline, and Safari won't clear its storage after 7 days of not visiting.</p></div>
    <div class="m-actions"><button class="b3 sm" id="stKeys">${icon('keyboard', 16)}Shortcuts</button><span class="sp"></span><button class="b3 sm blue" id="stSave">Done</button></div>`);
  const provBox = () => {
    const k = st.keys, mo = st.models; const box = $('#provBox', m);
    if (prov === 'bridge') { box.innerHTML = `<p class="hint">No key, no cost. Blueprint copies a full prompt (board, roadmap, tasks, chat) for you to paste into the Claude app, then you paste the reply back and the board updates. Autopilot runs as one big reply.</p>`; return; }
    if (prov === 'anthropic') {
      box.innerHTML = `<p class="hint"><b>Best mode.</b> Streams replies, searches the web, reads your photos, and edits the board directly with tools. Paid per use from <a href="https://console.anthropic.com/settings/keys" target="_blank" rel="noopener" class="lnk">console.anthropic.com</a>, separate from your Claude Pro plan.</p>
        <div class="warn"><b>Risk:</b> the key is stored in this browser on this device (never synced, never in backups). Anyone using this browser could read it. Set a monthly spend limit in the Anthropic console.</div>
        <label class="fld"><span>ANTHROPIC API KEY</span><input class="inp" id="stKey" type="password" autocomplete="off" value="${esc(k.anthropic)}" placeholder="sk-ant-…"></label>
        <div class="fld"><span>MODEL</span><div class="seg" id="stModelSeg">${CLAUDE_MODELS.map(([id, l, d]) => `<button class="${mo.anthropic === id ? 'on' : ''}" data-mid="${id}" title="${d}">${l}</button>`).join('')}</div>
        <input class="inp" id="stModel" value="${esc(mo.anthropic)}" style="margin-top:8px"><p class="hint" style="margin-top:6px"><b>Auto</b> uses Sonnet for everyday work and switches to Opus for big decisions: strategy, pricing, wedge and MVP scope, roadmaps, "should I…" questions and stress-tests. Each reply shows when Opus was used.</p></div>
        <label class="fld" style="display:flex;gap:10px;align-items:center"><input type="checkbox" id="stSearch" ${st.searchA ? 'checked' : ''} style="width:20px;height:20px"><span style="margin:0">Web search (Anthropic charges per search)</span></label>
        <button class="b3 sm" id="stTest">Test connection</button> <span id="stTestR" class="hint"></span>`;
    } else {
      const map = { gemini: ['gemini', 'Gemini API key', 'Free key at aistudio.google.com. Free-tier limits apply, and Google uses free-tier prompts to improve its products, so keep secrets off the board. "gemini-flash-latest" always points at the current Flash model.'], openai: ['openai', 'API key', 'OpenRouter has free models: copy any model id ending in ":free" from openrouter.ai/models. Works with any OpenAI-compatible endpoint.'] }[prov];
      box.innerHTML = `<div class="warn"><b>Risk:</b> the key is stored in this browser on this device. Anyone using this browser can read it. Never commit it to GitHub.</div>
        <label class="fld"><span>${map[1].toUpperCase()}</span><input class="inp" id="stKey" type="password" autocomplete="off" value="${esc(k[map[0]])}" placeholder="Paste key"></label>
        <p class="hint">${map[2]}</p>
        ${prov === 'openai' ? `<label class="fld"><span>BASE URL</span><input class="inp" id="stBase" value="${esc(st.openaiBase)}"></label>` : ''}
        <label class="fld"><span>MODEL</span><input class="inp" id="stModel" value="${esc(mo[map[0]])}"></label>
        ${prov === 'gemini' ? `<label class="fld" style="display:flex;gap:10px;align-items:center"><input type="checkbox" id="stSearch" ${st.searchG ? 'checked' : ''} style="width:20px;height:20px"><span style="margin:0">Web search (Google Search grounding needs a paid Gemini key)</span></label>` : ''}
        <button class="b3 sm" id="stTest">Test connection</button> <span id="stTestR" class="hint"></span>`;
    }
    const seg = $('#stModelSeg', m); if (seg) seg.addEventListener('click', e => { const b = e.target.closest('[data-mid]'); if (!b) return; $('#stModel', m).value = b.dataset.mid; $$('[data-mid]', m).forEach(x => x.classList.toggle('on', x === b)); collect(); });
    $('#stTest', m).onclick = async () => { collect(); const r = $('#stTestR', m); r.textContent = ' Testing…'; r.style.color = ''; try { await testAI(); r.textContent = ' Connected.'; r.style.color = 'var(--greenD)'; } catch (e) { r.textContent = ' ' + e.message; r.style.color = 'var(--red)'; } };
  };
  const syncBox = () => {
    const s = S.sync, box = $('#syncBox', m);
    if (s.enabled) {
      box.innerHTML = `<p class="hint">Your Mac and iPhone share this board. Claude Code can edit it: open the <b>${esc(s.repo)}</b> repo in Claude Code and ask, for example, "research Vendoo's API and add notes to Competition". The repo's CLAUDE.md teaches it how.</p>
        <div class="m-actions" style="margin-top:6px"><button class="b3 sm" id="syOff">Turn off</button><span class="sp"></span><button class="b3 sm blue" id="syNow">${icon('refresh', 16)}Sync now</button></div>`;
      $('#syNow', m).onclick = () => syncNow({ manual: true, force: true });
      $('#syOff', m).onclick = () => { disconnectSync(); syncBox(); $('#syncStat', m).innerHTML = syncStatHtml(); };
      return;
    }
    box.innerHTML = `<p class="hint">Keeps one board across your Mac and iPhone, keeps full version history in git, and lets Claude Code edit the board. Free, uses a private GitHub repo.</p>
      <ol class="hint" style="padding-left:18px;margin:0 0 12px">
        <li><a class="lnk" href="https://github.com/new?name=blueprint-data&visibility=private" target="_blank" rel="noopener">Create a private repo</a> named <code class="inl">blueprint-data</code> (choose Private).</li>
        <li><a class="lnk" href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener">Create a fine-grained token</a>: Repository access, Only select repositories, pick <code class="inl">blueprint-data</code>. Permissions, Contents: Read and write. Expiration up to a year.</li>
        <li>Paste it below. Do the same on your other device with the same token.</li></ol>
      <div class="warn"><b>Risk:</b> the token is saved in this browser. It can only touch that one repo if you scope it as above. Never give it access to all repositories.</div>
      <div style="display:flex;gap:8px"><label class="fld" style="flex:1"><span>OWNER</span><input class="inp" id="syOwner" value="${esc(s.owner || 'M14Mason')}" autocapitalize="off"></label><label class="fld" style="flex:1"><span>REPO</span><input class="inp" id="syRepo" value="${esc(s.repo || 'blueprint-data')}" autocapitalize="off"></label></div>
      <label class="fld"><span>TOKEN</span><input class="inp" id="syTok" type="password" autocomplete="off" value="${esc(s.token)}" placeholder="github_pat_…"></label>
      <button class="b3 sm blue" id="syGo">${icon('cloud', 16)}Connect</button> <span class="hint" id="syR"></span>`;
    $('#syGo', m).onclick = async () => {
      const r = $('#syR', m); r.textContent = ' Connecting…'; r.style.color = '';
      try { await connectSync({ owner: $('#syOwner', m).value, repo: $('#syRepo', m).value, token: $('#syTok', m).value }); syncBox(); $('#syncStat', m).innerHTML = syncStatHtml(); }
      catch (e) { r.textContent = ' ' + e.message; r.style.color = 'var(--red)'; }
    };
  };
  const collect = () => {
    st.name = $('#stName', m).value.trim() || 'Me'; st.provider = prov; st.theme = theme;
    const key = $('#stKey', m);
    if (key) { st.keys[prov] = key.value.trim(); const mi = $('#stModel', m); if (mi) st.models[prov] = mi.value.trim() || st.models[prov]; }
    const b = $('#stBase', m); if (b) st.openaiBase = b.value.trim();
    const s = $('#stSearch', m); if (s) { if (prov === 'anthropic') st.searchA = s.checked; else st.searchG = s.checked; }
    persist(); applyTheme(); renderBar();
  };
  provBox(); syncBox();
  $('#stProv', m).addEventListener('click', e => { const b = e.target.closest('[data-p]'); if (!b) return; collect(); prov = b.dataset.p; $$('#stProv button', m).forEach(x => x.classList.toggle('on', x === b)); provBox(); collect(); });
  $('#stTheme', m).addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (!b) return; theme = b.dataset.t; $$('#stTheme button', m).forEach(x => x.classList.toggle('on', x === b)); collect(); });
  $('#stSave', m).onclick = () => { collect(); m.close(); if (ui.sheetOpen) renderChat(); };
  $('#stExp', m).onclick = exportBackup; $('#stImp', m).onclick = importBackup; $('#stHist', m).onclick = () => { collect(); m.close(); setTimeout(openHistory, 200); };
  $('#stMd', m).onclick = () => shareText(P().name, projectMarkdown(P()));
  $('#stSeed', m).onclick = () => { const sp = makeSeedProject(); sp.name += ' (fresh)'; S.projects.push(migrateProject(sp)); applyPatches(); save(); toast('Added a fresh copy. Find it in Projects.', { action: 'Open', fn: () => { m.close(); switchProject(sp.id); } }); };
  $('#stKeys', m).onclick = () => { collect(); m.close(); setTimeout(showShortcuts, 200); };
  m.addEventListener('change', e => { if (!e.target.closest('#syncBox')) collect(); });
  if (navigator.storage && navigator.storage.persisted) navigator.storage.persisted().then(p => { const h = $('#persistHint', m); if (h && !p && !STANDALONE) h.innerHTML += ' <b>Tip:</b> add Blueprint to your Home Screen so the browser never clears it.'; });
}
function applyTheme() {
  const t = S.settings.theme; const dark = t === 'dark' || (t === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  $('meta[name=theme-color]').content = dark ? '#16171a' : '#f2f2f2';
  if (ui.sel) buildToolbar();
}
matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', applyTheme);
async function exportBackup() {
  const data = JSON.parse(JSON.stringify({ projects: S.projects, deleted: S.deleted, activeProjectId: S.activeProjectId, settings: { name: S.settings.name, theme: S.settings.theme } }));
  const images = {};
  for (const id of allImageIds()) { const b = await loadImgBlob(id).catch(() => null); if (b) images[id] = await blobToB64(b); }
  const blob = new Blob([JSON.stringify({ app: 'blueprint', v: 2, exportedAt: new Date().toISOString(), data, images })], { type: 'application/json' });
  const name = `blueprint-backup-${new Date().toISOString().slice(0, 10)}.json`;
  if (IOS && navigator.canShare && navigator.canShare({ files: [new File([blob], name, { type: 'application/json' })] })) shareFile(new File([blob], name, { type: 'application/json' }), 'Blueprint backup');
  else downloadBlob(blob, name);
  toast('Backup ready (API keys and tokens left out)');
}
function importBackup() {
  const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'application/json,.json';
  inp.onchange = async () => {
    const f = inp.files[0]; if (!f) return;
    try {
      const j = JSON.parse(await f.text()); const d = j.data || j; if (!Array.isArray(d.projects)) throw new Error('Not a Blueprint backup');
      await snapshot('Before import');
      for (const [id, b64] of Object.entries(j.images || {})) { try { const bin = atob(b64); const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); await DB.set('img', id, new Blob([u], { type: 'image/jpeg' })); } catch (_) {} }
      let added = 0;
      for (const p of d.projects) { if (!p || !Array.isArray(p.items)) continue; const c = JSON.parse(JSON.stringify(p)); if (S.projects.some(x => x.id === c.id)) { c.id = uid(); c.name += ' (imported)'; } S.projects.push(migrateProject(c)); added++; }
      save(true); toast(`Imported ${added} project${added === 1 ? '' : 's'}. Nothing was overwritten.`); if ($('#home').classList.contains('on')) renderHome();
    } catch (e) { toast('Import failed: ' + e.message); }
  };
  inp.click();
}
async function openHistory() {
  let list = []; try { list = (await DB.get('kv', 'snaps')) || []; } catch (_) {}
  const m = modal(`${head('History')}<p class="hint" style="margin-top:-4px">Automatic safety copies on this device. Restoring first saves your current state here too.</p>
    ${list.length ? list.map((s, i) => { let n = 0; try { n = JSON.parse(s.data).projects.length; } catch (_) {} return `<div class="snap"><span><b>${new Date(s.ts).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}</b><br><small style="color:var(--ink2)">${esc(s.reason || '')} · ${n} project${n === 1 ? '' : 's'}</small></span><button class="b3 sm" data-i="${i}">Restore</button></div>`; }).join('') : '<p class="hint">No copies yet. One is made automatically every few hours.</p>'}
    <div class="m-actions"><button class="b3 sm" id="hsNow">Save a copy now</button><span class="sp"></span><button class="b3 sm" data-close>Close</button></div>`);
  $('#hsNow', m).onclick = async () => { await snapshot('Manual'); m.close(); openHistory(); };
  m.addEventListener('click', async e => {
    const b = e.target.closest('[data-i]'); if (!b) return; const s = list[+b.dataset.i];
    if (!await confirmBox('Restore this copy?', 'Your current projects are replaced by this copy. The current state is saved to History first, so you can switch back.', 'Restore')) return;
    await snapshot('Before restore');
    const d = JSON.parse(s.data); S.projects = d.projects.map(migrateProject); S.deleted = d.deleted || {}; S.activeProjectId = d.activeProjectId && S.projects.find(p => p.id === d.activeProjectId) ? d.activeProjectId : S.projects[0].id;
    for (const p of S.projects) p.updatedAt = Date.now();
    clearUndo(); ui.sel = null; save(true); renderCanvas(); restoreView(); renderBar(); m.close(); toast('Restored');
  });
}
function showShortcuts() {
  modal(`${head('Shortcuts & gestures')}<div class="kbd">
    <kbd>Drag empty space</kbd><span>Pan (two fingers on a trackpad)</span><kbd>Pinch / Ctrl + scroll</kbd><span>Zoom</span>
    <kbd>Double-tap empty</kbd><span>New note there</span><kbd>Long-press empty</kbd><span>Add menu (note, photo, link…)</span>
    <kbd>Tap item</kbd><span>Select · double-tap to open</span><kbd>Drag section title</kbd><span>Move the section with its notes</span>
    <kbd>Arrow button</kbd><span>Connect two items</span><kbd>Corner dot</kbd><span>Resize (Shift keeps it square)</span>
    <kbd>Paste / drop</kbd><span>Photos, links or text become items</span><kbd>Pull the chat bar</kbd><span>Open or close the chat</span>
    <kbd>N</kbd><span>New note</span><kbd>S</kbd><span>New section</span><kbd>Enter</kbd><span>Edit selected</span>
    <kbd>Ctrl/⌘ D</kbd><span>Duplicate</span><kbd>Delete</kbd><span>Delete selected</span><kbd>Ctrl/⌘ Z</kbd><span>Undo (Shift to redo)</span>
    <kbd>/ or Ctrl/⌘ K</kbd><span>Search</span><kbd>R</kbd><span>Roadmap</span><kbd>C</kbd><span>Chat</span><kbd>A</kbd><span>Autopilot</span><kbd>1</kbd><span>Fit board</span><kbd>Esc</kbd><span>Close / deselect</span></div>`);
}
function openSearch() {
  const m = modal(`${head('Search the board')}<input class="inp" id="sq" placeholder="Search notes, docs, links, sections" autocomplete="off" enterkeyhint="search"><div id="sres" style="margin-top:10px;max-height:55vh;overflow:auto"></div>`);
  const q = $('#sq', m), res = $('#sres', m); let hits = [], idx = 0;
  const textOf = h => h.type === 'section' ? h.title : h.type === 'doc' ? h.title + ': ' + h.body.replace(/\n/g, ' ') : h.type === 'page' ? h.title : h.type === 'link' ? h.title + ' ' + h.url : h.type === 'image' ? (h.caption || 'Photo') : h.text.replace(/\n/g, ' ');
  const run = () => {
    const t = q.value.trim().toLowerCase(); idx = 0;
    if (!t) { res.innerHTML = '<p class="hint" style="margin:8px 4px">Type to search everything on this board.</p>'; hits = []; return; }
    hits = P().items.filter(i => textOf(i).toLowerCase().includes(t)).slice(0, 60);
    const hl = s => { const i = s.toLowerCase().indexOf(t); if (i < 0) return esc(s.slice(0, 140)); const a = Math.max(0, i - 50); return (a ? '…' : '') + esc(s.slice(a, i)) + '<mark>' + esc(s.slice(i, i + t.length)) + '</mark>' + esc(s.slice(i + t.length, i + t.length + 90)); };
    res.innerHTML = hits.length ? hits.map((h, i) => { const s = h.sec && getItem(h.sec); const kind = { section: 'Section', doc: h.deliverable ? 'Deliverable' : 'Document', page: 'Web page', link: 'Link', image: 'Photo' }[h.type] || (NOTE_LABEL[h.color] || 'Note');
      return `<button class="search-r ${i === 0 ? 'on' : ''}" data-i="${i}"><small>${esc(kind)}${h.type !== 'section' ? ' · ' + esc(s ? s.title : 'No section') : ''}</small>${hl(textOf(h))}</button>`; }).join('') : '<p class="hint" style="margin:8px 4px">No matches.</p>';
  };
  const pick = i => { const h = hits[i]; if (!h) return; m.close(); if (ui.sheetOpen && innerWidth < 900) closeSheet(); select(h.id); focusItems([h.id]); };
  q.addEventListener('input', run);
  q.addEventListener('keydown', e => {
    if (e.key === 'Enter') { e.preventDefault(); pick(idx); }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); idx = clamp(idx + (e.key === 'ArrowDown' ? 1 : -1), 0, hits.length - 1); $$('.search-r', res).forEach((b, i) => b.classList.toggle('on', i === idx)); $$('.search-r', res)[idx]?.scrollIntoView({ block: 'nearest' }); }
  });
  res.addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (b) pick(+b.dataset.i); });
  run(); setTimeout(() => q.focus(), 60);
}
function confetti() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const c = $('#confetti'); c.classList.remove('hide'); const dpr = Math.min(2, devicePixelRatio || 1);
  c.width = innerWidth * dpr; c.height = innerHeight * dpr; const x = c.getContext('2d'); x.scale(dpr, dpr);
  const cols = ['#58b4ea', '#79c843', '#f6cf4e', '#f6a04d', '#c58cf2', '#ff7a90'];
  const ps = Array.from({ length: 90 }, () => ({ x: innerWidth / 2 + (Math.random() - .5) * 80, y: innerHeight * .42, vx: (Math.random() - .5) * 13, vy: -Math.random() * 13 - 5, r: Math.random() * 6 + 4, a: Math.random() * 6, va: (Math.random() - .5) * .4, c: cols[Math.random() * cols.length | 0] }));
  const t0 = performance.now();
  const f = now => { const t = now - t0; x.clearRect(0, 0, innerWidth, innerHeight);
    for (const p of ps) { p.vy += .42; p.vx *= .985; p.x += p.vx; p.y += p.vy; p.a += p.va; x.save(); x.translate(p.x, p.y); x.rotate(p.a); x.globalAlpha = Math.max(0, 1 - t / 1500); x.fillStyle = p.c; x.fillRect(-p.r / 2, -p.r / 4, p.r, p.r / 2); x.restore(); }
    if (t < 1500) requestAnimationFrame(f); else c.classList.add('hide'); };
  requestAnimationFrame(f);
}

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

/* =========================================================
   WIRING + BOOT
   ========================================================= */
$('#bSearch').innerHTML = icon('search'); $('#bUndo').innerHTML = icon('undo'); $('#bRedo').innerHTML = icon('redo'); $('#bMore').innerHTML = icon('more', 22);
$('#bAdd').innerHTML = icon('plus', 28, 2.6); $('#bPlus').innerHTML = icon('plus', 22, 2.4);
$('#bZoomIn').innerHTML = icon('plus', 18); $('#bZoomOut').innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M5 12h14"/></svg>';
$('#bSearch').onclick = openSearch; $('#bUndo').onclick = undo; $('#bRedo').onclick = redo;
$('#bZoomIn').onclick = () => zoomAt(innerWidth / 2, innerHeight / 2, view.z * 1.25);
$('#bZoomOut').onclick = () => zoomAt(innerWidth / 2, innerHeight / 2, view.z / 1.25);
$('#zLabel').onclick = () => fitAll();
$('#projChip').onclick = openHome;
$('#bAdd').onclick = e => { const r = e.currentTarget.getBoundingClientRect(); openAddMenu(r.left - 100, r.top - 430); };
$('#bMore').onclick = e => {
  const r = e.currentTarget.getBoundingClientRect();
  menu(r.right - 120, r.bottom + 8, [
    [icon('map') + 'Roadmap', openRoadmap, 'R'], [icon('bolt') + 'Autopilot this phase', () => autopilot(P().currentPhaseId), 'A'], [icon('fit') + 'Fit board to screen', () => fitAll(), '1'],
    [icon('frame') + 'New section', () => newSectionAt(null), 'S'], [icon('grid') + 'Tidy every section', async () => { if (await confirmBox('Tidy every section?', 'Re-arranges all notes into neat grids. You can undo.', 'Tidy')) mutate(() => sections().forEach(tidy)); }],
    '-', [icon('share') + 'Share board as Markdown', () => shareText(P().name, projectMarkdown(P()))], [icon('download') + 'Export backup', exportBackup], [icon('history') + 'History', openHistory],
    ...(S.sync.enabled ? [[icon('refresh') + 'Sync now', () => syncNow({ manual: true, force: true })]] : []),
    '-', [icon('home') + 'Today & projects', openHome], [icon('sliders') + 'Settings', openSettings], [icon('keyboard') + 'Shortcuts & gestures', showShortcuts],
  ]);
};
addEventListener('keydown', e => {
  const typing = e.target.closest && e.target.closest('input,textarea,select,[contenteditable]');
  if (e.key === 'Escape') {
    const tm = topModal(); if (tm) { tm.close(); return; }
    if ($$('.menu').length) return closeMenus();
    if (ui.connectFrom) return cancelConnect();
    if ($('#roadmap').classList.contains('on')) return closeRoadmap();
    if ($('#home').classList.contains('on')) return closeHome();
    if (ui.sheetOpen) return closeSheet();
    return select(null);
  }
  if (typing || topModal()) return;
  if (e.key === ' ' && !e.repeat) { spaceDown = true; vp.style.cursor = 'grab'; }
  const mod = e.metaKey || e.ctrlKey; const k = e.key.toLowerCase();
  if (mod && k === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); return; }
  if (mod && k === 'y') { e.preventDefault(); redo(); return; }
  if (mod && k === 'k') { e.preventDefault(); openSearch(); return; }
  if (mod && k === 'd') { e.preventDefault(); const it = ui.sel && getItem(ui.sel); if (it) duplicate(it); return; }
  if (mod || e.altKey) return;
  const it = ui.sel && getItem(ui.sel);
  const ed = ui.selEdge && P().edges.find(x => x.id === ui.selEdge);
  if ((e.key === 'Delete' || e.key === 'Backspace') && ed) { e.preventDefault(); mutate(p => { p.edges = p.edges.filter(x => x !== ed); }); ui.selEdge = null; hideToolbar(); }
  else if ((e.key === 'Delete' || e.key === 'Backspace') && it) { e.preventDefault(); deleteItem(it); }
  else if (e.key === 'Enter' && it) { e.preventDefault(); openEditor(it); }
  else if (k === 'n') { e.preventDefault(); newNoteAt(null); }
  else if (k === 's') { e.preventDefault(); newSectionAt(null); }
  else if (k === '/') { e.preventDefault(); openSearch(); }
  else if (k === 'r') openRoadmap();
  else if (k === 'a') autopilot(P().currentPhaseId);
  else if (k === 'c') { e.preventDefault(); openSheet(true); }
  else if (k === '1') fitAll();
  else if (it && e.key.startsWith('Arrow')) {
    e.preventDefault(); const d = e.shiftKey ? 40 : 8; const dx = e.key === 'ArrowLeft' ? -d : e.key === 'ArrowRight' ? d : 0, dy = e.key === 'ArrowUp' ? -d : e.key === 'ArrowDown' ? d : 0;
    mutate(() => { const grp = it.type === 'section' ? [it, ...kidsOf(it.id)] : [it]; grp.forEach(g => { g.x += dx; g.y += dy; }); });
  }
});
addEventListener('keyup', e => { if (e.key === ' ') { spaceDown = false; vp.style.cursor = ''; } });
addEventListener('resize', () => { positionToolbar(); setVH(); });
function setVH() {
  const vv = window.visualViewport; const h = vv ? vv.height : innerHeight;
  document.documentElement.style.setProperty('--vh', h + 'px');
  const sh = $('#sheet');
  if (vv && ui.sheetOpen && innerWidth < 900) { const off = Math.max(0, innerHeight - vv.height - vv.offsetTop); sh.style.bottom = off ? off + 'px' : ''; }
  else sh.style.bottom = '';
}
window.visualViewport && visualViewport.addEventListener('resize', setVH);
window.visualViewport && visualViewport.addEventListener('scroll', setVH);
function restoreView() {
  const p = P();
  if (p.view && isFinite(p.view.z) && isFinite(p.view.x)) { view = { ...p.view }; applyView(); return; }
  if (innerWidth < 700) { const first = sections()[0]; if (first) { fitRect({ x: first.x - 16, y: first.y - 64, w: first.w + 32, h: first.h + 80 }, { animate: false, maxZ: 0.9, pad: 12, top: true }); return; } }
  fitAll(false);
}
function installTip() {
  if (STANDALONE || !IOS || S.settings.tipSeen) return;
  const t = document.createElement('div'); t.className = 'tip';
  t.innerHTML = `<span>${icon('download', 22)}</span><span style="flex:1">Install Blueprint: tap <b>Share</b> then <b>Add to Home Screen</b>. Full screen, offline, and your data won't get cleared.</span><button>Got it</button>`;
  document.body.appendChild(t); t.querySelector('button').onclick = () => { t.remove(); S.settings.tipSeen = true; persist(); };
}
function handleLaunchAction() {
  const a = new URLSearchParams(location.search).get('action'); if (!a) return;
  history.replaceState(null, '', location.pathname);
  if (a === 'note') setTimeout(() => newNoteAt(null), 300);
  else if (a === 'chat') setTimeout(() => openSheet(true), 300);
  else if (a === 'photo') setTimeout(() => pickPhotos(files => files.forEach(f => addImageFromFile(f))), 300);
  else if (a === 'today') openHome();
}

/* ---------- boot ---------- */
(async () => {
  await load(); applyTheme(); setVH();
  renderCanvas(); restoreView(); renderBar(); updUndo(); updSend();
  pendingToasts.forEach(m => toast(m, { ms: 6000 }));
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { fitCache.clear(); for (const [, el] of els) el._h = null; renderCanvas(); });
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  maybeAutoSnapshot(); installTip(); handleLaunchAction();
  if (syncReady()) setTimeout(async () => { await syncNow({ force: true }); applyPatches(); }, 800);
  else applyPatches();
  window.__bp = { get S() { return S; }, ui, P, view: () => view, getItem, runAI, parseReply, undo, redo, fitAll, completePhase, openRoadmap, openSheet, closeSheet, openHome, syncNow, mergeRemote, projHash, autopilot, send, execOpRaw, newCtx, boardOp, renderCanvas, snapshot, DB, applyPatches, focusItems };
})();
})();
