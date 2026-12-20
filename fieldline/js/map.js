'use strict';
/* Map, basemaps, parcels, home parcel, GPS and the live boundary check */

/* Two-finger rotate, done right: the plugin's own angle math can flip the map 180 deg on a normal pinch.
   We measure the finger angle with atan2 and only start turning after a clear 18 deg twist (like Google Maps). */
(function patchRotate() {
  const TG = L.Map.TouchGestures && L.Map.TouchGestures.prototype;
  if (!TG || TG._flPatched) return;
  const start = TG._onTouchStart, move = TG._onTouchMove;
  const ang = (m, e) => { const p1 = m.mouseEventToContainerPoint(e.touches[0]), p2 = m.mouseEventToContainerPoint(e.touches[1]); return Math.atan2(p2.y - p1.y, p2.x - p1.x) * 180 / Math.PI; };
  TG._onTouchStart = function (e) {
    const r = start.call(this, e);
    if (e.touches && e.touches.length === 2) { this._flA0 = ang(this._map, e); this._flB0 = this._map.getBearing(); this._flOn = false; }
    return r;
  };
  TG._onTouchMove = function (e) {
    const rot = this._rotating;
    this._rotating = false;
    const r = move.call(this, e);
    this._rotating = rot;
    if (rot && e.touches && e.touches.length === 2 && this._flA0 != null) {
      const d = ((ang(this._map, e) - this._flA0 + 540) % 360) - 180;
      if (!this._flOn && Math.abs(d) >= 18) {
        this._flOn = true; this._flOff = d;
        if (F.state.follow === 'heading') F.setFollow(true, true);
      }
      if (this._flOn) this._map.setBearing(this._flB0 + d - this._flOff);
    }
    return r;
  };
  TG._flPatched = true;
})();

F.initMap = () => {
  const m = F.map = L.map('map', { zoomControl: false, maxZoom: 21, worldCopyJump: true, rotate: true, touchRotate: true, rotateControl: false, shiftKeyRotate: false, compassBearing: false, bearing: 0 }).setView([F.cfg.home0[1], F.cfg.home0[0]], 14);
  m.attributionControl.setPrefix(false);
  /* shapes go in the turning layer, icon markers in the non-turning one (what the rotate plugin expects) */
  const rot = m.getPane('rotatePane') || m.getPane('mapPane'), still = m.getPane('norotatePane') || m.getPane('mapPane');
  ['parcels', 'home', 'wild', 'marks', 'me'].forEach((n, i) => { m.createPane(n, rot).style.zIndex = 410 + i * 10; });
  ['homeM', 'marksM', 'meM'].forEach((n, i) => { m.createPane(n, still).style.zIndex = 620 + i * 10; });
  const o = { crossOrigin: 'anonymous', maxZoom: 21, keepBuffer: 6 };
  const sat = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', { ...o, maxNativeZoom: 19, attribution: 'Imagery © Esri, Maxar, Earthstar Geographics' });
  const labels = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Transportation/MapServer/tile/{z}/{y}/{x}', { ...o, maxNativeZoom: 19 });
  const topo = L.tileLayer('https://basemap.nationalmap.gov/arcgis/rest/services/USGSTopo/MapServer/tile/{z}/{y}/{x}', { ...o, maxNativeZoom: 16, attribution: 'USGS The National Map' });
  const street = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { ...o, maxNativeZoom: 19, attribution: '© OpenStreetMap contributors' });
  F.bases = { hybrid: [sat, labels], sat: [sat], topo: [topo], street: [street] };
  F.setBase(F.state.settings.basemap);
  m.on('dragstart', () => F.setFollow(false));
  m.on('click', e => F.emit('mapclick', e.latlng));
  m.on('contextmenu', e => F.emit('maplong', e.latlng));
  m.on('moveend', () => F.parcels.loadView());
  m.on('zoomend viewreset', () => { F.declutter(); F.fixMarkers(); setTimeout(F.fixMarkers, 300); });
  m.on('rotate', () => {
    F.gps.drawHeading(); F.compass.draw();
    /* rotated view needs tiles in the corners: refresh tile grids shortly after turning */
    const upd = () => { Object.values(F.bases).flat().forEach(l => m.hasLayer(l) && l._update && l._update()); F.fixMarkers(); };
    if (!F._rtLast || Date.now() - F._rtLast > 90) { F._rtLast = Date.now(); upd(); }
    clearTimeout(F._rt); F._rt = setTimeout(upd, 140);
  });
  L.control.scale({ imperial: true, metric: false, position: 'bottomleft' }).addTo(m);
};

