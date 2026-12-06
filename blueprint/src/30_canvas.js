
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
