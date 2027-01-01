/* ============================================================
   수덕할머니 그림자사주 — 앱 UI · 상태 관리 (app.js)
   단일 파일, 의존: data.js · engine.js · readings.js · chat.js
   ============================================================ */
(function () {
  'use strict';
  const R = SD.R, C = SD.C;
  const $ = (s, el) => (el || document).querySelector(s);
  const $$ = (s, el) => Array.from((el || document).querySelectorAll(s));
  const esc = R.esc;

  const NOTICE = '사주 풀이는 출생 시각(시주)·야자시·절기 경계·기본 만세력 기준 및 해석 관법에 따라 다른 곳과 차이가 있을 수 있습니다. 본 서비스는 전통 명리학을 바탕으로 한 참고·오락용 해석을 제공하며, 의료·법률·투자 등 중요한 결정의 근거로 사용할 수 없습니다. 개인별 결과의 정확성이나 미래 사건의 발생을 보장하지 않습니다.';

  const MEM = {};
  const store = {
    get(k, def) { try { const v = localStorage.getItem(k); return v === null ? (MEM[k] !== undefined ? MEM[k] : def) : v; } catch (e) { return MEM[k] !== undefined ? MEM[k] : def; } },
    set(k, v) { try { localStorage.setItem(k, String(v)); } catch (e) { MEM[k] = String(v); } },
    del(k) { try { localStorage.removeItem(k); } catch (e) { delete MEM[k]; } },
    getJSON(k, def) { try { const v = this.get(k, null); return v ? JSON.parse(v) : def; } catch (e) { return def; } },
    setJSON(k, o) { this.set(k, JSON.stringify(o)); }
  };

  // ---------- 사업자 정보 · 약관 · 손님 후기 (v9) ----------
  const BIZ = {
    shop: '미마인드', ceo: '강민경',
    address: '경기도 화성시 만세구 향남읍 상신하길로298번길 7-21, 1동 505호(KT시네마원)',
    regNo: '547-14-02028', mailOrderNo: '제2025-화성향남-0161호',
    mail: 'mimindkorea@gmail.com', phone: '010-7343-8125'
  };
  const LEGAL_ORDER = ['terms', 'privacy', 'refund'];
  const LEGAL_LABEL = { terms: '이용약관', privacy: '개인정보처리방침', refund: '환불규정' };
  function bizLegalHTML() {
    return `상호: ${esc(BIZ.shop)} · 대표자: ${esc(BIZ.ceo)} · 사업자등록번호: ${esc(BIZ.regNo)} · 통신판매업신고: ${esc(BIZ.mailOrderNo)} · 소재지: ${esc(BIZ.address)} · 연락처: ${esc(BIZ.phone)} · 이메일: ${esc(BIZ.mail)}`;
  }
  const PAY_INFO = {
    name: '수덕할머니 그림자사주 평생 팔자 장부 (1인 전용)',
    period: '결제 완료 즉시 웹 화면 열람 (1인 전용, 기간 제한 없음)',
    pay: '신용·체크카드 및 간편결제',
    refund: '디지털 콘텐츠 특성상 결제 후 열람 개시 전 7일 이내 전액 환불 가능하며, 열람(장부 열림) 개시 후에는 전자상거래법 제17조 제2항 제5호에 따라 청약철회가 제한됩니다.'
  };
  const LEGAL_DOCS = {
    terms: {
      title: '이용약관',
      sub: '시행일: 2027년 1월 1일',
      html: `<h4>제1조 (목적)</h4>
        <p>이 약관은 미마인드(이하 "회사")가 제공하는 '수덕할머니 그림자사주'(이하 "서비스")의 이용과 관련하여 회사와 이용자의 권리·의무 및 책임 사항을 정함을 목적으로 합니다.</p>
        <h4>제2조 (용어의 정의)</h4>
        <ul>
          <li>"서비스"란 회사가 제공하는 전통 명리학 기반 사주 풀이 콘텐츠 및 이에 부수하는 기능(오늘의 운세, 평생 팔자, 궁합, 꿈풀이, 편지함, 할매와 독대하기, 후기 게시판 등)을 말합니다.</li>
          <li>"유료 콘텐츠"란 '수덕할머니 그림자사주 평생 팔자 장부 (1인 전용)' 결제 후 열람할 수 있는 장부 전체를 말합니다.</li>
          <li>"이용자"란 이 약관에 동의하고 서비스를 이용하는 자를 말합니다.</li>
        </ul>
        <h4>제3조 (서비스의 제공)</h4>
        <p>회사는 연중 24시간 서비스를 제공하도록 노력합니다. 다만 시스템 점검·교체, 통신 장애, 천재지변 등 회사의 통제를 벗어난 사유로 서비스가 일시 중단될 수 있으며, 이 경우 미리 또는 사후에 안내합니다.</p>
        <h4>제4조 (요금 및 결제)</h4>
        <p>유료 콘텐츠의 상품명은 '수덕할머니 그림자사주 평생 팔자 장부 (1인 전용)'이며, 이용 요금은 15,900원(VAT 포함)입니다. 정가 29,000원에 45% 오픈 특가가 적용된 금액입니다.</p>
        <p>제공 방식과 제공 기간은 결제 완료 즉시 웹 화면 열람(1인 전용, 기간 제한 없음)이며, 결제 수단은 신용·체크카드 및 간편결제입니다.</p>
        <h4>제5조 (청약철회 및 환불)</h4>
        <p>유료 콘텐츠는 디지털 콘텐츠 특성상 결제 후 열람 개시 전 7일 이내에는 전액 환불이 가능합니다. 열람(장부 열림)을 개시한 후에는 「전자상거래 등에서의 소비자보호에 관한 법률」 제17조 제2항 제5호에 따라 청약철회가 제한됩니다. 그 밖의 청약철회 및 환불은 별도로 고지하는 「환불규정」에 따르며, 관계 법령이 우선 적용됩니다.</p>
        <h4>제6조 (이용자의 의무)</h4>
        <ul>
          <li>이용자는 서비스의 콘텐츠를 회사의 허락 없이 복제·배포·판매·방송하거나 상업적으로 이용할 수 없습니다.</li>
          <li>이용자는 후기 게시판 등에 타인을 비방하거나 허위 사실을 적지 않아야 하며, 개인정보가 담긴 글을 올려서는 안 됩니다.</li>
        </ul>
        <h4>제7조 (면책)</h4>
        <p>서비스의 사주 풀이는 출생 시각·절기 경계·기본 만세력 기준 및 해석 관법에 따라 달라질 수 있는 참고·오락용 콘텐츠이며, 의료·법률·투자 등 중요한 결정의 근거가 될 수 없습니다. 회사는 이용자가 풀이 내용을 근거로 한 판단이나 행동의 결과에 대하여 책임을 지지 않습니다.</p>
        <h4>제8조 (분쟁 해결)</h4>
        <p>이 약관은 대한민국 법률에 따라 해석·적용됩니다. 서비스 이용과 관련한 분쟁은 관계 법령에 따른 소비자분쟁해결기준에 따라 처리하며, 합의가 이루어지지 않으면 관할 법원에 제기할 수 있습니다.</p>
        <p class="legal-foot">부칙 — 이 약관은 2027년 1월 1일부터 시행합니다. · ${bizLegalHTML()}</p>`
    },
    privacy: {
      title: '개인정보처리방침',
      sub: '시행일: 2027년 1월 1일',
      html: `<h4>1. 수집하는 개인정보 항목</h4>
        <ul>
          <li>사주 입력 정보: 생년월일, 태어난 시(모르는 경우 제외), 성별, 이름 또는 별칭(선택).</li>
          <li>결제 정보: 상품명, 결제 금액, 결제 수단, 결제·주문 번호(결제대행사(PG)를 통해 처리).</li>
          <li>후기 작성 정보: 닉네임, 별점, 선택 태그, 후기 내용.</li>
          <li>자동 생성 정보: 기기 내 이용 기록(접속 일시·화면 이용 기록 등은 서비스 운영 과정에서 생성될 수 있음).</li>
        </ul>
        <h4>2. 보관 방식과 위치</h4>
        <p>현재 서비스에서 입력하신 사주 정보와 후기는 이용자 기기의 브라우저 저장소(localStorage)에만 저장되며, 서버로 전송되지 않습니다. 서버 저장 방식으로 전환되는 경우에는 전환 전에 이 방침을 개정하여 알립니다.</p>
        <h4>3. 개인정보의 수집·이용 목적</h4>
        <ul>
          <li>사주 풀이 결과의 생성 및 제공</li>
          <li>유료 콘텐츠 결제·환불 처리 및 고객 문의 응대</li>
          <li>후기 게시판 운영 및 서비스 품질 개선</li>
        </ul>
        <h4>4. 보유 기간 및 파기</h4>
        <p>기기 내 저장 정보는 이용자가 '장부 데이터 초기화'를 누르거나 브라우저 저장소를 지우면 즉시 삭제됩니다. 관계 법령에 따라 보존이 필요한 결제·거래 기록은 해당 기간 동안 보관 후 파기합니다.</p>
        <h4>5. 제3자 제공 및 처리 위탁</h4>
        <p>회사는 이용자의 개인정보를 목적 외로 제3자에게 제공하지 않습니다. 다만 결제·환불을 위하여 필요한 범위에서 결제대행사(PG)에 결제 금액·결제 수단·승인 번호 등 결제 정보가 전달될 수 있습니다.</p>
        <h4>6. 이용자의 권리</h4>
        <p>이용자는 언제든지 자신의 개인정보를 조회·정정·삭제하거나 처리 정지를 요청할 수 있습니다. 기기 내 정보는 '내 정보 → 장부 데이터 초기화'로 직접 삭제할 수 있으며, 그 밖의 요청은 아래 개인정보 보호책임자에게 연락할 수 있습니다.</p>
        <h4>7. 안전성 확보 조치</h4>
        <p>회사는 개인정보의 안전한 처리를 위하여 접근 권한 관리, 저장 정보의 최소화, 거래 기록의 접근 제한 등 합리적인 조치를 합니다.</p>
        <h4>8. 개인정보 보호책임자</h4>
        <p>상호: 미마인드 · 대표자: 강민경 · 연락처: 010-7343-8125 · 이메일: mimindkorea@gmail.com</p>
        <h4>9. 고지 의무</h4>
        <p>이 방침의 내용이 추가·삭제·수정되는 경우 시행 전 또는 시행과 동시에 서비스 화면을 통하여 알립니다.</p>
        <p class="legal-foot">${bizLegalHTML()} · 시행일: 2027년 1월 1일</p>`
    },
    refund: {
      title: '환불규정',
      sub: '전자상거래법 제17조 기준 · 시행일: 2027년 1월 1일',
      html: `<h4>1. 상품 정보</h4>
        <ul>
          <li>상품명: ${PAY_INFO.name}</li>
          <li>결제금액: 15,900원 (VAT 포함) — 정가 29,000원 · 45% 오픈 특가</li>
          <li>제공방식·제공기간: ${PAY_INFO.period}</li>
          <li>결제수단: ${PAY_INFO.pay}</li>
        </ul>
        <h4>2. 기본 원칙</h4>
        <p>회사는 「전자상거래 등에서의 소비자보호에 관한 법률」(이하 "전자상거래법") 제17조 및 관계 법령에 따라 청약철회 및 환불을 처리합니다.</p>
        <h4>3. 환불·청약철회 규정 — 열람 개시 전 7일 이내 전액 환불</h4>
        <p>이용자는 유료 콘텐츠('수덕할머니 그림자사주 평생 팔자 장부 (1인 전용)')를 결제한 날부터 7일 이내이면서 콘텐츠의 열람을 시작하기 전까지는 청약철회를 요청하고 전액 환불받을 수 있습니다.</p>
        <h4>4. 열람(장부 열림) 개시 후 — 청약철회 제한</h4>
        <p>사주 풀이는 전자상거래법 제17조 제2항 제5호에 따른 디지털 콘텐츠로, 결제 전 무료 맛보기(할매의 첫눈)로 내용을 미리 확인할 수 있습니다. 유료 콘텐츠의 열람(장부 펼치기)을 시작한 경우에는 청약철회가 제한됩니다. 회사는 열람을 시작하기 전이라면 언제든 결제 취소를 받아 드립니다.</p>
        <h4>5. 열람 후에도 환불되는 경우</h4>
        <p>표시·광고한 내용과 다르거나 계약 내용과 다르게 이행된 경우에는 전자상거래법 제17조 제3항에 따라 콘텐츠를 이용한 날부터 3개월 이내, 또는 그 사실을 안 날이나 알 수 있었던 날부터 30일 이내에 환불을 요청할 수 있습니다.</p>
        <h4>6. 환불 요청 방법과 처리 기한</h4>
        <p>환불 요청은 아래 연락처(이메일 또는 연락처)로 주문 정보와 결제 수단을 알려 주시면 접수합니다. 회사는 환불 사유를 확인한 날부터 3영업일 이내에 결제를 취소하고 환급 조치를 합니다. 카드 결제 취소는 결제대행사(PG) 및 카드사 사정에 따라 카드 명세서 반영까지 3~7영업일이 더 걸릴 수 있습니다.</p>
        <h4>7. 문의처</h4>
        <p>상호: 미마인드 · 대표자: 강민경 · 연락처: 010-7343-8125 · 이메일: mimindkorea@gmail.com</p>
        <p class="legal-foot">${bizLegalHTML()} · 시행일: 2027년 1월 1일</p>`
    }
  };

  function footerHTML(dark) {
    return `<footer class="site-footer${dark ? ' site-footer-dark' : ''}" aria-label="약관 및 사업자 정보">
      <div class="sf-links">${LEGAL_ORDER.map(k => `<button type="button" class="sf-link" data-action="legal-open" data-doc="${k}">${LEGAL_LABEL[k]}</button>`).join('<span class="sf-dot" aria-hidden="true">·</span>')}</div>
      <details class="sf-biz-details">
        <summary class="sf-biz-summary"><span>사업자 정보</span><span class="sf-biz-chev" aria-hidden="true">▾</span></summary>
        <div class="sf-biz">
          <span>상호: ${esc(BIZ.shop)}</span><span>대표자: ${esc(BIZ.ceo)}</span>
          <span>사업자등록번호: ${esc(BIZ.regNo)}</span><span>통신판매업신고: ${esc(BIZ.mailOrderNo)}</span>
          <span class="sf-biz-addr">소재지: ${esc(BIZ.address)}</span>
          <span>이메일: ${esc(BIZ.mail)}</span><span>연락처: ${esc(BIZ.phone)}</span>
        </div>
      </details>
      <div class="sf-copy">© 미마인드</div>
      <button type="button" class="sf-install-link" data-action="install-app">📲 바탕화면에 앱으로 깔기</button>
    </footer>`;
  }
  function legalSheetHTML(docKey) {
    const d = LEGAL_DOCS[docKey] || LEGAL_DOCS.terms;
    return `<div class="legal-sheet">
      <div class="sheet-title">${esc(d.title)}</div>
      <div class="sheet-sub">${esc(d.sub || '')}</div>
      <div class="legal-tabs">${LEGAL_ORDER.map(k => `<button type="button" class="legal-tab${k === docKey ? ' on' : ''}" data-action="legal-open" data-doc="${k}">${LEGAL_LABEL[k]}</button>`).join('')}</div>
      <div class="legal-body">${d.html}</div>
      <button type="button" class="sheet-x" data-action="sheet-close">닫기</button>
    </div>`;
  }
  // PC(≥768px)에서는 사업자 정보를 기본 펼침 · 모바일(<768px)은 기본 접힘(누르면 펼침) 유지
  const BIZ_DESKTOP_MQ = '(min-width: 768px)';
  let bizUserPref = null; // null = 기본값(PC 펼침 · 모바일 접힘), true/false = PC에서 사용자가 고른 상태
  function bizDesktop() {
    try { return window.matchMedia(BIZ_DESKTOP_MQ).matches; } catch (e) { return (window.innerWidth || 0) >= 768; }
  }
  function syncBizDetails() {
    const open = bizDesktop() ? (bizUserPref === null ? true : bizUserPref) : false;
    $$('.sf-biz-details').forEach(function (d) {
      if (d.open !== open) d.open = open;
    });
  }

  // ---------- 손님 후기 (SD.api 어댑터 — api.js) ----------
  function reviewsList() { return (SD.api && SD.api.listSync) ? SD.api.listSync() : []; }
  function reviewsSummary() { return SD.api.summary(reviewsList()); }
  function starsHTML(rating, cls) {
    const n = Math.round(Number(rating) || 0);
    let h = '';
    for (let i = 1; i <= 5; i++) h += `<span class="${i <= n ? 'on' : ''}">★</span>`;
    return `<span class="stars${cls ? ' ' + cls : ''}" role="img" aria-label="별점 5개 중 ${n}개">${h}</span>`;
  }
  function fmtReviewDate(iso) {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    const p = n => String(n).padStart(2, '0');
    return `${d.getFullYear()}.${p(d.getMonth() + 1)}.${p(d.getDate())}`;
  }
  function reviewDateText(r) {
    return (r && r.date_text) ? String(r.date_text).replace(/-/g, '.') : fmtReviewDate(r && r.created_at);
  }
  function reviewBadgeHTML(r, cls) {
    if (r && r.badge) return `<span class="rev-badge${cls ? ' ' + cls : ''}">${esc(r.badge)}</span>`;
    if (r && r.verified_buyer) return '<span class="rev-verified">구매 인증</span>';
    return '';
  }
  // 후기 사진 목록 — 새 후기는 photos[] 배열(여러 장), 1호 기본 후기는 photo 한 장.
  function reviewPhotos(r) {
    if (!r) return [];
    if (Array.isArray(r.photos) && r.photos.length) {
      return r.photos.map(function (p) {
        if (typeof p === 'string') return { src: p, alt: r.photo_alt || '손님이 보낸 후기 사진' };
        return { src: (p && p.src) || '', alt: (p && p.alt) || r.photo_alt || '손님이 보낸 후기 사진' };
      }).filter(function (p) { return !!p.src; });
    }
    if (r.photo) return [{ src: r.photo, alt: r.photo_alt || '손님이 보낸 후기 사진' }];
    return [];
  }
  function reviewCardHTML(r) {
    const photos = reviewPhotos(r);
    const multi = photos.length > 1;
    const photoHTML = photos.length ? `<div class="rev-photos${multi ? ' multi' : ''}">${photos.map((p, i) => `<button type="button" class="rev-photo-btn" data-action="review-photo" data-review="${esc(r.id)}" data-index="${i}" data-src="${esc(p.src)}" data-alt="${esc(p.alt)}" aria-label="${multi ? '후기 사진 ' + (i + 1) + '번째 크게 보기' : '후기 사진 크게 보기'}">
        <img class="rev-photo" src="${esc(p.src)}" alt="${esc(p.alt)}" loading="lazy" decoding="async">
        <span class="rev-photo-hint">${multi ? '크게 보기' : '화면 눌러서 크게 보기'}</span>
      </button>`).join('')}</div>` : '';
    return `<article class="rev-card${r.seeded ? ' rev-card-real' : ''}">
      <div class="rev-card-top">
        <span class="rev-card-stars">${starsHTML(r.rating)}</span>
        <span class="rev-card-nick">${esc(r.nickname)}</span>
        ${reviewBadgeHTML(r)}
        <span class="rev-card-date">${esc(reviewDateText(r))}</span>
      </div>
      ${r.tags && r.tags.length ? `<div class="rev-card-tags">${r.tags.map(t => `<span class="rev-card-tag">#${esc(t)}</span>`).join('')}</div>` : ''}
      <p class="rev-card-body">${esc(r.body)}</p>
      ${photoHTML}
    </article>`;
  }
  // 결제 전 첫 페이지 — 15,900원 결제 버튼 바로 아래 컴팩트 후기 미리보기 (다크)
  function compactReviewsHTML() {
    const list = reviewsList();
    const sum = SD.api.summary(list);
    let inner = '';
    if (sum.count && sum.latest) {
      const l = sum.latest;
      const lphotos = reviewPhotos(l);
      const lphoto = lphotos.length ? `<div class="fs-rev-photos">${lphotos.map((p, i) => `<button type="button" class="fs-rev-photo-btn" data-action="review-photo" data-review="${esc(l.id)}" data-index="${i}" data-src="${esc(p.src)}" data-alt="${esc(p.alt)}" aria-label="${lphotos.length > 1 ? '후기 사진 ' + (i + 1) + '번째 크게 보기' : '후기 사진 크게 보기'}">
            <img class="fs-rev-photo" src="${esc(p.src)}" alt="${esc(p.alt)}" loading="lazy" decoding="async">
            <span class="fs-rev-photo-hint">크게 보기</span>
          </button>`).join('')}</div>` : '';
      inner = `<div class="fs-rev-latest">
          <div class="fs-rev-meta"><span class="rev-card-stars">${starsHTML(l.rating, 'sm')}</span><b>${esc(l.nickname)}</b>${reviewBadgeHTML(l, 'fs')}<span class="fs-rev-date">${esc(reviewDateText(l))}</span></div>
          <div class="fs-rev-main${lphoto ? ' has-photo' : ''}">
            <p class="fs-rev-body">${esc(l.body)}</p>
            ${lphoto}
          </div>
        </div>
        <button type="button" class="fs-rev-more" data-action="open-reviews">후기 더 보기 <span aria-hidden="true">→</span></button>`;
    } else {
      inner = `<p class="fs-rev-empty">아직 남겨진 후기가 없소. 첫 손님이 되어 주시겠소?</p>
        <button type="button" class="fs-rev-more" data-action="open-reviews">후기 더 보기 <span aria-hidden="true">→</span></button>`;
    }
    return `<div class="fs-rev" id="fs-reviews" aria-label="다녀간 손님들 후기">
      <div class="fs-rev-head">
        <span class="fs-rev-cap">다녀간 손님들 후기</span>
        ${sum.count ? `<span class="fs-rev-score">${starsHTML(sum.avg, 'sm')} <b>${sum.avgText}</b> · 총 ${sum.count}개</span>` : ''}
      </div>
      ${inner}
    </div>`;
  }

  // ---------- 메뉴 ----------
  const MENUS = [
    { id: 'today', seal: '氣', title: '오늘의 기척', key: null },
    { id: 'shadow', seal: '煞', title: '발목 잡는 업살(業殺)', key: 'life' },
    { id: 'lifetime', seal: '命', title: '명줄에 새긴 원국', key: 'life' },
    { id: 'year', seal: '年', title: '정미년 한 해의 파도', key: 'year' },
    { id: 'money', seal: '財', title: '재물 곳간과 밥그릇', key: 'money' },
    { id: 'love', seal: '緣', title: '붉은 실과 악연', key: 'love' },
    { id: 'match', seal: '緣', title: '붉은 실 끝의 두 팔자', key: 'match' },
    { id: 'business', seal: '七', title: '장사와 사업의 흐름', key: 'business' },
    { id: 'family', seal: '八', title: '자식복과 가족운', key: null },
    { id: 'daeun', seal: '九', title: '앞으로 10년의 대운', key: 'daeun' },
    { id: 'dream', seal: '十', title: '할매의 꿈풀이', key: null },
    { id: 'letters', seal: '信', title: '할매의 편지함', key: null }
  ];
  const MENU_SHORT = {
    today: '오늘의 기척', shadow: '업살', lifetime: '원국', year: '2027', money: '곳간', love: '인연', match: '궁합',
    business: '장사·사업', family: '자식·가족운', daeun: '10년 대운', dream: '꿈풀이', letters: '편지함'
  };
  const MENU_BY_ID = {}; MENUS.forEach(m => { MENU_BY_ID[m.id] = m; });

  // ---------- 그림자사주 장부 갈래 — 상단 고정 가로 탭 ----------
  const LEDGER_TABS = [
    { id: 'today', han: '氣', label: '오늘', title: '오늘의 기척', sub: '할매가 오늘 네 앞에 놓인 기척을 읽는다' },
    { id: 'shadow', han: '煞', label: '업살', title: '발목 잡는 업살(業殺)', sub: '네 앞길에 걸린 살의 정체와 뒤집어 쓰는 법' },
    { id: 'lifetime', han: '命', label: '원국', title: '명줄에 새긴 원국', sub: '타고난 원국과 평생의 고비 · 황금기' },
    { id: 'money', han: '財', label: '곳간', title: '재물 곳간과 밥그릇', sub: '돈이 드나드는 곳간과 네 밥그릇의 크기' },
    { id: 'love', han: '緣', label: '인연', title: '붉은 실과 악연', sub: '네게 닿는 붉은 실과 조심해야 할 악연' },
    { id: 'year', han: '年', label: '2027', title: '정미년 한 해의 파도', sub: '2027 정미년 — 들어오는 복과 조심할 달' },
    { id: 'gaewoon', han: '方', label: '개운', title: '액운 막는 개운법', sub: '부족한 기운 채우는 비결 · 살을 복으로 돌리는 법' },
    { id: 'more', han: '他', label: '더보기', title: '그 밖의 장부', sub: '장사와 사업 · 10년 대운 · 가족 · 꿈풀이 · 편지함 · 후기' }
  ];
  const LEDGER_TAB_IDS = LEDGER_TABS.map(t => t.id);
  const LEDGER_TAB_BY_ID = {}; LEDGER_TABS.forEach(t => { LEDGER_TAB_BY_ID[t.id] = t; });

  const LOCK_ITEMS = {
    shadow: ['① 지금 목덜미를 가장 세게 붙잡은 업살(業殺)의 진짜 정체', '② 왜 같은 자리에서 번번이 발이 걸렸는지 — 기둥에 걸린 자리 전부', '③ 그 업살을 뒤집어 내 무기로 쓰는 법', '④ 진짜 나를 살려 주는 귀인과 그 사람을 알아보는 법'],
    life: ['할매 눈에 걸린 인생의 큰 고비 — 지나온 판과 앞으로 올 판', '기운이 부딪칠 때 — 충돌 조합 풀이(증상·살려 쓰는 법·경고·한 줄 처방)', '네 살을 흔드는 정확한 해와 달 — 2026~2027 꺾이는 달', '평생 돈복의 흐름 — 목돈이 들어오는 해와 샐 해', '피해야 할 인연 유형과 들어오는 시기', '용신·기신·합충·신살·지장간까지 장부 뒷장 전체', '10년 대운 타임라인과 황금기 처방'],
    money: ['평생 돈의 흐름 — 목돈이 들어오는 해', '네게 맞는 돈 버는 방식과 업종', '재물 3계명 — 절대 하지 말 것'],
    love: ['끌리는 사람 · 붙는 사람', '조심할 유형 — 네가 데이는 패턴', '인연이 들어오는 시기', '결혼·재혼·동거 — 할매의 처방'],
    match: ['돈과 현실 — 누가 벌고 누가 새나', '말과 다툼 — 어디서 터지나', '오래 사는 법 — 처방 세 줄'],
    business: ['현금흐름과 계약 — 새는 자리', '동업과 사람 — 누구를 곁에 둬야 하나', '지금 2026~2027 — 계속해도 되나', '업종과 확장 시기'],
    daeun: ['앞으로 10년 — 꺾이는 해·잡아야 할 해', '대운 처방 — 언제 벌고 언제 버틸고'],
    year: ['2027 월별 흐름 — 조심할 달·잡을 달', '2026~2027 처방 — 무엇을 잡고 무엇을 놓나'],
    life_one: ['명줄에 새긴 원국 — 용신·합충·공망·신살·충돌 조합·인생 고비·황금기']
  };

  const PRODUCTS = [
    { key: 'life', name: '수덕할머니 그림자사주 평생 팔자 장부 (1인 전용)', price: '15,900원 (VAT 포함)', desc: '지금 보고 있는 1인 전용 — 명줄에 새긴 원국·재물 곳간·붉은 실·사업·궁합·10년 대운·정미년 장부 전부 + 무료 독대 질문권 5개 추가 + 광고 제거', hero: true }
  ];
  const PROD_BY_KEY = {}; PRODUCTS.forEach(p => PROD_BY_KEY[p.key] = p);

  const LIFE_PRICE = 15900;
  const LIFE_ORIG_PRICE = 29000;
  const LIFE_OPEN_PCT = Math.round((1 - LIFE_PRICE / LIFE_ORIG_PRICE) * 100);
  const INVITE_REWARD_TICKETS = 5;

  const REL2MATCH = { '가족': 'family', '연인': 'love', '지인': 'friend', '동료': 'partner' };

  // ---------- 상태 ----------
  const state = {
    onboarded: false,
    people: [],
    activeId: null,
    tab: 'fu',
    fu: { view: 'board' },
    ledgerTab: 'today',
    activeReadingId: null,
    ent: {},
    tickets: 0,
    invite: { code: '', count: 0, used: [] },
    readLetters: [],
    letterSettings: { daily: true, term: true, birth: true, warn: true },
    chartCache: {},
    ob: { gender: 'F', cal: 'solar' },
    form: { gender: 'F', cal: 'solar', relation: '가족' },
    match: { rel: 'love', pick: null, chartB: null, relUsed: null },
    dream: { lastQuery: '', result: null, history: [] },
    ev: null,
    chatMsgs: [], chatPending: false, chatDraft: '',
    delArm: null, resetArm: false,
    reviewDraft: { rating: 0, tags: [], nickname: '익명의 손님', nickCustom: '', body: '' },
    sheet: null,
    lastSummary: '',
    scrollTop: false
  };

  // ---------- 기본 도구 ----------
  let toastTimer = null;
  function toast(msg) {
    const t = $('#toast'); if (!t) return;
    t.textContent = msg; t.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 2600);
  }

  // ---------- 바탕화면에 앱으로 깔기 (PWA) ----------
  const APP_URL = 'https://sudeok.kr/';
  let installPrompt = null;
  function isStandalone() {
    try {
      return !!((window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true);
    } catch (e) { return false; }
  }
  function syncStandaloneClass() {
    try { document.documentElement.classList.toggle('is-standalone', isStandalone()); } catch (e) {}
  }
  function updateInstallUI() {
    try { document.documentElement.classList.toggle('install-ready', !!installPrompt); } catch (e) {}
  }
  function registerServiceWorker() {
    try {
      if ('serviceWorker' in navigator && /^https?:/.test(location.protocol)) {
        navigator.serviceWorker.register('sw.js').catch(function () {});
      }
    } catch (e) {}
  }
  function copyAppUrl() {
    const done = function () { toast('주소를 복사했소. 크롬·사파리 주소창에 붙여 넣어 보소.'); };
    const fallback = function () { toast('주소: ' + APP_URL + ' — 길게 눌러 복사하소.'); };
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(APP_URL).then(done).catch(function () { legacyCopyAppUrl(done, fallback); });
        return;
      }
    } catch (e) {}
    legacyCopyAppUrl(done, fallback);
  }
  function legacyCopyAppUrl(done, fail) {
    try {
      const ta = document.createElement('textarea');
      ta.value = APP_URL; ta.setAttribute('readonly', '');
      ta.style.position = 'fixed'; ta.style.top = '-1000px'; ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select(); ta.setSelectionRange(0, APP_URL.length);
      let ok = false;
      try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      document.body.removeChild(ta);
      if (ok) done(); else fail();
    } catch (e) { fail(); }
  }
  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    installPrompt = e;
    updateInstallUI();
  });
  window.addEventListener('appinstalled', function () {
    installPrompt = null;
    try { document.documentElement.classList.add('is-standalone'); } catch (e) {}
    updateInstallUI();
    toast('바탕화면에 수덕할머니를 깔았소!');
  });
  function uid(prefix) { return prefix + '_' + Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-3); }
  function personLabel(p) { return p.name ? p.name : (p.relation === '나' ? '나' : p.relation); }
  function fmtBirth(p) {
    const calTxt = p.cal === 'solar' ? '양력' : p.cal === 'leap' ? '음력(윤달)' : '음력';
    const t = p.clock ? p.clock + '(' + (p.time >= 0 ? SD.HOUR_LABELS[p.time].split(' ')[0] : '시') + ')' : (p.time >= 0 ? SD.HOUR_LABELS[p.time].split(' ')[0] : '시 모름');
    return `${calTxt} ${p.y}.${String(p.m).padStart(2, '0')}.${String(p.d).padStart(2, '0')} · ${t} · ${p.gender === 'F' ? '여자' : '남자'}`;
  }
  function activePerson() { return state.people.find(p => p.id === state.activeId) || state.people[0] || null; }
  function getChartById(id) {
    const p = state.people.find(x => x.id === id); if (!p) return null;
    const key = JSON.stringify([p.id, p.gender, p.cal, p.y, p.m, p.d, p.time, p.clock || '', p.name, p.relation]);
    if (state.chartCache[key]) return state.chartCache[key];
    const ch = SD.analyze({ id: p.id, name: p.name || '', label: personLabel(p), relation: p.relation, gender: p.gender, cal: p.cal, y: p.y, m: p.m, d: p.d, time: p.time, clock: p.clock || '' });
    state.chartCache[key] = ch;
    return ch;
  }
  function activeChart() { return getChartById(state.activeId); }

  // ---------- 저장 ----------
  function loadAll() {
    state.onboarded = store.get('ksd.onboarded', '0') === '1';
    state.people = store.getJSON('ksd.people.index', []);
    state.activeId = store.get('ksd.activeId', null);
    state.ent = store.getJSON('ksd.ent', {});
    if (!state.ent || typeof state.ent !== 'object') state.ent = {};
    if (!state.ent.unlockedProfiles || typeof state.ent.unlockedProfiles !== 'object') state.ent.unlockedProfiles = {};
    state.tickets = Number(store.get('ksd.tickets', '0')) || 0;
    state.invite = store.getJSON('ksd.invite', { code: '', count: 0, used: [] });
    state.readLetters = store.getJSON('ksd.letters.read', []);
    state.letterSettings = Object.assign({ daily: true, term: true, birth: true, warn: true }, store.getJSON('ksd.letter.settings', {}));
    state.dream.history = store.getJSON('ksd.dream.history', []);
    if (!state.people.find(p => p.id === state.activeId)) state.activeId = state.people[0] ? state.people[0].id : null;
    // 예전 전역 평생 장부(life) → 지금 보던 1명 전용으로 안전 이관 (1결제 = 1인 전용)
    if (state.ent.life || state.ent.life_one) {
      const firstId = state.activeId || (state.people[0] && state.people[0].id);
      if (firstId) state.ent.unlockedProfiles[firstId] = true;
      delete state.ent.life; delete state.ent.life_one;
      saveEnt();
    }
  }
  function saveIndex() { store.setJSON('ksd.people.index', state.people); store.set('ksd.activeId', state.activeId || ''); }
  function saveEnt() { store.setJSON('ksd.ent', state.ent); }
  function saveTickets() { store.set('ksd.tickets', String(state.tickets)); }
  function saveInvite() { store.setJSON('ksd.invite', state.invite); }

  // ---------- 자격 (1결제 = 지금 보고 있는 본인 1인 전용) ----------
  function currentProfileId() { const p = activePerson(); return p ? p.id : (state.activeId || null); }
  function unlockedMap() {
    if (!state.ent.unlockedProfiles || typeof state.ent.unlockedProfiles !== 'object') state.ent.unlockedProfiles = {};
    return state.ent.unlockedProfiles;
  }
  function profileUnlocked(id) { return !!(id && unlockedMap()[id] === true); }
  function isLife() { return profileUnlocked(currentProfileId()); }
  function hasAnyLife() { const m = unlockedMap(); return Object.keys(m).some(k => m[k] === true); }
  function isUnlocked(key) { if (!key) return true; if (key === 'life') return isLife(); return isLife() || !!state.ent[key]; }
  function unlockKey(key) {
    if (key === 'adfree') { state.ent.adfree = true; saveEnt(); return; }
    if (key === 'q3') { addTickets(3); return; }
    if (key === 'q10') { addTickets(10); return; }
    if (key === 'life') {
      const pid = currentProfileId();
      if (!pid) return;
      const m = unlockedMap();
      if (m[pid] !== true) { m[pid] = true; state.tickets += 5; saveTickets(); }
      saveEnt();
      return;
    }
    state.ent[key] = true; saveEnt();
  }
  function addTickets(n) { state.tickets += n; saveTickets(); }

  // ---------- 가격 표기 ----------
  function won(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',') + '원'; }

  // ---------- 초대 ----------
  function ensureInvite() {
    if (!state.invite.code) {
      const seedStr = state.people.map(p => p.y + p.m + p.d + p.name).join('|') + Date.now();
      const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
      const h = R.hashStr(seedStr + Math.random());
      let code = ''; let v = h;
      for (let i = 0; i < 4; i++) { code += chars[v % chars.length]; v = Math.floor(v / chars.length) + i * 7; }
      state.invite.code = '수덕-' + code;
      saveInvite();
    }
    return state.invite.code;
  }
  function inviteSuccessTest() {
    ensureInvite();
    state.invite.count = (state.invite.count || 0) + 1;
    saveInvite();
    addTickets(INVITE_REWARD_TICKETS);
    toast('친구 1명이 내 초대 코드를 입력했소 — 무료 독대 질문권 5개가 추가됐다!');
    render(); if (state.sheet) renderSheet();
  }
  function applyInvite() {
    const inp = $('#invite-input'); const raw = inp ? inp.value.trim() : '';
    if (!raw) { toast('받은 초대 코드를 적어 봐라.'); return; }
    const norm = raw.toUpperCase().replace(/\s+/g, '');
    if (!/^[A-Z0-9가-힣-]{4,16}$/.test(norm)) { toast('그건 초대 코드 꼴이 아니구먼. 다시 확인해 보소.'); return; }
    if (norm === state.invite.code.toUpperCase().replace(/\s+/g, '')) { toast('그건 네 초대 코드다. 남한테 주는 거여.'); return; }
    if (state.invite.used.includes(norm)) { toast('이미 넣은 코드다. 한 번만 받는다.'); return; }
    state.invite.used.push(norm);
    saveInvite();
    addTickets(INVITE_REWARD_TICKETS);
    toast('초대 코드를 받았소 — 무료 독대 질문권 5개가 추가됐다!');
    render();
  }

  // ---------- 생년월일 3칸 입력 (연도 숫자 + 월/일 선택) ----------
  function pad2(n) { return String(n).padStart(2, '0'); }
  function monthOptions(sel) {
    let h = `<option value=""${!sel ? ' selected' : ''} disabled>월 선택</option>`;
    for (let i = 1; i <= 12; i++) h += `<option value="${i}"${Number(sel) === i ? ' selected' : ''}>${i}월</option>`;
    return h;
  }
  function maxDayFor(y, m, cal) {
    const mo = Number(m);
    if (!mo) return 31;
    if (cal === 'solar' || !y) {
      if (!y) return mo === 2 ? 29 : [4, 6, 9, 11].includes(mo) ? 30 : 31;
      return new Date(Number(y), mo, 0).getDate();
    }
    const yy = Number(y);
    if (yy >= 1930 && yy <= 2030) {
      const months = SD.getYearMonths(yy).filter(x => x.m === mo && (cal === 'leap' ? x.isLeap : !x.isLeap));
      if (months.length) return months[0].len;
    }
    return 30; // 음력 한 달은 29일이나 30일
  }
  function dayOptions(sel, max) {
    let h = `<option value=""${!sel ? ' selected' : ''} disabled>일 선택</option>`;
    for (let i = 1; i <= max; i++) h += `<option value="${i}"${Number(sel) === i ? ' selected' : ''}>${i}일</option>`;
    return h;
  }
  function dateFieldHTML(prefix, y, m, d, cal) {
    const max = maxDayFor(y, m, cal);
    const dSafe = Number(d) <= max ? d : '';
    return `<div class="date3">
      <label class="date-cell"><span class="date-cap">년</span>
        <input class="inp date-year" id="${prefix}-year" type="number" inputmode="numeric" pattern="[0-9]*" min="1930" max="2030" maxlength="4" placeholder="예: 1984" aria-label="태어난 연도 4자리" value="${y ? esc(String(y)) : ''}"></label>
      <label class="date-cell"><span class="date-cap">월</span>
        <select class="inp date-month" id="${prefix}-month" aria-label="태어난 월">${monthOptions(m)}</select></label>
      <label class="date-cell"><span class="date-cap">일</span>
        <select class="inp date-day" id="${prefix}-day" aria-label="태어난 일">${dayOptions(dSafe, max)}</select></label>
    </div>`;
  }
  function readRawDate(prefix) {
    const yEl = $('#' + prefix + '-year'), mEl = $('#' + prefix + '-month'), dEl = $('#' + prefix + '-day');
    return { y: yEl ? String(yEl.value || '').trim() : '', m: mEl ? mEl.value : '', d: dEl ? dEl.value : '' };
  }
  function calOfPrefix(prefix) {
    if (prefix === 'ob') return state.ob.cal || 'solar';
    if (prefix === 'ap') return state.form.cal || 'solar';
    if (prefix === 'mf') return state.match.newCal || 'solar';
    if (prefix.indexOf('ev-') === 0 && state.ev) { const s = state.ev[prefix.slice(3)]; return (s && s.cal) || 'solar'; }
    return 'solar';
  }
  function refreshDaySelect(prefix, cal) {
    const yEl = $('#' + prefix + '-year'), mEl = $('#' + prefix + '-month'), dEl = $('#' + prefix + '-day');
    if (!yEl || !mEl || !dEl) return;
    const y = Number(yEl.value) || 0, m = Number(mEl.value) || 0;
    const prev = Number(dEl.value) || 0;
    const max = maxDayFor(y, m, cal || calOfPrefix(prefix));
    dEl.innerHTML = dayOptions(prev && prev <= max ? prev : '', max);
  }
  function readDateFields(prefix, cal) {
    const raw = readRawDate(prefix);
    const y = Number(raw.y);
    if (!raw.y || raw.y.length !== 4 || !Number.isInteger(y) || y < 1930 || y > 2030) {
      return { ok: false, msg: '연도는 숫자 네 자리로 1930~2030년 사이를 적어 봐라. (예: 1984)' };
    }
    if (!raw.m || !raw.d) return { ok: false, msg: '월과 일을 한 번씩 눌러 골라 봐라.' };
    const m = Number(raw.m), d = Number(raw.d);
    const str = `${y}-${pad2(m)}-${pad2(d)}`;
    const v = validateBirth(str, cal);
    if (!v.ok) return v;
    return { ok: true, dt: v.dt, str };
  }
  function populateObDateSelects() {
    const mSel = $('#ob-month'), dSel = $('#ob-day');
    if (mSel) mSel.innerHTML = monthOptions('');
    if (dSel) dSel.innerHTML = dayOptions('', 31);
  }

  // ---------- 상세 화면 상단 고정 바 · 하단 이동 바 ----------
  function detailSticky(o) {
    const backAction = o.backAction || 'rd-back';
    return `<div class="rd-sticky" id="rd-sticky">
      <button type="button" class="rd-sticky-back" data-action="${backAction}">← ${esc(o.backLabel || '목록')}</button>
      <div class="rd-sticky-mid">
        <div class="rd-sticky-title">${esc(o.title || '')}</div>
        ${o.sub ? `<div class="rd-sticky-sub">${esc(o.sub)}</div>` : ''}
      </div>
      ${o.seal ? `<span class="seal rd-sticky-seal">${o.seal}</span>` : '<span class="rd-sticky-seal"></span>'}
    </div>`;
  }
  function nextMenuOf(menuId) {
    const key = menuId === 'matchForm' ? 'match' : (menuId || 'today');
    const idx = MENUS.findIndex(m => m.id === key);
    return MENUS[(idx + 1) % MENUS.length];
  }
  function detailFoot(menuId) {
    const nx = nextMenuOf(menuId);
    return `<div class="rd-foot" id="rd-foot">
      <button type="button" class="rd-foot-back" data-action="rd-back">← 목록으로</button>
      <button type="button" class="rd-foot-next" data-action="next-menu" data-id="${nx.id}">다음 장부 · ${esc(MENU_SHORT[nx.id] || nx.title)} →</button>
    </div>`;
  }
  function openMenuById(id) {
    closeSheet();
    state.delArm = null;
    if (id === 'repeat') return;
    // 결제로 장부가 열린 본인은 — 상단 가로 탭이 그대로 장부를 넘긴다
    if (LEDGER_TAB_IDS.indexOf(id) >= 0 && isLife()) {
      state.tab = 'fu';
      state.fu = { view: 'board' };
      state.ledgerTab = id;
      state.activeReadingId = id === 'more' ? null : id;
      state.scrollTop = true;
      render();
      window.scrollTo(0, 0);
      return;
    }
    if (id === 'match') { state.activeReadingId = 'match'; state.fu = { view: 'matchForm' }; }
    else if (id === 'dream') { state.activeReadingId = 'dream'; state.fu = { view: 'dream' }; }
    else if (id === 'letters') { state.activeReadingId = 'letters'; state.fu = { view: 'letters' }; }
    else if (id === 'gaewoon') { state.activeReadingId = 'gaewoon'; state.fu = { view: 'board' }; state.ledgerTab = 'gaewoon'; }
    else if (id === 'more') { state.activeReadingId = null; state.fu = { view: 'board' }; state.ledgerTab = 'more'; }
    else { state.activeReadingId = id; state.fu = { view: 'reading', menu: id }; }
    state.scrollTop = true;
    render();
    window.scrollTo(0, 0);
  }
  function goBoard() {
    state.activeReadingId = null;
    state.fu = { view: 'board' };
    state.scrollTop = true;
    render();
    window.scrollTo(0, 0);
  }
  function openReviews() {
    closeSheet();
    state.tab = 'fu';
    state.activeReadingId = 'reviews';
    state.fu = { view: 'reviews' };
    state.scrollTop = true;
    render();
    window.scrollTo(0, 0);
  }

  // ---------- 부트 ----------
  function populateTimeSelect() {
    const wrap = $('#ob-time-wrap');
    if (wrap) wrap.innerHTML = timeFieldHTML('ob', '', '태어난 시');
  }
  function boot() {
    populateTimeSelect();
    populateObDateSelects();
    loadAll();
    syncStandaloneClass();
    registerServiceWorker();
    updateInstallUI();
    const sf = $('#splash-footer');
    if (sf) sf.innerHTML = footerHTML(false);
    syncBizDetails();
    if (SD.api && SD.api.refresh) {
      SD.api.refresh().then(list => {
        if (!list || !list.length) return;
        if (state.onboarded && state.people.length) render();
      }).catch(() => {});
    }
    if (state.onboarded && state.people.length) showShell();
    else showSplash();
    bindEvents();
  }
  function showSplash() { document.body.classList.remove('board-dark'); $('#splash').classList.remove('hidden'); $('#shell').classList.add('hidden'); }
  function showShell() { $('#splash').classList.add('hidden'); $('#shell').classList.remove('hidden'); ensureInvite(); render(); }

  // ---------- 온보딩 ----------
  function setObField(field, val) {
    state.ob[field] = val;
    renderObSegs();
    if (field === 'cal') refreshDaySelect('ob', val);
  }
  function renderObSegs() {
    $$('#ob-gender button').forEach(b => b.classList.toggle('on', b.dataset.val === state.ob.gender));
    $$('#ob-cal button').forEach(b => b.classList.toggle('on', b.dataset.val === state.ob.cal));
  }
  function parseDateInput(v) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(v || '').trim());
    if (!m) return null;
    const y = +m[1], mo = +m[2], d = +m[3];
    if (y < 1930 || y > 2030 || mo < 1 || mo > 12 || d < 1 || d > 31) return null;
    return { y, m: mo, d };
  }
  function validateBirth(dateStr, cal) {
    const dt = parseDateInput(dateStr);
    if (!dt) return { ok: false, msg: '생년월일을 세 칸(연도·월·일) 다 채워 봐라. (1930~2030년 사이)' };
    if (cal === 'solar') {
      const dim = new Date(dt.y, dt.m, 0).getDate();
      if (dt.d > dim) return { ok: false, msg: `${dt.y}년 ${dt.m}월은 ${dim}일까지 있소. 일을 다시 골라 봐라.` };
    } else {
      if (dt.d > 30) return { ok: false, msg: '음력은 29일이나 30일까지만 있소.' };
      const row = LUNAR_TBL[dt.y]; if (!row) return { ok: false, msg: '그 해 음력 자료가 장부에 없구먼.' };
      const months = SD.getYearMonths(dt.y);
      const hit = months.find(m => m.m === dt.m && (cal === 'leap' ? m.isLeap : !m.isLeap));
      if (!hit) {
        return { ok: false, msg: cal === 'leap' ? `${dt.y}년 음력 ${dt.m}월엔 윤달이 없소.` : `그 해 음력 ${dt.m}월이 장부에 없구먼.` };
      }
      if (dt.d > hit.len) return { ok: false, msg: `${dt.y}년 음력 ${dt.m}월은 ${hit.len}일까지 있소. 일을 다시 골라 봐라.` };
    }
    return { ok: true, dt };
  }
  function submitOnboard() {
    const v = readDateFields('ob', state.ob.cal);
    if (!v.ok) { toast(v.msg); return; }
    const name = ($('#ob-name').value || '').trim().slice(0, 12);
    const tm = readTimeFields('ob');
    const p = { id: uid('p'), name, relation: '나', gender: state.ob.gender, cal: state.ob.cal, y: v.dt.y, m: v.dt.m, d: v.dt.d, time: tm.time, clock: tm.clock, createdAt: Date.now() };
    state.people = [p];
    state.activeId = p.id;
    state.onboarded = true;
    store.set('ksd.onboarded', '1');
    saveIndex();
    store.setJSON('ksd.person.' + p.id, p);
    if (store.get('ksd.tickets', null) === null) { state.tickets = 5; saveTickets(); }
    ensureInvite();
    state.tab = 'fu'; state.fu = { view: 'board' };
    showShell();
    window.scrollTo(0, 0);
    toast('할매가 기둥을 폈다. "어허… 이 팔자 좀 보소."');
  }

  // ---------- 탭 / 셸 ----------
  function render() {
    if (!state.people.length) { showSplash(); return; }
    renderTopbar();
    renderTabbar();
    renderView();
  }
  function renderTopbar() {
    const p = activePerson(); if (!p) return;
    $('#topbar').innerHTML = `
      <img class="topbar-avatar" src="sudeok-avatar.jpg" alt="수덕할매">
      <div>
        <div class="topbar-name">수덕할머니 그림자사주</div>
        <div class="topbar-sub">칠갑산 자락에서 전해 내려오는 이야기</div>
      </div>
      <button type="button" class="topbar-person" data-action="open-switch" aria-label="사주 장부 전환">
        <b>${esc(personLabel(p))}</b>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 9l6 6 6-6"/></svg>
      </button>`;
  }
  function renderTabbar() {
    $$('#tabbar .tabbtn').forEach(b => b.classList.toggle('on', b.dataset.tab === state.tab));
  }
  function renderView() {
    const view = $('#view');
    const dark = state.tab === 'fu' && state.fu.view === 'board' && !isLife();
    document.body.classList.toggle('board-dark', dark);
    view.className = 'view' + (state.tab === 'chat' ? ' chat-view' : '') + (dark ? ' fs-dark' : '');
    if (state.tab === 'fu') view.innerHTML = renderFu();
    else if (state.tab === 'chat') view.innerHTML = renderChat();
    else view.innerHTML = renderMe();
    afterRender();
  }
  function afterRender() {
    syncBizDetails();
    const tb = $('#topbar');
    if (tb) document.documentElement.style.setProperty('--topbar-h', tb.offsetHeight + 'px');
    // 고정 가로 탭 — 켜진 장부가 가운데로 오게 가로 스크롤을 맞춘다
    try {
      const track = document.querySelector('#ledger-tabs .ledger-tabs-track');
      const onTab = track ? track.querySelector('.ltab.on') : null;
      if (track && onTab) {
        const r = onTab.getBoundingClientRect(), tr = track.getBoundingClientRect();
        const delta = (r.left - tr.left) - (track.clientWidth - r.width) / 2;
        track.scrollLeft = Math.max(0, track.scrollLeft + delta);
      }
    } catch (e) {}
    if (state.tab === 'chat') { window.scrollTo(0, document.body.scrollHeight); return; }
    if (state.scrollTop) { window.scrollTo(0, 0); state.scrollTop = false; }
  }

  // ============================================================
  // 풀이 탭
  // ============================================================
  function renderFu() {
    const f = state.fu;
    if (f.view === 'story') return renderStory();
    if (f.view === 'reading') return renderReading(f.menu);
    if (f.view === 'matchForm') return renderMatchForm();
    if (f.view === 'event') return renderEvent();
    if (f.view === 'letters') return renderLetters();
    if (f.view === 'letter') return renderLetter(f.letterId);
    if (f.view === 'dream') return renderDream();
    if (f.view === 'reviews') return renderReviews();
    return renderBoard();
  }
  function stripHtml(h) { return String(h || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim(); }

  // ---------- 접이식 아코디언 카드 (글이 길잖아) ----------
  // 접힘: [주홍 용어 태그] + 굵은 한 줄 제목 + 핵심 요약 1~2줄 + ▾ / 펼침: 원문 그대로
  const ACC_TAG_RULES = [
    [/개운 한 줄/, '개운'],
    [/타고난 사업복|사업에 타고난/, '사업복'],
    [/사업 체질/, '사업 체질'],
    [/벌이는 재주/, '벌이는 재주'],
    [/접는 재주/, '접는 재주'],
    [/동업자|동업과 사람/, '동업과 사람'],
    [/판을 흔드는 충돌/, '충돌'],
    [/현금흐름/, '현금흐름'],
    [/계속해도 되나|지금 2026~2027/, '2026~2027'],
    [/업종과 확장/, '업종·확장'],
    [/타고난 가족복/, '가족복'],
    [/자식 자리/, '자식 자리'],
    [/자식의 기운/, '자식 기운'],
    [/자식 걱정/, '자식 걱정'],
    [/부모·형제/, '부모·형제'],
    [/집안·아랫사람/, '집안 사람'],
    [/자식·가족에게/, '가족 예시'],
    [/지금 서 있는 대운/, '지금 대운'],
    [/대운 타임라인/, '대운 흐름'],
    [/꺾이는 해·잡아야/, '10년 파도'],
    [/대운 처방/, '대운 처방'],
    [/큰 결정은 이렇게/, '대운 예시'],
    [/먼저 좋은 점/, '좋은 점'],
    [/한눈에 보는 궁합/, '궁합 점수'],
    [/기질 호흡/, '기질 호흡'],
    [/감정과 생활 리듬/, '생활 리듬'],
    [/두 사람 사이에 터지는/, '충돌'],
    [/돈과 현실/, '돈과 현실'],
    [/말과 다툼/, '말다툼'],
    [/오래 사는 법/, '오래 사는 법'],
    [/팔자 유형/, '팔자 유형'],
    [/오늘의 운세|몇 점인고 하니/, '운세'],
    [/오늘의 복/, '오늘의 복'],
    [/오늘의 기운/, '기운'],
    [/오늘 조심할 것/, '조심'],
    [/오늘 써먹을 것/, '써먹기'],
    [/아침·낮·저녁/, '하루'],
    [/오늘의 밥상/, '밥상'],
    [/맛보기/, '첫눈'],
    [/가장 세게 붙잡는/, '업살'],
    [/번번이 막혔|번번이 발이|번번이 걸렸/, '걸린 자리'],
    [/뒤집어/, '무기'],
    [/귀인/, '귀인'],
    [/들어오는 복/, '들어오는 복'],
    [/타고난 복|타고난 돈복|타고난 인연복/, '타고난 복'],
    [/사주 원국표/, '원국'],
    [/첫눈 —|한 줄 총평/, '총평'],
    [/오행 분포/, '오행'],
    [/십성 분포/, '십성'],
    [/내 옆의 사람/, '옆사람'],
    [/용신과 기신/, '용신'],
    [/합·충|합충/, '합충'],
    [/공망/, '공망'],
    [/지장간|신살/, '신살'],
    [/충돌 조합|돈이 새는 충돌|인연을 흔드는/, '충돌'],
    [/큰 고비|앞으로 올 고비/, '고비'],
    [/성격의 명암/, '성격'],
    [/평생 건강/, '건강'],
    [/황금기/, '대운'],
    [/평생 총평/, '총평'],
    [/부족한 기운/, '채울 기운'],
    [/센 살/, '센 살'],
    [/돈그릇/, '돈그릇'],
    [/버는 재주/, '버는 재주'],
    [/새는 구멍/, '새는 구멍'],
    [/들고 가는 사람/, '새는 돈'],
    [/평생 돈의 흐름/, '돈의 흐름'],
    [/버는 방식/, '업종'],
    [/재물 3계명/, '3계명'],
    [/인연의 별/, '인연의 별'],
    [/배우자 자리/, '배우자 자리'],
    [/내 곁의 사람/, '곁의 사람'],
    [/끌리는 사람/, '끌리는 사람'],
    [/조심할 유형/, '악연'],
    [/들어오는 시기/, '시기'],
    [/결혼·재혼|동거/, '처방'],
    [/점수 판/, '점수'],
    [/2026 병오/, '2026'],
    [/2027 정미년|2027 월별|월별 흐름/, '2027'],
    [/토정비결/, '토정비결'],
    [/처방 —|처방/, '처방'],
    [/실생활 예시/, '예시']
  ];
  function accTagOf(b) {
    const h = String((b && b.h) || '');
    if (b && b.accTag) return b.accTag;
    for (let i = 0; i < ACC_TAG_RULES.length; i++) {
      if (ACC_TAG_RULES[i][0].test(h)) return ACC_TAG_RULES[i][1];
    }
    let t = h.replace(/^[⓪①②③④⑤⑥⑦⑧⑨⑩]\s*/, '').trim();
    t = t.split(/\s*—\s*/)[0].trim().split('(')[0].trim();
    return t.slice(0, 7) || '장부';
  }
  function accTitleOf(b) {
    const raw = String((b && b.h) || '').trim();
    const t = raw.replace(/\s*—\s*/g, ' · ').trim();
    const base = t.replace(/^[⓪①②③④⑤⑥⑦⑧⑨⑩]\s*/, '');
    const tag = accTagOf(b);
    if (tag && base.indexOf(tag + ' · ') === 0) return base.slice(tag.length + 3).trim();
    return t || raw;
  }
  function accSummaryOf(b) {
    const t = stripHtml(b.body || '').replace(/\s+/g, ' ').trim();
    if (!t) return '';
    let s = t.replace(/^[福影煞命財緣年方貴]\s*/, '');
    s = s.replace(/평균 기준선(\s+\d+)+\s*/g, '').replace(/\s+/g, ' ').trim();
    const m = s.match(/^([\s\S]{8,90}?[.!?。])(?:\s|$)/);
    if (m) return m[1].trim();
    if (s.length <= 72) return s;
    let cut = s.slice(0, 68);
    const sp = cut.lastIndexOf(' ');
    if (sp > 24) cut = cut.slice(0, sp);
    return cut.replace(/[,·\s]+$/, '') + '…';
  }
  function accEasyHTML(b) {
    if (b.easy && typeof b.easy === 'string') return b.easy;
    if (b.easy !== false && R.easyBoxFor) return R.easyBoxFor(b.body || '', { max: 4 });
    return '';
  }
  function accHTML(b, badgeHTML) {
    const tag = accTagOf(b);
    const title = accTitleOf(b);
    const sum = accSummaryOf(b);
    return `<div class="acc">
      <button type="button" class="acc-head" data-action="acc-toggle" aria-expanded="false">
        <span class="acc-main">
          <span class="acc-tag-row"><span class="acc-tag">${esc(tag)}</span>${badgeHTML || ''}</span>
          <span class="acc-title">${esc(title)}</span>
          ${sum ? `<span class="acc-sum">${esc(sum)}</span>` : ''}
        </span>
        <span class="acc-chev" aria-hidden="true">▾</span>
      </button>
      <div class="acc-body"><div class="blk-b">${b.body || ''}${accEasyHTML(b)}</div></div>
    </div>`;
  }
  // 펼치지 않고 늘 보이는 대표 블록(내 팔자 유형)
  function heroBlkHTML(b, badgeHTML) {
    return `<div class="blk blk-hero"><h3 class="blk-h">${esc(b.h)}${badgeHTML || ''}</h3><div class="blk-b">${b.body || ''}</div></div>`;
  }
  // 옛 이름 유지(내부 호출 호환)
  function blkHTML(b, badgeHTML) { return accHTML(b, badgeHTML); }

  function renderStory() {
    state.activeReadingId = 'story';
    let html = detailSticky({ title: '수덕할머니 그림자사주는 누구인가', sub: '칠갑산 자락에서 전해 내려오는 이야기', backLabel: '목록', backAction: 'story-back', seal: '德' });
    html += R.storyHTML();
    html += detailFoot('today');
    return html;
  }
  function storyBannerHTML(compact) {
    return `<button type="button" class="story-banner${compact ? ' compact' : ''}" data-action="open-story">
      <img class="story-banner-img" src="sudeok-avatar.jpg" alt="수덕할매">
      <span class="story-banner-main">
        <span class="story-banner-kicker">칠갑산 자락 · 1942년생 · 명리 쉰일곱 해</span>
        <span class="story-banner-title">수덕할머니 그림자사주는 누구인가</span>
        <span class="story-banner-sub">${compact ? '1942년 소녀 시절부터 쉰일곱 해 장부까지 — 할매 이야기' : '시외버스를 갈아타고 찾아오던 산골 할매의 이야기 — 눌러서 펼쳐 보기'}</span>
      </span>
      <span class="story-banner-arrow">→</span>
    </button>`;
  }

  // ---------- 소반 ----------
  function menuTeaser(id, ch) {
    try {
      if (id === 'today') { const r = R.today(ch); return r.teaser; }
      if (id === 'shadow') { const r = R.shadow(ch); return r.teaser; }
      if (id === 'lifetime') { const r = R.lifetime(ch); return r.teaser; }
      if (id === 'year') { const r = R.year(ch); return r.teaser; }
      if (id === 'money') { const r = R.money(ch); return r.teaser; }
      if (id === 'love') { const r = R.love(ch); return r.teaser; }
      if (id === 'match') return `상대를 고르면 두 사람의 팔자를 여섯 장부로 맞춰 본다. ${ch.years[2027].score >= 55 ? '올해·내년 사이에 붙는 인연인지도 본다.' : ''}`;
      if (id === 'business') { const r = R.business(ch); return r.teaser; }
      if (id === 'family') { const r = R.family(ch); return r.teaser; }
      if (id === 'daeun') { const r = R.daeun(ch); return r.teaser; }
      if (id === 'dream') return '뱀·돼지·죽은 사람… 꿈에 나온 것을 적으면 할매가 네 기운에 비춰 풀어 준다.';
      if (id === 'letters') { const ls = C.buildLetters(ch, new Date()); const un = ls.filter(l => !state.readLetters.includes(l.id)).length; return `오늘의 편지 · 절기 편지 · 생일 편지 — ${un ? '새 편지 ' + un + '통' : '모두 읽었다'}`; }
    } catch (e) { return ''; }
    return '';
  }

  function renderBoard() {
    const ch = activeChart(); const p = activePerson();
    if (isLife()) return renderBoardUnlocked(ch, p);
    return renderFirstSight(ch, p);
  }

  // ---------- 결제 전 첫 페이지 — 할매의 첫눈 (시네마틱 다크 4단 몰입 퍼널) ----------
  function renderFsStage(st, mode) {
    let html = `<div class="fs-chapter fs-${mode}">
      <div class="fs-mark"><span class="fs-han">${esc(st.mark)}</span><span class="fs-mark-t">${esc(st.title)}</span></div>`;
    if (mode === 'questions') {
      html += st.questions.map(q => `<p class="fs-q">${esc(q)}</p>`).join('');
    } else {
      html += `<div class="fs-lines">${st.lines.map((l, i) => `<p${i === st.lines.length - 1 ? ' class="fs-last"' : ''}>${esc(l)}</p>`).join('')}</div>`;
    }
    html += `</div>`;
    return html;
  }

  // ---------- 대표 장부 2장 — 가로 스와이프 카드 (딥 먹색 · 주홍 인장) ----------
  function repCardsHTML(dark) {
    return `<div class="rep-wrap${dark ? ' rep-dark' : ''}">
      <div class="rep-head"><span class="rep-cap">수덕할매의 대표 장부</span><span class="rep-cap-sub">옆으로 넘겨 보소</span></div>
      <div class="rep-scroll">
        <button type="button" class="rep-card rep-shadow" data-action="open-menu" data-id="shadow">
          <span class="rep-badge hot">HOT</span>
          <span class="rep-seal">煞</span>
          <span class="rep-title">발목 잡는 업살(業殺)</span>
          <span class="rep-sub">업살과 귀인 — 뼈 속까지 파 본 심층풀이</span>
          <span class="rep-line">지금 목덜미를 붙잡은 업살과 그걸 뒤집어 무기로 쓰는 법</span>
          <span class="rep-cta">장부 펼치기 →</span>
        </button>
        <button type="button" class="rep-card rep-year" data-action="open-menu" data-id="year">
          <span class="rep-badge new">NEW</span>
          <span class="rep-seal">年</span>
          <span class="rep-title">정미년 한 해의 파도</span>
          <span class="rep-sub">2027 정미년 — 들어오는 복 · 월별 흐름</span>
          <span class="rep-line">정미년에 어느 달에 잡고 어느 달에 조심할지</span>
          <span class="rep-cta">장부 펼치기 →</span>
        </button>
      </div>
    </div>`;
  }

  // 봉인 바로 아래 — 열면 펼쳐지는 장부 값어치 요약 (실측 분량)
  // 유료 8개 장부(평생 팔자·그림자·올해의 복·돈복·인연·궁합·장사·사업·10년 대운) 본문을
  // 샘플 5명 원국으로 실제 생성해 HTML 태그·공백을 빼고 세면 29,387~32,960자.
  // A4 한 장 1,500자 기준 → 19.6~22.0장. 그래서 "A4 약 20~22장 분량".
  const FS_VALUE_ITEMS = ['명줄에 새긴 원국', '발목 잡는 업살', '정미년 한 해의 파도', '토정비결', '재물 곳간', '붉은 실과 악연', '10년 대운', '장사와 사업', '자식복 · 가족운', '꿈풀이 · 편지함', '독대 질문 +5회', '오늘의 기척'];
  function fsValueHTML() {
    return `<div class="fs-value" aria-label="열면 펼쳐지는 장부 전체">
      <p class="fs-value-copy">돈 새는 구멍, 조심할 해, 내 옆에 둘 사람까지.<br>한 번만 열어 두면 평생 안 까먹게 싹 다 적어 놨어.</p>
      <div class="fs-value-badge">A4 약 20~22장 분량 · 평생 다시 열람</div>
      <ul class="fs-value-grid">${FS_VALUE_ITEMS.map(t => `<li>${esc(t)}</li>`).join('')}</ul>
    </div>`;
  }

  // ---------- 내 팔자 장부 PDF로 저장 (열린 본인 장부 전용 · 인쇄/PDF) ----------
  const PRINT_CHAPTERS = ['lifetime', 'shadow', 'year', 'money', 'love', 'business', 'daeun', 'family', 'today'];
  function pdfSaveBtnHTML() {
    if (!isLife()) return '';
    return `<button type="button" class="pdf-save-btn" data-action="print-pdf">📄 내 팔자 장부 PDF로 저장</button>`;
  }
  function printReportHTML(ch, p) {
    const s = ch.saju;
    const cols = [['년주', s.y], ['월주', s.m], ['일주', s.d], ['시주', s.h]];
    const name = personLabel(p);
    const today = new Date();
    const dateTxt = `${today.getFullYear()}년 ${today.getMonth() + 1}월 ${today.getDate()}일`;
    let html = `<div class="pr-bar"><span class="pr-bar-t">📄 내 팔자 장부 PDF로 저장</span><button type="button" class="pr-btn" data-action="print-go">🖨 인쇄 · PDF로 저장</button><button type="button" class="pr-btn ghost" data-action="print-close">닫기</button></div>
    <p class="pr-hint">인쇄 창에서 'PDF로 저장'을 고르면 폰에 평생 보관돼요!</p>
    <div class="pr-page">
      <div class="pr-cover">
        <div class="pr-brand">수덕할머니 그림자사주</div>
        <h1 class="pr-title">수덕할머니 그림자사주 · ${esc(name)}의 평생 팔자 장부</h1>
        <div class="pr-sub">${esc(fmtBirth(p))}</div>
        <table class="pr-saju"><tr><th></th>${cols.map(c => `<th>${c[0]}</th>`).join('')}</tr>
          <tr><th>천간</th>${cols.map(c => `<td>${c[1] ? esc(SD.STEMS[c[1].s]) : '--'}</td>`).join('')}</tr>
          <tr><th>지지</th>${cols.map(c => `<td>${c[1] ? esc(SD.BRANCHES[c[1].b]) : '--'}</td>`).join('')}</tr>
        </table>
        <div class="pr-meta">일주 ${esc(R.gz(s.d))} · ${esc(SD.ANIMALS[s.y.b])}띠 · ${esc(ch.prof.strength || '')}</div>
        <div class="pr-meta">${esc(name)} 1인 전용 평생 장부 · ${dateTxt} 펼침</div>
      </div>`;
    PRINT_CHAPTERS.forEach(id => {
      const m = MENUS.find(x => x.id === id); if (!m) return;
      let r = null; try { r = getReading(id, ch); } catch (e) { r = null; }
      if (!r) return;
      const openHere = !r.premiumKey || isUnlocked(r.premiumKey);
      const blocks = (r.blocks || []).filter(b => b.premium ? openHere : true);
      html += `<section class="pr-chapter"><h2 class="pr-h2">${esc(m.title)}</h2>`;
      if (r.lead) html += `<div class="pr-lead">${r.lead}</div>`;
      blocks.forEach(b => { html += `<div class="pr-blk"><h3>${esc(b.h || '')}</h3><div class="pr-body">${b.body || ''}</div></div>`; });
      if (r.rx) html += `<div class="pr-rx"><b>할매의 한 줄 처방</b> — ${esc(r.rx)}</div>`;
      html += `</section>`;
    });
    html += `<div class="pr-foot">© 미마인드 · sudeok.kr</div></div>`;
    return html;
  }
  function openPrintReport() {
    if (!isLife()) { toast('열린 장부에서만 PDF로 저장할 수 있소.'); return; }
    const ch = activeChart(), p = activePerson();
    if (!ch || !p) return;
    let box = $('#print-report');
    if (!box) { box = document.createElement('div'); box.id = 'print-report'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', '내 팔자 장부 인쇄 미리보기'); document.body.appendChild(box); }
    box.innerHTML = printReportHTML(ch, p);
    box.classList.add('show');
    document.documentElement.classList.add('pr-open');
    box.scrollTop = 0;
    toast('인쇄 창에서 \'PDF로 저장\'을 고르면 폰에 평생 보관돼요!');
    setTimeout(function () { try { window.print(); } catch (e) {} }, 450);
  }
  function closePrintReport() {
    const box = $('#print-report');
    if (box) { box.classList.remove('show'); box.innerHTML = ''; }
    document.documentElement.classList.remove('pr-open');
  }

  function renderFirstSight(ch, p) {
    const fs = R.firstSight(ch);
    let html = `<section id="first-sight" class="fs-cine">`;

    // 0. 초상 — 오벌 프레임 · 다크 비네팅
    html += `<div class="fs-portrait-wrap">
      <div class="fs-portrait"><img src="sudeok-main.jpg" alt="칠갑산 자락의 방에 앉아 있는 수덕할매"></div>
      <div class="fs-who">${esc(fs.hero.who)}</div>
    </div>`;

    // ① 魂 — 타고난 기운 & 강점
    html += renderFsStage(fs.stage1, 'lines');

    // ② 問 — 일상 질문 3연타
    html += renderFsStage(fs.stage2, 'questions');

    // ③ 德 — 칭찬
    html += renderFsStage(fs.stage3, 'lines');

    // ④ 급반전 — 클리프행어
    html += `<div class="fs-turn">
      <div class="fs-turn-line"></div>
      <p class="fs-turn-small">${esc(fs.turn.small)}</p>
      <p class="fs-turn-big">${esc(fs.turn.big)}</p>
      <p class="fs-turn-dim">${esc(fs.turn.dim1)}<br>${esc(fs.turn.dim2)}</p>
    </div>`;

    // ⑤ 봉인된 핵심 풀이 미리보기(블러 글라스 카드) + 단일 CTA
    const fsCtaLabel = fs.cta.label;
    html += `<div class="fs-lock">
      <div class="fs-seal" aria-label="봉인된 핵심 풀이 미리보기">
        <div class="fs-seal-head"><span class="fs-seal-ico" aria-hidden="true">🔒</span><span class="fs-seal-cap">봉인된 핵심 풀이 미리보기</span><span class="fs-seal-tag" aria-hidden="true">封</span></div>
        <div class="fs-seal-body">
          <div class="fs-seal-lines" aria-hidden="true">${fs.lockItems.map(it => `<p>${esc(it.sub)}</p>`).join('')}</div>
          <div class="fs-seal-fade" aria-hidden="true"></div>
        </div>
        <div class="fs-seal-foot">봉인을 풀면 장부 뒷장이 그대로 펼쳐진다</div>
      </div>
      <ul class="fs-lock-list">${fs.lockItems.map(it => `<li class="fs-lock-item"><span class="fs-lock-ico">🔒</span><span class="fs-lock-main"><span class="fs-lock-h">${esc(it.h)}</span></span></li>`).join('')}</ul>
      ${fsValueHTML()}
      <div class="fs-price-anchor">
        <span class="fs-price-orig">정가 ${won(LIFE_ORIG_PRICE)}</span>
        <span class="fs-price-pct">${LIFE_OPEN_PCT}% 오픈 특가</span>
        <span class="fs-price-now">${won(LIFE_PRICE)}</span>
      </div>
      <button type="button" class="btn-more fs-cta-btn" data-action="open-paywall" data-item="life">${esc(fsCtaLabel)}</button>
      <p class="fs-cta-sub">${esc(fs.cta.sub)}</p>
    </div>`;

    // ⑥ 다녀간 손님들 후기 — 15,900원 결제 버튼 바로 아래 컴팩트 미리보기 (실제 후기만)
    html += compactReviewsHTML();

    // 공짜로 먼저 볼 것 — 조용히
    html += `<div class="fs-free">
      <span class="fs-free-cap">아직 못 믿겠으면 — 공짜로 먼저 봐라</span>
      <div class="fs-free-row">
        <button type="button" data-action="open-menu" data-id="today">오늘의 기척</button>
        <button type="button" data-action="open-menu" data-id="family">자식·가족운</button>
        <button type="button" data-action="open-menu" data-id="dream">꿈풀이</button>
        <button type="button" data-action="open-menu" data-id="letters">편지함</button>
      </div>
      <button type="button" class="ev-banner ev-banner-dark" data-action="open-event">
        <span class="ev-badge">무료</span>
        <span class="ev-main">
          <span class="ev-title">친구와 나는 전생에 어떤 관계였을까?</span>
          <span class="ev-sub">두 사람 생년월일로 펴 보는 전생 인연 · 단톡방 공유용</span>
        </span>
        <span class="ev-arrow">→</span>
      </button>
    </div>`;

    html += `</section>`;

    // 대표 장부 2장 — 가로 스와이프 (딜 블랙 · 딜 와인)
    html += repCardsHTML(true);

    // 맨 아래 조용히 — 컴플레인 방지 고지 원문
    html += `<p class="fs-notice fs-notice-tail"><span class="notice-title">안내 — </span>${esc(NOTICE)}</p>`;
    // 사업자 정보 · 약관 푸터 (다크)
    html += footerHTML(true);
    return html;
  }

  // ---------- 상단 고정 가로 탭 · 장부 갈래 ----------
  function ledgerTabsHTML(active) {
    return `<nav class="ledger-tabs" id="ledger-tabs" aria-label="그림자사주 장부 갈래">
      <div class="ledger-tabs-track">
        ${LEDGER_TABS.map(t => `<button type="button" class="ltab${t.id === active ? ' on' : ''}" data-action="open-menu" data-id="${t.id}" aria-current="${t.id === active ? 'true' : 'false'}">
          <span class="ltab-han" aria-hidden="true">${t.han}</span><span class="ltab-label">${esc(t.label)}</span>
        </button>`).join('')}
      </div>
    </nav>`;
  }
  function ledgerHeadHTML(t) {
    return `<div class="ledger-head">
      <span class="ledger-seal" aria-hidden="true">${t.han}</span>
      <div class="ledger-head-main">
        <div class="ledger-kicker">그림자사주 장부 · ${t.han}</div>
        <h1 class="ledger-title">${esc(t.title)}</h1>
        <div class="ledger-sub">${esc(t.sub || '')}</div>
      </div>
    </div>`;
  }
  // 方 개운 — 부족한 기운 채우는 비결 + 센 살을 복으로 돌리는 법 (원국 장부의 개운 블록과 같은 계산)
  function gaewoonReading(ch) {
    const gw = R.gaewoon(ch);
    const blocks = [
      { h: '부족한 기운 채우는 비결 — 생활 개운법', body: gw.elHtml, accTag: '채울 기운', easy: false },
      { h: '센 살 이겨내는 팁 — 복으로 돌려 쓰는 법', body: gw.salHtml, accTag: '센 살', easy: false }
    ];
    const lineTxt = stripHtml(gw.line || '');
    return {
      title: '액운 막는 개운법',
      sub: '부족한 기운 채우는 비결 · 살을 복으로 돌리는 법',
      lead: `액운은 막아서 이기는 게 아니라 <b>돌려 세우는</b> 것이여. 네게 모자란 <b>${esc(gw.primary)}</b> 기운을 채우고, 기둥에 붙은 센 살을 복으로 돌려 쓰는 법을 적어 놨다.`,
      blocks,
      rx: lineTxt,
      summary: `[수덕할머니 그림자사주 · 개운법] ${lineTxt}`
    };
  }
  function matchBridgeHTML() {
    return `<button type="button" class="ledger-bridge" data-action="open-menu" data-id="match">
      <span class="ledger-bridge-seal">緣</span>
      <span class="ledger-bridge-main">
        <span class="ledger-bridge-k">붉은 실 끝 · 두 팔자 궁합</span>
        <span class="ledger-bridge-t">그 사람과 붉은 실이 닿았는가</span>
        <span class="ledger-bridge-s">상대의 생년월일시를 일러 주면 여섯 장부로 맞춰 본다</span>
      </span>
      <span class="ledger-bridge-arrow" aria-hidden="true">→</span>
    </button>`;
  }
  function ledgerHTML(tabId, ch, p) {
    const t = LEDGER_TAB_BY_ID[tabId];
    if (!t) return '';
    let html = ledgerHeadHTML(t);
    if (tabId === 'gaewoon') {
      const gr = gaewoonReading(ch);
      state.lastSummary = gr.summary || '';
      html += readingBodyHTML('gaewoon', gr, ch, { inLedger: true });
      return html;
    }
    const r = getReading(tabId, ch);
    if (!r) return html;
    state.lastSummary = r.summary || '';
    state.activeReadingId = tabId;
    html += readingBodyHTML(tabId, r, ch, { inLedger: true });
    if (tabId === 'love') html += matchBridgeHTML();
    return html;
  }
  function ledgerMoreHTML(ch, p) {
    let html = storyBannerHTML(false);
    html += `<div class="sec-title">그 밖의 장부</div>
      <div class="more-cap">他 · 수덕할매의 나머지 갈래</div>
      <div class="menu-list">`;
    ['business', 'daeun', 'family', 'dream', 'letters'].forEach(id => {
      const m = MENU_BY_ID[id]; if (!m) return;
      let statusCls = 'free', statusTxt = '무료';
      if (m.key) {
        if (isUnlocked(m.key)) { statusCls = 'open'; statusTxt = '열림'; }
        else { statusCls = 'lock'; statusTxt = '잠금'; }
      }
      const teaser = esc(menuTeaser(id, ch));
      html += `<button type="button" class="menu-card" data-action="open-menu" data-id="${id}">
        <span class="menu-seal">${m.seal}</span>
        <span class="menu-main">
          <span class="menu-title">${esc(m.title)}</span>
          <span class="menu-teaser">${teaser}</span>
        </span>
        <span class="menu-status ${statusCls}">${statusTxt}</span>
      </button>`;
    });
    html += `</div>`;
    // 다녀간 손님들 후기 — 전체 후기 화면 열기
    const rsum = reviewsSummary();
    html += `<div class="sec-title">다녀간 손님들 후기</div>
      <button type="button" class="rev-entry" data-action="open-reviews">
        <span class="rev-entry-seal">評</span>
        <span class="rev-entry-main">
          <span class="rev-entry-title">다녀간 손님들 후기${rsum.count ? `<span class="rev-entry-count">★ ${rsum.avgText} · 총 ${rsum.count}개</span>` : ''}</span>
          <span class="rev-entry-sub">${rsum.count && rsum.latest ? esc(rsum.latest.nickname + ' — ' + String(rsum.latest.body).replace(/\s+/g, ' ').slice(0, 46)) : '아직 남겨진 후기가 없소. 첫 손님이 되어 주시겠소?'}</span>
        </span>
        <span class="rev-entry-arrow" aria-hidden="true">→</span>
      </button>`;
    // 이벤트 풀이 — 무료 바이럴
    html += `<div class="sec-title">이벤트 풀이 <span class="ev-free-tag">무료</span></div>
      <button type="button" class="event-card" data-action="open-event">
        <span class="event-seal">緣</span>
        <span class="event-main">
          <span class="event-title">친구와 나는 전생에 어떤 관계였을까?</span>
          <span class="event-sub">두 사람 생년월일로 펴 보는 전생 인연 · 무료 · 단톡방 공유용!</span>
        </span>
        <span class="event-badge">무료</span>
      </button>`;
    html += `<p class="ledger-foot-note">궁금한 장부는 위쪽 가로 탭을 좌우로 넘겨 보소.</p>`;
    return html;
  }

  // ---------- 결제 후 장부 — 상단 고정 가로 탭 + 접이식 아코디언 ----------
  function renderBoardUnlocked(ch, p) {
    const tab = LEDGER_TAB_IDS.includes(state.ledgerTab) ? state.ledgerTab : 'today';
    let html = `<div class="unlocked-banner">✦ 장부가 활짝 열려 있소 — 이제 뒷장까지 다 볼 수 있다.</div>`;
    html += pdfSaveBtnHTML();
    html += ledgerTabsHTML(tab);
    html += `<section class="ledger-body" id="ledger-body">`;
    if (tab === 'more') html += ledgerMoreHTML(ch, p);
    else html += ledgerHTML(tab, ch, p);
    html += `</section>`;
    html += `<p class="notice"><span class="notice-title">안내 — </span>${esc(NOTICE)}</p>`;
    html += footerHTML(false);
    return html;
  }

  function lockZone(key, ctx, ch, menuId) {
    ch = ch || activeChart();
    // 블러 미리보기 — 실제 프리미엄 본문 일부를 잘라 쓴다
    let peekText = '';
    try {
      let src = '';
      if (ctx === 'board') {
        const lt = R.lifetime(ch);
        src = lt.blocks.filter(b => b.premium).map(b => stripHtml(b.body)).join(' ');
      } else if (key === 'match') {
        const mr = R.match(ch, state.match.chartB, state.match.relUsed || state.match.rel || 'love');
        src = mr.blocks.filter(b => b.premium).map(b => stripHtml(b.body)).join(' ');
      } else {
        const r = getReading(menuId || (key === 'life' ? 'lifetime' : key), ch);
        src = r.blocks.filter(b => b.premium).map(b => stripHtml(b.body)).join(' ');
      }
      peekText = src.slice(0, 700);
    } catch (e) { peekText = ''; }
    const items = ctx === 'shadow' ? LOCK_ITEMS.shadow : (LOCK_ITEMS[key === 'life' ? (ctx === 'board' ? 'life' : 'life_one') : key] || LOCK_ITEMS.life);
    return `<div class="locked-zone">
      <div class="locked-peek" aria-hidden="true">${esc(peekText)}</div>
      <div class="lock-card">
        <div class="lock-seal">封</div>
        <div class="lock-title">여기서부터는 할매의 장부 뒷장</div>
        <ul class="lock-list">${items.map(x => `<li>${esc(x)}</li>`).join('')}</ul>
        <button type="button" class="btn-more" data-action="open-paywall" data-item="life">본인 1인 평생 장부 열기 · ${won(LIFE_PRICE)}</button>
        <div class="lock-price">결제한 본인 1인 전용 — 딱 한 번 결제로 전부 열립니다</div>
        <div class="lock-sub">명줄에 새긴 원국 · 재물 곳간 · 붉은 실 · 장사와 사업 · 궁합 · 10년 대운 · 정미년 · 무료 독대 질문권 5개 추가</div>
      </div>
    </div>`;
  }

  function getReading(menuId, ch) {
    switch (menuId) {
      case 'today': return R.today(ch);
      case 'shadow': return R.shadow(ch);
      case 'lifetime': return R.lifetime(ch);
      case 'year': return R.year(ch);
      case 'money': return R.money(ch);
      case 'love': return R.love(ch);
      case 'business': return R.business(ch);
      case 'family': return R.family(ch);
      case 'daeun': return R.daeun(ch);
      case 'match': return R.match(ch, state.match.chartB, state.match.relUsed || state.match.rel || 'love');
      case 'gaewoon': return gaewoonReading(ch);
      default: return null;
    }
  }
  const ASK_BY_MENU = {
    today: '오늘 조심할 기척이 뭐여?', shadow: '내 앞길을 붙잡은 업살이 뭐여?', lifetime: '내 원국에서 제일 조심할 점이 뭐여?', year: '정미년에 조심할 달이 언제여?',
    money: '내 곳간은 왜 자꾸 새는 겨?', love: '내 붉은 실은 언제 들어와?', match: '지금 대운에 뭘 해야 하나?',
    business: '사업해도 돼?', family: '자식 걱정', daeun: '지금 대운에 뭘 해야 하나?', gaewoon: '내게 필요한 개운법이 뭐여?'
  };

  // ---------- 풀이 본문 (장부 탭 · 단독 풀이 화면 공용) ----------
  function readingBodyHTML(menuId, r, ch, opts) {
    opts = opts || {};
    let html = `<div class="lead">${r.lead}</div>`;

    if (menuId === 'lifetime') {
      // 「내 팔자 유형」 — 명줄에 새긴 원국 맨 상단에 늘 펼쳐 두는 대표 카드
      const personaB = r.blocks.find(b => b.isPersona);
      if (personaB) html += heroBlkHTML(personaB, '<span class="open-badge">평생 장부</span>');
      // 그 아래에 첫눈 진단을 다시 — 무료 후크
      const fs = R.firstSightRecap(ch);
      let fsHtml = `<div class="sec-title">할매가 첫눈에 본 기운 — 귀인과 살 · 타고난 복</div>`;
      fs.blocks.filter(b => !b.isPersona).forEach(b => { fsHtml += accHTML(b); });
      html += fsHtml + `<div class="sec-title">명줄에 새긴 원국 — 장부 본문</div>`;
    }

    // 무료 블록 (명줄에 새긴 원국은 「내 팔자 유형」을 맨 위에 따로 세웠으니 건너뛴다)
    r.blocks.filter(b => !b.premium && !(menuId === 'lifetime' && b.isPersona)).forEach(b => { html += accHTML(b); });
    // 프리미엄 블록
    const prem = r.blocks.filter(b => b.premium);
    if (prem.length) {
      const key = r.premiumKey;
      const unlocked = !key || isUnlocked(key);
      if (unlocked) {
        if (!opts.inLedger) html += `<div class="unlocked-banner">✦ 장부 뒷장이 열려 있소 — 끝까지 읽어 봐라.</div>`;
        prem.forEach(b => { html += accHTML(b, '<span class="open-badge">열린 장부</span>'); });
      } else {
        html += lockZone(key, menuId === 'shadow' ? 'shadow' : 'menu', ch, menuId);
      }
    }

    // 처방 한 줄
    if (r.rx) html += `<div class="card" style="margin-top:16px"><div class="sec-title" style="margin-top:0">할매의 한 줄 처방</div><p class="rxline" style="margin-top:0">${esc(r.rx)}</p></div>`;

    // 하단 버튼
    html += `<div style="display:flex;gap:8px;margin-top:12px">
      <button type="button" class="btn-ghost" data-action="show-summary">요약 보기</button>
      <button type="button" class="btn-ghost btn-wood" data-action="ask-chat" data-q="${esc(ASK_BY_MENU[menuId] || '내 팔자 어때?')}">할매한테 더 묻기</button>
    </div>`;
    return html;
  }
  function renderReading(menuId) {
    const ch = activeChart();
    if (menuId === 'match' && !state.match.chartB) return renderMatchForm();
    const r = getReading(menuId, ch);
    if (!r) return renderBoard();
    state.lastSummary = r.summary || '';
    const key = r.premiumKey;
    const unlocked = !key || isUnlocked(key);
    const icon = (MENUS.find(m => m.id === menuId) || {}).seal || '';
    state.activeReadingId = menuId;
    let html = detailSticky({ title: r.title, sub: r.sub || '', backLabel: '목록', backAction: 'rd-back', seal: icon });
    html += readingBodyHTML(menuId, r, ch, {});
    if (menuId === 'match') html += `<button type="button" class="btn-ghost" style="margin-top:8px" data-action="open-match-form">다른 상대와 궁합 보기</button>`;
    if (menuId === 'lifetime' && !unlocked) html += `<p class="muted" style="font-size:11.5px;text-align:center;margin-top:12px">이 장부는 참고와 오락을 위한 전통 명리학 풀이입니다.</p>`;
    html += detailFoot(menuId);
    return html;
  }

  // ---------- 궁합 입력 ----------
  function renderMatchForm() {
    const ch = activeChart();
    const others = state.people.filter(p => p.id !== state.activeId);
    const m = state.match;
    if (!m.pick) m.pick = others.length ? others[0].id : 'new';
    const dMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(m.newDate || '');
    const dp = (m.newY || m.newM || m.newD)
      ? { y: m.newY || '', m: m.newM || '', d: m.newD || '' }
      : (dMatch ? { y: dMatch[1], m: +dMatch[2], d: +dMatch[3] } : { y: '', m: '', d: '' });
    state.activeReadingId = 'match';
    let html = detailSticky({ title: '붉은 실 끝의 두 팔자', sub: '상대의 생년월일시를 일러 주면 여섯 장부로 맞춰 본다', backLabel: '목록', backAction: 'rd-back', seal: '緣' });
    html += `<div class="card">
      <div class="field">
        <div class="field-label">상대 고르기 <small>장부에 적힌 사람이거나 새로 입력</small></div>
        <div class="pick-person">
          ${others.map(p => `<button type="button" data-action="match-pick" data-id="${p.id}" class="${m.pick === p.id ? 'on' : ''}">${esc(personLabel(p))} (${esc(p.relation)})</button>`).join('')}
          <button type="button" data-action="match-pick" data-id="new" class="${m.pick === 'new' ? 'on' : ''}">＋ 새로 입력</button>
        </div>
      </div>`;
    if (m.pick === 'new') {
      html += `<div class="field"><div class="field-label">상대 이름 <small>안 써도 된다</small></div>
          <input class="inp" id="mf-name" type="text" maxlength="12" placeholder="이름 또는 별칭 (선택)" value="${esc(m.newName || '')}"></div>
        <div class="row2">
          <div class="field"><div class="field-label">성별</div>
            <div class="seg" id="mf-gender">
              <button type="button" data-action="mf-set" data-field="gender" data-val="F" class="${m.newGender === 'M' ? '' : 'on'}">여자</button>
              <button type="button" data-action="mf-set" data-field="gender" data-val="M" class="${m.newGender === 'M' ? 'on' : ''}">남자</button>
            </div></div>
          <div class="field"><div class="field-label">달력</div>
            <div class="seg three" id="mf-cal">
              <button type="button" data-action="mf-set" data-field="cal" data-val="solar" class="${(m.newCal || 'solar') === 'solar' ? 'on' : ''}">양력</button>
              <button type="button" data-action="mf-set" data-field="cal" data-val="lunar" class="${m.newCal === 'lunar' ? 'on' : ''}">음력</button>
              <button type="button" data-action="mf-set" data-field="cal" data-val="leap" class="${m.newCal === 'leap' ? 'on' : ''}">윤달</button>
            </div></div>
        </div>
        <div class="field"><div class="field-label">생년월일 <small>연도는 숫자로, 월·일은 눌러서</small></div>${dateFieldHTML('mf', dp.y, dp.m, dp.d, m.newCal || 'solar')}</div>
        ${timeFieldHTML('mf', (typeof m.newTime === 'number' ? m.newTime : (m.newClock || '')), '상대 태어난 시')}`;
    }
    html += `<div class="field">
        <div class="field-label">어떤 사이인가</div>
        <div class="match-rel" id="mf-rel">
          ${[['love', '연인 · 부부'], ['friend', '친구 · 동료'], ['partner', '동업자'], ['family', '가족 · 부모자식']].map(([v, t]) => `<button type="button" data-action="match-rel" data-v="${v}" class="${m.rel === v ? 'on' : ''}">${t}</button>`).join('')}
        </div>
      </div>
      <button type="button" class="btn-primary" data-action="match-go">할매한테 두 팔자 맞춰 보기</button>
    </div>
    <p class="muted" style="font-size:12px">궁합은 두 사람의 원국(일간·일지·오행·십성·신살)을 실제로 맞춰 본 풀이입니다. 앞 세 장부는 공짜, 뒤 네 장부(충돌·돈·말다툼·처방)는 장부를 열면 보인다.</p>`;
    html += detailFoot('match');
    return html;
  }
  // ---------- 태어난 시 — 십이지시(12지지) 시간대 선택 · 기본 만세력(고른 시진 그대로) ----------
  // 예전 저장값(clock 'HH:MM')은 시주를 계산해 오던 그 경계(23~01·01~03 …) 그대로 지지로 옮겨 준다.
  function branchOfClock(clock) {
    if (!clock || !/^\d{1,2}:\d{2}$/.test(clock)) return -1;
    const q = clock.split(':'); const hv = +q[0], mm = +q[1];
    if (!(hv >= 0 && hv <= 23 && mm >= 0 && mm <= 59)) return -1;
    return Math.floor((((hv * 60) + mm + 60) % 1440) / 120);
  }
  function timeFieldHTML(prefix, val, label) {
    let sel = -1;
    if (typeof val === 'number') sel = val;
    else if (typeof val === 'string' && val) sel = branchOfClock(val);
    if (!(sel >= 0 && sel <= 11)) sel = -1;
    let opts = '';
    for (let i = 0; i < 12; i++) {
      const p = SD.HOUR_LABELS[i].split(' ');
      opts += `<button type="button" class="time-opt${sel === i ? ' on' : ''}" data-action="time-pick" data-prefix="${prefix}" data-val="${i}" role="radio" aria-checked="${sel === i ? 'true' : 'false'}"><span class="to-name">${esc(p[0])}</span> <span class="to-range">${esc(p[1] || '')}</span></button>`;
    }
    opts += `<button type="button" class="time-opt none${sel === -1 ? ' on' : ''}" data-action="time-pick" data-prefix="${prefix}" data-val="-1" role="radio" aria-checked="${sel === -1 ? 'true' : 'false'}"><span class="to-name">태어난 시 모름</span></button>`;
    return `<div class="field time-field">
      <div class="field-label">${label || '태어난 시'} <small>태어난 시간대를 누르면 된다 · 모르면 그대로</small></div>
      <input type="hidden" id="${prefix}-time" value="${sel}">
      <div class="time-grid" role="radiogroup" aria-label="${label || '태어난 시'}(십이지시)">${opts}</div>
    </div>`;
  }
  function readTimeFields(prefix) {
    const el = $('#' + prefix + '-time');
    const v = el ? Number(el.value) : -1;
    if (!(v >= 0 && v <= 11)) return { time: -1, clock: '' };
    return { time: v, clock: '' };
  }

  // ============================================================
  // 이벤트 풀이 — 「친구와 나는 전생에 어떤 관계였을까?」 (무료)
  // ============================================================
  function evDefaultSlot(pickId) {
    if (pickId) return { pickId: pickId };
    return { pickId: 'new', name: '', gender: 'F', cal: 'solar', y: '', m: '', d: '' };
  }
  function ensureEv() {
    if (!state.ev) state.ev = { a: null, b: null, result: null };
    if (!state.ev.a) state.ev.a = evDefaultSlot(state.activeId || null);
    if (!state.ev.b) state.ev.b = evDefaultSlot(null);
    return state.ev;
  }
  function openEvent() {
    closeSheet();
    ensureEv();
    state.ev.result = null;
    state.tab = 'fu';
    state.fu = { view: 'event' };
    state.activeReadingId = 'event';
    state.scrollTop = true;
    render();
    window.scrollTo(0, 0);
  }
  function evSaveDraft() {
    const ev = state.ev; if (!ev) return;
    ['a', 'b'].forEach(sl => {
      const cur = ev[sl]; if (!cur || (cur.pickId && cur.pickId !== 'new')) return;
      const n = $('#ev-' + sl + '-name'); if (n) cur.name = n.value;
      if ($('#ev-' + sl + '-year')) { const raw = readRawDate('ev-' + sl); cur.y = raw.y; cur.m = raw.m; cur.d = raw.d; }
    });
  }
  function evPick(slot, id) {
    evSaveDraft();
    const cur = state.ev[slot];
    cur.pickId = id;
    if (id === 'new' && cur.y === undefined) { cur.name = cur.name || ''; cur.gender = cur.gender || 'F'; cur.cal = cur.cal || 'solar'; }
    renderView();
  }
  function evSet(slot, field, val) {
    evSaveDraft();
    const cur = state.ev[slot];
    cur[field] = val;
    if (field === 'cal') refreshDaySelect('ev-' + slot, val);
    renderView();
  }
  function renderEvent() {
    ensureEv();
    state.activeReadingId = 'event';
    let html = detailSticky({ title: '친구와 나는 전생에 어떤 관계였을까?', sub: '두 사람 생년월일로 펴 보는 전생 인연 · 무료', backLabel: '목록', backAction: 'rd-back', seal: '緣' });
    if (state.ev.result) html += renderPastLifeResult(state.ev.result);
    else html += renderEventForm();
    html += detailFoot('event');
    return html;
  }
  function renderEventForm() {
    const ev = ensureEv();
    const people = state.people || [];
    const slotHTML = (slot, label) => {
      const cur = ev[slot];
      const chips = people.map(p => `<button type="button" class="${cur.pickId === p.id ? 'on' : ''}" data-action="ev-pick" data-slot="${slot}" data-id="${p.id}">${esc(personLabel(p))} <small>${p.y}.${pad2(p.m)}.${pad2(p.d)}</small></button>`).join('');
      let body = '';
      const picked = cur.pickId && cur.pickId !== 'new' ? people.find(x => x.id === cur.pickId) : null;
      if (picked) {
        const pc = getChartById(picked.id);
        body = `<div class="ev-picked"><span class="ledger-id">${esc(personLabel(picked).slice(0, 1))}</span><div><b>${esc(personLabel(picked))}</b> · ${esc(fmtBirth(picked))}<br><span class="muted">${esc(R.gz(pc.saju.d))}일주 · ${SD.ANIMALS[pc.saju.y.b]}띠</span></div></div>`;
      }
      if (!picked) {
        body = `<div class="field"><div class="field-label">이름 <small>안 써도 된다</small></div>
            <input class="inp" id="ev-${slot}-name" type="text" maxlength="12" placeholder="이름 또는 별칭 (선택)" value="${esc(cur.name || '')}"></div>
          <div class="row2">
            <div class="field"><div class="field-label">성별</div>
              <div class="seg" id="ev-${slot}-gender">
                <button type="button" data-action="ev-set" data-slot="${slot}" data-field="gender" data-val="F" class="${cur.gender !== 'M' ? 'on' : ''}">여자</button>
                <button type="button" data-action="ev-set" data-slot="${slot}" data-field="gender" data-val="M" class="${cur.gender === 'M' ? 'on' : ''}">남자</button>
              </div></div>
            <div class="field"><div class="field-label">달력</div>
              <div class="seg three" id="ev-${slot}-cal">
                <button type="button" data-action="ev-set" data-slot="${slot}" data-field="cal" data-val="solar" class="${(cur.cal || 'solar') === 'solar' ? 'on' : ''}">양력</button>
                <button type="button" data-action="ev-set" data-slot="${slot}" data-field="cal" data-val="lunar" class="${cur.cal === 'lunar' ? 'on' : ''}">음력</button>
                <button type="button" data-action="ev-set" data-slot="${slot}" data-field="cal" data-val="leap" class="${cur.cal === 'leap' ? 'on' : ''}">윤달</button>
              </div></div>
          </div>
          <div class="field"><div class="field-label">생년월일 <small>연도는 숫자로, 월·일은 눌러서</small></div>${dateFieldHTML('ev-' + slot, cur.y, cur.m, cur.d, cur.cal || 'solar')}</div>`;
      }
      return `<div class="card ev-slot">
        <div class="ev-slot-head"><span class="ev-slot-no">${label}</span></div>
        <div class="pick-person">${chips}<button type="button" class="${cur.pickId === 'new' ? 'on' : ''}" data-action="ev-pick" data-slot="${slot}" data-id="new">＋ 직접 입력</button></div>
        ${body}
      </div>`;
    };
    return `<div class="lead">어허, 돈은 안 받는다. 두 사람 이름이랑 생년월일만 일러 봐 — 할매가 전생 장부에서 두 사람이 어떤 사이였는지 한 장 펴 줄 테니.</div>
      ${slotHTML('a', '첫째 사람 · 나')}
      ${slotHTML('b', '둘째 사람 · 친구')}
      <button type="button" class="btn-primary" data-action="ev-go">할매한테 전생 펴 보기</button>
      <p class="muted" style="font-size:12px;margin-top:8px">두 사람의 일간·일지·오행·합충·귀인 자리를 실제로 맞춰 보는 무료 이벤트 풀이여. 같은 두 사람이면 언제 봐도 같은 전생이 나온다.</p>`;
  }
  function renderPastLifeResult(r) {
    return `<article class="pl-card" id="pl-card">
      <div class="pl-frame">
        <div class="pl-top"><span class="pl-kicker">전생 인연 카드 · 前世 因緣</span><span class="pl-seal">${esc(r.seal)}</span></div>
        <div class="pl-han">${esc(r.han)}</div>
        <div class="pl-title">${esc(r.title)}</div>
        <div class="pl-who"><b>${esc(r.aName)}</b><span>×</span><b>${esc(r.bName)}</b></div>
        <p class="pl-one">${r.one}</p>
        <div class="pl-scene"><div class="pl-cap">전생의 한 장면</div>${r.scene.map(p => `<p>${p}</p>`).join('')}</div>
        <div class="pl-now">
          <div class="pl-now-row good"><div class="pl-now-cap">이승에서 잘 맞는 점</div><p>${r.good}</p></div>
          <div class="pl-now-row warn"><div class="pl-now-cap">이승에서 조심할 점</div><p>${r.warn}</p></div>
        </div>
        <div class="pl-basis"><b>할매가 본 근거</b>${r.basis.map(x => `<span>${x}</span>`).join('')}</div>
        <div class="pl-foot">수덕할머니 그림자사주 · 칠갑산 자락 · 쉰일곱 해 장부${r.friendScore != null ? ` · 이승 인연 ${r.friendScore}점` : ''}</div>
      </div>
    </article>
    <div class="pl-actions">
      <button type="button" class="btn-ghost btn-wood" data-action="pl-share">📤 친구에게 바로 공유하기</button>
      <button type="button" class="btn-ghost" data-action="ev-again">다른 친구와 보기</button>
    </div>
    <p class="muted" style="font-size:11.5px;text-align:center;margin-top:10px">전생 이야기는 전통 명리학의 일간·일지·오행·합충 조합을 바탕으로 한 재미용 풀이입니다.</p>`;
  }
  function evGo() {
    evSaveDraft();
    const ev = state.ev;
    if (!ev) return;
    const resolve = (slot) => {
      const cur = ev[slot];
      const people = state.people || [];
      if (cur.pickId && cur.pickId !== 'new' && people.find(x => x.id === cur.pickId)) return { chart: getChartById(cur.pickId) };
      const cal = cur.cal || 'solar';
      const v = readDateFields('ev-' + slot, cal);
      if (!v.ok) return { err: v.msg };
      const nm = (cur.name || '').trim().slice(0, 12);
      const person = { id: 'ev_' + slot, name: nm, label: nm || (slot === 'a' ? '나' : '친구'), relation: slot === 'a' ? '나' : '지인', gender: cur.gender || 'F', cal: cal, y: v.dt.y, m: v.dt.m, d: v.dt.d, time: -1 };
      return { chart: SD.analyze(person) };
    };
    const ra = resolve('a'), rb = resolve('b');
    if (ra.err || rb.err) { toast(ra.err || rb.err); return; }
    if (!ra.chart || !rb.chart) { toast('두 사람 생년월일을 다 채워 봐라.'); return; }
    const ka = [ra.chart.saju.solar.y, ra.chart.saju.solar.m, ra.chart.saju.solar.d, ra.chart.saju.gender].join('-');
    const kb = [rb.chart.saju.solar.y, rb.chart.saju.solar.m, rb.chart.saju.solar.d, rb.chart.saju.gender].join('-');
    if (ka === kb) { toast('한 사람만 두 번 넣으면 어떡하노. 다른 사람 생년월일을 넣어 봐라.'); return; }
    state.ev.result = R.pastLife(ra.chart, rb.chart);
    state.scrollTop = true;
    render();
    window.scrollTo(0, 0);
  }

  // ---------- 편지함 ----------
  function renderLetters() {
    const ch = activeChart();
    const letters = C.buildLetters(ch, new Date());
    const unread = letters.filter(l => !state.readLetters.includes(l.id)).length;
    state.activeReadingId = 'letters';
    let html = detailSticky({ title: '할매의 편지함', sub: `오늘 · 절기 · 생일 · 대운 — 할매가 네게 남긴 쪽지 ${unread ? '· 새 편지 ' + unread + '통' : ''}`, backLabel: '목록', backAction: 'rd-back', seal: '信' });
    letters.forEach(l => {
      const un = !state.readLetters.includes(l.id);
      const stampCls = l.kind === 'term' ? 'term' : l.kind === 'birth' ? 'birth' : l.kind === 'warn' ? 'warn' : '';
      html += `<button type="button" class="letter-item" data-action="open-letter" data-id="${esc(l.id)}">
        <span class="letter-stamp ${stampCls}">${esc(l.stamp || '信')}</span>
        <span class="letter-main">
          <span class="letter-kind">${esc(l.kindLabel)}</span>
          <span class="letter-title">${esc(l.title)}</span>
          <span class="letter-teaser">${esc(l.teaser)}</span>
          <span class="letter-date">${esc(l.dateLabel)}</span>
        </span>
        ${un ? '<span class="letter-new">새 편지</span>' : ''}
      </button>`;
    });
    html += `<div class="card" style="margin-top:14px">
      <div class="sec-title" style="margin-top:0">편지 알림 설정</div>
      ${[['daily', '매일 아침 — 오늘의 편지'], ['term', '절기마다 — 절기 편지'], ['birth', '생일달 — 생일 편지'], ['warn', '조심할 해 — 경고 편지']].map(([k, t]) => `
        <div class="toggle-row"><span>${t}</span><button type="button" class="sw ${state.letterSettings[k] ? 'on' : ''}" data-action="toggle-letter" data-k="${k}" aria-label="${t} 알림"></button></div>`).join('')}
      <p class="muted" style="font-size:11.5px;margin-top:8px">받고 싶은 편지 종류를 골라 둘 수 있다. 지금은 편지함에서 받은 편지를 모아 보여 준다.</p>
    </div>`;
    html += detailFoot('letters');
    return html;
  }
  function renderLetter(id) {
    const ch = activeChart();
    const letters = C.buildLetters(ch, new Date());
    const l = letters.find(x => x.id === id);
    if (!l) return renderLetters();
    if (!state.readLetters.includes(id)) { state.readLetters.push(id); store.setJSON('ksd.letters.read', state.readLetters); }
    const stampCls = l.kind === 'term' ? 'term' : l.kind === 'birth' ? 'birth' : l.kind === 'warn' ? 'warn' : '';
    state.activeReadingId = 'letters';
    let html = detailSticky({ title: l.title, sub: `${l.kindLabel} · ${l.dateLabel}`, backLabel: '편지함', backAction: 'letters-back', seal: l.stamp || '信' });
    html += `<article class="letter-paper">
      <div class="lp-date">${esc(l.dateLabel)}</div>
      <div class="lp-title">${esc(l.title)}</div>
      ${l.paras.map(p => `<p>${p}</p>`).join('')}
      <div class="lp-sign">— 칠갑산 자락에서, 수덕할매</div>
    </article>
    <button type="button" class="btn-ghost" style="margin-top:12px" data-action="letters-back">편지함으로 돌아가기</button>`;
    html += detailFoot('letters');
    return html;
  }

  // ---------- 손님 후기 게시판 (전체 화면) ----------
  function reviewSyncDraft() {
    const d = state.reviewDraft;
    const bodyEl = $('#review-body'); if (bodyEl) d.body = bodyEl.value;
    const nickEl = $('#review-nick'); if (nickEl) d.nickname = nickEl.value;
    const cEl = $('#review-nick-custom'); if (cEl) d.nickCustom = cEl.value;
  }
  function renderReviews() {
    state.activeReadingId = 'reviews';
    const list = reviewsList();
    const sum = SD.api.summary(list);
    const d = state.reviewDraft;
    let html = detailSticky({ title: '다녀간 손님들 후기', sub: '할매 장부를 펼친 손님이 남긴 한 마디', backLabel: '목록', backAction: 'rd-back', seal: '評' });

    // 평균 별점 · 총 후기 수 (후기가 없으면 빈 상태 문구만 — 지어낸 후기 없음)
    if (sum.count) {
      html += `<div class="card rev-summary">
        <div class="rev-sum-avg"><b>${esc(sum.avgText)}</b><span class="rev-sum-stars">${starsHTML(sum.avg, 'lg')}</span></div>
        <div class="rev-sum-meta">총 <b>${sum.count}개</b>의 후기<br>다녀간 손님들이 남긴 별점 평균이오.</div>
      </div>`;
    } else {
      html += `<div class="card rev-empty">
        <div class="rev-empty-seal">評</div>
        <p class="rev-empty-t">아직 남겨진 후기가 없소. 첫 손님이 되어 주시겠소?</p>
        <p class="rev-empty-s">할매 장부를 펼쳐 본 손님이 별점과 한 마디를 남기면 여기 첫 장에 적힌다.</p>
      </div>`;
    }

    // 후기 작성 — 별점 · 태그 · 닉네임 · 한 마디(10~300자)
    html += `<div class="card rev-form" id="rev-form">
      <div class="sec-title" style="margin-top:0">후기 남기기</div>
      <div class="field">
        <div class="field-label">별점 <small>다섯 개 중 골라 주시오</small></div>
        <div class="rev-stars" id="rev-stars" role="group" aria-label="별점 선택">
          ${[1, 2, 3, 4, 5].map(i => `<button type="button" class="rev-star${i <= d.rating ? ' on' : ''}" data-action="review-star" data-v="${i}" aria-label="별점 ${i}개" aria-pressed="${i <= d.rating ? 'true' : 'false'}">★</button>`).join('')}
        </div>
      </div>
      <div class="field">
        <div class="field-label">어땠는지 태그 <small>여러 개 골라도 된다</small></div>
        <div class="rev-tags">
          ${SD.api.TAGS.map(t => `<button type="button" class="rev-tag${d.tags.indexOf(t) >= 0 ? ' on' : ''}" data-action="review-tag" data-v="${esc(t)}" aria-pressed="${d.tags.indexOf(t) >= 0 ? 'true' : 'false'}">#${esc(t)}</button>`).join('')}
        </div>
      </div>
      <div class="field">
        <div class="field-label">닉네임 <small>본명은 적지 마시오</small></div>
        <select class="inp" id="review-nick" aria-label="닉네임 선택">
          ${SD.api.NICKNAMES.map(n => `<option value="${esc(n)}"${d.nickname === n ? ' selected' : ''}>${esc(n)}</option>`).join('')}
          <option value="__custom"${d.nickname === '__custom' ? ' selected' : ''}>직접 입력</option>
        </select>
        <input class="inp rev-nick-custom${d.nickname === '__custom' ? '' : ' hidden'}" id="review-nick-custom" type="text" maxlength="${SD.api.MAX_NICK}" placeholder="닉네임 (최대 ${SD.api.MAX_NICK}자)" value="${esc(d.nickCustom || '')}" aria-label="직접 입력한 닉네임">
      </div>
      <div class="field">
        <div class="field-label">한 마디 <small>${SD.api.MIN_BODY}~${SD.api.MAX_BODY}자</small></div>
        <textarea class="inp rev-body" id="review-body" rows="4" maxlength="${SD.api.MAX_BODY}" placeholder="할매한테 뭘 봤는지 한두 줄로 적어 주시오">${esc(d.body || '')}</textarea>
        <div class="rev-count${(d.body || '').length && (d.body || '').length < SD.api.MIN_BODY ? ' short' : ''}" id="review-count"><span>${(d.body || '').length}</span> / ${SD.api.MAX_BODY}자 · 최소 ${SD.api.MIN_BODY}자</div>
      </div>
      <button type="button" class="btn-primary rev-submit" data-action="review-submit">후기 올리기</button>
      <p class="muted rev-warn">실제로 풀이를 본 손님의 솔직한 후기만 남겨 주시오. 광고·비방·남의 개인정보가 담긴 글은 할매가 지운다.</p>
    </div>`;

    // 목록 (최신순)
    html += `<div class="sec-title">손님들이 남긴 후기 <span class="muted" style="font-size:12px;font-family:var(--sans);font-weight:400">· ${sum.count}개</span></div>`;
    if (list.length) {
      html += `<div class="rev-list" id="rev-list">${list.map(reviewCardHTML).join('')}</div>`;
    } else {
      html += `<p class="muted rev-none">아직 남겨진 후기가 없소. 위에 별점과 한 마디를 남기면 할매 장부 첫 장에 적힌다.</p>`;
    }
    html += detailFoot('reviews');
    html += `<p class="notice"><span class="notice-title">안내 — </span>${esc(NOTICE)}</p>`;
    html += footerHTML(false);
    return html;
  }
  function submitReview() {
    reviewSyncDraft();
    const d = state.reviewDraft;
    const nick = d.nickname === '__custom' ? (d.nickCustom || '') : d.nickname;
    const payload = { rating: d.rating, tags: d.tags.slice(), nickname: nick || SD.api.NICKNAMES[0], body: d.body, verified_buyer: hasAnyLife() };
    const pre = SD.api.validate(payload);
    if (!pre.ok) { toast(pre.msg); return; }
    Promise.resolve(SD.api.add(payload)).then(res => {
      if (res && res.ok === false) { toast(res.msg || '후기를 올리지 못했소.'); return; }
      state.reviewDraft = { rating: 0, tags: [], nickname: SD.api.NICKNAMES[0], nickCustom: '', body: '' };
      renderView();
      toast('후기를 장부에 적었소. 고맙다, 손님.');
    }).catch(err => { toast((err && err.message) || '후기를 올리지 못했소. 잠시 뒤 다시 시도해 주시오.'); });
  }

  // ---------- 꿈풀이 ----------
  const DREAM_CHIPS = ['뱀', '돼지', '똥', '물', '불', '죽은 사람', '아기', '이빨 빠지는 꿈', '쫓기는 꿈', '돈 줍는 꿈', '결혼', '시험', '물고기', '고양이', '개', '비', '눈', '하늘을 날다', '머리 자르는 꿈', '이사', '청소', '귀신'];
  function renderDream() {
    const d = state.dream;
    state.activeReadingId = 'dream';
    let html = detailSticky({ title: '할매의 꿈풀이', sub: '꿈에 나온 것을 적어 봐라 — 전통 해몽에 네 원국 기운을 얹어 풀어 준다', backLabel: '목록', backAction: 'rd-back', seal: '十' });
    html += `<div class="card">
      <div class="dream-form">
        <input id="dream-input" type="text" maxlength="40" placeholder="예: 뱀에게 물렸다, 돈을 줍다가 도망갔다" value="${esc(d.lastQuery || '')}">
        <button type="button" data-action="dream-go">풀어 보기</button>
      </div>
      <div class="dream-chips">${DREAM_CHIPS.map(c => `<button type="button" data-action="dream-chip" data-q="${esc(c)}">${esc(c)}</button>`).join('')}</div>
    </div>`;
    if (d.result) html += `<div class="card">${d.result}</div>`;
    if (d.history.length) {
      html += `<div class="sec-title">최근에 물어본 꿈</div><div class="dream-chips">${d.history.map(q => `<button type="button" data-action="dream-chip" data-q="${esc(q)}">${esc(q)}</button>`).join('')}</div>`;
    }
    html += `<p class="muted" style="font-size:11.5px;text-align:center;margin-top:14px">꿈풀이는 참고와 오락을 위한 전통 해몽입니다.</p>`;
    html += detailFoot('dream');
    return html;
  }
  function dreamGo(q) {
    const ch = activeChart();
    const query = (q !== undefined ? q : ($('#dream-input') ? $('#dream-input').value : '')).trim();
    if (!query) { toast('꿈에 뭐가 나왔는지 한 마디 적어 봐라.'); return; }
    const r = C.dream(ch, query);
    state.dream.lastQuery = query;
    state.dream.result = r.html;
    state.dream.history = [query].concat(state.dream.history.filter(x => x !== query)).slice(0, 6);
    store.setJSON('ksd.dream.history', state.dream.history);
    render();
    window.scrollTo(0, 0);
  }

  // ============================================================
  // 대화 탭 — 할매와 독대하기
  // ============================================================
  function chatStorageKey() { return 'ksd.chat.' + state.activeId; }
  function loadChat() {
    const msgs = store.getJSON(chatStorageKey(), null);
    if (msgs && msgs.length) { state.chatMsgs = msgs; return; }
    const ch = activeChart();
    const g = C.chatGreeting(ch);
    state.chatMsgs = [{ role: 'grandma', html: g.map(p => `<p>${p}</p>`).join('') }];
    store.setJSON(chatStorageKey(), state.chatMsgs);
  }
  function saveChat() { store.setJSON(chatStorageKey(), state.chatMsgs); }
  function pushMsg(role, html) { state.chatMsgs.push({ role, html, t: Date.now() }); if (state.chatMsgs.length > 80) state.chatMsgs = state.chatMsgs.slice(-80); saveChat(); }

  function renderChat() {
    const ch = activeChart();
    if (!state.chatMsgs.length || state.chatMsgsKey !== state.activeId) { state.chatMsgsKey = state.activeId; state.chatMsgs = []; loadChat(); }
    const tickets = state.tickets;
    let html = '';
    // 질문권 바 (기본 5개 · 결제 시 +5개 · 친구 링크 공유 후 친구 가입 시 +5개 · 질문마다 1개 차감)
    if (isLife()) {
      html += `<div class="ticket-bar">✦ 평생 장부 열림 · 독대 질문권 <b>${tickets}개</b> 남음
        <span class="tb-right"><button type="button" data-action="open-invite">친구 링크 공유 · 가입 시 +5개</button><button type="button" data-action="open-paywall" data-item="life">장부 안내</button></span></div>`;
    } else {
      html += `<div class="ticket-bar">무료 독대 질문권 <b>${tickets}개</b> 남음
        <span class="tb-right"><button type="button" data-action="open-invite">친구 링크 공유 · 가입 시 +5개</button><button type="button" data-action="open-paywall" data-item="life">장부 열기</button></span></div>`;
    }
    // 대화
    html += `<div class="chat" id="chat-list">`;
    state.chatMsgs.forEach(m => {
      html += `<div class="msg md ${m.role}">${m.role === 'grandma' ? '<small class="who">수덕할매</small>' : ''}${m.html}</div>`;
    });
    if (state.chatPending) html += `<div class="msg md grandma typing">할매가 장부를 넘기는 중…</div>`;
    html += `</div>`;
    // 질문 칩
    if (!state.chatPending) {
      const chips = C.chatChips(ch);
      html += `<div class="chips">${chips.map(c => `<button type="button" class="chip" data-action="chat-chip" data-q="${esc(c.q)}">${esc(c.label)}</button>`).join('')}</div>`;
    }
    html += `<div class="pad-for-input"></div>`;
    // 입력줄 or 소진 안내
    if (tickets > 0) {
      html += `<div class="chat-input">
        <input id="chat-input" type="text" maxlength="120" placeholder="할매한테 물어볼 것을 적어라" value="${esc(state.chatDraft || '')}">
        <button type="button" data-action="chat-send" ${state.chatPending ? 'disabled' : ''}>보내기</button>
      </div>`;
    } else {
      html += `<div class="exhausted">
        <p>무료 독대 질문권을 다 썼구먼. 그래도 할매는 여기 앉아 있다 — 친구에게 링크를 공유해 친구가 가입하면 무료 독대 질문권 5개가 추가된다.</p>
        <div class="ex-btns">
          <button type="button" class="ex-invite" data-action="open-invite">친구에게 링크 공유 후 친구 가입 시 +5개 추가</button>
          <button type="button" class="ex-pay" data-action="open-paywall" data-item="life">질문권·장부 결제 보기</button>
        </div>
        <button type="button" class="ex-test" data-action="invite-success-test">[테스트] 친구가 내 초대 코드를 입력했어요 — 질문권 +5개 추가</button>
      </div>`;
    }
    html += footerHTML(false);
    return html;
  }

  function chatSend(forced) {
    const ch = activeChart();
    const inp = $('#chat-input');
    const q = String(forced !== undefined ? forced : (inp ? inp.value : '')).trim();
    if (!q) { toast('뭘 물어보려고 그러는 겨? 한 마디 적어 봐라.'); return; }
    if (state.chatPending) return;
    if (state.tickets <= 0) {
      toast('독대 질문권을 다 썼소. 친구에게 링크를 공유해 친구가 가입하면 5개가 추가된다.');
      render(); return;
    }
    state.tickets -= 1; saveTickets();
    pushMsg('user', esc(q).replace(/\n/g, '<br>'));
    state.chatDraft = '';
    state.chatPending = true;
    renderView();
    setTimeout(() => {
      let r;
      try { r = C.chatReply(ch, q); }
      catch (e) { r = { paras: ['어허, 장부가 꼬였구먼. 한 번 더 물어 봐라.'] }; }
      pushMsg('grandma', r.paras.map(p => `<p>${p}</p>`).join(''));
      state.chatPending = false;
      renderView();
    }, 460);
  }

  // ============================================================
  // 내 정보 탭 — 나의 사주 장부
  // ============================================================
  function renderMe() {
    const p = activePerson(), ch = activeChart();
    let html = '';

    // 프로필
    const s = ch.saju;
    html += `<div class="card">
      <div class="profile-card">
        <img class="profile-avatar" src="sudeok-avatar.jpg" alt="수덕할매">
        <div style="flex:1;min-width:0">
          <div class="profile-name">${esc(personLabel(p))} <span class="muted" style="font-size:12px;font-weight:400">· ${esc(p.relation)}</span></div>
          <div class="profile-sub">${esc(fmtBirth(p))}</div>
          <div class="profile-sub">${esc(R.gz(s.d))}일주 · ${SD.ANIMALS[s.y.b]}띠 · ${ch.prof.strength} · 지금 ${ch.curDaeun.age}~${ch.curDaeun.age + 9}세 대운</div>
        </div>
      </div>
    </div>`;

    // 바탕화면에 앱으로 깔기 (PWA · 이미 standalone 이면 빠진다)
    if (!isStandalone()) {
      html += `<div class="card install-card">
        <div class="install-card-top">
          <span class="install-card-ico" aria-hidden="true">📲</span>
          <div>
            <div class="install-card-title">바탕화면에 앱으로 깔기</div>
            <div class="install-card-sub">주소창 없이 앱처럼 바로 열린다 · 전화기 바탕화면에 수덕할머니 아이콘을 놓는다</div>
          </div>
        </div>
        <button type="button" class="btn-ghost btn-wood" data-action="install-app">📲 바탕화면에 앱으로 깔기</button>
      </div>`;
    }

    // 할매 이야기
    html += storyBannerHTML(true);

    // 사주 장부
    html += `<div class="sec-title">나의 사주 장부 <span class="muted" style="font-size:12px;font-family:var(--sans);font-weight:400">· ${state.people.length}명</span></div>
      <div class="card" id="ledger-card">`;
    state.people.forEach(pp => {
      const pc = getChartById(pp.id);
      const active = pp.id === state.activeId;
      const arming = state.delArm === pp.id;
      html += `<div class="ledger-row ${active ? 'active' : ''}">
        <span class="ledger-id">${esc(personLabel(pp).slice(0, 1))}</span>
        <div class="ledger-main">
          <div class="ledger-name">${esc(personLabel(pp))}${pp.relation !== '나' ? `<span class="rel">${esc(pp.relation)}</span>` : '<span class="rel">나</span>'}${active ? ' <span class="rel" style="background:#B83A2D;color:#FBF5EA;border-color:#B83A2D">보는 중</span>' : ''}${profileUnlocked(pp.id) ? ' <span class="rel" style="background:var(--olive);color:#EFF5E6;border-color:var(--olive)">열림</span>' : ' <span class="rel">🔒 잠금</span>'}</div>
          <div class="ledger-meta">${esc(R.gz(pc.saju.d))}일주 · ${SD.ANIMALS[pc.saju.y.b]}띠 · ${pc.prof.strength} · ${pc.curDaeun.age}세 대운</div>
        </div>
        <div class="ledger-btns">
          ${active ? '' : `<button type="button" data-action="set-active" data-id="${pp.id}">이 장부 보기</button>`}
          ${state.people.length > 1 ? `<button type="button" class="del ${arming ? 'arm' : ''}" data-action="${arming ? 'del-person' : 'ask-del'}" data-id="${pp.id}">${arming ? '정말 지우기' : '삭제'}</button>` : ''}
        </div>
      </div>`;
    });
    html += `<button type="button" class="btn-ghost" style="margin-top:10px" data-action="add-person-open">＋ 사람 추가 — 가족 · 지인 사주도 장부에 적어 둔다</button>
      </div>`;

    // 관계 지도 요약
    const others = state.people.filter(x => x.id !== state.activeId);
    html += `<div class="sec-title">관계 지도 요약</div><div class="card">`;
    if (!others.length) {
      html += `<p class="muted" style="font-size:13.5px">아직 장부에 다른 사람이 없다. <b>사람 추가</b>로 가족·지인의 사주를 적어 두면, 나와의 궁합까지 여기 적어 준다.</p>`;
    } else {
      html += `<div class="rel-map">`;
      others.forEach(o => {
        const oc = getChartById(o.id);
        const rel = REL2MATCH[o.relation] || 'friend';
        let sc = ''; try { sc = R.match(ch, oc, rel).score; } catch (e) { sc = '-'; }
        html += `<div class="rel-row"><span>${esc(personLabel(o))}</span><span class="muted">${esc(R.gz(oc.saju.d))} · ${esc(rel === 'family' ? '가족' : rel === 'love' ? '연인' : rel === 'partner' ? '동업' : '친구')}</span><span class="rel-score">${sc}점</span></div>`;
      });
      html += `</div>`;
      html += `<button type="button" class="btn-ghost btn-wood" style="margin-top:10px" data-action="open-match-form">궁합 장부 펼치기</button>`;
    }
    html += `</div>`;

    // 친구 초대
    const code = ensureInvite();
    html += `<div class="sec-title">친구 초대하기</div>
      <div class="card">
        <p style="font-size:13.5px">친구에게 링크 공유 후 친구 가입 시 <b>+5개 추가</b> — 나도, 친구도 무료 독대 질문권 5개씩 받는다.</p>
        <div class="invite-code">${esc(code)}</div>
        <button type="button" class="btn-sm green invite-share-btn" data-action="share-invite">📤 친구에게 바로 공유하기</button>
        <div class="invite-row" style="margin-top:8px">
          <button type="button" class="btn-sm solid" style="flex:1" data-action="copy-code">초대 코드 복사</button>
          <button type="button" class="btn-sm green" style="flex:1" data-action="open-invite">초대장 보기</button>
        </div>
        <p style="font-size:13px;margin:12px 0 4px">받은 초대 코드 입력</p>
        <div class="invite-row">
          <input class="inp" id="invite-input" type="text" maxlength="16" placeholder="친구에게 받은 코드">
          <button type="button" class="btn-sm solid" data-action="apply-invite">등록</button>
        </div>
        <div style="font-size:12.5px;color:var(--muted);margin-top:8px">지금까지 초대 성공 <b>${state.invite.count || 0}명</b> · 무료 독대 질문권 <b>${state.tickets}개 남음</b></div>
        <button type="button" class="test-btn" data-action="invite-success-test">[테스트] 친구 1명이 내 코드를 입력했어요 — 질문권 +5개 추가</button>
      </div>`;

    // 프리미엄 보고서
    html += `<div class="sec-title">프리미엄 보고서</div>
      <div class="premium-card">
        <div class="pc-top">
          <span class="seal">封</span>
          <div><div class="pc-title">수덕할머니 그림자사주 평생 장부 풀이</div><div class="pc-price">본인 1인 평생 장부 · ${won(LIFE_PRICE)}</div></div>
        </div>
        <p style="font-size:13px;color:var(--ink-2);line-height:1.65">할매가 쉰일곱 해 장부에 적어 온 것 — 지금 보고 있는 사람 1인의 타고난 기운(귀인·살), 명줄에 새긴 원국, 재물 곳간·붉은 실·사업·궁합·10년 대운·정미년의 파도를 끝까지 펼쳐 본다.</p>
        <ul class="lock-list">${LOCK_ITEMS.life.map(x => `<li>${esc(x)}</li>`).join('')}</ul>
        ${isLife()
        ? `<button type="button" class="btn-more" data-action="open-menu" data-id="lifetime">열린 장부 보기</button>
           ${pdfSaveBtnHTML()}`
        : `<button type="button" class="btn-more" data-action="open-paywall" data-item="life">더 알아보기 · 장부 미리보기</button>
           <p class="muted" style="font-size:11.5px;text-align:center;margin-top:8px">미리보기 → 더 알아보기 → 잠금 해제</p>`}
      </div>`;

    // 설정
    const resetConfirmMsg = hasAnyLife()
      ? `대화·꿈풀이·미결제 기록만 비웁니다. 결제한 장부와 남은 질문권(${state.tickets}개)은 그대로 남아요. 한 번 더 누르시오.`
      : `대화·꿈풀이·사주 기록을 비웁니다. 남은 질문권(${state.tickets}개)은 그대로 남아요. 한 번 더 누르시오.`;
    html += `<div class="sec-title">장부 설정</div>
      <div class="card">
        <div class="toggle-row"><span>쌓인 장부 <small class="muted">(사람 ${state.people.length}명 · 질문권 ${state.tickets}개)</small></span><span class="muted" style="font-size:12px">${isLife() ? '평생 장부 열림' : Object.keys(state.ent).filter(k => k !== 'unlockedProfiles' && state.ent[k]).length ? '일부 장부 열림' : '무료 이용 중'}</span></div>
        <button type="button" id="reset-btn" class="btn-ghost" style="margin-top:10px;color:var(--burgundy);line-height:1.45;text-align:center" data-action="${state.resetArm ? 'reset-confirm' : 'reset-arm'}">${state.resetArm ? resetConfirmMsg : '장부 데이터 초기화'}</button>
      </div>`;

    // 다녀간 손님들 후기
    const rsum = reviewsSummary();
    html += `<div class="sec-title">다녀간 손님들 후기</div>
      <div class="card rev-me-card">
        <div class="rev-me-top"><span>${rsum.count ? `★ ${rsum.avgText} · 총 ${rsum.count}개` : '아직 남겨진 후기가 없소'}</span><button type="button" class="btn-sm solid" data-action="open-reviews">후기 보기</button></div>
        <p class="muted">${rsum.count && rsum.latest ? esc(rsum.latest.nickname + ' — ' + rsum.latest.body.slice(0, 60)) : '첫 손님이 되어 별점과 한 마디를 남겨 주시겠소?'}</p>
      </div>`;

    // 고지
    html += `<p class="notice" style="margin-top:18px"><span class="notice-title">안내 — </span>${NOTICE}</p>
      <p class="muted" style="font-size:11px;text-align:center;margin-top:10px">수덕할머니 그림자사주 · 칠갑산 자락에서</p>`;
    html += footerHTML(false);
    return html;
  }

  // ============================================================
  // 바텀시트
  // ============================================================
  function openSheet(obj) {
    state.sheet = obj;
    renderSheet();
    const sh = $('#sheet');
    sh.classList.remove('hidden');
    sh.scrollTop = 0;
    $('#sheet-backdrop').classList.remove('hidden');
  }
  function closeSheet() {
    state.sheet = null;
    const sh = $('#sheet'), bd = $('#sheet-backdrop');
    if (sh) { sh.classList.add('hidden'); sh.innerHTML = ''; }
    if (bd) bd.classList.add('hidden');
  }
  function renderSheet() {
    const sh = state.sheet; if (!sh) return;
    const box = $('#sheet');
    let html = '<div class="sheet-handle"></div>';
    if (sh.type === 'paywall') { html += paywallHTML(sh.item); }
    else if (sh.type === 'invite') { html += inviteSheetHTML(); }
    else if (sh.type === 'addPerson') { html += addPersonHTML(); }
    else if (sh.type === 'switch') { html += switchHTML(); }
    else if (sh.type === 'summary') { html += `<div class="sheet-title">풀이 요약</div><div class="sheet-sub">길게 눌러 복사하소</div><div class="prod" style="user-select:all;-webkit-user-select:all;word-break:break-all;font-size:13.5px;line-height:1.7">${esc(sh.text)}</div><button type="button" class="btn-sm green invite-share-btn" style="margin-top:10px" data-action="share-summary">📤 바로 공유하기</button><button type="button" class="sheet-x" data-action="sheet-close">닫기</button>`; }
    else if (sh.type === 'legal') { html += legalSheetHTML(sh.doc); }
    else if (sh.type === 'install') { html += installSheetHTML(); }
    else if (sh.type === 'reviewPhoto') { html += reviewPhotoSheetHTML(sh); }
    box.innerHTML = html;
  }
  function reviewPhotoSheetHTML(sh) {
    const photos = (Array.isArray(sh.photos) && sh.photos.length) ? sh.photos : [{ src: sh.src || 'assets/review-trial-01.jpg', alt: sh.alt || '손님이 보낸 풀이 화면 캡처' }];
    const idx = Math.max(0, Math.min(photos.length - 1, Number(sh.index) || 0));
    const cur = photos[idx];
    const note = sh.note || '이름과 생년월일은 가려 두었다 · 손가락으로 밀어 내려 보시오';
    const pager = photos.length > 1 ? `<div class="rev-photo-pager" role="group" aria-label="후기 사진 고르기">${photos.map((p, i) => `<button type="button" class="rev-photo-page${i === idx ? ' on' : ''}" data-action="review-photo-go" data-index="${i}" aria-pressed="${i === idx ? 'true' : 'false'}">${i + 1}번째 화면</button>`).join('')}</div>` : '';
    return `<div class="sheet-title">손님이 보낸 풀이 화면${photos.length > 1 ? ` <span class="rev-photo-count">${idx + 1} / ${photos.length}</span>` : ''}</div>
      <div class="sheet-sub">${esc(note)}</div>
      ${pager}
      <img class="rev-photo-full" src="${esc(cur.src)}" alt="${esc(cur.alt || '손님이 보낸 풀이 화면 캡처')}" loading="lazy" decoding="async">
      <button type="button" class="sheet-x rev-photo-close" data-action="sheet-close">닫기</button>`;
  }

  function prodCard(p, opts) {
    opts = opts || {};
    const owned = p.key === 'adfree' ? state.ent.adfree : isUnlocked(p.key);
    return `<div class="prod ${opts.hero ? 'hero' : ''}">
      <div class="prod-head"><span class="prod-name">${esc(p.name)}</span><span class="prod-price">${opts.priceHTML || esc(p.price)}</span></div>
      <div class="prod-desc">${esc(p.desc)}</div>
      <button type="button" class="btn-ghost ${opts.hero ? 'solid' : ''}" data-action="purchase" data-key="${p.key}">${opts.btn || (owned ? '이미 열려 있소' : '열어 보기')}</button>${opts.foot || ''}
    </div>`;
  }
  function paywallHTML() {
    const hero = PROD_BY_KEY.life;
    const owned = isLife();
    const priceTxt = won(LIFE_PRICE);
    const curName = personLabel(activePerson());

    let h = `<div class="sheet-title">본인 1인 평생 장부 · ${priceTxt}</div>
      <div class="sheet-sub">지금 보고 있는 <b>${esc(curName)}</b> 사주 <b>1인 전용</b> — 복잡한 단품 없이 딱 한 번, ${priceTxt}으로 장부 전부와 독대 질문권 5개 추가까지 열립니다</div>
      <div class="pay-price-anchor">
        <span class="pay-price-orig">정가 ${won(LIFE_ORIG_PRICE)}</span>
        <span class="pay-price-pct">${LIFE_OPEN_PCT}% 오픈 특가</span>
        <span class="pay-price-now">${priceTxt}</span>
      </div>
      <div class="pay-ticket-line" style="text-align:center;font-size:12.5px;color:var(--ink-2);margin:-4px 0 10px">무료 독대 질문권 <b>${state.tickets}개</b> 남음 · 결제하면 <b>+5개 추가</b></div>
      <div class="pay-info" aria-label="상품 및 결제 정보">
        <div class="pay-info-row"><span class="pay-info-k">상품명</span><span class="pay-info-v">${PAY_INFO.name}</span></div>
        <div class="pay-info-row"><span class="pay-info-k">결제금액</span><span class="pay-info-v"><b>${priceTxt} (VAT 포함)</b><span class="pay-info-sub">정가 ${won(LIFE_ORIG_PRICE)} → ${LIFE_OPEN_PCT}% 오픈 특가</span></span></div>
        <div class="pay-info-row"><span class="pay-info-k">제공방식·제공기간</span><span class="pay-info-v">${PAY_INFO.period}</span></div>
        <div class="pay-info-row"><span class="pay-info-k">결제수단</span><span class="pay-info-v">${PAY_INFO.pay}</span></div>
        <div class="pay-info-row"><span class="pay-info-k">환불·청약철회 규정</span><span class="pay-info-v">${PAY_INFO.refund} <button type="button" class="pay-info-link" data-action="legal-open" data-doc="refund">환불규정 전문 보기</button></span></div>
        <div class="pay-info-row"><span class="pay-info-k">문의처</span><span class="pay-info-v">${esc(BIZ.phone)} · ${esc(BIZ.mail)}</span></div>
      </div>`;

    h += prodCard(hero, {
      hero: true,
      btn: owned ? '평생 장부 — 이미 열려 있소' : `[테스트 결제] ${priceTxt}으로 본인 장부 전체 열기`,
      foot: owned ? '' : `<div class="test-pay-label">테스트 결제(실제 청구 없음)</div>`
    });
    h += `<div class="sec-title">구매 코드 등록</div>
      <div class="code-row"><input id="code-input" type="text" maxlength="20" placeholder="구매 코드를 적어 주시오"><button type="button" class="btn-sm solid" data-action="redeem-code">등록</button></div>
      <button type="button" class="sheet-x" data-action="sheet-close">닫기</button>
      <p class="pay-note">결제·환불 문의: ${esc(BIZ.phone)} · ${esc(BIZ.mail)}</p>`;
    return h;
  }
  function inviteSheetHTML() {
    const code = ensureInvite();
    return `<div class="sheet-title">친구 초대하기</div>
      <div class="sheet-sub">친구에게 링크 공유 후 친구 가입 시 <b>+5개 추가</b></div>
      <div class="invite-code">${esc(code)}</div>
      <button type="button" class="btn-sm green invite-share-btn" data-action="share-invite">📤 친구에게 바로 공유하기</button>
      <div style="display:flex;gap:8px;margin-top:8px">
        <button type="button" class="btn-sm solid" style="flex:1" data-action="copy-code">초대 코드 복사</button>
        <button type="button" class="btn-sm solid" style="flex:1" data-action="copy-invite-text">초대 링크·문구 복사</button>
      </div>
      <p class="muted" style="font-size:12px;margin-top:10px;text-align:center">“수덕할머니 그림자사주한테 사주 봤어. ${esc(APP_URL)} 이 링크로 들어가 가입할 때 내 초대 코드 <b>${esc(code)}</b> 넣으면 너도 나도 무료 독대 질문권 5개가 추가된다.”</p>
      <div class="card" style="margin-top:12px">
        <div style="display:flex;justify-content:space-between;font-size:13.5px"><span>지금까지 초대 성공</span><b>${state.invite.count || 0}명</b></div>
        <div style="display:flex;justify-content:space-between;font-size:13.5px;margin-top:4px"><span>무료 독대 질문권</span><b>${state.tickets}개 남음</b></div>
      </div>
      <button type="button" class="test-btn" data-action="invite-success-test">[테스트] 친구 1명이 내 초대 코드를 입력했어요 — 질문권 +5개 추가</button>
      <button type="button" class="sheet-x" data-action="sheet-close">닫기</button>
      <p class="pay-note">친구가 내 초대 코드를 입력하면 나와 친구 모두에게 무료 독대 질문권 5개가 들어간다.</p>`;
  }
  function installSheetHTML() {
    return `<div class="install-sheet">
      <div class="sheet-title">바탕화면에 수덕할머니 깔기</div>
      <div class="sheet-sub">한 번 깔아 두면 전화기 바탕화면에서 앱처럼 바로 열린다.</div>
      <div class="ig-item">
        <div class="ig-os"><span class="ig-ico" aria-hidden="true">📱</span> 갤럭시 (크롬)</div>
        <p>오른쪽 위 점 세 개 <b>⋮</b> → <b>홈 화면에 추가</b> (또는 <b>앱 설치</b>)를 누르면 끝이여.</p>
      </div>
      <div class="ig-item">
        <div class="ig-os"><span class="ig-ico" aria-hidden="true">🍎</span> 아이폰 (사파리)</div>
        <p>아래쪽 <b>공유(□↑)</b> 버튼 → <b>홈 화면에 추가</b> → <b>추가</b>를 누르면 끝이여.</p>
      </div>
      <div class="ig-item ig-kakao">
        <div class="ig-os"><span class="ig-ico" aria-hidden="true">💬</span> 카카오톡에서 열었을 때</div>
        <p>오른쪽 아래 점 세 개 <b>⋮</b> → <b>다른 브라우저로 열기</b>를 먼저 누른 뒤, 위 순서대로 추가하면 된다.</p>
      </div>
      <div class="install-url-row">
        <div class="install-url" id="install-url">${esc(APP_URL)}</div>
        <button type="button" class="btn-sm solid" data-action="copy-url">주소 복사</button>
      </div>
      <p class="pay-note">주소 복사 → 크롬·사파리 주소창에 붙여 넣어 열어도 같은 앱이 뜬다.</p>
      <button type="button" class="sheet-x" data-action="sheet-close">닫기</button>
    </div>`;
  }
  function addPersonHTML() {
    const f = state.form;
    return `<div class="sheet-title">사람 추가</div>
      <div class="sheet-sub">가족 · 지인 사주를 장부에 적어 두면 언제든 꺼내 본다</div>
      <div class="field"><div class="field-label">부르는 이름 <small>안 써도 된다</small></div>
        <input class="inp" id="ap-name" type="text" maxlength="12" placeholder="이름 또는 별칭 (선택)">
      </div>
      <div class="field"><div class="field-label">어떤 사이인가</div>
        <div class="seg" id="ap-rel">
          ${[['가족', '가족'], ['지인', '지인'], ['연인', '연인'], ['동료', '동료']].map(([v, t]) => `<button type="button" data-action="ap-set" data-field="relation" data-val="${v}" class="${f.relation === v ? 'on' : ''}">${t}</button>`).join('')}
        </div>
      </div>
      <div class="row2">
        <div class="field"><div class="field-label">성별</div>
          <div class="seg" id="ap-gender">
            <button type="button" data-action="ap-set" data-field="gender" data-val="F" class="${f.gender === 'F' ? 'on' : ''}">여자</button>
            <button type="button" data-action="ap-set" data-field="gender" data-val="M" class="${f.gender === 'M' ? 'on' : ''}">남자</button>
          </div></div>
        <div class="field"><div class="field-label">달력</div>
          <div class="seg three" id="ap-cal">
            <button type="button" data-action="ap-set" data-field="cal" data-val="solar" class="${f.cal === 'solar' ? 'on' : ''}">양력</button>
            <button type="button" data-action="ap-set" data-field="cal" data-val="lunar" class="${f.cal === 'lunar' ? 'on' : ''}">음력</button>
            <button type="button" data-action="ap-set" data-field="cal" data-val="leap" class="${f.cal === 'leap' ? 'on' : ''}">윤달</button>
          </div></div>
      </div>
      <div class="field"><div class="field-label">생년월일 <small>연도는 숫자로, 월·일은 눌러서</small></div>${dateFieldHTML('ap', '', '', '', f.cal)}</div>
      ${timeFieldHTML('ap', '', '태어난 시')}
      <button type="button" class="btn-primary" data-action="add-person-submit">장부에 적기</button>
      <button type="button" class="sheet-x" data-action="sheet-close">닫기</button>`;
  }
  function switchHTML() {
    let h = `<div class="sheet-title">사주 장부 전환</div><div class="sheet-sub">볼 사람을 고르시오 — 평생 장부는 결제한 본인 1인만 열립니다</div>`;
    state.people.forEach(p => {
      const pc = getChartById(p.id);
      const open = profileUnlocked(p.id);
      h += `<button type="button" class="prod" style="display:flex;align-items:center;gap:10px;width:100%;text-align:left" data-action="set-active" data-id="${p.id}">
        <span class="ledger-id">${esc(personLabel(p).slice(0, 1))}</span>
        <span style="flex:1"><span class="prod-name">${esc(personLabel(p))}</span> <span class="muted" style="font-size:12px">${esc(p.relation)}</span><br><span class="muted" style="font-size:12px">${esc(R.gz(pc.saju.d))}일주 · ${SD.ANIMALS[pc.saju.y.b]}띠</span></span>
        ${p.id === state.activeId ? '<span class="menu-status open">보는 중</span>' : ''}
        <span class="menu-status ${open ? 'open' : 'lock'}">${open ? '열림' : '🔒 잠금'}</span>
      </button>`;
    });
    h += `<button type="button" class="btn-ghost" data-action="add-person-open" style="margin-top:6px">＋ 사람 추가</button>
      <button type="button" class="sheet-x" data-action="sheet-close">닫기</button>`;
    return h;
  }

  // ---------- 구매 / 코드 ----------
  function purchase(key) {
    unlockKey(key);
    if (key === 'adfree') { toast('광고 제거 구독이 켜졌소.'); closeSheet(); render(); return; }
    if (key === 'q3') { toast('독대 질문권 3개가 들어왔소.'); closeSheet(); render(); if (state.sheet) renderSheet(); return; }
    if (key === 'q10') { toast('독대 질문권 10개가 들어왔소.'); closeSheet(); render(); return; }
    const name = (PROD_BY_KEY[key] || {}).name || '장부';
    const who = personLabel(activePerson());
    toast(`${name} — ‘${who}’ 1인 전용 잠금이 풀렸소. 이제 끝까지 볼 수 있다.`);
    closeSheet();
    render();
  }
  function redeemCode() {
    const inp = $('#code-input');
    const v = (inp ? inp.value : '').trim().toUpperCase();
    if (!v) { toast('구매 코드를 적어 봐라.'); return; }
    if (v === '수덕평생' || v === 'SUDEOK' || v === 'SUDEOK-ALL' || v === '수덕' || v === 'TEST') {
      const was = isLife();
      const who = personLabel(activePerson());
      unlockKey('life');
      toast(was ? '이미 열려 있는 장부 코드다.' : `평생 장부 코드가 확인됐소 — ‘${who}’ 1인 장부가 열렸다.`);
      closeSheet(); render();
    } else { toast('그 코드는 할매 장부에 없구먼. 다시 확인해 보소.'); }
  }
  // ---------- 공유 · 복사 (Web Share API 우선, 안 되면 클립보드 복사) ----------
  function inviteShareText(code) {
    return `수덕할머니 그림자사주한테 사주 봤어. ${APP_URL} 이 링크로 들어가 가입할 때 내 초대 코드 ${code} 넣으면 너도 나도 무료 독대 질문권 5개가 추가된다.`;
  }
  function legacyCopyText(text, done, fail) {
    try {
      const ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', '');
      ta.style.position = 'fixed'; ta.style.top = '-1000px'; ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select(); ta.setSelectionRange(0, text.length);
      let ok = false;
      try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      document.body.removeChild(ta);
      if (ok) done(); else fail();
    } catch (e) { fail(); }
  }
  function copyToClipboard(text, okMsg) {
    const done = function () { toast(okMsg || '복사했소.'); };
    const fail = function () { toast('아래 글자를 길게 눌러 복사해 주시오: ' + text); };
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done).catch(function () { legacyCopyText(text, done, fail); });
        return;
      }
    } catch (e) {}
    legacyCopyText(text, done, fail);
  }
  // navigator.share 가 있으면 네이티브 공유 시트(카톡·문자 등)를 바로 띄우고,
  // 사용자가 시트를 닫은 것(AbortError)은 조용히 넘기며, 그 밖의 실패·미지원은 클립보드 복사로 대신한다.
  function shareTextOrCopy(opts) {
    opts = opts || {};
    const title = opts.title || '수덕할머니 그림자사주';
    const text = opts.text || '';
    const url = opts.url || APP_URL;
    const okToast = opts.okToast || '공유 문구를 복사했소. 붙여 넣어 보소.';
    const copyNow = function () { copyToClipboard(text, okToast); };
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        const p = navigator.share({ title: title, text: text, url: url });
        if (p && typeof p.then === 'function') {
          p.then(function () {
            if (opts.sharedToast) toast(opts.sharedToast);
          }).catch(function (err) {
            if (err && err.name === 'AbortError') return;
            copyNow();
          });
        }
        return;
      } catch (e) {
        if (e && e.name === 'AbortError') return;
      }
    }
    copyNow();
  }
  function copyText(txt, okMsg) {
    copyToClipboard(txt, okMsg);
  }
  function handleInstallClick() {
    if (isStandalone()) { toast('이미 바탕화면에 수덕할머니가 깔려 있소.'); return; }
    if (installPrompt) {
      const p = installPrompt;
      installPrompt = null;
      try {
        p.prompt();
        const choice = p.userChoice;
        if (choice && typeof choice.then === 'function') {
          choice.then(function (c) {
            if (c && c.outcome === 'accepted') toast('바탕화면에 수덕할머니를 깔았소!');
            else toast('손이 안 가면 나중에라도 바탕화면에 깔아 보소.');
            updateInstallUI();
          }).catch(function () { updateInstallUI(); });
        } else {
          updateInstallUI();
        }
      } catch (e) {
        updateInstallUI();
        openSheet({ type: 'install' });
      }
      return;
    }
    openSheet({ type: 'install' });
  }

  // ============================================================
  // 이벤트
  // ============================================================
  function onDateInput(e) {
    const t = e.target;
    if (t && t.id === 'review-body') {
      const n = (t.value || '').length;
      const c = $('#review-count');
      if (c) { c.innerHTML = `<span>${n}</span> / ${SD.api.MAX_BODY}자 · 최소 ${SD.api.MIN_BODY}자`; c.classList.toggle('short', n > 0 && n < SD.api.MIN_BODY); }
      if (state.reviewDraft) state.reviewDraft.body = t.value;
      return;
    }
    if (!t || !t.classList || !t.classList.contains('date-year')) return;
    let v = String(t.value || '').replace(/[^0-9]/g, '');
    if (v.length > 4) v = v.slice(0, 4);
    if (t.value !== v) t.value = v;
    const prefix = t.id.replace(/-year$/, '');
    refreshDaySelect(prefix, calOfPrefix(prefix));
  }
  function onDateChange(e) {
    const t = e.target;
    if (!t || !t.classList) return;
    if (t.id === 'review-nick') {
      const c = $('#review-nick-custom');
      if (c) c.classList.toggle('hidden', t.value !== '__custom');
      if (state.reviewDraft) state.reviewDraft.nickname = t.value;
      if (t.value === '__custom' && c) c.focus();
      return;
    }
    if (t.classList.contains('date-month') || t.classList.contains('date-year')) {
      const prefix = t.id.replace(/-(month|year)$/, '');
      refreshDaySelect(prefix, calOfPrefix(prefix));
    }
  }
  function bindEvents() {
    document.addEventListener('click', onClick);
    // PC에서 사용자가 '사업자 정보' 접기/펼치기 토글을 직접 누른 경우엔 그 선택을 기억한다
    document.addEventListener('click', function (e) {
      const s = e.target && e.target.closest ? e.target.closest('.sf-biz-summary') : null;
      if (!s) return;
      const d = s.closest('.sf-biz-details');
      if (!d) return;
      setTimeout(function () {
        if (!d.isConnected) return;
        if (bizDesktop()) bizUserPref = d.open; else bizUserPref = null;
      }, 0);
    }, true);
    try {
      const mq = window.matchMedia(BIZ_DESKTOP_MQ);
      const onChange = function () { bizUserPref = null; syncBizDetails(); };
      if (mq.addEventListener) mq.addEventListener('change', onChange);
      else if (mq.addListener) mq.addListener(onChange);
    } catch (e) {}
    document.addEventListener('input', onDateInput);
    document.addEventListener('change', onDateChange);
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && state.sheet) { closeSheet(); return; }
      if (e.key === 'Enter' && e.target && e.target.id === 'chat-input') { e.preventDefault(); chatSend(); }
      if (e.key === 'Enter' && e.target && e.target.id === 'dream-input') { e.preventDefault(); dreamGo(); }
      if (e.key === 'Enter' && e.target && e.target.id === 'invite-input') { e.preventDefault(); applyInvite(); }
    });
  }

  function onClick(e) {
    const el = e.target.closest('[data-action]');
    if (!el) return;
    const a = el.dataset.action;

    // ---- 온보딩 ----
    if (a === 'ob-set') { setObField(el.dataset.field, el.dataset.val); return; }
    if (a === 'ob-submit') { submitOnboard(); return; }
    if (a === 'time-pick') {
      const prefix = el.dataset.prefix || 'ob';
      const inp = $('#' + prefix + '-time');
      if (inp) inp.value = el.dataset.val;
      const grid = el.closest('.time-grid');
      if (grid) Array.prototype.forEach.call(grid.querySelectorAll('.time-opt'), b => {
        const on = b === el;
        b.classList.toggle('on', on);
        b.setAttribute('aria-checked', on ? 'true' : 'false');
      });
      return;
    }

    // ---- 탭 ----
    if (a === 'tab') {
      const t = el.dataset.tab;
      closeSheet();
      state.tab = t;
      if (t === 'fu') state.fu = { view: 'board' };
      state.activeReadingId = null;
      state.delArm = null; state.resetArm = false;
      state.scrollTop = true;
      render();
      window.scrollTo(0, 0);
      return;
    }

    // ---- 상단 ----
    if (a === 'open-switch') { openSheet({ type: 'switch' }); return; }

    // ---- 소반 / 메뉴 ----
    if (a === 'open-menu') { openMenuById(el.dataset.id); return; }
    if (a === 'next-menu') { openMenuById(el.dataset.id); return; }
    if (a === 'rd-back') { goBoard(); return; }
    // ---- 접이식 아코디언 카드 ----
    if (a === 'acc-toggle') {
      const acc = el.closest ? el.closest('.acc') : null;
      if (acc) {
        const open = acc.classList.toggle('open');
        el.setAttribute('aria-expanded', open ? 'true' : 'false');
      }
      return;
    }

    // ---- 할매 스토리 ----
    if (a === 'open-story') {
      state.storyFrom = state.tab === 'me' ? 'me' : 'fu';
      state.tab = 'fu';
      state.fu = { view: 'story' };
      state.activeReadingId = 'story';
      state.scrollTop = true;
      render();
      window.scrollTo(0, 0);
      return;
    }
    if (a === 'story-back') {
      state.activeReadingId = null;
      state.tab = state.storyFrom === 'me' ? 'me' : 'fu';
      state.fu = { view: 'board' };
      state.scrollTop = true;
      render();
      window.scrollTo(0, 0);
      return;
    }
    if (a === 'story-splash-open') {
      const box = $('#ob-story-full');
      if (box) {
        box.innerHTML = `<div class="story-topbar"><button type="button" class="rd-sticky-back" data-action="story-splash-close">← 첫 화면으로</button></div>` + R.storyHTML();
        box.classList.remove('hidden');
        box.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
      return;
    }
    if (a === 'story-splash-close') {
      const box = $('#ob-story-full');
      if (box) { box.classList.add('hidden'); box.innerHTML = ''; }
      const f = $('#ob-form'); if (f) f.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    if (a === 'letters-back') { state.activeReadingId = 'letters'; state.fu = { view: 'letters' }; state.scrollTop = true; render(); window.scrollTo(0, 0); return; }
    if (a === 'show-summary') { openSheet({ type: 'summary', text: state.lastSummary || '' }); return; }
    if (a === 'ask-chat') {
      state.fu = { view: 'board' };
      state.tab = 'chat';
      state.chatDraft = el.dataset.q || '';
      state.scrollTop = true;
      render();
      const inp = $('#chat-input'); if (inp) { inp.focus(); }
      return;
    }

    // ---- 페이월 ----
    if (a === 'install-app') { handleInstallClick(); return; }
    if (a === 'copy-url') { copyAppUrl(); return; }
    if (a === 'open-paywall') { openSheet({ type: 'paywall', item: el.dataset.item || 'life' }); return; }
    if (a === 'sheet-close') { closeSheet(); return; }
    if (a === 'purchase') { purchase(el.dataset.key); return; }
    if (a === 'redeem-code') { redeemCode(); return; }

    // ---- 내 팔자 장부 PDF로 저장 (열린 장부 전용) ----
    if (a === 'print-pdf') { openPrintReport(); return; }
    if (a === 'print-go') { toast('인쇄 창에서 \'PDF로 저장\'을 고르면 폰에 평생 보관돼요!'); setTimeout(function () { try { window.print(); } catch (e) {} }, 250); return; }
    if (a === 'print-close') { closePrintReport(); return; }

    // ---- 손님 후기 · 약관 ----
    if (a === 'open-reviews') { openReviews(); return; }
    if (a === 'review-star') { reviewSyncDraft(); state.reviewDraft.rating = Number(el.dataset.v) || 0; renderView(); return; }
    if (a === 'review-tag') {
      reviewSyncDraft();
      const tv = el.dataset.v; const arr = state.reviewDraft.tags;
      const i = arr.indexOf(tv);
      if (i >= 0) arr.splice(i, 1); else arr.push(tv);
      renderView(); return;
    }
    if (a === 'review-submit') { submitReview(); return; }
    if (a === 'review-photo') {
      const rid = el.dataset.review || '';
      const r = rid ? reviewsList().filter(function (x) { return x && x.id === rid; })[0] : null;
      const photos = reviewPhotos(r);
      const list = photos.length ? photos : [{ src: el.dataset.src || 'assets/review-trial-01.jpg', alt: el.dataset.alt || '' }];
      const idx = Math.max(0, Math.min(list.length - 1, Number(el.dataset.index) || 0));
      openSheet({ type: 'reviewPhoto', photos: list, index: idx, reviewId: rid, note: (r && r.photo_note) || '' });
      return;
    }
    if (a === 'review-photo-go') {
      const sh = state.sheet;
      if (sh && sh.type === 'reviewPhoto') {
        sh.index = Math.max(0, Math.min((sh.photos || []).length - 1, Number(el.dataset.index) || 0));
        renderSheet();
        const sb = $('#sheet'); if (sb) sb.scrollTop = 0;
      }
      return;
    }
    if (a === 'legal-open') { openSheet({ type: 'legal', doc: el.dataset.doc || 'terms' }); return; }

    // ---- 궁합 ----
    if (a === 'open-match-form') { closeSheet(); state.activeReadingId = 'match'; state.fu = { view: 'matchForm' }; state.scrollTop = true; render(); window.scrollTo(0, 0); return; }
    if (a === 'match-rel') { state.match.rel = el.dataset.v; state.match.pick = state.match.pick; renderView(); return; }
    if (a === 'match-pick') {
      state.match.pick = el.dataset.id;
      saveMatchDraftFromForm();
      renderView(); return;
    }
    if (a === 'mf-set') {
      saveMatchDraftFromForm();
      if (el.dataset.field === 'gender') state.match.newGender = el.dataset.val;
      if (el.dataset.field === 'cal') state.match.newCal = el.dataset.val;
      renderView(); return;
    }
    if (a === 'match-go') { doMatch(); return; }

    // ---- 편지 ----
    if (a === 'open-letter') { state.activeReadingId = 'letters'; state.fu = { view: 'letter', letterId: el.dataset.id }; state.scrollTop = true; render(); window.scrollTo(0, 0); return; }
    if (a === 'toggle-letter') { const k = el.dataset.k; state.letterSettings[k] = !state.letterSettings[k]; store.setJSON('ksd.letter.settings', state.letterSettings); renderView(); return; }

    // ---- 꿈 ----
    if (a === 'dream-go') { dreamGo(); return; }
    if (a === 'dream-chip') { dreamGo(el.dataset.q); return; }

    // ---- 이벤트 풀이 (전생 인연 · 무료) ----
    if (a === 'open-event') { openEvent(); return; }
    if (a === 'ev-pick') { evPick(el.dataset.slot, el.dataset.id); return; }
    if (a === 'ev-set') { evSet(el.dataset.slot, el.dataset.field, el.dataset.val); return; }
    if (a === 'ev-go') { evGo(); return; }
    if (a === 'ev-again') { ensureEv(); state.ev.result = null; state.ev.b = evDefaultSlot(null); state.scrollTop = true; render(); window.scrollTo(0, 0); return; }
    if (a === 'pl-share' || a === 'ev-share') {
      const r = state.ev && state.ev.result;
      if (r) shareTextOrCopy({ title: `수덕할머니 그림자사주 · 전생 인연 ${r.aName || ''} × ${r.bName || ''}`.trim(), text: r.shareText, url: APP_URL, okToast: '전생 인연 공유 문구를 복사했소. 단톡방에 붙여 넣어 보소.' });
      return;
    }
    if (a === 'share-summary') { if (state.sheet && state.sheet.text) shareTextOrCopy({ title: '수덕할머니 그림자사주 풀이 요약', text: state.sheet.text, url: APP_URL, okToast: '풀이 공유 문구를 복사했소.' }); return; }

    // ---- 대화 ----
    if (a === 'chat-chip') { chatSend(el.dataset.q); return; }
    if (a === 'chat-send') { chatSend(); return; }
    if (a === 'open-invite') { openSheet({ type: 'invite' }); return; }
    if (a === 'invite-success-test') { inviteSuccessTest(); return; }
    if (a === 'share-invite') {
      const c = ensureInvite();
      shareTextOrCopy({ title: '수덕할머니 그림자사주 — 무료 사주 한 판 보소', text: inviteShareText(c), url: APP_URL, okToast: '초대 링크·문구를 복사했소. 붙여 넣어 보소.' });
      return;
    }
    if (a === 'copy-code') { copyText(ensureInvite(), '초대 코드를 복사했소: ' + ensureInvite()); return; }
    if (a === 'copy-invite-text') { const c = ensureInvite(); copyText(inviteShareText(c), '초대 링크·문구를 복사했소.'); return; }
    if (a === 'apply-invite') { applyInvite(); return; }

    // ---- 내 정보 ----
    if (a === 'set-active') { state.activeId = el.dataset.id; saveIndex(); state.chatMsgs = []; state.chatMsgsKey = null; state.activeReadingId = null; state.ledgerTab = 'today'; state.fu = { view: 'board' }; closeSheet(); state.scrollTop = true; render(); toast(personLabel(activePerson()) + ' 장부를 폈다.'); return; }
    if (a === 'ask-del') { state.delArm = el.dataset.id; renderView(); return; }
    if (a === 'del-person') {
      const id = el.dataset.id;
      state.people = state.people.filter(p => p.id !== id);
      store.del('ksd.person.' + id); store.del('ksd.chat.' + id);
      if (state.activeId === id) state.activeId = state.people[0] ? state.people[0].id : null;
      state.delArm = null; state.chatMsgs = []; state.chatMsgsKey = null;
      saveIndex();
      if (!state.people.length) { state.onboarded = false; store.set('ksd.onboarded', '0'); showSplash(); return; }
      render(); toast('장부에서 지웠소.'); return;
    }
    if (a === 'add-person-open') { state.form = { gender: 'F', cal: 'solar', relation: '가족' }; openSheet({ type: 'addPerson' }); return; }
    if (a === 'ap-set') {
      state.form[el.dataset.field] = el.dataset.val;
      if (el.dataset.field === 'cal') refreshDaySelect('ap', el.dataset.val);
      $$('#ap-rel button').forEach(b => b.classList.toggle('on', b.dataset.val === state.form.relation));
      $$('#ap-gender button').forEach(b => b.classList.toggle('on', b.dataset.val === state.form.gender));
      $$('#ap-cal button').forEach(b => b.classList.toggle('on', b.dataset.val === state.form.cal));
      return;
    }
    if (a === 'add-person-submit') {
      const v = readDateFields('ap', state.form.cal);
      if (!v.ok) { toast(v.msg); return; }
      const tm = readTimeFields('ap');
      const p = { id: uid('p'), name: ($('#ap-name').value || '').trim().slice(0, 12), relation: state.form.relation, gender: state.form.gender, cal: state.form.cal, y: v.dt.y, m: v.dt.m, d: v.dt.d, time: tm.time, clock: tm.clock, createdAt: Date.now() };
      state.people.push(p); saveIndex(); store.setJSON('ksd.person.' + p.id, p);
      closeSheet(); render(); toast(personLabel(p) + ' — 장부에 적었소.');
      return;
    }
    if (a === 'reset-arm') { state.resetArm = true; renderView(); return; }
    if (a === 'reset-confirm') {
      // 장부 데이터 초기화 — 결제 자격(ksd.ent)·질문권(ksd.tickets)·초대(ksd.invite)·결제한 사람의 장부는
      // 그대로 두고, 대화(ksd.chat.*)·꿈풀이 기록·읽은 편지·미결제 사람 기록만 비운다. (후기 ksd_reviews 는 원래 손대지 않는다)
      const unlocked = unlockedMap();
      const paidPeople = state.people.filter(p => p && unlocked[p.id] === true);
      try { Object.keys(localStorage).filter(k => k.indexOf('ksd.') === 0).forEach(k => localStorage.removeItem(k)); } catch (e) {}
      // 남겨 둘 것 다시 적기
      store.setJSON('ksd.ent', state.ent);
      store.set('ksd.tickets', String(state.tickets));
      store.setJSON('ksd.invite', state.invite);
      if (paidPeople.length) {
        state.people = paidPeople;
        state.activeId = paidPeople[0].id;
        state.onboarded = true;
        paidPeople.forEach(p => store.setJSON('ksd.person.' + p.id, p));
        store.setJSON('ksd.people.index', state.people);
        store.set('ksd.activeId', state.activeId);
        store.set('ksd.onboarded', '1');
      } else {
        state.onboarded = false; state.people = []; state.activeId = null;
      }
      state.readLetters = [];
      state.letterSettings = { daily: true, term: true, birth: true, warn: true };
      state.chatMsgs = []; state.chatMsgsKey = null; state.chatDraft = '';
      state.chartCache = {};
      state.dream = { lastQuery: '', result: null, history: [] };
      state.resetArm = false; state.delArm = null;
      state.activeReadingId = null;
      if (paidPeople.length) {
        state.tab = 'fu'; state.fu = { view: 'board' }; state.ledgerTab = 'today';
        state.scrollTop = true;
        render();
        window.scrollTo(0, 0);
        toast(`대화·꿈풀이·미결제 기록을 비웠소. 결제한 장부와 질문권 ${state.tickets}개는 그대로 남아 있소.`);
        return;
      }
      state.ob = { gender: 'F', cal: 'solar' };
      const obY = $('#ob-year'), obN = $('#ob-name'), obT = $('#ob-time');
      if (obY) obY.value = ''; if (obN) obN.value = ''; if (obT) obT.value = '-1';
      populateObDateSelects(); renderObSegs(); populateTimeSelect();
      showSplash();
      toast(`사주 기록을 비웠소. 남은 질문권 ${state.tickets}개는 그대로 남아 있소.`);
      return;
    }
  }

  // ---------- 궁합 계산 ----------
  function saveMatchDraftFromForm() {
    const m = state.match;
    if ($('#mf-name')) m.newName = $('#mf-name').value;
    if ($('#mf-year')) {
      const raw = readRawDate('mf');
      m.newY = raw.y; m.newM = raw.m; m.newD = raw.d;
      m.newDate = (raw.y && raw.m && raw.d) ? `${raw.y}-${pad2(raw.m)}-${pad2(raw.d)}` : '';
    }
    if ($('#mf-time')) {
      const tm = readTimeFields('mf');
      m.newTime = tm.time; m.newClock = tm.clock;
    }
    if (!m.newGender) m.newGender = 'F';
    if (!m.newCal) m.newCal = 'solar';
  }
  function doMatch() {
    const m = state.match;
    let chartB;
    if (m.pick === 'new') {
      saveMatchDraftFromForm();
      const cal = m.newCal || 'solar';
      const v = readDateFields('mf', cal);
      if (!v.ok) { toast(v.msg); return; }
      m.newDate = v.str;
      const tm2 = readTimeFields('mf');
      const person = { id: 'guest', name: (m.newName || '').trim().slice(0, 12), label: (m.newName || '').trim() || '상대', relation: '지인', gender: m.newGender || 'F', cal, y: v.dt.y, m: v.dt.m, d: v.dt.d, time: tm2.time, clock: tm2.clock };
      chartB = SD.analyze(person);
    } else {
      chartB = getChartById(m.pick);
    }
    if (!chartB) { toast('상대를 골라 봐라.'); return; }
    m.chartB = chartB;
    m.relUsed = m.rel || 'love';
    state.activeReadingId = 'match';
    state.fu = { view: 'reading', menu: 'match' };
    state.scrollTop = true;
    render();
    window.scrollTo(0, 0);
  }

  // ---------- 시작 ----------
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
