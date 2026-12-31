/* Service Worker de VESTRA. Guarda solo el código; las prendas y fotos viven en IndexedDB y nunca pasan por aquí. */
const VERSION = '__VERSION__', FILES = __FILES__, CACHE = 'vestra-codigo-' + VERSION;

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))));
});
self.addEventListener('message', e => { if (e.data === 'actualizar') self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('vestra-codigo-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || !u.href.startsWith(self.registration.scope)) return;
  // Las tendencias se consultan en la red solo cuando el usuario lo pide.
  if (e.request.cache === 'no-cache' && u.pathname.endsWith('/data/trends.json')) return;
  e.respondWith(caches.open(CACHE).then(async c => {
    const hit = await c.match(e.request.mode === 'navigate' ? 'index.html' : e.request, { ignoreSearch: true });
    return hit || fetch(e.request);
  }));
});