/* the rotate plugin can leave markers at stale spots after a zoom while turned: re-place them */
F.fixMarkers = () => { F.map && F.map.eachLayer(l => { if (l instanceof L.Marker && l._icon) l.update(); }); };

/* hide fine detail when zoomed out so the map stays readable */
F.declutter = () => {
  const z = F.map.getZoom(), g = F.parcels.group;
  if (g) { if (z < 15 && F.map.hasLayer(g)) F.map.removeLayer(g); else if (z >= 15 && !F.map.hasLayer(g)) g.addTo(F.map); }
  const cl = F.home.cornerLayer;
  if (cl) { if (z < 17 && F.map.hasLayer(cl)) F.map.removeLayer(cl); else if (z >= 17 && !F.map.hasLayer(cl)) cl.addTo(F.map); }
  F.wild.layer && F.wild.layer.eachLayer(l => l.setRadius && l.setRadius(z >= 16 ? 6 : z >= 14 ? 4 : 3));
};

F.bearing = () => (F.map && F.map.getBearing ? F.map.getBearing() : 0);

/* Google Maps-style location modes: off -> follow (north up) -> compass (map turns with you) */
F.compass = {
  last: 0,
  draw() {
    const b = F.bearing(), btn = F.$('#fabCompass');
    if (!btn) return;
    btn.querySelector('.needle-n').parentNode.style.transform = `rotate(${b}deg)`;
    btn.classList.toggle('show', Math.abs(((b + 540) % 360) - 180) > 1 || F.state.follow === 'heading');
  },
  onHeading(h) {
    if (F.state.follow !== 'heading' || h == null) return;
    const target = (360 - h) % 360, cur = F.bearing();
    const diff = Math.abs(((target - cur + 540) % 360) - 180);
    if (diff < 1.5 || Date.now() - this.last < 60) return;
    this.last = Date.now();
    F.map.setBearing(target);
  },
  north() { F.map.setBearing(0); if (F.state.follow === 'heading') F.setFollow(true); this.draw(); }
};

F.setBase = key => {
  if (!F.bases[key]) key = 'hybrid';
  Object.values(F.bases).flat().forEach(l => F.map.hasLayer(l) && F.map.removeLayer(l));
  F.bases[key].forEach(l => l.addTo(F.map));
  F.state.settings.basemap = key;
  F.parcels.restyle();
};

F.setFollow = (mode, keepBearing) => {
  const was = F.state.follow;
  F.state.follow = mode;
  const b = F.$('#fabLocate');
  if (b) { b.classList.toggle('on', !!mode); b.innerHTML = F.icon(mode === 'heading' ? 'heading' : 'locate'); b.setAttribute('aria-label', mode === 'heading' ? 'Compass mode on' : mode ? 'Following you' : 'Follow my location'); }
  if (was === 'heading' && mode !== 'heading' && !keepBearing) F.map.setBearing(0);
  if (mode && F.state.pos && !keepBearing) F.map.setView([F.state.pos[1], F.state.pos[0]], Math.max(F.map.getZoom(), 18));
  if (mode === 'heading') F.compass.onHeading(F.state.heading);
  F.compass.draw();
};
F.cycleLocate = async () => {
  if (!F.gps.compassLive) await F.gps.enableCompass();
  const m = F.state.follow;
  if (!m) F.setFollow(true);
  else if (m === true) {
    if (F.state.heading == null) { F.toast('No compass yet. Turn on Motion access, or start walking.'); F.setFollow(true); }
    else { F.setFollow('heading'); F.toast('Compass mode: map turns as you turn'); }
  } else F.setFollow(true);
};

