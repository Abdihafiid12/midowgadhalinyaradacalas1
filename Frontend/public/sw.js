const CACHE_NAME = 'yrms-pwa-v1';
const APP_SHELL = ['/', '/manifest.webmanifest', '/calas-logo.png', '/pwa-192x192.png', '/pwa-512x512.png'];

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await Promise.all(APP_SHELL.map(async (path) => {
      try {
        const response = await fetch(path, { cache: 'reload' });
        if (response.status === 200) await cache.put(path, response);
      } catch (error) {
        console.warn(`PWA shell asset was not cached: ${path}`, error);
      }
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names
      .filter((name) => name.startsWith('yrms-pwa-') && name !== CACHE_NAME)
      .map((name) => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  const url = new URL(request.url);

  if (url.origin !== self.location.origin || request.method !== 'GET') return;
  // API responses can contain private member data and must never enter Cache Storage.
  if (url.pathname === '/api' || url.pathname.startsWith('/api/')) return;

  event.respondWith(networkFirst(request));
});

async function networkFirst(request) {
  let cache;
  try {
    cache = await caches.open(CACHE_NAME);
  } catch (error) {
    console.warn('PWA cache is unavailable', error);
  }

  try {
    const response = await fetch(request);
    if (cache && response.status === 200 && !request.headers.has('range')) {
      try {
        await cache.put(request, response.clone());
      } catch (error) {
        console.warn('PWA response could not be cached', error);
      }
    }
    return response;
  } catch (networkError) {
    if (cache) {
      const cachedResponse = await cache.match(request);
      if (cachedResponse) return cachedResponse;
      if (request.mode === 'navigate') {
        const appShell = await cache.match('/');
        if (appShell) return appShell;
      }
    }
    throw networkError;
  }
}
