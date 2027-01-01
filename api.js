/* ============================================================
   청양 수덕할머니 — 데이터 어댑터 (api.js)
   · 손님 후기(reviews) 읽기/쓰기를 UI(app.js)에서 떼어 둔 계층.
   · 지금은 이 기기의 localStorage(`ksd_reviews`) 모드로 동작한다.
   · 나중에 서버(Supabase)를 붙일 때는 index.html 에서 api.js 앞에
       <script>window.KSD_API_BASE = 'https://<project>.supabase.co/rest/v1';
               window.KSD_API_KEY  = '<anon key>';</script>
     를 넣기만 하면 같은 인터페이스 그대로 REST 호출로 바뀐다.
     (테이블 정의는 projects/kang-sudeok/supabase-schema.sql 참고)
   · 노출 API
       SD.api.TAGS / NICKNAMES / MIN_BODY / MAX_BODY / isRemote()
       SD.api.listSync()            → 캐시된 후기 배열 (최신순)
       SD.api.refresh()             → Promise<후기 배열>  (서버 또는 로컬에서 다시 읽음)
       SD.api.add(input)            → Promise<저장된 후기>  (검증 실패 시 {ok:false,msg})
       SD.api.summary(list)         → { count, avg, avgText, latest }
       SD.api.validate(input)       → { ok, value | msg }
   ============================================================ */
