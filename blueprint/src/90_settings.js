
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
