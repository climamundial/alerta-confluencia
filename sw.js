/* Alerta Confluencia · service worker: funciona sin internet y revisa el color de alerta */
var V = "ac-v3";
var SHELL = ["./", "./index.html", "./manifest.webmanifest", "./icono-180.png", "./icono-192.png", "./icono-512.png", "./icono-maskable-512.png"];
var ORD = ["normal", "met", "bla", "ver", "ama", "roj", "e"];
var NOM = { met: "Alerta meteorológica", bla: "Alerta blanca", ver: "Alerta verde", ama: "Alerta amarilla", roj: "Alerta roja", e: "Orden de evacuación" };

self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(V).then(function (c) {
    return Promise.all(SHELL.map(function (u) { return c.add(u).catch(function () {}); }));
  }));
  self.skipWaiting();
});
self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k !== V && k !== "ac-meta"; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener("fetch", function (e) {
  var r = e.request; if (r.method !== "GET") return;
  var u = new URL(r.url); if (u.origin !== location.origin) return;
  if (/alerta\.json$/.test(u.pathname)) return; // siempre fresco desde la red
  e.respondWith(fetch(r).then(function (res) {
    if (res && res.ok) { var cp = res.clone(); caches.open(V).then(function (c) { c.put(r, cp); }); }
    return res;
  }).catch(function () {
    return caches.match(r, { ignoreSearch: true }).then(function (m) {
      return m || (r.mode === "navigate" ? caches.match("./index.html") : Response.error());
    });
  }));
});

function slug(x) { return String(x || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, ""); }
function norm(k) { k = slug(k); var m = { meteorologica: "met", blanca: "bla", verde: "ver", amarilla: "ama", roja: "roj", evacuacion: "e", "orden-de-evacuacion": "e" }; return m[k] || (ORD.indexOf(k) >= 0 ? k : "normal"); }
function pick(o, key) { if (!o || !key || o[key] == null || o[key] === "") return null; var v = o[key]; return typeof v === "object" ? v : { color: v }; }
function resolve(d, z) {
  if (d.vence && Date.parse(d.vence) < Date.now()) return { k: "normal" };
  var h = pick(d.localidades, z.loc) || pick(d.regiones, z.reg) || pick(d, "general");
  return h ? { k: norm(h.color), msg: h.mensaje || d.mensaje || "", sim: !!d.simulacro } : { k: "normal" };
}
function checkAlert() {
  var meta;
  return caches.open("ac-meta").then(function (c) { meta = c; return c.match("./__zona"); })
    .then(function (m) { return m ? m.json() : {}; })
    .then(function (z) {
      return fetch("alerta.json?t=" + Date.now(), { cache: "no-store" }).then(function (r) { return r.json(); }).then(function (d) {
        var a = resolve(d, z), jobs = [];
        if (self.navigator.setAppBadge) jobs.push(a.k === "normal" ? self.navigator.clearAppBadge() : self.navigator.setAppBadge());
        if (ORD.indexOf(a.k) > ORD.indexOf(z.last || "normal") && self.Notification && Notification.permission === "granted") {
          jobs.push(self.registration.showNotification((a.sim ? "SIMULACRO · " : "") + NOM[a.k] + " en tu zona", {
            body: a.msg || "Abrí Alerta Confluencia para ver qué hacer.", icon: "icono-192.png", vibrate: ORD.indexOf(a.k) >= 5 ? [400, 150, 400, 150, 600] : ORD.indexOf(a.k) === 4 ? [250, 120, 250] : [250], silent: false, tag: "alerta", renotify: true, data: { url: "./#emergencia" }
          }));
        }
        z.last = a.k;
        jobs.push(meta.put("./__zona", new Response(JSON.stringify(z), { headers: { "Content-Type": "application/json" } })));
        return Promise.all(jobs.map(function (p) { return Promise.resolve(p).catch(function () {}); }));
      });
    }).catch(function () {});
}
self.addEventListener("periodicsync", function (e) { if (e.tag === "alerta") e.waitUntil(checkAlert()); });
self.addEventListener("message", function (e) { if (e.data === "alerta") checkAlert(); });
self.addEventListener("notificationclick", function (e) {
  e.notification.close();
  var url = (e.notification.data && e.notification.data.url) || "./";
  e.waitUntil(self.clients.matchAll({ type: "window" }).then(function (cs) {
    for (var i = 0; i < cs.length; i++) { if ("focus" in cs[i]) { cs[i].navigate(url); return cs[i].focus(); } }
    return self.clients.openWindow(url);
  }));
});
