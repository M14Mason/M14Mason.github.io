'use strict';
/* Field log: your own sightings, waypoints (finds, sign, cameras, hazards, markers), GPS tracks, export/import */

F.log = {
  wps: [], sights: [], tracks: [], layer: null, view: 'all', rec: null, recLine: null, urls: [],
  WTYPES: [['sign', 'Animal sign', '#e8a33d'], ['find', 'Find', '#ffd54f'], ['camera', 'Trail camera', '#4aa3ff'], ['hazard', 'Hazard', '#ff5252'], ['marker', 'Survey marker', '#ff7a1a'], ['water', 'Water', '#3ccfb4'], ['note', 'Note', '#cfd8dc'], ['sound', 'Sound clip', '#b388ff']],
  BEHAV: ['Passing through', 'Feeding', 'Resting', 'Calling / singing', 'Hunting', 'With young', 'Tracks only', 'Scat only', 'Dead'],
  async load() {
    [this.wps, this.sights, this.tracks] = await Promise.all(['waypoints', 'sightings', 'tracks'].map(s => F.db.all(s).catch(() => [])));
    this.draw();
  },
  wtype(k) { return this.WTYPES.find(w => w[0] === k) || this.WTYPES[6]; },
  draw() {
    if (this.layer) F.map.removeLayer(this.layer);
    const ms = [];
    this.wps.forEach(w => {
      const [, label, col] = this.wtype(w.type);
      ms.push(L.marker([w.lat, w.lng], { pane: 'marksM', icon: L.divIcon({ className: '', html: `<div class="pin" style="background:${col}">${label[0]}</div>`, iconSize: [26, 26] }) })
        .on('click', () => this.detail('wp', w.id)));
    });
    this.sights.forEach(s => {
      const col = F.wild.COLORS[s.group] || '#fff';
      ms.push(L.marker([s.lat, s.lng], { pane: 'marksM', icon: L.divIcon({ className: '', html: `<div class="pin r" style="background:${col}">${F.esc((s.common || s.name || '?')[0])}</div>`, iconSize: [26, 26] }) })
        .on('click', () => this.detail('sight', s.id)));
    });
    this.tracks.forEach(t => ms.push(L.polyline(t.pts.map(p => [p[1], p[0]]), { color: '#ffd54f', weight: 3, opacity: 0.8, pane: 'marks' })));
    this.layer = L.layerGroup(ms).addTo(F.map);
  },
  where(ll) {
    if (ll) return [ll.lng, ll.lat];
    if (F.state.pos) return F.state.pos;
    const c = F.map.getCenter(); return [c.lng, c.lat];
  },
  /* kind: 'wp' or 'sight' */
  openForm(kind, ll, taxon) {
    const pt = this.where(ll), isS = kind === 'sight';
    let photo = null, tx = taxon || null;
    const c = F.modal(`<h3>${isS ? 'Log a sighting' : 'New waypoint'}</h3>
      <p class="small">At ${pt[1].toFixed(6)}, ${pt[0].toFixed(6)}${ll ? '' : F.state.pos ? ' (your GPS)' : ' (map center)'}</p>
      ${isS ? `<label class="f" for="fSp">Species</label><div class="ac"><input type="search" id="fSp" autocomplete="off" placeholder="e.g. mule deer, red-tailed hawk" value="${F.esc(tx ? (tx.common || tx.name) : '')}"><div class="ac-list" id="fAc" hidden></div></div>
        <div class="grid2"><div><label class="f" for="fCount">Count</label><input type="number" id="fCount" min="1" value="1" inputmode="numeric"></div>
        <div><label class="f" for="fBeh">Behavior</label><select id="fBeh">${this.BEHAV.map(b => `<option>${b}</option>`).join('')}</select></div></div>`
      : `<label class="f" for="fType">Type</label><select id="fType">${this.WTYPES.filter(w => w[0] !== 'sound').map(w => `<option value="${w[0]}">${w[1]}</option>`).join('')}</select>
        <label class="f" for="fTitle">Name</label><input type="text" id="fTitle" placeholder="e.g. Deer trail crossing, old fence post">`}
      <label class="f" for="fNotes">Notes</label><textarea id="fNotes" placeholder="Anything worth remembering"></textarea>
      <label class="f" for="fPhoto">Photo</label><input type="file" id="fPhoto" accept="image/*" capture="environment">
      <img id="fPrev" class="photo-prev" hidden alt="">
      <div class="row" style="margin-top:14px"><button class="btn pri" id="fSave">Save</button><button class="btn" id="fCancel">Cancel</button></div>`);
    F.$('#fCancel', c).onclick = F.closeModal;
    F.$('#fPhoto', c).onchange = async e => {
      photo = await F.shrinkPhoto(e.target.files[0]);
      if (photo) { const p = F.$('#fPrev', c); p.src = URL.createObjectURL(photo); p.hidden = false; }
    };
    if (isS) {
      const inp = F.$('#fSp', c), ac = F.$('#fAc', c);
      let tm;
      inp.oninput = () => {
        tx = null; clearTimeout(tm);
        const q = inp.value.trim(); if (q.length < 2) { ac.hidden = true; return; }
        tm = setTimeout(async () => {
          try {
            const d = await F.fetchJSON(`${F.cfg.inat}/taxa/autocomplete?q=${encodeURIComponent(q)}&per_page=8`);
            const rs = d.results || [];
            ac.innerHTML = rs.map((r, i) => `<div data-i="${i}">${r.default_photo?.square_url ? `<img src="${F.esc(r.default_photo.square_url)}" alt="">` : ''}<span><b>${F.esc(r.preferred_common_name || r.name)}</b><br><i class="small">${F.esc(r.name)}</i></span></div>`).join('');
            ac.hidden = !rs.length;
            F.$$('div[data-i]', ac).forEach(el => el.onclick = () => {
              const r = rs[+el.dataset.i];
              tx = { id: r.id, name: r.name, common: r.preferred_common_name || '', group: r.iconic_taxon_name || 'Other' };
              inp.value = tx.common || tx.name; ac.hidden = true;
            });
          } catch (e) { ac.hidden = true; }
        }, 300);
      };
    }
    F.$('#fSave', c).onclick = async () => {
      const base = { id: F.uid(), t: Date.now(), lat: pt[1], lng: pt[0], notes: F.$('#fNotes', c).value.trim(), photo };
      if (isS) {
        const typed = F.$('#fSp', c).value.trim();
        if (!tx && !typed) { F.toast('Add a species name'); return; }
        const sp = F.wild.species.find(s => s.id === tx?.id);
        const rec = { ...base, taxon: tx?.id || null, name: tx?.name || typed, common: tx?.common || (tx ? '' : typed), group: tx?.group || sp?.group || 'Other', count: +F.$('#fCount', c).value || 1, behavior: F.$('#fBeh', c).value };
        await F.db.put('sightings', rec); this.sights.push(rec);
      } else {
        const type = F.$('#fType', c).value;
        const rec = { ...base, type, title: F.$('#fTitle', c).value.trim() || this.wtype(type)[1] };
        await F.db.put('waypoints', rec); this.wps.push(rec);
      }
      F.closeModal(); this.draw(); F.toast('Saved'); F.ui.refresh();
    };
  },
  find(kind, id) { return kind === 'wp' ? this.wps.find(x => x.id === id) : kind === 'sight' ? this.sights.find(x => x.id === id) : this.tracks.find(x => x.id === id); },
  detail(kind, id) {
    const r = this.find(kind, id); if (!r) return;
    const url = r.photo ? URL.createObjectURL(r.photo) : null; if (url) this.urls.push(url);
    const title = kind === 'wp' ? r.title : kind === 'sight' ? (r.common || r.name) : r.name;
    const dist = F.state.pos && r.lat ? F.fmtDist(F.geo.hav(F.state.pos, [r.lng, r.lat])) : null;
    const c = F.modal(`<div class="row between"><h3>${F.esc(title)}</h3><button class="btn sm" id="dClose">Close</button></div>
      ${url ? `<img class="hero-photo" src="${url}" alt="">` : ''}
      ${r.audio ? (() => { const au = URL.createObjectURL(r.audio); this.urls.push(au); return `<audio controls src="${au}"></audio>`; })() : ''}
      <dl class="kv" style="margin-top:8px">
        ${kind === 'wp' ? `<dt>Type</dt><dd>${F.esc(this.wtype(r.type)[1])}</dd>` : ''}
        ${kind === 'sight' ? `<dt>Species</dt><dd><i>${F.esc(r.name)}</i></dd><dt>Count</dt><dd>${r.count}</dd><dt>Behavior</dt><dd>${F.esc(r.behavior)}</dd>` : ''}
        ${kind === 'track' ? `<dt>Distance</dt><dd>${F.fmtDist(r.dist)}</dd><dt>Duration</dt><dd>${Math.round((r.t1 - r.t0) / 60000)} min</dd><dt>Points</dt><dd>${r.pts.length}</dd>` : ''}
        <dt>When</dt><dd>${F.fmtDate(r.t || r.t0)}</dd>
        ${r.lat ? `<dt>Where</dt><dd>${r.lat.toFixed(6)}, ${r.lng.toFixed(6)}</dd>` : ''}
        ${dist ? `<dt>From you</dt><dd>${dist}</dd>` : ''}
        ${r.notes ? `<dt>Notes</dt><dd>${F.esc(r.notes)}</dd>` : ''}
      </dl>
      <div class="row" style="margin-top:12px">
        <button class="btn" id="dGo">Show on map</button>
        ${r.lat ? '<button class="btn" id="dNav">Navigate to it</button>' : ''}
        ${kind === 'track' ? '<button class="btn" id="dGpx">Export GPX</button>' : ''}
        <button class="btn danger" id="dDel">Delete</button></div>`);
    F.$('#dClose', c).onclick = F.closeModal;
    F.$('#dGo', c).onclick = () => {
      F.closeModal(); F.setFollow(false); F.ui.sheet('closed');
      if (kind === 'track') F.map.fitBounds(L.latLngBounds(r.pts.map(p => [p[1], p[0]])), { padding: [40, 40] });
      else F.map.setView([r.lat, r.lng], 19);
    };
    const nv = F.$('#dNav', c); if (nv) nv.onclick = () => { F.closeModal(); F.tools.setTarget({ type: kind, name: title, pt: [r.lng, r.lat] }); F.ui.go('tools'); };
    const gx = F.$('#dGpx', c); if (gx) gx.onclick = () => F.download(`${r.name.replace(/[^\w -]/g, '')}.gpx`, this.gpx([], [r]), 'application/gpx+xml');
    F.$('#dDel', c).onclick = () => F.confirmDelete(`"${title}"`, async () => {
      const store = kind === 'wp' ? 'waypoints' : kind === 'sight' ? 'sightings' : 'tracks';
      await F.db.del(store, id);
      if (kind === 'wp') this.wps = this.wps.filter(x => x.id !== id);
      else if (kind === 'sight') this.sights = this.sights.filter(x => x.id !== id);
      else this.tracks = this.tracks.filter(x => x.id !== id);
      this.draw(); F.ui.refresh(); F.toast('Deleted');
    });
  },
  /* ---- track recording ---- */
  startTrack() {
    if (!F.state.pos) { F.toast('Waiting for GPS'); return; }
    this.rec = { id: F.uid(), name: 'Walk ' + new Date().toLocaleDateString([], { month: 'short', day: 'numeric' }) + ' ' + F.fmtTime(new Date()), t0: Date.now(), pts: [[...F.state.pos, Date.now()]], dist: 0 };
    this.recLine = L.polyline([[F.state.pos[1], F.state.pos[0]]], { color: '#ffd54f', weight: 4, pane: 'marks' }).addTo(F.map);
    navigator.wakeLock?.request('screen').then(l => { this.wake = l; }).catch(() => {});
    F.toast('Recording. Keep the app open: phones pause GPS in the background.', 4500);
    F.ui.refresh();
  },
  onPos(p) {
    const r = this.rec; if (!r) return;
    const last = r.pts[r.pts.length - 1], d = F.geo.hav(last, p);
    if (d < 3 || (F.state.acc && F.state.acc > 40)) return;
    r.pts.push([p[0], p[1], Date.now()]); r.dist += d;
    this.recLine.addLatLng([p[1], p[0]]);
    if (F.ui.tab === 'log') F.$('#recStat') && (F.$('#recStat').textContent = `${F.fmtDist(r.dist)} · ${Math.round((Date.now() - r.t0) / 60000)} min`);
  },
  async stopTrack() {
    const r = this.rec; if (!r) return;
    this.rec = null; r.t1 = Date.now();
    F.map.removeLayer(this.recLine); this.recLine = null;
    this.wake?.release?.(); this.wake = null;
    if (r.pts.length > 1) { await F.db.put('tracks', r); this.tracks.push(r); F.toast(`Track saved: ${F.fmtDist(r.dist)}`); }
    else F.toast('Track too short, not saved');
    this.draw(); F.ui.refresh();
  },
  /* ---- export / import ---- */
  geojson() {
    const fs = [];
    if (F.state.home) fs.push({ type: 'Feature', geometry: F.state.home.geometry, properties: { kind: 'home_parcel', apn: F.state.home.props?.apn || '' } });
    this.wps.forEach(w => fs.push({ type: 'Feature', geometry: { type: 'Point', coordinates: [w.lng, w.lat] }, properties: { kind: 'waypoint', type: w.type, title: w.title, notes: w.notes, time: new Date(w.t).toISOString() } }));
    this.sights.forEach(s => fs.push({ type: 'Feature', geometry: { type: 'Point', coordinates: [s.lng, s.lat] }, properties: { kind: 'sighting', species: s.name, common: s.common, count: s.count, behavior: s.behavior, notes: s.notes, time: new Date(s.t).toISOString() } }));
    this.tracks.forEach(t => fs.push({ type: 'Feature', geometry: { type: 'LineString', coordinates: t.pts.map(p => [p[0], p[1]]) }, properties: { kind: 'track', name: t.name, meters: Math.round(t.dist) } }));
    return JSON.stringify({ type: 'FeatureCollection', features: fs }, null, 1);
  },
  gpx(wps = this.wps.concat(this.sights), tracks = this.tracks) {
    const x = s => F.esc(s);
    return `<?xml version="1.0" encoding="UTF-8"?>
<gpx version="1.1" creator="Fieldline" xmlns="http://www.topografix.com/GPX/1/1">
${wps.map(w => `<wpt lat="${w.lat}" lon="${w.lng}"><time>${new Date(w.t).toISOString()}</time><name>${x(w.title || w.common || w.name)}</name><desc>${x(w.notes || '')}</desc></wpt>`).join('\n')}
${tracks.map(t => `<trk><name>${x(t.name)}</name><trkseg>${t.pts.map(p => `<trkpt lat="${p[1]}" lon="${p[0]}"><time>${new Date(p[2]).toISOString()}</time></trkpt>`).join('')}</trkseg></trk>`).join('\n')}
</gpx>`;
  },
  csv() {
    const q = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const rows = [['kind', 'time', 'lat', 'lng', 'name', 'scientific', 'count', 'behavior_or_type', 'notes']];
    this.sights.forEach(s => rows.push(['sighting', new Date(s.t).toISOString(), s.lat, s.lng, s.common, s.name, s.count, s.behavior, s.notes]));
    this.wps.forEach(w => rows.push(['waypoint', new Date(w.t).toISOString(), w.lat, w.lng, w.title, '', '', this.wtype(w.type)[1], w.notes]));
    return rows.map(r => r.map(q).join(',')).join('\n');
  },
  /* import a boundary (or waypoints) from GeoJSON / KML / GPX */
  async importFile(file) {
    const text = await file.text();
    let feats = [];
    try {
      if (/^\s*[{[]/.test(text)) {
        const j = JSON.parse(text);
        feats = j.type === 'FeatureCollection' ? j.features : j.type === 'Feature' ? [j] : [{ type: 'Feature', geometry: j, properties: {} }];
      } else {
        const doc = new DOMParser().parseFromString(text, 'application/xml');
        const coords = s => s.trim().split(/\s+/).map(t => t.split(',').map(Number)).map(a => [a[0], a[1]]);
        doc.querySelectorAll('Polygon').forEach(p => {
          const outer = p.querySelector('outerBoundaryIs coordinates') || p.querySelector('coordinates');
          if (outer) feats.push({ type: 'Feature', geometry: { type: 'Polygon', coordinates: [coords(outer.textContent)] }, properties: {} });
        });
        doc.querySelectorAll('Placemark').forEach(pm => {
          const pt = pm.querySelector('Point coordinates');
          if (pt) { const c = coords(pt.textContent)[0]; feats.push({ type: 'Feature', geometry: { type: 'Point', coordinates: c }, properties: { title: pm.querySelector('name')?.textContent || 'Imported' } }); }
        });
        doc.querySelectorAll('wpt').forEach(w => feats.push({ type: 'Feature', geometry: { type: 'Point', coordinates: [+w.getAttribute('lon'), +w.getAttribute('lat')] }, properties: { title: w.querySelector('name')?.textContent || 'Imported' } }));
      }
    } catch (e) { F.toast('Could not read that file'); return; }
    const poly = feats.find(f => f.geometry && /Polygon/.test(f.geometry.type));
    let nWp = 0;
    for (const f of feats.filter(f => f.geometry?.type === 'Point')) {
      const rec = { id: F.uid(), t: Date.now(), lat: f.geometry.coordinates[1], lng: f.geometry.coordinates[0], type: 'note', title: f.properties?.title || f.properties?.name || 'Imported', notes: '' };
      await F.db.put('waypoints', rec); this.wps.push(rec); nWp++;
    }
    this.draw();
    if (poly) {
      const c = F.modal(`<h3>Use this boundary as your home parcel?</h3><p class="mut">Found a polygon of ${F.fmtArea(F.geo.area(poly.geometry))}${nWp ? ` and imported ${nWp} waypoints` : ''}.</p>
        <div class="row"><button class="btn pri" id="iYes">Use as home</button><button class="btn" id="iNo">No</button></div>`);
      F.$('#iYes', c).onclick = () => { F.closeModal(); F.home.set(poly, 'import'); };
      F.$('#iNo', c).onclick = F.closeModal;
    } else F.toast(nWp ? `Imported ${nWp} waypoints` : 'Nothing usable in that file');
    F.ui.refresh();
  },
  render(el) {
    const v = this.view, rec = this.rec;
    const items = [
      ...(v === 'all' || v === 'sight' ? this.sights.map(s => ({ k: 'sight', id: s.id, t: s.t, title: s.common || s.name, sub: `${s.count} · ${s.behavior}`, col: F.wild.COLORS[s.group] || '#ccc', photo: s.photo, ll: [s.lng, s.lat] })) : []),
      ...(v === 'all' || v === 'wp' ? this.wps.map(w => ({ k: 'wp', id: w.id, t: w.t, title: w.title, sub: this.wtype(w.type)[1], col: this.wtype(w.type)[2], photo: w.photo, ll: [w.lng, w.lat] })) : []),
      ...(v === 'all' || v === 'track' ? this.tracks.map(t => ({ k: 'track', id: t.id, t: t.t0, title: t.name, sub: `Track · ${F.fmtDist(t.dist)}`, col: '#ffd54f' })) : [])
    ].sort((a, b) => b.t - a.t);
    this.urls.forEach(u => URL.revokeObjectURL(u)); this.urls = [];
    const thumb = it => { if (it.photo) { const u = URL.createObjectURL(it.photo); this.urls.push(u); return `<img src="${u}" alt="">`; } return `<div class="ph" style="color:${it.col}">${F.esc((it.title || '?')[0])}</div>`; };
    const miles = this.tracks.reduce((a, t) => a + t.dist, 0);
    const spp = new Set(this.sights.map(s => s.name)).size;
    el.innerHTML = `
      <h2>Field log</h2>
      <div class="grid3"><div class="stat"><b>${this.sights.length}</b><span>sightings · ${spp} species</span></div><div class="stat"><b>${this.wps.length}</b><span>waypoints</span></div><div class="stat"><b>${F.fmtDist(miles)}</b><span>tracked</span></div></div>
      <div class="row" style="margin-top:10px">
        <button class="btn pri" id="lSight">${F.icon('plus')} Sighting</button>
        <button class="btn" id="lWp">${F.icon('plus')} Waypoint</button>
        <button class="btn ${rec ? 'danger' : ''}" id="lRec">${rec ? 'Stop track' : 'Record track'}</button>
      </div>
      ${rec ? `<div class="card warnline">Recording <b id="recStat">${F.fmtDist(rec.dist)} · ${Math.round((Date.now() - rec.t0) / 60000)} min</b></div>` : ''}
      <p class="small">Tip: long-press anywhere on the map to drop a waypoint there.</p>
      <div class="seg">${[['all', 'All'], ['sight', 'Sightings'], ['wp', 'Waypoints'], ['track', 'Tracks']].map(([k, t]) => `<button class="${v === k ? 'on' : ''}" data-v="${k}">${t}</button>`).join('')}</div>
      <div class="list">${items.map(it => `<div class="item" data-k="${it.k}" data-id="${it.id}">${it.k === 'track' ? `<div class="ph" style="color:${it.col}">T</div>` : thumb(it)}
        <div class="tx"><b>${F.esc(it.title)}</b><i>${F.esc(it.sub)} · ${F.fmtDate(it.t)}${it.ll && F.state.pos ? ' · ' + F.fmtDist(F.geo.hav(F.state.pos, it.ll)) : ''}</i></div></div>`).join('') || '<div class="empty">Nothing logged yet. Add your first sighting or waypoint.</div>'}</div>
      <div class="card"><h3>Export & import</h3><p class="small" style="margin-top:0">Exports skip photos. GPX opens in Google Earth, Gaia, onX and Garmin.</p>
        <div class="row"><button class="btn sm" id="eGeo">GeoJSON</button><button class="btn sm" id="eGpx">GPX</button><button class="btn sm" id="eCsv">CSV</button>
        <label class="btn sm" for="iFile">Import file</label><input type="file" id="iFile" accept=".geojson,.json,.kml,.gpx,application/json,application/vnd.google-earth.kml+xml" hidden></div></div>`;
    F.$('#lSight', el).onclick = () => this.openForm('sight');
    F.$('#lWp', el).onclick = () => this.openForm('wp');
    F.$('#lRec', el).onclick = () => rec ? this.stopTrack() : this.startTrack();
    F.$$('.seg button', el).forEach(b => b.onclick = () => { this.view = b.dataset.v; this.render(el); });
    F.$$('.item', el).forEach(it => it.onclick = () => this.detail(it.dataset.k, it.dataset.id));
    const stamp = F.localISODate(new Date());
    F.$('#eGeo', el).onclick = () => F.download(`fieldline-${stamp}.geojson`, this.geojson(), 'application/geo+json');
    F.$('#eGpx', el).onclick = () => F.download(`fieldline-${stamp}.gpx`, this.gpx(), 'application/gpx+xml');
    F.$('#eCsv', el).onclick = () => F.download(`fieldline-${stamp}.csv`, this.csv(), 'text/csv');
    F.$('#iFile', el).onchange = e => e.target.files[0] && this.importFile(e.target.files[0]);
  }
};
