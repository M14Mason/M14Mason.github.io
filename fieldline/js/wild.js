'use strict';
/* Wildlife: real iNaturalist community observations around your parcel */

F.wild = {
  group: 'all', obs: [], species: [], layer: null, loadedFor: null, taxonFilter: null, loading: false,
  GROUPS: [['all', 'All'], ['Mammalia', 'Mammals'], ['Aves', 'Birds'], ['Reptilia', 'Reptiles'], ['Amphibia', 'Amphibians'], ['Insecta', 'Insects'], ['Arachnida', 'Spiders'], ['Plantae', 'Plants'], ['Fungi', 'Fungi']],
  COLORS: { Mammalia: '#e8a33d', Aves: '#4aa3ff', Reptilia: '#9bd35a', Amphibia: '#3ccfb4', Insecta: '#f06292', Arachnida: '#b388ff', Plantae: '#7cb342', Fungi: '#d7a07a', Mollusca: '#ffb74d', Actinopterygii: '#4dd0e1' },
  DANGER: [
    { re: /^Crotalus\b/, label: 'Rattlesnakes', tip: 'Watch where you step and reach. Stay 6+ ft away and back off slowly. If bitten: call 911, stay calm, remove rings. No tourniquet, ice, cutting or sucking.' },
    { re: /^Puma concolor$/, label: 'Mountain lion', tip: 'Never run or crouch. Face it, look big, make noise, back away slowly. If attacked, fight back standing up.' },
    { re: /^Ursus americanus$/, label: 'Black bear', tip: 'Make noise, give it a way out, never run. Secure food and trash.' },
    { re: /^Canis latrans$/, label: 'Coyote', tip: 'Usually avoids people. Be loud and big to scare it off. Keep pets close at dawn and dusk.' },
    { re: /^Lynx rufus$/, label: 'Bobcat', tip: 'Rarely a threat. Give space. A bold or sick-looking one should be reported to animal control.' },
    { re: /^Latrodectus\b/, label: 'Widow spiders', tip: 'Wear gloves around woodpiles, rocks and junk. Get care for a bite with spreading pain or cramps.' },
    { re: /^Toxicodendron diversilobum$/, label: 'Poison oak', tip: 'Leaves of three, shiny or red in fall. Wash skin with soap and cool water soon after contact.' },
    { re: /^(Dermacentor|Ixodes)\b/, label: 'Ticks', tip: 'Tuck pants into socks in brush. Check yourself after. Remove with tweezers close to the skin.' },
    { re: /^Vespula\b/, label: 'Yellowjackets', tip: 'Ground nests erupt when stepped on in late summer. Walk away fast, do not swat. Seek care right away for face swelling or trouble breathing.' },
    { re: /^Taricha\b/, label: 'Toxic newts', tip: 'Skin toxin can kill if swallowed. Wash hands after touching; keep dogs and kids from mouthing them.' },
    { re: /^Conium maculatum$/, label: 'Poison hemlock', tip: 'Deadly if eaten. Purple-blotched hollow stems, no licorice smell. Wash hands after pulling it.' },
    { re: /^Amanita (phalloides|ocreata)$/, label: 'Deadly mushrooms', tip: 'Death caps grow under Marin oaks. Never eat a wild mushroom you found; keep dogs away from them.' },
    { re: /^Apis mellifera$/, label: 'Honey bees', tip: 'Swarms are usually calm. Give hives space; if chased, walk quickly to shelter.' }
  ],
  base() {
    const s = F.state.settings, c = F.center();
    let q = `lat=${c[1].toFixed(5)}&lng=${c[0].toFixed(5)}&radius=${s.radiusKm}`;
    if (s.research) q += '&quality_grade=research';
    if (s.days !== 'all') { const d = new Date(); d.setDate(d.getDate() - (+s.days)); q += `&d1=${F.localISODate(d)}`; }
    return q;
  },
  async load(force) {
    const key = this.base();
    if (!force && this.loadedFor === key) return;
    this.loading = true; F.emit('wildchanged');
    try {
      const [sp, ob] = await Promise.all([
        F.fetchJSON(`${F.cfg.inat}/observations/species_counts?${key}&per_page=500`, 20000),
        F.fetchJSON(`${F.cfg.inat}/observations?${key}&per_page=200&order=desc&order_by=observed_on&photos=true`, 20000)
      ]);
      this.species = (sp.results || []).map(r => ({
        id: r.taxon.id, count: r.count, name: r.taxon.name, common: r.taxon.preferred_common_name || '',
        group: r.taxon.iconic_taxon_name || 'Other', photo: r.taxon.default_photo?.square_url || '', rank: r.taxon.rank
      }));
      this.obs = (ob.results || []).filter(o => o.geojson && o.taxon).map(o => ({
        id: o.id, t: o.observed_on || (o.time_observed_at || '').slice(0, 10), lat: o.geojson.coordinates[1], lng: o.geojson.coordinates[0],
        name: o.taxon.name, common: o.taxon.preferred_common_name || '', group: o.taxon.iconic_taxon_name || 'Other', taxon: o.taxon.id,
        photo: (o.photos?.[0]?.url || '').replace('square', 'small'), obscured: o.obscured, uri: o.uri
      }));
      this.loadedFor = key;
      this.draw();
    } catch (e) {
      F.toast('Wildlife data unavailable offline or blocked');
    } finally { this.loading = false; F.emit('wildchanged'); }
  },
  visibleObs() {
    return this.obs.filter(o => (this.group === 'all' || o.group === this.group) && (!this.taxonFilter || o.taxon === this.taxonFilter));
  },
  draw() {
    if (this.layer) F.map.removeLayer(this.layer);
    if (!F.state.settings.showWild) return;
    this.layer = L.layerGroup(this.visibleObs().map(o => {
      const col = this.COLORS[o.group] || '#cfd8dc';
      return L.circleMarker([o.lat, o.lng], { radius: 6, color: '#fff', weight: 1.5, fillColor: col, fillOpacity: 0.95, pane: 'wild' })
        .bindPopup(`${o.photo ? `<img src="${F.esc(o.photo)}" alt="" loading="lazy">` : ''}<b>${F.esc(o.common || o.name)}</b><br><i>${F.esc(o.name)}</i><br>${F.esc(o.t)}${o.obscured ? '<br><span class="small">Location blurred by observer</span>' : ''}<br><a href="${F.esc(o.uri)}" target="_blank" rel="noopener">Open on iNaturalist</a>`);
    })).addTo(F.map);
    F.declutter();
  },
  danger() {
    const out = [];
    for (const d of this.DANGER) {
      const hits = this.species.filter(s => d.re.test(s.name));
      if (hits.length) out.push({ ...d, n: hits.reduce((a, b) => a + b.count, 0), names: hits.map(h => h.common || h.name) });
    }
    return out;
  },
  sub: 'nearby',
  render(el) {
    const subs = [['nearby', 'Nearby'], ['guide', 'Guide'], ['sounds', 'Sounds'], ['id', 'Identify']];
    el.innerHTML = `<div class="seg" id="wSeg">${subs.map(([k, t]) => `<button class="${this.sub === k ? 'on' : ''}" data-s="${k}">${t}</button>`).join('')}</div><div id="wBody"></div>`;
    F.$$('#wSeg button', el).forEach(b => b.onclick = () => { this.sub = b.dataset.s; this.render(el); });
    const body = F.$('#wBody', el);
    if (this.sub === 'guide') return F.guide.render(body);
    if (this.sub === 'sounds') return F.sounds.render(body);
    if (this.sub === 'id') return F.ai.render(body);
    if (!this.loadedFor && !this.loading) this.load();
    return this.renderNearby(body);
  },
  renderNearby(el) {
    const s = F.state.settings;
    const sp = this.species.filter(x => this.group === 'all' || x.group === this.group);
    const dz = this.danger();
    const winTxt = s.days === 'all' ? 'all time' : s.days >= 365 ? 'past year' : `past ${s.days} days`;
    el.innerHTML = `
      <div class="row between"><h2>Wildlife nearby</h2><button class="btn sm" id="wRefresh">${this.loading ? '<span class="spin"></span>' : 'Refresh'}</button></div>
      <p class="mut" style="margin:0">Real sightings from iNaturalist within ${s.radiusKm} km of ${F.state.home ? 'your parcel' : 'you'}, ${winTxt}${s.research ? ', research grade' : ''}.</p>
      <div class="chips" id="wGroups">${this.GROUPS.map(([k, v]) => `<button class="chip ${this.group === k ? 'on' : ''}" data-g="${k}">${v}</button>`).join('')}</div>
      <div class="grid3">
        <div class="stat"><b>${sp.length}</b><span>species</span></div>
        <div class="stat"><b>${sp.reduce((a, b) => a + b.count, 0).toLocaleString()}</b><span>records</span></div>
        <div class="stat"><b>${this.visibleObs().length}</b><span>on map</span></div>
      </div>
      ${this.taxonFilter ? `<div class="card row between"><span>Map shows one species only</span><button class="btn sm" id="wClearT">Show all</button></div>` : ''}
      ${dz.length ? `<div class="card danger-box"><h3>Safety watch</h3><p class="small" style="margin-top:0">Recorded within ${s.radiusKm} km</p>
        ${dz.map(d => `<details><summary>${F.esc(d.label)} · ${d.n} record${d.n > 1 ? 's' : ''}</summary><p class="small" style="margin:0 0 4px">${F.esc(d.names.join(', '))}</p><p style="margin:0 0 8px;font-size:14px">${F.esc(d.tip)}</p></details>`).join('')}</div>` : ''}
      <div class="row between" style="margin-top:12px"><h3>Who lives here</h3><span class="small">tap for field guide</span></div>
      <div class="list" id="wList">${sp.length ? sp.slice(0, 80).map(x => `
        <div class="item" data-id="${x.id}">${x.photo ? `<img src="${F.esc(x.photo)}" alt="" loading="lazy">` : `<div class="ph" style="color:${this.COLORS[x.group] || '#ccc'}">${F.esc((x.common || x.name)[0])}</div>`}
        <div class="tx"><b>${F.esc(x.common || x.name)}</b><i>${F.esc(x.name)}</i></div><span class="badge">${x.count}</span></div>`).join('')
        : `<div class="empty">${this.loading ? 'Loading sightings…' : 'No records for this filter. Try a bigger radius or longer window in Tools > Settings.'}</div>`}</div>
      <div class="row between" style="margin-top:14px"><h3>Latest sightings</h3></div>
      <div class="list">${this.visibleObs().slice(0, 25).map(o => `
        <div class="item" data-ob="${o.id}">${o.photo ? `<img src="${F.esc(o.photo)}" alt="" loading="lazy">` : '<div class="ph">?</div>'}
        <div class="tx"><b>${F.esc(o.common || o.name)}</b><i>${F.esc(o.t)} · ${F.fmtDist(F.geo.hav(F.center(), [o.lng, o.lat]))} away</i></div></div>`).join('') || '<div class="empty">None yet</div>'}</div>
      <p class="small">Data © iNaturalist contributors. Sensitive species locations are blurred by iNaturalist.</p>`;
    F.$('#wRefresh', el).onclick = () => this.load(true);
    F.$$('#wGroups .chip', el).forEach(b => b.onclick = () => { this.group = b.dataset.g; this.draw(); this.renderNearby(el); });
    const ct = F.$('#wClearT', el); if (ct) ct.onclick = () => { this.taxonFilter = null; this.draw(); this.renderNearby(el); };
    F.$$('[data-id]', el).forEach(it => it.onclick = () => this.guide(+it.dataset.id));
    F.$$('[data-ob]', el).forEach(it => it.onclick = () => {
      const o = this.obs.find(x => x.id === +it.dataset.ob);
      if (o) { F.setFollow(false); F.map.setView([o.lat, o.lng], 18); F.ui.sheet('half'); }
    });
  },
  /* field guide card: Wikipedia summary, conservation status, month-by-month seasonality here */
  async guide(id, extra) {
    const sp = { ...(extra || {}), ...(this.species.find(s => s.id === id) || { id, name: extra?.name || '', common: extra?.common || '' }) };
    const c = F.modal(`<div class="row between"><h3>${F.esc(sp.common || sp.name || 'Species')}</h3><button class="btn sm" id="gClose">Close</button></div><div id="gBody"><p class="mut"><span class="spin"></span> Loading field guide…</p></div>`);
    F.$('#gClose', c).onclick = F.closeModal;
    try {
      const ctr = F.center();
      const [tx, hist] = await Promise.all([
        F.fetchJSON(`${F.cfg.inat}/taxa/${id}`),
        F.fetchJSON(`${F.cfg.inat}/observations/histogram?taxon_id=${id}&lat=${ctr[1]}&lng=${ctr[0]}&radius=${Math.max(10, F.state.settings.radiusKm * 3)}&date_field=observed&interval=month_of_year`)
      ]);
      const t = tx.results?.[0] || {};
      const months = hist.results?.month_of_year || {};
      const mv = Array.from({ length: 12 }, (_, i) => months[i + 1] || 0), mx = Math.max(1, ...mv);
      const summary = new DOMParser().parseFromString(t.wikipedia_summary || '', 'text/html').body.textContent || '';
      const cs = t.conservation_status;
      const danger = this.DANGER.find(d => d.re.test(t.name || ''));
      const local = F.guide.all().find(x => x.name === t.name);
      const now = new Date().getMonth();
      F.$('#gBody', c).innerHTML = `
        ${t.default_photo?.medium_url ? `<img class="hero-photo" src="${F.esc(t.default_photo.medium_url)}" alt="">` : ''}
        <p style="margin:8px 0 2px"><i>${F.esc(t.name)}</i> · ${F.esc(t.rank || '')}</p>
        ${cs ? `<p class="warnline" style="font-size:14px">Status: ${F.esc(cs.status_name || cs.status)}${cs.authority ? ' (' + F.esc(cs.authority) + ')' : ''}. Do not disturb.</p>` : ''}
        ${danger ? `<div class="card danger-box" style="font-size:14px"><b>Safety:</b> ${F.esc(danger.tip)}</div>` : ''}
        ${local?.note ? `<p class="warnline" style="font-size:15px">${F.esc(local.note)}</p>` : ''}
        <p style="font-size:15px">${F.esc(summary.slice(0, 700))}${summary.length > 700 ? '…' : ''}</p>
        <h3>When it's seen around here</h3>
        <div class="mbars">${mv.map((v, i) => `<div style="height:${Math.max(3, v / mx * 100)}%;${i === now ? 'background:var(--acc)' : ''}" title="${v}"></div>`).join('')}</div>
        <div class="maxis">${'JFMAMJJASOND'.split('').map(x => `<span>${x}</span>`).join('')}</div>
        <p class="small">Records by month within ${Math.max(10, F.state.settings.radiusKm * 3)} km, all years. Orange is this month.</p>
        <div class="row"><button class="btn pri" id="gMap">Show on map</button><button class="btn" id="gSnd">Sounds</button><button class="btn" id="gLog">Log a sighting</button>
        ${t.wikipedia_url ? `<a class="btn" href="${F.esc(t.wikipedia_url)}" target="_blank" rel="noopener">Wikipedia</a>` : ''}</div>`;
      F.$('#gMap', c).onclick = () => { this.taxonFilter = id; this.group = 'all'; this.draw(); F.closeModal(); F.ui.sheet('closed'); F.toast('Map filtered to ' + (sp.common || t.name)); };
      F.$('#gSnd', c).onclick = () => { F.closeModal(); F.sounds.open({ id, name: t.name, common: t.preferred_common_name || '', group: t.iconic_taxon_name }); };
      F.$('#gLog', c).onclick = () => { F.closeModal(); F.log.openForm('sight', null, { id, name: t.name, common: t.preferred_common_name || '' }); };
    } catch (e) {
      F.$('#gBody', c).innerHTML = '<p class="mut">Could not load the field guide. You may be offline.</p>';
    }
  }
};
