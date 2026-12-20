'use strict';
/* Tools: compass navigation, corner finder, measure, draw boundary, coordinates, offline, settings, safety */

F.tools = {
  tgtMarker: null, measure: [], mLayer: null, draw: [], dLayer: null,
  /* ---- navigation target ---- */
  setTarget(t) {
    F.state.target = t;
    if (this.tgtMarker) F.map.removeLayer(this.tgtMarker);
    if (t) this.tgtMarker = L.marker([t.pt[1], t.pt[0]], { pane: 'meM', icon: L.divIcon({ className: '', html: '<div class="tgt"></div>', iconSize: [18, 18] }) }).addTo(F.map);
    F.toast(t ? `Navigating to ${t.name}` : 'Target cleared');
    if (F.ui.tab === 'tools') F.ui.refresh();
  },
  navNumbers() {
    const s = F.state, t = s.target;
    if (!t || !s.pos) return null;
    const brg = F.geo.bearing(s.pos, t.pt), d = F.geo.hav(s.pos, t.pt);
    return { brg, d, rel: s.heading != null ? (brg - s.heading + 360) % 360 : null };
  },
  updateCompass() {
    const dial = F.$('#cDial'); if (!dial) return;
    const h = F.state.heading, n = this.navNumbers();
    dial.style.transform = `rotate(${-(h || 0)}deg)`;
    const nd = F.$('#cNeedle');
    nd.style.display = n ? 'block' : 'none';
    if (n) nd.style.transform = `rotate(${n.rel != null ? n.rel : n.brg}deg)`;
    F.$('#cMid').innerHTML = n ? `<div class="big">${F.fmtDist(n.d)}</div><div class="small">${Math.round(n.brg)}° ${F.geo.cardinal(n.brg)}</div>`
      : `<div class="big">${h != null ? Math.round(h) + '°' : '–'}</div><div class="small">${h != null ? F.geo.cardinal(h) : 'no heading'}</div>`;
  },
  /* ---- measure ---- */
  startMeasure() {
    this.stopModes(); F.state.mode = 'measure'; this.measure = [];
    this.modebar('Tap points on the map to measure', [['Undo', () => { this.measure.pop(); this.drawMeasure(); }], ['Done', () => this.stopModes()]]);
    F.ui.sheet('closed');
  },
  measureAdd(ll) { this.measure.push([ll.lng, ll.lat]); this.drawMeasure(); },
  drawMeasure() {
    if (this.mLayer) F.map.removeLayer(this.mLayer);
    const p = this.measure, lls = p.map(c => [c[1], c[0]]);
    let dist = 0; for (let i = 1; i < p.length; i++) dist += F.geo.hav(p[i - 1], p[i]);
    const parts = [L.polyline(lls, { color: '#ffd54f', weight: 3, pane: 'me' }), ...lls.map(l => L.circleMarker(l, { radius: 5, color: '#fff', fillColor: '#ffd54f', fillOpacity: 1, pane: 'me' }))];
    let area = '';
    if (p.length >= 3) { parts.push(L.polygon(lls, { color: '#ffd54f', weight: 1, fillOpacity: 0.12, pane: 'me' })); area = ' · area ' + F.fmtArea(F.geo.area({ type: 'Polygon', coordinates: [[...p, p[0]]] })); }
    this.mLayer = L.layerGroup(parts).addTo(F.map);
    F.$('#modeText').textContent = p.length < 2 ? 'Tap points on the map to measure' : `Distance ${F.fmtDist(dist)}${area}`;
  },
  /* ---- draw home boundary by hand (for land outside the county parcel layer) ---- */
  startDraw() {
    this.stopModes(); F.state.mode = 'draw'; this.draw = [];
    F.ui.sheet('closed');
    this.modebar('Tap each corner of your property in order', [['Undo', () => { this.draw.pop(); this.drawDraw(); }], ['Save', () => this.saveDraw()], ['Cancel', () => this.stopModes()]]);
  },
  drawAdd(ll) { this.draw.push([ll.lng, ll.lat]); this.drawDraw(); },
  drawDraw() {
    if (this.dLayer) F.map.removeLayer(this.dLayer);
    const lls = this.draw.map(c => [c[1], c[0]]);
    this.dLayer = L.layerGroup([L.polygon(lls, { color: '#ff7a1a', weight: 3, fillOpacity: 0.1, pane: 'me' }), ...lls.map(l => L.circleMarker(l, { radius: 6, color: '#fff', fillColor: '#ff7a1a', fillOpacity: 1, pane: 'me' }))]).addTo(F.map);
    F.$('#modeText').textContent = this.draw.length < 3 ? `${this.draw.length} corners. Need at least 3.` : `${this.draw.length} corners · ${F.fmtArea(F.geo.area({ type: 'Polygon', coordinates: [[...this.draw, this.draw[0]]] }))}`;
  },
  saveDraw() {
    if (this.draw.length < 3) { F.toast('Tap at least 3 corners'); return; }
    const g = { type: 'Polygon', coordinates: [[...this.draw, this.draw[0]]] };
    this.stopModes();
    F.home.set({ type: 'Feature', geometry: g, properties: { situs_street: 'Hand-drawn boundary' } }, 'manual');
  },
  stopModes() {
    F.state.mode = null; F.$('#modebar').hidden = true;
    if (this.mLayer) { F.map.removeLayer(this.mLayer); this.mLayer = null; }
    if (this.dLayer) { F.map.removeLayer(this.dLayer); this.dLayer = null; }
  },
  modebar(text, btns) {
    const b = F.$('#modebar'); b.hidden = false;
    b.innerHTML = `<div class="tx" id="modeText">${F.esc(text)}</div>${btns.map((x, i) => `<button class="btn sm ${i === btns.length - 1 ? '' : ''}" data-i="${i}">${x[0]}</button>`).join('')}`;
    F.$$('button', b).forEach(el => el.onclick = btns[+el.dataset.i][1]);
  },
  /* ---- offline ---- */
  tileURLs(maxTiles = 900) {
    const h = F.state.home; if (!h) return [];
    const [w, s, e, n] = F.geo.bbox(h.geometry), pad = 0.004;
    const key = F.state.settings.basemap === 'street' ? 'topo' : F.state.settings.basemap;
    const layers = F.bases[key];
    const urls = [];
    const tx = (lng, z) => Math.floor((lng + 180) / 360 * 2 ** z);
    const ty = (lat, z) => { const r = lat * Math.PI / 180; return Math.floor((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * 2 ** z); };
    for (const l of layers) {
      const maxZ = Math.min(18, l.options.maxNativeZoom || 18);
      for (let z = 13; z <= maxZ; z++) {
        for (let x = tx(w - pad, z); x <= tx(e + pad, z); x++) for (let y = ty(n + pad, z); y <= ty(s - pad, z); y++) {
          urls.push(L.Util.template(l._url, { s: 'a', z, x, y, r: '' }));
          if (urls.length >= maxTiles) return urls;
        }
      }
    }
    return urls;
  },
  async offlinePack() {
    const c = F.modal(`<h3>Download for offline</h3>
      <p class="mut">Grabs everything for no-signal use around your parcel. Use Wi-Fi.</p>
      <label class="row"><input type="checkbox" id="oMap" checked> Map tiles around your parcel (current map style)</label>
      <label class="row"><input type="checkbox" id="oSp" checked> Region pack: every species recorded within 60 km, with photos</label>
      <label class="row"><input type="checkbox" id="oSnd" checked> Sound library (bundled clips)</label>
      <label class="row"><input type="checkbox" id="oAi"> Offline AI identifier (~155 MB)</label>
      <div id="oProg" class="card mut">Ready</div>
      <div class="row"><button class="btn pri" id="oGo">Start</button><button class="btn" id="oClose">Close</button></div>`);
    F.$('#oClose', c).onclick = F.closeModal;
    F.$('#oGo', c).onclick = async () => {
      const prog = m => { const p = F.$('#oProg'); if (p) p.textContent = m; };
      F.$('#oGo', c).disabled = true;
      navigator.storage?.persist?.();
      try {
        if (F.$('#oMap', c).checked) {
          const urls = this.tileURLs();
          if (!urls.length) prog('Set a home parcel first for map tiles.');
          let done = 0;
          const worker = async () => { while (urls.length) { await fetch(urls.shift(), { mode: 'cors' }).catch(() => {}); if (++done % 20 === 0) prog(`Map tiles ${done}`); } };
          await Promise.all(Array.from({ length: 4 }, worker));
        }
        if (F.$('#oSp', c).checked) await F.guide.downloadPack(prog);
        if (F.$('#oSnd', c).checked) {
          const lib = await F.sounds.loadLib(), files = Object.values(lib).flat().map(x => x.file);
          let d = 0;
          for (const f of files) { await fetch(f).catch(() => {}); if (++d % 10 === 0) prog(`Sounds ${d}/${files.length}`); }
        }
        if (F.$('#oAi', c).checked) await F.ai.setup(prog);
        prog('All done. You can use these with no signal.');
      } catch (e) { prog('Stopped: ' + (e.message || e) + '. Run it again to resume.'); }
      F.$('#oGo', c).disabled = false;
    };
  },
  async storage() {
    try { const e = await navigator.storage.estimate(); return `${(e.usage / 1048576).toFixed(0)} MB used of ${(e.quota / 1048576 / 1024).toFixed(1)} GB available`; } catch (e) { return ''; }
  },
  render(el) {
    const s = F.state, st = s.settings, h = s.home;
    const corners = h ? F.geo.corners(h.geometry) : [];
    const pos = s.pos;
    el.innerHTML = `
      <h2>Tools</h2>
      <div class="card"><div class="row between"><h3>Compass</h3><button class="btn sm" id="cEnable">${F.gps.compassLive ? 'Compass on' : 'Enable compass'}</button></div>
        <div class="compass"><div class="dial" id="cDial">${['N', 'E', 'S', 'W'].map((d, i) => `<span style="transform:rotate(${i * 90}deg)">${d}</span>`).join('')}</div><div class="lub"></div><div class="needle" id="cNeedle"></div><div class="mid" id="cMid"></div></div>
        <p class="small" style="text-align:center;margin:0">${s.target ? `Target: <b>${F.esc(s.target.name)}</b>. Point the top of your phone where the orange arrow points.` : 'Pick a target below to get an arrow and distance.'}</p>
        <div class="row" style="justify-content:center;margin-top:8px">
          ${h ? '<button class="btn sm" id="tHome">Parcel center</button><button class="btn sm" id="tEdge">Nearest line</button>' : ''}
          ${s.target ? '<button class="btn sm" id="tClear">Clear target</button>' : ''}</div></div>
      ${h ? `<div class="card"><h3>Corner finder</h3><p class="small" style="margin-top:0">${corners.length} corners from the parcel map. Look for iron pipes, rebar with caps or concrete monuments near each. Corners are also orange dots on the map.</p>
        <div class="list">${corners.map((c, i) => `<div class="item" data-c="${i}"><div class="ph" style="color:var(--acc)">${i + 1}</div><div class="tx"><b>Corner ${i + 1}</b><i>${c[1].toFixed(6)}, ${c[0].toFixed(6)}${pos ? ` · ${F.fmtDist(F.geo.hav(pos, c))} ${F.geo.cardinal(F.geo.bearing(pos, c))}` : ''}</i></div></div>`).join('')}</div></div>` : ''}
      <div class="card"><h3>Map tools</h3><div class="row">
        <button class="btn" id="tMeasure">Measure distance / area</button><button class="btn" id="tDraw">Draw my boundary</button><button class="btn" id="tWp">Drop waypoint here</button></div></div>
      <div class="card"><div class="row between"><h3>My position</h3><button class="btn sm" id="tCopy">Copy</button></div>
        ${pos ? `<dl class="kv"><dt>Decimal</dt><dd id="tDD">${pos[1].toFixed(6)}, ${pos[0].toFixed(6)}</dd><dt>DMS</dt><dd>${F.geo.dms(pos[1], pos[0])}</dd>
        <dt>Accuracy</dt><dd>±${Math.round(F.ft(s.acc || 0))} ft</dd>${s.alt != null ? `<dt>GPS altitude</dt><dd>${Math.round(F.ft(s.alt))} ft</dd>` : ''}${s.speed ? `<dt>Speed</dt><dd>${(s.speed * 2.237).toFixed(1)} mph</dd>` : ''}</dl>
        <p class="small">Emergency: call 911 and read them the decimal numbers above.</p>` : '<p class="mut">Waiting for GPS…</p>'}</div>
      <div class="card"><h3>Offline</h3><p class="small" style="margin-top:0" id="tStore"></p>
        <button class="btn pri" id="tOff">Download for offline</button></div>
      <div class="card"><h3>Settings</h3>
        <label class="f" for="sAddr">Home address</label><div class="row" style="flex-wrap:nowrap"><input type="text" id="sAddr" value="${F.esc(st.address)}"><button class="btn" id="sFind">Find</button></div>
        <label class="f" for="sAlert">Boundary warning distance: <b id="sAlertV">${st.alertFt} ft</b></label><input type="range" id="sAlert" min="10" max="200" step="5" value="${st.alertFt}">
        <label class="f" for="sRad">Wildlife radius: <b id="sRadV">${st.radiusKm} km (${(st.radiusKm * 0.621).toFixed(1)} mi)</b></label><input type="range" id="sRad" min="1" max="25" value="${st.radiusKm}">
        <label class="f" for="sDays">Wildlife time window</label><select id="sDays">${[[30, 'Past 30 days'], [90, 'Past 90 days'], [365, 'Past year'], [1825, 'Past 5 years'], ['all', 'All time']].map(([v, t]) => `<option value="${v}" ${String(st.days) === String(v) ? 'selected' : ''}>${t}</option>`).join('')}</select>
        <label class="row" style="margin-top:10px"><input type="checkbox" id="sRes" ${st.research ? 'checked' : ''}> Research-grade sightings only (verified by 2+ people)</label>
        <label class="row"><input type="checkbox" id="sLine" ${st.showEdgeLine ? 'checked' : ''}> Show line to nearest boundary</label>
        <label class="row"><input type="checkbox" id="sNotif" ${st.notify ? 'checked' : ''}> Notification when I cross my line</label></div>
      <div class="card"><h3>Safety & rules</h3>
        <details><summary>Parcel lines are approximate</summary><p class="small">County assessor maps can be off by several feet or more, and phone GPS adds ±10-30 ft. Do not build fences, cut trees or settle disputes from this app. A licensed land surveyor sets legal lines.</p></details>
        <details><summary>Trespassing and metal detecting</summary><p class="small">Get the owner's permission before going onto other land. Detecting is banned in California state parks without a permit and restricted in most county and city parks. Removing artifacts over 100 years old from federal land is illegal.</p></details>
        <details><summary>Rattlesnakes</summary><p class="small">Most active 70-90°F. Step on logs, not over them. If bitten: call 911, keep calm and still, remove rings and watches, keep the limb at heart level. No tourniquet, ice, cutting or suction.</p></details>
        <details><summary>Mountain lions and bears</summary><p class="small">Never run. Stand tall, raise your arms, make noise, back away slowly. Pick up small children. If a lion attacks, fight back. Bears are very rare in Marin; report any sighting to CDFW.</p></details>
        <details><summary>Injured or baby animals</summary><p class="small">Do not pick them up. Fledgling birds on the ground are often fine with parents nearby. For injured or orphaned wildlife call WildCare's 24/7 hotline in San Rafael: 415-456-7283. If you can't safely handle the animal, call Marin Humane Society: 415-883-4621.</p></details>
        <details><summary>Ticks, Lyme, bats, rodents</summary><p class="small">Marin ticks can carry Lyme disease: tuck pants into socks and check yourself after brush walks. Never touch bats; any bite or scratch needs a rabies check. Wet rodent droppings with disinfectant before cleaning (hantavirus).</p></details>
        <details><summary>Newts, hemlock, mushrooms</summary><p class="small">California and rough-skinned newts have deadly skin toxin if swallowed. Poison hemlock and death cap mushrooms are common in Marin and deadly if eaten. Never eat anything wild based on this app.</p></details>
        <details><summary>Sudden Oak Death</summary><p class="small">A tree disease spread on muddy boots and bay leaves. Brush soil off boots and tires before moving between properties.</p></details>
        <details><summary>Heat and fire</summary><p class="small">Carry water. On Red Flag days avoid anything that sparks, including metal tools on rocks and driving over dry grass.</p></details></div>
      <div class="card"><h3>Your data</h3><p class="small" style="margin-top:0">Everything stays on this phone. Nothing is uploaded.</p>
        <div class="row"><button class="btn sm" id="dBackup">Back up (GeoJSON)</button><button class="btn sm danger" id="dWipe">Delete all data</button></div></div>
      <p class="small">Parcels: Marin County GIS & Assessor, SanGIS/SANDAG. Wildlife and sounds: iNaturalist contributors. Weather: Open-Meteo. Elevation and topo: USGS. Imagery: Esri. Fieldline v1.</p>`;
    this.updateCompass();
    this.storage().then(t => { const e = F.$('#tStore'); if (e) e.textContent = t; });
    const on = (id, fn) => { const e = F.$(id, el); if (e) e.onclick = fn; };
    on('#cEnable', async () => { if (await F.gps.enableCompass()) F.ui.refresh(); });
    on('#tHome', () => this.setTarget({ type: 'home', name: 'Parcel center', pt: F.geo.center(h.geometry) }));
    on('#tEdge', () => s.edge?.pt ? this.setTarget({ type: 'edge', name: 'Nearest boundary point', pt: s.edge.pt }) : F.toast('Need GPS'));
    on('#tClear', () => this.setTarget(null));
    F.$$('[data-c]', el).forEach(it => it.onclick = () => { const i = +it.dataset.c; this.setTarget({ type: 'corner', name: `Corner ${i + 1}`, pt: corners[i] }); });
    on('#tMeasure', () => this.startMeasure());
    on('#tDraw', () => this.startDraw());
    on('#tWp', () => F.log.openForm('wp'));
    on('#tCopy', () => pos && navigator.clipboard?.writeText(`${pos[1].toFixed(6)}, ${pos[0].toFixed(6)}`).then(() => F.toast('Copied')).catch(() => F.toast('Copy blocked')));
    on('#tOff', () => this.offlinePack());
    on('#sFind', () => { st.address = F.$('#sAddr', el).value.trim(); F.saveSettings(); F.home.search(st.address); });
    const rng = (id, key, lbl, fmt) => { const e = F.$(id, el); e.oninput = () => { st[key] = +e.value; F.$(lbl, el).textContent = fmt(+e.value); }; e.onchange = () => { F.saveSettings(); if (key === 'radiusKm') F.wild.loadedFor = null; }; };
    rng('#sAlert', 'alertFt', '#sAlertV', v => `${v} ft`);
    rng('#sRad', 'radiusKm', '#sRadV', v => `${v} km (${(v * 0.621).toFixed(1)} mi)`);
    F.$('#sDays', el).onchange = e => { st.days = e.target.value === 'all' ? 'all' : +e.target.value; F.wild.loadedFor = null; F.saveSettings(); };
    F.$('#sRes', el).onchange = e => { st.research = e.target.checked; F.wild.loadedFor = null; F.saveSettings(); };
    F.$('#sLine', el).onchange = e => { st.showEdgeLine = e.target.checked; F.saveSettings(); F.boundary.check(); };
    F.$('#sNotif', el).onchange = async e => {
      st.notify = e.target.checked;
      if (st.notify && 'Notification' in window && Notification.permission !== 'granted') {
        const p = await Notification.requestPermission().catch(() => 'denied');
        if (p !== 'granted') { st.notify = false; e.target.checked = false; F.toast('Notifications blocked. On iPhone, install to Home Screen first.'); }
      }
      F.saveSettings();
    };
    on('#dBackup', () => F.download(`fieldline-backup-${F.localISODate(new Date())}.geojson`, F.log.geojson(), 'application/geo+json'));
    on('#dWipe', () => F.confirmDelete('all sightings, waypoints, tracks, sound clips and your home parcel', async () => {
      await Promise.all(['waypoints', 'sightings', 'tracks'].map(x => F.db.clear(x)));
      await F.db.set('home', null);
      location.reload();
    }));
  }
};
