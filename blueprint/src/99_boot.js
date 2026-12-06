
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
