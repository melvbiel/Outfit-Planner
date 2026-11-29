// Service worker : rend l'app installable et utilisable hors ligne (sans la météo, qui demande
// le réseau). Enregistré seulement en production (voir src/main.jsx).
//   - pages : réseau d'abord, copie en cache si hors ligne ;
//   - fichiers compilés (assets/, au nom unique) : cache d'abord ;
//   - API et autres sites (météo, modèles d'IA) : jamais interceptés ici.
const CACHE = 'outfit-planner-v1';

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(['/', '/manifest.webmanifest', '/icon-192.png'])));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((cles) => Promise.all(cles.filter((c) => c !== CACHE).map((c) => caches.delete(c))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin || url.pathname.startsWith('/api/')) return;

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((reponse) => {
          const copie = reponse.clone();
          caches.open(CACHE).then((cache) => cache.put('/', copie));
          return reponse;
        })
        .catch(() => caches.match('/')),
    );
    return;
  }

  if (url.pathname.startsWith('/assets/')) {
    event.respondWith(
      caches.match(request).then(
        (enCache) =>
          enCache ??
          fetch(request).then((reponse) => {
            const copie = reponse.clone();
            caches.open(CACHE).then((cache) => cache.put(request, copie));
            return reponse;
          }),
      ),
    );
  }
});
