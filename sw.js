/**
 * Offline-First Service Worker for Lumalou · Fisher-Price Smart Connect Web
 * Ensures the entire app (UI, Web Bluetooth MPID crypto, all 16 device descriptors,
 * and cached MP3 lullabies) continues to work 100% offline even if the origin server is unreachable.
 */

const SHELL_CACHE = 'lumalou-shell-v1';
const AUDIO_CACHE = 'lumalou-audio-v1';
const FONT_CACHE = 'lumalou-fonts-v1';

const APP_SHELL_URLS = [
  '/',
  '/index.html',
  '/manifest.webmanifest',
  '/css/styles.css',
  '/js/app.js',
  '/js/ble-engine.js',
  '/js/mpid-crypto.js',
  '/js/devices-catalog.js',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/icons/icon-maskable-512.png',
  '/icons/apple-touch-icon.png',
  '/data/devices/productSpecification.json',
  '/data/devices/cbv76.json',
  '/data/devices/cdm85.json',
  '/data/devices/cmk04.json',
  '/data/devices/cmp94.json',
  '/data/devices/dfp73.json',
  '/data/devices/dkd85.json',
  '/data/devices/dpv51.json',
  '/data/devices/dpv70.json',
  '/data/devices/dyw47.json',
  '/data/devices/ffh99.json',
  '/data/devices/fhc95.json',
  '/data/devices/flg83.json',
  '/data/devices/gdd39.json',
  '/data/devices/ghp38.json',
  '/data/devices/gld09.json',
  '/data/devices/gmn58.json',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(SHELL_CACHE).then((cache) => cache.addAll(APP_SHELL_URLS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  const keep = new Set([SHELL_CACHE, AUDIO_CACHE, FONT_CACHE]);
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => !keep.has(k)).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

/**
 * Serve cached MP3s with proper HTTP 206 Range support so offline audio playback and seeking work reliably.
 */
async function respondWithRangeFromCache(request, cachedResponse) {
  const rangeHeader = request.headers.get('range');
  if (!rangeHeader) return cachedResponse;

  const buffer = await cachedResponse.arrayBuffer();
  const total = buffer.byteLength;
  const match = /bytes=(\d*)-(\d*)/.exec(rangeHeader);
  const start = match && match[1] ? parseInt(match[1], 10) : 0;
  const end = match && match[2] ? Math.min(parseInt(match[2], 10), total - 1) : total - 1;

  if (start >= total || end < start) {
    return new Response(null, {
      status: 416,
      headers: { 'Content-Range': `bytes */${total}` },
    });
  }

  return new Response(buffer.slice(start, end + 1), {
    status: 206,
    statusText: 'Partial Content',
    headers: {
      'Content-Type': cachedResponse.headers.get('Content-Type') || 'audio/mpeg',
      'Content-Range': `bytes ${start}-${end}/${total}`,
      'Content-Length': String(end - start + 1),
      'Accept-Ranges': 'bytes',
    },
  });
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  // 1. Google Fonts: cache-first with background refresh, fail silently offline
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

  // 2. Audio files (/audio/*.mp3): cache-first with Range support + opportunistic caching on play
  if (url.pathname.startsWith('/audio/')) {
    event.respondWith(
      caches.open(AUDIO_CACHE).then(async (cache) => {
        const cleanReq = new Request(url.pathname, { method: 'GET' });
        const cached = await cache.match(cleanReq);
        if (cached) {
          return respondWithRangeFromCache(request, cached);
        }
        try {
          const networkRes = await fetch(request);
          if (networkRes.status === 200) {
            cache.put(cleanReq, networkRes.clone());
          } else if (networkRes.status === 206) {
            // Also fetch full file in background so future offline playback works completely
            fetch(cleanReq).then((fullRes) => {
              if (fullRes && fullRes.status === 200) cache.put(cleanReq, fullRes);
            }).catch(() => {});
          }
          return networkRes;
        } catch {
          return new Response('Offline — slaapliedje nog niet opgeslagen voor offline gebruik.', { status: 503 });
        }
      })
    );
    return;
  }

  // 3. Navigation requests: cache-first with background revalidation (works 100% even if server is down)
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

  // 4. App shell & device JSONs: stale-while-revalidate (instant offline load + seamless updates when online)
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
