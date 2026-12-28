/* ============================================================
   청양 수덕할머니 — 서비스 워커 (설치 가능 조건용 최소 구성)
   · 캐시에 쌓아 두지 않고 늘 네트워크에서 최신 파일을 받는다.
   · 새 버전이 올라오면 바로 활성화되어 옛 화면이 남지 않는다.
   ============================================================ */
self.addEventListener('install', function () {
  self.skipWaiting();
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET') return;
  event.respondWith(fetch(req));
});
