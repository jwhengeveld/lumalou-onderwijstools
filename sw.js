/**
 * Clean Offline-First Service Worker for Cloud Remote (Play Store / Asset-Free Branch)
 * Caches the entire app shell locally so the app launches and controls BLE devices 100% offline.
 */

const SHELL_CACHE = 'cloud-remote-shell-v2';
const FONT_CACHE = 'cloud-remote-fonts-v1';

const APP_SHELL_URLS = [
  '/',
  '/index.html',
  '/manifest.webmanifest',
  '/css/styles.css',
  '/js/app.js',
  '/js/i18n.js',
  '/js/ble-engine.js',
  '/js/mpid-crypto.js',
  '/js/devices-catalog.js',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/icons/icon-maskable-512.png',
  '/icons/apple-touch-icon.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(SHELL_CACHE).then((cache) => cache.addAll(APP_SHELL_URLS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  const keep = new Set([SHELL_CACHE, FONT_CACHE]);
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => !keep.has(k)).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  if (url.origin === 'https://fonts.googleapis.com' || url.origin === 'https://fonts.gstatic.com') {
    event.respondWith(
      caches.open(FONT_CACHE).then(async (cache) => {
        const cached = await cache.match(request);
        const networkPromise = fetch(request).then((res) => {
          if (res && res.ok) cache.put(request, res.clone());
          return res;
        }).catch(() => cached);
        return cached || networkPromise || new Response('', { status: 200 });
      })
    );
    return;
  }

  if (url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith(
      caches.open(SHELL_CACHE).then(async (cache) => {
        const cached = (await cache.match('/index.html')) || (await cache.match('/'));
        const networkPromise = fetch(request).then((res) => {
          if (res && res.ok) {
            cache.put('/index.html', res.clone());
            cache.put('/', res.clone());
          }
          return res;
        }).catch(() => null);
        if (cached) {
          event.waitUntil(networkPromise);
          return cached;
        }
        return (await networkPromise) || new Response('Offline', { status: 503 });
      })
    );
    return;
  }

  event.respondWith(
    caches.open(SHELL_CACHE).then(async (cache) => {
      const cached = await cache.match(request, { ignoreSearch: true });
      const networkPromise = fetch(request).then((res) => {
        if (res && res.ok) cache.put(request, res.clone());
        return res;
      }).catch(() => null);
      if (cached) {
        event.waitUntil(networkPromise);
        return cached;
      }
      return (await networkPromise) || new Response('Offline', { status: 503 });
    })
  );
});