/* ---------- Parcels (SANDAG public layer, San Diego County, no owner names) ---------- */
F.parcels = {
  seen: new Map(), group: null, busy: false,
  style() {
    const light = ['hybrid', 'sat'].includes(F.state.settings.basemap);
    return { color: light ? '#ffffff' : '#3a3a3a', weight: 1.2, opacity: 0.85, fill: true, fillOpacity: 0.01, dashArray: '4 3', pane: 'parcels' };
  },
  restyle() { this.group && this.group.setStyle(this.style()); },
  source(ll) {
    return F.cfg.parcelSources.find(s => ll.lng >= s.bbox[0] && ll.lng <= s.bbox[2] && ll.lat >= s.bbox[1] && ll.lat <= s.bbox[3]) || null;
  },
  async query(params, src) {
    src = src || F.cfg.parcelSources[0];
    const q = new URLSearchParams({ outFields: src.fields, returnGeometry: 'true', outSR: '4326', f: 'geojson', ...params });
    const d = await F.fetchJSON(src.url + '?' + q, 20000);
    (d.features || []).forEach(f => { f.properties = { ...f.properties, _src: src.id, _apn: f.properties[src.apnField] }; });
    return d;
  },
  async at(ll) {
    const src = this.source(ll);
    if (!src) return null;
    const d = await this.query({ geometry: `${ll.lng},${ll.lat}`, geometryType: 'esriGeometryPoint', inSR: '4326', spatialRel: 'esriSpatialRelIntersects' }, src);
    return d.features?.[0] || null;
  },
  /* "123 Oak Road" -> number 123, street OAK. Searches the whole county. */
  async byAddress(text) {
    const m = String(text).split(',')[0].trim().toUpperCase().match(/^(\d+)\s+(.+)$/);
    if (!m) return [];
    const SUF = /\b(ROAD|RD|DRIVE|DR|AVENUE|AVE|STREET|ST|LANE|LN|WAY|WY|COURT|CT|PLACE|PL|BOULEVARD|BLVD|CIRCLE|CIR|TRAIL|TRL|TERRACE|TER|HIGHWAY|HWY|GLEN|GLN|ROW|PATH|PARKWAY|PKWY)\.?$/;
    const num = parseInt(m[1], 10);
    const name = m[2].replace(/[^A-Z0-9 ]/g, '').replace(SUF, '').replace(/^(N|S|E|W)\s+/, '').trim();
    if (!name) return [];
    const sd = F.cfg.parcelSources.find(x => x.address);
    let d = await this.query({ where: `situs_address=${num} AND situs_street='${name}'` }, sd);
    if (!d.features?.length) d = await this.query({ where: `situs_address=${num} AND situs_street LIKE '${name}%'` }, sd);
    const uniq = new Map();
    (d.features || []).forEach(f => uniq.set(f.properties.apn_8 || f.properties.apn, f));
    return [...uniq.values()];
  },
  label(p = {}) {
    const a = [p.situs_address || '', p.situs_pre_dir, p.situs_street, p.situs_suffix].filter(Boolean).join(' ');
    if (a) return `${a}${p.situs_community ? ', ' + p.situs_community : ''}`;
    return p._addr || (p._src === 'marin' ? 'Marin County parcel' : 'No street address');
  },
  infoHTML(f) {
    const p = f.properties || {}, g = f.geometry;
    const raw = p._apn || p.apn || p.Prop_ID;
    const apn = raw ? String(raw).replace(/^(\d{3})(\d{3})(\d{2})(\d*)$/, '$1-$2-$3-$4').replace(/-$/, '') : '–';
    const src = F.cfg.parcelSources.find(x => x.id === p._src);
    return `<dl class="kv">
      <dt>Address</dt><dd>${F.esc(this.label(p))}</dd>
      <dt>APN</dt><dd>${F.esc(apn)}</dd>
      <dt>Size</dt><dd>${F.fmtArea(F.geo.area(g))}${p.acreage ? ` (assessor: ${(+p.acreage).toFixed(2)} ac)` : ''}</dd>
      <dt>Perimeter</dt><dd>${F.fmtDist(F.geo.perimeter(g))}</dd>
      ${p.subname ? `<dt>Subdivision</dt><dd>${F.esc(p.subname)}</dd>` : ''}
      ${p.nucleus_zone_cd ? `<dt>Zone code</dt><dd>${F.esc(p.nucleus_zone_cd)}</dd>` : ''}
      ${p.year_effective && p.year_effective !== '0' ? `<dt>Built (effective)</dt><dd>${F.esc(p.year_effective)}</dd>` : ''}
      ${p.legldesc ? `<dt>Legal desc.</dt><dd>${F.esc(p.legldesc)}</dd>` : ''}
      ${src ? `<dt>Source</dt><dd>${F.esc(src.name)}</dd>` : ''}
    </dl>`;
  },
  async loadView() {
    if (!F.state.settings.showParcels || F.map.getZoom() < 16 || this.busy) return;
    if (!this.group) this.group = L.geoJSON(null, { style: () => this.style(), interactive: false }).addTo(F.map);
    if (this.seen.size > 4000) { this.group.clearLayers(); this.seen.clear(); }
    const b = F.map.getBounds(), src = this.source(F.map.getCenter());
    if (!src) return;
    this.busy = true;
    try {
      const d = await this.query({
        geometry: [b.getWest(), b.getSouth(), b.getEast(), b.getNorth()].join(','), geometryType: 'esriGeometryEnvelope',
        inSR: '4326', spatialRel: 'esriSpatialRelIntersects', outFields: src.apnField, geometryPrecision: '7', resultRecordCount: '1500'
      }, src);
      (d.features || []).forEach(f => {
        const k = f.properties._apn + '|' + JSON.stringify(f.geometry.coordinates[0]?.[0]);
        if (!this.seen.has(k)) { this.seen.set(k, 1); this.group.addData(f); }
      });
      F.$('#parcelNote') && (F.$('#parcelNote').textContent = '');
    } catch (e) {
      console.warn('parcels', e);
    } finally { this.busy = false; }
  },
  toggle(on) {
    F.state.settings.showParcels = on;
    if (!on && this.group) { F.map.removeLayer(this.group); this.group = null; this.seen.clear(); }
    if (on) this.loadView();
  },
  /* tap any parcel */
  async inspect(ll) {
    const hl = L.circleMarker(ll, { radius: 6, color: '#fff', fillColor: '#ff7a1a', fillOpacity: 1, pane: 'me' }).addTo(F.map);
    try {
      const f = await this.at(ll);
      if (!f) { F.toast('No parcel data here (supported: Marin and San Diego counties). You can draw your boundary in Tools.', 4500); return; }
      const lay = L.geoJSON(f, { style: { color: '#4aa3ff', weight: 3, fillOpacity: 0.12, pane: 'home' } }).addTo(F.map);
      const isHome = F.state.home && F.state.home.props?._apn === f.properties._apn;
      const c = F.modal(`<h3>${isHome ? 'Your parcel' : 'Parcel'}</h3>${this.infoHTML(f)}
        <p class="small">Assessor map lines are approximate, not a legal survey.</p>
        <div class="row">${isHome ? '' : '<button class="btn pri" id="pSet">Set as my home parcel</button>'}
        <button class="btn" id="pWp">Drop waypoint here</button><button class="btn" id="pClose">Close</button></div>`);
      const done = () => { F.map.removeLayer(lay); F.closeModal(); };
      F.$('#pClose', c).onclick = done;
      F.$('#pWp', c).onclick = () => { done(); F.log.openForm('wp', ll); };
      const s = F.$('#pSet', c);
      if (s) s.onclick = () => { done(); F.home.set(f, 'county'); };
      F.$('#modal').onclick = e => { if (e.target.id === 'modal') done(); };
    } catch (e) {
      F.toast('Parcel lookup failed. Check signal.');
    } finally { F.map.removeLayer(hl); }
  }
};

