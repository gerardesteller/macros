// Service worker: guarda la app para que abra sin conexión.
// Sube VERSION en cada publicación para que el móvil descargue los cambios.
const VERSION = 'v1.6.1';
const CACHE = `macros-${VERSION}`;
const SHELL = [
  './', './index.html', './styles.css', './manifest.webmanifest',
  './js/app.js', './js/fb.js', './js/store.js', './js/calc.js', './js/off.js', './js/scanner.js', './js/ui.js', './js/units.js', './js/rules.js', './js/activity.js', './js/ai.js', './js/suggest.js', './js/foods.js', './js/views/day.js', './js/views/entrytools.js',
  './js/views/today.js', './js/views/add.js', './js/views/meals.js', './js/views/pickers.js',
  './js/views/profile.js', './js/views/login.js', './js/views/home.js',
  './vendor/firebase.js', './vendor/firebase-ai.js', './vendor/chunk-IAI7VPSP.js', './vendor/zxing.min.js',
  './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('macros-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Solo se cachea lo propio; Firebase y Open Food Facts van siempre por red.
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then((hit) => {
      const net = fetch(e.request).then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(e.request, copy));
        }
        return res;
      }).catch(() => hit || caches.match('./index.html'));
      return hit || net;
    })
  );
});
