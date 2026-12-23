// Keeps the page itself, so Clipzo also opens without internet. The newest one wins when
// there is internet, but nobody waits long for it: a page that is already here opens after
// four seconds, and the new one is there the next time.
const NAME = 'clipzo-page';
const FILES = ['./', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png'];
const PATIENCE = 4000;

self.addEventListener('install', (event) => {
  self.skipWaiting();
  // from the very first visit on, not from the second
  event.waitUntil(caches.open(NAME).then((cache) => cache.addAll(FILES)));
});
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return;
  const fresh = fetch(request, { cache: 'no-cache' }).then(async (answer) => {
    if (answer.ok) await caches.open(NAME).then((cache) => cache.put(request, answer.clone()));
    return answer;
  });
  event.waitUntil(fresh.catch(() => {}));
  event.respondWith((async () => {
    const kept = await caches.match(request, { ignoreSearch: true });
    if (!kept) return fresh.catch(() => Response.error());
    const late = new Promise((done) => setTimeout(done, PATIENCE));
    return (await Promise.race([fresh.catch(() => null), late])) ?? kept;
  })());
});
