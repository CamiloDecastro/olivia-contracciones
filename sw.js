var CACHE = "olivia-contracciones-v2";
var ASSETS = [
  "./",
  "./index.html",
  "./styles.css",
  "./logic.js",
  "./app.js",
  "./manifest.webmanifest",
  "./icon-192.png",
  "./icon-512.png",
  "./icon-180.png"
];

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(CACHE).then(function (cache) {
      // cache: "reload" evita guardar copias viejas del caché HTTP de GitHub Pages.
      return cache.addAll(ASSETS.map(function (url) {
        return new Request(url, { cache: "reload" });
      }));
    }).then(function () {
      return self.skipWaiting();
    })
  );
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (key) {
        return key !== CACHE;
      }).map(function (key) {
        return caches.delete(key);
      }));
    }).then(function () {
      return self.clients.claim();
    }).then(function () {
      // La versión anterior de la app no sabía recargarse sola. Al activarse
      // esta versión, el service worker recarga las ventanas abiertas una vez
      // para que usen el código nuevo (los datos están guardados).
      return self.clients.matchAll({ type: "window" });
    }).then(function (clients) {
      clients.forEach(function (client) {
        if ("navigate" in client) {
          try { client.navigate(client.url).catch(function () {}); } catch (e) { /* ignore */ }
        }
      });
    })
  );
});

function store(request, response) {
  if (response && response.ok && response.type === "basic") {
    var copy = response.clone();
    caches.open(CACHE).then(function (cache) {
      cache.put(request, copy);
    });
  }
  return response;
}

// Red primero: con internet siempre llega la versión publicada más reciente.
// Sin internet se usa la copia guardada.
function networkFirst(request, fallback) {
  return fetch(request, { cache: "no-cache" }).then(function (response) {
    return store(request, response);
  }).catch(function () {
    return caches.match(request, { ignoreSearch: true }).then(function (hit) {
      return hit || (fallback ? caches.match(fallback) : undefined) || Response.error();
    });
  });
}

// Caché primero, pero se refresca en segundo plano.
function staleWhileRevalidate(request) {
  return caches.match(request).then(function (hit) {
    var networked = fetch(request).then(function (response) {
      return store(request, response);
    }).catch(function () {
      return hit || Response.error();
    });
    return hit || networked;
  });
}

self.addEventListener("fetch", function (event) {
  var request = event.request;
  if (request.method !== "GET") return;
  var url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  var isPage = request.mode === "navigate" || /\/(index\.html)?$/.test(url.pathname);
  var isCode = /\.(js|css|webmanifest)$/.test(url.pathname);
  if (isPage) {
    event.respondWith(networkFirst(request, "./index.html"));
  } else if (isCode) {
    event.respondWith(networkFirst(request));
  } else {
    event.respondWith(staleWhileRevalidate(request));
  }
});
