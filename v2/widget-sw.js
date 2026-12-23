/* AIX 위젯 — 설치형 앱으로 뜨게 하는 최소 서비스워커.
   자료는 항상 서버에서 새로 받아오고, 화면 파일만 잠깐 보관합니다. */
var CACHE = "aix-widget-v4";
var SHELL = ["./widget.html", "./shared/theme.css", "./widget-icon-192.png", "./widget-icon-512.png"];

self.addEventListener("install", function (e) {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return Promise.all(SHELL.map(function (u) { return c.add(u).catch(function () {}); }));
  }));
});

self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.map(function (k) { return k === CACHE ? null : caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener("fetch", function (e) {
  var r = e.request;
  if (r.method !== "GET") return;
  var u = new URL(r.url);
  /* 파이어베이스·구글 등 바깥 주소는 손대지 않는다 */
  if (u.origin !== self.location.origin) return;
  /* 우리 화면 파일만: 서버 먼저, 안 되면 보관본 */
  e.respondWith(
    fetch(r).then(function (res) {
      if (res && res.ok) {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { c.put(r, copy); });
      }
      return res;
    }).catch(function () { return caches.match(r); })
  );
});
