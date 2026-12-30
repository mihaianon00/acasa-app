// Ține pagina în telefon, ca să se deschidă și fără semnal. Datele nu trec pe aici.
const NUME = 'acasa-5';
const FISIERE = ['./', 'app.css', 'app.js', 'sync.js', 'qr.js', 'zile.js', 'desene.js', 'manifest.webmanifest', 'icoane/192.png', 'icoane/180.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(NUME).then(c => c.addAll(FISIERE.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())) });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== NUME).map(x => caches.delete(x)))).then(() => self.clients.claim())) });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url), baza = new URL('./', self.location);
  if (e.request.method !== 'GET' || u.origin !== location.origin || !u.pathname.startsWith(baza.pathname) || u.pathname.includes('/api/')) return;
  e.respondWith((async () => {
    const c = await caches.open(NUME), cheie = e.request.mode === 'navigate' ? './' : e.request;
    const retea = fetch(e.request).then(r => { if (r.ok) c.put(cheie, r.clone()); return r });
    retea.catch(() => {});
    const vechi = await c.match(cheie);
    if (!vechi) return retea;
    return Promise.race([retea.catch(() => vechi), new Promise(r => setTimeout(() => r(vechi), 2500))]);
  })());
});
