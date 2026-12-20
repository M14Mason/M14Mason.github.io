'use strict';
/* Fieldline core: shared state, helpers, geometry math, storage */
window.F = {};

F.cfg = {
  /* public county parcel layers (no owner names). Picked by location. */
  parcelSources: [
    { id: 'marin', name: 'Marin County GIS', bbox: [-123.05, 37.80, -122.38, 38.33],
      url: 'https://services6.arcgis.com/T8eS7sop5hLmgRRH/ArcGIS/rest/services/Parcels/FeatureServer/0/query', fields: 'Parcel,Prop_ID', apnField: 'Prop_ID' },
    { id: 'sandag', name: 'SanGIS / SANDAG', bbox: [-117.62, 32.53, -116.08, 33.51], address: true,
      url: 'https://geo.sandag.org/server/rest/services/Hosted/Parcels/FeatureServer/0/query', apnField: 'apn',
      fields: 'apn,acreage,situs_address,situs_pre_dir,situs_street,situs_suffix,situs_community,situs_zip,legldesc,asr_landuse,subname,year_effective,total_lvg_area,nucleus_zone_cd' }
  ],
  home0: [-122.5697, 38.1074],
  geocodeUrl: 'https://geocode.arcgis.com/arcgis/rest/services/World/GeocodeServer/findAddressCandidates',
  inat: 'https://api.inaturalist.org/v1'
};

F.defaults = {
  address: '', alertFt: 50, radiusKm: 3, days: 365, research: true,
  notify: false, basemap: 'hybrid', showParcels: true, showWild: true, showEdgeLine: true
};

F.state = {
  pos: null, acc: null, alt: null, speed: null, heading: null,
  home: null, settings: { ...F.defaults }, inside: null, edge: null,
  follow: true, mode: null, target: null
};

/* DOM + formatting helpers */
F.$ = (s, r = document) => r.querySelector(s);
F.$$ = (s, r = document) => [...r.querySelectorAll(s)];
F.esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
F.uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
F.ft = m => m * 3.28084;
F.fmtDist = m => {
  if (m == null || isNaN(m)) return '–';
  const ft = m * 3.28084;
  return ft < 1000 ? `${Math.round(ft)} ft` : `${(m / 1609.344).toFixed(2)} mi`;
};
F.fmtArea = m2 => {
  const ac = m2 / 4046.856;
  return ac >= 0.1 ? `${ac.toFixed(2)} acres` : `${Math.round(m2 * 10.7639).toLocaleString()} sq ft`;
};
F.fmtTime = d => (d instanceof Date && !isNaN(d)) ? d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) : '–';
F.fmtDate = t => new Date(t).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
F.localISODate = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/* tiny event bus */
const bus = {};
F.on = (e, fn) => (bus[e] = bus[e] || []).push(fn);
F.emit = (e, d) => (bus[e] || []).forEach(fn => { try { fn(d); } catch (err) { console.error(e, err); } });

F.toast = (msg, ms = 2800) => {
  const t = F.$('#toast');
  t.textContent = msg; t.classList.add('show');
  clearTimeout(F._tt); F._tt = setTimeout(() => t.classList.remove('show'), ms);
};

F.download = (name, data, type = 'application/json') => {
  const b = data instanceof Blob ? data : new Blob([data], { type });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(b); a.download = name;
  document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
};

F.fetchJSON = async (url, timeout = 15000) => {
  const ctl = new AbortController();
  const to = setTimeout(() => ctl.abort(), timeout);
  try {
    const r = await fetch(url, { signal: ctl.signal });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return await r.json();
  } finally { clearTimeout(to); }
};

/* modal */
F.modal = html => {
  const m = F.$('#modal'), c = F.$('#modalCard');
  c.innerHTML = html; m.hidden = false;
  return c;
};
F.closeModal = () => { F.$('#modal').hidden = true; F.$('#modalCard').innerHTML = ''; };

/* Deletes need two confirmations: a modal, then a second tap on the armed button */
F.confirmDelete = (what, fn) => {
  const c = F.modal(`<h3>Delete ${F.esc(what)}?</h3>
    <p class="mut">This can't be undone. Tap Delete, then tap again to confirm.</p>
    <div class="row"><button class="btn danger" id="cdYes">Delete</button><button class="btn" id="cdNo">Cancel</button></div>`);
  const yes = F.$('#cdYes', c);
  F.$('#cdNo', c).onclick = F.closeModal;
  yes.onclick = () => {
    if (yes.dataset.armed) { F.closeModal(); fn(); return; }
    yes.dataset.armed = 1; yes.classList.add('armed'); yes.textContent = 'Tap again to delete';
  };
};