/* ---------- Home parcel ---------- */
F.home = {
  layer: null, cornerLayer: null,
  async load() {
    const h = await F.db.get('home').catch(() => null);
    if (h) { F.state.home = h; this.draw(false); }
    return h;
  },
  set(feature, source) {
    F.state.home = { geometry: feature.geometry, props: feature.properties || {}, source, setAt: Date.now() };
    F.db.set('home', F.state.home);
    F.state.inside = null;
    this.draw(true);
    F.emit('home');
    F.toast('Home parcel set');
  },
  draw(fit) {
    const h = F.state.home;
    if (this.layer) F.map.removeLayer(this.layer);
    if (this.cornerLayer) F.map.removeLayer(this.cornerLayer);
    if (!h) return;
    this.layer = L.geoJSON({ type: 'Feature', geometry: h.geometry }, { style: { color: '#ff7a1a', weight: 3.5, fillColor: '#ff7a1a', fillOpacity: 0.08, pane: 'home' }, interactive: false }).addTo(F.map);
    this.cornerLayer = L.layerGroup(F.geo.corners(h.geometry).map((c, i) =>
      L.marker([c[1], c[0]], { pane: 'homeM', icon: L.divIcon({ className: '', html: `<div class="corner" data-i="${i}"></div>`, iconSize: [14, 14] }) })
        .on('click', () => F.tools.setTarget({ type: 'corner', name: `Corner ${i + 1}`, pt: c }))
    )).addTo(F.map);
    F.declutter();
    if (fit) { F.setFollow(false); this.fit(); }
    F.boundary.check();
  },
  /* fit the parcel into the part of the screen not covered by the bottom panel */
  fit() {
    const open = F.ui && F.ui.state !== 'closed', h = innerHeight;
    F.map.fitBounds(this.layer.getBounds(), { paddingTopLeft: [24, 90], paddingBottomRight: [70, open ? h * 0.46 + 80 : 90], maxZoom: 19 });
  },
  zoom() {
    if (this.layer) { F.setFollow(false); this.fit(); }
    else F.toast('No home parcel yet. Set it in the Map tab.');
  },
  /* full address flow: county parcel search + geocoder, then the user confirms. Never silently picks a near-match. */
  sufKey(t) {
    const m = { ROAD: 'RD', DRIVE: 'DR', AVENUE: 'AV', AVE: 'AV', STREET: 'ST', LANE: 'LN', COURT: 'CT', PLACE: 'PL', BOULEVARD: 'BL', BLVD: 'BL', CIRCLE: 'CI', CIR: 'CI', TRAIL: 'TR', TRL: 'TR', TERRACE: 'TE', TER: 'TE', HIGHWAY: 'HW', HWY: 'HW', WAY: 'WY', WY: 'WY' };
    const w = String(t || '').toUpperCase().replace(/[^A-Z]/g, '');
    return m[w] || w;
  },
  async search(text) {
    F.toast('Searching…');
    const typed = String(text).split(',')[0].trim().split(/\s+/).pop();
    const typedKey = /^(ROAD|RD|DRIVE|DR|AVENUE|AVE|STREET|ST|LANE|LN|COURT|CT|PLACE|PL|BOULEVARD|BLVD|CIRCLE|CIR|TRAIL|TRL|TERRACE|TER|HIGHWAY|HWY|WAY|WY)$/i.test(typed) ? this.sufKey(typed) : null;
    const [feats, cands] = await Promise.all([
      F.parcels.byAddress(text).catch(() => []),
      F.fetchJSON(F.cfg.geocodeUrl + '?' + new URLSearchParams({ SingleLine: text, maxLocations: '8', outFields: 'Match_addr', location: (F.state.pos || F.cfg.home0).map(v => v.toFixed(4)).join(','), f: 'json' }))
        .then(d => (d.candidates || []).filter(c => c.score >= 90)).catch(() => [])
    ]);
    const exact = feats.filter(f => !typedKey || this.sufKey(f.properties.situs_suffix) === typedKey);
    if (exact.length === 1 && feats.length === 1) { this.set(exact[0], 'county'); return; }
    /* city given and the geocoder is sure: go straight to the confirm step */
    const sure = cands.filter(c => c.score >= 98 && (!typedKey || this.sufKey(c.address.split(',')[0].trim().split(/\s+/).pop()) === typedKey));
    if (!exact.length && sure.length === 1 && /,/.test(text)) return this.fromPoint(sure[0]);
    const opts = [
      ...feats.map(f => ({ kind: 'parcel', f, title: F.parcels.label(f.properties) + (f.properties.situs_zip ? ' ' + String(f.properties.situs_zip).slice(0, 5) : ''), sub: `County parcel · ${F.fmtArea(F.geo.area(f.geometry))}`, exact: exact.includes(f) })),
      ...cands.map(c => ({ kind: 'geo', c, title: c.address, sub: 'Address point, confirm the parcel next', exact: typedKey ? this.sufKey(c.address.split(',')[0].trim().split(/\s+/).pop()) === typedKey : true }))
    ].sort((a, b) => b.exact - a.exact);
    if (!opts.length) {
      const c = F.modal(`<h3>Address not found</h3><p class="mut">Try adding the city, tap your parcel on the map, or draw your boundary.</p>
        <div class="row"><button class="btn pri" id="nfDraw">Draw boundary</button><button class="btn" id="nfClose">Close</button></div>`);
      F.$('#nfDraw', c).onclick = () => { F.closeModal(); F.tools.startDraw(); };
      F.$('#nfClose', c).onclick = F.closeModal;
      return;
    }
    const c = F.modal(`<h3>Which one is yours?</h3><p class="mut">Matches for "${F.esc(text)}". Exact street-type matches are listed first.</p>
      <div class="list">${opts.map((o, i) => `<div class="item" data-i="${i}"><div class="ph" style="color:${o.exact ? 'var(--acc)' : 'var(--mut)'}">${i + 1}</div><div class="tx"><b>${F.esc(o.title)}</b><i>${F.esc(o.sub)}${o.exact ? '' : ' · different street type'}</i></div></div>`).join('')}</div>
      <div class="row" style="margin-top:10px"><button class="btn" id="mDraw">None, draw it</button><button class="btn" id="mClose">Cancel</button></div>`);
    F.$('#mClose', c).onclick = F.closeModal;
    F.$('#mDraw', c).onclick = () => { F.closeModal(); F.tools.startDraw(); };
    F.$$('.item', c).forEach(el => el.onclick = () => {
      const o = opts[+el.dataset.i]; F.closeModal();
      if (o.kind === 'parcel') this.set(o.f, 'county'); else this.fromPoint(o.c);
    });
  },
  /* geocoded point -> parcel under it -> user confirms (points can land on a neighbor) */
  async fromPoint(cand) {
    const ll = L.latLng(cand.location.y, cand.location.x);
    F.setFollow(false); F.map.setView(ll, 17);
    const f = await F.parcels.at(ll).catch(() => null);
    if (f && !f.properties.situs_street) f.properties._addr = cand.address;
    if (!f) {
      const c = F.modal(`<h3>No county parcel data here</h3><p class="mut">${F.esc(cand.address)} is outside the parcel maps this app supports (Marin and San Diego counties). Trace your boundary by tapping its corners, or import a KML/GeoJSON from your county GIS site (Log tab).</p>
        <div class="row"><button class="btn pri" id="dDraw">Draw boundary</button><button class="btn" id="dNo">Later</button></div>`);
      F.$('#dDraw', c).onclick = () => { F.closeModal(); F.tools.startDraw(); };
      F.$('#dNo', c).onclick = F.closeModal;
      return;
    }
    const lay = L.geoJSON(f, { style: { color: '#4aa3ff', weight: 3, fillOpacity: 0.15, pane: 'home' } }).addTo(F.map);
    F.map.fitBounds(lay.getBounds(), { padding: [30, 30], maxZoom: 19 });
    const c = F.modal(`<h3>Is this your parcel?</h3><p class="small warnline">Address points are approximate and can land on a neighbor or a big undeveloped lot. Check the blue outline on the map.</p>
      ${F.parcels.infoHTML(f)}
      <div class="row" style="margin-top:10px"><button class="btn pri" id="cfYes">Yes, use it</button><button class="btn" id="cfNo">No, I'll tap mine</button></div>`);
    const done = () => { F.map.removeLayer(lay); F.closeModal(); };
    F.$('#cfYes', c).onclick = () => { done(); this.set(f, 'county'); };
    F.$('#cfNo', c).onclick = () => { done(); F.ui.sheet('closed'); F.toast('Zoom in and tap your parcel'); };
  }
};

