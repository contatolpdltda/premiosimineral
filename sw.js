/* Service worker: guarda o app no tablet para funcionar sem internet */
const CACHE = 'checkin-f6e4ceb3e4';
const ARQ = ["./", "index.html", "manifest.webmanifest", "dados.enc.json", "logo.png", "icon-192.png", "icon-512.png", "fonts/barlow-latin-400-normal.woff2", "fonts/barlow-latin-600-normal.woff2", "fonts/barlow-latin-700-normal.woff2", "fonts/barlow-latin-800-normal.woff2"];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARQ)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const url = new URL(req.url); if (url.origin !== location.origin) return;
  const fresco = req.mode === 'navigate' || url.pathname.endsWith('dados.enc.json') || url.pathname.endsWith('index.html');
  if (fresco) {
    // com internet: busca a versão nova (até 4 s) e guarda; sem internet: usa a guardada
    e.respondWith(new Promise(res => {
      let feito = false; const usaCache = () => caches.match(req, { ignoreSearch: true }).then(r => r || caches.match('./')).then(r => { if (!feito) { feito = true; res(r); } });
      const t = setTimeout(usaCache, 4000);
      fetch(req).then(r => { if (r && r.ok) { const cp = r.clone(); caches.open(CACHE).then(c => c.put(req, cp)); } clearTimeout(t); if (!feito) { feito = true; res(r); } }).catch(() => { clearTimeout(t); usaCache(); });
    }));
  } else {
    e.respondWith(caches.match(req, { ignoreSearch: true }).then(r => r || fetch(req).then(n => { const cp = n.clone(); caches.open(CACHE).then(c => c.put(req, cp)); return n; })));
  }
});
