// Guarda a página da TV no aparelho, para ela ligar sem internet (CON-14).
// Sempre tenta a rede primeiro: a TV pega versão nova ao ligar.
var CAIXA = "tv-1";
var FONTES = /^https:\/\/fonts\.(googleapis|gstatic)\.com\//;

self.addEventListener("install", function (ev) {
  self.skipWaiting();
  ev.waitUntil(caches.open(CAIXA).then(function (c) { return c.addAll(["/sistema/tv", "/sistema/tv.js"]); }));
});
self.addEventListener("activate", function (ev) { ev.waitUntil(self.clients.claim()); });
self.addEventListener("fetch", function (ev) {
  var u = new URL(ev.request.url);
  var nossa = u.origin === location.origin && (u.pathname === "/sistema/tv" || u.pathname === "/sistema/tv.js");
  if (ev.request.method !== "GET" || !(nossa || FONTES.test(u.href))) return;
  ev.respondWith(
    fetch(ev.request).then(function (r) {
      if (r.ok || r.type === "opaque") { var copia = r.clone(); caches.open(CAIXA).then(function (c) { c.put(ev.request, copia); }); }
      return r;
    })["catch"](function () {
      return caches.match(ev.request, { ignoreSearch: nossa }).then(function (r) { return r || Response.error(); });
    })
  );
});
