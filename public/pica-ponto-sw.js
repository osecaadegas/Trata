// Mantém o Pica Ponto a abrir sem rede. Nunca guarda dados nem pedidos ao servidor de dados.
const CACHE = 'pica-ponto-v1';
const PAGE = '/pica-ponto';
self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll([PAGE, '/pica-ponto.webmanifest', '/pica-ponto-192.png'])).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));
self.addEventListener('message', (event) => {
  if (event.data?.type !== 'assets') return;
  const urls = event.data.urls.filter((u) => new URL(u).origin === self.location.origin && new URL(u).pathname.startsWith('/assets/'));
  event.waitUntil(caches.open(CACHE).then(async (c) => {
    await Promise.all(urls.map(async (u) => (await c.match(u)) || c.add(u).catch(() => {})));
    // Só fica a versão em uso.
    for (const req of await c.keys()) if (new URL(req.url).pathname.startsWith('/assets/') && !urls.includes(req.url)) await c.delete(req);
  }));
});
self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== self.location.origin) return;
  if (event.request.mode === 'navigate') {
    event.respondWith(fetch(event.request).then((res) => {
      if (res.ok && !res.redirected) { const copy = res.clone(); event.waitUntil(caches.open(CACHE).then((c) => c.put(PAGE, copy))); }
      return res;
    }).catch(() => caches.match(PAGE)));
  } else if (url.pathname.startsWith('/assets/') || url.pathname.startsWith('/pica-ponto')) {
    event.respondWith(caches.match(event.request).then((hit) => hit || fetch(event.request)));
  }
});
