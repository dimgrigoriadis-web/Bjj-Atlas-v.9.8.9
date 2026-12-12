const scope = new URL(self.registration.scope);
const cachePrefix = `bjj-atlas:${scope.href}:`;
const cacheName = cachePrefix + '9.8.9';
const shell = new URL('index.html', scope).href;
const documents = new Set([scope.pathname, new URL(shell).pathname]);
const assets = new Set(['manifest.json', 'icon-512.png', 'icon-maskable-512.png', 'yt.html']
  .map(file => new URL(file, scope).href));

self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName)
    .then(cache => cache.addAll([scope.href, shell, ...assets]))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys
    .filter(key => key.startsWith(cachePrefix) && key !== cacheName)
    .map(key => caches.delete(key))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== scope.origin) return;

  if (request.mode === 'navigate' && documents.has(url.pathname)) {
    event.respondWith(fetch(request, {cache:'no-cache'}).then(response => {
      if (response.ok && !response.redirected && response.headers.get('Content-Type')?.includes('text/html')) {
        const copy = response.clone();
        event.waitUntil(caches.open(cacheName).then(cache => cache.put(shell, copy)).catch(() => {}));
      }
      return response;
    }).catch(async () => (await caches.open(cacheName)).match(shell)));
    return;
  }

  // Keep the player helper separate from the HTML app shell, even with a video query.
  url.search = '';
  if (assets.has(url.href)) {
    event.respondWith(caches.open(cacheName).then(cache => cache.match(url.href))
      .then(saved => saved || fetch(request)));
  }
});
