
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