(function (root) {
  'use strict';
  const SD = root.SD = root.SD || {};

  const REVIEWS_KEY = 'ksd_reviews'; // localStorage 키 (기기 공용 · 장부 초기화와 무관)
  const TAGS = ['소름', '위로받음', '정확함', '명쾌함', '재방문'];
  const NICKNAMES = ['익명의 손님', '청양 아낙', '장부 펼친 이', '산골 친구', '수덕할머니 단골'];
  const MIN_BODY = 10;
  const MAX_BODY = 300;
  const MAX_NICK = 12;
  const CACHE_LIMIT = 100;

  // ---------- 실제 손님이 남긴 후기 (기본 후기 2건) ----------
  // 2027-01-01 카톡으로 받은 실제 사용 후기. 지어낸 후기가 아니며,
  // 1호는 이름·생년월일을 가린 캡처 사진(assets/review-trial-01.jpg)을,
  // 2호는 개인정보가 없는 풀이 화면 캡처 2장(assets/review-trial-02a.jpg · 02b.jpg)을 함께 싣는다.
  // 기기 localStorage(`ksd_reviews`)와 무관하게 모든 기기에 늘 보이고,
  // 손님이 새로 남긴 후기(localStorage)는 지우거나 덮어쓰지 않는다.
  const SEED_REVIEWS = [
    {
      id: 'real-01',
      rating: 5,
      tags: ['소름', '정확함'],
      nickname: '유* (20대 후반 · 여성)',
      badge: '실제 사용 후기',
      body: '평소에 사주 보는 걸 너무 좋아해서 찾아다니면서 많이 봤는데 이렇게 잘 맞는 건 처음인 것 같아요!!\n읽을수록 너무 잘 맞아서 깜짝 놀랐네요...\n특히 제 성향을 정확하게 나와서 진짜 너무 소름... 시간 가는 줄 모르고 읽었네요\n다른 분들도 꼭 느껴보셨으면 좋겠어요ㅠㅠ',
      photo: 'assets/review-trial-01.jpg',
      photo_alt: '실제 사용 후기 손님이 보낸 평생 팔자 풀이 화면 캡처 (이름·생년월일 가림)',
      date_text: '2027-01-01',
      verified_buyer: false,
      seeded: true,
      created_at: '2026-12-31T15:00:00.000Z'
    },
    {
      id: 'real-02',
      rating: 5,
      tags: [],
      nickname: '익명',
      badge: '실제 사용 후기',
      body: '내 팔자가 궁금해서 봤는데, 내 팔자를 써먹는 법까지 알려주는 곳은 처음이네요. 부족한 건 채우고 과한 건 다스리는 구체적인 방법까지! 지금껏 봤던 사주 중 가장 실용적이고 돈이 아깝지 않았어요.',
      photos: [
        {
          src: 'assets/review-trial-02a.jpg',
          alt: '실제 사용 후기 손님이 보낸 부족한 기운 채우는 비결 — 생활 개운법 화면 캡처'
        },
        {
          src: 'assets/review-trial-02b.jpg',
          alt: '실제 사용 후기 손님이 보낸 센 살 이겨내는 팁 — 복으로 돌려 쓰는 법 화면 캡처'
        }
      ],
      photo_note: '개인정보가 담기지 않은 풀이 화면 그대로다 · 손가락으로 밀어 내려 보시오',
      date_text: '2027-01-01',
      verified_buyer: false,
      seeded: true,
      created_at: '2026-12-31T16:40:00.000Z'
    }
  ];

  function apiBase() {
    const b = typeof root.KSD_API_BASE === 'string' ? root.KSD_API_BASE.trim() : '';
    return b.replace(/\/+$/, '');
  }
  function isRemote() { return !!apiBase(); }

  function lsGet(key, def) {
    try { const v = root.localStorage.getItem(key); return v === null ? def : JSON.parse(v); }
    catch (e) { return def; }
  }
  function lsSet(key, val) {
    try { root.localStorage.setItem(key, JSON.stringify(val)); return true; }
    catch (e) { return false; }
  }
  function headers(extra) {
    const h = { 'Content-Type': 'application/json' };
    const key = typeof root.KSD_API_KEY === 'string' ? root.KSD_API_KEY : '';
    if (key) { h.apikey = key; h.Authorization = 'Bearer ' + key; }
    return Object.assign(h, extra || {});
  }

  let cache = null;

  // ---------- 정리 / 검증 ----------
  function cleanTags(tags) {
    if (!Array.isArray(tags)) return [];
    const out = [];
    tags.forEach(t => { const s = String(t || '').replace(/^#/, '').trim(); if (TAGS.indexOf(s) >= 0 && out.indexOf(s) < 0) out.push(s); });
    return out;
  }
  function cleanNickname(v) {
    const s = String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, MAX_NICK);
    return s || NICKNAMES[0];
  }
  function cleanBody(v) {
    return String(v == null ? '' : v).replace(/\s+/g, ' ').trim();
  }
  function normalizeRow(r) {
    if (!r || typeof r !== 'object') return null;
    const rating = Math.round(Number(r.rating));
    if (!(rating >= 1 && rating <= 5)) return null;
    return {
      id: String(r.id || ('r_' + Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-3))),
      rating: rating,
      tags: cleanTags(r.tags),
      nickname: cleanNickname(r.nickname),
      body: cleanBody(r.body).slice(0, MAX_BODY),
      verified_buyer: !!r.verified_buyer,
      created_at: r.created_at || new Date().toISOString()
    };
  }
  function sortNewest(list) {
    return list.slice().sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));
  }
  // 기본 후기(SEED_REVIEWS)는 늘 목록에 합쳐 돌려준다 — 같은 id 가 이미 있으면 중복해 넣지 않는다.
  function withSeeds(list) {
    const out = Array.isArray(list) ? list.slice() : [];
    SEED_REVIEWS.forEach(function (s) {
      if (!out.some(function (r) { return r && r.id === s.id; })) out.push(s);
    });
    return sortNewest(out);
  }

  function validate(input) {
    const i = input || {};
    const rating = Number(i.rating);
    if (!(Number.isInteger(rating) && rating >= 1 && rating <= 5)) {
      return { ok: false, msg: '별점을 다섯 개 중에서 골라 주시오.' };
    }
    const body = cleanBody(i.body);
    if (body.length < MIN_BODY) {
      return { ok: false, msg: '후기는 ' + MIN_BODY + '자 이상 적어 주시오. (지금 ' + body.length + '자)' };
    }
    if (body.length > MAX_BODY) {
      return { ok: false, msg: '후기는 ' + MAX_BODY + '자까지 적을 수 있소. (지금 ' + body.length + '자)' };
    }
    return {
      ok: true,
      value: {
        rating: rating,
        tags: cleanTags(i.tags),
        nickname: cleanNickname(i.nickname),
        body: body,
        verified_buyer: !!i.verified_buyer
      }
    };
  }

  // ---------- 로컬 모드 ----------
  function readLocal() {
    const raw = lsGet(REVIEWS_KEY, []);
    if (!Array.isArray(raw)) return [];
    const out = [];
    raw.forEach(r => { const n = normalizeRow(r); if (n) out.push(n); });
    return sortNewest(out);
  }
  function writeLocal(list) {
    const trimmed = sortNewest(list).slice(0, CACHE_LIMIT);
    lsSet(REVIEWS_KEY, trimmed);
    cache = trimmed;
    return trimmed;
  }

  function listSync() {
    if (!cache) cache = isRemote() ? [] : readLocal();
    return withSeeds(cache);
  }

  async function refresh() {
    if (isRemote()) {
      const url = apiBase() + '/reviews?select=id,rating,tags,nickname,body,verified_buyer,created_at&order=created_at.desc&limit=' + CACHE_LIMIT;
      const res = await root.fetch(url, { headers: headers() });
      if (!res.ok) throw new Error('후기를 불러오지 못했소. (' + res.status + ')');
      const rows = await res.json();
      const list = sortNewest((Array.isArray(rows) ? rows : []).map(normalizeRow).filter(Boolean));
      cache = list;
      return withSeeds(list);
    }
    cache = readLocal();
    return withSeeds(cache);
  }

  async function add(input) {
    const v = validate(input);
    if (!v.ok) return v;
    const row = normalizeRow(Object.assign({ created_at: new Date().toISOString() }, v.value));
    if (isRemote()) {
      const res = await root.fetch(apiBase() + '/reviews', {
        method: 'POST',
        headers: headers({ Prefer: 'return=representation' }),
        body: JSON.stringify(v.value)
      });
      if (!res.ok) throw new Error('후기를 올리지 못했소. (' + res.status + ')');
      const data = await res.json();
      const saved = normalizeRow(Array.isArray(data) ? data[0] : data) || row;
      cache = sortNewest([saved].concat(cache || []));
      return { ok: true, review: saved, list: withSeeds(cache) };
    }
    const list = readLocal();
    list.unshift(row);
    writeLocal(list);
    return { ok: true, review: row, list: withSeeds(cache) };
  }

  // ---------- 집계 ----------
  function summary(list) {
    const arr = Array.isArray(list) ? list : [];
    const count = arr.length;
    if (!count) return { count: 0, avg: 0, avgText: '0.0', latest: null };
    let sum = 0;
    arr.forEach(r => { sum += Number(r.rating) || 0; });
    const avg = sum / count;
    return { count: count, avg: avg, avgText: avg.toFixed(1), latest: arr[0] || null };
  }

  SD.api = {
    TAGS: TAGS, NICKNAMES: NICKNAMES, MIN_BODY: MIN_BODY, MAX_BODY: MAX_BODY, MAX_NICK: MAX_NICK,
    REVIEWS_KEY: REVIEWS_KEY, SEED_REVIEWS: SEED_REVIEWS,
    isRemote: isRemote, listSync: listSync, refresh: refresh, add: add, validate: validate, summary: summary
  };
})(typeof window !== 'undefined' ? window : globalThis);
