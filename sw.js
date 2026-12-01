// Service worker: permite instalar la app y usarla sin internet.
// IMPORTANTE: cada vez que cambies algún archivo, sube el número de versión
// para que los teléfonos que ya la instalaron descarguen la nueva versión.
const CACHE = "sismologia-v1";

const ARCHIVOS = [
  "./",
  "./index.html",
  "./manifest.json",
  "./ssn.png",
  "./dgapa.png",
  "./ARIG.jpg",
  "./CJIG.jpg",
  "./CMIG.jpg",
  "./MOIG.jpg",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable-512.png",
  "./icons/apple-touch-icon.png",
  "https://unpkg.com/leaflet@1.9.3/dist/leaflet.css",
  "https://unpkg.com/leaflet@1.9.3/dist/leaflet.js"
];

self.addEventListener("install", e => {
  e.waitUntil(
    caches.open(CACHE)
      // Se guarda archivo por archivo: si falta alguno, los demás sí se guardan
      .then(c => Promise.all(ARCHIVOS.map(u => c.add(u).catch(() => {}))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  const url = new URL(e.request.url);

  // Mosaicos del mapa: primero red; si no hay internet, lo que haya en caché
  if (url.hostname.endsWith("tile.openstreetmap.org")) {
    e.respondWith(
      fetch(e.request)
        .then(r => { const copia = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copia)); return r; })
        .catch(() => caches.match(e.request))
    );
    return;
  }

  // Todo lo demás: primero caché (funciona sin internet), luego red
  e.respondWith(
    caches.match(e.request).then(r => r || fetch(e.request).then(resp => {
      if (resp.ok && (url.origin === location.origin || url.hostname === "unpkg.com")) {
        const copia = resp.clone();
        caches.open(CACHE).then(c => c.put(e.request, copia));
      }
      return resp;
    }))
  );
});
