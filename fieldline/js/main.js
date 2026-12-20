'use strict';
/* App shell: tabs, bottom sheet, map tab, startup */

F.ui = {
  tab: 'map', state: 'half',
  TABS: [['map', 'Map', 'map'], ['wild', 'Wild', 'paw'], ['sky', 'Sky', 'sun'], ['log', 'Log', 'log'], ['tools', 'Tools', 'tool']],
  sheet(st) {
    this.state = st;
    document.body.dataset.sheet = st;
    const s = F.$('#sheet');
    s.classList.toggle('closed', st === 'closed');
    s.classList.toggle('full', st === 'full');
  },
  go(tab) {
    if (tab === this.tab && this.state !== 'closed') { this.sheet('closed'); return; }
    this.tab = tab;
    F.$$('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
    if (this.state === 'closed') this.sheet('half');
    this.refresh();
  },
  refresh() {
    const p = F.$('#panel');
    const r = { map: () => this.renderMap(p), wild: () => F.wild.render(p), sky: () => F.sky.render(p), log: () => F.log.render(p), tools: () => F.tools.render(p) }[this.tab];
    try { r && r(); } catch (e) { console.error(e); p.innerHTML = '<p class="mut">Something went wrong drawing this tab.</p>'; }
  },
  layers() {
    const st = F.state.settings;
    const c = F.modal(`<div class="row between"><h3>Map style</h3><button class="btn sm" id="lyClose">Done</button></div>
      <div class="ly-grid">${[['hybrid', 'Satellite + roads', 'linear-gradient(135deg,#3d5a3a,#6b7f4f 60%,#e0d6b8 61%,#e0d6b8 64%,#556b45 65%)'], ['sat', 'Satellite', 'linear-gradient(135deg,#2f4a2e,#5f7448,#8a8a62)'], ['topo', 'USGS topo', 'repeating-radial-gradient(circle at 30% 60%,#f3efe0 0 6px,#c9b88f 7px 8px)'], ['street', 'Street', 'linear-gradient(90deg,#f2efe9 45%,#fff 45% 55%,#f2efe9 55%)']].map(([k, t, bg]) => `<button class="ly ${st.basemap === k ? 'on' : ''}" data-b="${k}"><span style="background:${bg}"></span>${t}</button>`).join('')}</div>
      <h3 style="margin-top:14px">On the map</h3>
      <label class="tog"><span>Neighbor parcel lines</span><input type="checkbox" id="lyPar" ${st.showParcels ? 'checked' : ''}></label>
      <label class="tog"><span>Wildlife sightings</span><input type="checkbox" id="lyWild" ${st.showWild ? 'checked' : ''}></label>
      <label class="tog"><span>Line to nearest boundary</span><input type="checkbox" id="lyLine" ${st.showEdgeLine ? 'checked' : ''}></label>`);
    F.$('#lyClose', c).onclick = F.closeModal;
    F.$$('.ly', c).forEach(b => b.onclick = () => { F.setBase(b.dataset.b); F.saveSettings(); F.$$('.ly', c).forEach(x => x.classList.toggle('on', x === b)); });
    F.$('#lyPar', c).onchange = e => { F.parcels.toggle(e.target.checked); F.saveSettings(); };
    F.$('#lyWild', c).onchange = e => { st.showWild = e.target.checked; F.wild.draw(); F.saveSettings(); };
    F.$('#lyLine', c).onchange = e => { st.showEdgeLine = e.target.checked; F.saveSettings(); F.boundary.check(); };
  },
  renderMap(el) {
    const s = F.state, h = s.home, st = s.settings;
    const lvl = F.$('#stDot').className.replace('dot', '').trim();
    el.innerHTML = `
      ${h ? `<div class="row between"><h2>My parcel</h2><span class="badge">${h.source === 'manual' ? 'hand-drawn' : h.source === 'import' ? 'imported' : 'county data'}</span></div>
        <div class="card" style="border-color:${lvl === 'bad' ? 'var(--bad)' : lvl === 'warn' ? 'var(--warn)' : 'var(--line)'}">
          <div class="big" style="font-size:26px">${F.esc(F.$('#stText').textContent)}</div><div class="small">${F.esc(F.$('#stSub').textContent)}</div></div>
        <div class="card">${F.parcels.infoHTML({ properties: h.props, geometry: h.geometry })}</div>
        <div class="row"><button class="btn" id="mZoom">Zoom to parcel</button><button class="btn" id="mChange">Change</button><button class="btn" id="mWalk">Walk the line</button></div>`
      : `<h2>Set your parcel</h2><p class="mut">Finds your parcel from Marin or San Diego County public parcel maps. Somewhere else? Draw it or import a KML.</p>
        <div class="row" style="flex-wrap:nowrap"><input type="text" id="mAddr" value="${F.esc(st.address)}" placeholder="Street address, city" autocomplete="street-address"><button class="btn pri" id="mFind">Find</button></div>
        <div class="row" style="margin-top:8px"><button class="btn" id="mDraw">Draw it</button><button class="btn" id="mTap">Tap it on the map</button></div>`}
      <div class="card"><h3>Map layers</h3>
        <div class="chips">${[['hybrid', 'Satellite + roads'], ['sat', 'Satellite'], ['topo', 'USGS topo'], ['street', 'Street']].map(([k, t]) => `<button class="chip ${st.basemap === k ? 'on' : ''}" data-b="${k}">${t}</button>`).join('')}</div>
        <label class="row"><input type="checkbox" id="mPar" ${st.showParcels ? 'checked' : ''}> Neighbor parcel lines (zoom in close)</label>
        <label class="row"><input type="checkbox" id="mWild" ${st.showWild ? 'checked' : ''}> Wildlife sightings</label></div>
      <p class="small">Tap any parcel for its info. Long-press to drop a waypoint. Orange dots are your corners.</p>`;
    const on = (id, fn) => { const e = F.$(id, el); if (e) e.onclick = fn; };
    on('#mZoom', () => { F.home.zoom(); this.sheet('closed'); });
    on('#mChange', () => { F.ui.go('tools'); setTimeout(() => F.$('#sAddr')?.focus(), 100); });
    on('#mWalk', () => { F.tools.setTarget(s.edge?.pt ? { type: 'edge', name: 'Nearest boundary point', pt: s.edge.pt } : null); this.go('tools'); });
    on('#mFind', () => { st.address = F.$('#mAddr', el).value.trim(); F.saveSettings(); F.home.search(st.address); });
    on('#mDraw', () => F.tools.startDraw());
    on('#mTap', () => { this.sheet('closed'); F.toast('Zoom in and tap your parcel'); });
    F.$$('[data-b]', el).forEach(b => b.onclick = () => { F.setBase(b.dataset.b); F.saveSettings(); this.renderMap(el); });
    F.$('#mPar', el).onchange = e => { F.parcels.toggle(e.target.checked); F.saveSettings(); };
    F.$('#mWild', el).onchange = e => { st.showWild = e.target.checked; F.wild.draw(); F.saveSettings(); };
  }
};

(async function start() {
  /* tabs + floating buttons */
  F.$('#tabs').innerHTML = F.ui.TABS.map(([k, t, i]) => `<button data-tab="${k}" class="${k === 'map' ? 'on' : ''}" aria-label="${t}">${F.icon(i)}<span>${t}</span></button>`).join('');
  F.$$('#tabs button').forEach(b => b.onclick = () => F.ui.go(b.dataset.tab));
  F.$('#fabs').innerHTML = `<button id="fabLayers" aria-label="Map layers">${F.icon('layers')}</button>
    <button id="fabHome" aria-label="Zoom to my parcel">${F.icon('home')}</button>
    <button id="fabCompass" class="compass-fab" aria-label="Compass, tap to face north"><span class="rose"><i class="needle-n"></i><i class="needle-s"></i><b>N</b></span></button>`;
  F.$('#locWrap').innerHTML = `<button id="fabLocate" class="on" aria-label="Following you">${F.icon('locate')}</button>`;
  F.$('#fabLocate').onclick = () => F.cycleLocate();
  F.$('#fabCompass').onclick = () => F.compass.north();
  F.$('#fabHome').onclick = () => F.home.zoom();
  F.$('#fabLayers').onclick = () => F.ui.layers();
  F.$('#modal').onclick = e => { if (e.target.id === 'modal') F.closeModal(); };

  /* sheet drag: swipe up = full, down = half/closed */
  let y0 = null;
  const grab = F.$('#grab');
  grab.addEventListener('pointerdown', e => { y0 = e.clientY; grab.setPointerCapture(e.pointerId); });
  grab.addEventListener('pointerup', e => {
    if (y0 == null) return;
    const dy = e.clientY - y0; y0 = null;
    if (Math.abs(dy) < 8) F.ui.sheet(F.ui.state === 'full' ? 'half' : 'full');
    else if (dy < 0) F.ui.sheet('full');
    else F.ui.sheet(F.ui.state === 'full' ? 'half' : 'closed');
  });

  const saved = await F.db.get('settings').catch(() => null);
  if (saved) F.state.settings = { ...F.defaults, ...saved };

  F.initMap();
  await Promise.all([F.home.load(), F.log.load(), F.guide.load(), F.ai.loadIndex()]);
  if (F.state.home) F.home.draw(true);

  F.on('mapclick', ll => {
    if (F.state.mode === 'measure') return F.tools.measureAdd(ll);
    if (F.state.mode === 'draw') return F.tools.drawAdd(ll);
    F.parcels.inspect(ll);
  });
  F.on('maplong', ll => { if (!F.state.mode) F.log.openForm('wp', ll); });
  F.on('pos', p => { F.log.onPos(p); if (F.ui.tab === 'tools') F.tools.updateCompass(); });
  F.on('heading', () => { if (F.ui.tab === 'tools') F.tools.updateCompass(); });
  F.on('boundary', () => { if (F.ui.tab === 'map' && F.ui.state !== 'closed' && !F.$('#mAddr')) { const t = F.$('#panel .big'); if (t) t.textContent = F.$('#stText').textContent; } });
  F.on('home', () => { F.wild.loadedFor = null; F.wild.load(); if (F.ui.tab === 'map') F.ui.refresh(); });
  F.on('wildchanged', () => { if (F.ui.tab === 'wild' && F.wild.sub === 'nearby') { const b = F.$('#wBody'); if (b) F.wild.renderNearby(b); } });

  F.ui.sheet('half');
  F.ui.refresh();
  F.gps.start();

  /* first run: look up the default address automatically */
  if (!F.state.home && navigator.onLine && F.state.settings.address) F.home.search(F.state.settings.address);
  else F.wild.load();

  /* install + offline */
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(e => console.warn('sw', e));
  addEventListener('online', () => F.toast('Back online'));
  addEventListener('offline', () => F.toast('Offline: saved maps, guide, sounds and AI still work'));
  let deferred = null;
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferred = e; F.toast('Tip: install Fieldline from Tools for full-screen use'); });
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  if (!standalone && /iPhone|iPad/.test(navigator.userAgent)) setTimeout(() => F.toast('Install: tap Share, then "Add to Home Screen"', 5000), 4000);
  window.fieldlineInstall = () => deferred?.prompt();
})();
