// Guarda a página da TV no aparelho, para ela ligar sem internet (CON-14).
// Sempre tenta a rede primeiro: a TV pega versão nova ao ligar.
var CAIXA = "tv-1";
var FOTOS = "tv-fotos-1"; // imagens de anúncio e de exercício (ADS-12, IMG-05): cada endereço nunca muda, então a guardada vale sempre
var FONTES = /^https:\/\/fonts\.(googleapis|gstatic)\.com\//;

self.addEventListener("install", function (ev) {
  self.skipWaiting();
  ev.waitUntil(caches.open(CAIXA).then(function (c) { return c.addAll(["/sistema/tv", "/sistema/tv.js"]); }));
});
self.addEventListener("activate", function (ev) { ev.waitUntil(self.clients.claim()); });
self.addEventListener("fetch", function (ev) {
  var u = new URL(ev.request.url);
  if (ev.request.method === "GET" && u.origin === location.origin && u.pathname.indexOf("/sistema/tv/imagem/") === 0) return ev.respondWith(foto(ev.request));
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

function foto(pedido) {
  return caches.open(FOTOS).then(function (c) {
    return c.match(pedido).then(function (tem) {
      return tem || fetch(pedido).then(function (r) {
        if (r.ok) c.put(pedido, r.clone()).then(function () { return c.keys(); }).then(function (l) {
          for (var i = 0; i < l.length - 100; i++) c["delete"](l[i]); // as mais antigas saem
        })["catch"](function () { /* sem espaço: só não guarda */ });
        return r;
      });
    });
  });
}
