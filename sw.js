// Offline-Zwischenspeicher für alle Rino-Apps: Netz zuerst (immer frisch, ohne Browser-Cache), sonst gespeicherte Version.
const C = 'rino-apps-v18b';
const START = ['./', './manifest.webmanifest', './icon-192.png', './lib/zugang.js', './lib/jspdf-4.2.1.umd.min.js', './lib/rino-logo.png', './abnahme/', './abnahme/manifest.webmanifest', './abnahme/icon-192.png', './abnahme/icon-512.png', './schluessel/', './schluessel/manifest.webmanifest', './schluessel/icon-192.png', './meldung/', './meldung/manifest.webmanifest', './meldung/icon-192.png', './meldung/icon-512.png', './todo/', './todo/manifest.webmanifest', './todo/icon-192.png'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(C).then(c => c.addAll(START)).catch(() => {})); });
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return; // GitHub-API nie zwischenspeichern
  e.respondWith(fetch(e.request.url, { cache: 'no-cache', credentials: 'same-origin' }).then(r => { const k = r.clone(); caches.open(C).then(c => c.put(e.request, k)); return r; })
    .catch(() => caches.match(e.request, { ignoreSearch: true })));
});
