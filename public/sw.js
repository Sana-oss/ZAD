// Bump the version whenever static assets change: non-navigation requests are
// cache-first, so a returning visitor would otherwise keep the old icons.
const CACHE = 'zad-cache-v5';
// Texts the app saved itself (src/services/content/contentCache.ts).
const CONTENT_CACHE = 'zad-content-v1';

// Derive paths from the registration scope so the worker keeps working when
// the base path changes (e.g. '/ZAD/' on GitHub Pages vs './' in the native build).
const SCOPE = new URL(self.registration.scope);
const SCOPE_PATH = SCOPE.pathname;
const INDEX_PATH = new URL('index.html', SCOPE).pathname;
const MANIFEST_PATH = new URL('manifest.json', SCOPE).pathname;
const APP_SHELL = [SCOPE_PATH, INDEX_PATH, MANIFEST_PATH];

// Audio is never handled by the worker: the Cache API ignores Range requests
// and cache.put() rejects 206 (partial) responses, so caching media breaks
// seeking and floods the console with TypeErrors.
const isAudioRequest = (url) =>
  /\.(mp3|m4a|wav|ogg|opus)$/i.test(url.pathname) || url.pathname.includes('/sounds/');

const putInCache = (request, response) => {
  if (!response.ok || response.status !== 200 || response.type !== 'basic') return;
  const copy = response.clone();
  caches
    .open(CACHE)
    .then((cache) => cache.put(request, copy))
    .catch(() => {
      // Quota or opaque response — ignore, the network copy was already served.
    });
};

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) =>
        // Add one by one: a single missing asset must not abort the whole
        // install (addAll is all-or-nothing) and leave the old worker active.
        Promise.all(APP_SHELL.map((path) => cache.add(path).catch(() => undefined)))
      )
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE && k !== CONTENT_CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (isAudioRequest(url) || request.headers.has('range')) return;

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((res) => {
          putInCache(INDEX_PATH, res);
          return res;
        })
        .catch(() => caches.match(INDEX_PATH).then((r) => r || caches.match(SCOPE_PATH)))
    );
    return;
  }

  event.respondWith(
    caches.match(request).then(
      (cached) =>
        cached ||
        fetch(request).then((res) => {
          putInCache(request, res);
          return res;
        })
    )
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    clients
      .matchAll({ type: 'window', includeUncontrolled: true })
      .then((windowClients) => {
        for (const client of windowClients) {
          if ('focus' in client) return client.focus();
        }
        if (clients.openWindow) return clients.openWindow(self.registration.scope);
      })
  );
});
