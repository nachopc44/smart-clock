const CACHE = "smart-clock-v1";

self.addEventListener("install", function (e) {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(["./"]); }).catch(function () {}));
});

self.addEventListener("activate", function (e) {
  e.waitUntil(
    caches.keys()
      .then(function (keys) { return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); })); })
      .then(function () { return self.clients.claim(); })
  );
});

// Red primero (así siempre ves la última versión); si falla o tarda >4 s, usa la copia guardada.
self.addEventListener("fetch", function (e) {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== self.location.origin) return;
  e.respondWith(
    new Promise(function (resolve, reject) {
      const timer = setTimeout(reject, 4000);
      fetch(req).then(function (res) {
        clearTimeout(timer);
        const copy = res.clone();
        caches.open(CACHE).then(function (c) { c.put(req, copy); });
        resolve(res);
      }).catch(function (err) { clearTimeout(timer); reject(err); });
    }).catch(function () {
      return caches.match(req, { ignoreSearch: true }).then(function (m) { return m || caches.match("./"); });
    })
  );
});
