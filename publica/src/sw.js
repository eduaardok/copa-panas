/* La compilación reemplaza la huella y la lista de archivos (vite.config.ts). */
const CACHE = 'cp3-__HUELLA__';
const ARCHIVOS = ['__ARCHIVOS__'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARCHIVOS.map(a => new Request(a, { cache: 'reload' })))));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('cp3-') && k !== CACHE).map(k => caches.delete(k)))));
});
// La versión nueva espera hasta que la persona la acepte
self.addEventListener('message', e => {
  if (e.data === 'actualizar') self.skipWaiting();
});
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin || url.pathname.startsWith('/api/')) return;
  const clave = e.request.mode === 'navigate' ? '/' : url.pathname;
  e.respondWith(caches.open(CACHE).then(c => c.match(clave)).then(r => r || fetch(e.request)));
});
