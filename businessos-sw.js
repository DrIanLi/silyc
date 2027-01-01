/* BusinessOS app-shell cache. Supabase data is never cached by this worker. */
const CACHE_NAME = 'businessos-shell-beta-1-17-7-about-1';
const APP_SHELL = [
  './',
  './index.html',
  './faq.html',
  './about.html',
  './businessos-app.js?v=about-1',
  './businessos-config.js',
  './manifest.webmanifest'
];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(APP_SHELL.map(path => new Request(new URL(path, self.registration.scope), {cache: 'reload'})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith('businessos-shell-') && key !== CACHE_NAME).map(key => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  const shell = APP_SHELL.some(path => new URL(path, self.registration.scope).href === request.url);
  // Leave unknown URLs to the host so its 404 response reaches the browser.
  const home = url.pathname === new URL('./', self.registration.scope).pathname ||
    url.pathname === new URL('./index.html', self.registration.scope).pathname;
  if (!shell && !(request.mode === 'navigate' && home)) return;
  event.respondWith(fetch(request, {cache: 'no-cache'}).then(response => {
    if (response.ok && shell) {
      const copy = response.clone(); caches.open(CACHE_NAME).then(cache => cache.put(request, copy));
    }
    return response;
  }).catch(() => caches.match(request).then(cached => cached || (request.mode === 'navigate' ? caches.match('./index.html') : Promise.reject(new Error('Offline resource unavailable'))))));
});


