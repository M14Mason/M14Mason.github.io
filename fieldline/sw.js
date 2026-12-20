/* Fieldline service worker: offline app shell, map tiles, photos, sounds, API fallbacks */
const V = 'fl-shell-v3';
const KEEP = [V, 'fl-tiles', 'fl-data', 'fl-img', 'fl-snd', 'fl-lib'];
const SHELL = ['./', 'index.html', 'css/app.css', 'manifest.json',
  'js/core.js', 'js/map.js', 'js/guide.js', 'js/wild.js', 'js/sounds.js', 'js/ai.js', 'js/sky.js', 'js/log.js', 'js/tools.js', 'js/main.js',
  'icons/icon-192.png', 'icons/icon-512.png',
  'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css',
  'https://cdnjs.cloudflare.com/ajax/libs/suncalc/1.9.0/suncalc.min.js',
  'https://cdn.jsdelivr.net/npm/leaflet-rotate@0.2.8/dist/leaflet-rotate.js'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => !KEEP.includes(k)).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

const TILE = /arcgisonline\.com\/ArcGIS\/rest\/services\/.+\/tile\/|basemap\.nationalmap\.gov|tile\.openstreetmap\.org/;
const API = /api\.inaturalist\.org|api\.open-meteo\.com|geo\.sandag\.org|epqs\.nationalmap\.gov|geocode\.arcgis\.com/;
const IMG = /inaturalist-open-data\.s3|static\.inaturalist\.org\/photos|fonts\.(googleapis|gstatic)\.com/;
const LIB = /cdn\.jsdelivr\.net|cdnjs\.cloudflare\.com/;

async function cacheFirst(req, name) {
  const c = await caches.open(name), hit = await c.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  if (res.ok || res.type === 'opaque') c.put(req, res.clone()).catch(() => {});
  return res;
}
async function networkFirst(req, name) {
  const c = await caches.open(name);
  try {
    const res = await fetch(req);
    if (res.ok) c.put(req, res.clone()).catch(() => {});
    return res;
  } catch (err) {
    const hit = await c.match(req);
    if (hit) return hit;
    throw err;
  }
}
/* bundled sounds: cache, and answer Range requests (iPhone Safari needs 206 for audio) */
async function sound(req) {
  const c = await caches.open('fl-snd'), url = req.url.split('#')[0];
  let res = await c.match(url);
  if (!res) {
    res = await fetch(url);
    if (res.ok) await c.put(url, res.clone());
  }
  const range = req.headers.get('range');
  if (!range || !res.ok) return res;
  const buf = await res.clone().arrayBuffer();
  const m = /bytes=(\d*)-(\d*)/.exec(range) || [];
  const start = m[1] ? +m[1] : 0, end = m[2] ? Math.min(+m[2], buf.byteLength - 1) : buf.byteLength - 1;
  return new Response(buf.slice(start, end + 1), {
    status: 206, headers: { 'Content-Type': 'audio/mpeg', 'Content-Range': `bytes ${start}-${end}/${buf.byteLength}`, 'Content-Length': String(end - start + 1), 'Accept-Ranges': 'bytes' }
  });
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const u = req.url;
  if (u.includes('/sounds/') && u.startsWith(self.location.origin)) return e.respondWith(sound(req));
  if (TILE.test(u)) return e.respondWith(cacheFirst(req, 'fl-tiles'));
  if (API.test(u)) return e.respondWith(networkFirst(req, 'fl-data'));
  if (IMG.test(u)) return e.respondWith(cacheFirst(req, 'fl-img'));
  if (LIB.test(u)) return e.respondWith(cacheFirst(req, 'fl-lib'));
  if (u.startsWith(self.location.origin)) {
    /* app files: network first so updates land, cache when offline */
    return e.respondWith(networkFirst(req, V).catch(() => caches.match('index.html')));
  }
  /* everything else (AI model files from Hugging Face are cached by transformers.js itself) */
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window' }).then(cs => cs[0] ? cs[0].focus() : self.clients.openWindow('./')));
});
