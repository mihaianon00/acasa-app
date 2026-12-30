// Ține pagina în telefon, ca să se deschidă și fără semnal. Datele nu trec pe aici.
// O versiune se ia întreagă sau deloc: toate fișierele vin din aceeași cutie, iar la o versiune nouă pagina se reîncarcă singură.
const NR = 9, NUME = 'acasa-' + NR;
const FISIERE = ['./', 'app.css', 'app.js', 'sync.js', 'qr.js', 'zile.js', 'desene.js', 'manifest.webmanifest', 'icoane/np-192.png', 'icoane/np-180.png'];
const ale = k => k.filter(x => /^acasa-\d+$/.test(x));
self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(NUME);
  await Promise.all(FISIERE.map(async f => { // ?v= ocolește copiile vechi de pe drum
    const r = await fetch(`${f}?v=${NR}`, { cache: 'reload' }); if (!r.ok) throw new Error(f + ' ' + r.status);
    await c.put(f, new Response(await r.blob(), { headers: { 'Content-Type': r.headers.get('Content-Type') || '' } }));
  }));
  await self.skipWaiting();
})()));
self.addEventListener('activate', e => e.waitUntil((async () => {
  const vechi = ale(await caches.keys()).filter(x => x !== NUME);
  await Promise.all(vechi.map(x => caches.delete(x))); await self.clients.claim();
  // paginile de dinainte de versiunea 6 nu știu să se reîncarce singure
  if (vechi.some(x => Number(x.slice(6)) < 6)) for (const p of await self.clients.matchAll({ type: 'window' })) p.navigate(self.registration.scope).catch(() => {});
})()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url), baza = new URL('./', self.location);
  if (e.request.method !== 'GET' || u.origin !== location.origin || !u.pathname.startsWith(baza.pathname) || u.pathname.includes('/api/')) return;
  e.respondWith((async () => (await (await caches.open(NUME)).match(e.request.mode === 'navigate' ? './' : e.request, { ignoreSearch: true })) || fetch(e.request))());
});
