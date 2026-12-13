const CACHE = "colizone-v5";
const ESSENTIELS = ["/", "/index.html", "/manifest.webmanifest", "/icon.svg"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ESSENTIELS)));
  self.skipWaiting();
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((cles) => Promise.all(cles.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
  );
  self.clients.claim();
});

self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  const url = new URL(e.request.url);
  if (url.origin !== self.location.origin) return;

  // Pages (ouverture de l'application, index.html) : réseau d'abord, pour recevoir une version nouvelle tout de suite.
  // Repli sur le cache si le réseau est indisponible.
  if (e.request.mode === "navigate" || url.pathname === "/" || url.pathname === "/index.html") {
    e.respondWith(
      fetch(e.request)
        .then((rep) => {
          if (rep.ok) caches.open(CACHE).then((c) => c.put(e.request, rep.clone()));
          return rep;
        })
        .catch(() => caches.match(e.request).then((c) => c || caches.match("/index.html")))
    );
    return;
  }

  // Fichiers à nom versionné (JS, CSS, images) : cache d'abord, réseau ensuite.
  e.respondWith(
    caches.match(e.request).then((cache) => {
      const reseau = fetch(e.request)
        .then((rep) => {
          if (rep.ok) caches.open(CACHE).then((c) => c.put(e.request, rep.clone()));
          return rep;
        })
        .catch(() => cache);
      return cache || reseau;
    })
  );
});
