'use strict';
/* Без интернета страница открывается из памяти телефона. Есть сеть: берётся свежая, но ждём её не дольше четырёх секунд.
   Запросы к GitHub сюда не попадают. */
const CACHE = 'photo-mapper-1';
const FILES = ['./', 'index.html', 'map_data.json'];
const WAIT = 4000;

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(FILES.map(file => new Request(file, {cache: 'reload'})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(names => Promise.all(names.filter(name => name.startsWith('photo-mapper-') && name !== CACHE).map(name => caches.delete(name)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  const {request} = event, url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== location.origin) return;
  const fresh = fetch(url.href, {cache: 'no-cache'}).then(async answer => {
    // Память телефона может быть полна: это не повод показывать старую страницу.
    if (answer.ok) await caches.open(CACHE).then(cache => cache.put(url.pathname, answer.clone())).catch(() => {});
    return answer;
  });
  const stored = () => caches.match(url.pathname, {ignoreSearch: true});
  event.respondWith((async () => {
    const quick = await Promise.race([fresh.catch(() => null), new Promise(done => setTimeout(done, WAIT, null))]);
    return quick?.ok ? quick : await stored() || quick || fresh;
  })());
  event.waitUntil(fresh.catch(() => {}));
});
