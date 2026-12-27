/* ============================================================
   청양 강수덕 — 풀이 글 생성 (readings.js)
   할매의 말투: 충청도 사투리 + 직설. 좋은 말도 나쁜 말도 다 한다.
   의존: engine.js (SD.*)
   ============================================================ */
(function (root) {
  'use strict';
  const SD = root.SD = root.SD || {};
  const STEMS = SD.STEMS, STEMS_HAN = SD.STEMS_HAN, BRANCHES = SD.BRANCHES, BRANCHES_HAN = SD.BRANCHES_HAN;
  const ANIMALS = SD.ANIMALS, STEM_EL = SD.STEM_EL, BRANCH_EL = SD.BRANCH_EL, BRANCH_MAIN_STEM = SD.BRANCH_MAIN_STEM;
  const EL_ORDER = SD.EL_ORDER, TEN_GROUP = SD.TEN_GROUP, TEN_HAN = SD.TEN_HAN;

  // ---------- 작은 도구 ----------
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
  function hashStr(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return Math.abs(h); }
  function pick(arr, seed) { return arr[Math.abs(seed) % arr.length]; }
  function gz(p) {
    if (p && p.stem !== undefined) return `${STEMS_HAN[p.stem]}${BRANCHES_HAN[p.branch]}`;
    if (p && p.s !== undefined) return `${STEMS_HAN[p.s]}${BRANCHES_HAN[p.b]}`;
    return '';
  }
  function gzk(p) {
    if (p && p.stem !== undefined) return `${STEMS[p.stem]}${BRANCHES[p.branch]}`;
    if (p && p.s !== undefined) return `${STEMS[p.s]}${BRANCHES[p.b]}`;
    return '';
  }
  function fullGz(ch) {
    const s = ch.saju;
    return `${gz(s.y)} ${gz(s.m)} ${gz(s.d)}${s.h ? ' ' + gz(s.h) : ' (시 모름)'}`;
  }
  function tenOf(ch, stemIdx) { return SD.getTenGod(ch.saju.d.s, stemIdx); }
  function pct(v, max) { return Math.max(0, Math.min(100, Math.round(v / max * 100))); }
  function meter(p) { return `<div class="meter"><i style="width:${p}%"></i></div>`; }
  function tag(t, k) { return `<span class="tg ${k || ''}">${esc(t)}</span>`; }
  function nameOf(ch, fallback) { return (ch.person && ch.person.label) ? ch.person.label : (fallback || '너'); }

  // ---------- 일간(천간) 성격 사전 ----------
  const DM = [
    { title: '큰 나무 · 갑목(甲木)', img: '곧게 뻗은 큰 나무',
      outer: '처음 보면 당당하고 주관이 뚜렷하다. 남 밑에 기어들어가기를 싫어하고, 한번 마음먹으면 시원하게 밀어붙인다.',
      inner: '속은 생각보다 여리다. 자존심은 하늘을 찌르는데 정작 아쉬운 소리는 한마디도 못 한다. 시키는 대로 못 하는 고집도 세다.',
      shadow: '사람들 앞에서 자존심 긁히거나 위에서 누르면 그 자리에서 문을 닫아 버린다. 혼자 다 떠안고 끙끙 앓다가 어느 날 칼같이 손절한다.',
      weapon: '밀어붙이는 추진력, 사람을 끌어들이는 판', rx: '나무도 바람 앞에선 굽힐 줄 알아야 안 꺾긴다.' },
    { title: '덩굴과 꽃 · 을목(乙木)', img: '담벼락을 타고 오르는 덩굴',
      outer: '부드럽고 잘 맞춰 주는 것 같아 보인다. 분위기 읽는 눈이 빠르고 어디 가서든 두루두루 먹힌다.',
      inner: '속은 계산이 빠르고 끈질기다. 웃으면서 손익을 다 따지고 서운한 건 오래 기억한다. 질기게 버티는 생존력은 열 손가락 안에 든다.',
      shadow: '겉으론 괜찮은 척하다가 속으로 삭혀 놓고, 어느 날 가까운 사람에게 벼락같이 터뜨린다. 남 따라가는 척하면서 사실은 자기 길을 간다.',
      weapon: '상황에 따라 모양을 바꾸는 유연함, 사람 마음 읽는 눈치', rx: '삭이지 말고 그때그때 말해라. 덩굴도 기댈 나무가 있어야 뻗는다.' },
    { title: '태양 · 병화(丙火)', img: '사방을 밝히는 한여름 해',
      outer: '밝고 시원시원하다. 화내고 나면 뒤끝이 없다. 모임에서 판을 띄우는 건 어디 가서도 너가 도맡는다.',
      inner: '남들의 시선과 인정을 은근히 먹고 산다. 무시당하는 걸 못 참고, 관심이 식으면 식는 것도 순식간이다.',
      shadow: '성질이 급해서 앞뒤 안 가리고 지르고 나서 후회한다. 일을 한꺼번에 벌려 놓고 중간에 지쳐서 방치한다.',
      weapon: '사람을 환하게 만드는 기세, 솔직함', rx: '해도 구름 뒤에서 쉬어야 한다. 지르기 전에 셋만 세라.' },
    { title: '촛불 · 정화(丁火)', img: '바람 앞의 촛불',
      outer: '조용하고 예의 바르며 섬세하다. 사람들이 속 이야기를 너한테 잘 털어놓는다.',
      inner: '속은 예리하고 완벽주의다. 한번 꽂히면 무섭게 파고들고, 신뢰가 깨지면 조용히 칼같이 정리한다.',
      shadow: '사소한 말 한마디를 밤새 백 번 곱씹는다. 겉으론 아무렇지 않은 척하지만 속으론 인정 욕심이 불같다.',
      weapon: '깊이 파고드는 집중력, 사람의 결을 읽는 감각', rx: '촛불은 바람을 막아야 오래 간다. 혼자 곱씹지 말고 불을 밖으로 내 보여라.' },
    { title: '큰 산 · 무토(戊土)', img: '좌우로 버티고 앉은 큰 산',
      outer: '듬직하고 쉽게 흔들리지 않는다. 말은 적어도 한번 뱉으면 무게가 있다.',
      inner: '고집은 산 같다. 남의 부탁은 거절 못 해 떠안고는, 본인이 납득 안 하면 천 년을 가도 안 움직인다.',
      shadow: '변화가 빠르면 속이 불안해지고 몸부터 무거워진다. 속으론 벼랑 끝까지 가 놓고 겉으론 태연한 척한다.',
      weapon: '중심을 잡는 무게감, 사람이 기대는 어른', rx: '산도 물길은 내줘야 산다. 한 번씩 남 말을 들어라.' },
    { title: '비옥한 들판 · 기토(己土)', img: '기름진 논밭',
      outer: '현실적이고 빈틈없어 보인다. 남 얘기 잘 들어주고 실속 있게 챙긴다.',
      inner: '의심과 검증이 많다. 아무리 친해도 속을 다 여는 데 오래 걸린다. 손해 보는 건 질색이지만 내 사람에겐 퍼준다.',
      shadow: '잡생각이 많고 일이 밀리면 스스로 자책하면서 주변을 통제하려 든다. 겉으론 순하지만 고집은 살아 있다.',
      weapon: '챙기는 손재주, 현실 감각', rx: '들판에 잡초 뽑듯 걱정도 좀 뽑아 버려라. 다 네 책임이 아니다.' },
    { title: '원석과 칼 · 경금(庚金)', img: '벼려지지 않은 무쇠덩이',
      outer: '시원시원하고 결단이 빠르다. 옳고 그름이 칼같고 맺고 끊음이 분명하다.',
      inner: '속은 정이 많고 여리다. 겉으로 세게 말해 놓고 혼자 미안해한다. 체면과 명분에 목숨을 건다.',
      shadow: '불공정한 꼴을 못 참아 지르고 나서 후회한다. 긴장이 어깨·목·머리로 굳어져 병이 된다.',
      weapon: '칼 같은 결단, 승부처의 배짱', rx: '칼은 사람을 베라고 있는 게 아니다. 칼을 쓸 곳을 가려라.' },
    { title: '보석 · 신금(辛金)', img: '세공된 보석',
      outer: '깔끔하고 세련됐다. 눈썰미가 좋고 자기 관리에 격이 있다.',
      inner: '자존심과 예민함이 극도로 높다. 남의 작은 평가에도 상처를 받고, 아니다 싶으면 미련 없이 돌아선다.',
      shadow: '완벽해야 한다는 압박에 스스로를 깎아먹는다. 화나면 차갑고 날카로운 말로 사람을 벤다.',
      weapon: '디테일을 잡는 감각, 아름다움을 아는 눈', rx: '보석도 흠이 있어야 사람이 다가온다. 완벽하지 않아도 된다.' },
    { title: '큰 바다 · 임수(壬水)', img: '도도하게 흐르는 큰 바다',
      outer: '스케일이 크고 여유 있어 보인다. 적응이 빠르고 말솜씨가 좋다.',
      inner: '속을 쉽게 안 보여준다. 머릿속으로 몇 수 앞을 이미 계산한다. 구속받거나 틀에 갇히는 걸 제일 싫어한다.',
      shadow: '자유가 막히면 무기력해지거나 갑자기 판을 뒤집는다. 감정이 들면 밀어붙이는 힘도 거세다.',
      weapon: '큰 그림을 그리는 지혜, 유연한 처세', rx: '바다도 둑이 있어야 배가 뜬다. 규칙 하나쯤은 남겨라.' },
    { title: '단비 · 계수(癸水)', img: '가뭄에 내리는 단비',
      outer: '조용하고 총명하다. 눈치가 백 단이고 상황을 빨리 읽는다.',
      inner: '속은 치밀하고 직관이 좋다. 감정 기복이 은근히 크다. 겉은 순해도 자기 선은 영리하게 지킨다.',
      shadow: '감정 소모가 심한 사람과 얽히면 급격히 지치고 혼자 동굴로 숨는다. 생각이 꼬리에 꼬리를 물어 잠을 설친다.',
      weapon: '직관, 남이 못 보는 속내를 읽는 힘', rx: '단비도 가뭄엔 소용없다. 쏟아붓지 말고 알맞게 내려라.' }
  ];

  // ---------- 십성 짧은 의미 ----------
  const TEN_MEAN = {
    '비견': '나와 같은 기운 — 독립심, 내 자존심, 내 편', '겁재': '빼앗는 기운 — 경쟁, 충동, 사람에게 새는 돈',
    '식신': '먹고사는 재주 — 입, 손기술, 꾸준함, 여유', '상관': '뿜어내는 재주 — 말, 재능, 반항, 구설',
    '편재': '흘러 들어오는 큰돈 — 사업·통큰 씀씀이', '정재': '꼬박꼬박 들어오는 돈 — 월급·알뜰·현실 감각',
    '편관': '나를 누르는 기운 — 압박, 승부, 무서운 추진력', '정관': '바른 규율 — 직장, 명예, 책임, 체면',
    '편인': '낯선 지혜 — 직관, 비법, 꼬인 생각, 문서', '정인': '감싸는 기운 — 어머니, 학업, 자격증, 의존'
  };
  const GROUP_MEAN = {
    '비겁': '내 편도 되고 도둑도 되는 사람 기운', '식상': '입과 손으로 뱉어내는 재주 기운', '재성': '손에 쥐는 돈과 결과물 기운',
    '관성': '나를 다스리고 누르는 규율·압박 기운', '인성': '나를 감싸고 채워 주는 배움·보호 기운'
  };

  // ---------- 신살 직설 사전 ----------
  const SHINSAL_INFO = {
    '천을귀인': { kind: '길', mean: '막히면 누가 손을 내밀어 주는 복. 큰 흉을 피해 간다.', warn: '귀인을 당연하게 여기고 함부로 쓰면 그 복도 닳는다.' },
    '문창귀인': { kind: '길', mean: '머리와 입으로 먹고사는 복. 글·말·자격·콘텐츠에 밥그릇이 붙는다.', warn: '머리만 굴리고 손을 안 놀리면 종이만 쌓인다.' },
    '천덕귀인': { kind: '길', mean: '하늘이 덕을 내렸다. 진짜 벼랑 끝에서 기적같이 풀리는 복.', warn: '덕을 베풀 줄 알아야 복이 이어진다.' },
    '월덕귀인': { kind: '길', mean: '사람들 사이에서 공짜로 신뢰를 얻는 복.', warn: '오지랖 넘으면 그 인덕도 물거품이 된다.' },
    '도화살': { kind: '중', mean: '사람 시선을 끄는 매력. 대면 영업·뷰티·콘텐츠·방송에서 돈이 된다.', warn: '이성 문제와 구설이 따라붙는다. 눈 마주치면 다 호감이라 착각하지 마라.' },
    '역마살': { kind: '중', mean: '한곳에 짱박혀 있으면 답답해 죽는다. 이동·유통·온라인·출장에서 돈이 붙는다.', warn: '발만 바쁘고 내려놓질 못하면 정착 자체가 안 된다.' },
    '화개살': { kind: '중', mean: '예술·직관·전문성의 눈. 남이 못 보는 디테일을 잡는다. 고독도 같이 온다.', warn: '혼자 파고들다 사람을 끊으면 재주만 남고 인연이 없다.' },
    '홍염살': { kind: '중', mean: '은근한 매력. 말 한 마디에 단골과 팬을 만든다.', warn: '정 들어가면 선을 못 긋는다.' },
    '양인살': { kind: '흉', mean: '칼을 품은 기운 — 승부처에서 목숨 걸고 덤빈다. 실력으로 쓰면 무서운 무기.', warn: '욱하는 화와 수술·사고. 칼을 벽에 걸어 두고 쓸 때만 꺼내라.' },
    '백호대살': { kind: '흉', mean: '호랑이 기운 — 한 방의 집중력과 돌파력. 변호사·의사·군인·사업가에 많다.', warn: '평소 안전·과로·혈광을 조심. 기세가 과하면 사람을 다친다.' },
    '괴강살': { kind: '중', mean: '대장 기운 — 총명하고 카리스마가 세다. 남 밑보다 오너로 설 때 빛난다.', warn: '독선과 고집으로 주변을 밀어낸다. 한 번 넘어지면 깊다.' },
    '귀문관살': { kind: '흉', mean: '귀신문 — 직관이 비상하고 사람 속을 꿰뚫는다. 예술·상담·무속·투자에 최고.', warn: '예민함·집착·불면·오해가 따라온다. 혼자 꼬아 생각할 때 병된다.' },
    '원진살': { kind: '흉', mean: '안 맞는 사이가 자꾸 얽힌다. 이유 없이 서운하고 뒤끝이 길다.', warn: '그 사람과는 가까이 말고 선을 그어라.' }
  };

  // ---------- 원국표 ----------
  function pillarData(ch) {
    const s = ch.saju, ds = s.d.s;
    const list = [
      { key: 'y', pos: '년주', role: '조상 · 초년', p: s.y, tenS: SD.getTenGod(ds, s.y.s), tenB: SD.getTenGod(ds, BRANCH_MAIN_STEM[s.y.b]), unseong: ch.unseong.yB },
      { key: 'm', pos: '월주', role: '부모 · 사회', p: s.m, tenS: SD.getTenGod(ds, s.m.s), tenB: SD.getTenGod(ds, BRANCH_MAIN_STEM[s.m.b]), unseong: ch.unseong.mB },
      { key: 'd', pos: '일주', role: '나 · 배우자', p: s.d, tenS: '일간', tenB: SD.getTenGod(ds, BRANCH_MAIN_STEM[s.d.b]), unseong: ch.unseong.dB },
      { key: 'h', pos: '시주', role: '자식 · 말년', p: s.h, tenS: s.h ? SD.getTenGod(ds, s.h.s) : '-', tenB: s.h ? SD.getTenGod(ds, BRANCH_MAIN_STEM[s.h.b]) : '-', unseong: s.h ? ch.unseong.hB : '-' }
    ];
    return list;
  }
  function pillarBoard(ch) {
    const s = ch.saju;
    const cols = pillarData(ch);
    const gm = ch.gongmang.gmSet;
    const shByPillar = { y: [], m: [], d: [], h: [] };
    ch.shinsal.forEach(x => {
      if (x.where.includes('년주')) shByPillar.y.push(x.name);
      if (x.where.includes('월주')) shByPillar.m.push(x.name);
      if (x.where.includes('일주')) shByPillar.d.push(x.name);
      if (x.where.includes('시주')) shByPillar.h.push(x.name);
    });
    let html = '<div class="pboard">';
    cols.forEach(c => {
      if (!c.p) {
        html += `<div class="pcol dim"><div class="ppos">${c.pos}</div><div class="pten">${c.role}</div><div class="pchar">?</div><div class="pchar">?</div><div class="pten">시 모름</div><div class="puns">-</div></div>`;
        return;
      }
      const isGm = gm.includes(c.p.b) && c.key !== 'd' ? true : gm.includes(c.p.b);
      const ts = c.tenS === '일간' ? '<b class="self">일간</b>' : c.tenS;
      html += `<div class="pcol ${c.key === 'd' ? 'me' : ''}">
        <div class="ppos">${c.pos}</div><div class="pten">${ts}</div>
        <div class="pchar el-${STEM_EL[c.p.s]}">${STEMS_HAN[c.p.s]}<span>${STEMS[c.p.s]}</span></div>
        <div class="pchar el-${BRANCH_EL[c.p.b]}">${BRANCHES_HAN[c.p.b]}<span>${BRANCHES[c.p.b]}</span></div>
        <div class="pten">${c.tenB}</div>
        <div class="puns">${c.unseong}</div>
        <div class="pjj">${SD.JIJANGGAN[c.p.b]}</div>
        ${isGm ? '<div class="pgm">공망</div>' : ''}
        <div class="psh">${shByPillar[c.key].slice(0, 2).join('·')}</div>
      </div>`;
    });
    html += '</div>';
    html += `<div class="pboard-cap">${c0Cap(ch)}</div>`;
    return html;
  }
  function c0Cap(ch) {
    const s = ch.saju;
    const lun = `${s.lunar.y}년 ${s.lunar.isLeap ? '윤' : ''}${s.lunar.m}월 ${s.lunar.d}일`;
    const sol = `${s.solar.y}.${String(s.solar.m).padStart(2, '0')}.${String(s.solar.d).padStart(2, '0')}`;
    return `양력 ${sol} · 음력 ${lun} · ${ch.saju.time >= 0 ? SD.HOUR_LABELS[ch.saju.time].split(' ')[0] : '시 모름'} · ${ch.saju.gender === 'F' ? '여자' : '남자'} · ${ANIMALS[s.y.b]}띠 · ${gz(s.d)}일주`;
  }

  function ohBars(ch) {
    const oh = ch.saju.oh;
    const max = Math.max(1, ...EL_ORDER.map(e => oh[e]));
    let h = '<div class="ohbars">';
    EL_ORDER.forEach(e => {
      h += `<div class="ohrow"><span class="ohel el-${e}">${e}</span><div class="ohbar"><i class="bg-${e}" style="width:${oh[e] === 0 ? 0 : Math.max(8, pct(oh[e], max))}%"></i></div><span class="ohnum">${oh[e]}</span></div>`;
    });
    h += '</div>';
    return h;
  }
  function tenBars(ch) {
    const c = ch.prof.counts;
    const max = Math.max(1, ...['비겁', '식상', '재성', '관성', '인성'].map(k => c[k]));
    let h = '<div class="ohbars tenbars">';
    [['비겁', '사람'], ['식상', '재주'], ['재성', '돈'], ['관성', '규율'], ['인성', '보호']].forEach(([k, sub]) => {
      h += `<div class="ohrow"><span class="ohel">${k}<em>${sub}</em></span><div class="ohbar"><i class="bg-ten${k}" style="width:${c[k] === 0 ? 0 : Math.max(8, pct(c[k], max))}%"></i></div><span class="ohnum">${c[k]}</span></div>`;
    });
    h += '</div>';
    return h;
  }
  function breakdown(rows) {
    let h = '<div class="brk">';
    rows.forEach(r => {
      const cls = r.delta > 0 ? 'plus' : r.delta < 0 ? 'minus' : '';
      h += `<div class="brkrow"><span class="brk-why">${r.why}</span><span class="brk-d ${cls}">${r.delta > 0 ? '+' : ''}${r.delta}</span></div>`;
    });
    h += '</div>';
    return h;
  }
  function scoreMeter(score, grade) {
    return `<div class="scorebox"><div class="scorenum">${score}<small>점</small></div><div class="scorebar">${meter(score)}</div><div class="scoregrade">등급 <b>${grade || ''}</b></div></div>`;
  }
  function rowsHas(rows, kw) { return rows.some(r => r.why.includes(kw)); }
  function deltaOf(rows, kw) { const r = rows.find(x => x.why.includes(kw)); return r ? r.delta : 0; }

  // ============================================================
  // 「할매의 첫눈 진단」 — 무료 맛보기 (소름 후크 → 더 알아보기)
  // ============================================================
  function firstSightBody(ch) {
    const s = ch.saju, ds = s.d.s, db = s.d.b, prof = ch.prof, c = prof.counts;
    const dm = DM[ds];
    const dB = SD.getTenGod(ds, BRANCH_MAIN_STEM[db]);
    const dbEl = BRANCH_EL[db];
    const y2026 = ch.seun[2026], y2027 = ch.seun[2027];
    const nm = nameOf(ch, '너');

    // 1) 성격 이중면
    const dual = `<p class="fs-p">${dm.outer}</p><p class="fs-p">${dm.inner}</p><p class="fs-p hit">${dm.shadow}</p>`;

    // 2) 돈 — 모이는 곳 vs 새는 구멍
    const mrows = ch.money.rows;
    const leak = mrows.filter(r => r.delta < 0).sort((a, b) => a.delta - b.delta)[0];
    const src = mrows.filter(r => r.delta > 0).sort((a, b) => b.delta - a.delta)[0];
    let moneyLine;
    if (c.재성 === 0) {
      moneyLine = `네 원국엔 <b>재성 글자가 하나도 없어.</b> 돈이 없어서가 아니라, 돈이 <b>네 손안에 머무는 통로가 안 뚫려 있다는 것이여.</b> 남이 벌어다 주는 판에서 네 몫을 챙기느냐, 아니면 평생 구경만 하느냐 — 이 한 갈림길이네 <b>돈그릇 ${ch.money.score}점(등급 ${ch.money.grade})</b>이 말해 주고 있다.`;
    } else if (c.재성 >= 2 && prof.strengthKey === '약') {
      moneyLine = `돈은 보인다. <b>재성 ${c.재성}개</b>가 깔려 있으니 돈 냄새는 맡는데, <b>네 몸이 그 돈을 못 감당한다.</b> 들어올 때는 쓸어담다가, <b>나가면 사람·건강·보증금으로 한꺼번에 빠져나간다.</b> 돈그릇 ${ch.money.score}점.`;
    } else if (c.비겁 >= 3) {
      moneyLine = `재성 ${c.재성}개로 돈은 들어오는디, <b>비겁이 ${c.비겁}개나 깔려 있어서</b> 들어온 돈을 사람이 먼저 가져간다. <b>동업·보증·빌려주기</b>가 너의 돈 구멍이여. 돈그릇 ${ch.money.score}점.`;
    } else if (c.식상 >= 2 && c.재성 >= 1) {
      moneyLine = `재주로 버는 돈은 확실하다 — <b>식상 ${c.식상}개가 재성 ${c.재성}개로 이어지는 자리</b>니 너는 벌 줄 안다. 문제는 버는 속도보다 <b>새는 속도</b>여. ${leak ? leak.why : '쓸 때 통 크게 쓰는 버릇'} — 여기서 통장이 먼저 새거든. 돈그릇 ${ch.money.score}점.`;
    } else {
      moneyLine = `<b>재성 ${c.재성}개</b>에 <b>${prof.strength} 기질</b> — 돈은 들어오는디 ${leak ? leak.why : '한 번 손에 들어오면 모으질 못한다'}. 돈그릇 ${ch.money.score}점, 등급 ${ch.money.grade}. 이 점수 안에 <b>어느 해에 목돈이 들어오고 어느 해에 샐지</b>가 다 적혀 있다.`;
    }

    // 3) 인연 — 사람에게 데이는 이유
    const isF = s.gender === 'F';
    const starName = isF ? '관성' : '재성';
    const star = ch.love.star;
    const dBStr = SD.yukchinOf(dB, s.gender);
    let loveLine;
    if (isF && prof.detail['편관'] >= 1 && prof.detail['정관'] >= 1) {
      loveLine = `여자 사주에 <b>편관·정관이 둘 다 들어 있다(관살 혼잡)</b>. 눈에 차는 양반도, 속 편한 양반도 다 붙는디 <b>정작 오래 간 양반은 없다.</b> ${dB === '상관' || dB === '식신' || prof.detail['상관'] >= 2 ? '게다가 일지가 <b>' + dB + '</b>라, 입으로 사람 기를 빼놓는 것이 네 문제여. ' : ''}네가 사람한테 데이는 건 못된 사람을 만나서가 아니라 <b>사람을 고르는 네 눈이 먼저 헛돌아서다.</b>`;
    } else if (ch.gongmang.hits.includes('일지')) {
      loveLine = `일지가 <b>공망</b>이다. 배우자 자리가 비었다는 것이여. 사람은 들어오는데 <b>정작 니 속을 채우는 양반은 잘 안 들어온다.</b> 겉만 번지르르한 인연에 정 붙이고, 속 빈 관계에서 너만 목메달게 된다.`;
    } else if (dB === '비견' || dB === '겁재') {
      loveLine = `배우자 자리(일지)가 <b>${dB}</b>여. 친구처럼 지내는 사람이 붙는디, <b>둘 다 자존심이 하늘 같아서</b> 누가 먼저 고개 숙이고는 한 번도 못 본다. 이기고 싶어서 하는 말이 사람을 떠나게 만든다.`;
    } else if (dB === '상관' || dB === '편관' || dB === '정관') {
      loveLine = `배우자 자리에 <b>${dB}</b>이 꽂혀 있다. 너는 사람을 <b>가르치려는 버릇</b>이 있고, 상대는 그걸 잔소리로 받아들인다. 사람에게 데이는 건 남이 모질어서가 아니라 <b>네가 정 들기 전에 이미 다 재어 봤기 때문</b>이여.`;
    } else if (dB === '편재' || dB === '정재') {
      loveLine = `배우자 자리에 <b>${dB}</b>가 있다. 사람을 볼 때 <b>먼저 셈을 해 본다.</b> 조건, 돈, 앞으로의 그림. 그런데 정작 마음이 가는 사람은 셈이 안 맞는 양반이어서, <b>이성과 감정이 자꾸 서로 다른 사람을 가리킨다.</b>`;
    } else {
      loveLine = `배우자 자리에 <b>${dB}</b>이 깔려 있어 ${dB === '식신' ? '내가 챙겨 주는 사람에게 정을 붙이는데, 주는 만큼 돌려받지 못하면 서운함이 곪는다' : dB === '정인' || dB === '편인' ? '나를 감싸 주는 사람에게 기대는데, 그 기대가 커지면 사람이 무거워져 떠난다' : '내 색깔이 너무 진해서 상대가 맞춰 오다 지친다'}. 사람에게 데이는 건 늘 <b>같은 구멍</b>에서 시작된다.`;
    }

    // 4) 2026~2027 전환기 절벽 후크
    const y26desc = describeSeunHook(y2026, ch);
    const y27desc = describeSeunHook(y2027, ch);
    const badMonth27 = worstMonth2027(ch);
    const cliff = `지금 <b>2026 병오년</b>은 ${y26desc}.<br>그리고 내년 <b>2027 정미년</b>은 ${y27desc}.<br><span class="fs-cliff">특히 <b>${badMonth27.label}</b>, 그 달에 네 기둥의 <b>${badMonth27.hit}</b> — 이 자리가 정면으로 흔들린다.</span> 그 달에 무슨 일이 벌어지는지 — 할매가 장부에 다 적어 놨다.`;

    const fsBlocks = [
      { h: '① 눈을 보니 — 겉과 속이 이렇게 다르다', body: dual },
      { h: '② 돈 — 어디서 모이고 어디로 새냐', body: `<p class="fs-p">${moneyLine}</p>` },
      { h: '③ 사람 — 네가 데이는 이유', body: `<p class="fs-p">${loveLine}</p>` },
      { h: '④ 2026~2027 — 네 자리를 흔드는 때', body: `<p class="fs-p">${cliff}</p>`, cliff: true }
    ];
    const chHook = crisisHookBlock(ch);
    if (chHook) fsBlocks.push(chHook);
    const cbHook = comboHookBlock(ch);
    if (cbHook) fsBlocks.push(cbHook);
    return {
      nm, title: '할매의 첫눈 진단',
      sub: `${gz(s.d)}일주 · ${DM[ds].title.split('·')[0].trim()} · ${prof.strength}`,
      blocks: fsBlocks
    };
  }

  function describeSeunHook(y, ch) {
    const nm = ['년지', '월지', '일지', '시지'];
    const hits = y.hits;
    let t = '';
    if (hits.chung.includes('일지')) t = `너의 배우자 자리(일지 ${BRANCHES[ch.saju.d.b]})와 <b>정면 충(沖)</b>이다. 살던 집·가정·가까운 사람 중 하나는 판이 바뀐다`;
    else if (hits.chung.length) t = `${hits.chung[0]}를 <b>충(沖)</b>으로 친다 — 환경이 통째로 흔들린다`;
    else if (hits.yuk.includes('일지')) t = `너의 일지와 <b>합(合)</b>으로 묶인다 — 사람이 들어오고 판이 커진다`;
    else if (hits.hyung.length) t = `${hits.hyung[0]}와 <b>형(刑)</b>이 걸린다 — 가까운 사람과 틀어진다`;
    else if (hits.hae.length || hits.pa.length) t = `${hits.hae.concat(hits.pa)[0]}에서 <b>${hits.hae.length ? '해(害)' : '파(破)'}</b>가 걸린다 — 사소한 데서 발목 잡힌다`;
    else if (y.isGuiin) t = `<b>천을귀인</b>이 들어온다 — 막히면 누가 손을 내민다`;
    else t = `네 일간에 <b>${y.tenS}·${y.tenB}</b>가 들어온다 — ${y.tenS === '정관' || y.tenS === '편관' ? '책임과 압박이 무겁게 올라온다' : y.tenS === '정재' || y.tenS === '편재' ? '돈이 움직이되 집에 잘 안 남는다' : y.tenS === '식신' || y.tenS === '상관' ? '입과 재주가 나서지만 말실수가 따라온다' : '사람 사이에서 시끄럽고 내 자리부터 챙겨야 한다'}`;
    return t;
  }
  function worstMonth2027(ch) {
    const s = ch.saju;
    const months = SD.getYearMonths(2027).filter(mo => !mo.isLeap);
    let worst = null;
    months.forEach(mo => {
      const mb = (2 + mo.m - 1) % 12;
      const ms = (8 + mo.m - 1) % 10;
      let sc = 0; const hits = [];
      [['년지', s.y.b], ['월지', s.m.b], ['일지', s.d.b]].concat(s.h ? [['시지', s.h.b]] : []).forEach(([lab, br]) => {
        const rel = SD.branchRelBetween(mb, br);
        if (rel.includes('충')) { sc += 3; hits.push(lab + ' 충'); }
        if (rel.includes('형')) { sc += 2; hits.push(lab + ' 형'); }
        if (rel.includes('파')) { sc += 1; hits.push(lab + ' 파'); }
        if (rel.includes('해')) { sc += 1; hits.push(lab + ' 해'); }
      });
      if (SD.getTenGod(s.d.s, BRANCH_MAIN_STEM[mb]) === '편관' || SD.getTenGod(s.d.s, BRANCH_MAIN_STEM[mb]) === '상관') sc += 1;
      if (!worst || sc > worst.sc) worst = { sc, hits, mo, mb, ms, label: `2027년 음력 ${mo.m}월경(양력 ${monthStartSolar(2027, mo.m)})` };
    });
    const hit = worst.hits.length ? worst.hits.join(' · ') : `${TEN_OF_BRANCH(ch, worst.mb)} 기운`;
    return { label: worst.label, hit, sc: worst.sc };
  }
  function monthStartSolar(y, lm) {
    const s = SD.lunarToSolar(y, lm, 1, false);
    return s ? `${s.m}월 ${s.d}일` : '';
  }
  function TEN_OF_BRANCH(ch, mb) { return SD.getTenGod(ch.saju.d.s, BRANCH_MAIN_STEM[mb]); }

  // ============================================================
  // 1. 할매가 봐주는 오늘의 운세
  // ============================================================
  const TODAY = {
    '비견': { lead: ['오늘은 내 편이 하나 붙는 날이여. 남 기대지 말고 내 발로 서면 길이 열린다.', '오늘 같은 날은 남 따라가지 말고 네 고집대로 밀고 나가 봐라. 답이 있다.', '오늘은 내 자리, 내 이름을 챙기기 좋은 날이여. 누구 눈치 보지 마라.'], good: '내 이름 걸고 하는 일, 혼자만의 결정, 첫 걸음', bad: '동업 제안, 돈 나누는 일, 남이 시키는 대로 가기' },
    '겁재': { lead: ['오늘은 사람에게 돈 뜯기기 쉬운 날이여. 지갑 잡아라.', '오늘은 경쟁·충동의 날이여. 한 번 지르면 두 번 후회한다.', '오늘 남 말에 넘어가면 네가 손해 본다. 입은 닫고 지갑은 잠가라.'], good: '경쟁에서 이겨야 하는 승부 한 판, 미뤄 둔 말 정리', bad: '보증·빌려주기·함께 사기·충동결제' },
    '식신': { lead: ['오늘은 입과 손이 잘 풀리는 날이여. 먹고, 만들고, 베풀어라.', '오늘 같은 날은 재주로 사람을 얻는다. 잘해 준 만큼 돌아온다.', '오늘은 배가 부르고 마음이 풀리는 날이여. 좋은 음식 나눠 먹어라.'], good: '손님 응대, 음식·재주 나누기, 글·영상 올리기', bad: '굶기, 무리한 다이어트, 말 아끼다 오해 사기' },
    '상관': { lead: ['오늘은 입으로 복이 들어오고 입으로 복이 나가는 날이여. 말을 좀 아껴.', '오늘은 말이 칼이 되는 날이여. 옳은 말도 고운 말로 꺼내라.', '오늘은 재주가 빛나는데 윗사람과 부딪치기 쉽다. 자존심은 주머니에 넣어 둬라.'], good: '발표·영상·창작, 할 말이면 조용히 글로 쓰기', bad: '윗사람과 정면 충돌, 뒤에서 흉보기, 옳은 말 세게 하기' },
    '편재': { lead: ['오늘은 돈 냄새가 나는 날이여. 기회가 지나가니 잡을 것은 잡아라.', '오늘은 씀씀이가 커지기 쉬운 날이여. 통 크게 쓰되 계산서는 챙겨라.', '오늘은 움직이는 돈이여. 가만히 있으면 남이 가져간다.'], good: '영업·거래처 연락, 외출·이동, 큰 건 조건 잡기', bad: '노름·투기, 술자리 지출, 호의에 보증 서기' },
    '정재': { lead: ['오늘은 꼬박꼬박 들어오는 돈이 이자가 붙는 날이여. 장부 정리해라.', '오늘은 실속 차리는 날이여. 화려하진 않아도 남는 게 있다.', '오늘은 한 푼이 두 푼 되는 날이여. 외상값 받으러 가기 딱 좋다.'], good: '외상값 회수, 적금·장부 정리, 꼭 필요한 물건 사기', bad: '윗돈 노려 욕심내기, 사람 좋아 베풀기' },
    '편관': { lead: ['오늘은 압박이 무겁게 올라오는 날이여. 등 펴고 하나만 해라.', '오늘은 누가 시비 걸기 쉬운 날이여. 받아치지 말고 흘려보내라.', '오늘은 승부처여. 무서워할 때가 아니라 침착할 때다.'], good: '급한 일 처리, 결단 내려야 할 일, 운동으로 땀 빼기', bad: '욱해서 받아치기, 음주, 밤늦게 운전' },
    '정관': { lead: ['오늘은 체면과 순서가 중요한 날이여. 격식 차리면 복이 따른다.', '오늘은 윗사람·기관에 할 말 있으면 정식으로 해라. 정직이 이긴다.', '오늘은 약속을 칼같이 지키면 신뢰가 쌓이는 날이여.'], good: '관공서·계약·면접·윗사람 보고, 서류 제출', bad: '약속 어기기, 편법, 규칙 무시' },
    '편인': { lead: ['오늘은 직관이 날카로운 날이여. 이상하게 꽂히는 걸 믿어라.', '오늘은 혼자만의 생각이 깊어지는 날이여. 남 말에 흔들리지 마라.', '오늘은 낯선 길·새로운 배움이 열리는 날이여. 다만 생각만 늘어놓지 마라.'], good: '공부·자격 공부, 조용히 계획 짜기, 병원 검진', bad: '남 말 곧이곧대로 듣기, 밤새 생각하기, 혼자 꼬아 짜증 내기' },
    '정인': { lead: ['오늘은 누가 배려해 주는 날이여. 고맙다는 말 꼭 해라.', '오늘은 배움·문서에 복이 붙는다. 자격증·서류 일은 오늘해라.', '오늘은 몸과 마음을 채우는 날이여. 따뜻한 밥 한 그릇 챙겨 먹어라.'], good: '공부·독서, 서류·계약 검토, 어머니·스승에게 연락', bad: '남에게 기대어 결정 맡기기, 잔걱정에 잠 설치기' }
  };

  function today(ch, date) {
    const d = date || new Date();
    const y = d.getFullYear(), m = d.getMonth() + 1, dd = d.getDate();
    const dow = ['일', '월', '화', '수', '목', '금', '토'][d.getDay()];
    const dgz = SD.getGanzhiDay(y, m, dd);
    const mgz = SD.getMonthGanzhi(y, m, dd);
    const ygz = (mgz) ? mgz : SD.getYearGanzhi(y);
    const s = ch.saju, ds = s.d.s;
    const tS = dgz.s, tB = dgz.b;
    const tenS = SD.getTenGod(ds, tS);
    const tenB = SD.getTenGod(ds, BRANCH_MAIN_STEM[tB]);
    const seed = hashStr(`${y}-${m}-${dd}-${ds}-${s.d.b}`);

    // 오늘 지지 vs 내 원국
    const relHits = [];
    [['년지', s.y.b], ['월지', s.m.b], ['일지', s.d.b]].concat(s.h ? [['시지', s.h.b]] : []).forEach(([lab, br]) => {
      const rel = SD.branchRelBetween(tB, br);
      rel.forEach(r => { if (r !== '반합') relHits.push({ lab, r, br }); else relHits.push({ lab, r, br }); });
    });
    const chung = relHits.filter(x => x.r === '충');
    const hyung = relHits.filter(x => x.r === '형');
    const hae = relHits.filter(x => x.r === '해' || x.r === '파');
    const yuk = relHits.filter(x => x.r === '육합' || x.r === '반합');
    const gmToday = SD.gongmangOfGanzhi(tS, tB);
    const gmHit = ['년지', '월지', '일지'].concat(s.h ? ['시지'] : []).filter((lab, i) => { const br = [s.y.b, s.m.b, s.d.b, s.h ? s.h.b : -1][i]; return br >= 0 && gmToday.includes(br); });
    const isGuiin = (SD.GUIIN_MAP[ds] || []).includes(tB);
    const isCheon = (ch.shinsal.some(x => x.name === '천을귀인'));
    // 천간 관계
    let stemRel = '';
    if ((tS + ds) % 10 === 5 && tS !== ds) stemRel = '천간합';
    else if (Math.abs(tS - ds) === 6) stemRel = '천간충';

    // 점수
    let sc = 50;
    if (['식신', '정재', '정관', '정인'].includes(tenS)) sc += 8;
    if (['상관', '편관', '겁재'].includes(tenS)) sc -= 6;
    if (['식신', '정재', '정관', '정인'].includes(tenB)) sc += 6;
    if (['상관', '편관', '겁재'].includes(tenB)) sc -= 4;
    if (isGuiin) sc += 12;
    if (chung.length) sc -= 12; else if (hyung.length) sc -= 6; else if (hae.length) sc -= 3;
    if (yuk.length) sc += 7;
    if (gmHit.length) sc -= 7;
    if (stemRel === '천간합') sc += 5; if (stemRel === '천간충') sc -= 5;
    const elToday = STEM_EL[tS];
    if (elToday === ch.yongsin.yong) sc += 8; else if (elToday === ch.yongsin.gi) sc -= 8;
    sc = Math.max(10, Math.min(97, Math.round(sc)));
    const mood = sc >= 75 ? '길한 날' : sc >= 58 ? '무난한 날' : sc >= 45 ? '조심할 날' : '꾹 참아야 하는 날';

    // 한 줄 총평 — 십성 우선 + 관계 보정
    let lead;
    if (chung.some(x => x.lab === '일지')) lead = `오늘은 일진이 네 배우자 자리(${BRANCHES[s.d.b]})를 <b>정면으로 친다</b>. 가까운 사람과 말 한마디에 불이 붙는 날이여. 아무리 옳아도 오늘은 한 발 물러서라.`;
    else if (chung.length) lead = `오늘은 일진이 네 ${chung[0].lab}를 <b>충</b>으로 흔든다. 계획대로 안 흘러가니 일정은 여유 있게 잡고, 큰 계약·이사는 미뤄라.`;
    else if (isGuiin) lead = `오늘은 <b>천을귀인</b>이 붙는 날이여. 막혀 있던 일에 누가 손을 내밀어 준다. 부탁할 게 있으면 오늘 꺼내 봐라.`;
    else if (gmHit.length) lead = `오늘은 일진이 네 ${gmHit[0]} 자리 <b>공망</b>을 밟는다. 기대한 답장·돈·호의는 반만 온다고 봐라. 오늘 받은 약속은 종이에 적어 둬라.`;
    else if (stemRel === '천간충') lead = `오늘은 하늘이 네 일간과 부딪친다. 윗사람·기관과 정면 부딪치면 네가 진다. 오늘은 한 발 뒤로 물러서라.`;
    else {
      const arr = (TODAY[tenS] || TODAY['비견']).lead;
      lead = pick(arr, seed);
    }
    if (chung.length || hyung.length) lead += ` <b>오늘은 말을 아껴라.</b>`;

    // block 1 오늘의 기운
    const relText = [];
    if (chung.length) relText.push(`<b>${chung.map(x => x.lab).join('·')}와 충(沖)</b>`);
    if (hyung.length) relText.push(`<b>${hyung.map(x => x.lab).join('·')}와 형(刑)</b>`);
    if (hae.length) relText.push(`<b>${hae.map(x => x.lab).join('·')}와 ${hae[0].r}(破·害)</b>`);
    if (yuk.length) relText.push(`<b>${yuk.map(x => x.lab).join('·')}와 합(合)</b>`);
    if (stemRel) relText.push(`일간과 <b>${stemRel}</b>`);
    const b1 = `<p>오늘은 <b>${gz({ s: tS, b: tB })}일</b>. 하늘의 <b>${tenS}</b>(${TEN_MEAN[tenS].split('—')[0].trim()})에 땅의 <b>${tenB}</b>가 깔린 날이여.</p>
      <p>${tenS === '상관' || tenB === '상관' ? '입이 근질근질하고 내가 옳다는 생각이 앞선다. 한 마디 덜 해서 잃을 건 없고, 한 마디 더 해서 잃을 건 많다.' : tenS === '편재' || tenS === '정재' ? '돈 냄새가 나고 굴러온 돈이 보이는 날이다. 보이면 다 내 돈은 아니니, 조건과 서류부터 확인해라.' : tenS === '편관' || tenS === '정관' ? '위에서 누르는 일, 시비, 책임이 몰린다. 정면으로 맞서면 피곤하니 순서대로 하나씩만 처리해라.' : tenS === '식신' || tenB === '식신' ? '배와 마음이 편하고 재주가 잘 풀린다. 사람에게 잘해 준 게 그대로 돌아온다.' : tenS === '편인' || tenS === '정인' ? '생각이 깊어지고 배움·문서에 복이 붙는다. 다만 생각만 많아지면 밤에 잠이 안 온다.' : '내 기운이 세지는 날이여. 남 눈치 보지 말고 내 일에 집중하면 성과가 난다.'}</p>
      ${relText.length ? `<p>내 원국과 오늘 일진: ${relText.join(' · ')}. ${chung.length ? '부딪치는 자리에서 그날의 일이 터지니 그 자리만 조심해라.' : yuk.length ? '합이 걸려 사람이 들어오고 일이 붙는다. 좋은 인연 하나 만날 수 있는 날이다.' : hyung.length ? '가까운 사람과 틀어지기 쉬우니 말끝을 부드럽게.' : ''}</p>` : ''}
      ${gmHit.length ? `<p><b>공망:</b> 오늘 일진이 네 ${gmHit.join('·')} 공망을 건드린다. 기대한 만큼 안 오더라도 화내지 마라. 오늘은 기다리는 날이 아니라 준비하는 날이다.</p>` : ''}`;

    // block 2 조심할 것
    const td = TODAY[tenS] || TODAY['비견'];
    const cautions = [];
    cautions.push(`<b>${td.bad}</b> — 오늘의 십성이자 ${tenS} 기운이 만드는 함정이여.`);
    if (chung.length) cautions.push('부딪치는 자리에서 감정이 터진다. 운전·이사·계약·큰 지출은 오늘 피하드라.');
    if (tenS === '상관' || tenB === '상관') cautions.push('말실수 하나가 한 달 관계를 먹는다. 보내기 전에 한 번 읽어라.');
    if (tenS === '겁재') cautions.push('"나중에 갚을게"라는 말은 오늘 귓등으로 흘려라. 돈 나가는 일은 전부 내일로.');
    const weakEl = ch.saju.oh[EL_ORDER[0]] === 0 ? EL_ORDER[0] : EL_ORDER.slice().sort((a, b) => ch.saju.oh[a] - ch.saju.oh[b])[0];
    cautions.push(`몸은 <b>${weakEl === '목' ? '목·어깨·눈' : weakEl === '화' ? '심장·수면·눈' : weakEl === '토' ? '위장·소화' : weakEl === '금' ? '기관지·피부·어깨' : '허리·방광·하체'}</b>가 먼저 신호를 보낸다.`);
    const b2 = '<ul>' + cautions.map(x => `<li>${x}</li>`).join('') + '</ul>';

    // block 3 써먹을 것
    const luckyEl = ch.yongsin.yong;
    const LUCKY_COLOR = { '목': '초록·청록 계열', '화': '붉은 주황·버건디', '토': '베이지·노란 계열', '금': '흰색·회색·은색', '수': '검정·남색·파랑' };
    const LUCKY_DIR = { '목': '동쪽', '화': '남쪽', '토': '중앙·남서', '금': '서쪽', '수': '북쪽' };
    const LUCKY_NUM = { '목': '3·8', '화': '2·7', '토': '5·0', '금': '4·9', '수': '1·6' };
    const HOUR_GOOD = { '목': '아침 7~11시', '화': '한낮 11~15시', '토': '오후 13~17시', '금': '저녁 17~19시', '수': '밤 21~23시' };
    const b3 = `<ul>
      <li><b>오늘 하면 좋은 일:</b> ${td.good}</li>
      <li><b>오늘 미룰 일:</b> ${td.bad}</li>
      <li><b>행운의 결:</b> ${LUCKY_COLOR[luckyEl]}, ${LUCKY_DIR[luckyEl]}쪽, 숫자 ${LUCKY_NUM[luckyEl]} — 오늘의 용신(${luckyEl}) 기운이여. 작은 것 하나만 바꿔도 기가 다르게 흐른다.</li>
      <li><b>기운이 트이는 때:</b> ${HOUR_GOOD[luckyEl]} — 중요한 연락·약속은 이 시간에 잡아라.</li>
      <li><b>오늘의 말 한마디:</b> ${tenS === '상관' || chung.length ? '“그렇게 해 보시지요.” — 받아치는 대신 이 한마디면 오늘 다 넘어간다.' : tenS === '편재' || tenS === '정재' ? '“조건을 종이로 주세요.” — 말로 한 약속은 오늘 따라오지 않는다.' : '“고맙습니다.” — 오늘 이 한마디가 복을 부른다.'}</li>
    </ul>`;

    // 처방
    const rxPool = {
      high: ['오늘은 물러설 때가 아니다. 하나만 골라 밀고 나가라.', '기운이 네 편이다. 미뤄 둔 그 일, 오늘 첫 삽을 떠라.', '오늘 베푼 만큼 돌아온다. 먼저 손 내밀어라.'],
      mid: ['오늘은 하나만 해라. 두 개 욕심내면 둘 다 놓친다.', '말은 짧게, 일은 하나만, 저녁은 일찍. 이 셋이면 오늘은 무사하다.', '속도보다 순서다. 급하면 한 번 더 확인해라.'],
      low: ['오늘은 싸우지 말고 살아남아라. 내일이 진짜다.', '지갑 닫고 입 닫고 빨리 자라. 오늘은 그게 최고의 처방이다.', '기대를 접어라. 오늘 받은 것에 감사하면 내일 더 들어온다.']
    };
    const rx = pick(sc >= 72 ? rxPool.high : sc >= 50 ? rxPool.mid : rxPool.low, seed + 7);

    const summary = `[${y}년 ${m}월 ${dd}일 ${dow}요일 · ${gz({ s: tS, b: tB })}일] ${tenS}·${tenB} · ${sc}점 (${mood})`;

    return {
      no: 1, seal: '一', id: 'today', title: '할매가 봐주는 오늘의 운세',
      sub: `${y}년 ${m}월 ${dd}일 (${dow}) · ${gz(SD.getYearGanzhi(y))}년 ${gz(mgz)}월 ${gz({ s: tS, b: tB })}일`,
      teaser: `${mood} (${sc}점) — ${lead.replace(/<[^>]+>/g, '').slice(0, 46)}…`,
      lead, score: sc, mood,
      blocks: [
        { h: '오늘의 기운', body: b1 },
        { h: '오늘 조심할 것', body: b2 },
        { h: '오늘 써먹을 것', body: b3 }
      ],
      rx, summary
    };
  }

  // ============================================================
  // 2. 내가 타고난 평생 팔자
  // ============================================================
  function lifetime(ch) {
    const s = ch.saju, ds = s.d.s, prof = ch.prof, c = prof.counts, ys = ch.yongsin;
    const dm = DM[ds];
    const dB = SD.getTenGod(ds, BRANCH_MAIN_STEM[s.d.b]);
    const mB = SD.getTenGod(ds, BRANCH_MAIN_STEM[s.m.b]);
    const season = { 2: '이른 봄 문턱', 3: '봄 한가운데', 4: '봄 끝자락', 5: '초여름', 6: '한여름 뙤약볕', 7: '여름 끝자락', 8: '초가을', 9: '가을 한가운데', 10: '가을 끝자락', 11: '초겨울', 0: '한겨울 한복판', 1: '겨울 끝자락' }[s.m.b];
    const oh = s.oh;
    const sortedEl = EL_ORDER.slice().sort((a, b) => oh[b] - oh[a]);
    const maxEl = sortedEl[0], minEl = sortedEl[4];
    const zeroEls = EL_ORDER.filter(e => oh[e] === 0);
    const overEls = EL_ORDER.filter(e => oh[e] >= 3);
    const elName = { '목': '나무', '화': '불', '토': '흙', '금': '쇠', '수': '물' };

    // ---- 총평
    const lead = `${season}, ${dm.img} 한 그루. <b>${dm.title}</b>에 일지는 <b>${BRANCHES_HAN[s.d.b]}(${dB})</b>, 몸은 <b>${prof.strength}</b> — 한마디로 <b>“${coreOneLiner(ch)}”</b>`;

    const coreOne = `<p>${season}에 태어난 ${dm.img}가 일주(일지)에 ${BRANCHES_HAN[s.d.b]}(${dbElOf(s.d.b)})를 깔고 앉았다. ${dB === '비견' || dB === '겁재' ? '배우자 자리에 내 동상이 하나 더 서 있는 꼴이라, 누구와 붙어도 내 자존심이 먼저다.' : dB === '식신' || dB === '상관' ? '배우자 자리에서 재주가 뿜어 나온다 — 말과 손으로 사람을 먹이고, 그 재주로 돈을 번다.' : dB === '편재' || dB === '정재' ? '배우자 자리에 돈이 놓여 있다 — 결혼·동업·거래가 곧 돈의 판이 된다.' : dB === '편관' || dB === '정관' ? '배우자 자리에 규율이 꽂혀 있어, 남에게 잡히기 싫으면서도 잡아 주는 사람이 있어야 바로 선다.' : '배우자 자리에 보호 기운이 깔려, 누가 감싸 주면 힘을 내지만 혼자면 생각이 꼬리 문다.'}</p>
      <p>${dm.outer} ${dm.inner}</p>
      <p class="hit">${dm.shadow}</p>`;

    // ---- 오행
    let ohText = `<p>오행을 세어 보면 <b>${maxEl}(${oh[maxEl]}개)</b>가 제일 세고 <b>${minEl}(${oh[minEl]}개)</b>가 제일 얇다.</p>`;
    if (overEls.length) {
      ohText += `<p class="hit"><b>${overEls.join('·')} 기운이 넘친다.</b> ${ohBluntOver(overEls[0])}</p>`;
    }
    if (zeroEls.length) {
      ohText += `<p><b>${zeroEls.join('·')} 기운은 아예 없다.</b> ${ohBluntZero(zeroEls[0])}</p>`;
    } else if (oh[minEl] <= 1) {
      ohText += `<p><b>${minEl}가 겨우 ${oh[minEl]}개다.</b> ${ohBluntZero(minEl)}</p>`;
    }
    ohText += `<p>${ohWText(ch)}</p>`;

    // ---- 십성 분포
    const domGroup = ['비겁', '식상', '재성', '관성', '인성'].slice().sort((a, b) => c[b] - c[a])[0];
    const has = k => c[k] > 0;
    let tenText = `<p>${tenDistText(ch, domGroup)}</p>`;
    tenText += `<p><b>초년·조상 자리(년주 ${gz(s.y)})</b>는 ${SD.getTenGod(ds, s.y.s)}·${SD.getTenGod(ds, BRANCH_MAIN_STEM[s.y.b])} — ${palaceBlunt('y', s.y.s, BRANCH_MAIN_STEM[s.y.b], ch)}</p>`;
    tenText += `<p><b>부모·사회 자리(월주 ${gz(s.m)})</b>는 ${SD.getTenGod(ds, s.m.s)}·${mB} — ${palaceBlunt('m', s.m.s, BRANCH_MAIN_STEM[s.m.b], ch)}</p>`;
    tenText += `<p><b>배우자 자리(일지 ${BRANCHES_HAN[s.d.b]} ${dB})</b> — ${palaceBlunt('d', s.d.b, BRANCH_MAIN_STEM[s.d.b], ch)}</p>`;
    if (s.h) tenText += `<p><b>자식·말년 자리(시주 ${gz(s.h)})</b>는 ${SD.getTenGod(ds, s.h.s)}·${SD.getTenGod(ds, BRANCH_MAIN_STEM[s.h.b])} — ${palaceBlunt('h', s.h.s, BRANCH_MAIN_STEM[s.h.b], ch)}</p>`;
    else tenText += `<p><b>시주를 모른다</b> — 자식·말년 자리는 장부 뒤쪽에 따로 적어 놨다. 태어난 시만 알면 그 칸도 채울 수 있다.</p>`;

    // ---- 용신·기신 (프리미엄)
    const yongText = `<p>${yongsinBlunt(ch)}</p>
      <p>${ys.johuNote}</p>
      <p><b>쓸 기운(용신·희신):</b> ${ys.yong} · ${ys.hee} &nbsp;|&nbsp; <b>피할 기운(기신):</b> ${ys.gi}${ys.gu ? ' · ' + ys.gu : ''}</p>
      <ul class="luckyul">
        <li><b>색</b> — ${LUCKY_COLOR[ys.yong]}</li>
        <li><b>방향</b> — ${LUCKY_DIR[ys.yong]} 쪽</li>
        <li><b>숫자</b> — ${LUCKY_NUM[ys.yong]}</li>
        <li><b>생활</b> — ${LUCKY_HABIT[ys.yong]}</li>
        <li><b>귀인 성씨</b> — ${SURNAME_BY_EL[ys.yong]}</li>
      </ul>`;

    // ---- 합충형파해
    const relText = buildRelBlunt(ch);

    // ---- 공망
    const gm = ch.gongmang;
    let gmText = `<p>이 사주는 <b>${BRANCHES[gm.gm1]}·${BRANCHES[gm.gm2]} 공망(空亡)</b>이 걸린 판이다. 공망이란 기둥에 구멍이 뚫렸다는 소리여 — 채우려 해도 물이 새는 자리다.</p>`;
    if (gm.hits.length) {
      gmText += `<p class="hit"><b>공망이 ${gm.hits.join('·')}에 딱 걸려 있다.</b> ${gmBlunt(gm.hits[0])}</p>`;
    } else {
      gmText += `<p>원국 네 기둥에는 공망이 안 걸렸다. 다만 <b>운에서 들어오는 ${BRANCHES[gm.gm1]}·${BRANCHES[gm.gm2]} 해</b>에는 애써 벌인 일이 허로 돌아가니, 그 해엔 욕심을 접어라. (${gm.nextGmYears.slice(0, 3).map(x => x.year + '년 ' + x.ganzhi).join(', ')} …)</p>`;
    }

    // ---- 지장간·신살
    let hidText = '<p>지지는 겉으로 보이는 글자 하나에 속에 <b>지장간</b>이 숨어 있다. 사람은 겉이 다가 아니라는 말이 이 칸에서 나온다.</p><ul>';
    pillarData(ch).forEach(pd => {
      if (!pd.p) return;
      const stems = SD.JIJANGGAN_STEMS[pd.p.b];
      const desc = stems.map(st => `${STEMS_HAN[st]}${STEMS[st]}(${SD.getTenGod(ds, st)})`).join(' → ');
      hidText += `<li><b>${pd.pos} ${BRANCHES_HAN[pd.p.b]}(${BRANCHES[pd.p.b]})</b>: ${desc} — ${hiddenBlunt(pd.p.b, stems, ch)}</li>`;
    });
    hidText += `</ul>`;
    hidText += shinsalBlunt(ch);

    // ---- 성격 명암
    const shadows = [];
    if (c.비겁 >= 3) shadows.push('<b>고집과 자존심</b>이 뼈에 박혀 있다. 남 말을 끝까지 듣지 않고, 내 방식대로 안 되면 아예 손을 뗀다.');
    if (c.상관 >= 2) shadows.push('<b>입이 칼이다.</b> 옳은 말도 세게 하면 흉이 된다. 뒤끝 없는 사람이 잘 어울리지만, 속 좁은 사람 하나에게는 평생 원수로 남는다.');
    if (c.겁재 >= 1) shadows.push('<b>충동 지출·사람 문제.</b> 흥이 오르면 지갑이 먼저 열리고, 그다음에 후회한다.');
    if (c.편관 >= 2 || c.관성 >= 3) shadows.push('<b>참고 버틴다.</b> 힘든 내색을 안 해서 몸이 먼저 병든다. 어느 순간 선을 긋고 다 끊어 버린다.');
    if (c.인성 >= 2) shadows.push('<b>생각이 많아 첫발을 못 뗀다.</b> 머릿속으로 시뮬레이션만 돌리다 판이 지나간다.');
    if (c.재성 === 0) shadows.push('<b>돈 앞에서 눈이 먼다.</b> 눈앞의 돈 냄새에 흔들려, 셈을 뜯어봐야 할 계약에 덜컥 도장을 찍는다.');
    if (ch.rels.some(r => r.type === '충')) shadows.push('<b>한곳에 못 머문다.</b> 더 나은 게 보이면 뒤도 안 돌아보고 옮기고 싶어진다.');
    if (ch.shinsal.some(x => x.name === '양인살' || x.name === '백호대살')) shadows.push('<b>한번 욱하면 물러섬이 없다.</b> 승부가 걸리면 목숨을 걸어서 주변이 놀란다.');
    if (!shadows.length) shadows.push('<b>결점이 눈에 안 띈다니, 그게 더 무섭다.</b> 오히려 티 안 나게 참다가 한꺼번에 무너진다.');
    const lights = [];
    if (c.식상 >= 1) lights.push('재주가 있다 — <b>말·손·기획</b> 중 하나는 남보다 낫다.');
    if (c.재성 >= 1) lights.push('돈의 흐름을 읽는 눈이 있다 — 어디서 돈이 돌지 본능이 안다.');
    if (c.인성 >= 1) lights.push('배우면 남보다 빨리 내 것이 된다 — 공부·자격·문서의 복이 있다.');
    if (c.관성 >= 1) lights.push('책임감이 있다 — 맡기면 반드시 해낸다.');
    if (c.비겁 >= 1) lights.push('독립심이 있다 — 남 밑에서 굽실거리지 않는다.');
    if (ch.shinsal.some(x => x.name === '천을귀인')) lights.push('천을귀인이 있어 <b>벼랑 끝에서 누가 손을 잡아 준다</b>.');
    if (ch.shinsal.some(x => x.name === '문창귀인')) lights.push('문창귀인 — <b>머리와 입으로 먹고산다</b>.');
    const charText = `<div class="two-col"><div><h4 class="c-good">내가 가진 것</h4><ul>${lights.map(x => '<li>' + x + '</li>').join('')}</ul></div><div><h4 class="c-bad">내가 숨겨야 할 것</h4><ul>${shadows.slice(0, 5).map(x => '<li>' + x + '</li>').join('')}</ul></div></div>`;

    // ---- 건강
    const weakEl = zeroEls[0] || minEl;
    const healthText = `<p><b>약한 자리 — ${weakEl}(${elName[weakEl]}):</b> ${HEALTH_WEAK[weakEl]}</p>${ch.saju.oh[maxEl] >= 3 ? `<p><b>넘치는 자리 — ${maxEl}(${elName[maxEl]}):</b> ${HEALTH_OVER[maxEl]}</p>` : ''}`;

    // ---- 황금기
    const bd = ch.bestDaeun;
    const goldText = `<p>평생을 통틀어 운이 제일 열리는 10년은 <b>${bd.age}~${bd.age + 9}세(${bd.year}년 무렵 시작) ${gz(bd)} 대운</b>, 점수 <b>${bd.score}점</b>이다. ${daeunBluntLine(ch, bd)}</p>
      <p>지금 현재 대운은 <b>${ch.curDaeun.age}~${ch.curDaeun.age + 9}세 ${gz(ch.curDaeun)} (${ch.curDaeun.tenS}/${ch.curDaeun.tenB}, ${ch.curDaeun.score}점)</b> — ${ch.curDaeun.score >= 60 ? '나쁘지 않은 판이니 여기서 실력을 쌓아라.' : '버티는 판이니 무리한 확장은 접어라.'}</p>`;

    // ---- 평생 총평 (premium)
    const finale = `<p>${finaleBlunt(ch)}</p>`;

    // ---- 기운이 부딪칠 때(충돌 조합) · 인생의 큰 고비
    const comboAll = allCombos(ch).slice(0, 6);
    const comboHtml = comboAll.length
      ? `<p>네 원국에서 서로 부딪치는 기운을 골라 봤다. 조합마다 — <b>① 현실에서 이렇게 나타난다 ② 이렇게 살려 써라 ③ 이건 조심해라 ④ 할매가 남긴 한 줄</b> — 다 적어 놨다.</p>` + combosHTML(comboAll)
      : '';
    const crisisBlocks = lifeCrisisBlocks(ch);

    const summary = `[청양 강수덕 평생 팔자] ${s.solar.y}.${s.solar.m}.${s.solar.d} ${s.gender === 'F' ? '여' : '남'} · ${fullGz(ch)} · ${prof.strength} · 용신 ${ys.yong} · ${ch.gyeok.name}`;

    return {
      no: 2, seal: '二', id: 'life', title: '내가 타고난 평생 팔자',
      sub: `${fullGz(ch)} · ${ch.gyeok.name} · ${prof.strength}`,
      teaser: `${dm.title} · ${prof.strength} · 용신 ${ys.yong}`,
      lead,
      blocks: [
        { h: '사주 원국표', body: pillarBoard(ch), raw: true },
        { h: '할매의 첫눈 — 한 줄 총평', body: coreOne },
        { h: '오행 분포 — 넘치는 것과 빈 것', body: ohBars(ch) + ohText },
        { h: '십성 분포와 궁성 — 어느 자리에 누가 앉았나', body: tenBars(ch) + tenText },
        { h: '용신과 기신 — 평생 네 편에 서는 기운', body: yongText, premium: true },
        { h: '합·충·형·파·해 — 네 삶이 흔들리는 자리', body: relText, premium: true },
        { h: '공망 — 구멍 뚫린 기둥', body: gmText, premium: true },
        { h: '지장간과 신살 — 겉이 아닌 속을 보면', body: hidText, premium: true },
        { h: '기운이 부딪칠 때 — 충돌 조합 풀이', body: comboHtml, premium: true },
        { h: '할매 눈에 걸린 인생의 큰 고비 — 지나온 판', body: crisisBlocks.past, premium: true },
        { h: '앞으로 올 고비와 크게 뚫리는 판', body: crisisBlocks.future, premium: true },
        { h: '성격의 명암 — 밝은 면과 어두운 면', body: charText, premium: true },
        { h: '평생 건강 — 먼저 무너지는 자리', body: healthText, premium: true },
        { h: '인생의 황금기 — 10년 대운', body: goldText, premium: true },
        { h: '할매의 평생 총평', body: finale, premium: true }
      ],
      rx: dm.rx,
      premiumKey: 'life',
      summary
    };
  }
  function dbElOf(b) { return BRANCH_EL[b]; }
  function coreOneLiner(ch) {
    const s = ch.saju, prof = ch.prof, ys = ch.yongsin, c = prof.counts;
    const strong = prof.strengthKey === '강', weak = prof.strengthKey === '약';
    const base = strong ? '힘은 넘치는데 갈 곳이 없다' : weak ? '속은 여린데 남 앞에선 강한 척한다' : '균형은 잡혔는데 한쪽으로 기운다';
    if (c.재성 === 0) return `${base} — 돈은 보이는데 손에 안 잡힌다`;
    if (c.비겁 >= 3) return `${base} — 내 편이 곧 도둑이다`;
    if (c.식상 >= 3) return `${base} — 입과 재주가 넘쳐서 말이 흉이 된다`;
    if (c.관성 >= 3) return `${base} — 책임감에 목숨을 건다`;
    if (c.인성 >= 3) return `${base} — 머리로 판을 다 짜 놓고 손이 안 나간다`;
    return `${base} — ${ys.yong} 기운이 들어오면 판이 열린다`;
  }
  function ohBluntOver(e) {
    return {
      '목': '고집과 추진력이 너무 세다. 남의 말을 끝까지 안 듣고, 화가 오르면 몸부터 굳는다. 간·근육·눈이 먼저 신호를 보낸다.',
      '화': '불같이 뜨겁다가 금방 꺼진다. 화를 못 참고 지르고, 그다음에 지쳐 눕는다. 심장·혈압·불면을 조심해라.',
      '토': '고집과 걱정이 둑처럼 쌓인다. 쓸데없는 걸 다 떠안고, 속이 답답해지면 몸도 무거워진다. 소화기·당·체중 관리 필수다.',
      '금': '옳고 그름이 칼같아 사람을 베고 화내면 독이 오른다. 기가 세서 지기 싫어하는 만큼 기관지·피부·어깨가 굳는다.',
      '수': '생각이 꼬리에 꼬리를 물어 잠을 못 이룬다. 겉으론 조용한데 속은 불안이 넘친다. 허리·신장·하체 냉증을 조심해라.'
    }[e];
  }
  function ohBluntZero(e) {
    return {
      '목': '새로운 시작 앞에서 망설임이 길다. 뻗어 나가려는 힘이 없으니 자꾸 뒤로 물러선다. 작은 것 하나라도 시작하는 습관이 약이다.',
      '화': '속마음을 겉으로 잘 못 드러낸다. 좋아도, 화나도 얼굴에 안 써서 사람들이 너를 오해한다. 표현을 배워야 한다.',
      '토': '중심을 잡아 주는 뿌리가 없다. 마음이 자꾸 흔들리고, 고정 저축·규칙 같은 둑을 만들어 줘야 사람이 안정된다.',
      '금': '거절과 마무리가 약하다. 싫어도 끝까지 버티고, 정리해야 할 걸 못 정리한다. 칼을 쥐는 연습이 필요하다.',
      '수': '머리를 식히고 쉬어 가는 여유가 없다. 생각이 마르면 판단이 거칠어진다. 멍 때리고 거닐고 물 마시는 시간이 보약이다.'
    }[e];
  }
  function ohWText(ch) {
    const w = ch.saju.ohW;
    const top = EL_ORDER.slice().sort((a, b) => w[b] - w[a])[0];
    const bot = EL_ORDER.slice().sort((a, b) => w[a] - w[b])[0];
    return `지장간까지 합쳐 무게를 재면 <b>${top}</b>가 가장 무겁고(속에까지 깔린 기운), <b>${bot}</b>가 가장 가볍다. 겉으로 보이는 글자와 속에 숨은 글자가 다를 때 사람은 "겉은 이렇다는데 속은 왜 저래" 소리를 듣는다.`;
  }
  function tenDistText(ch, dom) {
    const c = ch.prof.counts;
    const map = {
      '비겁': `가장 센 건 <b>비겁(${c.비겁}개)</b>이다. 내 의지와 자존심이 뼈가 됐다. 혼자 벌고 혼자 지키는 힘은 좋은디, 사람과 돈을 나누는 자리에선 꼭 뒤통수를 맞는다.`,
      '식상': `가장 센 건 <b>식상(${c.식상}개)</b>이다. 입과 손에서 재주가 쏟아진다. 말을 잘하고 내 방식대로 해야 직성이 풀린다. 다만 감정이 앞서면 "말이 너무 세다" 소리를 듣는다.`,
      '재성': `가장 센 건 <b>재성(${c.재성}개)</b>이다. 눈에 돈이 들어오고 손에 잡히는 것에 빠르다. 현실 감각이 좋은 대신, 돈이 없으면 마음부터 불안해진다.`,
      '관성': `가장 센 건 <b>관성(${c.관성}개)</b>이다. 책임과 체면을 먹고 산다. 남한테 잘 보이려고 뼈를 깎고, 시키지 않아도 다 떠안는다. 그만큼 중압이 크다.`,
      '인성': `가장 센 건 <b>인성(${c.인성}개)</b>이다. 머리가 먼저 돌아가고 배움·자격·문서운이 좋다. 다만 생각이 많아 실행이 늦고, 누군가에게 기대는 버릇이 생기면 발이 묶인다.`
    };
    let t = map[dom] + ' ';
    if (c.재성 === 0) t += '<b>재성은 0개</b> — 돈이 원국에 없다. 월급·전문직·문서(부동산·자격)로 묶어 두지 않으면 현금이 손을 스쳐 지나간다. ';
    if (c.관성 === 0) t += '<b>관성은 0개</b> — 위에서 누르는 걸 못 견딘다. 조직보다 내 판에서 힘을 낸다. ';
    if (c.식상 === 0) t += '<b>식상은 0개</b> — 표현이 서툴다. 속에 있다가 한번에 터뜨린다. ';
    if (c.인성 === 0) t += '<b>인성은 0개</b> — 기댈 곳이 없다. 뭐든 내 손으로 해결해야 직성이 풀린다. ';
    return t + `<em class="muted">${GROUP_MEAN[dom]}</em>`;
  }
  function palaceBlunt(where, sIdx, bIdx, ch) {
    const t = SD.getTenGod(ch.saju.d.s, sIdx);
    const tb = SD.getTenGod(ch.saju.d.s, bIdx);
    if (where === 'y') return t === '비견' || t === '겁재' ? '어릴 적부터 내 힘으로 서야 했다. 집이든 형제든 기대면 배신당하기 쉬웠다.' : t === '편재' || t === '정재' ? '어릴 때부터 돈 냄새를 맡았다. 현실 감각이 일찍 들었다.' : t === '식신' || t === '상관' ? '어릴 때부터 재주였다. 칭찬에 약해졌다.' : t === '정관' || t === '편관' ? '어릴 때부터 규칙과 시선 속에 컸다. 일찍 철이 들었다.' : '어릴 때부터 책 속에 파묻혀 지냈다.';
    if (where === 'm') return tb === '식신' || tb === '상관' ? '사회에 나가서는 재주와 말로 먹고산다. 손님·사람 앞에서 빛난다.' : tb === '재성' || tb === '편재' || tb === '정재' ? '사회에서는 실적과 돈으로 승부한다. 손익이 안 맞으면 끝까지 못 간다.' : tb === '편관' || tb === '정관' ? '사회에서는 책임과 자리로 인정받는다. 윗사람과 부딪치면 오래 못 간다.' : tb === '편인' || tb === '정인' ? '사회에서는 지식·자격·기획으로 승부한다. 머리로 먹고산다.' : '사회에서도 내 힘으로 판을 연다. 남 밑은 답답하다.';
    if (where === 'd') return tb === '비견' || tb === '겁재' ? '가장 가까운 사람과 친구처럼 지내지만, 자존심 싸움이 잦다. 둘 다 굽히질 못한다.' : tb === '식신' || tb === '상관' ? '내가 챙겨 주고 표현하는 정이 깊다. 다만 상대가 그 정도를 못 받아 주면 서운함이 곪는다.' : tb === '편재' || tb === '정재' ? '현실적인 살림·돈 관리와 함께 가는 인연이다. 정보다 셈이 먼저일 때가 있다.' : tb === '편관' || tb === '정관' ? '듬직하고 기준이 분명한 인연이 붙는다. 다만 나를 누르려 들면 숨이 막힌다.' : '나를 감싸 주는 인연과 편안하다. 다만 그 보호가 지나치면 사람이 무거워진다.';
    return tb === '식신' || tb === '상관' ? '말년에도 하고 싶은 게 많고 자식·재주 복으로 활력이 넘친다.' : tb === '편재' || tb === '정재' ? '말년에도 돈이 돌고 재산 관리가 중요하다.' : tb === '편인' || tb === '정인' ? '말년에 책·공부·자격 혹은 종교·신앙의 복이 붙는다.' : tb === '편관' || tb === '정관' ? '말년까지 책임과 체면을 놓지 못한다.' : '말년에도 자존심과 독립심을 끝까지 지킨다.';
  }
  function yongsinBlunt(ch) {
    const ys = ch.yongsin, prof = ch.prof, c = prof.counts, s = ch.saju;
    if (prof.strengthKey === '강') {
      return `일간 ${STEMS[s.d.s]}(${prof.myEl}) 기운이 세게 잡힌 <b>신강(身強)</b> 사주다. 넘치는 기운을 밖으로 풀어 <b>돈과 결과물</b>로 바꿔야 산다. 그래서 네 용신은 <b>${ys.yong}</b>이고 희신은 <b>${ys.hee}</b>이다. 반대로 나를 더 키우는 <b>${ys.gi}</b> 기운이 과해지면 "내가 맞아, 내가 다 옳아" 하며 독선으로 간다 — 지인·친척이 기웃대는 그 순간이 제일 위험하다.`;
    }
    if (prof.strengthKey === '약') {
      return `일간 ${STEMS[s.d.s]}(${prof.myEl}) 힘이 여린 <b>신약(身弱)</b> 사주다. 나를 생해 주고 받쳐 주는 기운이 있어야 사람도 돈도 버틴다. 네 용신은 <b>${ys.yong}</b>, 희신은 <b>${ys.hee}</b>이다. 반대로 나를 누르고 뽑아가는 <b>${ys.gi}</b> 기운이 몰리면 — 일은 몰리고 사람은 부리고, 몸이 먼저 무너진다. ${c.재성 >= 2 ? '재성이 많아 돈은 보이는데, <b>그 돈이 너를 누른다(재다신약)</b>. 돈보다 먼저 몸과 내 편을 챙겨야 한다.' : ''}`;
    }
    return `기운이 한쪽으로 크게 치우치지 않은 <b>중화(中和)</b> 사주다. 다만 어디로 기울었느냐가 문제다 — 계절의 온도와 재물 흐름을 잡아 주는 <b>${ys.yong}</b>(용신)과 <b>${ys.hee}</b>(희신)을 써야 크게 연다. <b>${ys.gi}</b> 기운이 몰리면 균형이 깨져 일이 꼬인다.`;
  }
  const LUCKY_COLOR = { '목': '초록·청록 계열', '화': '붉은 주황·버건디', '토': '베이지·노란 계열', '금': '흰색·회색·은색', '수': '검정·남색·파랑' };
  const LUCKY_DIR = { '목': '동쪽', '화': '남쪽', '토': '중앙·남서', '금': '서쪽', '수': '북쪽' };
  const LUCKY_NUM = { '목': '3·8', '화': '2·7', '토': '5·0', '금': '4·9', '수': '1·6' };
  const LUCKY_HABIT = { '목': '아침 산책, 식물 키우기, 새로운 배움 시작', '화': '햇볕 쬐기, 유산소 운동, 사람 만나는 모임', '토': '규칙적인 식사와 수면, 적금·장부 정리', '금': '단정한 정리, 계약서 꼼꼼히 보기, 근력 운동', '수': '물 충분히 마시기, 반신욕, 혼자 조용히 정리하는 시간' };
  const SURNAME_BY_EL = {
    '목': 'ㄱ·ㅋ 성씨 (김·강·고·권·구·곽 등)', '화': 'ㄴ·ㄷ·ㄹ·ㅌ 성씨 (나·남·노·도·류·탁 등)',
    '토': 'ㅇ·ㅎ 성씨 (이·임·안·양·윤·오·한·홍·황 등)', '금': 'ㅅ·ㅈ·ㅊ 성씨 (서·송·신·손·장·정·조·최·차 등)', '수': 'ㅁ·ㅂ·ㅍ 성씨 (박·백·배·변·문·민·방·표 등)'
  };
  const HEALTH_WEAK = {
    '목': '간·담·눈 피로, 목·어깨·근육 뭉침. 스트레스가 쌓이면 두통으로 온다. 스트레칭과 수면이 약이다.',
    '화': '혈액순환·심장·수면 리듬이 약하다. 손발이 차고 기력이 빨리 떨어진다. 따뜻하게 입고 가벼운 유산소를 해라.',
    '토': '위장·소화기(속 쓰림·더부룩함)와 회복력이 약하다. 끼니 거르거나 야식하면 바로 탈 난다.',
    '금': '기관지·호흡기·피부 건조·알레르기·대장·치아·관절. 환절기 감기가 오래간다.',
    '수': '신장·방광·부종·하체 순환·허리·생식기. 물을 자주 마시고 하체를 따뜻하게.'
  };
  const HEALTH_OVER = {
    '목': '신경이 곤두서고 근육에 열이 쌓인다. 과로와 욱하는 감정을 줄이고 눈을 쉬게 해라.',
    '화': '열이 위로 뜬다 — 혈압·두근거림·불면·안구건조·염증. 카페인과 매운 음식을 줄여라.',
    '토': '소화기 정체, 체중·혈당·콜레스테롤. 식후 걷기와 탄수화물 조절이 보약이다.',
    '금': '호흡기·피부가 예민하고 긴장으로 어깨·편두통이 온다. 깊게 내쉬는 호흡과 보습을 챙겨라.',
    '수': '부종·냉증, 밤에 생각이 많아 잠이 얕다. 따뜻한 차와 땀 내는 운동으로 순환을 돌려라.'
  };
  function gmBlunt(lab) {
    return {
      '년지': '초년·조상 자리다. 어릴 적 기댈 곳이 비어 있었고, 일찍 남 밑에서 내 힘으로 터전을 세워야 했다. 초년 고생은 이미 지나갔으니 욕심내지 마라.',
      '월지': '부모·직장 자리다. 울타리 안에서 허무함을 자주 느낀다. 남 주는 자리에서 억지로 버티기보다 남 다른 전문 기술·자격으로 독립하면 오히려 크게 뜬다.',
      '일지': '배우자 자리다. 가장 가까운 인연이 겉만 번지르르하거나, 정을 줘도 돌아오는 게 없다. 결혼해도 서로 각자 돈·공간을 따로 두는 게 오히려 오래 간다.',
      '시지': '자식·말년 자리다. 자녀나 노후 기대에 매달리면 허망하다. 노후 자산·취미·자립 기반을 일찍 따로 챙겨 둬야 말년이 편하다.'
    }[lab];
  }
  function hiddenBlunt(b, stems, ch) {
    const ds = ch.saju.d.s;
    const tens = stems.map(st => SD.getTenGod(ds, st));
    if (tens.includes('편관') || tens.includes('정관')) return '겉은 안 보여도 속에 규율과 압박이 깔려 있다. 남 앞에선 태연한 척하지만 밤에 혼자 곱씹는다.';
    if (tens.includes('편재') || tens.includes('정재')) return '속엔 셈이 정확하다. 웃으면서 손익을 다 따진다.';
    if (tens.includes('식신') || tens.includes('상관')) return '속엔 말·재주·아이디어가 꼬리를 문다. 내 방식대로 안 되면 불이 붙는다.';
    if (tens.includes('편인') || tens.includes('정인')) return '속엔 생각과 방어가 깊다. 아무리 친해도 속을 다 안 연다.';
    if (tens.includes('비견') || tens.includes('겁재')) return '속엔 자존심이 산처럼 박혀 있다. 누가 건드리면 끝까지 간다.';
    return '';
  }
  function shinsalBlunt(ch) {
    if (!ch.shinsal.length) return '<p>눈에 띄는 신살은 없다. 있는 신살보다 없는 신살이 많은 사주는 스스로 만들어 가는 사람이다.</p>';
    let h = '<p><b>네 사주에 붙은 신살</b> — 좋은 것도 나쁜 것도 다 적어 놨다.</p><ul>';
    ch.shinsal.forEach(x => {
      const inf = SHINSAL_INFO[x.name] || { kind: '중', mean: '', warn: '' };
      h += `<li>${tag(x.name, inf.kind)} <span class="muted">[${x.where.join('·')}]</span><br>${inf.mean}<br><span class="warn-t">⚠ ${inf.warn}</span></li>`;
    });
    h += '</ul>';
    return h;
  }
  function buildRelBlunt(ch) {
    const chunks = [];
    ch.rels.forEach(r => {
      chunks.push(`<li>${tag(r.type, r.type === '충' ? '흉' : r.type === '삼합' || r.type === '반합' || r.type === '육합' ? '길' : '중')} <b>${r.pairLabel}</b> — ${relBlunt(r, ch)}</li>`);
    });
    ch.stemRels.forEach(r => {
      chunks.push(`<li>${tag(r.type, r.type === '천간합' ? '길' : '흉')} <b>${r.pair}</b> — ${r.type === '천간합' ? '두 기운이 묶여 사람과 인연이 끈끈하게 붙는다. 다만 둘이 한 몸이 되니 따로 서질 못한다.' : '하늘에서 정면으로 부딪친다. 윗사람·아버지·권력과 부딪치거나, 스스로 머리로 따지는 것과 가슴이 원하는 것이 달라 괴롭다.'}</li>`);
    });
    if (!chunks.length) return '<p>원국에 큰 충·형·파·해 없이 고요하다. 큰 소용돌이 없이 무난하게 흘러가는 대신, 스스로 판을 흔들지 않으면 사람들이 너를 잊는다.</p>';
    return '<ul class="relist">' + chunks.join('') + '</ul>';
  }
  function relBlunt(r, ch) {
    const d = r.pairLabel.includes('일지');
    switch (r.type) {
      case '충': return d ? '배우자 자리(일지)가 충이다. 가까운 사람일수록 붙었다 떨어졌다 한다. 이사·이별·가정의 판이 바뀌는 일이 잦다. 거리를 두면 오히려 정이 간다.' : '한곳에 오래 못 있고 판이 자주 뒤집힌다. 이사·이직·업종 전환으로 크게 흔들리지만, 그때마다 배워 온다.';
      case '형': return d ? '가장 가까운 사람과 효자·불효자 소리 들을 일이 생긴다. 기준이 높아 남을 못 견디고, 건강은 수술·피로·신경으로 온다.' : '스스로 기준이 높고 예민하다. 마음고생과 시비가 끊이지 않는다. 대신 고치고 다듬는 전문 분야에서는 최고가 된다.';
      case '파': return '막판에 사소한 변수로 어긋난다. 마무리·확인·계약서 재점검을 안 하면 안 가던 데서 뜯긴다.';
      case '해': return '가까운 사이에서 서운함이 쌓이고 뒤늦게 오해가 터진다. 말은 아끼고 선은 분명히 그어라.';
      case '육합': return '단단히 묶인다. 사람·계약·인연이 끈끈하게 붙고 도움도 그만큼 들어온다. 다만 정(情) 때문에 끊을 걸 못 끊는다.';
      case '삼합': return `${r.pairLabel}이 완성됐다 — 큰 판으로 뭉치는 힘이 있다. 이 기운을 쓰면 한 번에 크게 간다.`;
      case '반합': return `${r.pairLabel} 반합 — 같은 방향의 사람과 손잡으면 시너지가 크다.`;
      default: return '';
    }
  }
  function daeunBluntLine(ch, du) {
    const t = [du.tenS, du.tenB];
    const frag = [];
    if (t.some(x => x === '정재' || x === '편재')) frag.push('재물이 직접 들어오는 시기니 들어온 돈을 자산으로 묶어라');
    if (t.some(x => x === '정관' || x === '편관')) frag.push('자리와 책임이 무거워지니 체면 챙기다 몸을 잃지 마라');
    if (t.some(x => x === '식신' || x === '상관')) frag.push('재주와 이름이 세상에 드러나니 숨기지 말고 해라');
    if (t.some(x => x === '비견' || x === '겁재')) frag.push('사람이 판에 끼어들어 돈이 나뉘니 동업·보증은 칼같이 거절해라');
    if (t.some(x => x === '정인' || x === '편인')) frag.push('배움·문서·집의 복이 붙으니 자리·자격을 다져라');
    return frag.join('. ') + '.';
  }
  function finaleBlunt(ch) {
    const s = ch.saju, c = ch.prof.counts;
    const dm = DM[s.d.s];
    let t = `이 팔자를 한마디로 접자면 — <b>${dm.rx}</b> 그것이여. `;
    if (c.비겁 >= 3) t += '남 편 들려고 애쓰지 마라. 네 사람은 하나면 된다. ';
    if (c.식상 >= 2) t += '재주는 이미 있다. 문제는 그 재주를 돈으로 바꾸는 통장을 만들어 놨느냐다. ';
    if (c.재성 === 0) t += '돈은 원국에 없다고 낙심 말고, 형체가 남는 자산과 자격증에 꽂아 둬라. ';
    if (c.관성 >= 2) t += '책임을 다 떠안지 마라. 안 맡아도 굴러가는 일은 굴러가게 둬라. ';
    if (c.인성 >= 2) t += '생각만 백 번 하지 마라. 첫발만 떼면 나머지는 길이 안다. ';
    t += `그리고 평생 너를 지키는 건 <b>${ch.yongsin.yong}</b> 기운이다. 이 글자 하나가 들어오는 해와 사람을 곁에 둬라.`;
    return t;
  }

  // ---------- 신살 사전 확장 (귀인·살 감별용) ----------
  Object.assign(SHINSAL_INFO, {
    '현침살': { kind: '중', mean: '바늘처럼 뾰족한 글자가 기둥에 박혔다. 말과 눈이 예리해 남이 못 보는 걸 짚어 낸다.', warn: '그 뾰족함이 남에게 꽂히고 자기에게도 꽂힌다. 의료·법·바느질·칼 쓰는 일에 쓰면 복이 된다.' },
    '학당귀인': { kind: '길', mean: '배움의 별이 붙었다 — 새로 배우면 남보다 빨리 손에 잡는다.', warn: '배운 걸 자랑으로 삼으면 문이 닫힌다.' },
    '태극귀인': { kind: '길', mean: '뿌리를 타고난 별 — 어디서 와 어디로 가는지 남보다 먼저 안다. 인생이 흔들려도 제 자리로 돌아온다.', warn: '기세가 좋을 때 교만하면 별이 등을 돌린다.' },
    '금여록': { kind: '길', mean: '수레에 재물을 싣고 오는 복 — 좋은 자리를 통째로 타고 돈이 들어온다.', warn: '그 자리가 올 때 잡아야지, 놓치면 그냥 지나간다.' },
    '암록': { kind: '길', mean: '남 모르게 누가 먹여 살리는 복 — 뒤에서 편을 들어 주고 돈을 대 준다.', warn: '그 사람을 못 알아보고 스쳐 지나치기 쉽다.' },
    '고신살': { kind: '흉', mean: '홀로 서는 살 — 가까운 사이가 옅고 혼자 있는 시간이 길다.', warn: '사람 안에 있어도 외롭다. 혼자만의 시간을 일부러 따로 떼어 둬라.' },
    '과숙살': { kind: '흉', mean: '홀로 자는 살 — 부모·배우자와 정이 얇고 거리감이 생긴다.', warn: '같이 살아도 마음의 방을 따로 두지 않으면 서로가 지친다.' },
    '고란살': { kind: '흉', mean: '외로운 봉황의 살 — 일주에 앉으면 배우자 인연이 굴곡지다.', warn: '재혼·늦은 결혼이 오히려 복이 된다. 그 뜸을 견뎌라.' },
    '공망': { kind: '흉', mean: '기둥에 구멍이 뚫렸다 — 채우려 해도 물이 새는 자리.', warn: '그 자리는 기대를 접고 내 손으로 따로 챙겨야 한다.' }
  });

  // ---------- 살(煞) · 귀인(貴人) 이야기 사전 ----------
  const SAL_STORY = {
    '백호대살': { grandma: '흰 호랑이 한 마리가 네 일주에 앉아 있네. 어허, 이거 무섭다.',
      body: '한 번 물면 안 놓는 기운이여. 살면서 “참을 만큼 참다가 한 번에 뒤집는” 일을 몇 번 겪었을 것이여. 사람들은 너가 세 보인다 하지만, 정작 너는 그 호랑이를 밤마다 혼자 달래고 잤다. 그 호랑이가 승부처에서 너를 살렸지만, 사람을 문 자리엔 피가 났다.',
      sense: '그래서 남들이 아직 겁먹을 때 너는 먼저 덤비고, 정작 정작 자기 자신은 안 돌본다. 평소엔 조용하다가 한번 터지면 주변이 다 멀어진다 — 그 한 번이 인생을 바꿔 놨을 것이다.' },
    '괴강살': { grandma: '북두칠성 우두머리 별이 네 일주에 내려앉았네. 이건 남 밑에 두면 병 나는 기운이여.',
      body: '한번 내 말이 맞으면 천 리도 가는 고집, 그리고 결국 혼자 서야 했던 외로움. 사람들이 너를 “세다”고는 하는데, 가까이 온 사람은 끝내 떠났을 것이여. 너는 그걸 배신이라 부르지만, 사실은 그 별이 사람을 밀어낸 것이여.',
      sense: '그래서 너는 시키는 대로는 죽어도 못 하고, 혼자 책임지고 혼자 앓는다. 그 별이 오너로 설 때는 빛나고, 직장에서는 사람을 잃는다.' },
    '양인살': { grandma: '목에 칼을 찬 살이여. 칼은 사람을 베는 자리에 차고 다니는 것이여.',
      body: '참을 만큼 참다가 한 번 넘어가면 뒤도 안 돌아보는 폭발력 — 수술·사고·욱하는 화가 한 번씩 따라붙었을 것이다. 그런데 그 칼이 “남들이 못 하는 일을 무섭게 해내는” 힘이기도 하다.',
      sense: '그래서 너는 다정한 척해도 한 번 마음 상하면 그 사람을 머릿속에서 지워 버린다. 그 칼끝이 한 번만 잘못 돌면 네가 제일 다친다.' },
    '귀문관살': { grandma: '귀신문이 열려 있는 사주여. 허허, 이거 사람 많은 데 두면 못 견디는 팔자야.',
      body: '남들이 아직 눈치 못 챌 때 이미 “저 사람 저렇겠구나” 하고 느끼는 것이여. 그래서 밤에 혼자 꼬아 생각하다 잠 못 이룬 적이 많다. 사람이 많은 자리에선 도리어 기가 빨리고, 혼자 있으면 머릿속이 시끄럽다.',
      sense: '그래서 너는 사람이 싫으면서도 사람을 못 놓는다. 그 눈으로 사람 속을 다 읽어 놓고, 읽은 걸 입 밖에 못 내서 혼자 앓는다.' },
    '원진살': { grandma: '원진(怨嗔)이 걸려 있네. 이유 없이 자꾸 얽히는 사람이 한 명쯤 있었을 것이여.',
      body: '가까운 사이에서 서운함이 쌓이고 뒤끝이 길게 남는다. 정작 미워해야 할 사람은 잊고, 나를 아껴 준 사람을 원망한 적도 있을 것이다.',
      sense: '그래서 너는 마음을 열기까지 오래 걸리고, 한 번 닫으면 다시는 안 연다.' },
    '현침살': { grandma: '바늘을 꽂은 듯 뾰족한 글자가 기둥에 박혀 있네.',
      body: '말 한마디가 바늘처럼 꽂히는 기운이여. 머리도 좋고 손끝도 예민하다. 그런데 그 예민함이 남에게뿐 아니라 자기 자신에게도 꽂혀서, 밤에 자기 말을 곱씹으며 피를 보았을 것이다.',
      sense: '그래서 너는 눈치가 빠르면서도, 그 눈치로 자기만 상처받는다. 한마디 덜 해서 손해 본 적은 없었을 것이여.' },
    '홍염살': { grandma: '은근한 홍염이 흐르는 살이여. 사람이 그냥 따라붙는다.',
      body: '웃는 것 하나로 사람이 마음을 두는데, 정작 너는 그 마음 받아 본 적이 없다고 말한다. 선수 없는 사람에게는 곤란한 일이 따라붙었을 것이여.',
      sense: '그래서 사람을 끌어들이는 힘과, 사람에게 데이는 일이 같이 온다. 마음이 없으면 미리 선을 그어라.' },
    '도화살': { grandma: '도화가 피어 있네. 가만히 있어도 눈에 띄는 꽃이여.',
      body: '사람 시선을 끄는 힘이여. 그런데 이 꽃은 시들 때 원망으로 변한다. 호감 있게 대했다가 오해를 샀을 것이다.',
      sense: '그래서 대면·영업·사람 앞에서는 빛나는데, 뒤에선 구설이 따라온다.' },
    '역마살': { grandma: '바퀴가 발에 붙은 살이여. 한곳에 묶어 두면 병이 난다.',
      body: '떠돌아야 돈이 붙고, 가만히 있으면 답답해서 불을 지른다. 정착하자고 마음먹어도 어느 날 갑자기 짐을 싸는 사람이여.',
      sense: '그래서 집보다 길이 너를 먹여 살린다. 움직이는 일·온라인·출장이 네 자리다.' },
    '화개살': { grandma: '어깨에 도포를 두른 화개살이여. 혼자만 아는 세계가 있다.',
      body: '남이 못 보는 걸 보는 눈이 있다. 예술·직관·전문성의 눈인데, 그 눈이 너를 외롭게 만든다.',
      sense: '그래서 사람들 속에 있어도 늘 한 발짝 뒤에 서 있는 사람이다. 그 외로움이 네 재주이기도 하다.' },
    '공망': { grandma: '기둥 하나에 구멍이 뚫렸네. 아무리 채우려 해도 물이 새는 자리여.',
      body: '그 자리에 기대한 만큼은 꼭 안 온다. 그래서 너는 남보다 먼저 기대를 접고 “어차피 안 온다” 하며 살아왔다. 사람도 돈도 겉만 번지르르하게 왔다가 그 자리에서 빠져나간다.',
      sense: '그래서 좋은 일이 와도 다 믿지 못한다. 그 구멍을 채우려 하지 말고, 옆 기둥으로 옮겨 앉는 것이 답이다.' },
    '고신살': { grandma: '홀로 서는 살이여. 사람들 사이에 있어도 외롭다.',
      body: '가까운 사이가 옅고 혼자 있는 시간이 길다. 너는 그걸 “팔자가 세다”고 말하지만, 사실은 혼자 있는 시간이 있어야 숨을 쉬는 팔자다.',
      sense: '그래서 결혼하고도 마음의 방을 따로 둬야 산다.' },
    '과숙살': { grandma: '홀로 자는 살이여. 배우자·가족과 정이 얇다.',
      body: '같이 살아도 서운함이 먼저 들어오고, 가까이 붙을수록 부딪힌다. 떨어져 있으면 도리어 정이 간다.',
      sense: '그래서 너는 가까운 사람일수록 말을 아끼고 거리를 두게 된다.' },
    '고란살': { grandma: '외로운 봉황의 살이 일주에 앉았네. 배우자 인연이 굴곡지다.',
      body: '첫 인연이 오래가지 않거나, 늦게, 혹은 한 번 더 거쳐서 제 자리를 찾는다. 그 뜸이 길다고 조급해하면 더 어그러진다.',
      sense: '그래서 너는 혼자 있는 시간이 길지만, 늦게 온 인연이 오래 간다.' }
  };
  const GUIIN_STORY = {
    '천을귀인': { grandma: '허나 — 네 기둥에 천을귀인이 내려앉았네. 하늘이 보낸 귀인이 붙어 있다는 것이여.',
      body: '벼랑 끝에 몰리면 반드시 누가 손을 내민다. 그 사람이 남인지 모르게 — 어머니였을 수도, 길에서 만난 낯선 사람이었을 수도 있다. 넌 늘 “참 이상하게도 살아났다”는 소리를 듣고 살았을 것이다. 그게 우연이 아니다.', short: '막힐 때마다 손을 내미는 사람이 하나 더 붙는다.' },
    '천덕귀인': { grandma: '천덕귀인이 붙어 있네. 하늘이 덕을 내렸다는 것이여.',
      body: '진짜 벼랑 끝에서 기적같이 풀리는 복 — 위기가 영영 너를 데려가진 못한다. 다만 덕을 베풀 줄 알아야 그 복이 끊기지 않는다.', short: '벼랑 끝에서 한 번쯤 기적을 만들 것이다.' },
    '월덕귀인': { grandma: '월덕귀인이 있네. 사람 사이에서 공짜로 신뢰를 얻는 복이여.',
      body: '왜인지 사람들이 너를 믿고 따라온다. 다만 오지랖 넘으면 그 인덕도 물거품이 된다.', short: '사람들이 너를 공짜로 믿는다.' },
    '문창귀인': { grandma: '문창귀인이 붙어 있네. 글과 말이 너의 무기여.',
      body: '머리와 입으로 먹고사는 복이니, 글을 쓰고 말하고 가르치고 콘텐츠를 만들어라. 손으로 뭘 만드는 것보다 말과 글로 하는 일이 더 커질 것이다.', short: '말과 글이 돈이 된다.' },
    '학당귀인': { grandma: '학당귀인이 서 있네. 배움의 별이 붙어 있다.',
      body: '새로 배우기만 하면 남보다 빨리 손에 잡는다. 다만 배운 것을 자랑으로 삼으면 문이 닫힌다.', short: '배우면 남보다 빨리 손에 잡는다.' },
    '태극귀인': { grandma: '태극귀인이 있네. 시작과 끝을 아는 별이여.',
      body: '뿌리를 타고났다 — 어디에서 와 어디로 가는지 남보다 먼저 안다. 인생이 흔들려도 결국 제 자리로 돌아온다.', short: '아무리 흔들려도 제 자리로 돌아온다.' },
    '금여록': { grandma: '금여록이 있네. 수레에 재물을 싣고 오는 복이여.',
      body: '돈이 들어올 때 사람이 아니라 “자리”를 타고 들어온다 — 결혼·취직·이사·계약을 통해. 그 자리를 잡으면 재물이 따라온다.', short: '좋은 자리를 잡으면 돈이 그 뒤를 따라온다.' },
    '암록': { grandma: '암록이 있네. 남 모르게 누가 먹여 살리는 복이여.',
      body: '드러나지 않는 뒤의 도움 — 보이지 않게 돈을 대 주거나 말없이 편을 들어 주는 사람. 그걸 못 알아보고 스쳐 지나치기 쉽다.', short: '뒤에서 몰래 챙겨 주는 사람이 있다.' }
  };

  // ============================================================
  // 「기운이 부딪칠 때」 — 충돌 조합 풀이 사전 (engine.analyzeClashCombos 결과와 짝)
  // 각 조합: ① 현실 증상 ② 좋은 말(살려 쓰는 법) ③ 뼈 때리는 경고 ④ 할매의 한 줄 처방
  // ============================================================
  const COMBO_INFO = {
    'baekho_weak': {
      name: '백호대살 + 신약 — 호랑이를 못 다룬 몸', tag: '살·기질', domains: ['life', 'people', 'biz'],
      symptom: `속에 호랑이 한 마리를 넣고 태어났는데, 그 호랑이를 다룰 몸이 여려. 평소엔 조용한디 한 번 물리면 “참을 만큼 참았다” 하고 뒤도 안 돌아보고 끊어 버리는 게 네 성미여. 그런데 막상 끊고 나면 밤에 혼자 다 떨고 있을 것이여.`,
      good: `승부처에서 남들이 못 하는 걸 무섭게 해내는 게 그 호랑이 기운이여. 혼자 크게 벌리기보다 한 우물·전문 자리에서 실력으로 쓰면 무서운 무기다.`,
      warn: `몸이 약한데 화를 못 참아 지르면, 그 한 번이 사람도 몸도 같이 다쳐. 과로·수술·사고 한 번은 꼭 따라붙으니 숨이 차면 바로 멈춰라.`,
      rx: `호랑이는 밥 주고 재워야 쓴다. 몸이 먼저 지치기 전에 “오늘은 여기까지”를 입에 달고 살아라.`
    },
    'baekho_strong': {
      name: '백호대살 + 신강 — 힘 센 호랑이를 걸어 잠근 사람', tag: '살·기질', domains: ['life', 'biz', 'people'],
      symptom: `힘은 산같이 센디 그 힘을 받아 줄 데가 없어. 한 번 마음먹으면 끝까지 밀어붙여서 결국 혼자 다 해내고, 그다음엔 주변이 다 지쳐 멀어져 있어. “너는 세서 안 된다”는 소리를 들으면서도 정작 왜 그런지 모를 것이여.`,
      good: `사장·오너·현장의 대장 자리에서 빛난다. 힘을 내 일이 아니라 판을 키우는 데 써야 한다.`,
      warn: `독선과 고집. 내 말 안 들으면 사람을 자르는 버릇이 제 제일 큰 흉이여. 밟고 이기면서 얻게 된 자리엔 결국 혼자 남는다.`,
      rx: `한 번씩 “네 말이 맞을 수도 있다”고 남한테 기대라. 호랑이도 길을 비켜 줄 때 산다.`
    },
    'yangin_pyeongwan': {
      name: '양인살 + 편관 — 칼을 든 채 압박과 맞선 판', tag: '칼·압박', domains: ['biz', 'people', 'life'],
      symptom: `위에서 닦달하고 나를 누르는데 물러서는 법이 없어. 시키는 대로 살기는 죽어도 못 하겠고, 결국 부딪쳐서 자리를 얻는가 하면 사람 하나를 밟고 오는 동안에 네 칼끝도 같이 날카로워졌을 것이여. 욱하면 닥치는 대로 베어 버리는 게 제일 큰 흉이여.`,
      good: `권력·법·승부·현장 대장 자리처럼 “칼을 쓸 곳”이 분명한 일에 두면 무섭게 강하다. 압박을 오히려 기회로 뒤집는 힘이다.`,
      warn: `교통사고·수술·욱하는 화는 이 조합의 단골 손님이여. 윗사람과 정면으로 받아치면 한 번은 큰 상처를 남긴다.`,
      rx: `칼은 벽에 걸어 두고 쓸 때만 꺼내라. 화가 끓으면 그 자리에서 말하지 말고 하루 뒤에 해라.`
    },
    'yangin_siksin': {
      name: '양인살 + 식신 — 칼을 손재주로 바꾼 사람', tag: '칼·재주', domains: ['biz', 'money', 'life'],
      symptom: `칼을 쓰는 기운에 재주가 붙었어. 말 한마디, 손 하나가 남보다 세고 예리한디, 그게 밖으로 나가면 “너무 세다·깐깐하다”는 소리를 듣고, 안으로 들어오면 밤에 혼자 곱씹으면서 잠을 설치제.`,
      good: `재주·기술·말로 승부하는 일(뷰티·의료·콘텐츠·강의·음식)에서 그 날카로움이 무기가 된다. 남들이 못 보는 걸 짚어 내는 눈이다.`,
      warn: `그 말이 남에게 바늘로 꽂히고 자기에게도 꽂힌다. 재주를 달래지 않고 칼만 세우면 팬을 만들 자리에서 원수를 만든다.`,
      rx: `쓰기 전에 한 번 써 보고 내보내라. 옳은 말도 고운 말로 하면 칼이 돈이 된다.`
    },
    'sanggwan_gwan': {
      name: '상관견관 — 옳은 말이 윗사람과 부딪치는 판', tag: '말·충돌', domains: ['biz', 'love', 'people'],
      symptom: `머리는 빠르고 말도 잘하는데, 윗사람·규칙 앞에서 입이 먼저 나가. “그건 틀렸습니다”를 정면으로 던지고 나서 속은 시원한디, 통장·자리·관계가 하나씩 날아가는 걸 나중에 알지. 너는 못된 사람보다 답답한 조직·무능한 윗선에 제일 약하다.`,
      good: `감시·비판·개혁·전문가·콘텐츠처럼 “바로잡는 일”을 돈으로 바꾸면 그게 네 밥그릇이 된다.`,
      warn: `회사·기관에서 윗사람과 정면 충돌하면 백 번 중 아흔아홉 번은 네가 손해다. 뒤에서 흉보는 입도 제일 먼저 베인다.`,
      rx: `옳은 말을 하되 장소와 타이밍을 바꾸고 말은 반만 해라. 입을 다물면 이기는 판이 생긴다.`
    },
    'mujae_bigyeop': {
      name: '무재 + 비겁 과다 — 벌어도 사람이 먼저 가져가는 손', tag: '돈·사람', domains: ['money', 'people'],
      symptom: `벌긴 참 잘 벌어. 근디 주머니에 오래 못 앉아 있어. 내 코가 석 자인데 가까운 사람 부탁·동업·정 때문에 지갑이 먼저 열리는 기운이 딱 박혔거든. 들어온 돈은 사람이 먼저 가져가고, 정작 너는 남은 걸로 끼니 때우면서 “나중에 갚는다”는 말을 믿어 왔을 것이여.`,
      good: `독립심과 추진력이 산같이 세다. 혼자 판을 열고 혼자 지키는 힘은 누구에게도 안 진다.`,
      warn: `보증·돈 빌려주는 거·이름 빌려주는 건 한 번에 인생이 뒤집힌다. 친구도 동업이 되면 돈 앞에선 남이 된다.`,
      rx: `큰돈 들어오면 3일 안에 네 눈앞에서 치워 둬. 묶어 놔야 남의 돈이 안 돼.`
    },
    'jaeda_sinyak': {
      name: '재다신약 — 돈은 보이는데 내 몸이 못 감당하는 판', tag: '돈·체력', domains: ['money', 'life'],
      symptom: `돈 냄새는 누구보다 잘 맡아. 일도 많이 들어오고 기회도 자주 와. 근디 그 돈이 네 몸을 누르니까, 벌어 놓고도 가슴이 조마조마하고 나가는 데는 빚·할부·보증·무리한 투자로 한꺼번에 빠져나가. “돈은 있는디 왜 이리 숨이 차냐” 하는 게 네 평생 숙제여.`,
      good: `돈의 흐름을 읽는 눈은 확실하다. 큰돈을 내가 껴안지 말고, 자산(부동산·적금·자격)으로 묶어 두는 쪽으로 쓰면 된다.`,
      warn: `돈에 눌리면 몸과 사람 둘 다 잃는다. 내가 감당 못 할 만큼 큰 빚·보증·투자가 빌미가 된다.`,
      rx: `돈보다 몸과 내 편을 먼저 챙겨라. 돈은 내 버틸 힘 안에서만 움직여라.`
    },
    'insung_mujae': {
      name: '인성 태과 + 무재 — 생각만 산처럼 쌓이고 손에 돈이 안 잡히는 판', tag: '생각·돈', domains: ['money', 'life'],
      symptom: `머리속에 시나리오만 백 개여. “더 준비되면” “더 배우면” 하면서 밤새 궁리하고, 정작 돈 되는 건 남이 먼저 가져가. 남한테 기대고 싶고, 의지할 곳이 없으면 불안해서 아무것도 못 시작하는 것이 네 진짜 벽이여.`,
      good: `배움·자격·문서·기획·연구의 복은 확실하다. 한번 배우면 남보다 빨리 깊게 판다.`,
      warn: `생각이 많은 건 좋은디, 생각만으로는 밥이 안 된다. 기대는 버릇이 커지면 내 힘으로 서는 법을 잊는다.`,
      rx: `생각이 30분 넘게 가면 무조건 몸을 먼저 움직여라. 첫발만 떼면 길은 따라온다.`
    },
    'insung_siksang_weak': {
      name: '인성 과다 + 식상 약함 — 할 말은 속에 쌓고 입밖엔 못 내는 판', tag: '표현·생각', domains: ['money', 'biz', 'life'],
      symptom: `속에는 할 말·재주·아이디어가 꽉 차 있는데, 막상 입을 열면 “웬만해선 참자” 하고 삼켜 버려. 사람들 앞에 나서는 자리에서 한 발 물러서고, 집에 와서 혼자 “그때 말할 걸” 후회하는 밤이 많았을 것이여.`,
      good: `배운 걸 정리해서 글로 쓰거나 가르치는 쪽은 확실히 잘한다. 조용히 파고드는 집중력은 무기다.`,
      warn: `표현을 안 하면 사람들은 너를 “무관심한 사람”으로 오해한다. 참기만 하다 어느 날 한꺼번에 터지면 그게 더 크다.`,
      rx: `오늘 한 마디라도 “내 생각은 이래”를 입 밖에 내봐라. 입이 열려야 돈도 사람도 들어온다.`
    },
    'dohwa_gongmang': {
      name: '도화살 + 공망 — 꽃은 피었는데 열매가 비어 있는 판', tag: '인연·매력', domains: ['love', 'money'],
      symptom: `가만히 있어도 눈에 띄는 꽃이여. 사람들이 호감을 갖고 다가오는데, 막상 마음을 열고 가까이 가면 그 사람이 겉만 화려하고 속은 빈 양반이거나, 시작은 화려한데 끝에 가서 혼자 남는 일이 잦아. “왜 나한테는 좋은 인연이 안 오냐” 하는 서운함이 가슴에 쌓였을 것이여.`,
      good: `대면 영업·뷰티·방송·콘텐츠·강연처럼 사람 앞에 서는 일로 돌리면 그 눈길이 돈이 된다. 호감과 시선을 파는 장사에 최고로 세다.`,
      warn: `그 눈길을 인연으로 착각하면 또 데인다. 말만 번지르르한 사람한테 정 붙이는 게 제일 큰 구멍이여.`,
      rx: `사람의 시선은 돈으로 받고, 마음은 천천히 줘라. 꽃이 지는 자리엔 남는 게 없디라.`
    },
    'dohwa_hongyeom': {
      name: '도화 + 홍염 — 웃음 한 번에 사람이 따르는 판', tag: '인연·매력', domains: ['love', 'money'],
      symptom: `웃는 것 하나, 말 한 마디에 사람이 마음을 둬. 단골이 붙고 팬이 생기는데, 정작 너는 “그냥 친절했을 뿐인디” 하면서 선을 못 그어. 그러다 호감인 줄 알고 덤빈 사람에게 마음 상하고 구설에 오르는 일이 한 번은 꼭 있어.`,
      good: `사람 끌어들이는 힘은 재산이여. 영업·방송·미용·콘텐츠·서비스업에서 이 기운을 쓰면 돈이 저절로 따라온다.`,
      warn: `정 들어가면 선을 못 긋고, 호감을 오해하는 사람이 생긴다. 이성 문제와 구설은 이 조합의 그림자다.`,
      rx: `호감은 받되 마음은 주지 마라. 선을 분명히 그어야 꽃이 오래 핀다.`
    },
    'gwimun_pyeonin': {
      name: '귀문 + 편인 — 남들 못 보는 걸 보고 혼자 앓는 판', tag: '직관·예민', domains: ['love', 'life'],
      symptom: `남들이 아직 눈치 못 챌 때 이미 “저 사람 저렇겠구나” 하고 느끼는 게 네 눈이여. 그 눈이 너무 예민해서 밤에 혼자 꼬아 생각하다 잠 못 이루고, 낮에는 사람 많은 자리에서 기가 빨려서 혼자 있고 싶어져. 남들은 부러워하는 직관인데, 정작 본인은 그게 병이 되어 왔을 것이여.`,
      good: `상담·예술·기획·투자·종교·무속처럼 “남이 못 보는 걸 보는” 일에 두면 최고의 무기가 된다.`,
      warn: `혼자 꼬아 생각할 때 병된다. 의심이 커지면 좋은 사람도 의심하고 밀어낸다.`,
      rx: `밤에 혼자 생각하지 마라. 꼬인 생각은 종이에 적어 내려놓고 잠자리에 들어라.`
    },
    'wonjin_gwanjae': {
      name: '원진 + 관성·재성 — 이유 없이 얽히는 사람이 있는 판', tag: '인연·얽힘', domains: ['love', 'people'],
      symptom: `이유 없이 자꾸 얽히는 사람이 한 명쯤 있었을 것이여. 가까운 사이에서 서운함이 쌓이고 뒤끝이 길게 남아. 정작 미워해야 할 사람은 잊고, 나를 아껴 준 사람을 원망한 적도 있을 것이여.`,
      good: `사람 마음의 결을 읽는 눈은 좋다. 서운함을 말로 풀 줄 알면 관계를 오히려 깊게 만든다.`,
      warn: `그 사람과는 가까이 말고 선을 그어라. 감정이 얽히면 판단이 흐려져 돈·일까지 같이 무너진다.`,
      rx: `정으로 얽힌 사람일수록 거리를 둬라. 서운함은 그날그날 말하고 마음에는 남기지 마라.`
    },
    'yeokma_chung': {
      name: '역마살 + 충 — 사는 곳·하는 일이 자꾸 뒤집히는 판', tag: '이동·판갈이', domains: ['biz', 'life'],
      symptom: `한곳에 오래 못 있고, 이사·이직·업종 전환이 유난히 잦아. “이번엔 정착한다”고 마음먹어도 어느 날 갑자기 짐을 싸고 싶어지는 게 네 운이여. 발만 바쁘고 손에 남는 게 없다는 소리를 들었을 것이여.`,
      good: `움직이는 일(온라인·유통·출장·중개·이사·무역)에서 돈이 붙는다. 충은 판을 갈아엎는 힘이니, 옮길 때마다 배움이 커진다.`,
      warn: `발만 바쁘고 내려놓질 못하면 정착 자체가 안 된다. 충동으로 옮기면 옛 터에서 배운 것도 버리게 된다.`,
      rx: `옮기더라도 한 가지는 남겨라. 사람·기술·단골 하나만 들고 가면 이동이 재산이 된다.`
    },
    'hwagae_pyeonin': {
      name: '화개 + 편인·고독 — 사람 속에 있어도 혼자인 판', tag: '고독·전문성', domains: ['love', 'life'],
      symptom: `사람들 틈에 있어도 늘 한 발짝 뒤에 서 있는 사람이여. 혼자만 아는 세계가 깊고, 남이 못 보는 디테일을 잡는데, 그 눈이 너를 외롭게 만들어. “왜 나만 다르냐”는 생각에 밤에 혼자 곱씹은 적이 많았을 것이여.`,
      good: `예술·직관·전문성의 눈이다. 남들이 못 보는 결을 파고드는 일(디자인·글·연구·종교·상담)에서 최고가 된다.`,
      warn: `혼자 파고들다 사람을 끊으면 재주만 남고 인연은 없다. 외로움을 재주로만 쓰면 점점 더 벽이 높아진다.`,
      rx: `외로움을 재주로 쓰되, 일주일에 한 번은 사람을 만나라. 함께 있어 주는 한 명이 네 벽을 무너뜨린다.`
    },
    'cheoneul_sinyak': {
      name: '천을귀인 + 신약 — 벼랑 끝에서 누가 손 잡아 주는 판', tag: '귀인·체력', domains: ['love', 'people', 'life'],
      symptom: `혼자서는 버티기 벅찬데, 이상하게 벼랑 끝에 몰리면 누가 한 번씩 손을 내밀어. 그런데 너는 “내가 참 이상하게도 살아났다”고만 생각하고, 그 손을 누가 내밀었는지 기억을 못 해. 공짜로 받는 게 미안해서 남한테 부탁 한 번 제대로 못 하는 게 문제여.`,
      good: `천을귀인이 붙어 있어 큰 흉을 피해 가는 복이 있다. 어려울 때 부탁할 줄 알면 귀인이 두 배로 온다.`,
      warn: `귀인을 당연하게 여기고 함부로 쓰면 그 복도 닳는다. 혼자 다 하려다 몸이 먼저 무너진다.`,
      rx: `어려우면 부탁해라. 받은 만큼 갚지 못해도 고맙다는 말 한마디면 귀인은 남는다.`
    },
    'siksang_gwan_weak': {
      name: '식상 과다 + 관성 약함 — 입과 재주만 넘치고 브레이크가 없는 판', tag: '재주·조절', domains: ['biz', 'money'],
      symptom: `말과 재주가 넘쳐서 가만히 있질 못해. 아이디어·자랑·표현이 쏟아지는데, “그만하자”고 잡아 줄 브레이크가 없어. 끝까지 밀어붙이다 일을 벌여 놓고 수습을 못 하거나, 말실수로 사람을 잃었을 것이여.`,
      good: `재주·표현·콘텐츠로 돈 버는 일은 확실히 강하다. 재주를 판매하는 자리를 만들면 크게 뜬다.`,
      warn: `접는 재주가 없으면 판이 무너진다. 말이 먼저 나가면 옳은 말도 흉이 된다.`,
      rx: `시작 전에 “접는 선”을 종이에 적어 둬라. 입을 다물고 숫자로 확인해라.`
    },
    'bigyeop_gwan_weak': {
      name: '비겁 과다 + 관성 약함 — 내 고집과 아집에 브레이크가 없는 판', tag: '고집·조절', domains: ['biz', 'people', 'money'],
      symptom: `내 고집과 자존심이 뼈에 박혔어. 남 말은 끝까지 안 듣고, 내 방식대로 안 되면 아예 손을 떼 버리제. 사람을 곁에 들여도 결국 “내가 알아서 할게”로 끝나고, 혼자 다 떠안고 혼자 지친다.`,
      good: `독립심·배짱·추진력은 산만큼 세다. 내 이름 걸고 판 열 때 그 힘이 무기가 된다.`,
      warn: `아집이 주변을 밀어낸다. 윗사람·규칙을 무시하면 혼자만의 판이 되어 고립된다.`,
      rx: `한 번씩 남 말을 “네 말도 맞다”고 들어라. 고집은 내 편 하나 남기고도 쓸 수 있다.`
    },
    'hap_many': {
      name: '합이 많은 팔자 — 정도 사람도 끊지 못하고 얽히는 판', tag: '인연·얽힘', domains: ['love', 'people', 'biz'],
      symptom: `인연이 끈끈하게 붙는 팔자여. 정 들면 끝까지 가고, 사람도 계약도 잘 안 끊어. 그런데 그 정이 문제여 — “이 사람은 아닌디” 싶어도 정 때문에 못 놓고, 끊어야 할 돈·관계를 끌고 가다가 결국 통째로 무너진다.`,
      good: `사람을 묶어 두는 힘이 크다 — 단골·동료·가족과 끈끈하게 오래 간다.`,
      warn: `정 때문에 못 끊는 게 제일 큰 흉이다. 끊을 때 못 끊으면 손해가 몇 배로 커진다.`,
      rx: `사람과 돈은 정으로 묶지 말고 문서로 묶어라. 끊을 선은 먼저 정해 둬라.`
    },
    'chung_palja': {
      name: '충이 있는 팔자 — 한곳에 오래 못 있고 판이 자주 뒤집히는 판', tag: '판갈이·이동', domains: ['life', 'biz', 'people'],
      symptom: `한곳에 오래 머무는 게 잘 안 맞아. 이사·이직·관계 재편이 유난히 잦고, “이번엔 안정”이라 해도 어느 날 판이 통째로 뒤집혀. 그럴 때마다 주변이 “또 시작이냐”고 해도, 너는 멈추면 못 살 것 같아.`,
      good: `충은 판을 갈아엎는 힘이여 — 옮길 때마다 배움이 크고, 큰 전환을 두려워하지 않는다.`,
      warn: `감정이 흔들릴 때 옮기면 옛 터에서 배운 것과 맺은 사람까지 다 버린다.`,
      rx: `바꿀 때와 버틸 때를 나눠라. 큰 결정은 충이 지나간 다음 날에 해라.`
    }
  };

  function coreYongGiInfo(ch) {
    const ys = ch.yongsin, prof = ch.prof;
    const strong = prof.strengthKey === '강', weak = prof.strengthKey === '약';
    const symptom = strong
      ? `네가 쓸 기운은 <b>${ys.yong}</b>인데, 평생 너를 누르는 기운은 <b>${ys.gi}</b>여. 넘치는 내 힘을 밖으로 풀어 돈과 결과물로 바꿔야 사는데, ${ys.gi} 기운이 들어오면 “내가 맞아, 내 말이 옳아” 하고 독선으로 간다. 그때마다 사람이 하나씩 떠나고 판이 좁아졌을 것이여.`
      : weak
      ? `네가 쓸 기운은 <b>${ys.yong}</b>인데, 평생 너를 누르는 기운은 <b>${ys.gi}</b>여. 여린 몸을 받쳐 줄 기운이 있어야 사람도 돈도 버티는데, ${ys.gi} 기운이 몰리면 일은 몰리고 사람은 부리고 몸이 먼저 무너진다. “내가 왜 이리 지치냐” 하는 게 그 기운 탓이여.`
      : `네가 쓸 기운은 <b>${ys.yong}</b>, 피해야 할 기운은 <b>${ys.gi}</b>여. 기운이 한쪽으로 기울 때마다 균형이 깨져 일이 꼬이고, 특히 ${ys.gi} 쪽으로 기울면 판단이 흐려져 손해를 본다.`;
    const good = strong ? `내 기운이 센 건 무기여. ${ys.yong}·${ys.hee} 기운을 쓰는 일(재주·돈·자리)에 힘을 쏟으면 남보다 크게 이긴다.`
      : weak ? `네 몸을 받쳐 줄 ${ys.yong}·${ys.hee} 기운(사람·배움·문서·내 편)을 곁에 두면 버틸 힘이 생긴다.`
      : `${ys.yong} 기운이 붙는 자리·사람·업종을 곁에 두면 균형이 잡힌다.`;
    const warn = strong ? `${ys.gi}·${ys.gu} 기운이 들어오는 해엔 “내가 다 옳다”는 고집을 제일 조심해라. 동업·보증·독단적인 큰 투자가 그때 터진다.`
      : weak ? `${ys.gi}·${ys.gu} 기운이 몰리는 해엔 큰 빚·보증·무리한 확장을 멈춰라. 몸이 먼저 신호를 보낸다.`
      : `${ys.gi} 기운이 강한 해·사람·업종은 오래 버티기 어렵다. 그때 큰 결정을 서두르면 손해가 남는다.`;
    const rx = strong ? `${ys.yong} 기운이 붙는 일에 내 힘을 쏟고, “네 말이 맞을 수도 있다”를 한 번씩 꺼내라.`
      : weak ? `큰 결정 전에 몸과 내 편부터 챙겨라 — ${ys.yong} 기운(색·방향·사람)을 가까이 둬라.`
      : `${ys.yong} 기운을 꾸준히 곁에 두고, ${ys.gi} 기운이 몰리는 해엔 속도를 줄여라.`;
    return { name: '용신·기신이 부딪치는 기본 갈등', tag: '기본', domains: ['life', 'money', 'love', 'biz'], symptom, good, warn, rx };
  }
  function coreIljuInfo(ch) {
    const s = ch.saju, prof = ch.prof;
    const dB = SD.getTenGod(s.d.s, BRANCH_MAIN_STEM[s.d.b]);
    const ds = SD.STEMS[s.d.s], dEl = prof.myEl;
    let symptom, good, warn, rx;
    if (dB === '식신' || dB === '상관') {
      symptom = `일간 ${ds}(${dEl})에 배우자 자리 <b>${dB}</b>가 앉았어. 말과 재주가 앞서서 사람을 가르치려 들고, 옳은 말도 세게 하니 가까운 사람은 그걸 칼로 받는다. 안으로는 “나는 맞는데 왜 다들 저러냐” 하고 혼자 곱씹었을 것이여.`;
      good = `재주·표현·말로 먹고사는 복이 확실하다.`; warn = `입이 먼저 나가면 옳음만 남고 사람은 없다.`; rx = `옳은 말을 반만, 고운 말로 해라.`;
    } else if (dB === '편재' || dB === '정재') {
      symptom = `일간 ${ds}(${dEl})에 배우자 자리 <b>${dB}</b>가 앉았어. 사람을 볼 때 먼저 셈을 해 보는 버릇이 있고, 정보다 현실이 먼저 나와. 그러니 마음이 가는 사람은 셈이 안 맞고, 셈이 맞는 사람은 마음이 안 붙는 게 평생 숙제여.`;
      good = `현실 감각과 돈의 눈은 확실하다.`; warn = `정을 돈으로 재면 사람이 떠난다.`; rx = `마음은 셈 없이 주고, 돈은 문서로 해라.`;
    } else if (dB === '편관' || dB === '정관') {
      symptom = `일간 ${ds}(${dEl})에 배우자 자리 <b>${dB}</b>가 앉았어. 세상 기준·체면·책임이 가까운 자리에까지 들어와 있어서, 가까운 사람일수록 잣대를 들이대고 “이 정도는 해 줘야지” 하는 마음이 먼저 든다. 숨이 막히면 내가 누르거나, 누르는 사람한테서 도망치려 한다.`;
      good = `책임감과 원칙이 있어 맡기면 해낸다.`; warn = `잣대를 들이대면 가까운 사람이 제일 먼저 다친다.`; rx = `집에서는 잣대를 내려놓고, 밖에서만 체면을 챙겨라.`;
    } else if (dB === '편인' || dB === '정인') {
      symptom = `일간 ${ds}(${dEl})에 배우자 자리 <b>${dB}</b>가 앉았어. 나를 감싸 주는 사람이 있어야 편한데, 막상 그 감싸는 손이 커지면 “내가 이 사람 없이는 안 되나” 하는 불안과 기대가 뒤섞여. 밤에 혼자 생각이 꼬리에 꼬리를 무는 것도 이 자리 탓이여.`;
      good = `배움·문서·기획의 복이 있다.`; warn = `기대는 버릇이 커지면 내 힘으로 서는 법을 잊는다.`; rx = `한 가지는 내 손으로 결정해라.`;
    } else {
      symptom = `일간 ${ds}(${dEl})에 배우자 자리 <b>${dB}</b>가 앉았어. 가장 가까운 사람과 친구처럼 지내지만 자존심은 산같이 세서, 둘 다 굽히질 못하고 누가 먼저 고개 숙여 본 적이 없다. 이기고 싶어서 한 말이 사람을 떠나게 만들었을 것이여.`;
      good = `혼자 서는 독립심과 배짱은 누구에게도 안 진다.`; warn = `자존심 싸움에서 이기면 사람을 잃는다.`; rx = `가까운 사람에게는 한 번씩 먼저 굽혀라.`;
    }
    return { name: '일간과 배우자 자리가 부딪치는 기본 갈등', tag: '기본', domains: ['life', 'love'], symptom, good, warn, rx };
  }
  function comboDetail(cb, ch) {
    let info = COMBO_INFO[cb.id];
    if (cb.id === 'core_yong_gi') info = coreYongGiInfo(ch);
    else if (cb.id === 'core_ilju') info = coreIljuInfo(ch);
    if (!info) return null;
    return Object.assign({}, cb, info);
  }
  function allCombos(ch) {
    return (ch.clashCombos || []).map(cb => comboDetail(cb, ch)).filter(Boolean);
  }
  function clashBlockFor(ch, domain, limit) {
    const list = allCombos(ch);
    const filtered = list.filter(x => x.domains.includes(domain));
    const pickList = (filtered.length ? filtered : list).slice(0, limit || 2);
    return { list: pickList, html: combosHTML(pickList) };
  }
  function combosHTML(list, opts) {
    opts = opts || {};
    if (!list || !list.length) return '';
    return `<div class="clash-list">` + list.map((c, i) => `
      <article class="clash-card">
        <div class="clash-head"><span class="clash-no">${opts.startNo ? opts.startNo + i : i + 1}</span><h4>${esc(c.name)}</h4></div>
        <div class="clash-ev">${(c.evidence || []).map(e => `<span class="clash-chip">${esc(e)}</span>`).join('')}</div>
        <p class="clash-p"><span class="clash-lab bad">현실 증상</span>${c.symptom}</p>
        ${opts.compact ? '' : `<p class="clash-p"><span class="clash-lab good">좋은 말 · 살려 쓰는 법</span>${c.good}</p>`}
        <p class="clash-p"><span class="clash-lab bad">뼈 때리는 경고</span>${c.warn}</p>
        <p class="clash-rx"><b>할매 한 줄 —</b> ${c.rx}</p>
      </article>`).join('') + `</div>`;
  }

  // ============================================================
  // 「할매 눈에 걸린 인생의 큰 고비」 — 대운 판을 할매 말로 풀어낸다
  // ============================================================
  function crisisCopy(ev, ch) {
    const s = ch.saju, ys = ch.yongsin, prof = ch.prof;
    const gzStr = gz(ev.gz), fut = ev.status !== 'past';
    const dB = BRANCHES[s.d.b], mB = BRANCHES[s.m.b];
    const soft = ev.kind === 'calm' || ev.kind === 'turn';
    let name, symptom, clue, rx;
    switch (ev.key) {
      case 'chung_ilji':
        if (fut) {
          name = '살던 터·가까운 사람과 판이 뒤집힐 판';
          symptom = `대운 ${gzStr}이 네 배우자 자리(일지 ${dB})를 정면으로 칠 판이여. 살던 집, 같이 사는 사람, 아니면 제일 가까웠던 사람하고 사이가 갈라질 만큼 크게 흔들릴 수 있어. 그때는 붙잡을수록 멀어지니, 한 걸음 떨어져 제 방을 따로 둬야 한다.`;
          clue = `${ev.hits.chung.includes('월지') ? '사회 자리까지 같이 치니 일·삶의 터전이 통째로 바뀔 수 있다. ' : ''}이사·가정사·돈 문제가 겹치지 않게, 큰 계약·큰 지출은 그 판을 지나서 해라.`;
        } else {
          name = '살던 터·가까운 사람과 판이 뒤집힌 판';
          symptom = `대운 ${gzStr}이 네 배우자 자리(일지 ${dB})를 정면으로 쳤던 판이여. 살던 집, 같이 살던 사람, 아니면 제일 가까웠던 사람하고 사이가 갈라질 만큼 크게 흔들린 적이 있을 것이여. 남들은 네가 태연한 줄 알았겠지만, 속은 이미 바닥까지 내려갔던 시기여.`;
          clue = `그 판에 이사·가정사·돈 문제가 한꺼번에 겹쳐서 통장까지 같이 흔들렸을 겨.${ev.hits.chung.includes('월지') ? ' 다니던 자리까지 같이 치니 일·삶의 터전이 통째로 바뀌었을 것이여.' : ''} 네가 모자라서 그랬던 게 아니여 — 운이 그 자리를 흔든 것이니, 그 시기 네가 얼마나 버텨 냈는지를 먼저 알아 줘라.`;
        }
        rx = `가까운 사람일수록 붙잡을수록 멀어진다. 그 판에선 한 걸음 떨어져 제 방을 따로 둬야 산다.`; break;
      case 'chung_wolji':
        if (fut) {
          name = '다니던 곳·하던 일을 통째로 갈아엎을 판';
          symptom = `대운 ${gzStr}이 네 사회 자리(월지 ${mB})를 정면으로 칠 판이여. 다니던 곳, 하던 일, 몸담고 있던 울타리를 통째로 놓고 나와야 할 일이 생길 수 있어. 주변이 뭐라 해도 미련 두지 말고, 옮길 자리를 미리 그려 둬라.`;
          clue = `터를 밀어엎는 충은 사람을 다른 판으로 옮겨 놓는 일이여. 그 판이 오기 전에 손에 남길 것 하나(기술·자격·단골)를 미리 챙겨 둬라.`;
        } else {
          name = '다니던 곳·하던 일 통째로 갈아엎은 판';
          symptom = `대운 ${gzStr}이 네 사회 자리(월지 ${mB})를 정면으로 쳤던 판이여. 다니던 직장, 하던 가게, 몸담고 있던 울타리를 통째로 놓고 나와야 했던 일이 겹쳤을 것이여. 주변에서는 “미쳤나” 소리도 들었겠지만, 너는 답답해서 못 있겠다는 게 먼저였제.`;
          clue = `근데 그게 망한 게 아니여. 터를 밀어엎는 충은 사람을 다른 판으로 옮겨 놓는 일이여. 그때 손에 남은 것 하나가 지금까지 너를 먹여 살리고 있을 것이야.`;
        }
        rx = `옛 터에 미련 두지 마라. 충은 끝이 아니라 자리 옮김이다.`; break;
      case 'chung_other':
        if (fut) {
          name = '울타리·자식 자리가 흔들릴 판';
          symptom = `대운 ${gzStr}이 네 ${ev.hits.chung[0] || '년지'}를 칠 판이여. 가족의 울타리가 흔들리거나, 자식이 멀리 가고 싶어 하거나, 집을 옮겨야 할 일이 생길 수 있어. 잡으면 멀어지고 놓으면 돌아오니, 그 판에는 기다리는 쪽이 되어라.`;
          clue = `집이나 자식은 네가 다 감싸 안으려 할수록 서로가 지친다.`;
        } else {
          name = '울타리·자식 자리가 흔들린 판';
          symptom = `대운 ${gzStr}이 네 ${ev.hits.chung[0] || '년지'}를 쳤던 판이여. 가족의 울타리가 흔들리거나, 자식이 멀리 가고 싶어 하거나, 집을 옮겨야 했던 일이 겹쳤을 것이여. 겉으로는 별일 아닌 척해도 속으로는 “다 흩어지나” 하는 생각에 밤이 길었을 겨.`;
          clue = `집이나 자식은 붙잡으면 멀어지고 놓으면 돌아오는 법이여. 그 판에 네가 다 감싸 안으려 할수록 서로가 지쳤을 것이여.`;
        }
        rx = `자식·가족은 잡지 말고 기다려라. 기다리는 사람이 이긴다.`; break;
      case 'yangin':
        if (fut) {
          name = '칼날을 꺼내 승부수를 던질 판';
          symptom = `대운 ${gzStr}이 네 양인살 자리로 들어올 판이여. 승부수·수술·사고가 따라붙기 쉬운 판이니, 큰 결정은 하루 뒤에 하고 운전·과로를 조심해라. 그 칼을 승부가 아닌 데 쓰면 제가 제일 다친다.`;
          clue = `${prof.strengthKey === '약' ? '몸이 약한데 칼만 세우면 그 한 번이 사람도 몸도 같이 다친다. ' : ''}그 판에 지르고 싶은 일이 생기면 셋을 세고 다음 날에 결정해라.`;
        } else {
          name = '칼날을 꺼내 승부수를 던진 판';
          symptom = `대운 ${gzStr}이 네 양인살 자리로 들어왔던 판이여. 병원 날을 한 번 잡았거나(수술·사고), 아니면 목숨 걸고 승부수를 던져서 앞뒤가 통째로 바뀐 일이 있었을 것이여. 그때 너는 물러서는 법을 몰랐제.`;
          clue = `그 칼이 너를 살린 자리도 있고 베인 자리도 있을 것이여. 한 번은 “남들이 못 하는 일을 내가 했다”고 뿌듯했겠지만, 그 뒤에 남은 몸과 사람을 생각하면 가슴이 쓰릴 것이야.`;
        }
        rx = `칼은 승부처에만 꺼내는 거다. 지르기 전에 셋만 세고 하루 뒤에 결정해라.`; break;
      case 'hyeong':
        if (fut) {
          name = '가까운 사람과 서운함이 곪을 판';
          symptom = `대운 ${gzStr}이 네 ${ev.hits.hyung[0] || ev.hits.wonjin[0] || ev.hits.geumun[0] || '가까운'} 자리와 형(刑)·원진으로 엮일 판이여. 가까운 사람일수록 서운함이 곪고 말 한마디에 뒤끝이 길어지기 쉬워. 기준을 높게 잡은 네 눈이 남을 못 견디니, 말은 짧게 하고 선은 분명히 그어라.`;
          clue = `그 판에 정으로 얽힌 사람과 돈·일을 같이 묶으면 판단까지 흐려진다.`;
        } else {
          name = '가까운 사람에게 가슴 베이고 혼자 앓은 판';
          symptom = `대운 ${gzStr}이 네 ${ev.hits.hyung[0] || ev.hits.wonjin[0] || ev.hits.geumun[0] || '가까운'} 자리와 형(刑)·원진으로 엮였던 판이여. 효자·불효자 소리 들을 만큼 가까운 사람한테 마음 상한 일, 아니면 이유 없이 서운해서 뒤끝 오래 갔던 사람 하나가 있었을 것이여. 너는 겉으로 괜찮은 척하고 밤에 혼자 곱씹었겠지.`;
          clue = `그 판에 기준이 높아진 네 눈이 남을 못 견뎌서 가까운 사람을 더 세게 베었을 것이여. 남이 문제인 척했지만, 사실은 네 속이 제일 먼저 지친 시기였어.`;
        }
        rx = `그 사람과는 선을 그어라. 정으로 엮인 사람일수록 거리를 둬야 서로 안 다친다.`; break;
      case 'bigyeop':
        if (fut) {
          name = '사람에게 돈·자리를 나눠 줄 판';
          symptom = `대운 ${gzStr}에 ${ev.tenS === '겁재' || ev.tenB === '겁재' ? '겁재' : '비견'}가 들어올 판이여. 내 코가 석 자인데 가까운 사람 부탁·동업·보증·이름 빌려주는 일에 지갑이 먼저 열리기 쉬워. “나중에 갚을게”라는 말에 고개 끄덕이면 그 돈은 이미 남의 돈이 된다.`;
          clue = `사람과 돈 거래는 문서로만 해라. 큰돈이 들어오면 그날 바로 네 눈앞에서 치워 둬라.`;
        } else {
          name = '사람 믿었다가 돈·자리 나눠 준 판';
          symptom = `대운 ${gzStr}에 ${ev.tenS === '겁재' || ev.tenB === '겁재' ? '겁재' : '비견'}가 들어왔던 판이여. 내 코가 석 자인데, 가까운 사람 부탁·동업·보증·이름 빌려주는 일에 지갑이 먼저 열려서 돈이 새나간 시기여. “나중에 갚을게”라는 말에 고개 끄덕였으면, 그 돈은 이미 남의 돈이 된 것이여.`;
          clue = `있던 사람 하나가 내 몫을 떠먹거나, 같이 벌인 판에서 끝에 가서 “내 몫이 왜 이거냐”로 싸운 일도 있을 것이여.${ch.prof.counts.재성 >= 1 ? ' 네 원국에 재성이 있으니 더 그랬을 것이야 — 돈이 보이니까 사람이 먼저 손을 뻗는 거여.' : ''}`;
        }
        rx = `보증·돈 빌려주기·이름 빌려주기는 칼같이 거절해라. 큰돈 들어오면 3일 안에 네 눈앞에서 치워 둬. 묶어 놔야 남의 돈이 안 돼.`; break;
      case 'gwansung':
        if (prof.strengthKey === '약') {
          if (fut) {
            name = '압박에 눌려 몸부터 내려앉을 판';
            symptom = `대운 ${gzStr}에 편관(칠살)이 들어와 네 여린 몸을 누를 판이여. 일은 몰리고 위에서는 닦달하고 집에서는 기대는 일이 겹치기 쉬워. “내가 한 번만 더 버티면 된다”고 버티다 몸이 먼저 내려앉으니, 그 전에 일의 순서와 쉬는 날을 정해 둬라.`;
            clue = `그 판에 앓게 되는 데가 지금부터 조심할 자리다. 검진 한 번 받아 두고, 밤샘·과로는 접어라.`;
          } else {
            name = '압박에 눌려 몸부터 내려앉은 판';
            symptom = `대운 ${gzStr}에 편관(칠살)이 들어와 네 여린 몸을 눌렀던 판이여. 일은 몰리고 위에서는 닦달하고 집에서는 기대고… 정신없이 끌려가다 결국 제 몸 하나 못 챙겨서 내려앉았던 시기여.`;
            clue = `그 판에 “내가 한 번만 더 버티면 된다”고 버텼겠지만, 몸이 먼저 신호를 보냈을 것이여. 그때 앓은 데가 지금도 부실 수 있으니 거기부터 챙겨야 한다.`;
          }
          rx = `압박이 오면 정면으로 받지 마라. 순서대로 하나씩만 처리하고 저녁엔 일찍 문 닫아라.`;
        } else if (prof.strengthKey === '강') {
          if (fut) {
            name = '위에서 누르는 판에 부딪쳐 자리 잡을 판';
            symptom = `대운 ${gzStr}에 편관이 들어와 승부처에 세울 판이여. 위에서 누르는데 지기 싫어서 받아쳐 자리를 잡을 수 있어. 다만 그 판에 사람을 한둘 밟고 오면 이기고도 고립된다 — 옳아도 한 번은 굽혀라.`;
            clue = `압박을 이기는 힘과 사람을 남기는 힘은 다른 거여. 그 판엔 자리보다 사람을 챙겨라.`;
          } else {
            name = '위에서 누르는 판에 부딪쳐 자리 잡은 판';
            symptom = `대운 ${gzStr}에 편관이 들어와 승부처에 세웠던 판이여. 위에서 누르는데 너는 지기 싫어서 받아쳐서 자리를 잡았겠지만, 그 판에 사람도 한둘 밟으면서 왔을 것이여.`;
            clue = `그 판에 이긴 건 맞는디, 이기고 나서 “왜 이리 고립스럽냐” 하는 소리가 들었을 것이야. 압박을 이긴 힘이 사람을 밀어낸 거여.`;
          }
          rx = `자리를 이기려 하지 말고 사람을 남겨라. 옳아도 한 번은 굽혀라.`;
        } else {
          name = fut ? '책임과 체면이 무겁게 올라올 판' : '책임과 체면이 무겁게 올라왔던 판';
          symptom = fut
            ? `대운 ${gzStr}에 관성이 들어와 책임·자리·체면이 무겁게 올라올 판이여. 남한테 잘 보이려고 다 떠안고, 시키지 않아도 다 챙기다가 정작 제 속은 아무한테도 못 보여 줄 수 있어. 다 떠안지 말고, 안 맡아도 굴러가는 일은 굴러가게 둬라.`
            : `대운 ${gzStr}에 관성이 들어와 책임·자리·체면이 무겁게 올라왔던 판이여. 남한테 잘 보이려고 다 떠안고, 시키지 않아도 다 챙기다가 정작 제 속은 아무한테도 못 보여 줬을 것이여.`;
          clue = fut ? `그 판엔 “내가 안 하면 누가 하냐”는 말을 입에서 떼야 몸이 산다.` : `그 판에 맡은 일은 무사히 했겠지만, 그 뒤에 남은 건 “다들 나만 보면 뭐 좀 해달라고 한다”는 서운함이었을 것이야.`;
          rx = `다 떠안지 마라. 안 맡아도 굴러가는 일은 굴러가게 둬라.`;
        }
        break;
      case 'jaesung':
        if (prof.strengthKey === '약') {
          name = fut ? '돈이 들어와서 너를 누를 판' : '돈이 들어와서 너를 눌렀던 판';
          symptom = fut
            ? `대운 ${gzStr}에 재성이 들어와 돈이 직접 움직일 판인데, 네 힘이 약해서 돈이 너를 누를 수 있어. 일은 들어오는데 빚·할부·보증·무리한 투자로 나가는 쪽이 더 커지니, “돈만 좀 더 굴리면” 하는 유혹을 제일 조심해라.`
            : `대운 ${gzStr}에 재성이 들어와 돈이 직접 움직였던 판인데, 네 힘이 약해서 돈이 너를 눌렀던 것이여. 일은 들어오는데 빚·할부·보증·무리한 투자로 나가는 쪽이 더 커서, 바쁜데 통장은 빈 시기였을 것이여.`;
          clue = fut ? `재다신약은 벌려다 몸과 돈을 같이 잃는 팔자여. 통장 분리부터 해 둬라 — 쓸 돈·묶을 돈·손대지 않을 돈.` : `그때 “돈만 좀 더 굴리면” 하고 손댄 게 제일 큰 함정이었을 것이야. 재다신약은 벌려다 몸과 돈을 같이 잃는 팔자여.`;
          rx = `돈이 보여도 큰 빚·보증·투자에 손대지 마라. 통장 분리부터 해라 — 쓸 돈·묶을 돈·손대지 않을 돈.`;
        } else {
          name = fut ? '돈이 크게 들어왔다가 손에서 흘러갈 판' : '돈이 크게 들어왔다가 손에서 흘러간 판';
          symptom = fut
            ? `대운 ${gzStr}에 재성이 들어와 돈이 직접 들어올 판이여. 들어오는 돈은 큰데 지키는 걸 모르면 손에 잡히기도 전에 밖으로 흘러갈 수 있어. “왜 큰돈이 왔다 갔는데 남은 게 없냐” 하는 일이 없도록, 들어온 그날 묶어 둬라.`
            : `대운 ${gzStr}에 재성이 들어와 돈이 직접 들어왔던 판이여. 들어오는 돈은 컸겠지만, 지키는 걸 몰라서 손에 잡히기도 전에 밖으로 흘렀을 것이여.`;
          clue = fut ? `재주로 벌어도 통장을 만들어 놓지 않으면 다 지나간다.` : `“들어온 돈은 큰데 왜 남은 게 없냐” 하는 게 그 시기 너의 속이었을 것이다. 재주로 벌어도 통장을 만들어 놓지 않으면 다 지나간다.`;
          rx = `돈은 들어온 그날 묶어라. 24시간 안에 자산으로 바꿔 두면 그 돈이 남는다.`;
        }
        break;
      case 'siksang':
        if (fut) {
          name = '입과 손이 열려 이름이 나고, 말실수도 커질 판';
          symptom = `대운 ${gzStr}에 식상이 들어와 입과 손이 열릴 판이여. 재주를 팔고 말이 세져서 이름이 날 수 있는디, 윗사람과 부딪치거나 말실수로 옳음만 남고 사람이 떠날 수 있어. 옳은 말을 세게 하지 말고 반만 해라.`;
          clue = `${ch.prof.counts.관성 >= 1 ? '네 원국에 관성이 있어 윗사람이 눈에 밟히는디, 식상이 나오면 그게 정면 부딪침을 만든다.' : '관성이 없어 브레이크가 없는 것도 문제여 — “그만하자”고 잡아 줄 사람을 곁에 둬라.'}`;
        } else {
          name = '입과 손이 열려 이름이 나고, 말실수로 판이 접힌 판';
          symptom = `대운 ${gzStr}에 식상이 들어왔던 판이여. 재주를 팔고 말이 세져서 이름이 나는가 하면, 윗사람과 부딪치거나 말실수로 판을 접은 일도 있었을 것이여. 옳은 말을 세게 해서 옳음만 남고 사람은 떠났겠제.`;
          clue = `${ch.prof.counts.관성 >= 1 ? '네 원국에 관성이 있어 윗사람이 눈에 밟히는디, 식상이 나오면 그게 정면 부딪침을 만드는 것이여.' : '관성이 없어 브레이크가 없는 것도 문제여 — “그만하자”고 잡아 줄 사람이 없었을 것이야.'}`;
        }
        rx = `옳은 말도 고운 말로. 말을 반만 해도 이기는 판이다.`; break;
      case 'insung':
        name = fut ? '머리는 커지는데 첫발을 못 뗄 판' : '머리는 커졌는데 첫발을 못 뗀 판';
        symptom = fut
          ? `대운 ${gzStr}에 인성이 들어올 판이여. 공부·자격·문서·집의 기운이 붙어서 머리는 커지는데, 생각만 백 번 하다 첫발을 못 떼면 판을 놓칠 수 있어. 밤에 혼자 꼬아 생각이 깊어지지 않게, 생각이 길어지면 몸부터 움직여라.`
          : `대운 ${gzStr}에 인성이 들어왔던 판이여. 공부·자격·문서·집의 기운이 붙어서 머리는 커졌는데, 생각만 백 번 하다 첫발을 못 떼서 판을 놓친 시기여. 남 모르게 혼자 꼬아 생각이 깊어져 밤잠도 줄었을 것이여.`;
        clue = fut ? `배움은 좋은데 “더 준비되면”이 습관이 되면 그 판을 통째로 놓친다.` : `그 시기 배운 건 지금도 너를 먹여 살린다. 다만 그때 “더 준비되면” 하고 미룬 일이 하나쯤 있으면, 지금이라도 손대라.`;
        rx = `생각이 반이면 몸을 먼저 움직여라. 첫발만 떼면 길은 따라온다.`; break;
      case 'gi':
        name = fut ? '몸이 먼저 무겁고 조급해질 판' : '몸이 먼저 무겁고 조급해졌던 판';
        symptom = fut
          ? `대운 ${gzStr}이 네 기신(${ys.gi})을 싣고 올 판이여. 몸이 먼저 무겁고 마음이 조급해지면서, 무리한 투자·차용·계약에 손대고 싶어질 수 있어. 그 판에선 큰돈·큰 걸음을 미루고 기존 판만 지켜라.`
          : `대운 ${gzStr}이 네 기신(${ys.gi})을 싣고 왔던 판이여. 몸이 먼저 무겁고 마음이 조급해지면서, 무리한 투자·차용·계약에 손대다 통째로 들어앉았던 시기여.`;
        clue = `${ev.tags.includes('공망운') ? '게다가 공망 자리까지 겹치니 그 판에 벌인 일은 애써도 허로 돌아갈 수 있다. ' : ''}${fut ? '그 판에 큰 결정을 서두르면 돌아올 때 원망이 남는다.' : '그 판에 큰 결정을 서둘렀다면 반드시 돌아올 때 원망이 남았을 것이다.'}`;
        rx = `그 판에선 큰돈·큰 걸음 금지. 기존 판만 지켜도 너는 이긴다.`; break;
      case 'gongmang':
        name = fut ? '애써도 허로 돌아가기 쉬운 판' : '애써도 허로 돌아갔던 판';
        symptom = fut
          ? `대운 ${gzStr}이 네 공망 자리로 들어올 판이여. 그 판에 벌인 일은 애써도 허로 돌아가고, 기대한 수익·회수는 반도 안 올 수 있어. 크게 벌이지 말고 씨앗만 뿌려라.`
          : `대운 ${gzStr}이 네 공망 자리로 들어왔던 판이여. 그 판에 벌인 일은 애써도 허로 돌아가고, 기대한 수익·회수는 반도 안 왔을 것이여. 사람도 돈도 겉만 번지르르하게 왔다가 그 자리에서 빠져나갔을 겨.`;
        clue = fut ? `공망은 채우려 할수록 더 새는 자리여 — 옆 기둥으로 옮겨 앉는 게 답이다.` : `${ev.tags.includes('역마살운') ? '게다가 역마까지 걸려 떠돌기만 했을 것이다. ' : ''}채우려 하지 말고 옆 기둥으로 옮겨 앉았으면 그게 답이었을 것이다.`;
        rx = `그 판에 벌인 일은 미련 두지 말고, 남은 기술·사람 하나만 들고 나와라.`; break;
      default:
        name = fut ? '무난하게 흐를 판' : '크게 흔들리지 않은 무난한 판';
        symptom = fut
          ? `대운 ${gzStr}의 ${ev.tenS}·${ev.tenB} 판이여. 큰 충·형도 없고 기운도 크게 치우치지 않아 무난하게 흘러갈 판이여. 크게 늘지도 줄지도 않으니, 다음에 뚫리는 판을 준비해라.`
          : `대운 ${gzStr}의 ${ev.tenS}·${ev.tenB} 판이여. 큰 충·형도 없고 기운도 크게 치우치지 않아서 무난하게 흘렀을 겨. 다만 “그때 좀 더 움직였으면” 하는 아쉬움 하나가 남았을 것이야.`;
        clue = `무난한 판은 안전한 대신 남는 게 적게 마련이여.`;
        rx = `평범한 판에 어깨 힘 빼고, 다음에 뚫리는 판을 준비해라.`;
    }
    if (soft && !['chung_ilji', 'chung_wolji', 'yangin', 'gi', 'gongmang'].includes(ev.key)) {
      // 크게 무너진 판이 아닌 '흔들린 판'은 단정을 조금 낮춘다
      symptom = symptom.replace('판을 접은 일도 있었을 것이여', '판을 접을 뻔한 일도 있었을 것이여');
    }
    return { name, symptom, clue, rx };
  }

  function breakCopy(ev, ch) {
    const ys = ch.yongsin, prof = ch.prof;
    const gzStr = gz(ev.gz), fut = ev.status !== 'past';
    const tenLine = ev.tenGroupS === '재성' || ev.tenGroupB === '재성'
      ? '돈이 직접 움직이는 판이니, 들어온 돈을 자산으로 묶어 두는 것까지 해야 그 복이 남는다.'
      : ev.tenGroupS === '관성' || ev.tenGroupB === '관성'
      ? '자리와 이름이 올라가는 판이니, 책임을 겁내지 말고 받아라.'
      : ev.tenGroupS === '식상' || ev.tenGroupB === '식상'
      ? '재주와 이름이 세상에 드러나는 판이니, 숨기지 말고 밀어라.'
      : '사람과 실력이 같이 붙는 판이니, 곁에 둘 사람을 가려라.';
    const chungLine = ev.hits && ev.hits.chung && ev.hits.chung.length
      ? ' 다만 그 판에 충이 같이 걸려 판이 통째로 흔들린다 — 옮길 자리를 미리 그려 두고, 붙잡을 사람은 단 한 명만 남겨라.' : '';
    const name = fut ? '막혔던 물꼬가 트이고 판이 커질 판' : '막혔던 물꼬가 트이고 판이 커졌던 판';
    const symptom = fut
      ? `대운 ${gzStr}이 네가 제일 쓸 기운(${ys.yong})을 싣고 들어올 판이여. 그 판에 들어서면 막혀 있던 일에 사람이 붙고 돈이 같이 따라 붙어. 사방에서 “그 사람 뭐 대단한 짓 했나” 소리가 나올 만큼 겉이 달라질 판이니, 그때 오면 물러서지 말고 벌일 건 다 벌여라. ${tenLine}${chungLine}`
      : `대운 ${gzStr}이 네가 제일 쓸 기운(${ys.yong})을 싣고 왔던 판이여. 그 판에 들어서서 막혀 있던 일에 사람이 붙고 돈이 같이 따라 붙었을 것이여. 사방에서 “그 사람 뭐 대단한 짓 했나” 소리가 나올 만큼 겉이 달라졌던 시기여. ${tenLine}${chungLine}`;
    const rx = fut ? `그때가 오기 전에 몸과 실력을 다져 둬라. 준비된 사람만 그 판을 받는다.`
      : `그때 벌여 놓은 씨앗이 지금까지 너를 먹여 살린다. 그 판의 기운을 아직도 가까이 둬라 — ${ys.yong} 기운.`;
    return { name, symptom, rx };
  }

  function renderCrisisCard(ev, ch) {
    const c = crisisCopy(ev, ch);
    const tagTxt = ev.status === 'future' ? (ev.kind === 'crisis' ? '앞으로 올 큰 고비' : '앞으로 흔들릴 판') : (ev.kind === 'crisis' ? '지나온 큰 고비' : ev.kind === 'turn' ? '흔들린 판' : '지나온 판');
    const tagCls = ev.status === 'future' ? 'future' : 'past';
    return `<article class="crisis-card ${tagCls}">
      <div class="crisis-top"><span class="crisis-band">${esc(ev.band)}</span><span class="crisis-age">${esc(ev.ageTxt)}</span><span class="crisis-tag ${tagCls}">${tagTxt}</span></div>
      <h4 class="crisis-title">${esc(c.name)}</h4>
      <p class="crisis-sym">${c.symptom}</p>
      ${c.clue ? `<p class="crisis-clue">${c.clue}</p>` : ''}
      <p class="crisis-rx"><b>할매 처방 —</b> ${c.rx}</p>
    </article>`;
  }
  function renderBreakCard(ev, ch) {
    const c = breakCopy(ev, ch);
    const fut = ev.status === 'future';
    return `<article class="crisis-card break">
      <div class="crisis-top"><span class="crisis-band">${esc(ev.band)}</span><span class="crisis-age">${esc(ev.ageTxt)}</span><span class="crisis-tag break">${fut ? '크게 뚫릴 판' : '크게 뚫렸던 판'}</span></div>
      <h4 class="crisis-title">${esc(c.name)}</h4>
      <p class="crisis-sym">${c.symptom}</p>
      <p class="crisis-rx"><b>할매 처방 —</b> ${c.rx}</p>
    </article>`;
  }
  function plainClip(html, maxLen) {
    const t = String(html || '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
    if (t.length <= maxLen) return t;
    const cut = t.slice(0, maxLen);
    const lastEnd = Math.max(cut.lastIndexOf('.'), cut.lastIndexOf('?'));
    return (lastEnd > maxLen * 0.55 ? cut.slice(0, lastEnd + 1) : cut + '…');
  }

  // 무료 첫눈 훅 — 가장 강렬한 고비 하나만 살짝
  function crisisHookBlock(ch) {
    const lp = ch.lifePhases; if (!lp || !lp.hook) return null;
    const ev = lp.hook;
    const cp = crisisCopy(ev, ch);
    const open = ch.prof.strengthKey === '강'
      ? `어허…. 기둥을 펴 놓자마자 눈에 확 걸리는 게 있네. 너는 겉으론 안 죽는 척, 씩씩한 척하고 다녀도 밤에 혼자 속 끓이는 성미여. 남한테 “나 힘들다” 소리 죽어도 못 하지?`
      : ch.prof.strengthKey === '약'
      ? `어허…. 기둥을 펴 놓자마자 눈에 확 걸리는 게 있네. 겉으론 아무렇지 않은 척 웃고 다녀도 속은 한마디에 무너질 만큼 여린 사람이여. 그걸 숨기느라 얼마나 혼자 앓았겠어.`
      : `어허…. 기둥을 펴 놓자마자 눈에 확 걸리는 게 있네. 겉은 태연한데 속은 계산이 백 가지여. 그 머리로 밤마다 혼자 속 끓인 것, 다 보인다.`;
    const whenTxt = ev.status === 'past' ? `${ev.band}(${ev.ageTxt})` : ev.status === 'now' ? `지금 ${ev.band}(${ev.ageTxt})` : `앞으로 ${ev.band}(${ev.ageTxt})`;
    const body = `<p class="fs-open">${open}</p>
      <p class="fs-p">그중에 할매 눈에 딱 걸리는 판이 하나 있네 — <b>${whenTxt}</b>, <b>${esc(cp.name)}</b>.</p>
      <p class="fs-p hit">${cp.symptom}</p>
      <p class="fs-p">${ev.status === 'past' ? '그 판을 어떻게 버텨 냈는지가 지금의 너를 만들었어.' : '이 판이 오기 전에 미리 알아 두면 피해 갈 것도 있다.'} 나머지 고비가 몇 개 더 걸리고, 앞으로 어느 판에 뚫리고 어느 판에 조심해야 하는지 — 할매가 장부 뒷장에 다 적어 놨다.</p>`;
    return { h: '⑤ 할매 눈에 걸린 인생의 큰 고비 — 한 조각', body };
  }
  function comboHookBlock(ch) {
    const list = allCombos(ch);
    if (!list.length) return null;
    const top = list[0];
    const body = `<p class="fs-p">네 원국에서 제일 세게 부딪치는 기운 하나만 콕 집어 보자면 — <b>${esc(top.name)}</b>이여.</p>
      <p class="fs-p hit">${top.symptom}</p>
      <p class="fs-p"><b class="warn-t">⚠ ${top.warn}</b></p>
      <p class="fs-rx"><b>할매 한 줄 —</b> ${top.rx}</p>
      <p class="fs-p muted">이 판에서 부딪치는 조합이 몇 개 더 있는디, 그건 장부 뒷장에 하나하나 풀어 놨다.</p>`;
    return { h: '⑥ 기운이 부딪칠 때 — 제일 센 충돌 하나', body };
  }

  // 평생 팔자용 — 지나온 고비 / 앞으로 올 고비와 뚫리는 판
  function lifeCrisisBlocks(ch) {
    const lp = ch.lifePhases; if (!lp) return { past: '', future: '' };
    let pastHtml = `<p class="muted">지금 만 ${lp.manAge}세. 그 나이를 기준으로 지나온 판과 앞으로 올 판을 갈라 놨다.</p>`;
    if (lp.past.length) {
      pastHtml += lp.past.map(ev => (ev.kind === 'break' ? renderBreakCard(ev, ch) : renderCrisisCard(ev, ch))).join('');
    } else {
      pastHtml += `<p>아직 크게 지나온 판이 없다. 어린 나이라 지나온 고비는 적은디, 앞으로가 더 중요하다 — 아래 장부를 똑똑히 봐 둬라.</p>`;
    }
    let futureHtml = '';
    if (lp.now) {
      if (lp.now.kind === 'break') futureHtml += `<p class="hit"><b>지금 서 있는 ${lp.now.band}(${lp.now.ageTxt}) ${gz(lp.now.gz)} 판이 벌써 뚫려 있다(${lp.now.score}점).</b> 이 판을 지나치면 같은 기회 다시 안 온다.</p>`;
      else futureHtml += `<p>지금 서 있는 판은 <b>${lp.now.band}(${lp.now.ageTxt}) ${gz(lp.now.gz)}</b> — ${lp.now.score}점, ${lp.now.kind === 'crisis' ? '조심해야 할 판' : '다지는 판'}이여.</p>`;
    }
    if (lp.future.length) {
      futureHtml += lp.future.map(ev => renderCrisisCard(ev, ch)).join('');
    } else {
      futureHtml += `<p>앞으로 크게 꺾이는 판은 보이지 않는다 — 지금 판을 단단히 지키면 된다.</p>`;
    }
    if (lp.bestFuture) futureHtml += `<p class="sec-title" style="margin-top:16px">평생 가장 크게 뚫리는 판</p>` + renderBreakCard(lp.bestFuture, ch);
    else if (lp.bestPast) futureHtml += `<p class="sec-title" style="margin-top:16px">평생 가장 크게 뚫렸던 판</p>` + renderBreakCard(lp.bestPast, ch);
    return { past: pastHtml, future: futureHtml };
  }

  // 궁합 — 두 사람이 각자 안고 있는 충돌 + 둘 사이에 터지는 것
  function matchClashBlock(cha, chb, rel, na, nb) {
    const domain = rel === 'love' ? 'love' : rel === 'partner' ? 'biz' : 'people';
    const pickTop = (ch) => {
      const list = allCombos(ch);
      const f = list.filter(c => c.domains.includes(domain));
      return (f.length ? f : list)[0] || null;
    };
    const aTop = pickTop(cha), bTop = pickTop(chb);
    let html = `<p>두 사람이 각자 안고 있는 부딪침을 마주 보면 —</p><div class="clash-list">`;
    [[na, aTop], [nb, bTop]].forEach(([who, c]) => {
      if (!c) return;
      html += `<article class="clash-card"><div class="clash-head"><span class="clash-no">${esc(who.slice(0, 1))}</span><h4>${esc(who)} — ${esc(c.name)}</h4></div>
        <p class="clash-p"><span class="clash-lab bad">현실 증상</span>${c.symptom}</p>
        <p class="clash-p"><span class="clash-lab bad">뼈 때리는 경고</span>${c.warn}</p>
        <p class="clash-rx"><b>할매 한 줄 —</b> ${c.rx}</p></article>`;
    });
    html += `</div>`;
    const A = cha.saju, B = chb.saju;
    const relAB = SD.branchRelBetween(A.d.b, B.d.b);
    const sa = cha.shinsalClass.sal.map(x => x.name), sb = chb.shinsalClass.sal.map(x => x.name);
    const pairBits = [];
    if (relAB.includes('충')) pairBits.push('일지가 충(沖)이다 — 생활 리듬과 감정 표현이 정반대라 붙어 있으면 부딪힌다. 각자 시간을 둬라.');
    const strongSal = ['양인살', '백호대살', '괴강살'];
    if (sa.some(x => strongSal.includes(x)) && sb.some(x => strongSal.includes(x))) pairBits.push('두 사람 다 칼을 품었다 — 부딪치면 둘 다 안 물러선다. 한 사람이 나가서 바람 쐬고 오는 규칙을 정해라.');
    const talkA = (cha.prof.detail['상관'] >= 1) || cha.prof.counts.식상 >= 2;
    const talkB = (chb.prof.detail['상관'] >= 1) || chb.prof.counts.식상 >= 2;
    if (talkA && talkB) pairBits.push('둘 다 입이 세다 — “옳다고 말하는 사람이 진다”로 규칙을 정해라.');
    if (pairBits.length) html += `<p class="hit">${pairBits.join(' ')}</p>`;
    else html += `<p class="muted">둘 사이를 정면으로 가르는 충돌은 크지 않다 — 각자 안고 있는 부딪침만 서로 알아 주면 된다.</p>`;
    return html;
  }

  function forceCard(ch) {
    const cls = ch.shinsalClass;
    const chip = (x, k) => `<span class="seal-chip ${k}"><b>${x.name}</b><i>${x.where.join('·')}</i></span>`;
    const guiinHtml = cls.guiin.length ? cls.guiin.slice(0, 4).map(x => chip(x, 'good')).join('') : '<span class="fc-none">기둥에 안 보인다</span>';
    const salHtml = cls.sal.length ? cls.sal.slice(0, 4).map(x => chip(x, 'bad')).join('') : '<span class="fc-none">기둥에 안 보인다</span>';
    return `<div class="force-card">
      <div class="force-kicker">할매가 첫눈에 본 기운 · 先天 氣運 鑑別</div>
      <div class="force-pillars">${fullGz(ch)}</div>
      <div class="force-cols">
        <div class="force-col good"><div class="fc-head"><span>돕는 귀인</span><em>貴人</em></div><div class="fc-chips">${guiinHtml}</div></div>
        <div class="force-col bad"><div class="fc-head"><span>흔드는 살</span><em>煞</em></div><div class="fc-chips">${salHtml}</div></div>
      </div>
    </div>`;
  }

  // 「할매의 첫눈 진단」(무료) 최종본 — 기운 감별 + 4단 후크
  function firstSight(ch) {
    const body = firstSightBody(ch);
    const cls = ch.shinsalClass;
    const sal = cls.sal, guiin = cls.guiin;
    const topSal = sal[0], secSal = sal[1];
    const topGui = guiin[0], secGui = guiin[1];
    const parts = [];
    parts.push(`<p class="fs-open">“어허…. 기둥을 펴 놓자마자 눈에 확 걸리는 것이 있네. 이 팔자는 그냥 태어난 팔자가 아니여.”</p>`);
    parts.push(forceCard(ch));
    if (topSal) {
      const st = SAL_STORY[topSal.name] || SAL_STORY['현침살'];
      parts.push(`<p>너 사주에 <b class="hl-bad">${topSal.name}</b>이 <b>${topSal.where.join('·')}</b>에 서려 있네. ${st.grandma}</p>`);
      parts.push(`<p class="fs-p hit">${topSal.name === '공망' ? `그 자리 — <b>${topSal.where.join('·')}</b> — 에 기대한 만큼은 꼭 안 온다. ` + st.body : st.body}</p>`);
      parts.push(`<p class="fs-p">${st.sense}</p>`);
      if (secSal) {
        const st2 = SAL_STORY[secSal.name] || SAL_STORY['현침살'];
        parts.push(`<p>거기에 <b class="hl-bad">${secSal.name}</b>까지 겹쳐 있으니 — ${st2.grandma} ${st2.sense}</p>`);
      }
    } else {
      parts.push(`<p>네 기둥엔 사람을 베는 <b>살(煞)</b>은 안 보인다. 살이 없는 사주는 조용한 대신 판을 흔들 힘도 약하다. 그래서 남들은 너를 “착하다”고만 하고, 정작 네가 얼마나 참았는지는 아무도 모른다.</p>`);
    }
    parts.push(`<p class="fs-turn">허나 —</p>`);
    if (topGui) {
      const gs = GUIIN_STORY[topGui.name];
      parts.push(`<p>${gs.grandma} 그게 <b>${topGui.where.join('·')}</b>에 붙어 있어. ${gs.body}</p>`);
      if (secGui) parts.push(`<p>거기다 <b class="hl-good">${secGui.name}</b>까지 붙어 있으니, ${GUIIN_STORY[secGui.name].short}</p>`);
      if (topSal) parts.push(`<p class="fs-p">그 살이 너를 끝까지 끌고 가지 못하는 이유가 바로 이 <b>${topGui.name}</b>이여. 살이 흔들릴 때마다 귀인이 슬쩍 손을 잡아 줬을 것이다. 그래서 넌 늘 “참 이상하게도 살아졌다”는 소리를 입에 달고 산다.</p>`);
    } else {
      parts.push(`<p>네 기둥엔 돕는 귀인이 안 보인다. <b>귀인 없이 혼자 버틴 사주</b>여. 그래서 남한테 기대질 못하고 부탁 한 번 제대로 못 해 봤다. 살이 흔들릴 때마다 잡아 줄 사람도 없어서, 네가 제 살을 제 손으로 눌러 왔을 것이다.</p>`);
    }
    parts.push(`<p class="fs-hook">이 살과 귀인이 <b>어느 해에 깨어나고 어느 달에 네 자리를 치는지</b> — 할매가 장부에 다 적어 놨다. 아래부터 천천히 읽어 봐라.</p>`);
    const forceBlock = { h: '할매가 첫눈에 본 기운 — 귀인과 살', body: parts.join(''), raw: true };
    return { ...body, blocks: [forceBlock].concat(body.blocks) };
  }

  // ---------- 십성 위치 찾기 ----------
  function tenPlaces(ch, groupName) {
    const s = ch.saju, ds = s.d.s;
    const out = [];
    const puts = [['년간', SD.getTenGod(ds, s.y.s), SD.STEM_EL[s.y.s]], ['년지', SD.getTenGod(ds, BRANCH_MAIN_STEM[s.y.b]), SD.BRANCH_EL[s.y.b]],
      ['월간', SD.getTenGod(ds, s.m.s), SD.STEM_EL[s.m.s]], ['월지', SD.getTenGod(ds, BRANCH_MAIN_STEM[s.m.b]), SD.BRANCH_EL[s.m.b]],
      ['일지', SD.getTenGod(ds, BRANCH_MAIN_STEM[s.d.b]), SD.BRANCH_EL[s.d.b]]];
    if (s.h) { puts.push(['시간', SD.getTenGod(ds, s.h.s), SD.STEM_EL[s.h.s]]); puts.push(['시지', SD.getTenGod(ds, BRANCH_MAIN_STEM[s.h.b]), SD.BRANCH_EL[s.h.b]]); }
    puts.forEach(([lab, ten, el]) => { if (TEN_GROUP[ten] === groupName) out.push({ lab, ten, el }); });
    return out;
  }
  function placesStr(arr) { return arr.length ? arr.map(x => `${x.lab}(${x.ten})`).join('·') : '없음'; }

  // ============================================================
  // 3. 올해 들어오는 복 (2026 병오 · 2027 정미)
  // ============================================================
  const TOJEONG_SANG_TXT = {
    1: '새 판을 여는 시작의 기운 — 문을 여는 해다. 뭐가 새로 시작되면 겁내지 말고 열어라. 다만 문만 열고 안에 안 들어가면 소용없다.',
    2: '주변과 발을 맞추며 키우는 기운 — 혼자 뛰면 남 떨어뜨린다. 주변과 보폭을 맞춰야 복이 따라온다.',
    3: '재주와 활동으로 알리는 기운 — 재주가 밖으로 드러나는 해다. 숨겨 두면 아무도 모른다. 말과 행동이 곧 간판이다.',
    4: '기반을 단단히 다지는 기운 — 터를 다지는 해다. 눈앞의 잔돈보다 아래를 단단히 해야 나중에 안 무너진다.',
    5: '명예와 책임이 높아지는 기운 — 자리가 올라간다. 같이 무거워진다. 겉만 번지르르하면 그대로 떨어진다.',
    6: '변동 속에서 실속을 가리는 기운 — 판이 흔들린다. 흔들릴 때 무엇을 남길지 미리 정해라.',
    7: '내실을 채우다 귀인을 만나는 기운 — 안을 채우는 해다. 욕심을 비우면 귀인이 들어온다.',
    8: '막혔던 매듭이 풀리며 거두는 기운 — 매듭이 풀린다. 벌여 놓은 것을 거둬라. 새로 벌이면 다시 엉킨다.'
  };
  const TOJEONG_JUNG_TXT = {
    1: '상반기엔 다듬고 하반기에 크게 펴는 흐름 — 초반에 조급해하면 답 없다. 뒤로 갈수록 풀린다.',
    2: '꾸준한 성실함이 뜻밖의 복으로 돌아오는 흐름 — 묵묵히 한 자리 지키는 놈이 웃는다.',
    3: '이동·변화 속에서 새로운 길을 잡는 흐름 — 가만히 있으면 병난다. 움직이고 바꿔라. 그 안에 길이 있다.',
    4: '귀인의 조력으로 이름이 알려지는 흐름 — 혼자 안 된다. 윗사람·도움 될 사람 손을 잡아라.',
    5: '신중하게 가려 받으면 재물이 쌓이는 흐름 — 분별해서 받으면 쌓이고, 고개 숙여 다 받으면 빼앗긴다.',
    6: '오래 준비한 일이 결실로 이어지는 흐름 — 농사는 때가 있다. 뿌린 거 추수할 때가 왔으니 조급한 새 욕심이 화다.'
  };
  const TOJEONG_HA_TXT = {
    1: '서두르지 말고 서류·약속을 챙길수록 길하다 — 종이는 다 이겨 놓고, 몸은 보약 한 첩 챙기고, 입은 조심해라.',
    2: '중반 이후 인연과 재물 소식이 뚜렷하게 열린다 — 초조해하지 마라. 때가 오면 한꺼번에 온다.',
    3: '작은 물줄기가 모여 바다를 이루듯 끝내 성취를 본다 — 한 번에 안 되면 두 번, 두 번 안 되면 세 번. 포기만 안 하면 너가 이긴다.'
  };

  function seunBlockText(ch, y, label) {
    const s = ch.saju, ds = s.d.s, ys = ch.yongsin;
    const parts = [];
    parts.push(`<p><b>${label} ${gz(y)}년</b> — 하늘에 <b>${y.tenS}</b>, 땅에 <b>${y.tenB}</b>가 들어오는 해다. ${y.tenS === '정관' || y.tenS === '편관' ? '책임과 압박이 무겁게 올라오니, 버티면 자리가 오른다.' : y.tenS === '정재' || y.tenS === '편재' ? '돈이 직접 움직이는 해다. 들어오는 돈도 있지만 나가는 돈이 더 무섭다.' : y.tenS === '식신' || y.tenS === '상관' ? '재주와 입이 나서는 해다. 말을 조심하면 이름이 오르고, 지르면 흉이 된다.' : y.tenS === '편인' || y.tenS === '정인' ? '배움·문서·집의 기운이 들어온다. 자격을 따거나 자리를 다지기 좋다.' : '사람이 끼어드는 해다. 내 편도 되고 도둑도 된다 — 보증·동업·빌려주기 금지.'}</p>`);
    // 관계
    const relParts = [];
    if (y.hits.chung.length) relParts.push(`<b>${y.hits.chung.join('·')} 충(沖)</b> — 흔들림과 이동, 관계 재편`);
    if (y.hits.hyung.length) relParts.push(`<b>${y.hits.hyung.join('·')} 형(刑)</b> — 가까운 사람과의 마찰, 건강·서류`);
    if (y.hits.hae.length) relParts.push(`<b>${y.hits.hae.join('·')} 해(害)</b> — 서운함·오해`);
    if (y.hits.pa.length) relParts.push(`<b>${y.hits.pa.join('·')} 파(破)</b> — 막판 변수`);
    if (y.hits.yuk.length) relParts.push(`<b>${y.hits.yuk.join('·')} 육합(六合)</b> — 사람이 붙고 판이 커짐`);
    if (y.hits.banhap.length) relParts.push(`<b>${y.hits.banhap.join('·')} 반합</b> — 같은 방향의 인연`);
    if (y.isGuiin) relParts.push('<b>천을귀인(天乙貴人)</b> — 막힐 때 누가 손을 내민다');
    if (y.gongmangHit) relParts.push('<b>공망(空亡)</b> — 기대한 수익·회수는 반만 온다');
    if (relParts.length) parts.push(`<p>내 원국과는 ${relParts.join(' · ')}.</p>`);
    else parts.push('<p>내 원국과 크게 부딪치거나 묶이는 자리는 없다 — 무난하게 흐르는 해다.</p>');
    // 점수·삼재·아홉수
    const notes = [];
    notes.push(`<b>${y.score}점</b> — ${y.score >= 70 ? '잡아야 할 해' : y.score >= 58 ? '나쁘지 않은 해' : y.score >= 45 ? '조심하며 갈 해' : '꾹 참아야 하는 해'}.`);
    if (y.samjae) notes.push(`<b>${y.samjae.phase}</b> — 3년 삼재 중 ${['첫 해(들삼재)', '둘째 해(눌삼재)', '마지막 해(날삼재)'][y.samjae.index]}다. ${y.samjae.index === 0 ? '새로운 일을 크게 벌이지 마라.' : y.samjae.index === 1 ? '몸과 마음이 가장 눌리는 해다. 건강·서류를 챙겨라.' : '상반기 마무리만 잘하면 깔끔하게 빠져나간다.'}`);
    else notes.push('삼재는 아니다.');
    if (y.nine) notes.push(`<b>아홉수</b>(세는나이 ${y.age}세) — 마음이 흔들리고 환경이 바뀌기 쉬우니 큰 계약·이직은 두 번 점검해라.`);
    parts.push(`<p>${notes.join(' ')}</p>`);
    if (y.elS === ys.gi || y.elB === ys.gi) parts.push(`<p class="hit">이 해의 기운이 네 기신(${ys.gi})과 겹친다 — 몸이 먼저 부치고 마음이 조급해진다. 큰 투자·차용은 금지.</p>`);
    else if (y.elS === ys.yong || y.elB === ys.yong) parts.push(`<p class="hit">이 해의 기운이 네 용신(${ys.yong})과 맞는다 — 기회가 들어오면 잡아라.</p>`);
    return parts.join('');
  }

  function year(ch) {
    const s = ch.saju, ds = s.d.s, tg = ch.tojeong;
    const y26 = ch.seun[2026], y27 = ch.seun[2027];
    const ws27 = R_worst(ch);
    const lead = `2026 병오년 <b>${y26.score}점</b> · 2027 정미년 <b>${y27.score}점</b> — ${y27.score >= 62 ? '내년이 잡아야 할 해여.' : y27.score >= 48 ? '내년은 다지는 해여.' : '내년은 꾹 참아야 하는 해여.'}`;

    // ① 2026
    const b1 = seunBlockText(ch, y26, '지금') + `<p class="muted">올해가 지나가기 전에 정리해 둘 것 — ${y26.hits.chung.length ? '흔들린 사람·거처·계약을 매듭지어라.' : y26.score >= 58 ? '벌인 판의 수익을 확정해 둬라.' : '새로 벌이지 말고 기존 판만 지켜라.'}</p>`;
    // ② 2027
    const b2 = seunBlockText(ch, y27, '내년') + `<p class="muted">가장 조심할 달 — <b>${ws27.label}</b> (${ws27.hit}).</p>`;
    // ③ 토정비결
    const b3 = `<p>2027 정미년 토정비결은 <b>${tg.code}괘</b>(상 ${tg.sang}·중 ${tg.jung}·하 ${tg.ha}), 세는나이 ${tg.age}세 기준이다.</p>
      <ul><li><b>상괘 —</b> ${TOJEONG_SANG_TXT[tg.sang]}</li><li><b>중괘 —</b> ${TOJEONG_JUNG_TXT[tg.jung]}</li><li><b>하괘 —</b> ${TOJEONG_HA_TXT[tg.ha]}</li></ul>
      <p class="hit">한 줄로 — ${TOJEONG_ONE[tg.sang]}</p>`;

    // ── 프리미엄: 2027 월별 흐름
    const months = SD.getYearMonths(2027).filter(mo => !mo.isLeap);
    let mc = '';
    const monthList = months.map(mo => {
      const mb = (2 + mo.m - 1) % 12, ms = (8 + mo.m - 1) % 10;
      const ten = SD.getTenGod(ds, BRANCH_MAIN_STEM[mb]);
      const grp = TEN_GROUP[ten];
      let sc = 0; const tags = [];
      if (grp === '재성' || grp === '식상') sc += 2;
      if (grp === '관성' && grp) sc += 1;
      [['년지', s.y.b], ['월지', s.m.b], ['일지', s.d.b]].concat(s.h ? [['시지', s.h.b]] : []).forEach(([lab, br]) => {
        const rel = SD.branchRelBetween(mb, br);
        if (rel.includes('충')) { sc -= 3; tags.push(lab + ' 충'); }
        if (rel.includes('형')) { sc -= 2; tags.push(lab + ' 형'); }
        if (rel.includes('파')) { sc -= 1; tags.push(lab + ' 파'); }
        if (rel.includes('해')) { sc -= 1; tags.push(lab + ' 해'); }
        if (rel.includes('육합')) { sc += 2; tags.push(lab + ' 육합'); }
        if (rel.includes('반합')) { sc += 1; }
      });
      const mlEl = SD.BRANCH_EL[mb];
      if (mlEl === ch.yongsin.yong) sc += 2; else if (mlEl === ch.yongsin.gi) sc -= 2;
      if (['정재', '편재', '식신', '정관'].includes(ten)) sc += 1;
      const kind = sc >= 4 ? 'good' : sc <= -2 ? 'caution' : 'mid';
      const label = kind === 'good' ? '잡을 달' : kind === 'caution' ? '조심할 달' : '평달';
      const msg = kind === 'good' ? `${ten} 기운이 들어와 계약·매출·좋은 소식이 붙기 좋은 달이다. ${grp === '재성' ? '목돈이 움직인다 — 들어온 돈을 묶어 둬라.' : grp === '식상' ? '재주를 팔아 돈으로 바꾸는 달이다.' : '위에서 시키는 일이 늘지만 자리가 올라간다.'}`
        : kind === 'caution' ? `${tags.length ? tags.join('·') + ' — ' : ''}${ten} 기운이 ${mlEl === ch.yongsin.gi ? '네 기신이라 ' : ''}일이 꼬이기 쉽다. 큰 지출·계약·말다툼은 한 달 미뤄라.`
        : `${ten} 기운의 평범한 달이다. 무리하지 말고 하던 일만 다져라.`;
      return { mo, ten, mb, kind, label, msg, tags, sc };
    });
    mc += '<div class="daemonth-list">';
    monthList.forEach(x => {
      const st = monthStartSolar(2027, x.mo.m);
      mc += `<div class="month-card ${x.kind}"><div class="mc-top"><b>음력 ${x.mo.m}월</b><span>양력 ${st}~</span><em>${x.label}</em></div><div class="mc-ten">${x.ten}${x.tags.length ? ' · ' + x.tags.join('·') : ''}</div><div class="mc-msg">${x.msg}</div></div>`;
    });
    mc += '</div>';
    const goods = monthList.filter(x => x.kind === 'good'), bads = monthList.filter(x => x.kind === 'caution');
    const mSum = `<p><b>잡아야 할 달:</b> ${goods.length ? goods.map(x => `음력 ${x.mo.m}월(${monthStartSolar(2027, x.mo.m)}~)`).join(', ') : '뚜렷한 좋은 달이 없다 — 평달을 다지듯 써라.'}</p><p><b>조심할 달:</b> ${bads.length ? bads.map(x => `음력 ${x.mo.m}월(${monthStartSolar(2027, x.mo.m)}~)`).join(', ') : '크게 꺾이는 달은 없다.'}</p>` + mc;

    // ── 프리미엄: 처방
    const b5 = `<ol class="dontlist">
      <li><b>${y27.score >= 62 ? '내년에 크게 걸어라' : y27.score >= 48 ? '내년엔 기존 판을 단단히' : '내년엔 방어만 해라'}</b> — 2027년은 ${y27.score}점. ${y27.score >= 62 ? '새 계약·점포·상품을 내년에 맞춰라.' : y27.score >= 48 ? '새로 벌이기보다 단골·단짝을 묶어라.' : '큰 지출·차용·투자 금지. 몸과 기존 판만 지켜라.'}</li>
      <li><b>${ws27.label}</b> — 이 달에 ${ws27.hit}가 걸린다. 그 달엔 큰 결정을 하지 마라.</li>
      <li><b>${ch.yongsin.yong} 기운을 곁에 둬라</b> — ${LUCKY_COLOR[ch.yongsin.yong]}, ${LUCKY_DIR[ch.yongsin.yong]} 쪽, 숫자 ${LUCKY_NUM[ch.yongsin.yong]}.</li>
      <li><b>말을 아껴라</b> — 2027년에 제일 먼저 너를 베는 건 남이 아니라 네 입이다.</li>
    </ol>`;

    const summary = `[청양 강수덕 · 올해 들어오는 복] 2026 ${y26.score}점 · 2027 ${y27.score}점 · 토정비결 ${tg.code}괘 · 조심할 달 ${ws27.label}`;
    return {
      no: 3, seal: '三', id: 'year', title: '올해 들어오는 복', sub: `2026 병오 ${y26.score}점 · 2027 정미 ${y27.score}점 · 토정비결 ${tg.code}괘`, teaser: `2027 정미년 ${y27.score}점 · 토정비결 ${tg.code}괘 — ${y27.score >= 62 ? '잡아야 할 해' : y27.score >= 48 ? '다지는 해' : '참아야 할 해'}`, lead, premiumKey: 'year',
      blocks: [
        { h: '① 2026 병오년 — 지금 이 전환기', body: b1 },
        { h: '② 2027 정미년 — 들어오는 복', body: b2 },
        { h: '③ 2027 토정비결 — ' + tg.code + '괘', body: b3 },
        { h: '④ 2027 월별 흐름 — 조심할 달·잡을 달', body: mSum, premium: true },
        { h: '⑤ 2026~2027 처방 — 무엇을 잡고 무엇을 놓나', body: b5, premium: true }
      ],
      rx: y27.score >= 62 ? '내년이 잡아야 할 해다. 그 전에 몸과 말을 다져라.' : y27.score >= 48 ? '내년은 다지는 해다. 무리하지 말고 단골을 묶어라.' : '내년은 꾹 참아야 하는 해다. 지키는 것만으로 이긴다.',
      summary
    };
  }
  const TOJEONG_ONE = {
    1: '문을 열었으면 들어가라.', 2: '혼자 뛰지 말고 보폭을 맞춰라.', 3: '재주를 숨기면 아무도 모른다.', 4: '아래를 단단히 해라.',
    5: '자리가 올라가면 무거워진다 — 견뎌라.', 6: '흔들릴 때 무엇을 남길지 정해라.', 7: '욕심을 비우면 귀인이 온다.', 8: '벌인 걸 거둬라. 새로 벌이면 엉킨다.'
  };
  function R_worst(ch) { return worstMonth2027(ch); }

  // ============================================================
  // 4. 내 팔자에 돈복은 얼마나 있나
  // ============================================================
  function money(ch) {
    const s = ch.saju, ds = s.d.s, c = ch.prof.counts, prof = ch.prof, ys = ch.yongsin, m = ch.money, detail = prof.detail;
    const isF = s.gender === 'F';
    const mP = tenPlaces(ch, '재성'), sP = tenPlaces(ch, '식상'), bP = tenPlaces(ch, '비겁'), iN = tenPlaces(ch, '인성');
    const salNames = ch.shinsalClass.sal.map(x => x.name);
    const mrows = m.rows;
    const leakRow = mrows.filter(r => r.delta < 0).sort((a, b) => a.delta - b.delta)[0];

    let head;
    if (c.재성 === 0) head = '돈은 보이는데 원국에 통로가 없다';
    else if (c.재성 >= 2 && prof.strengthKey === '약') head = '돈은 굴러오는데 내 몸이 못 감당한다';
    else if (c.비겁 >= 3) head = '버는 재주와 새는 구멍이 같은 사람이다';
    else if (c.식상 >= 2 && c.재성 >= 1) head = '벌 줄 아는 손, 못 지키는 통장';
    else if (c.재성 >= 1) head = '꼬박꼬박 들어오는 복은 있다';
    else head = '운에서 들어오는 돈을 잡아야 하는 팔자';
    const lead = `돈그릇 <b>${m.score}점 · 등급 ${m.grade}</b> — ${head}`;

    // ① 돈그릇 점수
    const b1 = `${scoreMeter(m.score, m.grade)}<p>점수를 이렇게 매긴 이유를 다 까 놨다. 할매는 얼렁뚱땅 점수 안 준다.</p>${breakdown(mrows)}<p class="muted">${c.재성 === 0 ? '재성이 0이라 바닥에서 시작했다. 나머지 자리에서 돈을 벌 길을 찾아라.' : c.재성 >= 2 ? '재성이 여러 개라 돈이 보이는 눈은 확실하다. 문제는 그걸 지키느냐다.' : '재성이 하나뿐이라 돈의 통로가 좁다. 대신 그 통로를 깊게 파면 한 우물이 된다.'}</p>`;

    // ② 버는 재주
    let earn = '';
    if (c.재성 === 0) {
      earn = `<p>원국에 <b>재성 글자가 하나도 없다.</b> 돈이 안 생긴다는 소리가 아니다 — 돈이 <b>네 손안에 머무는 통로가 안 뚫려 있다</b>는 것이다. 재성은 운에서 들어온다. 그래서 너는 꼬박꼬박 들어오는 월급·전문직·문서(부동산·자격)로 묶어 두지 않으면, 돈이 언제 들어왔는지도 모르게 사라진다.</p>`;
      if (c.식상 >= 1) earn += `<p>다만 <b>식상(${c.식상}개)</b>이 있으니 재주 자체는 있다 — ${placesStr(sP)}. 그 재주를 파는 자리를 만들면 돈이 따라온다.</p>`;
    } else {
      earn += `<p><b>재성 ${c.재성}개</b>가 ${placesStr(mP)}에 앉아 있다. ${detail['편재'] >= 1 ? '편재가 있어 큰돈·흘러 들어오는 돈(거래·영업·중개·유통)에 강하고, ' : ''}${detail['정재'] >= 1 ? '정재가 있어 꼬박꼬박 들어오는 돈(월급·계약·적금)을 챙기는 손재주가 있다.' : ''}</p>`;
      if (c.식상 >= 1) earn += `<p><b>식상 ${c.식상}개</b>(${placesStr(sP)})가 재성으로 이어지는 통로다. 입·손·재주로 벌어서 그 돈이 재성 자리로 흘러간다. ${TEN_GROUP[detail['상관'] >= detail['식신'] ? '상관' : '식신'] === '식상' ? (detail['상관'] >= 1 ? '상관이 세면 말이 돈이 될 때도 있고 흉이 될 때도 있다.' : '식신이 있어 꾸준히 나오는 재주 하나가 너를 먹여 살린다.') : ''}</p>`;
      else earn += `<p>식상이 없어 재주로 뱉어내는 통로가 좁다. 그래서 직접 버니 몸이 먼저 고달프다.</p>`;
      if (c.관성 >= 1) earn += `<p>관성(${c.관성}개)이 있어 좋은 자리·직책에서 명예와 함께 돈이 따른다. 다만 윗사람과 부딪치면 그 자리에서 돈도 같이 끊긴다.</p>`;
      if (salNames.includes('역마살')) earn += `<p><b>역마살</b>이 있어 한곳에 매여 있으면 돈이 안 붙는다. 옮기고 실어 나르고 온라인으로 잇는 일이 네 돈줄이다.</p>`;
      if (salNames.includes('도화살') || salNames.includes('홍염살')) earn += `<p><b>도화·홍염</b>이 있어 사람 앞에서 돈이 붙는다 — 대면 영업·뷰티·방송·콘텐츠가 유리하다.</p>`;
      if (ys.yong === ys.wealthEl) earn += `<p>게다가 <b>재성이 네 용신</b>이다. 돈 기운이 내 편에 서는 판이니, 돈 냄새가 나면 겁내지 말고 손을 뻗어라.</p>`;
      if (ys.gi === ys.wealthEl) earn += `<p class="hit">허나 <b>재성이 네 기신</b>이다. 돈이 들어올수록 몸이 먼저 상한다 — 돈보다 몸을 챙겨야 돈도 남는다.</p>`;
    }

    // ③ 새는 구멍
    const leaks = [];
    if (c.비겁 >= 2) leaks.push(`<b>사람에게 샌다.</b> 비겁이 ${c.비겁}개(${placesStr(bP)})라 동업·보증·빌려주기, “내가 쏜다” 하는 셈이 통장을 먼저 물고 간다.${c.비겁 >= 3 ? ' 특히 겁재가 들어온 해는 사람이 먼저 손을 내민다.' : ''}`);
    if (c.식상 >= 3) leaks.push('<b>흥이 오르면 지갑이 먼저 열린다.</b> 쇼핑·과시·취미·모임에서 새는 돈이 생각보다 크다.');
    if (c.인성 >= 2) leaks.push('<b>생각만 하고 못 시작한다.</b> 정보·강의·장비를 사 모으다가 판이 지나간다.');
    if (c.재성 >= 3 && prof.strengthKey === '약') leaks.push('<b>돈에 눌린다.</b> 할부·빚·무리한 투자 — 들어온 돈보다 나갈 돈이 먼저 보인다.');
    if (ch.gongmang.hits.includes('일지') || ch.gongmang.hits.includes('시지')) leaks.push(`<b>모은 돈이 허로 샌다.</b> ${ch.gongmang.hits.join('·')} 공망 — 기대한 수익·회수는 반만 온다고 봐라.`);
    if (ch.rels.some(r => r.type === '충' && (r.pairLabel.includes('월지') || r.pairLabel.includes('일지')))) leaks.push('<b>예상치 못한 지출.</b> 충이 월지·일지에 걸려 이사·병원·가족 일로 한꺼번에 돈이 나간다.');
    if (c.관성 === 0) leaks.push('<b>장부가 없다.</b> 관성 0 — 규율·기록 없이 손가는 대로 쓴다.');
    if (!leaks.length) leaks.push('<b>딱히 큰 구멍은 없다.</b> 다만 새는 구멍이 없는 사주는 들어오는 구멍도 좁다 — 한 우물을 깊게 파야 한다.');
    let leakHtml = `<ul>${leaks.slice(0, 4).map(x => `<li>${x}</li>`).join('')}</ul>`;
    if (c.재성 >= 1 && (c.비겁 >= 1 || leaks.some(l => l.includes('샌다')))) {
      leakHtml += `<p class="hit">그래서 할매가 하는 말이 있다 — “<b>돈복은 있는디 돈이 너한테 오래 머물지를 않는구먼. 돈한테도 정 붙일 시간을 좀 줘 봐.</b>”</p>`;
    } else if (leakRow) {
      leakHtml += `<p class="hit">한 줄로 접자면 — <b>${leakRow.why}</b>. 이 구멍 하나만 막아도 통장 잔고가 두 배가 된다.</p>`;
    }
    leakHtml += `<p class="muted">이 구멍이 <b>어느 해에 가장 크게 열리는지</b>, 그때 무엇으로 막아야 하는지는 장부 뒤쪽에 적어 뒀다.</p>`;

    // ── 프리미엄: 평생 돈의 흐름
    const yrs = ch.years.filter(y => y.year >= 2026 && y.year <= 2036);
    const scored = yrs.map(y => {
      let ms = 0;
      const parts = [];
      if (TEN_GROUP[y.tenS] === '재성') { ms += 10; parts.push(`하늘의 ${y.tenS}`); }
      if (TEN_GROUP[y.tenB] === '재성') { ms += 8; parts.push(`땅의 ${y.tenB}`); }
      if (TEN_GROUP[y.tenS] === '식상') { ms += 6; parts.push(`재주 ${y.tenS}`); }
      if (TEN_GROUP[y.tenB] === '식상') { ms += 4; parts.push(`땅의 ${y.tenB}`); }
      if (y.isGuiin) { ms += 6; parts.push('천을귀인'); }
      if (y.hits.chung.includes('일지')) { ms -= 6; parts.push('일지 충'); }
      if (y.gongmangHit) { ms -= 5; parts.push('공망'); }
      if (y.elS === ys.gi || y.elB === ys.gi) { ms -= 5; }
      return { ...y, ms, parts };
    });
    const goodYears = scored.slice().sort((a, b) => b.ms - a.ms).slice(0, 4);
    const badYears = scored.slice().sort((a, b) => a.ms - b.ms).slice(0, 3).filter(y => y.ms < 0);
    let flow = `<p><b>돈이 들어오는 해</b>부터 보자.</p><ul>`;
    goodYears.forEach((y, i) => {
      flow += `<li><b>${y.year}년 ${gz(y)}</b> — ${y.parts.length ? y.parts.join(' · ') : `${y.tenS}·${y.tenB}`} ${i === 0 ? '— <b>목돈이 가장 크게 움직이는 해</b>. 이 해에 벌어 놓은 씨앗이 다음 해에 열매가 된다.' : ''}</li>`;
    });
    flow += `</ul>`;
    if (badYears.length) {
      flow += `<p><b>조심할 해</b> —</p><ul>` + badYears.map(y => `<li><b>${y.year}년 ${gz(y)}</b> — ${y.parts.length ? y.parts.join(' · ') : '기운이 눌린다'} · ${y.tenS}·${y.tenB}. 큰 지출·보증·투기 금지.</li>`).join('') + `</ul>`;
    }
    const moneyDaeun = ch.daeunList.slice().sort((a, b) => b.score - a.score)[0];
    flow += `<p><b>평생 돈이 가장 크게 트이는 대운:</b> ${moneyDaeun.age}~${moneyDaeun.age + 9}세(${moneyDaeun.year}년 무렵) <b>${gz(moneyDaeun)}</b> (${moneyDaeun.tenS}/${moneyDaeun.tenB}, ${moneyDaeun.score}점) — ${daeunMoneyLine(moneyDaeun)}</p>`;

    // 프리미엄: 버는 방식과 업종
    const elBiz = { '목': '교육·콘텐츠·출판·섬유·화초·뷰티·헤어', '화': '뷰티·방송·영상·전자·식당·조명·예술·무대', '토': '부동산·중개·농산물·인테리어·도자·중고거래', '금': '금융·기계·철물·네일·반영구·치과·칼·정밀기기', '수': '유통·무역·온라인·택배·수산·세차·여행' };
    const bizText = `<p>네 <b>용신 ${ys.yong}</b> 기운이 붙는 일에서 돈이 잘 붙는다: <b>${elBiz[ys.yong]}</b>. 반대로 ${ys.gi} 기운이 강한 일(업종·분위기)은 오래 버티기 어렵다.</p>
      <p>${c.식상 >= 2 && c.재성 >= 1 ? '재주를 직접 팔아 매출로 바꾸는 <b>1인 사업·전문점·온라인 셀러</b>가 잘 맞는다. 남 밑에서 시키는 일만 하면 답답해서 못 견딘다.' : c.관성 >= 2 && c.인성 >= 1 ? '조직 안에서 자격과 신뢰로 자리 잡는 쪽이 돈이 안정적이다.' : '한 우물을 깊게 파는 전문 기술·자격이 돈을 지킨다.'} ${c.비겁 >= 3 ? '다만 <b>동업은 절대 금지</b> — 지분·수익 배분은 문서로 반드시 못 박고, 돈 거래는 손으로 하지 말고 계좌로만 해라.' : ''}</p>`;
    const dontText = `<ol class="dontlist"><li><b>${c.비겁 >= 2 ? '보증·동업·빌려주기 금지' : '사업 동전은 손으로 만지지 마라'}</b> — ${c.비겁 >= 2 ? '비겁이 있어 사람이 먼저 돈을 가져간다.' : '길게 보고 내 손으로 써라.'}</li><li><b>${ch.gongmang.hits.length ? '기대한 수익·회수는 반만' : '투기·도박·남의 말만 듣고 뛰어들기 금지'}</b> — ${ch.gongmang.hits.length ? '공망이 걸려 기대한 만큼은 꼭 안 온다.' : '네 팔자엔 한 방보다 꾸준함이 복이다.'}</li><li><b>${c.재성 === 0 ? '현금으로 들고 다니지 마라' : '손에 들어온 돈은 24시간 안에 묶어라'}</b> — ${c.재성 === 0 ? '형체가 남는 것(부동산·적금·자격)으로 바꿔야 남는다.' : '그냥 두면 새는 구멍으로 빠져나간다.'}</li></ol>`;
    const rx = c.비겁 >= 3 ? '돈은 사람을 거쳐 나간다. 사람을 끊지 말고, 거래만 문서로 해라.' : c.재성 === 0 ? '벌면 24시간 안에 형태가 남는 것으로 바꿔라.' : '돈이 들어오면 시키지 말고 쪼개라 — 쓸 돈·묶을 돈·잃어도 될 돈.';

    const clash = clashBlockFor(ch, 'money', 2);
    const clashHtml = `<p>네 돈 패턴을 흔드는 부딪침을 골라 봤다 — 증상·경고·처방을 한눈에 보게 적어 놨다.</p>` + clash.html;
    const summary = `[청양 강수덕 · 돈복] ${fullGz(ch)} · 돈그릇 ${m.score}점(등급 ${m.grade}) · ${head}`;
    return {
      no: 4, seal: '四', id: 'money', title: '내 팔자에 돈복은 얼마나 있나', sub: `돈그릇 ${m.score}점 · 등급 ${m.grade}`, teaser: `${m.score}점(등급 ${m.grade}) — ${head}`, lead, premiumKey: 'money',
      blocks: [
        { h: '① 돈그릇 — 몇 점인고 하니', body: b1 },
        { h: '② 버는 재주 — 돈이 들어오는 통로', body: earn },
        { h: '③ 새는 구멍 — 어디로 빠져나가나', body: leakHtml },
        { h: '④ 기운이 부딪칠 때 — 돈이 새는 충돌 조합', body: clashHtml, premium: true },
        { h: '⑤ 평생 돈의 흐름 — 목돈이 들어오는 해', body: flow, premium: true },
        { h: '⑥ 네가 돈을 버는 방식과 업종', body: bizText, premium: true },
        { h: '⑦ 재물 3계명 — 이건 하지 마라', body: dontText, premium: true }
      ],
      rx, summary
    };
  }
  function daeunMoneyLine(du) {
    const t = [du.tenS, du.tenB];
    if (t.some(x => x === '정재' || x === '편재')) return '재물 기운이 직접 들어와 들어오는 돈의 단위가 커진다. 들어온 돈을 자산으로 묶어 두는 게 핵심.';
    if (t.some(x => x === '식신' || x === '상관')) return '재주·표현이 돈으로 흐른다.';
    return '재물보다 내 역량을 다지는 쪽으로 써라.';
  }

  // ============================================================
  // 5. 내 인연은 어디에 있나
  // ============================================================
  const STAR_DESC = {
    '정관': '바른 사람 — 책임감 있고 자리 있는 사람. 다소 무겁고 잔소리가 있다.',
    '편관': '매운 사람 — 카리스마 있고 밀어붙이는 사람. 기가 세고 화가 있다.',
    '정재': '알뜰한 사람 — 셈이 밝고 살림을 챙기는 사람.',
    '편재': '화려한 사람 — 인기 많고 씀씀이가 큰 사람.'
  };
  const SEAT_DESC = {
    '비견': '친구 같은 인연이 앉는다. 둘 다 자존심이 세서 누가 먼저 굽히질 못한다. 같이 있으면 편한데, 결정 하나에 서로가 먼저 지는다.',
    '겁재': '친구인데 어느 순간 내 사람을 뺏어 가는 자리다. 서로를 너무 잘 알아서 조금만 선 넘으면 삐진다.',
    '식신': '내가 챙겨 주고 밥 해 주고 표현하는 인연이다. 다만 주는 만큼 못 받으면 서운함이 곪는다.',
    '상관': '내가 챙겨 주는데 입이 먼저 나간다. 옳은 말도 상대에겐 칼이 된다. 상대가 속이 좁으면 오래 못 간다.',
    '편재': '현실적인 인연이다. 정보다 셈이 먼저 나와서 서운해할 수 있지만, 살림은 확실히 챙긴다.',
    '정재': '현실적이고 알뜰한 인연이다. 로맨스보다 생활이 먼저고, 표현을 안 해서 마음이 식지 않게 조심해야 한다.',
    '편관': '듬직하고 기준이 분명한 인연이 붙는다. 나를 누르려 들면 숨이 막히고, 다시 내가 그 사람을 누른다.',
    '정관': '바르고 책임감 있는 인연이다. 다만 체면과 규칙이 세서 내가 숨 쉴 틈을 자주 빼앗긴다.',
    '편인': '나를 감싸 주는 인연이다. 그 보호가 지나치면 사람이 무거워져 떠나고 싶어진다.',
    '정인': '어머니처럼 감싸 주는 인연이다. 너무 기대면 내 힘을 잃는다.'
  };

  function love(ch) {
    const s = ch.saju, ds = s.d.s, prof = ch.prof, c = prof.counts, detail = prof.detail;
    const isF = s.gender === 'F';
    const L = ch.love;
    const starGroup = isF ? '관성' : '재성';
    const starPlaces = tenPlaces(ch, starGroup);
    const dB = SD.getTenGod(ds, BRANCH_MAIN_STEM[s.d.b]);
    const guin = ch.shinsalClass.guiin.map(x => x.name), sal = ch.shinsalClass.sal.map(x => x.name);
    const dShinsal = ch.shinsal.filter(x => x.where.some(w => w === '일주' || w === '일간')).map(x => x.name);
    const isHon = isF ? (detail['편관'] >= 1 && detail['정관'] >= 1) : (detail['편재'] >= 1 && detail['정재'] >= 1);
    const dRel = ch.rels.filter(r => r.pairLabel.includes('일지'));

    let head;
    if (isHon) head = isF ? '남자 별이 둘이다 — 고르는 눈이 먼저 헛돈다' : '여자 별이 둘이다 — 마음이 먼저 흔들린다';
    else if (L.star === 0) head = isF ? '남자 별이 원국에 없다' : '여자 별이 원국에 없다';
    else if (ch.gongmang.hits.includes('일지')) head = '배우자 자리가 비어 있다';
    else if (dRel.some(r => r.type === '충')) head = '붙었다 떨어지는 인연';
    else if (dShinsal.includes('도화살') || dShinsal.includes('홍염살')) head = '사람은 끌리는데 오래 못 머문다';
    else head = '인연은 들어온다 — 오래 앉혀 두는 건 네 몫';
    const lead = `인연운 <b>${L.score}점</b> — ${head}`;

    // ① 인연의 별
    let st = '';
    if (L.star === 0) {
      st = `<p>네 원국엔 <b>${isF ? '관성(남자 별)' : '재성(여자 별)'} 글자가 하나도 없다.</b> ${isF ? '남자가 없어서가 아니라, 네가 혼자 다 해결하며 살아서 남자가 들어올 틈이 없다는 것이여.' : '여자가 없어서가 아니라, 눈에 차는 사람이 손에 안 잡히는 것이다.'} 이 별은 운에서 들어온다 — <b>들어오는 해</b>에 잡아야 한다.</p>`;
    } else {
      st = `<p><b>${isF ? '관성' : '재성'} ${L.star}개</b>가 ${placesStr(starPlaces)}에 앉아 있다.</p>`;
      if (detail['정관'] >= 1) st += `<p><b>정관</b> ${detail['정관']}개 — ${STAR_DESC['정관']}</p>`;
      if (detail['편관'] >= 1) st += `<p><b>편관</b> ${detail['편관']}개 — ${STAR_DESC['편관']}</p>`;
      if (detail['정재'] >= 1) st += `<p><b>정재</b> ${detail['정재']}개 — ${STAR_DESC['정재']}</p>`;
      if (detail['편재'] >= 1) st += `<p><b>편재</b> ${detail['편재']}개 — ${STAR_DESC['편재']}</p>`;
      if (isHon) st += `<p class="hit">${isF ? '정관과 편관이 둘 다 있다 — <b>관살 혼잡(官殺混雜)</b>. 착한 양반도, 매운 양반도 다 붙는다. 눈에 차는 양반은 속이 편치 않고, 속 편한 양반은 눈에 안 차서 서운하다. 이 딜레마가 너를 한 번에 흔들리게 만든다.' : '정재와 편재가 둘 다 있다 — <b>재성 혼잡</b>. 알뜰한 사람도 화려한 사람도 다 끌리는데, 정작 마음을 정하면 다른 쪽이 아쉬워진다.'}</p>`;
      if (starPlaces.some(p => p.lab === '일지')) st += `<p>이 별이 <b>배우자 자리(일지)</b>에 바로 앉아 있다 — 인연이 제 자리에서 붙는 판이다.</p>`;
      if (starPlaces.some(p => p.lab === '년지' || p.lab === '월지')) st += `<p>년지·월지에 있어 젊을 때·초반 인연이 세다.</p>`;
      if (starPlaces.some(p => p.lab === '시간' || p.lab === '시지')) st += `<p>시지에 있어 중늙은·늦은 인연이 붙는다.</p>`;
    }
    st += breakdown(L.rows);

    // ② 배우자 자리
    let seat = `<p><b>일지 ${BRANCHES_HAN[s.d.b]} — ${dB}</b>가 배우자 자리에 앉았다. ${SEAT_DESC[dB] || ''}</p>`;
    if (dRel.length) seat += `<p>${dRel.map(r => `일지에 <b>${r.type}</b>(${r.pairLabel})`).join(', ')} — ${dRel.map(r => relBlunt(r, ch)).join(' ')}</p>`;
    if (dShinsal.length) seat += `<p>일주에 붙은 살: <b>${dShinsal.join(' · ')}</b> — ${dShinsal.map(n => (SHINSAL_INFO[n] || {}).mean || '').filter(Boolean).join(' ')}</p>`;
    if (ch.gongmang.hits.includes('일지')) seat += `<p class="hit"><b>일지가 공망이다.</b> 사람은 들어오는데 정작 네 속을 채우는 양반은 잘 안 들어온다. 결혼해도 서로 돈·공간을 따로 두는 게 오히려 오래 간다.</p>`;
    seat += `<p class="muted">이 자리가 <b>어느 해에 합이 걸리고 어느 해에 충이 나는지</b> — 아래 장부에 나온다.</p>`;

    // ── 프리미엄: 끌리는 사람 · 붙는 사람
    let pull = '';
    if (isF) {
      pull += `<p>너는 ${detail['편관'] >= 1 ? '강한 남자 — 말 한마디에 판을 휘두르는 사람, 무섭지만 듬직한 사람에게 약하다.' : detail['정관'] >= 1 ? '자리 있고 점잖은 사람에게 약하다. 화려하지 않아도 손이 따뜻한 사람.' : '나를 완벽히 감싸 줄 사람에게 약하다. 그런데 그 사람은 와도 오래 못 견딘다.'}</p>`;
      pull += `<p>${dB === '비견' || dB === '겁재' || dB === '편관' || dB === '정관' ? '다만 네가 그 사람에게 <b>사람대접을 못 받고 있다면</b>, 인연이 아니다. 그 양반이 니 인연인지 묻기 전에 니가 그 양반한테 사람대접은 받고 사는지부터 봐.' : '정작 오래 가는 사람은 처음에 눈에 차지 않았던 사람이다 — 네가 말 잘 듣는 사람보다 말이 통하는 사람을 만나야 산다.'}</p>`;
    } else {
      pull += `<p>너는 ${detail['편재'] >= 1 ? '화려하고 인기 있는 사람에게 약하다. 웃는 얼굴에 사람 끌 줄 아는 사람 — 그런데 그런 사람은 거의 남이 먼저 잡아 놨다.' : detail['정재'] >= 1 ? '알뜰하고 셈 밝은 사람에게 약하다. 화려하지 않아도 집을 챙기는 사람.' : '자기를 다 챙겨 주는 사람에게 약하다.'}</p>`;
      pull += `<p>${c.비겁 >= 2 ? '다만 친구처럼 지내다 “쟤는 어때” 하는 사이에 내 사람을 뺏긴 경험이 하나쯤 있을 것이다. 친구와 연인은 도서관 칸부터 다르게 둬라.' : '처음에 모든 걸 다 보여 주면 금방 식는다. 천천히 — 그러나 끈기 있게.'}</p>`;
    }
    pull += `<p><b>잘 맞는 상대:</b> 일간 오행이 너를 생해 주는 쪽(${Object.keys(SD.GEN_MAP).find(k => SD.GEN_MAP[k] === ch.prof.myEl)} 기운), 띠로는 ${ANIMALS[(s.y.b + 4) % 12]}띠 · ${ANIMALS[(s.y.b + 8) % 12]}띠 · ${ANIMALS[SD.YUK_MAP[s.y.b]]}띠. 피할 띠는 ${ANIMALS[(s.y.b + 6) % 12]}띠다.</p>`;

    // ── 프리미엄: 조심할 유형
    const toxic = [];
    if (isF && (detail['상관'] >= 1 || dB === '상관')) toxic.push('<b>입으로 상대 기를 빼는 너</b> — 옳은 말도 툭 던지면 상대는 칼로 받는다. 그 말 한마디가 사람을 떠나게 만든다.');
    if (c.겁재 >= 1) toxic.push('<b>친구를 너무 믿는 너</b> — 연인과 친구를 같은 자리에 앉히거나, 친구 말을 듣고 연인을 의심한다.');
    if (c.인성 >= 2) toxic.push('<b>보호자를 찾는 너</b> — 어머니 같은 사람을 만나면 편하지만, 그 사람이 너를 어린애로 만든다.');
    if (c.관성 >= 3) toxic.push('<b>참는 것이 미덕이라 믿는 너</b> — 힘들어도 말 못하고 참다가, 어느 날 칼같이 손절한다.');
    if (isF && detail['관성'] === 0 && detail['정관'] === 0) toxic.push('<b>혼자 잘 사는 너</b> — 남자가 들어올 틈이 없다. 내가 다 해결해 버리면 남자는 할 일이 없어진다.');
    if (!isF && c.재성 === 0) toxic.push('<b>주머니 없는 연애</b> — 밥 사고 선물 사느라 통장이 먼저 비고, 정작 상대는 떠난다.');
    if (sal.includes('도화살') || sal.includes('홍염살')) toxic.push('<b>선수 없는 상대</b> — 사람 잘 만나고 잘 웃는 사람. 네가 마음 붙이기 전에 그 사람 주변을 먼저 봐라.');
    if (ch.gongmang.hits.includes('일지')) toxic.push('<b>말만 번지르르한 상대</b> — 공망이 걸린 자리라 겉만 화려하고 속 빈 인연이 한 번쯤 꼭 온다.');
    if (c.관성 >= 3 && isF) toxic.push('<b>나를 누르는 사람</b> — 기준이 분명한 건 좋은데, 차갑고 통제하는 사람이면 빨리 손절해라.');
    if (!toxic.length) toxic.push('딱히 걸리는 유형은 없다. 다만 조건만 보고 고르는 버릇은 상대를 불행하게 하니, 말이 통하는 사람을 골라라.');
    const toxicHtml = `<ul>${toxic.map(x => '<li>' + x + '</li>').join('')}</ul><p class="hit">그 양반이 니 인연인지 묻기 전에 — <b>니가 그 양반한테 사람대접은 받고 사는지부터 봐.</b></p>`;

    // ── 프리미엄: 들어오는 시기
    const yrs = ch.years.filter(y => y.year >= 2026 && y.year <= 2033);
    const hitYears = yrs.filter(y => TEN_GROUP[y.tenS] === starGroup || TEN_GROUP[y.tenB] === starGroup || y.hits.yuk.includes('일지') || y.hits.banhap.includes('일지'));
    const dangerYears = yrs.filter(y => y.hits.chung.includes('일지') || y.hits.hyung.includes('일지') || y.gongmangHit);
    let timing = '';
    if (hitYears.length) timing += `<p><b>인연이 들어오는 해:</b></p><ul>` + hitYears.map(y => `<li><b>${y.year}년 ${gz(y)}</b> — ${TEN_GROUP[y.tenS] === starGroup || TEN_GROUP[y.tenB] === starGroup ? (isF ? '남자 별' : '여자 별') + '이 들어온다' : '일지와 합이 걸려 인연이 붙는다'}${y.hits.yuk.includes('일지') ? ' · 일지 육합' : ''}${y.isGuiin ? ' · 천을귀인' : ''}</li>`).join('') + `</ul>`;
    else timing += `<p>내년·내후년 이성 별이 직접 들어오진 않는다. 소개·모임으로 만나는 것보다 일·배움 자리에서 천천히 물 흐르듯 붙는 쪽이 맞다.</p>`;
    if (dangerYears.length) timing += `<p><b>인연이 흔들리는 해:</b> ${dangerYears.slice(0, 3).map(y => `${y.year}년 ${gz(y)}${y.hits.chung.includes('일지') ? '(일지 충)' : y.gongmangHit ? '(공망)' : '(형)'}`).join(', ')} — 이 해에 붙은 인연은 오래 못 간다고 봐라.</p>`;
    timing += `<p>현재 대운(${gz(ch.curDaeun)} ${ch.curDaeun.tenS}/${ch.curDaeun.tenB})이 ${TEN_GROUP[ch.curDaeun.tenS] === starGroup || TEN_GROUP[ch.curDaeun.tenB] === starGroup ? '이성 별을 받쳐 주는 판이다. 지금 10년 안에 사람을 만나면 오래 간다.' : '이성 별을 직접 보내는 판의 대운이 아니다. 일·나를 먼저 다스리면 그 뒤에 사람이 온다.'}</p>`;

    const marry = `<ol class="dontlist">
      <li><b>${isF && isHon ? '한 번에 하나만' : '마음이 없으면 선을 그어라'}</b> — ${isF && isHon ? '여지(餘地)를 주는 말 한마디가 결국 너를 힘들게 한다. “친구로 지내자”를 너무 늦게 말하지 마라.' : '호감인 척하다가 오해를 사는 것이 네 팔자의 함정이다.'}</li>
      <li><b>${ch.gongmang.hits.includes('일지') || dRel.some(r => r.type === '충') ? '돈·공간은 따로' : '말은 짧게, 살림은 같이'}</b> — ${ch.gongmang.hits.includes('일지') || dRel.some(r => r.type === '충') ? '한 통장·한 방에 다 넣으면 먼저 지치는 사람은 너고, 떠나는 사람은 상대다.' : '부부가 되면 애정보다 생활이 먼저다.'}</li>
      <li><b>${isF && detail['상관'] >= 1 ? '옳은 말을 “고운 말”로' : c.인성 >= 2 ? '기대지 말고 내 발로' : '화나면 하루 뒤에 말해라'}</b> — ${isF && detail['상관'] >= 1 ? '너의 말은 맞다. 틀린 건 “말이 틀린 것”이다.' : '짧은 화를 길게 늘리지 마라.'}</li>
    </ol>`;
    const rx = isHon ? '고르는 눈을 고치기 전에는 아무도 정답이 아니다.' : L.star === 0 ? '사람은 운에서 온다. 오기 전에 내 자리를 갖춰 둬라.' : '사람을 고르지 말고, 내가 사람답게 대하는 사람을 골라라.';

    const clash = clashBlockFor(ch, 'love', 2);
    const clashHtml = `<p>네 인연을 흔드는 부딪침을 골라 봤다 — 증상·경고·처방을 한눈에 보게 적어 놨다.</p>` + clash.html;
    const summary = `[청양 강수덕 · 인연] ${fullGz(ch)} · 인연운 ${L.score}점 · ${head}`;
    return {
      no: 5, seal: '五', id: 'love', title: '내 인연은 어디에 있나', sub: `인연운 ${L.score}점 · ${isF ? '관성(남자 별)' : '재성(여자 별)'} ${L.star}개`, teaser: `${L.score}점 — ${head}`, lead, premiumKey: 'love',
      blocks: [
        { h: '① 타고난 인연의 별 — 몇 개인고 하니', body: st },
        { h: '② 배우자 자리(일지) — 어떤 사람이 앉나', body: seat },
        { h: '③ 기운이 부딪칠 때 — 인연을 흔드는 충돌 조합', body: clashHtml, premium: true },
        { h: '④ 끌리는 사람 · 붙는 사람', body: pull, premium: true },
        { h: '⑤ 조심할 유형 — 네가 데이는 패턴', body: toxicHtml, premium: true },
        { h: '⑥ 인연이 들어오는 시기', body: timing, premium: true },
        { h: '⑦ 결혼·재혼·동거 — 할매의 처방', body: marry, premium: true }
      ],
      rx, summary
    };
  }

  // ============================================================
  // 6. 둘 다 함께 살 팔자인가 (궁합)
  // ============================================================
  const REL_LABEL = { love: '연인 · 부부', friend: '친구 · 동료', partner: '동업자', family: '가족 · 부모자식' };
  const REL_NOUN = { love: '궁합', friend: '사람 사이', partner: '동업 궁합', family: '가족 인연' };

  function match(cha, chb, rel) {
    rel = rel || 'love';
    const A = cha.saju, B = chb.saju, dA = A.d.s, dB = B.d.s;
    const na = nameOf(cha, '나'), nb = nameOf(chb, '상대');
    const elA = SD.STEM_EL[dA], elB = SD.STEM_EL[dB];
    const ca = cha.prof.counts, cb = chb.prof.counts;
    const da = cha.prof.detail, db = chb.prof.detail;
    const relLabel = REL_LABEL[rel], noun = REL_NOUN[rel];

    let sc = 50;
    let stemKind, stemTitle, stemText;
    if ((dA + dB) % 10 === 5 && dA !== dB) {
      sc += 12; stemKind = '천간합';
      stemTitle = '천간합 — 자석처럼 끌리는 인연';
      stemText = `${na}(${STEMS[dA]}·${elA})과 ${nb}(${STEMS[dB]}·${elB})의 일간이 <b>천간합(天干合)</b>을 이룬다. 처음 만났을 때부터 묘하게 신경 쓰이고, 말 안 해도 보폭이 맞춰지는 조합이여. 다만 너무 붙어 있으면 한 사람이 다른 한 사람에게 기대는 꼴이 되어, 나중에 그 무게를 견디지 못한다. “네가 있어 편하다”를 “네가 없으면 안 된다”로 만들지 마라.`;
    } else if (dA === dB) {
      sc += 5; stemKind = '같은 일간';
      stemTitle = '같은 일간 — 거울을 보는 동반자';
      stemText = `두 사람 일간이 똑같이 <b>${STEMS[dA]}(${elA})</b>다. 설명을 길게 안 해도 “아, 이 사람은 왜 저러는지 알겠다” 하는 공감이 빠르다. 그런데 거울은 단점까지 똑같이 비춘다 — 둘 다 굽히질 못하고, 둘 다 자기 말이 맞다고 생각한다. 이 관계는 누가 위에서 누르는 순간 끝난다. 수평으로만 가야 오래 간다.`;
    } else if (elA === elB) {
      sc += 5; stemKind = '같은 오행';
      stemTitle = '같은 오행, 다른 결 — 닮았지만 다른 매력';
      stemText = `두 사람 모두 <b>${elA}</b> 기운으로 움직이는데 음양이 달라, 같은 목표를 봐도 처리 방식이 다르다. 경쟁심이 붙으면 자존심 싸움으로 번지니, “네가 앞장서면 내가 뒤를 받칠게” 하고 역할을 나눠라.`;
    } else if (SD.GEN_MAP[elA] === elB) {
      sc += 9; stemKind = '상생';
      stemTitle = `상생 — ${na}가 ${nb}를 살리는 구조`;
      stemText = `${na}(${elA})가 ${nb}(${elB})를 생(生)해 주는 상생 구도다. ${na}가 응원하고 아이디어를 내면 ${nb}가 실제로 힘을 내서 결과를 만든다. 다만 ${na}가 혼자 다 챙기다 지친다 — ${nb}가 챙김을 당연하게 여기면 관계가 기운다.`;
    } else if (SD.GEN_MAP[elB] === elA) {
      sc += 9; stemKind = '상생';
      stemTitle = `상생 — ${nb}가 ${na}를 받쳐 주는 구조`;
      stemText = `${nb}(${elB})의 기운이 ${na}(${elA})를 키우고 밀어 준다. ${na}가 흔들릴 때 ${nb}가 버팀목이 된다. 다만 받는 쪽이 고마움을 표현하지 않으면, 어느 날 ${nb}가 조용히 짐을 내려놓는다.`;
    } else if (SD.CTRL_MAP[elA] === elB) {
      sc += 2; stemKind = '상극';
      stemTitle = `${na}가 ${nb}를 누르는 구도 — 설렘과 답답함이 같이 온다`;
      stemText = `${na}(${elA})가 ${nb}(${elB})를 리드하거나 기준을 잡으려 드는 흐름이다. 처음엔 주도권이 분명해서 든든하지만, 잔소리처럼 들리기 시작하면 ${nb}가 숨이 막힌다. “이렇게 해” 대신 “나는 이런 생각이야”로 말해라.`;
    } else {
      sc += 2; stemKind = '상극';
      stemTitle = `${nb}가 ${na}를 누르는 구도 — 자극과 긴장이 같이 온다`;
      stemText = `${nb}(${elB})의 기준과 추진력이 ${na}(${elA})에게 날카롭게 꽂히는 관계다. 나태해지지 않고 서로를 성장시키는 힘은 있지만, 예민한 날엔 그 말이 칼로 박힌다.`;
    }

    // 일지 관계
    const relAB = SD.branchRelBetween(A.d.b, B.d.b);
    let seatKind = '무난';
    if (relAB.includes('육합')) { sc += 12; seatKind = '육합'; }
    else if (relAB.includes('반합')) { sc += 7; seatKind = '반합'; }
    else if (relAB.includes('충')) { sc -= 7; seatKind = '충'; }
    else if (relAB.includes('형')) { sc -= 5; seatKind = '형'; }
    else if (relAB.includes('해')) { sc -= 4; seatKind = '해'; }
    else if (relAB.includes('파')) { sc -= 2; seatKind = '파'; }
    else if (A.d.b === B.d.b) { sc += 4; seatKind = '같은 일지'; }
    else sc += 3;

    // 오행 보완
    const comp = [];
    EL_ORDER.forEach(e => {
      if (A.oh[e] <= 1 && B.oh[e] >= 2) comp.push({ to: na, el: e });
      if (B.oh[e] <= 1 && A.oh[e] >= 2) comp.push({ to: nb, el: e });
    });
    sc += Math.min(comp.length * 3, 10);
    // 십성 상호작용
    const bothTalk = (ca.상관 >= 1 || ca.식상 >= 2) && (cb.상관 >= 1 || cb.식상 >= 2);
    const bothStubborn = (ca.비겁 >= 2) && (cb.비겁 >= 2);
    if (bothTalk) sc -= 4;
    if (bothStubborn) sc -= 4;
    if (rel === 'partner' && (ca.비겁 >= 2 || cb.비겁 >= 2)) sc -= 4;
    sc = Math.max(32, Math.min(97, Math.round(sc)));

    const headline = sc >= 85 ? '천생연분이라 해도 좋은 궁합' : sc >= 74 ? '손발이 맞는 궁합 — 다만 입을 조심해라' : sc >= 62 ? '노력하면 오래 가는 조율형' : sc >= 50 ? '부딪히면서 맞춰 가는 궁합' : '서로에게 독이 되는 자리 — 거리를 둬라';
    const grade = sc >= 85 ? '上上' : sc >= 74 ? '上' : sc >= 62 ? '中上' : sc >= 50 ? '中' : '下';

    // 1. 총평
    let one; 
    if (sc >= 85) one = `둘이 만나면 판이 커진다. ${na}가 흔들리면 ${nb}가 잡아 주고, ${nb}가 넘어지면 ${na}가 일으킨다. 이 인연을 함부로 내보내지 마라.`;
    else if (sc >= 74) one = `궁합은 괜찮은디 둘 다 입을 좀 다물어야 오래 살겄어. 붙는 힘은 있으니, 말 한마디만 아끼면 평생 간다.`;
    else if (sc >= 62) one = `맞는 자리와 틀어지는 자리가 반반이다. 서로 다른 걸 인정하고 맞춰 가면 오래 가고, 내 방식대로 고치려 들면 2년을 못 넘긴다.`;
    else if (sc >= 50) one = `애정만으로는 못 버틴다. 서로가 서로에게 부족한 걸 알고 그 빈자리를 둘이 같이 메우면 산다.`;
    else one = `솔직히 말하면 — 서로에게 독이 되는 자리여. ${rel === 'love' ? '결혼보다는 연애로 남겨 두거나' : rel === 'partner' ? '동업은 절대 하지 말고' : '일정한 거리를 두는'} 것이 서로를 살린다.`;
    const b1 = `<div class="match-score"><div class="ms-num">${sc}<small>점</small></div><div class="ms-grade">${grade}</div></div><div class="scorebar">${meter(sc)}</div><p class="lead-sm">${headline}</p><p class="hit">${one}</p><p>${na} <b>${gz(A.d)}일주 · ${ANIMALS[A.y.b]}띠</b> × ${nb} <b>${gz(B.d)}일주 · ${ANIMALS[B.y.b]}띠</b> — ${relLabel}</p><ul class="mini-rows"><li>일간 호흡: <b>${stemKind}</b></li><li>일지(배우자 자리): <b>${seatKind}</b></li><li>오행 보완: <b>${comp.length ? comp.map(c => `${c.to}에게 ${c.el} 채워 줌`).join(' · ') : '크게 보완되는 자리 없음'}</b></li><li>${bothTalk ? '둘 다 말이 세다 <b>입 조심</b>' : bothStubborn ? '둘 다 고집이 세다 <b>양보 한 번이 천 냥</b>' : '말·고집은 크게 부딪치지 않는다'}</li></ul>`;

    // 2. 기질 호흡
    const b2 = `<p>${stemText}</p><p>${na}는 <b>${DM[dA].title.split('·')[1].trim()}</b>, ${nb}는 <b>${DM[dB].title.split('·')[1].trim()}</b>다. ${na}: ${DM[dA].weapon.split(',')[0]}, ${nb}: ${DM[dB].weapon.split(',')[0]}. ${stemKind === '상극' ? '힘의 방향이 반대라 처음엔 끌림이 세지만, 서로의 단점을 정확히 긁는다.' : '힘의 방향이 같아 같이 움직일 때 시너지가 난다.'}</p>`;

    // 3. 감정·생활 리듬
    let b3 = '';
    const seatText = {
      '육합': `일지가 <b>${BRANCHES[A.d.b]}·${BRANCHES[B.d.b]} 육합(六合)</b>으로 딱 맞물렸다. 말하지 않아도 “지금 지쳤구나, 기분이 나쁘구나”를 눈치챈다. 같이 밥 먹고 수다 떨기만 해도 마음이 풀리는, 오래 붙어 있을 수 있는 배치다.`,
      '반합': `일지가 <b>${BRANCHES[A.d.b]}·${BRANCHES[B.d.b]} 반합(半合)</b>으로 엮여 같은 방향을 보는 힘이 크다. 취향·관심사·앞으로 살고 싶은 그림이 비슷해, 같이 뭔가를 도모하면 쿵짝이 맞는다.`,
      '충': `일지가 <b>${BRANCHES[A.d.b]}·${BRANCHES[B.d.b]} 충(沖)</b>이다. 처음 만났을 때의 끌림은 강렬한데, 생활 리듬과 감정 표현 속도가 정반대라 사소한 다툼이 끊이지 않는다. 이 관계는 24시간 붙어 있으면 둘 다 망가진다 — 각자 일·취미 시간을 충분히 둬야 애틋함이 남는다.`,
      '형': `일지가 <b>${BRANCHES[A.d.b]}·${BRANCHES[B.d.b]} 형(刑)</b>이다. 서로 기준이 높아 남을 못 견디고, 지적·잔소리·서운함이 쌓인다. 없는 것도 문제 삼으니 말을 반만 해라.`,
      '해': `일지가 <b>${BRANCHES[A.d.b]}·${BRANCHES[B.d.b]} 해(害)</b>다. 겉으로 크게 싸우진 않는데 속에 서운함이 조용히 쌓여, 어느 날 한꺼번에 터진다. 불편한 건 그날그날 털어라.`,
      '파': `일지가 <b>${BRANCHES[A.d.b]}·${BRANCHES[B.d.b]} 파(破)</b>다. 잘 가던 일도 막판에 사소한 변수로 어긋난다. 약속·돈·일정은 꼭 다시 확인해라.`,
      '같은 일지': `두 사람 일지가 똑같이 <b>${BRANCHES[A.d.b]}</b>다. 생활 패턴이 비슷해 편하지만, 단점도 똑같이 보여서 서로가 서로의 거울을 보는 기분이다.`,
      '무난': `일지 사이에 큰 충돌 없이 무난하다. 극적인 기복보다 서로 맞춰 가는 만큼 정이 쌓인다.`
    }[seatKind];
    b3 += `<p>${seatText}</p>`;
    const sa = cha.shinsal.map(x => x.name), sb = chb.shinsal.map(x => x.name);
    const shared = sa.filter(x => sb.includes(x));
    const clash = (sa.includes('양인살') && sb.includes('양인살')) || (sa.includes('괴강살') && sb.includes('괴강살')) || (sa.includes('백호대살') && sb.includes('백호대살'));
    if (clash) b3 += `<p class="hit">두 사람한테 같은 강한 살이 겹쳐 있다 — 부딪치면 둘 다 안 물러선다. 그때 한 사람이 나가서 바람 좀 쐬고 와야 한다.</p>`;
    if (shared.length) b3 += `<p>둘 다 같은 살 — <b>${shared.join('·')}</b>이 겹친다. 같은 걸 좋아하고 같은 데서 화가 나는, 알면서도 못 피하는 사이.</p>`;
    if (sa.includes('도화살') || sb.includes('도화살')) b3 += `<p>${sa.includes('도화살') ? na : nb}에게 <b>도화살</b>이 있다 — 사람이 따라붙는 자리다. 서로를 의심하는 대신, 그 사람이 내 곁에 있음을 자주 확인해 줘라.</p>`;

    // 4. 돈·일·현실 (premium)
    const moneyWho = [];
    moneyWho.push(`${na}: 재성 ${ca.재성}개 · 식상 ${ca.식상}개 · 비겁 ${ca.비겁}개 — ${ca.재성 >= 1 ? '벌 줄 안다' : '돈이 보이는데 손에 안 잡힌다'}${ca.비겁 >= 2 ? ', 사람한테 돈이 샌다' : ''}${ca.식상 >= 2 ? ', 재주로 돈을 만든다' : ''}.`);
    moneyWho.push(`${nb}: 재성 ${cb.재성}개 · 식상 ${cb.식상}개 · 비겁 ${cb.비겁}개 — ${cb.재성 >= 1 ? '벌 줄 안다' : '돈이 보이는데 손에 안 잡힌다'}${cb.비겁 >= 2 ? ', 사람한테 돈이 샌다' : ''}${cb.식상 >= 2 ? ', 재주로 돈을 만든다' : ''}.`);
    let b4 = `<ul>${moneyWho.map(x => `<li>${x}</li>`).join('')}</ul>`;
    if (comp.length) b4 += `<p>${comp.map(c => `${c.to}에게 부족한 <b>${c.el}</b> 기운을 상대가 채워 준다`).join('. ')}. 혼자 있을 때 막히던 일이 둘이 같이 고민하면 의외로 쉽게 풀린다.</p>`;
    else b4 += `<p>서로의 오행을 크게 보완하진 못한다. 그래서 큰돈·투자·사업을 둘이 같이 벌여 놓으면 서로 못 본 구멍이 똑같이 열린다 — 돈 문제는 한 사람이 아니라 문서로 확인해라.</p>`;
    b4 += `<p>${rel === 'partner' ? '동업이라면 <b>지분·수익 배분·퇴사 조건</b>을 종이에 못 박아라. 지금은 안 싸워도 돈이 커지면 반드시 싸운다.' : rel === 'love' ? `생활비·저축은 <b>${ca.비겁 >= 2 || cb.비겁 >= 2 ? '한 통장에 넣지 마라' : '한 통장에 모아라'}</b>. 서로 쓸 돈과 묶을 돈을 처음부터 나눠라.` : '돈 거래는 둘 사이에도 문서로 해라.'}</p>`;
    if (comp.length >= 2) b4 += `<p class="hit">오행 상호 보완이 좋아서 <b>둘이 같이 벌면 한 사람이 벌 때보다 크다</b>. 다만 큰 지출은 반드시 둘이 확인해라.</p>`;

    // 5. 말과 다툼 (premium)
    const talkerA = da['상관'] >= 1 || ca['상관'] >= 2, talkerB = db['상관'] >= 1 || cb['상관'] >= 2;
    let b5 = '';
    if (bothTalk) b5 += `<p class="hit">두 사람 다 입이 세다. 말 한마디로 상대의 자존심을 긁는데, 둘 다 그게 “옳은 말”이라고 믿는다. 싸우고 나면 남는 건 옳음뿐이고, 사람은 없다. — <b>궁합은 괜찮은디 둘 다 입을 좀 다물어야 오래 살겄어.</b></p>`;
    else if (talkerA || talkerB) b5 += `<p>${talkerA ? na : nb}가 말이 세다. 상대는 “그 말 한마디에 마음이 닫힌다”를 확실히 알아야 하고, 말이 센 쪽은 “옳은 말도 고운 말로” 해야 한다. 화가 나면 30분 뒤에 말해라.</p>`;
    else b5 += `<p>둘 다 말이 세진 않다. 다만 분명히 해 둘 건, 안 한 말이 쌓일 때 터진다는 것이다. 서운한 건 그날 말해라.</p>`;
    if (seatKind === '충' || seatKind === '형' || seatKind === '해') b5 += `<p>일지가 ${seatKind}이라 말다툼이 나면 감정이 오르는 속도가 빠르다. “그만하자”를 말할 사람을 정해 두고, 그 말이 나오면 둘 다 즉시 말을 멈춰라.</p>`;
    if (bothStubborn) b5 += `<p>둘 다 <b>고집</b>이 세다. “네가 맞아” 손해 보는 말이 한 번에 천 냥을 아낀다.</p>`;

    // 6. 오래 사는 법 (premium)
    const tips = [];
    if (rel === 'love') {
      tips.push(seatKind === '충' ? '각자 다른 방·다른 시간을 가져라. 붙어 있을수록 사이가 나빠진다.' : '작은 기념일·따뜻한 한 끼를 자주 챙겨라. 말보다 밥이다.');
      tips.push(bothTalk ? '다툼 규칙: “옳다고 말하는 사람이 진다”로 정해라.' : '서운한 건 하루 안에 말해라.');
      tips.push(clash ? '화가 끓으면 나가서 바람 쐬고 오는 시간을 약속해 둬라.' : '서로의 돈·시간을 따로 둬라. 다 합치면 먼저 지친다.');
    } else if (rel === 'partner') {
      tips.push('계약서에 <b>지분·수익 배분·손익·퇴사 조건</b>을 못 박아라. 말로 한 약속은 돈이 커지면 증발한다.');
      tips.push((ca.비겁 >= 2 || cb.비겁 >= 2) ? '두 사람 중 한 명만 돈을 관리해라. 둘 다 장부를 잡으면 반드시 틀어진다.' : '서로 맡을 영역을 칼같이 나눠라.');
      tips.push('한 달에 한 번은 술 없이 번 돈·잃은 돈을 숫자로 확인해라.');
    } else if (rel === 'family') {
      tips.push('가까울수록 선을 그어라. 돈과 일은 안 건드리는 게 낫다.');
      tips.push('말이 세진 않게, “네가 맞아”를 먼저 해라. 가족은 옳고 그름으로 따지면 남는 게 없다.');
      tips.push('가끔은 멀리 계셔라. 떨어져 있을 때 정이 간다.');
    } else {
      tips.push('부탁은 두 번까지, 세 번째는 정중히 거절해라.');
      tips.push(seatKind === '충' || seatKind === '형' ? '너무 자주 보지 마라. 적당한 거리가 오래 가는 비결이다.' : '서로의 경조사·기념일은 챙겨라. 잔소리 반, 칭찬 한.');
      tips.push('돈은 절대 같이 묶지 마라.');
    }
    const b6 = `<ol class="dontlist">${tips.map(t => `<li>${t}</li>`).join('')}</ol><p class="rxline">할매의 한 줄 — ${sc >= 74 ? '이 인연, 함부로 놓지 마라. 말만 아끼면 평생 간다.' : sc >= 50 ? '붙는 힘은 있다. 다만 부딪히는 자리를 피하고, 사는 방식을 줄여라.' : '이 사람과는 멀리 있는 게 정이다. 억지로 묶으면 둘 다 다친다.'}</p>`;

    const clashHtml = matchClashBlock(cha, chb, rel, na, nb);
    const summary = `[청양 강수덕 · 궁합] ${na}(${gz(A.d)}) × ${nb}(${gz(B.d)}) · ${relLabel} · ${sc}점(${grade}) ${headline}`;
    return {
      no: 6, seal: '六', id: 'match', title: '둘이 함께 살 팔자인가', sub: `${na}(${gz(A.d)}) × ${nb}(${gz(B.d)}) · ${relLabel}`, teaser: `${sc}점 ${grade} — ${headline}`, lead: `${sc}점 <b>${grade}</b> — ${headline}`, score: sc, grade, premiumKey: 'match',
      blocks: [
        { h: '① 한눈에 보는 궁합', body: b1 },
        { h: '② 기질 호흡 — 물과 기름인가, 손과 장갑인가', body: b2 },
        { h: '③ 감정과 생활 리듬 — 붙는 자리, 틀어지는 자리', body: b3 },
        { h: '④ 기운이 부딪칠 때 — 두 사람 사이에 터지는 충돌', body: clashHtml, premium: true },
        { h: '⑤ 돈과 현실 — 누가 벌고 누가 새나', body: b4, premium: true },
        { h: '⑥ 말과 다툼 — 어디서 터지나', body: b5, premium: true },
        { h: '⑦ 오래 사는 법 — 처방 세 줄', body: b6, premium: true }
      ],
      rx: sc >= 74 ? '말만 아끼면 평생 간다.' : sc >= 50 ? '부딪힐 자리를 피하고 사는 방식을 줄여라.' : '거리를 둬라. 그게 서로를 살린다.',
      summary
    };
  }

  // ============================================================
  // 7. 장사와 사업의 흐름
  // ============================================================
  function business(ch) {
    const s = ch.saju, ds = s.d.s, prof = ch.prof, c = prof.counts, detail = prof.detail, ys = ch.yongsin, B = ch.biz;
    const mP = tenPlaces(ch, '재성'), sP = tenPlaces(ch, '식상'), oP = tenPlaces(ch, '관성'), bP = tenPlaces(ch, '비겁'), iP = tenPlaces(ch, '인성');
    const salNames = ch.shinsalClass.sal.map(x => x.name);
    const solo = Math.min(98, Math.round(50 + (c.식상 + c.재성) * 5 + (c.비겁 >= 2 ? 5 : 0) + (c.관성 >= 2 ? -6 : 0) + (prof.strengthKey === '강' ? 5 : 0)));
    const coop = Math.min(98, Math.round(40 + (c.비겁 >= 2 ? -6 : 8) + (c.관성 >= 1 ? 6 : 0) + (c.인성 >= 1 ? 5 : 0) + (ch.rels.some(r => r.type === '육합') ? 5 : 0)));
    const org = Math.min(98, Math.round(45 + c.관성 * 8 + (c.인성 >= 1 ? 5 : 0) - (c.비겁 >= 3 ? 8 : 0) - (detail['상관'] >= 1 ? 5 : 0)));

    let head;
    if (c.관성 === 0) head = '벌이는 재주도 있고 버는 재주도 있는디, 접는 재주가 없구먼';
    else if (c.비겁 >= 3) head = '혼자 하면 되는데, 사람을 들이면 판이 깨진다';
    else if (c.식상 >= 2 && c.재성 >= 1) head = '내 이름 걸고 판 벌일 때 빛난다';
    else if (c.관성 >= 2) head = '조직과 시스템 위에서 돈이 모인다';
    else head = '한 우물 깊게 파는 전문성으로 승부한다';
    const lead = `사업 체질 <b>${B.score}점</b> — ${head}`;

    const b1 = `${scoreMeter(B.score, B.score >= 80 ? '甲' : B.score >= 65 ? '乙' : B.score >= 50 ? '丙' : '丁')}${breakdown(B.rows)}<div class="tri-rows">
      <div class="tri-row"><span>1인 · 나 혼자</span>${meter(solo)}<b>${solo}</b></div>
      <div class="tri-row"><span>동업 · 파트너</span>${meter(coop)}<b>${coop}</b></div>
      <div class="tri-row"><span>조직 · 직장</span>${meter(org)}<b>${org}</b></div>
    </div><p>${solo >= coop && solo >= org ? '<b>1인 사업·내 간판</b>이 제일 잘 맞는다. 남 밑에서 시키는 일만 하면 답답해서 못 견딘다.' : org >= coop ? '<b>조직 안에서 자리 잡는 쪽</b>이 돈이 안정적이다. 다만 윗사람과 부딪치면 오래 못 간다.' : '<b>믿을 만한 한 사람과 둘이 하는 판</b>이 제일 잘 맞는다. 혼자면 지치고, 셋 이상이면 말이 꼬인다.'}</p>`;

    // 벌이는 재주
    let earn = `<p><b>식상 ${c.식상}개</b>(${placesStr(sP)}) — 입·손·기획으로 판을 여는 힘이다. ${c.식상 >= 2 ? '재주가 넘쳐서 가만히 있질 못한다. 남이 시켜서 하는 일보다 내 방식대로 할 때 돈이 붙는다.' : c.식상 === 1 ? '재주 하나는 확실하다. 그 하나를 깊게 파는 게 답이다.' : '식상이 없어 몸으로 때우기 전에, 재주 하나는 만들어 놔야 한다.'}</p>`;
    earn += `<p><b>재성 ${c.재성}개</b>(${placesStr(mP)}) — ${c.재성 >= 2 ? '돈 냄새를 맡고 굴러 들어오는 돈을 잡는 눈이 있다.' : c.재성 === 1 ? '돈의 통로가 하나뿐이다. 그 하나를 놓치면 끊긴다.' : '원국에 돈이 없다. 판을 벌여도 돈이 손을 스쳐 지나간다 — 장부·통장 관리가 먼저다.'}</p>`;
    if (detail['편재'] >= 1) earn += `<p><b>편재</b>가 있어 큰 판·거래·영업·유통·중개에 강하다. 한 모금씩 크게 먹고, 작은 건 답답해서 못 한다.</p>`;
    if (detail['정재'] >= 1) earn += `<p><b>정재</b>가 있어 꼬박꼬박 들어오는 수익 구조(고정 고객·구독·월급)에 강하다.</p>`;
    earn += `<p><b>관성 ${c.관성}개</b>(${placesStr(oP)}) — ${c.관성 === 0 ? '관성이 없다. 시스템·규율·손절 기준이 없어서 끝까지 밀어붙이다 판이 무너진다.' : c.관성 <= 2 ? '관리가 어느 정도 되는 편이다. 다만 내가 기준을 세우고 남에게는 엄격해질 수 있다.' : '규율과 책임이 세다. 조직을 이끄는 힘이 있지만, 남을 못 견뎌서 혼자 짐을 진다.'}</p>`;
    if (salNames.includes('역마살')) earn += `<p><b>역마살</b>이 있다 — 한 자리 가게만 붙들고 있으면 답답하다. 온라인·유통·출장·배달처럼 움직이는 판이 유리하다.</p>`;
    if (salNames.includes('괴강살') || salNames.includes('양인살') || salNames.includes('백호대살')) earn += `<p><b>${salNames.includes('괴강살') ? '괴강살' : salNames.includes('양인살') ? '양인살' : '백호대살'}</b>이 있다 — 승부처에서 배짱이 세다. 오너·대장 자리는 무섭지 않는데, 그 배짱이 곧 위험이 된다.</p>`;

    // 접는 재주
    let closeT = `<p>사람들은 “어떻게 벌까”만 묻는다. 할매는 “어떻게 접을까”를 더 무겁게 본다.</p>`;
    if (c.관성 === 0) closeT += `<p class="hit">네 원국엔 <b>관성(접는 재주)이 0개</b>다. 시작은 누구보다 잘 하는데, 손절·철수·정리하는 기준이 없다. 버텨 봐야 될 것도 끝까지 버티다가 판을 통째로 잃는다. — <b>벌이는 재주도 있고 버는 재주도 있는디, 접는 재주가 없구먼.</b></p>`;
    else if (detail['상관'] >= 1 && detail['정관'] >= 1) closeT += `<p class="hit">상관과 정관이 부딪친다(상관견관). 내 방식대로 하려는 고집과 규칙이 정면으로 부딪쳐, “접어야 할 때”를 눈치 못 채고 밀어붙인다.</p>`;
    else closeT += `<p>관성이 있어 <b>접는 기준</b>은 있다. 다만 ${c.관성 >= 3 ? '기준이 너무 엄격해서 될 것도 자르는' : '그 기준을 “내 기분”이 아니라 “숫자”로 만들어 둬야' } 한다. 매출·마진·부채의 선을 종이에 적어 둬라.</p>`;
    if (c.인성 >= 2) closeT += `<p>인성이 세서 <b>생각만 많고 시작이 늦다.</b> 판을 벌여 놓고도 “더 준비되면” 하다가 그리고 있다.</p>`;
    closeT += `<p class="muted">네 판이 <b>어느 해에 꺾이고 어느 해에 잡아야 하는지</b> — 장부 뒤에 다 적어 뒀다.</p>`;

    // ── 프리미엄: 현금흐름·계약
    let cash = '';
    const leakRows = ch.money.rows.filter(r => r.delta < 0);
    cash += `<p><b>현금흐름 유형:</b> ${c.식상 >= 2 && c.재성 >= 1 ? '벌어들이는 회전력은 좋다. 문제는 매출이 들어오자마자 다시 굴린다는 것 — 통장에 남는 돈이 없다. 매출의 일정 비율을 세금·저축 계좌로 먼저 쪼개 둬라.' : c.재성 === 0 ? '들어오는 돈이 있다가도 어디로 갔는지 모르게 사라진다. 수입의 30%를 손대지 않는 계좌로 따로 빼 둬라.' : '꾸준히 들어오는 편이다. 다만 큰 지출이 한꺼번에 몰리면 한 달이 무너진다.'}</p>`;
    if (leakRows.length) cash += `<p><b>현금이 새는 자리:</b> ${leakRows.slice(0, 3).map(r => r.why).join(' / ')}.</p>`;
    const contractWarn = [];
    if (ch.gongmang.hits.includes('월지') || ch.gongmang.hits.includes('일지')) contractWarn.push('<b>계약·거래처에 공망</b>이 걸려 있다 — 조건이 좋아 보여도 서류에 구멍이 있다. 도장 찍기 전에 반드시 한 번 더 읽어라.');
    if (ch.rels.some(r => r.type === '파')) contractWarn.push('<b>파(破)</b>가 있다 — 막판에 사소한 변수로 어긋난다. 잔금·납기·입금 조건을 종이에 못 박아라.');
    if (ch.gongmang.hits.length === 0) contractWarn.push('공망은 안 걸렸다. 다만 말로 한 약속은 반드시 종이로 바꿔라.');
    if (c.비겁 >= 2) contractWarn.push('사람과의 돈 거래(빌려주기·보증·동업 출자)는 문서 없이 절대 하지 마라.');
    cash += `<p><b>계약 주의:</b></p><ul>${contractWarn.map(x => `<li>${x}</li>`).join('')}</ul>`;

    // ── 프리미엄: 동업·사람
    let people = '';
    if (c.비겁 >= 3) people += `<p class="hit"><b>비겁이 ${c.비겁}개다.</b> 동업은 네 팔자에 제일 나쁜 선택이여. 돈이 커지고 사람이 늘면 반드시 둘이서 “내 몫이 왜 이거냐”로 싸운다. 사람을 들여야 한다면 셋 중 하나 — 지분을 안 주거나, 월급제 직원으로만 두거나, 감정을 뺀 계약서를 먼저 써라.</p>`;
    else if (c.비겁 <= 1) people += `<p><b>비겁이 적다.</b> 같이 일하는 사람은 적을수록 좋다. 직원은 딱 필요한 만큼만 쓰고, “정”이 아닌 “시스템”으로 굴려라. ${ch.shinsalClass.guiin.some(x => x.name === '천을귀인') ? '천을귀인이 있어 귀인 한 명이 판을 살려 준다 — 그 사람 말을 들어라.' : ''}</p>`;
    if (ch.shinsalClass.sal.some(x => x.name === '도화살' || x.name === '홍염살')) people += `<p><b>도화·홍염</b>이 있어 사람을 끌어들이는 손님운은 좋다. 그런데 손님과 내 사람을 구분 못 하는 게 문제다 — 매장 사람과 가족을 섞지 마라.</p>`;
    if (!people) people = '<p>사람 문제는 크게 없다. 다만 “정 들면 선 못 긋는” 버릇 하나만 고쳐라.</p>';

    // ── 프리미엄: 지금 2026~2027
    const y26 = ch.seun[2026], y27 = ch.seun[2027];
    const nowLine = `지금 <b>2026 병오년</b>은 ${describeSeunHook(y26, ch)} (${y26.score}점). <br>내년 <b>2027 정미년</b>은 ${describeSeunHook(y27, ch)} (${y27.score}점).`;
    let now = `<p>${nowLine}</p>`;
    if (y26.score >= 58) now += `<p>2026년은 판을 벌이기 나쁘지 않다. 다만 ${y26.hits.chung.length ? '충이 걸린 자리 — 계약·거처·사람을 정리하는 쪽으로 써라.' : '목돈을 풀 때 위험을 감수해라.'}</p>`;
    else now += `<p>2026년은 밀어붙이는 해가 아니다. 지금 하는 일은 <b>지키는 데</b> 집중하고, 확장·투자는 2027년 ${y27.score >= y26.score ? '으로 넘겨라.' : '에도 조심해라.'}</p>`;
    now += `<p>${y27.score >= 62 ? '2027년은 잡아야 할 해다 — 새 계약·점포·상품을 여기에 맞춰라.' : y27.score >= 48 ? '2027년은 평년이다. 무리한 확장보다 기존 고객을 단단히 묶어라.' : '2027년은 꺾이는 해다. 확장·차용·큰 투자는 절대 금지, 기존 판만 지켜라.'}</p>`;

    // ── 프리미엄: 업종
    const elBiz = { '목': '교육·콘텐츠·출판·섬유·화초·뷰티·헤어', '화': '뷰티·방송·영상·전자·식당·조명·예술·무대', '토': '부동산·중개·농산물·인테리어·도자·중고거래', '금': '금융·기계·철물·네일·반영구·치과·칼·정밀기기', '수': '유통·무역·온라인·택배·수산·세차·여행' };
    const b7 = `<p><b>용신 ${ys.yong} 기운이 붙는 업종:</b> ${elBiz[ys.yong]}. ${c.식상 >= 2 ? '특히 <b>내 손·내 이름</b>이 간판에 걸리는 업종이 맞다.' : '전문 자격·경력이 쌓이는 업종이 맞다.'}</p>
      <p><b>피할 업종:</b> ${ys.gi} 기운이 강한 분야 — 오래 버티기 어렵고, 돈이 나가도 이유를 모른다.</p>
      <p><b>확장은</b> ${ch.daeunList.slice().sort((a, b) => b.score - a.score)[0].age}~${ch.daeunList.slice().sort((a, b) => b.score - a.score)[0].age + 9}세(${gz(ch.daeunList.slice().sort((a, b) => b.score - a.score)[0])}) 대운이 제일 좋다. 그 전까지는 한 점포·한 상품으로 실력을 쌓아라.</p>`;

    const clash = clashBlockFor(ch, 'biz', 2);
    const clashHtml = `<p>사업 판에서 너를 흔드는 부딪침을 골라 봤다 — 현실 증상·경고·처방을 한눈에 보게 적어 놨다.</p>` + clash.html;
    const rx = c.관성 === 0 ? '시작만 하지 말고, 접는 선부터 종이에 적어 둬라.' : c.비겁 >= 3 ? '사람 들이지 마라. 혼자 해라.' : '크게 벌이기보다 오래 갈 구조를 만들어라.';
    const summary = `[청양 강수덕 · 사업] ${fullGz(ch)} · 사업 체질 ${B.score}점 · ${head}`;
    return {
      no: 7, seal: '七', id: 'business', title: '장사와 사업의 흐름', sub: `사업 체질 ${B.score}점 · 1인 ${solo} / 동업 ${coop} / 조직 ${org}`, teaser: `${B.score}점 — ${head}`, lead, score: B.score, premiumKey: 'business',
      blocks: [
        { h: '① 사업 체질 — 몇 점인고 하니', body: b1 },
        { h: '② 벌이는 재주 — 판을 여는 힘', body: earn },
        { h: '③ 접는 재주 — 판을 접는 힘', body: closeT },
        { h: '④ 기운이 부딪칠 때 — 판을 흔드는 충돌 조합', body: clashHtml, premium: true },
        { h: '⑤ 현금흐름과 계약 — 새는 자리', body: cash, premium: true },
        { h: '⑥ 동업과 사람 — 누구를 곁에 둬야 하나', body: people, premium: true },
        { h: '⑦ 지금 2026~2027 — 계속해도 되나', body: now, premium: true },
        { h: '⑧ 업종과 확장 시기', body: b7, premium: true }
      ],
      rx, summary
    };
  }

  // ============================================================
  // 8. 자식복과 가족운
  // ============================================================
  function family(ch) {
    const s = ch.saju, ds = s.d.s, prof = ch.prof, c = prof.counts, detail = prof.detail;
    const isF = s.gender === 'F';
    const childStar = isF ? '식상' : '관성';
    const childCount = c[childStar];
    const h = s.h;
    const hB = h ? SD.getTenGod(ds, BRANCH_MAIN_STEM[h.b]) : null;
    const hS = h ? SD.getTenGod(ds, h.s) : null;
    const hRel = h ? ch.rels.filter(r => r.pairLabel.includes('시지')) : [];
    const hShin = ch.shinsal.filter(x => x.where.includes('시주')).map(x => x.name);
    const hGm = ch.gongmang.hits.includes('시지');
    // 자식 기운 (여: 식신=딸, 상관=아들 / 남: 정관=딸, 편관=아들)
    const sonC = isF ? detail['상관'] : detail['편관'];
    const dauC = isF ? detail['식신'] : detail['정관'];
    const parentIn = c.인성, parentJa = c.재성, sib = c.비겁;

    let head;
    if (!h) head = '시주를 몰라 자식 자리가 비어 있다 — 알면 그 칸이 채워진다';
    else if (hGm) head = '자식 자리에 구멍이 뚫려 있다';
    else if (hShin.includes('역마살')) head = '자식은 먼 데서 자란다';
    else if (childCount >= 2) head = '자식 인연은 깊은데, 걱정도 그만큼 깊다';
    else if (childCount === 0) head = '자식 별이 원국에 없다';
    else head = '자식 걱정을 끊고 나를 챙겨야 하는 팔자';
    const lead = `자식·가족운 <b>${ch.fam.score}점</b> — ${head}`;

    // ① 자식 자리
    let seat;
    if (!h) seat = `<p>태어난 시를 몰라서 <b>시주(자식·말년 자리)</b>를 못 봤다. 다만 자식 별은 원국에 <b>${isF ? '식상' : '관성'} ${childCount}개</b>가 있으니 ${childCount >= 2 ? '인연은 깊다.' : childCount === 1 ? '한 명이면 그 한 명에게 모든 정이 쏠린다.' : '자식 별은 운에서 들어온다.'} 시를 알려 주면 자식 자리까지 풀어 준다.</p>`;
    else seat = `<p><b>시주 ${gz(h)} (${hS}·${hB} · ${ch.unseong.hB})</b>가 자식 자리다. ${hB === '식신' || hB === '상관' ? '자식 자리에 재주 기운이 앉았다 — 자식이 말·재주가 있고, 내가 재주로 먹여 살린다.' : hB === '편관' || hB === '정관' ? '자식 자리에 규율이 앉았다 — 자식이 똑 부러지고, 내가 잔소리를 안 하려야 안 한다.' : hB === '편재' || hB === '정재' ? '자식 자리에 돈이 앉았다 — 자식이 돈을 내게 주거나, 내가 자식에게 돈을 쓴다.' : hB === '비견' || hB === '겁재' ? '자식 자리에 내 동상이 앉았다 — 자식과 내가 친구 같지만 자존심 싸움을 한다.' : '자식 자리에 보호 기운이 앉았다 — 자식이 나를 감싸 주는데, 그 보호가 지나치면 내가 잠긴다.'}</p>`;
    if (h) {
      if (hGm) seat += `<p class="hit"><b>시지가 공망이다.</b> 자녀나 노후 기대에 매달리면 허망하다. 자식에게 다 바치지 말고, 노후 자산·취미·자립 기반을 일찍 따로 챙겨 둬야 말년이 편하다.</p>`;
      if (hRel.some(r => r.type === '충')) seat += `<p>시지에 <b>충</b> — 자식과 생각이 정반대다. 자식이 멀리 가고 싶어 한다 — 잡으면 멀어지고, 놓으면 돌아온다.</p>`;
      if (hRel.some(r => r.type === '육합' || r.type === '반합')) seat += `<p>시지에 <b>합</b> — 자식과 정이 끈끈하다.</p>`;
      if (hShin.length) seat += `<p>시주에 붙은 살: <b>${hShin.join(' · ')}</b>.</p>`;
    }

    // ② 자식의 기운
    const childTHead = `<p><b>아들 기운 ${sonC} · 딸 기운 ${dauC}</b> — ${isF ? '식신은 딸, 상관은 아들' : '정관은 딸, 편관은 아들'}로 본다. ${sonC + dauC === 0 ? '원국엔 자식 별이 안 보인다. 자식 인연은 운에서 온다.' : sonC > dauC ? '아들 기운이 더 세다.' : dauC > sonC ? '딸 기운이 더 세다.' : '아들·딸 기운이 고루 섞였다.'} ${childCount >= 3 ? '다만 너무 많으면 그래서 더 바빠진다.' : ''}</p>`;
    let childT = childTHead + `<p>${childCount >= 2 ? '자식 인연은 깊다. 자녀가 제 주관이 뚜렷하고 재주가 살아 있다. 기준을 높게 잡고 다그치기보다 믿고 지켜봐 줄수록 커서 든든한 내 편이 된다.' : childCount === 1 ? '자식 하나에 정이 다 쏠린다. 그 한 명에게 기대가 무거워지지 않게, 네 삶을 따로 가져라.' : '자식에게 기대를 크게 표현하진 않아도 속으로는 책임감이 깊다. 훈육보다 짧은 칭찬과 대화가 관계를 부드럽게 만든다.'}</p>`;
    if (hShin.includes('역마살')) childT += `<p><b>역마살</b>이 시주에 있다 — 자식은 먼 데서 자라거나 멀리 나가 산다. 붙잡지 마라. ${ch.fam.score >= 60 ? '멀리 있어도 정은 남는다.' : '가까이 오면 부딪히고, 멀리 있으면 그립다.'}</p>`;

    // ③ 자식 걱정 끊는 법
    const worry = [];
    if (childCount >= 2) worry.push('자식이 둘 이상이면 <b>한 명에게 기대를 다 쏟지 마라</b> — 그 한 명이 먼저 지친다.');
    if (hGm) worry.push('자식에게 <b>노후를 기대하지 마라</b> — 기대하는 만큼 서운해진다. 노후는 내가 따로 준비해라.');
    if (detail['상관'] >= 1) worry.push('말이 세다 — <b>자식의 자존심을 공개적으로 긁지 마라.</b> 한 번 상처가 오래 간다.');
    if (c.관성 >= 3) worry.push('잔소리·통제가 자식에게는 벽으로 느껴진다 — 한 번 말한 것은 두 번 말하지 마라.');
    if (c.인성 >= 2) worry.push('생각만 많아 밤에 잠 못 이룬다 — 걱정은 <b>자식이 할 일</b>이지 네가 대신하는 게 아니다.');
    if (!worry.length) worry.push('걱정이 하나도 없으면 그게 더 불안하다. 하지만 지금은 “자식 걱정을 그만큼 했으면, 인제 자식도 니 걱정을 좀 해야 되는 거 아녀?” 할 때다.');
    const worryHtml = `<ul>${worry.map(w => `<li>${w}</li>`).join('')}</ul><p class="hit">한 줄로 — 자식 걱정을 그만큼 했으면, 인제 자식도 니 걱정을 좀 해야 되는 거 아녀? 네가 편해야 자식도 편해진다.</p>`;

    // ④ 부모·형제 거리
    const famT = `<ul class="relist">
      <li><b>어머니(인성 ${parentIn}개)</b> — ${parentIn === 0 ? '원국에 인성이 없다. 어머니·집의 감싸는 기운을 일찍 잃었거나, 어릴 적부터 네가 어른 노릇을 했다.' : parentIn >= 2 ? '어머니·집의 보호가 깊다. 다만 그 감싸는 손이 자꾸 기운을 잡아당긴다 — “내가 알아서 한다”를 익혀라.' : '어머니와의 인연은 무난하다. 효자·효녀 소리는 듣는다.'}</li>
      <li><b>아버지·돈(재성 ${parentJa}개)</b> — ${parentJa === 0 ? '원국에 재성이 없다. 아버지와의 인연이 옅거나, 돈·현실을 일찍부터 혼자 감당했다.' : parentJa >= 2 ? '현실 감각이 아버지에게서 왔다. 돈 얘기가 가족 사이에 자주 나온다.' : '아버지의 기운은 무난하다.'}</li>
      <li><b>형제·자매(비겁 ${sib}개)</b> — ${sib === 0 ? '원국에 비겁이 없다. 형제·친구와 담을 쌓고 혼자서 다 해결하려 든다.' : sib >= 3 ? '형제·친구가 많다. 그런데 그만큼 돈·부탁·시비도 많다. 정은 주되 돈은 주지 마라.' : '형제·친구가 소소하게 곁에 있다.'}</li>
    </ul>`;

    const rx = childCount === 0 ? '자식 걱정보다 내 노후·건강을 먼저 챙겨라.' : hGm ? '자식에게 기대지 말고, 노후를 따로 준비해라.' : '자식 걱정을 끊고, 네가 먼저 웃어라.';
    const summary = `[청양 강수덕 · 자식·가족] ${fullGz(ch)} · ${ch.fam.score}점 · ${head}`;
    return {
      no: 8, seal: '八', id: 'family', title: '자식복과 가족운', sub: `자식·가족운 ${ch.fam.score}점 · ${isF ? '식상(자식)' : '관성(자식)'} ${childCount}개`, teaser: `${ch.fam.score}점 — ${head}`, lead,
      blocks: [
        { h: '① 자식 자리(시주) — 무엇이 앉았나', body: seat },
        { h: '② 자식의 기운 — 아들·딸, 그리고 인연', body: childT },
        { h: '③ 자식 걱정 끊는 법', body: worryHtml },
        { h: '④ 부모·형제와의 거리', body: famT }
      ], rx, summary
    };
  }

  // ============================================================
  // 9. 앞으로 10년의 대운
  // ============================================================
  const DAEUN_TAG = {
    '비견': '내 이름 걸고 서는 판 — 혼자 하면 되지만 사람 들이면 나뉜다', '겁재': '사람·경쟁이 끼어드는 판 — 돈이 새고 판이 시끄럽다',
    '식신': '재주가 드러나는 판 — 꾸준히 하면 이름과 돈이 붙는다', '상관': '입과 재능이 터지는 판 — 말을 조심하면 크게 오른다',
    '편재': '큰 돈이 흐르는 판 — 벌되 지키는 게 더 중요하다', '정재': '꼬박꼬박 쌓이는 판 — 들어온 돈을 묶어 두면 자산이 된다',
    '편관': '압박·승부의 판 — 무섭지만 버티면 자리가 오른다', '정관': '명예·자리의 판 — 책임이 무거워진다',
    '편인': '낯선 길·배움의 판 — 직관이 날카롭지만 외로워진다', '정인': '배움·문서·집의 판 — 자격과 자리가 붙는다'
  };
  function daeun(ch) {
    const s = ch.saju, ds = s.d.s, c = ch.prof.counts, ys = ch.yongsin;
    const cur = ch.curDaeun, best = ch.bestDaeun, list = ch.daeunList;
    const curIdx = list.findIndex(d => d.idx === cur.idx);
    const curRels = [];
    [['년지', s.y.b], ['월지', s.m.b], ['일지', s.d.b]].concat(s.h ? [['시지', s.h.b]] : []).forEach(([lab, br]) => {
      SD.branchRelBetween(cur.branch, br).forEach(r => curRels.push(`${lab} ${r}`));
    });
    const lead = `지금 <b>${cur.age}~${cur.age + 9}세 ${gz(cur)} 대운</b>(${cur.tenS}/${cur.tenB}, ${cur.score}점) — ${cur.score >= 70 ? '잡아야 할 판' : cur.score >= 55 ? '다지는 판' : '버텨야 할 판'}`;
    const head = lead;

    // ① 지금 서 있는 대운
    let now = `<p><b>${cur.age}~${cur.age + 9}세 (${cur.year}~${cur.year + 9}년) · ${gz(cur)} · ${cur.tenS}/${cur.tenB} · ${cur.unseong}</b></p>`;
    now += `<p>${DAEUN_TAG[cur.tenS]}이고, 땅은 <b>${cur.tenB}</b> — ${DAEUN_TAG[cur.tenB]}.</p>`;
    if (curRels.length) now += `<p>내 원국과는 <b>${[...new Set(curRels)].join(' · ')}</b>이 걸려 있다. ${curRels.some(r => r.includes('충')) ? '충이 들어온 10년 — 이사·사업 전환·관계 재편이 활발하다. 무리한 확장보다 정리가 먼저다.' : curRels.some(r => r.includes('합')) ? '합이 들어온 10년 — 사람이 들어오고 판이 커진다.' : '형·파·해가 걸려 있다 — 가까운 사람과의 마찰과 서류·건강을 꼼꼼히 챙겨라.'}</p>`;
    now += `<p>${cur.score >= 70 ? '지금이 <b>잡아야 할 판</b>이다. 벌이고 키우고 내 이름을 걸어라. 이 10년을 지나면 같은 기회가 오지 않는다.' : cur.score >= 55 ? '나쁘지 않다. 다만 큰 승부보다 내 전문성·신용을 다지는 쪽으로 써라.' : '지금은 <b>버텨야 할 판</b>이다. 무리한 확장·차용·투자는 금지. 기존 판을 지키고 몸을 챙겨라.'}</p>`;
    if (cur.tenS === '겁재' || cur.tenB === '겁재' || cur.tenS === '비견' || cur.tenB === '비견') now += `<p class="hit">비겁이 들어온 대운 — 지인·동업자·경쟁자에게 돈이 샌다. 보증·동업·빌려주기는 절대 하지 마라.</p>`;

    // ② 타임라인
    let tl = '<div class="daeun-line">';
    list.forEach((du, i) => {
      const isCur = i === curIdx;
      tl += `<div class="du-card ${isCur ? 'cur' : ''} ${du.score >= 68 ? 'good' : du.score < 45 ? 'bad' : ''}">
        <div class="du-age">${du.age}~${du.age + 9}세 <em>${du.year}년~</em>${isCur ? ' <span class="du-now">지금</span>' : ''}</div>
        <div class="du-gz">${gz(du)}</div>
        <div class="du-ten">${du.tenS} · ${du.tenB} · ${du.unseong}</div>
        <div class="du-bar">${meter(du.score)}<b>${du.score}</b></div>
        <div class="du-tag">${DAEUN_TAG[du.tenS]}</div>
      </div>`;
    });
    tl += '</div>';

    // ③ 앞으로 10년 — 꺾이는 해·잡아야 할 해
    const yrs = ch.years.filter(y => y.year >= 2026 && y.year <= 2036);
    const good = yrs.filter(y => y.score >= 62).sort((a, b) => b.score - a.score);
    const bad = yrs.filter(y => y.score <= 42).sort((a, b) => a.score - b.score);
    let ten = `<p><b>잡아야 할 해</b> — 이 해에 계약·이사·새 판·큰 결정을 걸어라.</p>`;
    if (good.length) ten += `<ul>${good.slice(0, 4).map(y => `<li><b>${y.year}년 ${gz(y)}</b> (${y.tenS}·${y.tenB}, ${y.score}점) — ${y.isGuiin ? '천을귀인이 붙었다. ' : ''}${y.hits.yuk.includes('일지') || y.hits.banhap.includes('일지') ? '일지와 합이 걸린다. ' : ''}${y.hits.chung.length ? '다만 ' + y.hits.chung[0] + ' 충이 있으니 그 자리만 조심해라. ' : ''}${y.score >= 70 ? '이 10년 중 제일 좋은 해다.' : '무난히 잡을 수 있다.'}</li>`).join('')}</ul>`;
    else ten += `<p>10년 안에 눈에 띄게 트이는 해는 없다 — 지금 대운을 버티며 씨앗을 뿌려야 한다.</p>`;
    ten += `<p><b>꺾이는 해</b> — 이 해엔 욕심내지 말고 방어해라.</p>`;
    if (bad.length) ten += `<ul>${bad.slice(0, 4).map(y => `<li><b>${y.year}년 ${gz(y)}</b> (${y.tenS}·${y.tenB}, ${y.score}점) — ${y.hits.chung.length ? y.hits.chung[0] + ' 충: 이사·관계·건강이 흔들린다. ' : ''}${y.gongmangHit ? '공망: 기대한 수익·회수는 반이 안 온다. ' : ''}${y.samjae ? y.samjae.phase + ': ' : ''}${y.nine ? '아홉수: 마음이 흔들린다. ' : ''}큰 계약·차용·보증 금지.</li>`).join('')}</ul>`;
    else ten += `<p>10년 안에 크게 꺾이는 해는 없다. 다만 해마다 한 번씩은 조심할 달이 있다.</p>`;
    ten += `<p><b>대운이 바뀌는 해:</b> ${list.filter(d => d.idx > cur.idx).slice(0, 2).map(d => `${d.year}년 무렵 (${d.age}세)`).join(', ')} — 대운이 바뀌는 해에는 이사·이직·관계 정리가 따라온다. 그 전 1~2년에 미리 준비해라.</p>`;

    // ④ 처방
    const best2 = list.slice().sort((a, b) => b.score - a.score)[0];
    const worst2 = list.slice().sort((a, b) => a.score - b.score)[0];
    const rxHtml = `<p><b>평생 제일 좋은 대운:</b> ${best2.age}~${best2.age + 9}세(${best2.year}년~) ${gz(best2)} (${best2.score}점) — ${DAEUN_TAG[best2.tenS]}. 그때 벌여 놓은 씨앗을 미리 준비해라.</p>
      <p><b>제일 조심할 대운:</b> ${worst2.age}~${worst2.age + 9}세(${worst2.year}년~) ${gz(worst2)} (${worst2.score}점) — ${DAEUN_TAG[worst2.tenS]}. 그 판에 들어가면 큰 확장·차용·이사는 미뤄라.</p>
      <p class="rxline">할매의 한 줄 — ${cur.score >= 70 ? '지금이 네 10년 중 잡아야 할 판이다. 벌이고 키워라.' : cur.score >= 55 ? '서두르지 말고 다져라. 다음 대운이 이 길을 이어받는다.' : '지금은 버티는 판이다. 몸과 기존 판만 지켜라.'}</p>`;

    const summary = `[청양 강수덕 · 10년 대운] ${fullGz(ch)} · 현재 ${cur.age}~${cur.age + 9}세 ${gz(cur)}(${cur.score}점) · 황금기 ${best2.age}~${best2.age + 9}세 ${gz(best2)}(${best2.score}점)`;
    return {
      no: 9, seal: '九', id: 'daeun', title: '앞으로 10년의 대운', sub: `지금 ${cur.age}~${cur.age + 9}세 ${gz(cur)} · ${cur.score}점`, teaser: `${cur.score}점 ${cur.score >= 70 ? '잡아야 할 판' : cur.score >= 55 ? '다지는 판' : '버텨야 할 판'} · 황금기 ${best2.age}세 ${gz(best2)}`, lead, premiumKey: 'daeun',
      blocks: [
        { h: '① 지금 서 있는 대운', body: now },
        { h: '② 대운 타임라인 — 평생 10년의 물줄기', body: tl, raw: true },
        { h: '③ 앞으로 10년 — 꺾이는 해·잡아야 할 해', body: ten, premium: true },
        { h: '④ 대운 처방 — 언제 벌고 언제 버틸고', body: rxHtml, premium: true }
      ],
      rx: cur.score >= 70 ? '지금이 네 10년 중 잡아야 할 판이다. 벌이고 키워라.' : cur.score >= 55 ? '서두르지 말고 다져라.' : '지금은 버티는 판이다. 몸과 기존 판만 지켜라.',
      summary
    };
  }

  /*__READINGS_PART4__*/

  SD.R = { esc, hashStr, pick, gz, gzk, nameOf, DM, TEN_MEAN, SHINSAL_INFO, pillarData, pillarBoard, ohBars, tenBars, meter, tag,
    firstSight, today, lifetime, year, money, love, match, business, family, daeun,
    worstMonth2027, monthStartSolar, TEN_OF_BRANCH, describeSeunHook, coreOneLiner, tenPlaces, placesStr, fullGz,
    REL_LABEL, SAL_STORY, GUIIN_STORY, forceCard,
    COMBO_INFO, allCombos, comboDetail, clashBlockFor, combosHTML, crisisCopy, breakCopy, crisisHookBlock, comboHookBlock, lifeCrisisBlocks, matchClashBlock,
    LUCKY_COLOR, LUCKY_DIR, LUCKY_NUM, LUCKY_HABIT, SURNAME_BY_EL, HEALTH_WEAK, HEALTH_OVER, scoreMeter, breakdown, deltaOf,
    _internal: { ohBluntOver, ohBluntZero, palaceBlunt, daeunBluntLine, finaleBlunt, gmBlunt, yongsinBlunt, relBlunt, buildRelBlunt, tenDistText, daeunTag: DAEUN_TAG } };
})(typeof window !== 'undefined' ? window : globalThis);
