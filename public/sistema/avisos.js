// Aviso de aula esquecida no celular (AUL-37). Só recebe avisos: não guarda página nem mexe na rede.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("push", (ev) => {
  let r = {};
  try { r = ev.data.json(); } catch { /* sem conteúdo: vale o texto padrão */ }
  ev.waitUntil(self.registration.showNotification(r.titulo || "Treino na TV", {
    body: r.texto || "Abra o app para ver.", icon: "/icones/192.png", tag: r.url || "treino", renotify: true, data: { url: r.url || "/sistema" },
  }));
});
self.addEventListener("notificationclick", (ev) => {
  ev.notification.close();
  ev.waitUntil(self.clients.openWindow(new URL(ev.notification.data.url, location.origin).href));
});
