/* ============================================================
   청양 수덕할머니 — 서비스 워커 (설치 가능 조건용 최소 구성)
   · 캐시에 쌓아 두지 않고 늘 네트워크에서 최신 파일을 받는다.
   · 새 버전이 올라오면 바로 활성화되어 옛 화면이 남지 않는다.
   · 버전: 2026-12-31 · sudeok.kr (15,900원 · 1결제=본인 1인 전용 잠금 · 봉인 미리보기 v2 · 십이지시 선택 · 후기 하단 이동 · 사업자 정보 접기 토글 · 오픈 특가·값어치 요약 · 내 팔자 장부 PDF 저장 · 초기화 시 결제·질문권 보존 · 친구 초대 +5개 · 바로 공유)
   ============================================================ */
const SW_VERSION = '2026-12-31-15900j';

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
