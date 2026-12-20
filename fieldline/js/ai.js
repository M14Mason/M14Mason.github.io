'use strict';
/* Offline species ID. Uses OpenAI CLIP (ViT-B/32, 8-bit) running in the browser via transformers.js.
   Setup (needs signal once, ~155 MB): downloads the model and turns every local species name into a vector.
   After that, photos are matched against those vectors fully offline. */

F.ai = {
  LIB: 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.2/dist/transformers.min.js',
  MODEL: 'Xenova/clip-vit-base-patch32',
  T: null, proc: null, vis: null, index: null, busy: false,
  EXTRA: [['person', 'a person', 'Other'], ['house', 'a house or building', 'Other'], ['vehicle', 'a car or truck', 'Other'], ['landscape', 'an empty landscape with no animals', 'Other'], ['rock', 'a rock or mineral', 'Other'], ['food', 'food on a plate', 'Other'], ['screen', 'a phone or computer screen', 'Other']],
  async lib() {
    if (!this.T) {
      this.T = await import(this.LIB);
      this.T.env.allowLocalModels = false;
      this.T.env.useBrowserCache = true;
    }
    return this.T;
  },
  async loadIndex() {
    if (this.index) return this.index;
    const x = await F.db.get('aiIndex').catch(() => null);
    if (x) this.index = { ...x, emb: new Float32Array(x.emb) };
    return this.index;
  },
  ready() { return !!this.index; },
  prompt(s) {
    const w = F.guide.GROUP_WORD[s.group] || 'organism';
    if (s.group === 'Other') return `a photo of ${s.common}.`;
    return `a photo of a ${s.common || s.name}, a type of ${w}.`;
  },
  /* one-time setup: model download + species text vectors */
  async setup(progress) {
    if (this.busy) return; this.busy = true;
    try {
      const T = await this.lib();
      const pc = d => { if (d.status === 'progress' && d.file) progress(`Downloading ${d.file.split('/').pop()}: ${Math.round(d.progress || 0)}%`); };
      progress('Loading AI engine…');
      const tok = await T.AutoTokenizer.from_pretrained(this.MODEL, { progress_callback: pc });
      const txt = await T.CLIPTextModelWithProjection.from_pretrained(this.MODEL, { dtype: 'q8', device: 'wasm', progress_callback: pc });
      this.proc = await T.AutoProcessor.from_pretrained(this.MODEL, { progress_callback: pc });
      this.vis = await T.CLIPVisionModelWithProjection.from_pretrained(this.MODEL, { dtype: 'q8', device: 'wasm', progress_callback: pc });
      /* label set: every species in the region pack + built-ins, most-recorded first, plus "not wildlife" catch-alls */
      const sp = F.guide.all().filter(s => s.common || s.name)
        .sort((a, b) => (b.builtin ? 1e9 : b.count || 0) - (a.builtin ? 1e9 : a.count || 0)).slice(0, 3000);
      const labels = sp.map(s => ({ id: s.id || null, name: s.name, common: s.common || s.name, group: s.group, count: s.count || 0 }))
        .concat(this.EXTRA.map(([n, c, g]) => ({ id: null, name: n, common: c, group: g, count: 0 })));
      let dim = 0, emb = null;
      const B = 32;
      for (let i = 0; i < labels.length; i += B) {
        const batch = labels.slice(i, i + B);
        const inp = tok(batch.map(l => this.prompt(l)), { padding: true, truncation: true });
        const { text_embeds } = await txt(inp);
        dim = text_embeds.dims[1];
        if (!emb) emb = new Float32Array(labels.length * dim);
        const d = text_embeds.data;
        for (let k = 0; k < batch.length; k++) {
          let n = 0; for (let j = 0; j < dim; j++) n += d[k * dim + j] ** 2; n = Math.sqrt(n) || 1;
          for (let j = 0; j < dim; j++) emb[(i + k) * dim + j] = d[k * dim + j] / n;
        }
        progress(`Learning species names ${Math.min(i + B, labels.length)}/${labels.length}`);
        await new Promise(r => setTimeout(r, 0));
      }
      txt.dispose?.();
      this.index = { labels, dim, emb, at: Date.now() };
      await F.db.set('aiIndex', { labels, dim, emb: emb.buffer, at: this.index.at });
      progress(`Ready: ${labels.length.toLocaleString()} species, works offline`);
    } finally { this.busy = false; }
  },
  async identify(file) {
    await this.loadIndex();
    if (!this.index) throw new Error('not set up');
    const T = await this.lib();
    if (!this.vis) {
      this.proc = await T.AutoProcessor.from_pretrained(this.MODEL);
      this.vis = await T.CLIPVisionModelWithProjection.from_pretrained(this.MODEL, { dtype: 'q8', device: 'wasm' });
    }
    const img = await T.RawImage.fromBlob(file);
    const { image_embeds } = await this.vis(await this.proc(img));
    const v = image_embeds.data, { dim, emb, labels } = this.index;
    let n = 0; for (let j = 0; j < dim; j++) n += v[j] ** 2; n = Math.sqrt(n) || 1;
    const logits = new Float32Array(labels.length);
    for (let i = 0; i < labels.length; i++) {
      let s = 0; for (let j = 0; j < dim; j++) s += emb[i * dim + j] * v[j];
      /* CLIP scale 100, plus a small boost for species often recorded nearby */
      logits[i] = 100 * s / n + 0.35 * Math.log10(1 + labels[i].count);
    }
    const mx = Math.max(...logits); let sum = 0;
    const p = Array.from(logits, l => { const e = Math.exp(l - mx); sum += e; return e; });
    return p.map((x, i) => ({ ...labels[i], p: x / sum })).sort((a, b) => b.p - a.p).slice(0, 6);
  },
  async render(el) {
    await this.loadIndex();
    const r = this.index;
    el.innerHTML = `
      <div class="card"><h3>Identify from a photo</h3>
      ${r ? `<p class="small" style="margin-top:0">On-device AI. ${r.labels.length.toLocaleString()} local species. Works with no signal.</p>
        <label class="btn pri" for="aiFile">Take or choose photo</label><input type="file" id="aiFile" accept="image/*" capture="environment" hidden>
        <p class="small">Fill the frame with the animal, leaf or flower. One subject per photo works best.</p>`
      : `<p style="margin-top:0">One-time setup downloads the AI model (about 155 MB) and teaches it every species in your area. Use Wi-Fi. After that it runs fully offline on your phone.</p>
        ${F.guide.pack ? '' : '<p class="small warnline">Tip: download the region pack first (Guide tab) so the AI knows every local species, not just the built-in list.</p>'}
        <button class="btn pri" id="aiSetup">Set up offline AI</button>`}
      <div id="aiProg" class="mut" style="margin-top:8px"></div></div>
      <div id="aiOut"></div>
      ${r ? `<details class="card"><summary>How accurate is this?</summary><p class="small">It uses CLIP, a general vision model that compares your photo to the name of each species. Good on distinct animals (bear vs coyote vs deer, owls, snakes). Weaker on look-alikes (similar sparrows, oaks, small insects). Treat it as a strong hint and confirm with the field guide. Never use it to decide if a mushroom or plant is safe to eat or touch.</p>
        <button class="btn sm" id="aiRedo">Rebuild species list</button></details>` : ''}`;
    const prog = m => { const p = F.$('#aiProg'); if (p) p.textContent = m; };
    const go = async () => {
      try { await this.setup(prog); this.render(el); }
      catch (e) { console.error(e); prog('Setup failed: ' + (e.message || e) + '. Check signal and storage space, then retry.'); }
    };
    const s = F.$('#aiSetup', el); if (s) s.onclick = go;
    const rd = F.$('#aiRedo', el); if (rd) rd.onclick = go;
    const f = F.$('#aiFile', el);
    if (f) f.onchange = async e => {
      const file = e.target.files[0]; if (!file) return;
      const out = F.$('#aiOut', el), url = URL.createObjectURL(file);
      out.innerHTML = `<img class="hero-photo" src="${url}" alt=""><p class="mut"><span class="spin"></span> Thinking… first run loads the model (10-30 s)</p>`;
      try {
        const res = await this.identify(file), top = res[0];
        const all = F.guide.all();
        const info = x => all.find(s => s.name === x.name) || {};
        const unsure = top.p < 0.3, notWild = top.group === 'Other' && !top.id;
        out.innerHTML = `<img class="hero-photo" src="${url}" alt="">
          <div class="card ${info(top).flags?.includes('d') ? 'danger-box' : ''}">
            <p class="small" style="margin:0">${notWild ? 'Probably not wildlife' : unsure ? 'Best guess (low confidence)' : 'Most likely'}</p>
            <h2 style="margin:2px 0">${F.esc(top.common)}</h2><p class="mut" style="margin:0"><i>${F.esc(top.group === 'Other' ? '' : top.name)}</i> · ${Math.round(top.p * 100)}% match</p>
            ${info(top).note ? `<p style="margin:8px 0 0">${F.esc(info(top).note)}</p>` : ''}
            ${notWild ? '' : `<div class="row" style="margin-top:10px"><button class="btn sm" data-a="guide" data-i="0">Field guide</button><button class="btn sm" data-a="snd" data-i="0">Sounds</button><button class="btn sm pri" data-a="log" data-i="0">Log sighting</button></div>`}</div>
          <h3>Other possibilities</h3>
          <div class="list">${res.slice(1).map((x, i) => `<div class="item" data-a="guide" data-i="${i + 1}">${info(x).photo ? `<img src="${F.esc(info(x).photo)}" alt="">` : `<div class="ph">${F.esc(x.common[0])}</div>`}
            <div class="tx"><b>${F.esc(x.common)}</b><i>${F.esc(x.group === 'Other' ? 'not wildlife' : x.name)}</i></div><span class="badge">${Math.round(x.p * 100)}%</span></div>`).join('')}</div>`;
        F.$$('[data-a]', out).forEach(b => b.onclick = () => {
          const x = res[+b.dataset.i], s = { ...info(x), ...x };
          if (x.group === 'Other' && !x.id) return;
          if (b.dataset.a === 'guide') F.guide.open(s);
          else if (b.dataset.a === 'snd') F.sounds.open(s);
          else F.log.openForm('sight', null, { id: x.id, name: x.name, common: x.common, group: x.group });
        });
      } catch (err) {
        console.error(err);
        out.innerHTML = `<p class="mut">Could not run the AI: ${F.esc(err.message || err)}. If you just set it up, reopen the app once with signal.</p>`;
      }
    };
  }
};
