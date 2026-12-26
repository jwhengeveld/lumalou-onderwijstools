/**
 * Offline-First + Network-Fresh Service Worker for LumaLink
 * - Online: fetches fresh app shell immediately so UI updates appear on first load, and updates local cache.
 * - Offline: serves full app shell instantly from local cache so BLE control works 100% offline.
 */

const SHELL_CACHE = 'lumalink-shell-v12';
const FONT_CACHE = 'lumalink-fonts-v1';

const APP_SHELL_URLS = [
  '/',
  '/index.html',
  '/privacy.html',
  '/manifest.webmanifest',
  '/css/styles.css',
  '/js/app.js',
  '/js/i18n.js',
  '/js/pro-billing.js',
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

  // Network-first with immediate offline cache fallback
  if (request.mode === 'navigate') {
    event.respondWith(
      caches.open(SHELL_CACHE).then(async (cache) => {
        try {
          const fresh = await fetch(request);
          if (fresh && fresh.ok) {
            cache.put('/index.html', fresh.clone());
            cache.put('/', fresh.clone());
          }
          return fresh;
        } catch {
          return (await cache.match('/index.html')) || (await cache.match('/')) || new Response('Offline', { status: 503 });
        }
      })
    );
    return;
  }

  event.respondWith(
    caches.open(SHELL_CACHE).then(async (cache) => {
      try {
        const fresh = await fetch(request);
        if (fresh && fresh.ok) {
          cache.put(request, fresh.clone());
        }
        return fresh;
      } catch {
        return (await cache.match(request, { ignoreSearch: true })) || new Response('Offline', { status: 503 });
      }
    })
  );
});
