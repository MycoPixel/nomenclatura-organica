// Plantilla del service worker: vite.config.ts completa la versión y la lista de archivos al compilar.
const CACHE = 'no-__VERSION__';
const FILES = __FILES__;
const TIMEOUT = 3000;

self.addEventListener('install', e => e.waitUntil(
  caches.open(CACHE)
    .then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))
    .then(() => self.skipWaiting())
));

// Borra lo que dejaron las versiones anteriores
self.addEventListener('activate', e => e.waitUntil(
  caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('no-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim())
));

// La página se pide a la red, pero con mala señal no se espera más de unos segundos
async function page(request) {
  const saved = await caches.match('/');
  const fresh = fetch(request);
  if (!saved) return fresh;
  const slow = new Promise(resolve => setTimeout(() => resolve(saved), TIMEOUT));
  return Promise.race([fresh.then(res => (res.ok ? res : saved)).catch(() => saved), slow]);
}

self.addEventListener('fetch', e => {
  const { request } = e;
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return;
  e.respondWith(request.mode === 'navigate'
    ? page(request)
    : caches.match(request, { ignoreVary: true }).then(hit => hit ?? fetch(request)));
});
