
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
