const scope = new URL(self.registration.scope);
const indexUrl = new URL('index.html', scope).href;
const cachePrefix = 'ivrit-celine-';
const cacheName = cachePrefix + 'v30:' + scope.pathname;

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const response = await fetch(indexUrl, {cache: 'reload'});
    if (!response.ok || !(await response.clone().text()).includes('ivrit-offline-v30')) {
      throw new Error('V30 introuvable');
    }
    await (await caches.open(cacheName)).put(indexUrl, response);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter(name => name.startsWith(cachePrefix)
      && name.endsWith(':' + scope.pathname) && name !== cacheName).map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if (event.request.mode !== 'navigate' || event.request.method !== 'GET'
    || url.origin !== scope.origin || ![scope.pathname, new URL(indexUrl).pathname].includes(url.pathname)) return;
  event.respondWith((async () => {
    try {
      const response = await fetch(event.request);
      if (response.ok) return response;
    } catch {}
    return (await (await caches.open(cacheName)).match(indexUrl)) || Response.error();
  })());
});