/* Geometry math (no library). Coordinates are [lng, lat]. */
F.geo = {
  R: 6371008.8,
  hav(a, b) {
    const r = Math.PI / 180, dLat = (b[1] - a[1]) * r, dLng = (b[0] - a[0]) * r;
    const s = Math.sin(dLat / 2) ** 2 + Math.cos(a[1] * r) * Math.cos(b[1] * r) * Math.sin(dLng / 2) ** 2;
    return 2 * F.geo.R * Math.asin(Math.sqrt(s));
  },
  bearing(a, b) {
    const r = Math.PI / 180;
    const y = Math.sin((b[0] - a[0]) * r) * Math.cos(b[1] * r);
    const x = Math.cos(a[1] * r) * Math.sin(b[1] * r) - Math.sin(a[1] * r) * Math.cos(b[1] * r) * Math.cos((b[0] - a[0]) * r);
    return (Math.atan2(y, x) / r + 360) % 360;
  },
  cardinal: d => ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'][Math.round(d / 22.5) % 16],
  polys(g) { if (!g) return []; return g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : []; },
  /* local flat projection in meters around origin o */
  proj(o) {
    const kx = 111320 * Math.cos(o[1] * Math.PI / 180), ky = 110574;
    return { f: p => [(p[0] - o[0]) * kx, (p[1] - o[1]) * ky], i: q => [q[0] / kx + o[0], q[1] / ky + o[1]] };
  },
  inRing(p, ring) {
    let c = false;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const a = ring[i], b = ring[j];
      if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) c = !c;
    }
    return c;
  },
  inside(p, g) {
    return F.geo.polys(g).some(poly => F.geo.inRing(p, poly[0]) && !poly.slice(1).some(h => F.geo.inRing(p, h)));
  },
  /* nearest point on any ring edge: {d meters, pt [lng,lat]} */
  nearestEdge(p, g) {
    const pr = F.geo.proj(p);
    let best = { d: Infinity, pt: null };
    for (const poly of F.geo.polys(g)) for (const ring of poly) {
      for (let i = 0; i < ring.length - 1; i++) {
        const a = pr.f(ring[i]), b = pr.f(ring[i + 1]);
        const dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy;
        let t = L2 ? -(a[0] * dx + a[1] * dy) / L2 : 0;
        t = Math.max(0, Math.min(1, t));
        const x = a[0] + t * dx, y = a[1] + t * dy, d = Math.hypot(x, y);
        if (d < best.d) best = { d, pt: pr.i([x, y]) };
      }
    }
    return best;
  },
  area(g) {
    let s = 0;
    for (const poly of F.geo.polys(g)) {
      const pr = F.geo.proj(poly[0][0]);
      poly.forEach((ring, k) => {
        let a = 0;
        for (let i = 0; i < ring.length - 1; i++) { const p = pr.f(ring[i]), q = pr.f(ring[i + 1]); a += p[0] * q[1] - q[0] * p[1]; }
        s += (k ? -1 : 1) * Math.abs(a) / 2;
      });
    }
    return s;
  },
  perimeter(g) {
    let s = 0;
    for (const poly of F.geo.polys(g)) for (let i = 0; i < poly[0].length - 1; i++) s += F.geo.hav(poly[0][i], poly[0][i + 1]);
    return s;
  },
  bbox(g) {
    let w = 180, s = 90, e = -180, n = -90;
    for (const poly of F.geo.polys(g)) for (const c of poly[0]) { w = Math.min(w, c[0]); e = Math.max(e, c[0]); s = Math.min(s, c[1]); n = Math.max(n, c[1]); }
    return [w, s, e, n];
  },
  center(g) {
    const polys = F.geo.polys(g);
    if (!polys.length) return null;
    let bestRing = polys[0][0], bestA = 0;
    for (const p of polys) { const a = Math.abs(F.geo.area({ type: 'Polygon', coordinates: [p[0]] })); if (a > bestA) { bestA = a; bestRing = p[0]; } }
    const pr = F.geo.proj(bestRing[0]);
    let A = 0, cx = 0, cy = 0;
    for (let i = 0; i < bestRing.length - 1; i++) {
      const p = pr.f(bestRing[i]), q = pr.f(bestRing[i + 1]), k = p[0] * q[1] - q[0] * p[1];
      A += k; cx += (p[0] + q[0]) * k; cy += (p[1] + q[1]) * k;
    }
    if (!A) return bestRing[0];
    return pr.i([cx / (3 * A), cy / (3 * A)]);
  },
  /* real corners only: drops nearly straight vertices (curve points) */
  corners(g, minTurn = 12) {
    const out = [];
    for (const poly of F.geo.polys(g)) {
      const ring = poly[0].slice(0, -1), n = ring.length;
      for (let i = 0; i < n; i++) {
        const a = ring[(i - 1 + n) % n], b = ring[i], c = ring[(i + 1) % n];
        const t = Math.abs(((F.geo.bearing(b, c) - F.geo.bearing(a, b)) + 540) % 360 - 180);
        if (t >= minTurn && !out.some(o => F.geo.hav(o, b) < 8)) out.push(b);
      }
    }
    return out.slice(0, 60);
  },
  dms(lat, lng) {
    const f = (v, p, n) => { const a = Math.abs(v), d = Math.floor(a), m = Math.floor((a - d) * 60), s = ((a - d - m / 60) * 3600).toFixed(1); return `${d}°${m}'${s}"${v >= 0 ? p : n}`; };
    return `${f(lat, 'N', 'S')} ${f(lng, 'E', 'W')}`;
  }
};

