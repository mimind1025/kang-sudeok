/* ============================================================
   청양 수덕할머니 — 명리 계산 엔진 (engine.js)
   · 1930~2030 음양력·24절기 만세력 (data.js 의 LUNAR_TBL / TERMS_TBL 사용)
   · 사주 원국, 십성·십이운성·지장간·공망·합충형파해·신살·용신·대운·세운·토정비결
   의존: data.js (LUNAR_TBL, TERMS_TBL 전역 상수)
   ============================================================ */
(function (root) {
  'use strict';
  const SD = root.SD = root.SD || {};

  // ===== 기본 상수 =====
  const STEMS = ['갑', '을', '병', '정', '무', '기', '경', '신', '임', '계'];
  const STEMS_HAN = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
  const BRANCHES = ['자', '축', '인', '묘', '진', '사', '오', '미', '신', '유', '술', '해'];
  const BRANCHES_HAN = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
  const ANIMALS = ['쥐', '소', '호랑이', '토끼', '용', '뱀', '말', '양', '원숭이', '닭', '개', '돼지'];
  const STEM_EL = ['목', '목', '화', '화', '토', '토', '금', '금', '수', '수'];
  const STEM_YY = [1, 0, 1, 0, 1, 0, 1, 0, 1, 0]; // 1 양, 0 음
  const BRANCH_EL = ['수', '토', '목', '목', '토', '화', '화', '토', '금', '금', '토', '수'];
  const BRANCH_YY = [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0];
  const BRANCH_MAIN_STEM = [9, 5, 0, 1, 4, 2, 3, 5, 6, 7, 4, 8]; // 지지 본기 천간
  const EL_ORDER = ['목', '화', '토', '금', '수'];
  const GEN_MAP = { '목': '화', '화': '토', '토': '금', '금': '수', '수': '목' };
  const CTRL_MAP = { '목': '토', '토': '수', '수': '화', '화': '금', '금': '목' };

  const UNSEONG_NAMES = ['장생', '목욕', '관대', '건록', '제왕', '쇠', '병', '사', '묘', '절', '태', '양'];
  const UNSEONG_START = [11, 6, 2, 9, 2, 9, 5, 0, 8, 3]; // 갑~계 장생지
  const JIJANGGAN = ['임·계', '계·신·기', '무·병·갑', '갑·을', '을·계·무', '무·경·병', '병·기·정', '정·을·기', '무·임·경', '경·신', '신·정·무', '무·갑·임'];
  const JIJANGGAN_STEMS = [
    [8, 9], [9, 7, 5], [4, 2, 0], [0, 1], [1, 9, 4], [4, 6, 2],
    [2, 5, 3], [3, 1, 5], [4, 8, 6], [6, 7], [7, 3, 4], [4, 0, 8]
  ];

  const TEN_ORDER = ['비견', '겁재', '식신', '상관', '편재', '정재', '편관', '정관', '편인', '정인'];
  const TEN_GROUP = { '비견': '비겁', '겁재': '비겁', '식신': '식상', '상관': '식상', '편재': '재성', '정재': '재성', '편관': '관성', '정관': '관성', '편인': '인성', '정인': '인성' };
  const TEN_HAN = { '비견': '比肩', '겁재': '劫財', '식신': '食神', '상관': '傷官', '편재': '偏財', '정재': '正財', '편관': '偏官', '정관': '正官', '편인': '偏印', '정인': '正印' };

  const HOUR_LABELS = ['자시(子時) 23~01시', '축시(丑時) 01~03시', '인시(寅時) 03~05시', '묘시(卯時) 05~07시', '진시(辰時) 07~09시', '사시(巳時) 09~11시', '오시(午時) 11~13시', '미시(未時) 13~15시', '신시(申時) 15~17시', '유시(酉時) 17~19시', '술시(戌時) 19~21시', '해시(亥時) 21~23시'];

  // ===== 출생지 — 진태양시 보정(분) =====
  // 대한민국 표준시(동경 135°)와 실제 그 지방의 태양시 차이를 분으로 뺀 값.
  const BIRTH_PLACES = [
    { key: 'kr', label: '대한민국 평균 / 잘 모름', short: '대한민국 평균', offset: -30 },
    { key: 'seoul', label: '서울·경기·인천', short: '서울·경기·인천', offset: -32 },
    { key: 'gangwon', label: '강원(춘천·강릉)', short: '강원', offset: -26 },
    { key: 'chungcheong', label: '충청(대전·청주·청양)', short: '충청', offset: -30 },
    { key: 'jeolla', label: '전라(전주·광주·목포)', short: '전라', offset: -34 },
    { key: 'gyeongsang', label: '경상(대구·울산·부산)', short: '경상', offset: -25 },
    { key: 'jeju', label: '제주', short: '제주', offset: -34 },
    { key: 'none', label: '해외 / 보정 안 함', short: '보정 안 함', offset: 0 }
  ];
  const BIRTH_PLACE_MAP = {};
  BIRTH_PLACES.forEach(b => { BIRTH_PLACE_MAP[b.key] = b; });
  function placeInfo(key) {
    return BIRTH_PLACE_MAP[key] || BIRTH_PLACE_MAP['kr'];
  }
  function pad2(n) { n = Math.abs(Math.round(n)); return (n < 10 ? '0' : '') + n; }
  function hhmmOf(mins) { mins = ((mins % 1440) + 1440) % 1440; return pad2(Math.floor(mins / 60)) + ':' + pad2(mins % 60); }

  // ===== 음양력 변환 =====
  function daysSince1900(y, m, d) {
    const dt = Date.UTC(y, m - 1, d);
    const base = Date.UTC(1900, 0, 1);
    return Math.round((dt - base) / 86400000);
  }
  function addDays1900(days) {
    const dt = new Date(Date.UTC(1900, 0, 1) + days * 86400000);
    return { y: dt.getUTCFullYear(), m: dt.getUTCMonth() + 1, d: dt.getUTCDate() };
  }
  function getYearMonths(y) {
    const row = LUNAR_TBL[y];
    if (!row) return [];
    const [nyDays, leap, mask] = row;
    const arr = [];
    let idx = 0;
    for (let m = 1; m <= 12; m++) {
      const len = ((mask >> idx) & 1) ? 30 : 29;
      arr.push({ m, isLeap: false, len });
      idx++;
      if (leap === m) {
        const llen = ((mask >> idx) & 1) ? 30 : 29;
        arr.push({ m, isLeap: true, len: llen });
        idx++;
      }
    }
    return arr;
  }
  function lunarToSolar(ly, lm, ld, isLeap) {
    const row = LUNAR_TBL[ly];
    if (!row) return null;
    let offset = row[0];
    const months = getYearMonths(ly);
    for (const mo of months) {
      if (mo.m === lm && mo.isLeap === !!isLeap) {
        const clampedDay = Math.min(ld, mo.len);
        return addDays1900(offset + clampedDay - 1);
      }
      offset += mo.len;
    }
    return null;
  }
  function solarToLunar(sy, sm, sd) {
    const target = daysSince1900(sy, sm, sd);
    let ly = sy;
    if (LUNAR_TBL[ly] && target < LUNAR_TBL[ly][0]) ly--;
    const row = LUNAR_TBL[ly];
    if (!row) return { y: sy, m: sm, d: sd, isLeap: false };
    let offset = row[0];
    const months = getYearMonths(ly);
    for (const mo of months) {
      if (target < offset + mo.len) {
        return { y: ly, m: mo.m, d: target - offset + 1, isLeap: mo.isLeap };
      }
      offset += mo.len;
    }
    return { y: sy, m: sm, d: sd, isLeap: false };
  }
  function lunarLeapMonth(y) {
    const row = LUNAR_TBL[y];
    return row ? row[1] : 0;
  }

  // ===== 십성 =====
  function getTenGod(dayStemIdx, targetStemIdx) {
    if (dayStemIdx === targetStemIdx) return '비견';
    const myEl = STEM_EL[dayStemIdx], tEl = STEM_EL[targetStemIdx];
    const sameYY = STEM_YY[dayStemIdx] === STEM_YY[targetStemIdx];
    if (myEl === tEl) return sameYY ? '비견' : '겁재';
    if (GEN_MAP[myEl] === tEl) return sameYY ? '식신' : '상관';
    if (CTRL_MAP[myEl] === tEl) return sameYY ? '편재' : '정재';
    if (CTRL_MAP[tEl] === myEl) return sameYY ? '편관' : '정관';
    if (GEN_MAP[tEl] === myEl) return sameYY ? '편인' : '정인';
    return '';
  }

  // ===== 사주 원국 계산 =====
  function calcSaju(p) {
    let solar = { y: p.y, m: p.m, d: p.d };
    let lunar;
    let calUsed = p.cal || 'solar';
    if (calUsed !== 'solar') {
      const s = lunarToSolar(p.y, p.m, p.d, calUsed === 'leap');
      if (s) {
        solar = s;
      } else {
        calUsed = 'solar';
      }
      lunar = { y: p.y, m: p.m, d: p.d, isLeap: calUsed === 'leap' };
    } else {
      lunar = solarToLunar(p.y, p.m, p.d);
    }

    const hourMap = [0, 2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22];
    const timeIdx = (typeof p.time === 'number' && p.time >= 0 && p.time <= 11) ? p.time : -1;
    // 정확한 시각(HH:MM)을 알려주면 그 시각으로, 모르면 기존 「시(時)」 칸(지지 구간의 가운데 시각)으로 계산한다.
    const clockStr = (typeof p.clock === 'string' && /^([01]?\d|2[0-3]):[0-5]\d$/.test(p.clock.trim())) ? p.clock.trim() : '';
    const hasClock = !!clockStr;
    const rawMin = hasClock ? (function () { const q = clockStr.split(':'); return (+q[0]) * 60 + (+q[1]); })() : (timeIdx >= 0 ? hourMap[timeIdx] * 60 : -1);
    // 출생지 진태양시 보정 — 출생지 미입력(기존 저장값)은 대한민국 평균(-30분)으로 안전 처리
    const placeKey = p.birthPlace && BIRTH_PLACE_MAP[p.birthPlace] ? p.birthPlace : 'kr';
    const place = placeInfo(placeKey);
    const offset = rawMin >= 0 ? place.offset : 0;
    let corrMin = rawMin >= 0 ? rawMin + offset : -1;
    let dayShift = 0;
    if (rawMin >= 0) {
      if (corrMin < 0) { corrMin += 1440; if (hasClock) dayShift = -1; }
      if (corrMin >= 1440) { corrMin -= 1440; if (hasClock) dayShift = +1; }
    }
    const hour = hasClock && corrMin >= 0 ? Math.floor(corrMin / 60) + (corrMin % 60) / 60 : (timeIdx >= 0 ? hourMap[timeIdx] : 12);
    const baseDays = daysSince1900(solar.y, solar.m, solar.d);
    const birthMins = (baseDays + dayShift) * 1440 + (corrMin >= 0 ? corrMin : hour * 60);

    const tCur = TERMS_TBL[solar.y];
    const tPrev = TERMS_TBL[solar.y - 1];
    const tNext = TERMS_TBL[solar.y + 1];

    // 년주: 입춘(1) 기준
    let sajuYear = solar.y;
    if (birthMins < tCur[1]) sajuYear--;
    const yStem = ((sajuYear - 4) % 10 + 10) % 10;
    const yBranch = ((sajuYear - 4) % 12 + 12) % 12;

    // 월주: 12절기 기준
    const termSeq = [
      { ts: tPrev ? tPrev[11] : 0, bIdx: 0, mOrder: 11, name: '대설' },
      { ts: tCur[0], bIdx: 1, mOrder: 12, name: '소한' },
      { ts: tCur[1], bIdx: 2, mOrder: 1, name: '입춘' },
      { ts: tCur[2], bIdx: 3, mOrder: 2, name: '경칩' },
      { ts: tCur[3], bIdx: 4, mOrder: 3, name: '청명' },
      { ts: tCur[4], bIdx: 5, mOrder: 4, name: '입하' },
      { ts: tCur[5], bIdx: 6, mOrder: 5, name: '망종' },
      { ts: tCur[6], bIdx: 7, mOrder: 6, name: '소서' },
      { ts: tCur[7], bIdx: 8, mOrder: 7, name: '입추' },
      { ts: tCur[8], bIdx: 9, mOrder: 8, name: '백로' },
      { ts: tCur[9], bIdx: 10, mOrder: 9, name: '한로' },
      { ts: tCur[10], bIdx: 11, mOrder: 10, name: '입동' },
      { ts: tCur[11], bIdx: 0, mOrder: 11, name: '대설' },
      { ts: tNext ? tNext[0] : 9e9, bIdx: 1, mOrder: 12, name: '소한' }
    ];
    let curTermIdx = 0;
    for (let i = 0; i < termSeq.length - 1; i++) {
      if (birthMins >= termSeq[i].ts && birthMins < termSeq[i + 1].ts) { curTermIdx = i; break; }
    }
    const mBranch = termSeq[curTermIdx].bIdx;
    const mOrder = termSeq[curTermIdx].mOrder;
    const yinStem = [2, 4, 6, 8, 0][yStem % 5];
    const mStem = (yinStem + mOrder - 1) % 10;

    // 일주: 2000-01-01 = 무오(54)
    const dIdx = ((54 + ((baseDays + dayShift) - daysSince1900(2000, 1, 1))) % 60 + 60) % 60;
    const dStem = dIdx % 10;
    const dBranch = dIdx % 12;

    // 시주
    let hStem = -1, hBranch = -1;
    if (hasClock) {
      // 진태양시로 보정한 시각의 時支 — 자시 23~01, 축시 01~03 … (60분을 더해 23시도 자시로 묶는다)
      hBranch = Math.floor((((corrMin + 60) % 1440) + 1440) % 1440 / 120);
      const ziStemC = [0, 2, 4, 6, 8][dStem % 5];
      hStem = (ziStemC + hBranch) % 10;
    } else if (timeIdx >= 0) {
      hBranch = timeIdx;
      const ziStem = [0, 2, 4, 6, 8][dStem % 5];
      hStem = (ziStem + hBranch) % 10;
    }
    const trueSolar = {
      placeKey: placeKey, placeLabel: place.label, placeShort: place.short, offset: offset,
      clock: hasClock ? clockStr : '', hasClock: hasClock, dayShift: dayShift,
      rawMin: rawMin, corrMin: corrMin,
      corrClock: corrMin >= 0 ? hhmmOf(corrMin) : '',
      branch: hBranch,
      note: corrMin >= 0 ? (offset === 0 ? (place.short + ' · 보정 없음 → ' + hhmmOf(corrMin)) : (place.short + ' 기준 ' + (offset < 0 ? '-' : '+') + Math.abs(offset) + '분 진태양시 보정 → ' + hhmmOf(corrMin))) : ''
    };

    // 대운: 양년남 / 음년여 순행, 음년남 / 양년여 역행
    const yYang = STEM_YY[yStem] === 1;
    const isMale = p.gender === 'M';
    const forward = (yYang && isMale) || (!yYang && !isMale);
    const diffMins = forward
      ? (termSeq[curTermIdx + 1].ts - birthMins)
      : (birthMins - termSeq[curTermIdx].ts);
    let daeunAge = Math.round(diffMins / (3 * 1440));
    if (daeunAge < 1) daeunAge = 1;
    if (daeunAge > 10) daeunAge = 10;

    const daeunList = [];
    for (let i = 1; i <= 9; i++) {
      const step = forward ? i : -i;
      const ds = ((mStem + step) % 10 + 10) % 10;
      const db = ((mBranch + step) % 12 + 12) % 12;
      const startAge = daeunAge + (i - 1) * 10;
      const startYear = solar.y + startAge - 1;
      daeunList.push({
        idx: i, age: startAge, year: startYear, stem: ds, branch: db,
        tenS: getTenGod(dStem, ds),
        tenB: getTenGod(dStem, BRANCH_MAIN_STEM[db])
      });
    }

    // 오행 카운트 (천간·지지 글자 그대로)
    const oh = { '목': 0, '화': 0, '토': 0, '금': 0, '수': 0 };
    const chars = [{ s: yStem, b: yBranch }, { s: mStem, b: mBranch }, { s: dStem, b: dBranch }];
    if (hStem >= 0) chars.push({ s: hStem, b: hBranch });
    chars.forEach(c => { oh[STEM_EL[c.s]]++; oh[BRANCH_EL[c.b]]++; });

    // 오행 가중치(지장간 포함) — 세밀 판단용
    const ohW = { '목': 0, '화': 0, '토': 0, '금': 0, '수': 0 };
    chars.forEach((c, i) => {
      const wS = i === 2 ? 1.0 : 1.0;
      ohW[STEM_EL[c.s]] += wS;
      const hs = JIJANGGAN_STEMS[c.b] || [];
      hs.forEach((st, k) => { ohW[STEM_EL[st]] += k === 0 ? 1.0 : (k === 1 ? 0.45 : 0.25); });
    });

    const curYear = 2026;
    const curAge = curYear - solar.y + 1;
    let curDaeun = daeunList.find(d => curAge >= d.age && curAge < d.age + 10);
    if (!curDaeun) curDaeun = curAge < daeunList[0].age ? daeunList[0] : daeunList[daeunList.length - 1];

    return {
      name: p.name || '',
      gender: p.gender === 'M' ? 'M' : 'F',
      solar, lunar, time: hBranch >= 0 ? hBranch : timeIdx, calUsed,
      clock: hasClock ? clockStr : '', birthPlace: placeKey, trueSolar,
      y: { s: yStem, b: yBranch },
      m: { s: mStem, b: mBranch },
      d: { s: dStem, b: dBranch },
      h: hStem >= 0 ? { s: hStem, b: hBranch } : null,
      oh, ohW, daeunAge, daeunList, curDaeun, forward,
      age2027: 2027 - lunar.y + 1,
      curAge,
      sajuYear, monthTerm: termSeq[curTermIdx].name
    };
  }

  // ===== 오늘의 일진 · 월건 · 년건 =====
  function getGanzhiDay(y, m, d) {
    const dIdx = ((54 + (daysSince1900(y, m, d) - daysSince1900(2000, 1, 1))) % 60 + 60) % 60;
    return { idx: dIdx, s: dIdx % 10, b: dIdx % 12 };
  }
  function getYearGanzhi(y) {
    return { s: ((y - 4) % 10 + 10) % 10, b: ((y - 4) % 12 + 12) % 12 };
  }
  function getMonthGanzhi(y, m, d) {
    const mins = daysSince1900(y, m, d) * 1440 + 12 * 60;
    const tCur = TERMS_TBL[y];
    const tPrev = TERMS_TBL[y - 1];
    const tNext = TERMS_TBL[y + 1];
    if (!tCur) return null;
    const seq = [
      { ts: tPrev ? tPrev[11] : 0, b: 0, o: 11 }, { ts: tCur[0], b: 1, o: 12 }, { ts: tCur[1], b: 2, o: 1 },
      { ts: tCur[2], b: 3, o: 2 }, { ts: tCur[3], b: 4, o: 3 }, { ts: tCur[4], b: 5, o: 4 }, { ts: tCur[5], b: 6, o: 5 },
      { ts: tCur[6], b: 7, o: 6 }, { ts: tCur[7], b: 8, o: 7 }, { ts: tCur[8], b: 9, o: 8 }, { ts: tCur[9], b: 10, o: 9 },
      { ts: tCur[10], b: 11, o: 10 }, { ts: tCur[11], b: 0, o: 11 }, { ts: tNext ? tNext[0] : 9e9, b: 1, o: 12 }
    ];
    let ci = 0;
    for (let i = 0; i < seq.length - 1; i++) { if (mins >= seq[i].ts && mins < seq[i + 1].ts) { ci = i; break; } }
    let yy = y;
    if (mins < tCur[1]) yy = y - 1;
    const ys = ((yy - 4) % 10 + 10) % 10;
    const yinStem = [2, 4, 6, 8, 0][ys % 5];
    const ms = (yinStem + seq[ci].o - 1) % 10;
    return { s: ms, b: seq[ci].b };
  }
  function getTermList24(y) {
    const tCur = TERMS_TBL[y];
    if (!tCur) return [];
    const names12 = ['소한', '입춘', '경칩', '청명', '입하', '망종', '소서', '입추', '백로', '한로', '입동', '대설'];
    const mid = ['대한', '우수', '춘분', '곡우', '소만', '하지', '대서', '처서', '추분', '상강', '소설', '동지'];
    const out = [];
    for (let i = 0; i < 12; i++) {
      out.push({ name: names12[i], ts: tCur[i] });
      const next = i < 11 ? tCur[i + 1] : (TERMS_TBL[y + 1] ? TERMS_TBL[y + 1][0] : tCur[11] + 22000);
      out.push({ name: mid[i], ts: Math.round((tCur[i] + next) / 2) });
    }
    return out.sort((a, b) => a.ts - b.ts);
  }
  function tsToDate(ts) {
    const days = Math.floor(ts / 1440);
    return addDays1900(days);
  }

  // ===== 토정비결 2027 (정미년) =====
  function calcTojeong(saju) {
    const { y: ly, m: lm, d: ld } = saju.lunar;
    const age = 2027 - ly + 1;
    const taese2027 = 19;
    let sang = (age + taese2027) % 8;
    if (sang === 0) sang = 8;
    const months2027 = getYearMonths(2027);
    const mo = months2027.find(x => x.m === lm && !x.isLeap) || months2027.find(x => x.m === lm) || { len: 29 };
    const mStem27 = (8 + lm - 1) % 10;
    const mBranch27 = (2 + lm - 1) % 12;
    const sPrior = [9, 8, 7, 6, 5, 9, 8, 7, 6, 5];
    const bPrior = [9, 8, 7, 6, 5, 4, 9, 8, 7, 6, 5, 4];
    const wolgeonSu = (sPrior[mStem27] || 0) + (bPrior[mBranch27] || 0);
    let jung = (mo.len + wolgeonSu) % 6;
    if (jung === 0) jung = 6;
    const useDay = Math.min(ld, mo.len);
    const s27 = lunarToSolar(2027, lm, useDay, false) || lunarToSolar(2027, lm, 1, false);
    const dIdx27 = ((54 + (daysSince1900(s27.y, s27.m, s27.d) - daysSince1900(2000, 1, 1))) % 60 + 60) % 60;
    const bTaese = [11, 13, 10, 10, 13, 9, 9, 13, 12, 12, 13, 11];
    const iljinSu = sPrior[dIdx27 % 10] + bTaese[dIdx27 % 12] - 2;
    let ha = (ld + iljinSu) % 3;
    if (ha === 0) ha = 3;
    return { code: `${sang}${jung}${ha}`, sang, jung, ha, age };
  }

  // ===== 12운성 / 신살 =====
  function get12Unseong(dStem, branch) {
    const start = UNSEONG_START[dStem];
    const isYang = STEM_YY[dStem] === 1;
    const diff = isYang ? ((branch - start + 12) % 12) : ((start - branch + 12) % 12);
    return UNSEONG_NAMES[diff];
  }

  const GUIIN_MAP = { 0: [1, 7], 4: [1, 7], 6: [1, 7], 1: [0, 8], 5: [0, 8], 2: [9, 11], 3: [9, 11], 8: [3, 5], 9: [3, 5], 7: [2, 6] };
  const MUNCHANG = [5, 6, 8, 9, 8, 9, 11, 0, 2, 3];
  const HONGYEOM = [6, 6, 2, 7, 4, 4, 10, 9, 0, 8];
  const YANGIN = [3, 4, 6, 7, 6, 7, 9, 10, 0, 1]; // 甲卯 乙辰 丙午 丁未 戊午 己未 庚酉 辛戌 壬子 癸丑

  function getShinsalForBranch(saju, branch) {
    const tags = [];
    const ds = saju.d.s, db = saju.d.b, yb = saju.y.b;
    if ((GUIIN_MAP[ds] || []).includes(branch)) tags.push('천을귀인');
    if (MUNCHANG[ds] === branch) tags.push('문창귀인');
    if (HONGYEOM[ds] === branch) tags.push('홍염살');
    if (YANGIN[ds] === branch) tags.push('양인살');
    const checkTriad = (baseB) => {
      const g = baseB % 4;
      const dohwa = [9, 6, 3, 0][g];
      const yeokma = [2, 11, 8, 5][g];
      const hwagae = [4, 1, 10, 7][g];
      if (branch === dohwa && !tags.includes('도화살')) tags.push('도화살');
      if (branch === yeokma && !tags.includes('역마살')) tags.push('역마살');
      if (branch === hwagae && !tags.includes('화개살')) tags.push('화개살');
    };
    checkTriad(yb);
    checkTriad(db);
    return tags;
  }
  function getSpecialIlju(saju) {
    const ilju = STEMS[saju.d.s] + BRANCHES[saju.d.b];
    const list = [];
    if (['갑진', '을미', '병술', '정축', '무진', '임술', '계축'].includes(ilju)) list.push('백호대살');
    if (['경진', '경술', '임진', '임술', '무진', '무술'].includes(ilju)) list.push('괴강살');
    return list;
  }

  const GEUMUN_PAIRS = [[0, 9], [1, 6], [2, 7], [3, 8], [4, 11], [5, 10]];
  const WONJIN_PAIRS = [[0, 7], [1, 6], [2, 9], [3, 8], [4, 11], [5, 10]];
  const CHEONDEOK = { 2: { t: 's', v: 3 }, 3: { t: 'b', v: 8 }, 4: { t: 's', v: 8 }, 5: { t: 's', v: 7 }, 6: { t: 'b', v: 11 }, 7: { t: 's', v: 0 }, 8: { t: 's', v: 9 }, 9: { t: 'b', v: 2 }, 10: { t: 's', v: 2 }, 11: { t: 's', v: 1 }, 0: { t: 'b', v: 5 }, 1: { t: 's', v: 6 } };
  // 학당귀인 = 일간의 장생지(長生支), 태극귀인·금여록·암록 (일간/년간 기준)
  const TAEKEUK = { 0: [0, 6], 1: [0, 6], 2: [3, 9], 3: [3, 9], 4: [1, 4, 7, 10], 5: [1, 4, 7, 10], 6: [2, 11], 7: [2, 11], 8: [5, 8], 9: [5, 8] };
  const GEUMYEO = [4, 5, 5, 7, 7, 8, 10, 11, 1, 3]; // 甲辰 乙巳 丙巳 丁未 戊未 己申 庚戌 辛亥 壬丑 癸卯
  const AMROK = [11, 10, 8, 7, 8, 7, 5, 4, 2, 1]; // 甲亥 乙戌 丙申 丁未 戊申 己未 庚巳 辛辰 壬寅 癸丑
  const HYEONCHIM_STEM = [0, 7]; // 甲·辛
  const HYEONCHIM_BRANCH = [3, 6, 8, 9]; // 卯·午·申·酉
  const GORAN_ILJU = ['갑인', '을사', '병오', '정사', '무오', '무신', '신해', '임자', '계사'];
  function goSinOf(yearBranch) {
    const g = [[2, 3, 4, 5], [5, 6, 7, 8], [8, 9, 10, 11], [11, 0, 1, 2]].find(g => g.includes(yearBranch));
    if (!g) return null;
    const idx = g.indexOf(yearBranch);
    return { gosin: [5, 8, 11, 2][idx], guasok: [1, 4, 7, 10][idx] };
  }

  function getShinsalDetailed(saju) {
    const pillars = [{ key: 'y', label: '년주' }, { key: 'm', label: '월주' }, { key: 'd', label: '일주' }];
    if (saju.h) pillars.push({ key: 'h', label: '시주' });
    const list = []; // {name, where: [labels], kind: '길'|'흉'|'중'}
    const add = (name, where, kind) => {
      const hit = list.find(x => x.name === name);
      if (hit) { where.forEach(w => { if (!hit.where.includes(w)) hit.where.push(w); }); }
      else list.push({ name, where: where.slice(), kind });
    };
    const kindOf = { '천을귀인': '길', '문창귀인': '길', '천덕귀인': '길', '월덕귀인': '길', '도화살': '중', '역마살': '중', '화개살': '중', '홍염살': '중', '양인살': '흉', '백호대살': '흉', '괴강살': '중', '귀문관살': '흉', '원진살': '흉' };
    pillars.forEach(pl => {
      const p = saju[pl.key];
      getShinsalForBranch(saju, p.b).forEach(n => add(n, [pl.label], kindOf[n] || '중'));
    });
    getSpecialIlju(saju).forEach(n => add(n, ['일주'], kindOf[n] || '흉'));
    // 천덕·월덕 (월지 기준)
    const mb = saju.m.b;
    const cd = CHEONDEOK[mb];
    if (cd) {
      pillars.forEach(pl => {
        const p = saju[pl.key];
        if (cd.t === 's' && pl.key !== 'd' && p.s === cd.v) add('천덕귀인', [pl.label], '길');
        if (cd.t === 's' && pl.key === 'd' && p.s === cd.v) add('천덕귀인', ['일간'], '길');
        if (cd.t === 'b' && p.b === cd.v) add('천덕귀인', [pl.label], '길');
      });
    }
    const woldeokStem = [[2, 6, 10], [8, 0, 4], [11, 3, 7], [5, 9, 1]].find(g => g.includes(mb));
    if (woldeokStem) {
      const targetStem = [2, 8, 0, 6][[[2, 6, 10], [8, 0, 4], [11, 3, 7], [5, 9, 1]].findIndex(g => g.includes(mb))];
      pillars.forEach(pl => {
        const p = saju[pl.key];
        if (p.s === targetStem) add('월덕귀인', [pl.label], '길');
      });
    }
    // 귀문관살 · 원진살 (원국 지지 사이)
    for (let i = 0; i < pillars.length; i++) {
      for (let j = i + 1; j < pillars.length; j++) {
        const a = saju[pillars[i].key].b, b = saju[pillars[j].key].b;
        if (a === b) continue;
        if (GEUMUN_PAIRS.some(([x, y]) => (x === a && y === b) || (x === b && y === a))) add('귀문관살', [pillars[i].label, pillars[j].label], '흉');
        if (WONJIN_PAIRS.some(([x, y]) => (x === a && y === b) || (x === b && y === a))) add('원진살', [pillars[i].label, pillars[j].label], '흉');
      }
    }
    // 현침살 — 뾰족한 글자(甲·辛·卯·午·申·酉)가 기둥에 있으면
    pillars.forEach(pl => {
      const p = saju[pl.key];
      if (HYEONCHIM_STEM.includes(p.s) || HYEONCHIM_BRANCH.includes(p.b)) add('현침살', [pl.label], '중');
    });
    // 학당귀인 — 일간의 장생지
    const hs = UNSEONG_START[saju.d.s];
    pillars.forEach(pl => { if (saju[pl.key].b === hs) add('학당귀인', [pl.label], '길'); });
    // 태극귀인 — 년간·일간 기준
    [saju.y.s, saju.d.s].forEach(st => {
      (TAEKEUK[st] || []).forEach(tb => {
        pillars.forEach(pl => { if (saju[pl.key].b === tb) add('태극귀인', [pl.label], '길'); });
      });
    });
    // 금여록 · 암록 — 일간 기준
    pillars.forEach(pl => {
      const p = saju[pl.key];
      if (p.b === GEUMYEO[saju.d.s]) add('금여록', [pl.label], '길');
      if (p.b === AMROK[saju.d.s]) add('암록', [pl.label], '길');
    });
    // 고신살 · 과숙살 — 년지 삼합군 기준
    const gs = goSinOf(saju.y.b);
    if (gs) {
      pillars.forEach(pl => {
        if (saju[pl.key].b === gs.gosin) add('고신살', [pl.label], '흉');
        if (saju[pl.key].b === gs.guasok) add('과숙살', [pl.label], '흉');
      });
    }
    // 고란살 — 일주가 해당하면
    if (GORAN_ILJU.includes(STEMS[saju.d.s] + BRANCHES[saju.d.b])) add('고란살', ['일주'], '흉');
    // 공망도 살(煞) 감별에 함께 올린다 (실제 공망에 걸린 자리)
    const diff = (saju.d.b - saju.d.s + 12) % 12;
    const gmSet = [(diff + 10) % 12, (diff + 11) % 12];
    pillars.forEach(pl => { if (gmSet.includes(saju[pl.key].b)) add('공망', [pl.label], '흉'); });
    return list;
  }

  // 살(煞)과 귀인(貴人)을 무게로 감별
  const SAL_NAMES = ['백호대살', '괴강살', '양인살', '귀문관살', '원진살', '현침살', '홍염살', '도화살', '역마살', '화개살', '공망', '고란살', '고신살', '과숙살'];
  const SAL_WEIGHT = { '백호대살': 5, '괴강살': 5, '양인살': 5, '귀문관살': 5, '원진살': 3, '현침살': 3, '홍염살': 2, '도화살': 3, '역마살': 3, '화개살': 2, '공망': 4, '고란살': 5, '고신살': 3, '과숙살': 3 };
  const GUIIN_NAMES = ['천을귀인', '천덕귀인', '월덕귀인', '문창귀인', '학당귀인', '태극귀인', '금여록', '암록'];
  const GUIIN_WEIGHT = { '천을귀인': 6, '천덕귀인': 5, '월덕귀인': 4, '문창귀인': 4, '학당귀인': 4, '태극귀인': 3, '금여록': 3, '암록': 3 };
  function classifyShinsal(shinsal) {
    const sal = shinsal.filter(x => SAL_NAMES.includes(x.name)).map(x => ({ ...x, weight: (SAL_WEIGHT[x.name] || 1) + (x.name === '괴강살' || x.name === '백호대살' ? 1 : 0) + (x.where.includes('일주') ? 1 : 0) })).sort((a, b) => b.weight - a.weight);
    const guiin = shinsal.filter(x => GUIIN_NAMES.includes(x.name)).map(x => ({ ...x, weight: (GUIIN_WEIGHT[x.name] || 1) + (x.where.includes('일주') ? 1 : 0) })).sort((a, b) => b.weight - a.weight);
    return { sal, guiin };
  }

  // ===== 공망 =====
  function analyzeGongmang(saju) {
    const diff = (saju.d.b - saju.d.s + 12) % 12;
    const gm1 = (diff + 10) % 12;
    const gm2 = (diff + 11) % 12;
    const gmSet = [gm1, gm2];
    const targets = [
      { key: '년지', p: saju.y },
      { key: '월지', p: saju.m },
      { key: '일지', p: saju.d }
    ];
    if (saju.h) targets.push({ key: '시지', p: saju.h });
    const hits = targets.filter(t => gmSet.includes(t.p.b)).map(t => t.key);
    const allBranches = [saju.y.b, saju.m.b, saju.d.b].concat(saju.h ? [saju.h.b] : []);
    const yukMap = [1, 0, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2];
    const haegong = gmSet.map(b => allBranches.some(ob => ob !== b && (ob === (b + 6) % 12 || ob === yukMap[b])) && allBranches.includes(b));
    const nextGmYears = [];
    for (let y = 2026; y <= 2037; y++) {
      const yb = ((y - 4) % 12 + 12) % 12;
      if (gmSet.includes(yb)) {
        const ys = ((y - 4) % 10 + 10) % 10;
        nextGmYears.push({ year: y, ganzhi: `${STEMS[ys]}${BRANCHES[yb]}` });
      }
    }
    return { gm1, gm2, gmSet, hits, haegong, nextGmYears };
  }
  function gongmangOfGanzhi(s, b) {
    const diff = (b - s + 12) % 12;
    return [(diff + 10) % 12, (diff + 11) % 12];
  }

  // ===== 지지 관계 (합·충·형·파·해) =====
  const YUK_MAP = [1, 0, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2];
  const PA_PAIRS = [[0, 9], [1, 4], [2, 11], [3, 6], [5, 8], [7, 10]];
  const HAE_PAIRS = [[0, 7], [1, 6], [2, 5], [3, 4], [8, 11], [9, 10]];
  const HYUNG_PAIRS = [[2, 5], [5, 8], [2, 8], [1, 10], [10, 7], [1, 7], [0, 3]];
  const SELF_HYUNG = [4, 6, 9, 11];
  const SAMHAP_GROUPS = [
    { name: '인오술(화국)', members: [2, 6, 10], el: '화' },
    { name: '사유축(금국)', members: [5, 9, 1], el: '금' },
    { name: '신자진(수국)', members: [8, 0, 4], el: '수' },
    { name: '해묘미(목국)', members: [11, 3, 7], el: '목' }
  ];
  const hasPair = (pairs, a, b) => pairs.some(([x, y]) => (x === a && y === b) || (x === b && y === a));

  function branchRelBetween(a, b) {
    const out = [];
    if (a === b) { if (SELF_HYUNG.includes(a)) out.push('형'); return out; }
    if (YUK_MAP[a] === b) out.push('육합');
    if ((a + 6) % 12 === b) out.push('충');
    if (hasPair(HYUNG_PAIRS, a, b)) out.push('형');
    if (hasPair(PA_PAIRS, a, b)) out.push('파');
    if (hasPair(HAE_PAIRS, a, b)) out.push('해');
    if (SAMHAP_GROUPS.some(g => g.members.includes(a) && g.members.includes(b))) out.push('반합');
    return out;
  }

  function analyzeBranchRelations(saju) {
    const list = [{ pos: '년지', b: saju.y.b }, { pos: '월지', b: saju.m.b }, { pos: '일지', b: saju.d.b }];
    if (saju.h) list.push({ pos: '시지', b: saju.h.b });
    const relations = [];
    for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length; j++) {
        const A = list[i], B = list[j];
        const kinds = branchRelBetween(A.b, B.b).filter(k => k !== '반합');
        kinds.forEach(k => {
          relations.push({ type: k, pairLabel: `${A.pos}(${BRANCHES[A.b]}) · ${B.pos}(${BRANCHES[B.b]})`, a: A.b, b: B.b, charPair: `${BRANCHES[A.b]}${BRANCHES[B.b]}` });
        });
      }
    }
    const branchSet = new Set(list.map(x => x.b));
    SAMHAP_GROUPS.forEach(g => {
      const matched = g.members.filter(m => branchSet.has(m));
      if (matched.length === 3) relations.unshift({ type: '삼합', pairLabel: g.name, el: g.el, members: matched });
      else if (matched.length === 2 && matched.includes(g.members[1])) relations.push({ type: '반합', pairLabel: matched.map(m => BRANCHES[m]).join('·'), el: g.el });
    });
    return relations;
  }

  // 천간 합 · 충
  function analyzeStemRelations(saju) {
    const list = [{ pos: '년간', s: saju.y.s }, { pos: '월간', s: saju.m.s }, { pos: '일간', s: saju.d.s }];
    if (saju.h) list.push({ pos: '시간', s: saju.h.s });
    const stemHap = { 0: 5, 5: 0, 1: 6, 6: 1, 2: 7, 7: 2, 3: 8, 8: 3, 4: 9, 9: 4 };
    const out = [];
    for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length; j++) {
        const A = list[i], B = list[j];
        if (stemHap[A.s] === B.s) out.push({ type: '천간합', pair: `${A.pos}(${STEMS[A.s]})·${B.pos}(${STEMS[B.s]})`, a: A.s, b: B.s });
        if ((A.s + 6) % 10 === B.s || (B.s + 6) % 10 === A.s) out.push({ type: '천간충', pair: `${A.pos}(${STEMS[A.s]})·${B.pos}(${STEMS[B.s]})`, a: A.s, b: B.s });
      }
    }
    return out;
  }

  // ===== 십성 분포 · 신강/신약 =====
  function addTen(c, t) {
    if (t === '비견' || t === '겁재') c.비겁++;
    else if (t === '식신' || t === '상관') c.식상++;
    else if (t === '편재' || t === '정재') c.재성++;
    else if (t === '편관' || t === '정관') c.관성++;
    else if (t === '편인' || t === '정인') c.인성++;
  }
  function analyzeTenProfile(saju) {
    const ds = saju.d.s;
    const counts = { 비겁: 0, 식상: 0, 재성: 0, 관성: 0, 인성: 0 };
    const detail = { '비견': 0, '겁재': 0, '식신': 0, '상관': 0, '편재': 0, '정재': 0, '편관': 0, '정관': 0, '편인': 0, '정인': 0 };
    const pillars = [saju.y, saju.m, saju.d].concat(saju.h ? [saju.h] : []);
    pillars.forEach((p, idx) => {
      if (idx !== 2) { const t = getTenGod(ds, p.s); addTen(counts, t); detail[t]++; }
      const tb = getTenGod(ds, BRANCH_MAIN_STEM[p.b]); addTen(counts, tb); detail[tb]++;
    });
    const myEl = STEM_EL[ds];
    const monthEl = BRANCH_EL[saju.m.b];
    const helpEl = Object.keys(GEN_MAP).find(k => GEN_MAP[k] === myEl);
    let support = counts.비겁 + counts.인성;
    if (monthEl === myEl || monthEl === helpEl) support += 1.5;
    const total = saju.h ? 7 : 5;
    const strength = support >= total * 0.52 ? '신강(身強)' : support <= total * 0.36 ? '신약(身弱)' : '중화(中和)';
    const strengthKey = strength.startsWith('신강') ? '강' : strength.startsWith('신약') ? '약' : '중';
    const deukryeong = (monthEl === myEl || monthEl === helpEl);
    const deukji = [saju.y.b, saju.m.b, saju.d.b, saju.h ? saju.h.b : -1].some(b => b >= 0 && [STEM_EL[BRANCH_MAIN_STEM[b]]].includes(myEl)) || (saju.d.b >= 0 && [0, 4, 6, 9, 11].includes(saju.d.b) && STEM_EL[BRANCH_MAIN_STEM[saju.d.b]] === myEl);
    const helper = STEM_EL[saju.y.s] === helpEl || STEM_EL[saju.y.s] === myEl || STEM_EL[saju.m.s] === helpEl || STEM_EL[saju.m.s] === myEl || (saju.h && (STEM_EL[saju.h.s] === helpEl || STEM_EL[saju.h.s] === myEl));
    return { counts, detail, strength, strengthKey, myEl, helpEl, support, total, deukryeong, deukji, helper, monthEl };
  }

  function analyzeYongsin(saju, prof) {
    const { myEl, strengthKey } = prof;
    const mb = saju.m.b;
    const isWinter = [11, 0, 1].includes(mb);
    const isSummer = [5, 6, 7].includes(mb);
    const helpEl = Object.keys(GEN_MAP).find(k => GEN_MAP[k] === myEl);
    const outEl = GEN_MAP[myEl];
    const wealthEl = CTRL_MAP[myEl];
    const officerEl = Object.keys(CTRL_MAP).find(k => CTRL_MAP[k] === myEl);
    let yong, hee, gi, gu;
    if (strengthKey === '강') {
      yong = saju.oh[outEl] === 0 ? outEl : (saju.oh[wealthEl] <= saju.oh[officerEl] ? wealthEl : outEl);
      hee = (yong === outEl) ? wealthEl : outEl;
      gi = myEl; gu = helpEl;
    } else if (strengthKey === '약') {
      yong = saju.oh[helpEl] <= saju.oh[myEl] ? helpEl : myEl;
      hee = (yong === helpEl) ? myEl : helpEl;
      gi = officerEl; gu = outEl;
    } else {
      yong = isWinter ? '화' : isSummer ? '수' : wealthEl;
      hee = isWinter ? '목' : isSummer ? '금' : outEl;
      gi = isWinter ? '수' : isSummer ? '화' : officerEl;
      gu = outEl;
    }
    let johuNote = '';
    if (isWinter && yong !== '화') johuNote = '한겨울(해·자·축월) 태생이라 얼어붙은 기운을 녹이는 火(화)가 곁에 있어야 사람도 돈도 붙는다.';
    else if (isSummer && yong !== '수') johuNote = '한여름(사·오·미월) 태생이라 타는 열기를 식히는 水(수)가 없으면 판단이 흐려지고 몸이 먼저 달아오른다.';
    return { yong, hee, gi, gu, johuNote, isWinter, isSummer, wealthEl, officerEl, outEl, helpEl };
  }

  // ===== 십성 관계 패턴 · 궁성 =====
  function analyzeTenRelations(saju, prof) {
    const ds = saju.d.s;
    const detail = prof.detail;
    const counts = prof.counts;
    const patterns = [];
    if (counts.식상 >= 1 && counts.재성 >= 1) patterns.push({ name: '식상생재(食傷生財)', desc: '재주·말·손기술이 매출로 바로 이어지는 구조.' });
    if (counts.관성 >= 1 && counts.인성 >= 1) patterns.push({ name: '관인상생(官印相生)', desc: '책임과 자격·문서가 서로 받쳐 주는 구조.' });
    if (counts.재성 >= 1 && counts.관성 >= 1) patterns.push({ name: '재생관(財生官)', desc: '번 돈이 신용과 자리로 이어지는 구조.' });
    if (detail['상관'] >= 1 && detail['정관'] >= 1) patterns.push({ name: '상관견관(傷官見官)', desc: '바른말이 윗사람과 부딪치기 쉬운 구조.' });
    if (detail['편관'] >= 1 && counts.인성 >= 1) patterns.push({ name: '살인상생(殺印相生)', desc: '위기와 압박을 오히려 기회로 뒤집는 구조.' });
    if (counts.비겁 >= 3 && counts.재성 >= 1) patterns.push({ name: '비겁쟁재(比劫爭財)', desc: '사람·경쟁자에게 돈이 나뉘기 쉬운 구조.' });
    if (counts.재성 === 0) patterns.push({ name: '무재(無財)', desc: '재성이 드러나지 않은 구조.' });
    if (counts.관성 === 0) patterns.push({ name: '무관(無官)', desc: '관성이 드러나지 않은 구조.' });
    if (counts.인성 >= 3 && counts.식상 <= 1) patterns.push({ name: '구인식상(梟印奪食)', desc: '생각만 많고 입과 손이 묶이기 쉬운 구조.' });
    if (counts.식상 >= 3 && counts.인성 === 0) patterns.push({ name: '식상태과(食傷太過)', desc: '말과 재주는 넘치는데 갈무리하는 힘이 없는 구조.' });
    if (counts.관성 >= 3 && counts.인성 === 0) patterns.push({ name: '관살태과(官殺太過)', desc: '책임과 압박이 나를 누르는 구조.' });
    if (counts.재성 >= 3 && prof.strengthKey === '약') patterns.push({ name: '재다신약(財多身弱)', desc: '돈은 보이는데 내 몸이 감당하기 벅찬 구조.' });
    if (counts.비겁 >= 3 && counts.관성 === 0 && counts.인성 <= 1) patterns.push({ name: '비겁태과(比劫太過)', desc: '내 고집과 아집이 주변을 밀어내는 구조.' });
    if (counts.재성 >= 2 && counts.비겁 >= 2) patterns.push({ name: '재성·비겁 동시', desc: '돈을 벌 줄도 알지만 나눠 줄 사람도 늘어선 구조.' });

    const g = (t) => getTenGod(ds, t);
    const palace = {
      yS: g(saju.y.s), yB: g(BRANCH_MAIN_STEM[saju.y.b]),
      mS: g(saju.m.s), mB: g(BRANCH_MAIN_STEM[saju.m.b]),
      dB: g(BRANCH_MAIN_STEM[saju.d.b]),
      hS: saju.h ? g(saju.h.s) : null, hB: saju.h ? g(BRANCH_MAIN_STEM[saju.h.b]) : null
    };
    const palaceLines = [];
    return { detail, patterns, palace, palaceLines };
  }

  // ===== 12운성 설명 (짧은 결) =====
  const UNSEONG_GLOSS = {
    '장생': '새로 태어나 밥을 받아먹는 자리 — 시작·인덕, 어려도 여럿이 돌봐 주는 운',
    '목욕': '목욕하듯 드러나고 흔들리는 자리 — 매력·인기, 다만 구설과 감정 기복',
    '관대': '갓 관을 쓴 자리 — 자존심·체면, 기세가 오르나 윗선이 도드라짐',
    '건록': '제 먹으로 사는 자리 — 자립·봉급·실력, 손에 기술이 붙음',
    '제왕': '기세가 절정인 자리 — 리더·오너, 다만 오만과 고립을 경계',
    '쇠': '한때의 기세가 꺾이는 자리 — 경험·안정, 말과 손이 물러나고 지혜가 남음',
    '병': '힘보다 생각이 앞서는 자리 — 배움·자격, 몸이 약해지기 쉬움',
    '사': '말을 다하고 자리를 옮기는 자리 — 결단·정리, 고집이 말석을 부름',
    '묘': '창고에 들어가는 자리 — 재산·문서·학문, 속을 감추고 깊이 파고듦',
    '절': '씨앗이 땅을 뚫기 전 — 고립·변화, 부모·고향을 떠나 새로 섬',
    '태': '배 속에 막 몸이 생기는 자리 — 잉태·기대, 아직 힘을 쓸 때가 아님',
    '양': '젖먹이로 자라는 자리 — 순종·성장, 보호받는 동안 준비할 것'
  };

  // ===== 대운·세운 점수 =====
  function elWeight(el, ys) {
    if (el === ys.yong) return 12;
    if (el === ys.hee) return 6;
    if (el === ys.gi) return -12;
    if (el === ys.gu) return -5;
    return 0;
  }
  function scoreDaeun(saju, du, ys, prof) {
    let sc = 50;
    sc += elWeight(STEM_EL[du.stem], ys);
    sc += elWeight(BRANCH_EL[du.branch], ys) * 1.15;
    const rel = branchRelBetween(du.branch, saju.d.b);
    if (rel.includes('충')) sc -= 10;
    else if (rel.includes('육합') || rel.includes('반합')) sc += 7;
    else if (rel.includes('형')) sc -= 6;
    else if (rel.includes('해') || rel.includes('파')) sc -= 4;
    const relM = branchRelBetween(du.branch, saju.m.b);
    if (relM.includes('충')) sc -= 6;
    if (relM.includes('육합') || relM.includes('반합')) sc += 5;
    // 십성 보정
    const tens = [du.tenS, du.tenB];
    if (prof.strengthKey === '강') {
      if (tens.some(t => TEN_GROUP[t] === '식상' || TEN_GROUP[t] === '재성')) sc += 5;
      if (tens.some(t => TEN_GROUP[t] === '비겁' || TEN_GROUP[t] === '인성')) sc -= 5;
    } else if (prof.strengthKey === '약') {
      if (tens.some(t => TEN_GROUP[t] === '비겁' || TEN_GROUP[t] === '인성')) sc += 5;
      if (tens.some(t => TEN_GROUP[t] === '관성' || TEN_GROUP[t] === '재성' || TEN_GROUP[t] === '식상')) sc -= 4;
    }
    return Math.max(8, Math.min(96, Math.round(sc)));
  }

  function seunFor(saju, year, ys, prof) {
    const s = ((year - 4) % 10 + 10) % 10;
    const b = ((year - 4) % 12 + 12) % 12;
    const tenS = getTenGod(saju.d.s, s);
    const tenB = getTenGod(saju.d.s, BRANCH_MAIN_STEM[b]);
    const hits = { yuk: [], chung: [], hyung: [], pa: [], hae: [], banhap: [], stemHap: [], stemChung: [] };
    const lab = [['년지', saju.y.b], ['월지', saju.m.b], ['일지', saju.d.b]];
    if (saju.h) lab.push(['시지', saju.h.b]);
    lab.forEach(([name, br]) => {
      const rel = branchRelBetween(b, br);
      if (rel.includes('육합')) hits.yuk.push(name);
      if (rel.includes('충')) hits.chung.push(name);
      if (rel.includes('형')) hits.hyung.push(name);
      if (rel.includes('파')) hits.pa.push(name);
      if (rel.includes('해')) hits.hae.push(name);
      if (rel.includes('반합')) hits.banhap.push(name);
    });
    [['년간', saju.y.s], ['월간', saju.m.s], ['일간', saju.d.s]].concat(saju.h ? [['시간', saju.h.s]] : []).forEach(([name, st]) => {
      if ((s + st) % 10 === 5 && s !== st) hits.stemHap.push(name);
    });
    // 간단히: 천간충은 6 차이
    const stLab = [['년간', saju.y.s], ['월간', saju.m.s], ['일간', saju.d.s]].concat(saju.h ? [['시간', saju.h.s]] : []);
    stLab.forEach(([name, st]) => { if (Math.abs(s - st) === 6) hits.stemChung.push(name); });
    const isGuiin = (GUIIN_MAP[saju.d.s] || []).includes(b);
    const gmSet = gongmangOfGanzhi(saju.d.s, saju.d.b);
    const gongmangHit = gmSet.includes(b);
    const cs = ((year - 4) % 12 + 12) % 12;
    const samjaeInfo = samjaeOf(saju.y.b, cs);
    const age = year - saju.solar.y + 1;
    const nine = (age % 10 === 9);
    let sc = 50 + elWeight(STEM_EL[s], ys) + elWeight(BRANCH_EL[b], ys) * 1.15;
    if (isGuiin) sc += 10;
    if (gongmangHit) sc -= 7;
    if (hits.chung.includes('일지')) sc -= 10; else if (hits.chung.length) sc -= 5;
    if (hits.yuk.includes('일지') || hits.banhap.includes('일지')) sc += 6;
    if (hits.hyung.length) sc -= 4;
    if (hits.hae.length || hits.pa.length) sc -= 3;
    if (samjaeInfo) sc -= samjaeInfo.phase === '날삼재' ? 3 : 5;
    if (nine) sc -= 3;
    const tens = [tenS, tenB];
    if (prof.strengthKey === '강') { if (tens.some(t => TEN_GROUP[t] === '식상' || TEN_GROUP[t] === '재성')) sc += 4; if (tens.some(t => TEN_GROUP[t] === '비겁' || TEN_GROUP[t] === '인성')) sc -= 4; }
    else if (prof.strengthKey === '약') { if (tens.some(t => TEN_GROUP[t] === '비겁' || TEN_GROUP[t] === '인성')) sc += 4; if (tens.some(t => TEN_GROUP[t] === '관성')) sc -= 4; }
    return { year, stem: s, branch: b, tenS, tenB, hits, isGuiin, gongmangHit, samjae: samjaeInfo, nine, age, score: Math.max(8, Math.min(96, Math.round(sc))), elS: STEM_EL[s], elB: BRANCH_EL[b] };
  }

  // 삼재: 년지 4그룹
  function samjaeOf(birthBranch, yearBranch) {
    const groups = [
      { birth: [8, 0, 4], years: [2, 3, 4] },   // 申子辰 → 寅卯辰
      { birth: [2, 6, 10], years: [8, 9, 10] }, // 寅午戌 → 申酉戌
      { birth: [11, 3, 7], years: [5, 6, 7] },  // 亥卯未 → 巳午未
      { birth: [5, 9, 1], years: [11, 0, 1] }   // 巳酉丑 → 亥子丑
    ];
    for (const g of groups) {
      if (g.birth.includes(birthBranch)) {
        const i = g.years.indexOf(yearBranch);
        if (i >= 0) return { phase: ['들삼재', '눌삼재', '날삼재'][i], index: i, years: g.years };
      }
    }
    return null;
  }

  // ===== 육친 · 궁성 라벨 =====
  function yukchinOf(ten, gender) {
    const F = gender !== 'M';
    switch (ten) {
      case '비견': return F ? '자매·동료' : '형제·동료';
      case '겁재': return F ? '경쟁·손 빼는 동료' : '형제·경쟁자';
      case '식신': return F ? '자식(딸 기운)' : '재주·표현(딸 기운)';
      case '상관': return F ? '자식(아들 기운)' : '재주·입(아들 기운)';
      case '편재': return F ? '아버지·큰돈' : '연인·여자·큰돈';
      case '정재': return F ? '아버지·월급' : '아내·월급';
      case '편관': return F ? '애인·연인(또는 남편의 다른 얼굴)' : '자식(아들 기운)·압박';
      case '정관': return F ? '남편·직장' : '자식(딸 기운)·직장';
      case '편인': return F ? '어머니·스승·문서' : '어머니·스승·문서';
      case '정인': return F ? '어머니·학업·자격' : '어머니·학업·자격';
      default: return '';
    }
  }

  // ===== 격국 (월지 본기 기준) =====
  function gyeokOf(saju) {
    const t = getTenGod(saju.d.s, BRANCH_MAIN_STEM[saju.m.b]);
    const map = { '비견': '건록격(建祿格)', '겁재': '양인격(羊刃格)', '식신': '식신격(食神格)', '상관': '상관격(傷官格)', '편재': '편재격(偏財格)', '정재': '정재격(正財格)', '편관': '칠살격(七殺格)', '정관': '정관격(正官格)', '편인': '편인격(偏印格)', '정인': '정인격(正印格)' };
    return { ten: t, name: map[t] || '' };
  }

  // ===== 종합 분석 =====
  function analyze(person) {
    const saju = calcSaju(person);
    const prof = analyzeTenProfile(saju);
    const yongsin = analyzeYongsin(saju, prof);
    const tenRel = analyzeTenRelations(saju, prof);
    const gongmang = analyzeGongmang(saju);
    const rels = analyzeBranchRelations(saju);
    const stemRels = analyzeStemRelations(saju);
    const shinsal = getShinsalDetailed(saju);
    const shinsalClass = classifyShinsal(shinsal);
    const tojeong = calcTojeong(saju);
    const gyeok = gyeokOf(saju);

    // 십이운성 (원국 각 지지)
    const unseong = {
      yB: get12Unseong(saju.d.s, saju.y.b), mB: get12Unseong(saju.d.s, saju.m.b),
      dB: get12Unseong(saju.d.s, saju.d.b), hB: saju.h ? get12Unseong(saju.d.s, saju.h.b) : null
    };

    const dList = saju.daeunList.map(du => ({
      ...du,
      unseong: get12Unseong(saju.d.s, du.branch),
      score: scoreDaeun(saju, du, yongsin, prof)
    }));
    let curDaeunScored = dList.find(d => saju.curAge >= d.age && saju.curAge < d.age + 10) || dList[0];
    const years = [];
    for (let y = 2024; y <= 2040; y++) years.push(seunFor(saju, y, yongsin, prof));
    const seun = {};
    years.forEach(yy => { seun[yy.year] = yy; });
    const bestDaeun = dList.filter(d => d.age >= 18 && d.age <= 72).sort((a, b) => b.score - a.score)[0] || dList[0];

    const chart = {
      person, saju, prof, yongsin, tenRel, gongmang, rels, stemRels, shinsal, shinsalClass, tojeong, gyeok,
      unseong, daeunList: dList, curDaeun: curDaeunScored, bestDaeun, years, seun
    };
    chart.money = scoreMoney(chart);
    chart.love = scoreLove(chart);
    chart.biz = scoreBiz(chart);
    chart.fam = scoreFam(chart);
    chart.lifePhases = analyzeLifePhases(chart);
    chart.clashCombos = analyzeClashCombos(chart);
    return chart;
  }

  // ===== 주제별 점수 (소름 포인트: 근거를 다 드러낸다) =====
  function scoreMoney(ch) {
    const { prof, yongsin, saju, gongmang } = ch;
    const c = prof.counts;
    const rows = [];
    let sc = 46;
    const add = (label, delta, why) => { sc += delta; rows.push({ label, delta, why }); };
    add('재성 글자', c.재성 * 6, `재성 ${c.재성}개 — 돈이 보이는 눈`);
    add('식상(번다음)', c.식상 * 4, `식상 ${c.식상}개 — 재주로 돈을 버는 통로`);
    if (prof.strengthKey === '강') add('신강', 6, '내 힘이 세서 버티는 힘');
    else if (prof.strengthKey === '약') add('신약', c.재성 >= 2 ? -9 : -4, c.재성 >= 2 ? '재다신약 — 돈은 보이는데 몸이 못 버팀' : '내 힘이 약해 돈을 감당하기 전에 지침');
    if (c.비겁 >= 3) add('비겁 과다', -8, `비겁 ${c.비겁}개 — 사람에게 돈이 새어 나감`);
    if (c.재성 === 0) add('무재', -8, '원국에 재성이 없음 — 돈은 운에서 들어옴');
    if (yongsin.yong === yongsin.wealthEl || yongsin.hee === yongsin.wealthEl) add('용신이 재성', 8, '돈 기운이 내 용신');
    else if (yongsin.gi === yongsin.wealthEl) add('기신이 재성', -8, '돈 기운이 내 기신 — 돈이 오면 몸이 먼저 상함');
    if (gongmang.hits.includes('일지') || gongmang.hits.includes('시지')) add('재물 자리 공망', -5, '배우자·말년 자리 공망 — 모은 돈이 허로 샘');
    if (ch.rels.some(r => r.type === '충' && (r.pairLabel.includes('월지') || r.pairLabel.includes('일지')))) add('충', -4, '월지·일지 충 — 돈 나갈 일이 잦음');
    if (ch.shinsal.some(s => s.name === '역마살')) add('역마살', 4, '움직이며 버는 돈');
    if (ch.shinsal.some(s => s.name === '도화살' || s.name === '홍염살')) add('도화·홍염', 3, '사람 앞에서 돈이 붙음');
    const score = Math.max(5, Math.min(98, Math.round(sc)));
    const grade = score >= 85 ? '甲' : score >= 72 ? '乙' : score >= 58 ? '丙' : score >= 44 ? '丁' : '戊';
    return { score, grade, rows };
  }
  function scoreLove(ch) {
    const { prof, saju, rels } = ch;
    const isF = saju.gender === 'F';
    const c = prof.counts;
    const star = isF ? c.관성 : c.재성;
    const starName = isF ? '관성(남자·배우자)' : '재성(여자·배우자)';
    const rows = [];
    let sc = 46;
    const add = (label, delta, why) => { sc += delta; rows.push({ label, delta, why }); };
    add(starName, star * 6, `${isF ? '관성' : '재성'} ${star}개 — 내 곁에 들어올 이성의 수`);
    if ((isF && prof.detail['편관'] >= 1 && prof.detail['정관'] >= 1) || (!isF && prof.detail['편재'] >= 1 && prof.detail['정재'] >= 1)) add('혼잡', -8, isF ? '관살 혼잡 — 남자가 넘쳐서 고르는 눈이 흐려짐' : '재성 혼잡 — 여자가 넘쳐서 마음이 어지러움');
    if (star === 0) add('이성 별 없음', -6, '원국에 상대 별이 없음 — 운에서 들어올 때 붙음');
    if (ch.gongmang.hits.includes('일지')) add('일지 공망', -8, '배우자 자리가 비어 있음 — 껍데기만 남는 인연');
    const dr = rels.find(r => r.pairLabel.includes('일지'));
    if (dr && dr.type === '충') add('일지 충', -8, '배우자 자리 충 — 붙었다 떨어짐이 심함');
    else if (dr && dr.type === '육합') add('일지 육합', 8, '배우자 자리가 합으로 묶임');
    else if (dr && (dr.type === '형' || dr.type === '해' || dr.type === '파')) add('일지 ' + dr.type, -5, '배우자 자리 ' + dr.type);
    if (ch.shinsal.some(s => s.name === '도화살')) add('도화살', 5, '시선을 끄는 매력');
    if (prof.strengthKey === '강' && isF && prof.detail['상관'] >= 1) add('상관', -4, '상관이 관성을 쳐서 남다루기가 고약함');
    if (ch.yongsin.yong === ch.yongsin.officerEl && isF) add('용신이 관성', 6, '남자 기운이 내 용신');
    const score = Math.max(5, Math.min(98, Math.round(sc)));
    return { score, rows, star, starName };
  }
  function scoreBiz(ch) {
    const { prof, yongsin } = ch;
    const c = prof.counts;
    const rows = [];
    let sc = 46;
    const add = (label, delta, why) => { sc += delta; rows.push({ label, delta, why }); };
    add('식상', c.식상 * 5, `식상 ${c.식상}개 — 벌이는 재주`);
    add('재성', c.재성 * 5, `재성 ${c.재성}개 — 버는 재주`);
    add('관성(관리·손절)', c.관성 * 3, `관성 ${c.관성}개 — 접는 재주·규율`);
    add('인성(기획·문서)', c.인성 * 2, `인성 ${c.인성}개 — 기획·계약 문서`);
    if (prof.strengthKey === '강') add('신강', 6, '밀어붙이는 힘');
    else if (prof.strengthKey === '약') add('신약', -4, '혼자 다 감당하기엔 체력이 먼저 부침');
    if (c.비겁 >= 3) add('비겁 과다', -6, '동업·사람 문제로 판이 흔들림');
    if (c.관성 === 0) add('무관', -4, '접는 재주가 없음 — 끝까지 밀어붙임');
    if (ch.shinsal.some(s => s.name === '역마살')) add('역마살', 4, '판을 넓게 움직이는 힘');
    if (ch.shinsal.some(s => s.name === '괴강살' || s.name === '양인살' || s.name === '백호대살')) add('강한 신살', 4, '승부처의 배짱');
    if (yongsin.yong === yongsin.outEl || yongsin.hee === yongsin.outEl) add('용신이 식상', 5, '재주·표현이 내 용신');
    const score = Math.max(5, Math.min(98, Math.round(sc)));
    return { score, rows };
  }
  function scoreFam(ch) {
    const { prof, saju } = ch;
    const isF = saju.gender === 'F';
    const c = prof.counts;
    const childStar = isF ? c.식상 : c.관성;
    let sc = 46 + childStar * 7 + c.인성 * 3;
    if (ch.gongmang.hits.includes('시지')) sc -= 8;
    if (saju.h === null) sc -= 4;
    if (ch.rels.some(r => r.type === '충' && (r.pairLabel.includes('시지') || r.pairLabel.includes('월지')))) sc -= 5;
    return { score: Math.max(5, Math.min(98, Math.round(sc))), childStar };
  }

  // ===== 인생의 큰 고비 — 대운 흐름 · 충형원진 · 신살로 짚는 판 =====
  function calcManAge(saju) {
    const now = new Date();
    let y = now.getFullYear(), m = now.getMonth() + 1, d = now.getDate();
    if (y > 2026) { y = 2026; m = 12; d = 31; } // 앱의 기준 연도(2026)보다 시계가 앞서면 2026년 말 기준
    const b = saju.solar;
    let age = y - b.y;
    if (m < b.m || (m === b.m && d < b.d)) age--;
    return Math.max(0, age);
  }
  function bandOfAge(a) {
    if (a < 14) return '어린 시절';
    if (a < 20) return '십 대 끝자락';
    if (a < 30) return '스무 안팎';
    if (a < 40) return '서른 안팎';
    if (a < 50) return '마흔 문턱';
    if (a < 60) return '쉰 즈음';
    if (a < 70) return '예순 고개';
    if (a < 80) return '일흔 고개';
    return '여든 고개';
  }

  function analyzeLifePhases(chart) {
    const s = chart.saju, prof = chart.prof, ys = chart.yongsin;
    const ds = s.d.s;
    const manAge = calcManAge(s);
    const natal = [['년지', s.y.b], ['월지', s.m.b], ['일지', s.d.b]].concat(s.h ? [['시지', s.h.b]] : []);
    const gmSet = chart.gongmang.gmSet;
    const yanginB = YANGIN[ds], hongyeomB = HONGYEOM[ds], guiinB = GUIIN_MAP[ds] || [];
    const triadOf = (baseB) => { const g = baseB % 4; return { dohwa: [9, 6, 3, 0][g], yeokma: [2, 11, 8, 5][g], hwagae: [4, 1, 10, 7][g] }; };
    const triads = [triadOf(s.y.b), triadOf(s.d.b)];
    const isDohwa = b => triads.some(x => x.dohwa === b);
    const isYeokma = b => triads.some(x => x.yeokma === b);
    const isHwagae = b => triads.some(x => x.hwagae === b);
    const isWonjin = (a, b) => a !== b && WONJIN_PAIRS.some(([x, y]) => (x === a && y === b) || (x === b && y === a));
    const isGeumun = (a, b) => a !== b && GEUMUN_PAIRS.some(([x, y]) => (x === a && y === b) || (x === b && y === a));

    const events = chart.daeunList.map(du => {
      const ageStart = Math.max(0, du.year - s.solar.y);
      const ageEnd = ageStart + 9;
      const midAge = Math.round((ageStart + ageEnd) / 2);
      const hits = { chung: [], hyung: [], pa: [], hae: [], hap: [], wonjin: [], geumun: [] };
      natal.forEach(([lab, br]) => {
        const rel = branchRelBetween(du.branch, br);
        if (rel.includes('충')) hits.chung.push(lab);
        if (rel.includes('형')) hits.hyung.push(lab);
        if (rel.includes('파')) hits.pa.push(lab);
        if (rel.includes('해')) hits.hae.push(lab);
        if (rel.includes('육합') || rel.includes('반합')) hits.hap.push(lab);
        if (isWonjin(du.branch, br)) hits.wonjin.push(lab);
        if (isGeumun(du.branch, br)) hits.geumun.push(lab);
      });
      if (SELF_HYUNG.includes(du.branch) && du.branch === s.d.b && !hits.hyung.includes('일지')) hits.hyung.push('일지');
      if (SELF_HYUNG.includes(du.branch) && du.branch === s.m.b && !hits.hyung.includes('월지')) hits.hyung.push('월지');
      if (SELF_HYUNG.includes(du.branch) && du.branch === s.y.b && !hits.hyung.includes('년지')) hits.hyung.push('년지');
      if (s.h && SELF_HYUNG.includes(du.branch) && du.branch === s.h.b && !hits.hyung.includes('시지')) hits.hyung.push('시지');

      const tags = [];
      if (du.branch === yanginB) tags.push('양인살운');
      if (du.branch === hongyeomB) tags.push('홍염살운');
      if (isDohwa(du.branch)) tags.push('도화살운');
      if (isYeokma(du.branch)) tags.push('역마살운');
      if (isHwagae(du.branch)) tags.push('화개살운');
      if (guiinB.includes(du.branch)) tags.push('천을귀인운');
      if (gmSet.includes(du.branch)) tags.push('공망운');

      const tenGroupS = TEN_GROUP[du.tenS], tenGroupB = TEN_GROUP[du.tenB];
      const tenGroups = [tenGroupS, tenGroupB];
      const elS = STEM_EL[du.stem], elB = BRANCH_EL[du.branch];
      const isYong = elS === ys.yong || elB === ys.yong;
      const isGi = elS === ys.gi || elB === ys.gi;

      // 고비의 무게 — 대운 점수가 낮을수록, 충·형·양인·공망·기신이 겹칠수록 무겁다
      let sev = Math.max(0, 72 - du.score);
      if (hits.chung.includes('일지')) sev += 22;
      if (hits.chung.includes('월지')) sev += 13;
      if (hits.chung.length && !hits.chung.includes('일지') && !hits.chung.includes('월지')) sev += 6;
      if (hits.hyung.includes('일지') || hits.hyung.includes('월지')) sev += 8;
      else if (hits.hyung.length) sev += 3;
      if (hits.pa.includes('일지') || hits.pa.includes('월지') || hits.hae.includes('일지') || hits.hae.includes('월지')) sev += 5;
      if (hits.wonjin.includes('일지') || hits.wonjin.includes('월지') || hits.geumun.length) sev += 6;
      if (tags.includes('양인살운')) sev += 11;
      if (tags.includes('공망운')) sev += 11;
      if (isGi) sev += 10;
      if (isYong) sev -= 18;
      if (tags.includes('천을귀인운')) sev -= 6;
      if (prof.strengthKey === '약' && (tenGroups.includes('관성') || tenGroups.includes('재성'))) sev += 7;
      if (prof.counts.재성 >= 1 && tenGroups.includes('비겁')) sev += 5;
      sev = Math.max(0, Math.min(120, sev));

      let key = 'plain';
      if (isYong && du.score >= 58) key = 'yong';
      else if (hits.chung.includes('일지')) key = 'chung_ilji';
      else if (hits.chung.includes('월지')) key = 'chung_wolji';
      else if (hits.chung.length) key = 'chung_other';
      else if (tags.includes('양인살운')) key = 'yangin';
      else if (hits.hyung.includes('일지') || hits.hyung.includes('월지') || hits.wonjin.includes('일지') || hits.wonjin.includes('월지') || hits.geumun.length) key = 'hyeong';
      else if (isGi) key = 'gi';
      else if (tags.includes('공망운')) key = 'gongmang';
      else if (tenGroups.includes('비겁')) key = 'bigyeop';
      else if (tenGroups.includes('관성')) key = 'gwansung';
      else if (tenGroups.includes('재성')) key = 'jaesung';
      else if (tenGroups.includes('식상')) key = 'siksang';
      else if (tenGroups.includes('인성')) key = 'insung';
      else if (du.score >= 68) key = 'yong';

      const strongHit = hits.chung.length > 0 || hits.hyung.includes('일지') || hits.hyung.includes('월지')
        || hits.wonjin.includes('일지') || hits.wonjin.includes('월지') || hits.geumun.length > 0;
      const kind = (key === 'yong' || du.score >= 70) ? 'break'
        : ((sev >= 48 || key === 'chung_ilji' || key === 'chung_wolji' || key === 'yangin') ? 'crisis'
          : (sev >= 32 || strongHit) ? 'turn' : 'calm');
      const status = ageEnd < manAge ? 'past' : (ageStart <= manAge ? 'now' : 'future');

      return {
        idx: du.idx, ageStart, ageEnd, midAge, band: bandOfAge(midAge),
        ageTxt: `만 ${ageStart}~${ageEnd}세 무렵`,
        yearStart: du.year, status, kind, key, score: du.score, severity: Math.round(sev),
        gz: { s: du.stem, b: du.branch }, tenS: du.tenS, tenB: du.tenB,
        tenGroupS, tenGroupB, unseong: du.unseong, hits, tags, isYong, isGi
      };
    });

    // 지나온 판 — 어린 시절(중심 나이 17세 미만)은 빼고, 고비 무게 순
    const pastAll = events.filter(e => e.status === 'past' && e.midAge >= 17)
      .slice().sort((a, b) => b.severity - a.severity || b.ageEnd - a.ageEnd);
    const past = pastAll.slice(0, 3);

    // 앞으로 올 판 — 너무 먼 말년(만 78세 이후 시작)은 빼고, 고비 무게 순
    const futurePool = events.filter(e => e.status === 'future' && e.ageStart <= 78);
    const futureCrises = futurePool.slice().sort((a, b) => b.severity - a.severity)
      .filter(e => e.kind === 'crisis' || e.kind === 'turn').slice(0, 2);
    const futureFallback = futurePool.slice().sort((a, b) => b.severity - a.severity)[0] || null;
    const future = futureCrises.length ? futureCrises : (futureFallback ? [futureFallback] : []);

    const now = events.find(e => e.status === 'now') || null;
    const futureBreaks = futurePool.filter(e => e.kind === 'break').sort((a, b) => b.score - a.score);
    const bestFuture = futureBreaks[0] || null;
    const bestPast = pastAll.slice().sort((a, b) => b.score - a.score)[0] || null;
    const best = bestFuture || bestPast;

    // 무료 후크에 살짝 보여 줄 단 하나의 고비 — 지나온 판 중 무게가 있는 것 → (없으면) 앞으로 올 강한 고비 → 나머지
    const pastHook = past[0] && past[0].severity >= 30 ? past[0] : null;
    const futureHook = futurePool.slice().sort((a, b) => b.severity - a.severity).find(e => e.severity >= 55) || null;
    let hook = pastHook || futureHook || past[0] || null;
    if (!hook) {
      const cand = events.filter(e => e.midAge >= 17 && e.status !== 'past').sort((a, b) => b.severity - a.severity)[0] || null;
      hook = cand || events.slice().sort((a, b) => b.severity - a.severity)[0];
    }
    return { manAge, events, past, future, now, bestFuture, bestPast, best, hook };
  }

  // ===== 기운이 부딪칠 때 — 충돌 조합 판별 =====
  function analyzeClashCombos(chart) {
    const s = chart.saju, prof = chart.prof, c = prof.counts, det = prof.detail, ys = chart.yongsin;
    const sal = chart.shinsalClass.sal.map(x => x.name);
    const guiin = chart.shinsalClass.guiin.map(x => x.name);
    const rels = chart.rels || [];
    const chungRels = rels.filter(r => r.type === '충');
    const hapRels = rels.filter(r => r.type === '육합' || r.type === '삼합' || r.type === '반합');
    const stemHap = (chart.stemRels || []).filter(r => r.type === '천간합');
    const gmHits = chart.gongmang.hits || [];
    const weak = prof.strengthKey === '약', strong = prof.strengthKey === '강';
    const out = [];
    const add = (id, strength, evidence) => { out.push({ id, strength, evidence }); };

    // 1. 백호대살 + 신약 / 신강
    if (sal.includes('백호대살')) {
      if (weak) add('baekho_weak', 94, ['백호대살', '신약']);
      else if (strong) add('baekho_strong', 90, ['백호대살', '신강']);
      else add('baekho_weak', 68, ['백호대살', '중화']);
    }
    // 2. 양인살 + 편관/칠살 · 양인살 + 식신
    if (sal.includes('양인살')) {
      if (det['편관'] >= 1) add('yangin_pyeongwan', 91, ['양인살', '편관']);
      else if (c.관성 >= 1) add('yangin_pyeongwan', 76, ['양인살', '관성']);
      if (det['식신'] >= 1) add('yangin_siksin', 80, ['양인살', '식신']);
    }
    // 3. 상관견관
    if (det['상관'] >= 1 && det['정관'] >= 1) add('sanggwan_gwan', 88, ['상관', '정관']);
    // 4. 무재 + 비겁 과다
    if (c.재성 === 0 && c.비겁 >= 2) add('mujae_bigyeop', 90, ['재성 0', `비겁 ${c.비겁}`]);
    // 5. 재다신약
    if (c.재성 >= 2 && weak) add('jaeda_sinyak', 89, [`재성 ${c.재성}`, '신약']);
    // 6. 인성 태과 + 무재
    if (c.인성 >= 3 && c.재성 === 0) add('insung_mujae', 82, [`인성 ${c.인성}`, '재성 0']);
    // 7. 인성 과다 + 식상 약함
    if (c.인성 >= 2 && c.식상 <= 1) add('insung_siksang_weak', 78, [`인성 ${c.인성}`, `식상 ${c.식상}`]);
    // 8. 도화살 + 공망
    if (sal.includes('도화살') && gmHits.length) add('dohwa_gongmang', 86, ['도화살', `공망(${gmHits.join('·')})`]);
    // 9. 도화살 + 홍염살
    if (sal.includes('도화살') && sal.includes('홍염살')) add('dohwa_hongyeom', 84, ['도화살', '홍염살']);
    // 10. 귀문관살 + 편인
    if (sal.includes('귀문관살') && det['편인'] >= 1) add('gwimun_pyeonin', 85, ['귀문관살', '편인']);
    // 11. 원진살 + 관성/재성
    if (sal.includes('원진살') && (c.관성 >= 1 || c.재성 >= 1)) add('wonjin_gwanjae', 77, ['원진살', c.관성 >= 1 ? '관성' : '재성']);
    // 12. 역마살 + 지지 충
    if (sal.includes('역마살') && chungRels.length) add('yeokma_chung', 83, ['역마살', `충 ${chungRels.length}개`]);
    // 13. 화개살 + 편인/고독
    if (sal.includes('화개살') && (det['편인'] >= 1 || sal.includes('고신살') || sal.includes('과숙살') || sal.includes('고란살'))) {
      add('hwagae_pyeonin', 76, ['화개살', det['편인'] >= 1 ? '편인' : '고독 살']);
    }
    // 14. 천을귀인 + 신약
    if (guiin.includes('천을귀인') && weak) add('cheoneul_sinyak', 74, ['천을귀인', '신약']);
    // 15. 식상 과다 + 관성 약함
    if (c.식상 >= 3 && c.관성 <= 1) add('siksang_gwan_weak', 81, [`식상 ${c.식상}`, `관성 ${c.관성}`]);
    // 16. 비겁 과다 + 관성 약함
    if (c.비겁 >= 3 && c.관성 <= 1) add('bigyeop_gwan_weak', 80, [`비겁 ${c.비겁}`, `관성 ${c.관성}`]);
    // 17. 합이 많은 팔자
    if (hapRels.length + stemHap.length >= 3) add('hap_many', 72, [`합 ${hapRels.length + stemHap.length}개`]);
    // 18. 충이 있는 팔자
    if (chungRels.length >= 1) add('chung_palja', 70, [`충 ${chungRels.length}개`]);

    let list = out.sort((a, b) => b.strength - a.strength);

    // 어떤 원국에도 반드시 1~2개는 도출되는 기본 갈등 조합 — 일주 × 용신/기신 균형
    if (list.length < 2) {
      list.push({ id: 'core_ilju', strength: 11, evidence: [`일간 ${STEMS[s.d.s]}(${prof.myEl})`, `일지 ${BRANCHES[s.d.b]}(${getTenGod(s.d.s, BRANCH_MAIN_STEM[s.d.b])})`] });
      list.push({ id: 'core_yong_gi', strength: 10, evidence: [`용신 ${ys.yong}`, `기신 ${ys.gi}`, prof.strength] });
    }
    return list;
  }

  // ===== 내보내기 =====
  Object.assign(SD, {
    STEMS, STEMS_HAN, BRANCHES, BRANCHES_HAN, ANIMALS, STEM_EL, STEM_YY, BRANCH_EL, BRANCH_YY, BRANCH_MAIN_STEM, EL_ORDER,
    GEN_MAP, CTRL_MAP, UNSEONG_NAMES, UNSEONG_START, UNSEONG_GLOSS, JIJANGGAN, JIJANGGAN_STEMS,
    TEN_ORDER, TEN_GROUP, TEN_HAN, HOUR_LABELS, YUK_MAP,
    daysSince1900, addDays1900, getYearMonths, lunarToSolar, solarToLunar, lunarLeapMonth,
    getTenGod, calcSaju, calcTojeong, get12Unseong, getShinsalForBranch, getSpecialIlju, getShinsalDetailed,
    analyzeGongmang, gongmangOfGanzhi, branchRelBetween, analyzeBranchRelations, analyzeStemRelations,
    analyzeTenProfile, analyzeYongsin, analyzeTenRelations, scoreDaeun, seunFor, samjaeOf, yukchinOf, gyeokOf,
    analyze, scoreMoney, scoreLove, scoreBiz, scoreFam,
    calcManAge, bandOfAge, analyzeLifePhases, analyzeClashCombos,
    getGanzhiDay, getYearGanzhi, getMonthGanzhi, getTermList24, tsToDate, GUIIN_MAP,
    BIRTH_PLACES, BIRTH_PLACE_MAP, placeInfo, hhmmOf,
    SAL_NAMES, GUIIN_NAMES, classifyShinsal
  });
})(typeof window !== 'undefined' ? window : globalThis);
