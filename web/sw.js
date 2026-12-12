/* 南大分身 Service Worker：App shell 快取與離線備援。 */
const VERSION = 'v4.0.0';
const CACHE = `nutn-avatar-${VERSION}`;

const APP_SHELL = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/style.css',
  './js/app.js',
  './js/analytics.js',
  './js/avatar.js',
  './js/backend/index.js',
  './js/backend/local.js',
  './js/backend/firebase.js',
  './js/celebrate.js',
  './js/config.js',
  './js/csv.js',
  './js/data.js',
  './js/editor.js',
  './js/haptic.js',
  './js/map.js',
  './js/moderation.js',
  './js/note-card.js',
  './js/pwa.js',
  './js/roles.js',
  './js/share-card.js',
  './js/store.js',
  './js/ui.js',
  './js/views/admin.js',
  './js/views/ar.js',
  './js/views/avatar.js',
  './js/views/compose.js',
  './js/views/explore.js',
  './js/views/game.js',
  './js/views/merchant.js',
  './js/views/missions.js',
  './js/views/note.js',
  './js/views/onboarding.js',
  './js/views/partners.js',
  './js/views/profile.js',
  './icon.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => cache.addAll(APP_SHELL))
      .catch(() => undefined)
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('message', (event) => {
  if (event.data === 'SKIP_WAITING') self.skipWaiting();
});

function isAsset(url) {
  return /\.(?:js|css|webmanifest|svg|png|jpe?g|webp|json|woff2?)$/.test(url.pathname);
}

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const response = await fetch(request);
        const cache = await caches.open(CACHE);
        cache.put(request, response.clone()).catch(() => undefined);
        return response;
      } catch {
        const cache = await caches.open(CACHE);
        return (await cache.match('./index.html'))
          || (await cache.match('./'))
          || new Response('<h1>離線中</h1><p>請連上網路後重新開啟南大分身。</p>', {
            headers: { 'Content-Type': 'text/html; charset=utf-8' },
            status: 200,
          });
      }
    })());
    return;
  }

  if (!isAsset(url)) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const cached = await cache.match(request);
    const network = fetch(request)
      .then((response) => {
        if (response && response.ok) cache.put(request, response.clone()).catch(() => undefined);
        return response;
      })
      .catch(() => null);
    return cached || (await network) || Response.error();
  })());
});
