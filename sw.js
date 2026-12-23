/* Burgers Hub — офлайн-кэш (PWA). При обновлении ассетов поднимите версию CACHE. */
var CACHE = "burgershub-v1";
var CORE = [
  "./",
  "index.html",
  "menu.html",
  "checkout.html",
  "delivery.html",
  "contacts.html",
  "css/style.css",
  "css/fonts.css",
  "js/app.js",
  "manifest.webmanifest",
  "img/logo-badge.png",
  "img/logo-on-dark.png",
  "img/favicon.png",
  "img/apple-touch-icon.png",
  "img/pwa/icon-192.png",
  "img/pwa/icon-512.png",
  "img/hero_tray.jpg"
];

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(CACHE).then(function (cache) {
      return cache.addAll(CORE);
    }).then(function () {
      return self.skipWaiting();
    })
  );
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(
        keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); })
      );
    }).then(function () {
      return self.clients.claim();
    })
  );
});

self.addEventListener("fetch", function (event) {
  var req = event.request;
  if (req.method !== "GET") return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req).then(function (res) {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { c.put(req, copy); });
        return res;
      }).catch(function () {
        return caches.match(req).then(function (hit) {
          return hit || caches.match("index.html");
        });
      })
    );
    return;
  }

  event.respondWith(
    caches.match(req).then(function (hit) {
      if (hit) return hit;
      return fetch(req).then(function (res) {
        if (res && res.ok) {
          var copy = res.clone();
          caches.open(CACHE).then(function (c) { c.put(req, copy); });
        }
        return res;
      });
    })
  );
});