/* The point the app is "about": home parcel center, else GPS, else map center */
F.center = () => {
  if (F.state.home) return F.geo.center(F.state.home.geometry);
  if (F.state.pos) return F.state.pos;
  if (F.map) { const c = F.map.getCenter(); return [c.lng, c.lat]; }
  return F.cfg.home0;
};

/* IndexedDB storage: waypoints, sightings, tracks, kv */
F.db = (() => {
  let dbp;
  const open = () => dbp || (dbp = new Promise((res, rej) => {
    const r = indexedDB.open('fieldline', 1);
    r.onupgradeneeded = () => {
      const d = r.result;
      ['waypoints', 'sightings', 'tracks'].forEach(s => d.createObjectStore(s, { keyPath: 'id' }));
      d.createObjectStore('kv');
    };
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  }));
  const tx = async (store, mode, fn) => {
    const d = await open();
    return new Promise((res, rej) => {
      const t = d.transaction(store, mode), req = fn(t.objectStore(store));
      t.oncomplete = () => res(req ? req.result : undefined);
      t.onerror = () => rej(t.error);
    });
  };
  return {
    all: s => tx(s, 'readonly', st => st.getAll()),
    put: (s, v) => tx(s, 'readwrite', st => st.put(v)),
    del: (s, k) => tx(s, 'readwrite', st => st.delete(k)),
    clear: s => tx(s, 'readwrite', st => st.clear()),
    get: k => tx('kv', 'readonly', st => st.get(k)),
    set: (k, v) => tx('kv', 'readwrite', st => st.put(v, k))
  };
})();

F.saveSettings = () => F.db.set('settings', F.state.settings).catch(() => {});

/* Shrink a photo to max 1600px JPEG so the log doesn't eat phone storage */
F.shrinkPhoto = file => new Promise(res => {
  if (!file) return res(null);
  const img = new Image(), url = URL.createObjectURL(file);
  img.onload = () => {
    const k = Math.min(1, 1600 / Math.max(img.width, img.height));
    const c = document.createElement('canvas');
    c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    URL.revokeObjectURL(url);
    c.toBlob(b => res(b || file), 'image/jpeg', 0.82);
  };
  img.onerror = () => { URL.revokeObjectURL(url); res(file); };
  img.src = url;
});

F.icon = name => {
  const p = {
    map: '<path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2z"/><path d="M9 4v14M15 6v14"/>',
    paw: '<circle cx="12" cy="15.5" r="3.5"/><circle cx="6.5" cy="10" r="1.8"/><circle cx="10" cy="6.5" r="1.8"/><circle cx="14" cy="6.5" r="1.8"/><circle cx="17.5" cy="10" r="1.8"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    log: '<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 13h7M9 17h5"/>',
    tool: '<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2.2 4.8-4.8 2.2 2.2-4.8z"/>',
    locate: '<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>',
    layers: '<path d="m12 3 9 5-9 5-9-5z"/><path d="m3 13 9 5 9-5"/>',
    home: '<path d="M3 11 12 4l9 7"/><path d="M5 10v10h14V10"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    heading: '<path d="M12 3 19 20l-7-4-7 4z" fill="currentColor"/>'
  }[name] || '';
  return `<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
};
