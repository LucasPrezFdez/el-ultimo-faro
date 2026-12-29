// Plantilla del service worker: `vite build` rellena la versión y la lista.
// El HTML se pide siempre a la red, así que las actualizaciones llegan solas;
// sin red se usa la última versión guardada entera.
const CACHE = 'faro-__VERSION__';
const FICHEROS = __FICHEROS__;

self.addEventListener('install', (e) => {
  // `reload` evita mezclar esta versión con copias viejas del navegador.
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FICHEROS.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((l) => Promise.all(l.filter((k) => k.startsWith('faro-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const { request } = e;
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return;
  if (request.mode === 'navigate') e.respondWith(fetch(request).catch(() => caches.match('./', { cacheName: CACHE, ignoreVary: true }).then((r) => r ?? Response.error())));
  else e.respondWith(caches.match(request, { ignoreVary: true }).then((r) => r ?? fetch(request)));
});
