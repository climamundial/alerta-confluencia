/* Alerta Confluencia · service worker: funciona sin internet y revisa el color de alerta */
var V = "ac-v5";
var SHELL = ["./", "./index.html", "./manifest.webmanifest", "./icono-180.png", "./icono-192.png", "./icono-512.png", "./icono-maskable-512.png", "./icono-badge-96.png"];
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
          jobs.push(self.registration.showNotification(({ met: "🔵", bla: "⚪", ver: "🟢", ama: "🟡", roj: "🔴", e: "⛔" }[a.k] || "") + " " + (a.sim ? "SIMULACRO · " : "") + NOM[a.k] + " en tu zona", {
            body: a.msg || "Abrí Alerta Confluencia para ver qué hacer.", icon: "icono-192.png", vibrate: vib(a.k), requireInteraction: ORD.indexOf(a.k) >= 4, silent: false, tag: "alerta", renotify: true, data: { url: "./#emergencia" }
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

/* ---------- Avisos con la app cerrada (Web Push) ---------- */
var VIB = { met: [150, 80, 150], bla: [150, 80, 150], ver: [250, 120, 250, 120, 250], ama: [400, 150, 400, 150, 400, 150, 400],
  roj: [700, 200, 700, 200, 700, 200, 700, 200, 700], e: [200, 100, 200, 100, 200, 300, 600, 200, 600, 200, 600, 300, 200, 100, 200, 100, 200] };
function vib(k) { return VIB[k] || []; }
self.addEventListener("push", function (e) {
  var d = {};
  try { d = e.data ? e.data.json() : {}; } catch (x) { d = { title: "Alerta Confluencia", body: e.data ? e.data.text() : "" }; }
  var k = ORD.indexOf(d.k) >= 0 ? d.k : "normal", l = ORD.indexOf(k);
  var jobs = [self.registration.showNotification(d.title || "Alerta Confluencia", {
    body: d.body || "", icon: "icono-192.png", badge: "icono-badge-96.png", tag: "alerta", renotify: true,
    requireInteraction: l >= 4, vibrate: vib(k), silent: k === "normal", data: { url: d.url || "./" },
    actions: l >= 1 ? [{ action: "ver", title: "Qué hacer" }] : []
  })];
  if (self.navigator.setAppBadge) jobs.push((k === "normal" ? self.navigator.clearAppBadge() : self.navigator.setAppBadge()).catch(function () {}));
  jobs.push(caches.open("ac-meta").then(function (c) {
    return c.match("./__zona").then(function (m) { return m ? m.json() : {}; }).then(function (z) {
      z.last = k; return c.put("./__zona", new Response(JSON.stringify(z), { headers: { "Content-Type": "application/json" } }));
    });
  }).catch(function () {}));
  e.waitUntil(Promise.all(jobs));
});
function b64u2u8(x) { x = String(x).replace(/-/g, "+").replace(/_/g, "/"); while (x.length % 4) x += "="; var r = atob(x), u = new Uint8Array(r.length); for (var i = 0; i < r.length; i++) u[i] = r.charCodeAt(i); return u; }
function hex(buf) { return Array.prototype.map.call(new Uint8Array(buf), function (x) { return ("0" + x.toString(16)).slice(-2); }).join(""); }
self.addEventListener("pushsubscriptionchange", function (e) {
  e.waitUntil(caches.open("ac-meta").then(function (c) {
    return c.match("./__push").then(function (m) { return m ? m.json() : null; }).then(function (p) {
      if (!p || !p.cfg) return;
      var url = function (id) { return "https://firestore.googleapis.com/v1/projects/" + encodeURIComponent(p.cfg.projectId) + "/databases/(default)/documents/subs/" + id + "?key=" + encodeURIComponent(p.cfg.apiKey); };
      return self.registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64u2u8(p.cfg.vapidPublic) }).then(function (sub) {
        var j = sub.toJSON();
        return crypto.subtle.digest("SHA-256", new TextEncoder().encode(j.endpoint)).then(function (h) {
          var id = hex(h);
          var body = { fields: { endpoint: { stringValue: j.endpoint }, p256dh: { stringValue: j.keys.p256dh }, auth: { stringValue: j.keys.auth }, loc: { stringValue: p.loc || "" }, reg: { stringValue: p.reg || "" }, ts: { integerValue: String(Date.now()) } } };
          return fetch(url(id), { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).then(function () {
            if (p.id && p.id !== id) fetch(url(p.id), { method: "DELETE" }).catch(function () {});
            p.id = id; return c.put("./__push", new Response(JSON.stringify(p), { headers: { "Content-Type": "application/json" } }));
          });
        });
      });
    });
  }).catch(function () {}));
});
