/* ============================================================
   수덕할머니 그림자사주 — 서비스 워커 (설치 가능 조건용 최소 구성)
   · 캐시에 쌓아 두지 않고 늘 네트워크에서 최신 파일을 받는다.
   · 새 버전이 올라오면 바로 활성화되어 옛 화면이 남지 않는다.
   · 버전: 2027-01-01 · sudeok.kr (다크 A안 — 딥 먹색·주홍 인장·미색·금빛 · 쉬운 상단 고정 가로 탭 · 원래 장부 본문 틀 그대로 펼침 · 무료 맛보기 8초 인트로 · 내 정보 완전 초기화)
   ============================================================ */
const SW_VERSION = '2027-01-01-15900s';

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
  // 같은 주소(우리 앱 파일)는 브라우저 HTTP 캐시를 거치지 않고 늘 새것을 받는다.
  var sameOrigin = req.url.indexOf(self.location.origin + '/') === 0;
  if (sameOrigin) {
    event.respondWith(fetch(req, { cache: 'no-cache' }));
  } else {
    event.respondWith(fetch(req));
  }
});