/* ---------- GPS + heading ---------- */
F.gps = {
  marker: null, accCircle: null, id: null, lastFix: 0,
  start() {
    if (!navigator.geolocation) { F.setStatus('bad', 'No GPS in this browser', ''); return; }
    this.id = navigator.geolocation.watchPosition(p => this.update(p), err => {
      const msg = err.code === 1 ? 'Location blocked. Allow it in Settings > Safari/Chrome > Location.' : 'Waiting for GPS…';
      F.setStatus(err.code === 1 ? 'bad' : '', msg, err.code === 1 ? 'App needs location for boundary alerts' : '');
    }, { enableHighAccuracy: true, maximumAge: 2000, timeout: 25000 });
  },
  update(p) {
    const c = p.coords, s = F.state;
    s.pos = [c.longitude, c.latitude]; s.acc = c.accuracy; s.alt = c.altitude; s.speed = c.speed;
    if (c.heading != null && !isNaN(c.heading) && c.speed > 0.7 && !this.compassLive) s.heading = c.heading;
    this.lastFix = Date.now();
    const ll = [c.latitude, c.longitude];
    if (!this.marker) {
      this.accCircle = L.circle(ll, { radius: c.accuracy, color: '#4aa3ff', weight: 1, fillOpacity: 0.12, pane: 'me', interactive: false }).addTo(F.map);
      this.marker = L.marker(ll, { pane: 'meM', icon: L.divIcon({ className: '', html: '<div class="me" id="meIcon"><div class="beam"></div><div class="halo"></div><div class="d"></div></div>', iconSize: [22, 22] }), interactive: false }).addTo(F.map);
      if (!F.state.home) F.map.setView(ll, 17);
    } else { this.marker.setLatLng(ll); this.accCircle.setLatLng(ll).setRadius(c.accuracy); }
    this.drawHeading();
    if (s.follow) F.map.panTo(ll, { animate: true });
    if (!this.compassLive && s.heading != null) F.compass.onHeading(s.heading);
    F.boundary.check();
    F.emit('pos', s.pos);
  },
  drawHeading() {
    const el = document.getElementById('meIcon');
    if (!el) return;
    const h = F.state.heading;
    el.classList.toggle('hd', h != null);
    el.classList.toggle('fuzzy', !this.compassLive);
    if (h != null) el.querySelector('.beam').style.transform = `rotate(${h + F.bearing()}deg)`;
  },
  compassLive: false,
  async enableCompass() {
    try {
      if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
        const r = await DeviceOrientationEvent.requestPermission();
        if (r !== 'granted') { F.toast('Compass permission denied'); return false; }
      }
      const handler = e => {
        let h = null;
        if (typeof e.webkitCompassHeading === 'number') h = e.webkitCompassHeading;
        else if (e.absolute && e.alpha != null) h = (360 - e.alpha) % 360;
        if (h == null) return;
        const so = (screen.orientation && screen.orientation.angle) || 0;
        F.state.heading = (h + so + 360) % 360;
        this.compassLive = true;
        this.drawHeading();
        F.compass.onHeading(F.state.heading);
        F.emit('heading', F.state.heading);
      };
      if ('ondeviceorientationabsolute' in window) window.addEventListener('deviceorientationabsolute', handler);
      else window.addEventListener('deviceorientation', handler);
      return true;
    } catch (e) { F.toast('Compass not available'); return false; }
  }
};

