'use strict';
/* Sounds: bundled offline clip library + live iNaturalist recordings + record-what-you-hear */

F.sounds = {
  lib: null, filter: 'auto', rec: null, chunks: [], recBlob: null,
  CLUES: [
    { k: 'scream', t: 'Woman screaming / shriek', names: ['Tyto alba', 'Puma concolor', 'Urocyon cinereoargenteus', 'Lynx rufus', 'Vulpes vulpes', 'Buteo jamaicensis'] },
    { k: 'yip', t: 'Yips, howls, barking', names: ['Canis latrans', 'Urocyon cinereoargenteus', 'Vulpes vulpes', 'Zalophus californianus', 'Nycticorax nycticorax'] },
    { k: 'hoot', t: 'Hoots', names: ['Bubo virginianus', 'Strix occidentalis caurina', 'Megascops kennicottii', 'Glaucidium gnoma', 'Patagioenas fasciata', 'Zenaida macroura'] },
    { k: 'whistle', t: 'Whistles or flute song', names: ['Ixoreus naevius', 'Catharus ustulatus', 'Catharus guttatus', 'Mimus polyglottos', 'Glaucidium gnoma'] },
    { k: 'ribbit', t: 'Ribbit / croaking', names: ['Pseudacris sierra', 'Lithobates catesbeianus', 'Rana draytonii', 'Anaxyrus boreas'] },
    { k: 'bugle', t: 'Bugle, roar or bellow', names: ['Cervus canadensis nannodes', 'Mirounga angustirostris', 'Odocoileus hemionus columbianus', 'Lithobates catesbeianus'] },
    { k: 'buzz', t: 'Buzzing or rattling', names: ['Crotalus oreganus oreganus', 'Pituophis catenifer catenifer', 'Megaceryle alcyon', 'Dryobates nuttallii', 'Vespula pensylvanica'] },
    { k: 'chirp', t: 'Chirps, squeaks, alarm calls', names: ['Otospermophilus beecheyi', 'Gryllus', 'Lontra canadensis', 'Melozone crissalis', 'Aphelocoma californica', 'Cyanocitta stelleri'] },
    { k: 'snort', t: 'Snort, huff or growl', names: ['Odocoileus hemionus columbianus', 'Procyon lotor', 'Ursus americanus', 'Mephitis mephitis'] },
    { k: 'laugh', t: 'Wild laugh or clatter', names: ['Dryocopus pileatus', 'Rallus obsoletus obsoletus', 'Colaptes auratus', 'Melanerpes formicivorus'] },
    { k: 'snore', t: 'Snoring or hissing', names: ['Tyto alba', 'Didelphis virginiana', 'Cathartes aura', 'Pituophis catenifer catenifer'] }
  ],

  async loadLib() {
    if (this.lib) return this.lib;
    try { this.lib = await (await fetch('sounds/index.json')).json(); } catch (e) { this.lib = {}; }
    return this.lib;
  },
  meta(name) {
    const all = F.guide.all();
    return all.find(s => s.name === name) || all.find(s => s.name.startsWith(name + ' ')) || { name, common: name, group: 'Other', flags: '' };
  },
  isNight() {
    const c = F.center(), T = SunCalc.getTimes(new Date(), c[1], c[0]), n = new Date();
    return n < T.sunrise || n > T.sunset;
  },
  clipHTML(cl) {
    return `<audio controls preload="none" src="${F.esc(cl.file || cl.url)}"></audio>
      <div class="small">${F.esc(cl.by || '')}${cl.license ? ' · ' + F.esc(cl.license.toUpperCase()) : ''}${cl.place ? ' · ' + F.esc(cl.place) : ''}${cl.obs ? ` · <a href="${F.esc(cl.obs)}" target="_blank" rel="noopener">source</a>` : ''}</div>`;
  },
  async render(el) {
    const lib = await this.loadLib();
    const night = this.isNight();
    const keys = Object.keys(lib);
    const resolve = n => lib[n] ? n : keys.find(k => k.startsWith(n + ' ')) || n;
    let names = keys;
    const clue = this.CLUES.find(c => c.k === this.filter);
    if (clue) names = clue.names.map(resolve);
    else if (this.filter === 'auto') names = keys.filter(n => { const m = this.meta(n); return night ? m.flags.includes('n') || ['Amphibia', 'Insecta'].includes(m.group) : !m.flags.includes('n') || m.group === 'Aves'; });
    else if (this.filter !== 'all') names = keys.filter(n => this.meta(n).group === this.filter);
    const items = names.map(n => ({ ...this.meta(n), clips: lib[n] || [] }));
    const recOn = !!this.rec;
    el.innerHTML = `
      <div class="card"><div class="row between"><h3>Hear something?</h3><span class="small">${night ? 'Night mode' : 'Day mode'}</span></div>
        <p class="small" style="margin-top:0">Record it, then compare against the library below. Clips save to your log with location.</p>
        <div class="row"><button class="btn ${recOn ? 'danger' : 'pri'}" id="sRec">${recOn ? 'Stop recording' : 'Record sound'}</button><span id="sRecT" class="mut"></span></div>
        <div id="sRecOut"></div></div>
      <h3>What does it sound like?</h3>
      <div class="chips">${[['auto', night ? 'Likely tonight' : 'Likely now'], ['all', 'All'], ...this.CLUES.map(c => [c.k, c.t]), ['Mammalia', 'Mammals'], ['Aves', 'Birds'], ['Amphibia', 'Frogs & toads'], ['Insecta', 'Insects'], ['Reptilia', 'Reptiles']].map(([k, t]) => `<button class="chip ${this.filter === k ? 'on' : ''}" data-f="${k}">${F.esc(t)}</button>`).join('')}</div>
      <p class="small">${items.length} species · ${Object.values(lib).flat().length} clips stored in the app, play with no signal. Data: iNaturalist recordists, Creative Commons.</p>
      <div class="list">${items.map((s, i) => `
        <div class="card" style="margin:0"><div class="row between"><div><b>${F.esc(s.common || s.name)}</b> ${s.flags?.includes('d') ? '<span class="badge" style="background:#4a1d1d">danger</span>' : ''}<div class="small"><i>${F.esc(s.name)}</i></div></div>
          <button class="btn sm" data-more="${i}">More</button></div>
          ${s.note ? `<div class="small" style="margin:4px 0">${F.esc(s.note)}</div>` : ''}
          ${s.clips.length ? s.clips.map(c => this.clipHTML(c)).join('') : '<div class="small">No offline clip. Tap More to stream recordings.</div>'}</div>`).join('') || '<div class="empty">No clips for this filter.</div>'}</div>
      <div class="card"><h3>Recorded near you</h3><p class="small" style="margin-top:0">Every species people have recorded audio of within 30 km. Streams when online.</p><div id="sNear"><button class="btn" id="sNearBtn">Load list</button></div></div>`;
    F.$$('.chip', el).forEach(b => b.onclick = () => { this.filter = b.dataset.f; this.render(el); });
    F.$$('[data-more]', el).forEach(b => b.onclick = () => this.open(items[+b.dataset.more]));
    F.$('#sRec', el).onclick = () => this.rec ? this.stopRec() : this.startRec(el);
    F.$('#sNearBtn', el).onclick = () => this.near(F.$('#sNear', el));
    /* one clip plays at a time */
    F.$$('audio', el).forEach(a => a.addEventListener('play', () => F.$$('audio').forEach(o => o !== a && o.pause())));
  },
  async near(box) {
    box.innerHTML = '<span class="spin"></span>';
    try {
      const c = F.center();
      const d = await F.fetchJSON(`${F.cfg.inat}/observations/species_counts?lat=${c[1]}&lng=${c[0]}&radius=30&sounds=true&per_page=200`);
      const rs = d.results || [];
      box.innerHTML = `<div class="list">${rs.map((r, i) => `<div class="item" data-i="${i}">${r.taxon.default_photo?.square_url ? `<img src="${F.esc(r.taxon.default_photo.square_url)}" alt="" loading="lazy">` : '<div class="ph">?</div>'}
        <div class="tx"><b>${F.esc(r.taxon.preferred_common_name || r.taxon.name)}</b><i>${F.esc(r.taxon.name)}</i></div><span class="badge">${r.count} rec.</span></div>`).join('') || '<div class="empty">None found</div>'}</div>`;
      F.$$('.item', box).forEach(it => it.onclick = () => { const t = rs[+it.dataset.i].taxon; this.open({ id: t.id, name: t.name, common: t.preferred_common_name || '', group: t.iconic_taxon_name }); });
    } catch (e) { box.innerHTML = '<p class="mut">Needs signal.</p>'; }
  },
  /* species sound sheet: offline clips first, then live recordings (local first, then anywhere) */
  async open(s) {
    const lib = await this.loadLib();
    const own = lib[s.name] || [];
    const c = F.modal(`<div class="row between"><h3>${F.esc(s.common || s.name)} sounds</h3><button class="btn sm" id="soClose">Close</button></div>
      <p class="small"><i>${F.esc(s.name)}</i></p>
      ${own.length ? `<h3 style="font-size:16px">Saved in the app</h3>${own.map(x => this.clipHTML(x)).join('')}` : ''}
      <h3 style="font-size:16px;margin-top:10px">More recordings</h3><div id="soLive"><span class="spin"></span></div>`);
    F.$('#soClose', c).onclick = () => { F.$$('audio', c).forEach(a => a.pause()); F.closeModal(); };
    const live = F.$('#soLive', c);
    try {
      const ctr = F.center(), tq = s.id ? `taxon_id=${s.id}` : `taxon_name=${encodeURIComponent(s.name)}`;
      const clips = [];
      for (const extra of [`&lat=${ctr[1]}&lng=${ctr[0]}&radius=300`, '']) {
        const d = await F.fetchJSON(`${F.cfg.inat}/observations?${tq}&sounds=true&quality_grade=research&per_page=30${extra}`);
        for (const o of d.results || []) for (const snd of o.sounds || []) {
          if (!snd.license_code || snd.hidden || clips.some(x => x.id === snd.id)) continue;
          clips.push({ id: snd.id, url: snd.file_url, by: snd.attribution, license: snd.license_code, place: o.place_guess, obs: o.uri, type: snd.file_content_type });
        }
        if (clips.length >= 6) break;
      }
      clips.sort((a, b) => /wav/.test(a.type) - /wav/.test(b.type));
      live.innerHTML = clips.slice(0, 8).map(x => this.clipHTML(x)).join('') || '<p class="mut">No openly licensed recordings yet.</p>';
      F.$$('audio', c).forEach(a => a.addEventListener('play', () => F.$$('audio').forEach(o => o !== a && o.pause())));
    } catch (e) { live.innerHTML = '<p class="mut">Streaming needs signal. Offline clips above still work.</p>'; }
  },
  /* record what you hear (up to 60 s) */
  async startRec(el) {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: true } });
      const type = ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm'].find(t => window.MediaRecorder && MediaRecorder.isTypeSupported(t)) || '';
      this.chunks = [];
      this.rec = new MediaRecorder(stream, type ? { mimeType: type } : undefined);
      this.rec.ondataavailable = e => e.data.size && this.chunks.push(e.data);
      this.rec.onstop = () => {
        stream.getTracks().forEach(t => t.stop());
        this.recBlob = new Blob(this.chunks, { type: this.rec?.mimeType || type || 'audio/webm' });
        this.rec = null; this.showRec(el);
      };
      this.rec.start();
      this.t0 = Date.now();
      this.render(el);
      this.tick = setInterval(() => {
        const s = Math.round((Date.now() - this.t0) / 1000);
        const t = F.$('#sRecT'); if (t) t.textContent = `${s}s / 60s`;
        if (s >= 60) this.stopRec();
      }, 500);
    } catch (e) { F.toast('Microphone blocked. Allow it in your browser settings.'); }
  },
  stopRec() { clearInterval(this.tick); this.rec?.state === 'recording' && this.rec.stop(); },
  showRec(el) {
    this.render(el).then(() => {
      const out = F.$('#sRecOut', el); if (!out || !this.recBlob) return;
      const u = URL.createObjectURL(this.recBlob);
      out.innerHTML = `<audio controls src="${u}" style="margin-top:8px"></audio>
        <label class="f" for="sNote">What do you think it is?</label><input type="text" id="sNote" placeholder="e.g. owl? fox?">
        <div class="row" style="margin-top:8px"><button class="btn pri" id="sSave">Save to log</button><button class="btn" id="sDrop">Discard</button></div>`;
      F.$('#sSave', out).onclick = async () => {
        const p = F.log.where();
        const rec = { id: F.uid(), t: Date.now(), lat: p[1], lng: p[0], type: 'sound', title: F.$('#sNote', out).value.trim() || 'Unknown sound', notes: `Recorded ${F.fmtDate(Date.now())}`, audio: this.recBlob };
        await F.db.put('waypoints', rec); F.log.wps.push(rec); F.log.draw();
        this.recBlob = null; out.innerHTML = ''; F.toast('Sound saved to your log');
      };
      F.$('#sDrop', out).onclick = () => { this.recBlob = null; out.innerHTML = ''; };
    });
  }
};
