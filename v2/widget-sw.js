/* AIX 위젯 — 설치형 앱으로 뜨게 하는 최소 서비스워커.
   자료는 항상 서버에서 새로 받아오고, 화면 파일만 잠깐 보관합니다.
   브라우저가 옛 파일을 쥐고 있지 않도록 화면 파일은 보관함을 건너뛰고 받아옵니다. */
var CACHE = "aix-widget-v5";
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

/* 늘 최신으로 받아야 하는 우리 파일들 */
function alwaysFresh(path) {
  return /widget\.html$/.test(path) ||
         /widget-sw\.js$/.test(path) ||
         /widget\.webmanifest$/.test(path) ||
         /\/shared\/.*\.(js|css)$/.test(path);
}

self.addEventListener("fetch", function (e) {
  var r = e.request;
  if (r.method !== "GET") return;
  var u = new URL(r.url);
  /* 파이어베이스·구글 등 바깥 주소는 손대지 않는다 */
  if (u.origin !== self.location.origin) return;

  var fresh = r.mode === "navigate" || alwaysFresh(u.pathname);
  /* 화면 파일은 브라우저 보관함을 건너뛰고 서버에서 바로 받는다 */
  var go = fresh ? fetch(r.url, { cache: "reload", credentials: "same-origin" }) : fetch(r);

  e.respondWith(
    go.then(function (res) {
      if (res && res.ok) {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { c.put(r, copy); });
      }
      return res;
    }).catch(function () { return caches.match(r); })
  );
});
