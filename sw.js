// Offline-Zwischenspeicher für alle Rino-Apps: Netz zuerst (immer frisch, ohne Browser-Cache), sonst gespeicherte Version.
const C = 'rino-apps-v22e';
const START = ['./', './manifest.webmanifest', './icon-192.png', './badge-96.png', './lib/zugang.js', './lib/mitteilung.js', './lib/jspdf-4.2.1.umd.min.js', './lib/rino-logo.png', './abnahme/', './abnahme/manifest.webmanifest', './abnahme/icon-192.png', './abnahme/icon-512.png', './schluessel/', './schluessel/manifest.webmanifest', './schluessel/icon-192.png', './meldung/', './meldung/manifest.webmanifest', './meldung/icon-192.png', './meldung/icon-512.png', './todo/', './todo/manifest.webmanifest', './todo/icon-192.png'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(C).then(c => c.addAll(START)).catch(() => {})); });
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return; // GitHub-API nie zwischenspeichern
  e.respondWith(fetch(e.request.url, { cache: 'no-cache', credentials: 'same-origin' }).then(r => { const k = r.clone(); caches.open(C).then(c => c.put(e.request, k)); return r; })
    .catch(() => caches.match(e.request, { ignoreSearch: true })));
});

// Mitteilungen (To-do-Liste): anzeigen und beim Antippen die App öffnen
self.addEventListener('push', e => {
  let d = {}; try { d = e.data.json(); } catch (_) {}
  e.waitUntil(self.registration.showNotification(d.titel || 'Rino', { body: d.text || '', tag: d.tag || undefined, lang: 'de',
    icon: new URL('icon-192.png', self.registration.scope).href, badge: new URL('badge-96.png', self.registration.scope).href, data: { url: d.url || '' } }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const ziel = new URL((e.notification.data && e.notification.data.url) || '', self.registration.scope).href;
  if (!ziel.startsWith(self.registration.scope)) return;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(l => {
    const da = l.find(c => c.url.split('#')[0] === ziel);
    return da ? da.focus() : self.clients.openWindow(ziel);
  }));
});