/* ---------- Boundary: inside/outside, distance to line, crossing alerts ---------- */
F.setStatus = (level, text, sub) => {
  F.$('#stDot').className = 'dot ' + (level || '');
  F.$('#stText').textContent = text;
  F.$('#stSub').textContent = sub || '';
};

F.boundary = {
  edgeLine: null, approachWarned: false, lastQuery: { t: 0, pos: null }, onApn: null,
  check() {
    const s = F.state;
    if (!s.pos) return;
    const accFt = s.acc != null ? Math.round(F.ft(s.acc)) : null;
    if (!s.home) {
      F.setStatus('', 'No home parcel set', accFt != null ? `GPS ±${accFt} ft · set your parcel in the Map tab` : '');
      return;
    }
    const inside = F.geo.inside(s.pos, s.home.geometry);
    const ne = F.geo.nearestEdge(s.pos, s.home.geometry);
    s.edge = ne;
    const ft = F.ft(ne.d), alert = s.settings.alertFt;
    const fuzzy = accFt != null && accFt > ft;
    let level, text;
    if (inside) { level = ft <= alert ? 'warn' : 'ok'; text = ft <= alert ? `Near your line · ${Math.round(ft)} ft` : `Inside your parcel · ${F.fmtDist(ne.d)} to line`; }
    else { level = 'bad'; text = `Outside your parcel · ${F.fmtDist(ne.d)} away`; }
    const sub = [accFt != null ? `GPS ±${accFt} ft${fuzzy ? ' (too close to call)' : ''}` : '', !inside && this.onApn ? `on ${this.onApn}` : '', 'Bearing to line ' + F.geo.cardinal(F.geo.bearing(s.pos, ne.pt))].filter(Boolean).join(' · ');
    F.setStatus(level, text, sub);

    if (s.settings.showEdgeLine && ne.pt) {
      const pts = [[s.pos[1], s.pos[0]], [ne.pt[1], ne.pt[0]]];
      if (!this.edgeLine) this.edgeLine = L.polyline(pts, { color: level === 'bad' ? '#ff5252' : '#ffc53d', weight: 2, dashArray: '6 6', pane: 'me', interactive: false }).addTo(F.map);
      else this.edgeLine.setLatLngs(pts).setStyle({ color: level === 'bad' ? '#ff5252' : level === 'warn' ? '#ffc53d' : '#5fd38d' });
    } else if (this.edgeLine) { F.map.removeLayer(this.edgeLine); this.edgeLine = null; }

    /* crossing events (ignore when GPS is too fuzzy to trust) */
    if (!fuzzy) {
      if (s.inside === true && !inside) this.alert('bad', 'You just left your parcel', `${Math.round(ft)} ft past your line. You may be on someone else's land.`);
      if (s.inside === false && inside) this.alert('ok', 'Back inside your parcel', '');
      if (inside && ft <= alert && !this.approachWarned) { this.approachWarned = true; this.alert('warn', `Within ${alert} ft of your line`, ''); }
      if (ft > alert * 1.5) this.approachWarned = false;
      s.inside = inside;
    }
    if (!inside) this.whoseLand();
    else this.onApn = null;
    F.emit('boundary', { inside, d: ne.d, level });
  },
  alert(level, title, body) {
    const b = F.$('#alertBanner');
    b.className = 'alert ' + level; b.hidden = false;
    b.innerHTML = `${F.esc(title)}${body ? `<div style="font-weight:500;font-size:14px">${F.esc(body)}</div>` : ''}`;
    clearTimeout(this._t); this._t = setTimeout(() => { b.hidden = true; }, 6000);
    b.onclick = () => { b.hidden = true; };
    if (navigator.vibrate) navigator.vibrate(level === 'bad' ? [400, 120, 400, 120, 400] : [150]);
    if (F.state.settings.notify && 'Notification' in window && Notification.permission === 'granted' && document.hidden) {
      navigator.serviceWorker?.ready.then(r => r.showNotification('Fieldline: ' + title, { body, icon: 'icons/icon-192.png', tag: 'boundary' })).catch(() => {});
    }
  },
  /* when outside, look up which parcel you're standing on (throttled) */
  async whoseLand() {
    const s = F.state, lq = this.lastQuery;
    if (Date.now() - lq.t < 20000 && lq.pos && F.geo.hav(lq.pos, s.pos) < 25) return;
    lq.t = Date.now(); lq.pos = s.pos.slice();
    try {
      const f = await F.parcels.at(L.latLng(s.pos[1], s.pos[0]));
      this.onApn = f ? (f.properties.situs_address ? F.parcels.label(f.properties) : 'APN ' + f.properties._apn) : 'road or unmapped land';
    } catch (e) { /* offline: keep last */ }
  }
};
