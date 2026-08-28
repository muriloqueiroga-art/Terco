/* Terço Diário — guarda o aplicativo e as obras para uso sem internet */
const CAIXA = "terco-v1";
const BASE = [
  "./", "./index.html", "./manifest.webmanifest",
  "./icone-180.png", "./icone-192.png", "./icone-512.png"
];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CAIXA).then(c => c.addAll(BASE)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k !== CAIXA).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;

  // imagens do Commons: guarda na primeira vez, depois serve da cópia
  if (req.url.indexOf("commons.wikimedia.org") !== -1) {
    e.respondWith(
      caches.open(CAIXA).then(c =>
        c.match(req).then(achou =>
          achou || fetch(req).then(r => {
            if (r && (r.ok || r.type === "opaque")) c.put(req, r.clone());
            return r;
          }).catch(() => achou)
        )
      )
    );
    return;
  }

  // o próprio aplicativo: tenta a rede, cai na cópia se estiver offline
  e.respondWith(
    fetch(req).then(r => {
      const copia = r.clone();
      caches.open(CAIXA).then(c => c.put(req, copia)).catch(() => {});
      return r;
    }).catch(() => caches.match(req).then(a => a || caches.match("./index.html")))
  );
});
