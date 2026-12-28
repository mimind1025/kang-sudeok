/* ============================================================
   청양 수덕할머니 — 할매와 독대(대화) · 꿈풀이 · 편지함 (chat.js)
   · 대화: 사용자의 실제 원국 데이터에 근거한 규칙 기반 응답 엔진
   · 꿈풀이: 전통 해몽 사전 + 내 원국 기운을 엮은 직설 풀이
   · 편지함: 오늘 · 절기 · 생일 · 대운 편지
   의존: engine.js, readings.js
   ============================================================ */
(function (root) {
  'use strict';
  const SD = root.SD = root.SD || {};
  const R = SD.R;
  const STEMS = SD.STEMS, STEMS_HAN = SD.STEMS_HAN, BRANCHES = SD.BRANCHES, BRANCHES_HAN = SD.BRANCHES_HAN;
  const ANIMALS = SD.ANIMALS, STEM_EL = SD.STEM_EL, BRANCH_EL = SD.BRANCH_EL, BRANCH_MAIN_STEM = SD.BRANCH_MAIN_STEM;
  const TEN_GROUP = SD.TEN_GROUP;
  const hashStr = R.hashStr, pick = R.pick, gz = R.gz, nameOf = R.nameOf, DM = R.DM;

  /* ────────────────────────────────────────────────────────────────
     [Phase 2 · 상용 LLM 연동 포인트]
     이 파일의 chatReply() 는 프론트 자체 규칙 엔진이다.
     상용 출시 때는 아래 askRemoteLLM() 으로 그대로 갈아끼우면 된다.
     - 프론트엔드에 LLM API 키를 절대 넣지 말 것 (백엔드 프록시 경유)
     - context 에는 원국·십성·용신·대운·세운 등 이미 계산된 사실만 넣는다.
     ──────────────────────────────────────────────────────────────── */
  const USE_REMOTE_LLM = false;
  function askRemoteLLM(question, context) {
    return fetch('api/sudeok-chat', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question: question, context: context })
    }).then(function (r) { if (!r.ok) throw new Error('sudeok-chat proxy error'); return r.json(); }).then(function (d) { return d.answer; });
  }

  // ============================================================
  // 1. 독대 — 인사 · 질문 칩 · 응답 엔진
  // ============================================================
  function chatGreeting(ch) {
    const s = ch.saju, ds = s.d.s, prof = ch.prof;
    const sal = ch.shinsalClass.sal[0], gu = ch.shinsalClass.guiin[0];
    const nm = (ch.person && ch.person.name) ? String(ch.person.name).trim() : '';
    const paras = [];
    paras.push(`왔냐${nm ? ', ' + nm : ''}.`);
    paras.push(`${R.fullGz(ch)}… 기둥은 잘 앉아 있구먼. ${DM[ds].title.split('·')[0].trim()}에 ${prof.strength} — ${sal ? `어허, ${sal.name}이 서려 있구나. ` : ''}${gu ? `${gu.name}이 붙어 있으니 그 살도 함부로 못 하겠네.` : (sal ? '' : '살도 귀인도 크게 드러난 건 없구나.')}`.replace(/\s+$/, ''));
    paras.push(`뭣이 그리 궁금해서 왔어. 돈이여, 사람이여, 아니면 앞으로 살아갈 일이 걱정인 겨? 아래 칩을 눌러도 되고, 직접 물어도 된단다.`);
    return paras;
  }

  function chatChips(ch) {
    const s = ch.saju, c = ch.prof.counts, sal = ch.shinsalClass.sal, gu = ch.shinsalClass.guiin;
    const chips = [];
    if (sal[0]) chips.push({ label: `${sal[0].name}이 뭔지 풀어 봐`, q: `${sal[0].name}이 뭐여? 내 팔자에서 어디에 서 있어?` });
    if (gu[0]) chips.push({ label: `${gu[0].name}은 어디에 쓰는 겨?`, q: `${gu[0].name}이 내 팔자에서 어떤 일을 해?` });
    chips.push({ label: '올해 조심할 달이 언제여?', q: '올해 조심할 달이 언제여?' });
    chips.push({ label: '내 돈, 왜 자꾸 새는 겨?', q: '내 돈은 왜 자꾸 새는 겨?' });
    chips.push({ label: '내 인연은 언제 들어와?', q: '내 인연은 언제 들어와?' });
    if (ch.gongmang.hits.length) chips.push({ label: '공망이 어디에 걸렸어?', q: '내 공망이 어디에 걸렸어?' });
    chips.push({ label: '지금 대운, 뭘 해야 하나?', q: '지금 대운에 뭘 해야 하나?' });
    chips.push({ label: '2027년에 큰 결정 해도 되나?', q: '2027년에 큰 결정 해도 되나?' });
    if (c.비겁 >= 2) chips.push({ label: '왜 사람한테 자꾸 데이지?', q: '왜 사람한테 자꾸 데이지?' });
    if (c.관성 >= 2) chips.push({ label: '몸은 어디를 제일 조심해?', q: '몸은 어디를 제일 조심해?' });
    // 중복 제거 후 6~8개
    const seen = new Set(); const out = [];
    chips.forEach(x => { if (!seen.has(x.q)) { seen.add(x.q); out.push(x); } });
    return out.slice(0, 8);
  }

  // ---- 의도 분류 ----
  const INTENTS = [
    ['money', /(돈|재물|수입|월급|투자|복권|횡재|금전|저축|빚|대출|목돈|새는|새냐|새는 겨)/],
    ['biz', /(사업|장사|창업|가게|매장|확장|동업|계약|오픈|폐업|접어|내 일|직장|일이 잘|커리어)/],
    ['love', /(연애|인연|남자|여자|결혼|배우자|애인|재혼|썸|짝|이성|고백|사랑|남편|아내)/],
    ['child', /(자식|아들|딸|아이|자녀|아기)/],
    ['family', /(부모|어머니|아버지|형제|자매|가족|엄마|아빠|시댁|형님)/],
    ['health', /(건강|병|아프|수술|몸이|몸은|잠|불면|다이어트|혈압|소화|기력)/],
    ['move', /(이사|이직|옮겨|옮길|차 사|집 사|집을|주택|부동산)/],
    ['daeun', /(대운|10년|십년|황금기|언제.*트|언제.*풀|운.*언제 열)/],
    ['month', /(조심할 달|조심할 달|몇 월|몇월|어느 달|어느달|월별|달이 조심)/],
    ['year', /(올해|내년|2026|2027|세운|삼재|아홉수|토정|한 해|신년|내년 운)/],
    ['shinsal', /(살이|귀인|신살|공망|도화|역마|화개|천을|백호|괴강|양인|귀문|원진|현침|홍염|학당|태극|금여|암록|고신|과숙|고란)/],
    ['personality', /(성격|나는 어떤|내가 어떤|말투|고집|버릇|내 장점|단점)/],
    ['people', /(사람|인간관계|친구|동료|데이|배신|사람이)/],
    ['ten', /(겁재|비견|상관|편관|아랫사람|직원|후배|동업자|동업|직장.?동료|배우자|옆에.?누가|누가.?돈|누가.?빼앗)/],
    ['why', /(왜.*안|왜.*힘들|안 풀|막혀|자꾸.*안|왜 이래|힘들어|지쳐)/],
    ['exam', /(시험|공부|자격|합격|자격증|학업)/],
    ['today', /(오늘|지금 기분|오늘운)/],
    ['dream', /(꿈)/],
    ['greet', /^(안녕|하이|누구|할매|어떻게 지내|와줬|왔어)/]
  ];
  function detectIntent(text) {
    for (const [id, re] of INTENTS) { if (re.test(text)) return id; }
    return 'general';
  }

  // ---- 응답 조각 도구 ----
  function curStr(ch) { return gz(ch.curDaeun); }
  function yrsAddr(ch) {
    const g = ch.years.filter(y => y.year >= 2027 && y.year <= 2032).sort((a, b) => b.score - a.score);
    return g.slice(0, 3);
  }
  function badYrs(ch) {
    const b = ch.years.filter(y => y.year >= 2027 && y.year <= 2032).sort((a, b) => a.score - b.score);
    return b.slice(0, 2);
  }
  function salSentence(ch) {
    const sal = ch.shinsalClass.sal, gu = ch.shinsalClass.guiin;
    const parts = [];
    if (sal[0]) parts.push(`네 기둥에 <b>${sal[0].name}</b>이 ${sal[0].where.join('·')}에 서 있구먼`);
    if (gu[0]) parts.push(`${gu[0].name}이 ${gu[0].where.join('·')}에 붙어 있고`);
    return parts.join(', ');
  }

  // ---- 십성 개수 × 궁위(기둥) 사람 매칭 — 풀이 장부(readings.js)와 같은 잣대 ----
  //   년주: 집안·초년 / 월주: 직장 동료·동업자 / 일주(일지): 배우자·연인 / 시주: 아랫사람·직원·자식
  const PILLAR_WHO = { 년주: '어릴 적 집안·초년 사람', 월주: '직장 동료·동업자·거래처', 일주: '배우자·연인', 시주: '아랫사람·직원·후배·자식' };
  function tpOf(ch, ten) { return (R.tenSpots ? R.tenSpots(ch, ten) : []) || []; }
  function tpPillars(sp) { const out = []; sp.forEach(x => { const p = x.lab === '일지' ? '일주' : x.lab.indexOf('년') === 0 ? '년주' : x.lab.indexOf('월') === 0 ? '월주' : '시주'; if (out.indexOf(p) < 0) out.push(p); }); return out; }
  function tpLine(ch, ten) {
    const n = ch.prof.detail[ten], sp = tpOf(ch, ten);
    if (!n) return '';
    const labs = sp.map(x => x.lab).join('·');
    const who = tpPillars(sp).map(p => `${p}(${PILLAR_WHO[p]})`).join(', ');
    return `<b>${ten} ${n}개</b>가 <b>${labs}</b>에 박혀 있어 — 그 자리가 ${who} 자리여`;
  }
  function tpTalk(ch, list) {
    const out = [];
    list.forEach(t => {
      const n = ch.prof.detail[t]; if (!n) return;
      const sp = tpOf(ch, t);
      const by = tpPillars(sp).map(p => (R.PEOPLE_TEN && R.PEOPLE_TEN[t] && R.PEOPLE_TEN[t].by) ? R.PEOPLE_TEN[t].by[p] : '').filter(Boolean);
      out.push(`<b>${t}</b>가 ${n}개(${sp.map(x => x.lab).join('·')}) — ${by.join(' ')}`);
    });
    return out;
  }

  // ---- 의도별 응답 ----
  function ansMoney(ch) {
    const c = ch.prof.counts, m = ch.money, prof = ch.prof, ys = ch.yongsin;
    const leak = m.rows.filter(r => r.delta < 0).sort((a, b) => a.delta - b.delta)[0];
    const p = [];
    p.push(`네 돈그릇은 <b>${m.score}점 · ${R.scoreBand(m.score).label}</b>(등급 ${m.grade} · ${R.scoreBand(m.score).desc})이여. ${c.재성 === 0 ? '원국에 재성이 없어서 돈이 손안에 머무는 통로가 안 뚫려 있구먼.' : `재성이 ${c.재성}개 있으니 돈 냄새는 맡지.`} ${c.식상 >= 2 ? `식상이 ${c.식상}개라 재주로 벌 줄도 알고.` : ''}`);
    if (leak) p.push(`그런데 새는 구멍이 확실하다 — <b>${leak.why}</b>. ${c.비겁 >= 2 ? '사람에게 먼저 새제. 동업·보증·빌려주기는 종이 없이는 절대 하지 마라.' : c.식상 >= 3 ? '흥이 오르면 지갑이 먼저 열리제. 쇼핑·과시·모임에서 나가는 돈을 한 달만 적어 봐라.' : '들어온 돈을 그대로 두지 말고 24시간 안에 쪼개라 — 쓸 돈·묶을 돈·잃어도 될 돈.'}`);
    else p.push(`딱히 큰 구멍은 없어. 대신 들어오는 구멍도 좁지 — 한 우물을 깊게 파는 수밖에 없어.`);
    const g = yrsAddr(ch);
    p.push(`돈이 들어오는 해는 <b>${g.map(y => y.year + '년 ' + gz(y)).join(', ')}</b>이여. ${g[0].year === 2027 ? '내년 2027 정미년부터 돈이 움직여.' : `${g[0].year}년 ${gz(g[0])}에 목돈이 제일 크게 움직인단 말여.`} 그 전까지는 <b>${ys.yong}</b> 기운이 붙는 일·사람을 곁에 둬라.`);
    const gSp = tpOf(ch, '겁재'), bSp = tpOf(ch, '비견');
    if (gSp.length) p.push(`돈을 들고 가는 사람부터 짚어 줄게 — ${tpLine(ch, '겁재')}. ${tpPillars(gSp).map(x => PILLAR_WHO[x]).join('·')} 중에 하나가 네 돈을 먼저 챙긴단 말여. 지분·보증·공동명의는 안 주고, 거래는 계좌로만 해라.`);
    else if (bSp.length) p.push(`겁재는 0개여 — 대놓고 가져가는 사람은 드물어. 다만 ${tpLine(ch, '비견')} — “같이 하자”는 말에 돈이 나뉘니 친구와 돈은 섞지 마라.`);
    if (c.재성 >= 1 && (c.비겁 >= 1 || leak)) p.push(`할매가 한 마디 하지. “<b>돈복은 있는디 돈이 너한테 오래 머물지를 않는구먼. 돈한테도 정 붙일 시간을 좀 줘 봐.</b>”`);
    return p;
  }
  function ansBiz(ch) {
    const c = ch.prof.counts, B = ch.biz, y26 = ch.seun[2026], y27 = ch.seun[2027];
    const p = [];
    p.push(`사업 체질은 <b>${B.score}점 · ${R.scoreBand(B.score).label}</b>이여. ${c.관성 === 0 ? '관성이 없어서 접는 재주가 없어 — 시작은 잘 하는디 손절을 못 하지.' : c.관성 >= 3 ? '관성이 세서 규율은 좋은디, 남을 못 견디고 혼자 짐을 지제.' : '접는 기준은 있으니 숫자로 선을 그어 두면 돼.'}`);
    if (c.비겁 >= 3) p.push(`그리고 <b>비겁이 ${c.비겁}개</b>다. 동업은 네 팔자에 제일 나쁜 선택이여. 사람 들이지 말고 혼자 해라.`);
    else p.push(`사람을 쓸 때는 “정”이 아니라 “시스템”으로 굴려라. 감정이 섞이면 반드시 돈 문제가 되제.`);
    { const gSp = tpOf(ch, '겁재'), bSp = tpOf(ch, '비견');
      if (gSp.length) p.push(`그리고 ${tpLine(ch, '겁재')} — ${tpPillars(gSp).map(x => PILLAR_WHO[x]).join('·')} 쪽에서 네 공이랑 거래처가 샐 수 있어. 월주에 있으면 동업자·거래처, 시주에 있으면 직원·후배를 조심해라.`);
      else p.push(`겁재는 0개여 — 동업으로 크게 뜯길 자리는 아니여. 다만 ${bSp.length ? tpLine(ch, '비견') + ' — 라이벌과 역할을 나눠라.' : '혼자 해도 되는 팔자니 욕심내지 말고 한 점포만 하라.'}`); }
    p.push(`지금 <b>2026 병오년 ${y26.score}점</b>, 내년 <b>2027 정미년 ${y27.score}점</b>이여. ${y26.score >= 58 ? '올해는 밀어붙일 만해.' : '올해는 지키는 해여. 확장·차용은 피해라.'} ${y27.score >= 62 ? '내년은 잡아야 할 해 — 새 계약·점포·상품을 내년에 맞춰라.' : y27.score >= 48 ? '내년은 평년이여 — 기존 고객을 단단히 묶어라.' : '내년은 꺾이는 해여 — 확장 금지, 기존 판만 지켜라.'}`);
    return p;
  }
  function ansLove(ch) {
    const s = ch.saju, isF = s.gender === 'F', c = ch.prof.counts, detail = ch.prof.detail;
    const starGroup = isF ? '관성' : '재성';
    const star = ch.love.star;
    const p = [];
    if (star === 0) p.push(`네 원국엔 <b>${isF ? '관성(남자 별)' : '재성(여자 별)'}</b>이 하나도 없어. ${isF ? '남자가 없어서가 아니라, 네가 혼자 다 해결하며 살아서 남자가 들어올 틈이 없다는 것이여.' : '여자가 없어서가 아니라, 눈에 차는 사람이 손에 안 잡히는 것이여.'} 이 별은 운에서 오제.`);
    else p.push(`네 사주엔 <b>${isF ? '관성' : '재성'} ${star}개</b>가 있어. ${isF && detail['편관'] >= 1 && detail['정관'] >= 1 ? '그런디 정관·편관이 둘 다 있어(관살 혼잡) — 착한 양반도, 매운 양반도 다 붙는디 정작 마음 붙일 사람은 없지.' : isF ? (detail['정관'] >= 1 ? '바르고 자리 있는 사람이 인연이다. 화려하지 않아도 손이 따뜻한 사람.' : '카리스마 있고 밀어붙이는 사람에게 약하다. 다만 그 사람이 너를 누르면 빨리 손절해라.') : (detail['정재'] >= 1 ? '알뜰하고 셈 밝은 사람이 인연이다.' : '화려하고 인기 있는 사람에게 약한데, 그런 사람은 대개 남이 먼저 잡아 놨다.')}`);
    const hits = ch.years.filter(y => y.year >= 2027 && y.year <= 2032 && (TEN_GROUP[y.tenS] === starGroup || TEN_GROUP[y.tenB] === starGroup || y.hits.yuk.includes('일지') || y.hits.banhap.includes('일지')));
    if (hits.length) p.push(`인연이 들어오는 해는 <b>${hits.slice(0, 3).map(y => y.year + '년 ' + gz(y)).join(', ')}</b>이여. ${hits[0].hits.yuk.includes('일지') ? '그 해 일지에 합이 걸려 사람이 붙는단 말여.' : '그 해 이성 별이 직접 들어온단 말여.'}`);
    else p.push(`내년·내후년엔 이성 별이 직접 들어오진 않아. 소개보다 일·배움 자리에서 천천히 붙는 쪽이 맞아.`);
    { const dB2 = SD.getTenGod(s.d.s, SD.BRANCH_MAIN_STEM[s.d.b]); const dS = SD.BRANCHES[s.d.b];
      p.push(`배우자 자리(일지 ${dS})에는 <b>${dB2}</b>가 앉아 있어 — 그 자리 사람은 배우자·연인이여. ${tpOf(ch, '겁재').some(x => x.lab === '일지') ? '그런디 일지에 겁재가 박혀 있어 — 가장 가까운 사람이 네 것을 같이 쓰려 드는 자리니 셈은 따로 둬라.' : tpOf(ch, '비견').some(x => x.lab === '일지') ? '일지에 비견이 앉았어 — 친구처럼 편한디, 둘 다 고개를 안 숙여 결정 하나에 부딪힌다.' : ''}`);
      const stSp = isF ? tpOf(ch, '정관').concat(tpOf(ch, '편관')) : tpOf(ch, '정재').concat(tpOf(ch, '편재'));
      if (stSp.length) p.push(`이성 별은 ${stSp.map(x => x.lab + '(' + x.ten + ')').join('·')}에 앉아 있어 — ${tpPillars(stSp).map(x => PILLAR_WHO[x]).join('·')} 쪽에서 인연이 들어온단 말여.`); }
    p.push(`인연운은 <b>${ch.love.score}점 · ${R.scoreBand(ch.love.score).label}</b>이여. 그 양반이 니 인연인지 묻기 전에 — <b>니가 그 양반한테 사람대접은 받고 사는지부터 봐.</b>`);
    const gwL2 = R.gaewoon(ch); p.push(`개운 한 줄 — ${gwL2.line}`);
    return p;
  }
  function ansChild(ch) {
    const c = ch.prof.counts, isF = ch.saju.gender === 'F';
    const childStar = isF ? '식상' : '관성';
    const n = c[childStar];
    const p = [];
    p.push(`네 자식·가족운은 <b>${ch.fam.score}점 · ${R.scoreBand(ch.fam.score).label}</b>이여. 자식 별은 <b>${isF ? '식상' : '관성'} ${n}개</b>이여. ${n >= 2 ? '인연은 깊어. 자식이 제 주관이 뚜렷하고 재주가 살아 있지.' : n === 1 ? '한 명에게 정이 다 쏠리제 — 그 한 명에게 기대가 무거워지지 않게 네 삶을 따로 가져라.' : '원국엔 자식 별이 없어 운에서 들어온단 말여.'}`);
    if (ch.gongmang.hits.includes('시지')) p.push(`시지가 <b>공망</b>이여. 자식·노후 기대에 매달리면 허망해. 노후 자산은 따로 챙겨 둬라.`);
    p.push(`자식 걱정을 그만큼 했으면 인제 자식도 네 걱정을 좀 해야 되는 거 아녀? 네가 편해야 자식도 편해진단 말여.`);
    return p;
  }
  function ansFamily(ch) {
    const c = ch.prof.counts;
    const p = [];
    p.push(`인성(어머니·집 보호) <b>${c.인성}개</b> · 재성(아버지·돈) <b>${c.재성}개</b> · 비겁(형제·친구) <b>${c.비겁}개</b>여.`);
    p.push(`${c.인성 === 0 ? '원국에 인성이 없어 어릴 적부터 혼자 어른 노릇을 했제.' : c.인성 >= 2 ? '집의 보호가 깊은디, 그 감싸는 손이 자꾸 너를 잡아당겨 — “내가 알아서 한다”를 익혀라.' : '집과의 인연은 무난해.'} ${c.비겁 >= 3 ? '형제·친구가 많아 정은 주되 돈은 주지 마라.' : c.비겁 === 0 ? '형제·친구와 담을 쌓고 혼자 해결하려 든다.' : ''}`);
    p.push(`가족일수록 <b>선</b>을 그어라. 가까운 사이에서 서운함이 제일 오래 간단 말여.`);
    return p;
  }
  function ansHealth(ch) {
    const oh = ch.saju.oh;
    const weak = SD.EL_ORDER.filter(e => oh[e] === 0)[0] || SD.EL_ORDER.slice().sort((a, b) => oh[a] - oh[b])[0];
    const over = SD.EL_ORDER.slice().sort((a, b) => oh[b] - oh[a])[0];
    const p = [];
    p.push(`네 사주에서 제일 얇은 기운은 <b>${weak}</b>이여. ${R.HEALTH_WEAK[weak]} ${oh[over] >= 3 ? `그리고 <b>${over}</b>가 넘쳐서 ${R.HEALTH_OVER[over]}` : ''}`);
    p.push(`${ch.gongmang.hits.length ? '공망이 걸린 자리도 함께 챙겨 봐야 해. ' : ''}술·밤·화를 멀리하고 <b>${ch.yongsin.yong}</b> 기운이 붙는 음식·운동·시간을 가까이 해라.`);
    const gwH = R.gaewoon(ch); p.push(`개운 한 줄 — ${gwH.line}`);
    return p;
  }
  function ansDaeun(ch) {
    const cur = ch.curDaeun, best = ch.bestDaeun, c = ch.prof.counts;
    const p = [];
    p.push(`지금 네가 서 있는 건 <b>${cur.age}~${cur.age + 9}세 ${gz(cur)} 대운</b> — ${cur.tenS}·${cur.tenB}, <b>${cur.score}점 · ${R.scoreBand(cur.score).label}</b>(${R.scoreBand(cur.score).desc})이여. ${R._internal.daeunTag[cur.tenS]}.`);
    p.push(`${cur.score >= 70 ? '이건 잡아야 할 판이여. 벌이고 키우고 내 이름을 걸어라.' : cur.score >= 55 ? '나쁘지 않은 판이여. 큰 승부보다 내 전문성·신용을 다지는 쪽으로 써라.' : '버텨야 할 판이여. 무리한 확장·차용·투자는 금지. 몸과 기존 판만 지켜라.'} ${cur.tenS === '겁재' || cur.tenB === '겁재' || cur.tenS === '비견' ? '비겁이 들어온 대운이라 사람한테 돈이 샌다. 보증·동업·빌려주기는 절대 하지 마라.' : ''}`);
    p.push(`평생 제일 좋은 대운은 <b>${best.age}~${best.age + 9}세(${best.year}년~) ${gz(best)}</b>, ${best.score}점 · ${R.scoreBand(best.score).label}이여. ${R._internal.daeunBluntLine(ch, best)}`);
    return p;
  }
  function ansMonth(ch) {
    const wm = R.worstMonth2027(ch);
    const c = ch.prof.counts;
    const tips = [];
    tips.push(`2027 정미년에서 가장 조심할 달은 <b>${wm.label}</b>이여 — 거기서 네 <b>${wm.hit}</b>가 걸리제.`);
    const y26 = ch.seun[2026];
    if (y26.hits.chung.length) tips.push(`그리고 올해 2026 병오년은 이미 <b>${y26.hits.chung.join('·')} 충</b>이 들어와 있다 — 이사·관계·건강이 흔들리는 해여.`);
    else if (y26.hits.hyung.length) tips.push(`올해 2026 병오년은 <b>${y26.hits.hyung.join('·')} 형</b>이 걸려 가까운 사람과 틀어지기 쉬워.`);
    tips.push(`그 달엔 큰 계약·이사·큰 지출·말다툼을 피하고, ${ch.yongsin.yong} 기운(색·방향·습관)으로 몸을 지켜라.`);
    if (c.상관 >= 1) tips.push(`특히 말을 조심해라. 네 입이 그 달에 제일 먼저 불을 붙인단 말여.`);
    return tips;
  }
  function ansYear(ch) {
    const y26 = ch.seun[2026], y27 = ch.seun[2027], tg = ch.tojeong;
    const p = [];
    p.push(`<b>2026 병오년 ${y26.score}점 · ${R.scoreBand(y26.score).label}</b> — ${R.describeSeunHook(y26, ch)}. ${y26.samjae ? `삼재(${y26.samjae.phase})가 걸려 있어. ` : ''}${y26.nine ? '아홉수 해여. 마음이 자꾸 흔들리지. ' : ''}`);
    p.push(`<b>2027 정미년 ${y27.score}점 · ${R.scoreBand(y27.score).label}</b> — ${R.describeSeunHook(y27, ch)}. ${y27.isGuiin ? '천을귀인이 들어온단 말여. ' : ''}${y27.samjae ? `${y27.samjae.phase} — 삼재여. 몸과 서류를 조심해라. ` : ''}${y27.nine ? `세는나이 ${y27.age}세, 아홉수여. ` : ''}`);
    p.push(`2027 토정비결은 <b>${tg.code}괘</b>다. ${TOJEONG_SANG[tg.sang]} ${TOJEONG_JUNG[tg.jung]} ${TOJEONG_HA[tg.ha]}`);
    return p;
  }
  const TOJEONG_SANG = {
    1: '새 판을 여는 해여 — 문만 열지 말고 안으로 들어가라.', 2: '주변과 발을 맞추는 해여 — 혼자 뛰면 남 떨어뜨리제.',
    3: '재주가 밖으로 드러나는 해여 — 숨기지 마라.', 4: '터를 다지는 해여 — 잔돈보다 아래를 단단히.',
    5: '자리가 올라가제 — 무거워지는 만큼 견뎌라.', 6: '판이 흔들리제 — 무엇을 남길지 미리 정해 둬라.',
    7: '안을 채우는 해여 — 욕심을 비우면 귀인이 들어온단 말여.', 8: '매듭이 풀리제 — 벌인 걸 거둬라. 새로 벌이면 다시 엉킨단 말여.'
  };
  const TOJEONG_JUNG = {
    1: '상반기에 다듬고 하반기에 펴는 흐름이여.', 2: '꾸준한 성실함이 복으로 돌아오제.', 3: '움직이고 바꾸는 안에 길이 있단 말여.',
    4: '혼자 안 돼 — 귀인 손을 잡아라.', 5: '분별해서 받으면 쌓이고, 다 받으면 뺏기제.', 6: '오래 준비한 일이 결실로 온단 말여.'
  };
  const TOJEONG_HA = { 1: '서두르지 말고 서류·약속을 챙겨라.', 2: '중반 이후 인연과 재물 소식이 열린단 말여.', 3: '작은 물줄기가 모여 바다를 이루제 — 포기만 안 하면 네가 이긴단 말여.' };

  function ansShinsal(ch, text) {
    const allNames = SD.SAL_NAMES.concat(SD.GUIIN_NAMES);
    const found = allNames.filter(n => text.includes(n) || text.includes(n.replace('살', '')));
    const cls = ch.shinsalClass;
    const p = [];
    const hit = cls.sal.concat(cls.guiin).filter(x => found.some(f => x.name.includes(f) || f.includes(x.name.replace('살', ''))));
    if (hit.length) {
      const x = hit[0];
      const st = (R.SAL_STORY[x.name] && R.SAL_STORY[x.name]) || (R.GUIIN_STORY[x.name] && R.GUIIN_STORY[x.name]) || null;
      p.push(`네 기둥의 <b>${x.name}</b>은 <b>${x.where.join('·')}</b>에 서 있네.`);
      if (st) p.push(`${st.grandma} ${st.body}`);
      const info = R.SHINSAL_INFO[x.name];
      if (info && info.warn) p.push(`⚠ ${info.warn}`);
      return p;
    }
    if (cls.sal.length) p.push(`네 기둥에 서린 살은 <b>${cls.sal.map(x => x.name + '(' + x.where.join('·') + ')').join(', ')}</b>이여. ${R.SAL_STORY[cls.sal[0].name] ? R.SAL_STORY[cls.sal[0].name].grandma : ''}`);
    else p.push(`네 기둥엔 사람을 베는 살(煞)은 안 보여.`);
    if (cls.guiin.length) p.push(`허나 돕는 귀인은 <b>${cls.guiin.map(x => x.name + '(' + x.where.join('·') + ')').join(', ')}</b>이 붙어 있다 — ${R.GUIIN_STORY[cls.guiin[0].name] ? R.GUIIN_STORY[cls.guiin[0].name].short : ''}`);
    else p.push(`귀인도 안 보여. 귀인 없이 혼자 버틴 사주여.`);
    p.push(`어느 살이 어느 해에 깨어나는지가 궁금하면 풀이 소반에서 <b>평생 팔자</b>를 펼쳐 봐라.`);
    return p;
  }
  function ansPersonality(ch) {
    const ds = ch.saju.d.s, dm = DM[ds], prof = ch.prof;
    return [dm.outer, dm.inner, `<b>${dm.shadow}</b>`, `그래서 할매 말은 이거다 — ${dm.rx}`];
  }
  function ansPeople(ch) {
    const c = ch.prof.counts, detail = ch.prof.detail;
    const p = [];
    const g = detail['겁재'], b = detail['비견'], sg = detail['상관'], pg = c.관성;
    p.push(`사람한테 데이는 데는 다 자리가 있어. 할매가 네 기둥을 펴 놓고 하나씩 짚어 줄게. 일간(너 자신)을 뺀 글자 ${ch.saju.h ? 7 : 5}개에서 뽑은 거여.`);
    if (g >= 1) p.push(`아이고, 네 사주에 <b>겁재가 ${g}개</b>야. ${tpLine(ch, '겁재')}. 다시 말해서, 멀리 있는 도둑이 아니라 ${tpPillars(tpOf(ch, '겁재')).map(x => PILLAR_WHO[x]).join('·')} 중에 하나가 네 공이랑 돈을 슬쩍 가져간단 말여. ${tpTalk(ch, ['겁재']).join(' ')}`);
    else p.push(`<b>겁재는 0개</b>여. 대놓고 네 것을 가져가는 사람은 드물어 — 대신 “이 정도면 됐지” 하고 스스로 손해 보거나 정 들면 못 끊는 데서 샌단 말여. ${tpLine(ch, '비견') ? tpLine(ch, '비견') + ' — 라이벌이지 도둑은 아니여.' : ''}`);
    if (b >= 1 && g >= 2) p.push(`<b>비견도 ${b}개</b>(${tpOf(ch, '비견').map(x => x.lab).join('·')}) — ${tpTalk(ch, ['비견'])[0].split('—')[1]}`);
    if (sg >= 1) p.push(`<b>상관이 ${sg}개</b>(${tpOf(ch, '상관').map(x => x.lab).join('·')}) — 입이 칼이 되는 재주여. ${tpTalk(ch, ['상관']).join(' ')} 옳은 말도 세게 하면 사람 기를 빼니, 한 마디 덜 하는 게 네가 데이는 걸 막는 길이여.`);
    if (pg >= 1) p.push(`<b>관성(윗사람·압박)이 ${pg}개</b> — ${tpTalk(ch, ['편관', '정관']).filter(Boolean).join(' ') || '네 기둥에 윗사람 자리가 보여.'} 누르는 사람과 부딪치면 그 자리에서 손해 보는 건 늘 너여.`);
    if (ch.shinsal.some(x => x.name === '도화살' || x.name === '홍염살')) p.push(`도화·홍염이 있어서 사람이 따라붙어. 그런디 “호감인 척”하다 오해를 사는 게 네 함정이여. 마음이 없으면 미리 선을 그어라.`);
    if (ch.rels.some(r => r.type === '해' || r.type === '형')) p.push(`원국에 ${ch.rels.filter(r => r.type === '해' || r.type === '형').map(r => r.type).join('·')}가 있어 가까운 사이에서 서운함이 곪아. 불편한 건 그날그날 털어라.`);
    p.push(`사람은 나를 비추는 거울이여. 네가 늘 같은 유형에게 데인다면, 그 사람을 바꾸지 말고 <b>네 고르는 눈</b>을 바꿔라 — 그리고 그 “한 사람”에게는 셈을 종이에 박아라.`);
    return p;
  }
  function ansTen(ch, text) {
    const d = ch.prof.detail;
    const p = [];
    const asked = ['겁재', '비견', '상관', '편관', '정관', '편재', '정재', '식신', '편인', '정인'].filter(t => text.indexOf(t) >= 0);
    const who = /(동업|직원|아랫사람|후배)/.test(text) ? ['겁재', '비견'] : /(배우자|연인|일지)/.test(text) ? ['겁재', '비견', '상관'] : (asked.length ? asked : ['겁재', '비견', '상관', '편관']);
    const hero = who.find(t => d[t] > 0);
    if (!hero) { p.push(`그 글자는 네 기둥에 하나도 없어. ${who.join('·')}가 0개라는 말이여 — 그 자리 사람은 네 팔자에 안 붙어 있단 뜻이지.`); }
    p.push(`네 기둥에서 일간(너 자신)을 뺀 글자 ${ch.saju.h ? 7 : 5}개에서 뽑아 본 것이여.`);
    who.forEach(t => {
      const n = d[t], sp = tpOf(ch, t);
      if (!n) { p.push(`<b>${t}는 0개</b>여 — ${t === '겁재' ? '대놓고 빼앗는 사람은 드물어. 대신 스스로 손해 보고 정에 못 끊는 데서 샌단 말여.' : '그 기운은 원국에 안 보여.'}`); return; }
      p.push(`<b>${t} ${n}개</b> — ${tpLine(ch, t)}. ${tpTalk(ch, [t]).join(' ')}`);
    });
    p.push(`다시 말해서, 십성은 “네 옆에 누가 서 있느냐”여 — 년주는 집안·초년, 월주는 직장 동료·동업자, 일지는 배우자·연인, 시주는 아랫사람·직원·자식이여. 같은 글자도 어느 기둥에 앉았느냐에 따라 그 사람이 달라진단 말여.`);
    return p;
  }
  function ansWhy(ch) {
    const y26 = ch.seun[2026], cur = ch.curDaeun;
    const p = [];
    p.push(`안 풀리는 데는 다 이유가 있어. 지금 <b>2026 병오년 ${y26.score}점</b>, <b>${gz(cur)} 대운 ${cur.score}점</b>이여. ${y26.score <= 45 || cur.score <= 50 ? '지금은 기운이 눌린 판이여 — 네 능력 문제가 아니라 때의 문제야. 이 시기엔 벌이지 말고 지키는 쪽이 맞제.' : '기운은 열려 있는디 방향이 틀려서 막히는 거여.'}`);
    const leak = ch.money.rows.filter(r => r.delta < 0).sort((a, b) => a.delta - b.delta)[0];
    if (leak) p.push(`그리고 <b>${leak.why}</b> — 같은 구멍에 자꾸 발이 빠지제. 한 가지만 고쳐도 판이 달라진단 말여.`);
    if (ch.prof.counts.관성 === 0) p.push(`관성이 0이라 마무리·손절을 못 해. 안 되는 일에 오래 매달리제.`);
    const g = yrsAddr(ch)[0];
    p.push(`기운이 돌아서는 해는 <b>${g.year}년 ${gz(g)}</b>이여. 그 전까지는 몸과 기존 판을 지켜라.`);
    return p;
  }
  function ansMove(ch) {
    const y26 = ch.seun[2026], y27 = ch.seun[2027];
    const p = [];
    p.push(`이사·이직은 <b>${y27.score > y26.score ? '2027년' : '2026년'}</b> 쪽이 낫다. ${y26.hits.chung.length ? '2026년은 충이 걸려 환경이 흔들리는 해여 — 급하게 옮기면 두 번 옮긴단 말여.' : '2026년은 크게 흔들림이 없어.'}`);
    p.push(`${ch.yongsin.yong === '목' ? '동쪽' : ch.yongsin.yong === '화' ? '남쪽' : ch.yongsin.yong === '토' ? '중앙·남서' : ch.yongsin.yong === '금' ? '서쪽' : '북쪽'} 방향이 네 용신 방위여.`);
    p.push(`이사 전에 계약서에 공망이 걸려 있지 않은지 꼭 다시 읽어라.`);
    return p;
  }
  function ansExam(ch) {
    const y27 = ch.seun[2027], c = ch.prof.counts;
    const p = [];
    p.push(`공부·시험은 ${c.인성 >= 2 ? '인성이 넉넉해 배우면 남보다 빨리 손에 잡히제.' : c.인성 === 0 ? '인성이 없어 배우는 데 오래 걸리지만, 한번 익히면 평생 간단 말여.' : '인성이 하나쯤 있어 자격 하나는 딸 수 있어.'}`);
    p.push(`2027 정미년은 ${y27.score >= 55 ? '재주와 이름이 드러나는 해여 — 자격증·시험에 도전하기 좋아.' : '기운이 눌린 해여 — 큰 시험보다 내년으로 미루는 것을 생각해 봐라.'}`);
    if (ch.shinsal.some(x => x.name === '문창귀인' || x.name === '학당귀인')) p.push(`게다가 <b>${ch.shinsal.find(x => x.name === '문창귀인' || x.name === '학당귀인').name}</b>이 있어 말과 글로 먹고사는 복이 있다.`);
    return p;
  }
  function ansToday(ch) {
    return SD.R.today(ch, new Date()).lead.replace(/<[^>]+>/g, '') + ' — 풀이 소반에서 <b>오늘의 운세</b>를 펼치면 자세히 나온다.';
  }
  function ansGreet(ch) {
    return chatGreeting(ch);
  }
  function ansGeneral(ch, text) {
    const sal = ch.shinsalClass.sal[0], gu = ch.shinsalClass.guiin[0];
    const p = [];
    p.push(`허허, 그건 장부에 바로 적힌 질문은 아니구먼. 그래도 네 기둥을 다시 짚어 보자.`);
    p.push(`${R.fullGz(ch)} — ${DM[ch.saju.d.s].title.split('·')[0].trim()}, ${ch.prof.strength}. ${sal ? `${sal.name}이 ${sal.where.join('·')}에 서 있고, ` : ''}${gu ? `${gu.name}이 ${gu.where.join('·')}에 붙어 있다.` : sal ? '' : '살도 귀인도 크게 드러난 건 없다.'}`);
    p.push(`넓게 물으면 넓게밖에 못 해. 돈·사람·앞으로 살아갈 일 중에 하나를 골라 물어 봐라. 그중에서 네 팔자에 제일 걸리는 것부터 말해 줄게.`);
    return p;
  }

  const CHAT_OPENERS = ['어허,', '허허,', '거 봐라,', '그려,', '참말로,', '아이참,'];
  function chatReply(ch, text) {
    const q = String(text || '').trim();
    if (!q) return { intent: 'empty', paras: ['뭘 물어보려고 그러는 겨? 한 마디 적어 봐라.'] };
    const intent = detectIntent(q);
    let paras;
    switch (intent) {
      case 'money': paras = ansMoney(ch); break;
      case 'biz': paras = ansBiz(ch); break;
      case 'love': paras = ansLove(ch); break;
      case 'child': paras = ansChild(ch); break;
      case 'family': paras = ansFamily(ch); break;
      case 'health': paras = ansHealth(ch); break;
      case 'daeun': paras = ansDaeun(ch); break;
      case 'month': paras = ansMonth(ch); break;
      case 'year': paras = ansYear(ch); break;
      case 'shinsal': paras = ansShinsal(ch, q); break;
      case 'personality': paras = ansPersonality(ch); break;
      case 'people': paras = ansPeople(ch); break;
      case 'ten': paras = ansTen(ch, q); break;
      case 'why': paras = ansWhy(ch); break;
      case 'move': paras = ansMove(ch); break;
      case 'exam': paras = ansExam(ch); break;
      case 'today': paras = [ansToday(ch)]; break;
      case 'dream': paras = ['꿈은 <b>꿈풀이</b>에서 봐야 제대로 본다. 꿈에 뭐가 나왔는지 거기 적어 봐라 — 할매가 장부로 풀어 주지.']; break;
      case 'greet': paras = ansGreet(ch); break;
      default: paras = ansGeneral(ch, q);
    }
    const seed = hashStr(q + ch.saju.d.s + ch.saju.d.b);
    if (paras.length > 1 && /^[가-힣]{2,4}[,.!]?$/.test(paras[0]) === false && pick([0, 1], seed)) {
      paras = paras.slice();
      paras[0] = pick(CHAT_OPENERS, seed) + ' ' + paras[0];
    }
    return { intent, paras };
  }

  // ============================================================
  // 2. 할매의 꿈풀이
  // ============================================================
  const DREAMS = [
    { name: '뱀', k: ['뱀', '구렁이', '뱀이', '뱀에게'], cat: 'money', trad: '뱀은 재물·태몽·지혜의 상징이다. 뱀이 몸을 감으면 큰 재물이나 귀한 인연이 붙고, 뱀에게 물리면 재물이 들어오되 그 재물에 시달린다.', warn: '뱀이 도망가면 그 재물도 빠져나간다.' },
    { name: '돼지', k: ['돼지', '멧돼지', '돼지꿈'], cat: 'money', trad: '돼지는 재물·복·태몽의 상징이다. 돼지를 잡거나 안으면 목돈이 들어오고, 돼지가 도망가면 그 돈이 빠져나간다.', warn: '돼지가 새끼를 낳으면 재물이 늘지만, 관리가 따라와야 한다.' },
    { name: '똥', k: ['똥', '대변', '변을', '똥을'], cat: 'money', trad: '똥은 재물·금전의 상징이다. 똥을 밟거나 뒤집어쓰면 횡재, 똥을 깨끗이 치우면 돈이 나간다.', warn: '더러운 똥일수록 지저분한 돈이지만 양은 크다.' },
    { name: '물', k: ['물이', '물을', '홍수', '바다', '강물', '맑은 물', '흙탕물'], cat: 'money', trad: '맑은 물은 재물과 운의 흐름, 흙탕물·홍수는 감정에 휩쓸리거나 돈이 어지러운 것이다.', warn: '물이 넘치면 재물이 아니라 감정이 넘친 것이다.' },
    { name: '불', k: ['불이', '불을', '화재', '불꽃'], cat: 'change', trad: '불은 열정·변화·정화다. 집에 불이 붙으면 집안에 큰 변화나 입신출세, 불을 끄면 소원 성취다.', warn: '불에 타서 아무것도 안 남으면 체면만 챙기다 속을 잃은 것이다.' },
    { name: '죽은 사람', k: ['죽은', '돌아가신', '고인', '신발을 신고', '유언'], cat: 'family', trad: '고인이 나타나면 보살핌·조언·재물의 신호다. 말을 걸면 귀인의 가르침, 따라가면 큰 질병이나 위기를 조심하라는 뜻이다.', warn: '고인이 말없이 바라보면 네가 잊고 산 것이 있다는 신호다.' },
    { name: '아기', k: ['아기', '출산', '임신', '아들을', '딸을 낳', '갓난'], cat: 'family', trad: '아기는 새 시작·재물·소원의 상징이다. 아기를 안으면 큰 기쁨이 오고, 아기가 울면 걱정할 일이 생긴다.', warn: '아기를 떨어뜨리면 하던 일이 어긋난다.' },
    { name: '이 빠지는 꿈', k: ['이빨', '이 빠', '이가 빠', '치아', '이를 닦'], cat: 'family', trad: '이가 빠지는 꿈은 사람과의 이별·건강의 경고다. 윗이는 어른, 아랫이는 아랫사람을 뜻한다.', warn: '피가 나면 그 사람과 크게 틀어진다.' },
    { name: '쫓기는 꿈', k: ['쫓', '도망', '숨', '숨바꼭질'], cat: 'fear', trad: '쫓기는 꿈은 현실의 압박과 도피다. 도망치지 않고 맞서면 걱정이 풀린다.', warn: '발이 안 떨어지면 마음이 먼저 지친 것이다.' },
    { name: '높은 곳·떨어짐', k: ['높은', '절벽', '떨어', '추락', '하늘을 날'], cat: 'fear', trad: '높은 곳에 오르는 꿈은 신분 상승, 떨어지는 꿈은 지위·재물의 손실을 경고한다.', warn: '뛰어내려서 살면 걱정이 오히려 풀린다.' },
    { name: '돈 줍는 꿈', k: ['돈 줍', '돈을 줍', '지폐', '동전', '금을 줍', '금덩이'], cat: 'money', trad: '돈을 줍는 꿈은 작은 재물이나 선물이 온다는 신호다. 돈을 잃어버리는 꿈은 그 반대다.', warn: '주운 돈을 남에게 주면 그 몫이 빠진다.' },
    { name: '결혼하는 꿈', k: ['결혼', '웨딩', '신부', '신랑', '혼례'], cat: 'people', trad: '결혼 꿈은 인연의 변화 혹은 동업·계약의 성사다. 낯선 사람과 결혼하면 새로운 인연이 들어온다.', warn: '파혼·이혼 꿈은 도리어 관계가 깊어진다는 뜻이다.' },
    { name: '시험 보는 꿈', k: ['시험', '공부', '학교', '합격', '답안'], cat: 'change', trad: '시험 꿈은 현재의 평가·결정 앞에 놓인 불안이다. 답을 쓰면 해결, 못 쓰면 준비 부족이다.', warn: '점수가 기억나면 현실의 성적도 끌려간다.' },
    { name: '물고기', k: ['물고기', '잉어', '붕어', '고기가', '어항'], cat: 'money', trad: '물고기는 재물·자식·풍요다. 큰 물고기를 잡으면 횡재, 물고기가 죽으면 재물·건강이 상한다.', warn: '물고기가 도망가면 기회도 도망간다.' },
    { name: '고양이', k: ['고양이', '냥이'], cat: 'people', trad: '고양이는 눈치·직관·이성의 상징이다. 고양이가 안기면 연인·귀인이 온다. 할퀴면 구설이 붙는다.', warn: '검은 고양이는 배신·오해를 경고한다.' },
    { name: '개', k: ['개가', '강아지', '개꿈', '개에게'], cat: 'people', trad: '개는 충직한 친구·동업자다. 개가 따라오면 친구가 돕고, 개에게 물리면 그 친구에게 데인다.', warn: '개가 짖으면 사람에게 시비가 붙는다.' },
    { name: '알몸', k: ['알몸', '벗', '속옷'], cat: 'fear', trad: '알몸 꿈은 자신을 드러내거나 약점이 들통날 걱정이다. 부끄럽지 않으면 오히려 터놓을 일이 생긴다.', warn: '옷을 찾지 못하면 체면에 매달리다 기회를 놓친다.' },
    { name: '비', k: ['비가', '소나기', '장마', '비를'], cat: 'money', trad: '비는 재물·눈물·정화다. 소나기가 시원하면 재물이 들어오고, 비를 흠뻑 맞으면 감정이 풀린다.', warn: '폭우에 갇히면 감정에 눌린 것이다.' },
    { name: '눈', k: ['눈이', '눈을', '눈사람', '함박눈'], cat: 'money', trad: '눈은 재물·순결·새 출발이다. 눈이 쌓이면 돈이 쌓이고, 눈이 녹으면 그 돈이 풀린다.', warn: '눈길에 넘어지면 체면에 상처다.' },
    { name: '무지개·별·해·달', k: ['무지개', '별이', '별을', '해가', '달이'], cat: 'luck', trad: '무지개·별·해·달은 명예·길조다. 해가 뜨면 새 시작, 달이 밝으면 인연·재물이 온다.', warn: '해가 지면 하던 일이 막힌다.' },
    { name: '장례·상여', k: ['상여', '장례', '관을', '무덤'], cat: 'change', trad: '장례 꿈은 오히려 길조다. 죽음은 끝이 아니라 새 판이 열린다는 뜻이다.', warn: '무덤을 파면 안 좋은 일이 오래 끈다.' },
    { name: '피', k: ['피가', '피를', '출혈', '다치'], cat: 'health', trad: '피는 돈·건강·정열의 상징이다. 피가 흐르면 재물이 움직이고, 많이 흘리면 몸의 경고다.', warn: '피를 흘리고도 아프지 않으면 정작 돈에 신경 쓰지 말라는 뜻이다.' },
    { name: '하늘을 남', k: ['날아', '나는', '날았', '하늘에'], cat: 'change', trad: '하늘을 나는 꿈은 자유와 승진·도약이다. 날아오르면 큰 성취, 떨어지면 과욕이 부른 추락이다.', warn: '높이를 잃으면 현실도 함께 잃는다.' },
    { name: '물에 빠짐', k: ['빠지', '빠져', '익사', '수영'], cat: 'fear', trad: '물에 빠지는 꿈은 감정에 휩쓸리거나 일에 눌린 것이다. 헤엄쳐 나오면 극복한다.', warn: '물속에서 숨을 못 쉬면 마음이 이미 한계다.' },
    { name: '씻는·목욕', k: ['씻', '목욕', '샤워'], cat: 'luck', trad: '씻는 꿈은 액운을 털어내는 정화다. 깨끗이 씻으면 나쁜 일이 풀린다.', warn: '더러운 물이면 오히려 구설이 낀다.' },
    { name: '머리 자르는 꿈', k: ['머리 자', '머리카락', '삭발', '머리를 감'], cat: 'change', trad: '머리를 자르는 꿈은 과거를 정리하고 새로 출발한다는 뜻이다. 머리카락이 빠지면 걱정·근심이 온다.', warn: '머리를 남이 잘라 주면 관재·중재가 온다.' },
    { name: '집·이사', k: ['이사', '집을', '집이', '방을', '새 집'], cat: 'change', trad: '집은 몸·가정·재산이다. 새 집으로 이사하면 환경이 바뀌고, 집이 무너지면 가정의 흔들림이다.', warn: '집이 낡고 어두우면 마음이 먼저 지친 것이다.' },
    { name: '차·사고', k: ['자동차', '차를', '사고', '교통', '버스'], cat: 'fear', trad: '차·사고 꿈은 인생의 방향과 속도를 경고한다. 차가 멈추면 일이 막히고, 사고가 나면 급한 결정을 조심하라는 뜻이다.', warn: '브레이크가 안 들으면 이미 과속 중이다.' },
    { name: '길을 잃음', k: ['길을 잃', '미로', '갈림', '돌아다니'], cat: 'fear', trad: '길을 잃는 꿈은 선택의 갈림길에서 방향을 못 잡는 것이다.', warn: '계속 제자리면 머리보다 다리가 먼저 지친 것이다.' },
    { name: '새·닭·까치', k: ['새가', '비둘기', '까치', '닭이', '독수리'], cat: 'luck', trad: '새는 소식·자유·입신출세다. 새가 날아오면 좋은 소식, 까치가 울면 반가운 손님이 온다.', warn: '새가 죽으면 기대한 소식이 끊긴다.' },
    { name: '용', k: ['용이', '용을', '용꿈', '용이 승천'], cat: 'luck', trad: '용은 최고의 길조다. 권위·재물·출세의 상징이며, 용을 보면 큰 기회가 온다.', warn: '용에게 쫓기면 감당 못 할 큰 일이 먼저 온다.' },
    { name: '호랑이', k: ['호랑이', '범이', '범을'], cat: 'power', trad: '호랑이는 힘·권위·기회다. 호랑이가 덤비면 두려운 상대가 오고, 호랑이를 타면 큰 명예를 얻는다.', warn: '호랑이에게 물리면 승부처에서 피를 본다.' },
    { name: '소', k: ['소가', '황소', '소를'], cat: 'money', trad: '소는 재산·성실·조상이다. 소가 들어오면 재물이 늘고, 소가 죽으면 큰 손실이다.', warn: '소가 말을 안 들으면 고집이 일을 망친다.' },
    { name: '말', k: ['말이', '말을 타', '백마'], cat: 'change', trad: '말은 이동·출세·기회다. 말을 타면 승진·이동, 말이 도망가면 기회를 놓친다.', warn: '말에서 떨어지면 과욕이 부른 추락이다.' },
    { name: '꽃·나무', k: ['꽃', '나무', '정원', '열매'], cat: 'luck', trad: '꽃과 나무는 인연·성장·결실이다. 꽃이 피면 좋은 인연, 열매가 열리면 결실이 온다.', warn: '꽃이 지면 시들어 버린 인연이다.' },
    { name: '밥·음식', k: ['밥', '음식', '먹는', '식사', '반찬'], cat: 'money', trad: '밥·음식은 재물·건강·복이다. 배불리 먹으면 돈과 복이, 굶으면 기운이 빠진다.', warn: '음식이 상했으면 이미 새는 돈이다.' },
    { name: '벌레·바퀴', k: ['벌레', '바퀴', '구더기', '모기'], cat: 'people', trad: '벌레는 소인·구설·걱정거리다. 벌레를 잡아 없애면 걱정이 풀린다.', warn: '벌레가 몸에 달라붙으면 오래 끄는 시비다.' },
    { name: '스님·무당·신령', k: ['스님', '무당', '신령', '조상', '제사', '굿'], cat: 'luck', trad: '스님·무당·신령은 조상과 귀인의 도움, 또는 큰 깨달음을 뜻한다.', warn: '조상이 화를 내면 제사·집안 문제를 살펴라.' },
    { name: '가위·칼', k: ['가위', '칼', '베이', '찔리'], cat: 'loss', trad: '가위·칼은 결단·수술·이별이다. 가위로 자르면 정리해 버릴 일이, 칼에 베이면 사람과의 다툼이다.', warn: '피를 보면 그 결단이 아프다.' },
    { name: '반지·목걸이', k: ['반지', '목걸이', '팔찌', '귀걸이'], cat: 'people', trad: '반지·목걸이는 약속·인연·귀인이다. 받으면 인연이, 잃으면 인연이 끊긴다.', warn: '금붙이가 끊어지면 그 약속도 흔들린다.' },
    { name: '신발', k: ['신발', '구두', '운동화'], cat: 'change', trad: '신발은 일·이동·동료다. 새 신발을 신으면 새 일·새 사람, 신발을 잃으면 동료를 잃는다.', warn: '짝이 안 맞으면 둘이 발을 맞추지 못한다.' },
    { name: '문·열쇠', k: ['문이', '문을', '열쇠', '잠긴'], cat: 'change', trad: '문은 기회·관문이다. 문이 활짝 열리면 새 길이, 잠긴 문은 막힌 관문이다.', warn: '열쇠를 잃으면 기회를 못 연다.' },
    { name: '지갑·가방', k: ['지갑', '가방', '잃어버'], cat: 'money', trad: '지갑·가방은 재물·신분이다. 잃어버리면 돈이 나가거나 신분이 흔들리는 경고다.', warn: '빈 지갑이면 이미 돈이 빠져나갔다.' },
    { name: '거울', k: ['거울'], cat: 'people', trad: '거울은 자아·관계의 반영이다. 거울이 깨지면 관계의 균열, 깨끗하면 자기 인식이 맑다.', warn: '얼굴이 안 보이면 정체성을 잃은 것이다.' },
    { name: '연기·안개', k: ['연기', '안개', '흐릿'], cat: 'fear', trad: '연기·안개는 불안·혼란·정보의 부재다. 걷히면 답이 보인다.', warn: '연기에 막혀 못 가면 결정을 미뤄라.' },
    { name: '쥐', k: ['쥐가', '생쥐', '쥐를'], cat: 'money', trad: '쥐는 작은 재물·잔걱정·치밀함이다. 쥐가 곡식을 먹으면 돈이 조금씩 샌다.', warn: '쥐가 집을 갉으면 집안 문제가 쌓인다.' },
    { name: '귀신·유령', k: ['귀신', '유령'], cat: 'fear', trad: '귀신은 억눌린 두려움·미련·과거의 사람이다. 귀신과 싸워 이기면 마음의 매듭이 풀린다.', warn: '귀신이 따라오면 놓지 못한 사람이 있다.' },
    { name: '청소·쓸기', k: ['청소', '쓸', '정리정돈'], cat: 'luck', trad: '청소는 정화·정리·새 출발이다. 깨끗이 치우면 묵은 걱정이 사라진다.', warn: '쓰레기만 쌓으면 미루는 일이 쌓인 것이다.' },
    { name: '사는 꿈·쇼핑', k: ['쇼핑', '사는', '사 왔', '장을 보'], cat: 'money', trad: '무언가를 사는 꿈은 계획·투자·결정이다. 많이 사면 욕심이 앞선 것이다.', warn: '값을 안 치르면 공짜 기대 뒤에 빚이 있다.' }
  ];
  const CAT_LABEL = { money: '돈·재물', people: '사람·인연', fear: '불안·압박', change: '변화·이동', family: '가족·인연', health: '몸·건강', luck: '길조·복', loss: '손실·결단', power: '힘·승부' };

  function dreamLayer(ch, cat) {
    const cur = ch.curDaeun, y27 = ch.seun[2027], c = ch.prof.counts, ys = ch.yongsin;
    const curEl = SD.BRANCH_EL[cur.branch];
    const head = `네 팔자는 지금 <b>${gz(cur)} 대운(${cur.tenS}·${cur.tenB})</b>에 <b>2027 정미년 ${gz(y27)}</b>이 들어온다. `;
    const map = {
      money: head + `${c.재성 === 0 ? '원국에 재성이 없어 돈은 운에서 들어온다 — 꿈에서 본 돈은 “들어올 조짐”이지 “이미 내 돈”이 아니다.' : c.비겁 >= 3 ? `비겁이 ${c.비겁}개나 깔려 있어 돈이 들어와도 사람한테 먼저 샌다 — 꿈에서 돈을 봤으면 지갑보다 사람을 조심해라.` : c.재성 >= 2 && ch.prof.strengthKey === '약' ? '재성은 많지만 몸이 약하다(재다신약) — 돈이 들어올 때 몸이 먼저 앓는다. 꿈이 재물보다 “몸”을 먼저 가리켰다고 봐라.' : '재성이 있어 꿈이 재물 신호로 먼저 온다 — 숫자를 적어 두고 실제 들어오는지 확인해 봐라.'} ${TEN_GROUP[y27.tenS] === '재성' || TEN_GROUP[y27.tenB] === '재성' ? '2027년에 재성 기운이 들어오니 그 해 목돈 조짐과 붙여 봐라.' : '2027년은 재물보다 몸·관계가 먼저 움직인다 — 돈 꿈은 “지켜라”는 경고로 봐라.'}`,
      people: head + `${c.비겁 >= 3 ? `비겁이 ${c.비겁}개라 사람에게 돈이 샌다 — 꿈에 나온 사람이 재물을 가져가는 꼴이면 그 사람에게 큰돈을 내주지 마라.` : c.비겁 <= 1 ? '비겁이 적어 사람에게 뜯기는 팔자는 아니다 — 꿈에 나온 사람은 귀인의 조짐이다.' : '사람과 엮이면 돈이 나뉜다 — 꿈에 나온 사람과는 돈 거래를 하지 마라.'} ${ch.shinsal.some(x => x.name === '도화살' || x.name === '홍염살') ? '도화·홍염이 있어 사람 따라붙는 꿈은 매력의 경고다 — 오해를 사지 않게 선을 그어라.' : ''}`,
      fear: head + `${y27.hits.chung.length ? `2027년은 <b>${y27.hits.chung.join('·')} 충</b>이 걸렸다 — 불안 꿈은 “환경이 흔들릴 것”을 미리 알려 주는 것이다. 큰 계약·이사는 미뤄라.` : ch.prof.strengthKey === '약' ? `일간이 신약이라 ${ys.gi} 기운이 몰리면 불안이 먼저 꿈으로 온다 — 지금은 ${ys.yong} 기운(색·방향·습관)을 가까이 둬라.` : '기운은 버틸 만하니, 불안 꿈은 현실의 과로 신호로 봐라 — 잠을 줄이지 마라.'}`,
      change: head + `${curEl === ys.gi ? `지금 대운의 땅 ${curEl}이 네 기신이다 — 변화 꿈이 자꾸 나면 “바꾸고 싶은 충동”이 아니라 “흔들리는 판”이 먼저 온 것이다.` : curEl === ys.yong ? `지금 대운의 땅 ${curEl}이 네 용신이다 — 변화 꿈은 좋은 방향의 조짐이니 작은 것부터 옮겨라.` : `지금 대운의 땅 ${curEl}은 네 용신·기신 어디에도 안 든다 — 변화는 있을 수 있지만 서두르면 두 번 옮긴다.`}`,
      family: head + `${c.인성 === 0 ? '원국에 인성이 없어 집·어머니와의 인연이 옅다 — 가족이 나오는 꿈은 그 빈자리를 채우라는 신호다.' : c.인성 >= 2 ? '인성이 넉넉해 집·어머니 쪽 기운이 세다 — 꿈에 나온 가족은 너를 감싸는 손이자, 같은 힘으로 너를 묶는 손이다.' : '가족과의 인연은 무난하다.'} ${c.식상 >= 2 ? '식상이 세니 자식·아랫사람 걱정이 꿈으로 온다.' : ''}`,
      health: head + `사주에서 제일 얇은 기운은 <b>${SD.EL_ORDER.filter(e => ch.saju.oh[e] === 0)[0] || SD.EL_ORDER.slice().sort((a, b) => ch.saju.oh[a] - ch.saju.oh[b])[0]}</b>이다. 그 기운이 주는 몸의 자리가 꿈으로 먼저 신호를 보낸다 — ${SD.EL_ORDER.filter(e => ch.saju.oh[e] === 0)[0] || SD.EL_ORDER.slice().sort((a, b) => ch.saju.oh[a] - ch.saju.oh[b])[0] === '금' ? '기관지·피부·어깨' : '몸의 약한 자리'}를 오늘 확인해 봐라.`,
      luck: head + `${ys.yong === '목' || ys.yong === '화' ? '네 용신이 양기(木·火) — 밝은 꿈·좋은 조짐이 현실에서도 잘 붙는다.' : '네 용신이 음기(金·水) — 길조 꿈은 조용히, 크게 떠들지 말고 혼자 챙겨라.'} ${y27.isGuiin ? '2027년에 천을귀인이 들어온다 — 길조 꿈은 귀인 조짐과 붙여 봐라.' : ''}`,
      loss: head + `네 원국에 ${c.관성 === 0 ? '관성이 없어(손절이 약하다)' : '관성이 있어'} … 꿈에서 칼·가위가 나오면 “정리해야 할 사람·일”이 있다는 뜻이다. ${c.비겁 >= 2 ? '특히 돈으로 엮인 사람부터 정리해라.' : '미련은 끊어라.'}`,
      power: head + `${ch.shinsal.some(x => x.name === '괴강살' || x.name === '양인살' || x.name === '백호대살') ? '네 기둥엔 강한 살이 서 있다 — 힘·승부 꿈은 그 살이 움직이는 신호다. 승부는 보되, 화를 참아라.' : '네 기둥엔 강한 살이 없다 — 승부 꿈은 현실에서 “한 번에 뒤집겠다”는 욕심을 경고한다.'}`
    };
    return map[cat] || head + '꿈은 네 팔자 기운을 그대로 비춘다.';
  }

  function dreamGood(d, ch) {
    const map = {
      money: '재물·돈의 꿈은 “들어올 조짐”이다. 작은 돈이라도 들어오면 그 신호를 놓치지 말고 기록해 둬라 — 기록이 다음 돈을 부른다.',
      people: '사람이 나오는 꿈은 인연이 움직인다는 신호다. 오늘 누가 연락을 해 오면 그 사람 말을 끝까지 들어 봐라.',
      fear: '불안한 꿈은 네가 미리 위험을 감지하는 촉이 살아 있다는 뜻이다 — 그 촉으로 한 가지만 준비해 두면 오히려 복이 된다.',
      change: '변화 꿈은 새 판이 먼저 움직인다는 조짐이다 — 작은 것 하나만 바꿔 봐라(옷 색깔, 가는 길, 한 끼).',
      family: '가족이 나오는 꿈은 너를 감싸는 기운이 있다는 뜻이다 — 오늘 가족에게 짧게라도 연락해 봐라.',
      health: '몸이 나오는 꿈은 몸이 보내는 고마운 신호다 — 밥·물·잠 셋 중 하나만 오늘 챙기면 바로 나아진다.',
      luck: '길조 꿈은 복이 들어오는 문턱이다 — 오늘 기분 좋게 웃고, 그 복을 남에게 한 번 나눠 줘라.',
      loss: '정리하는 꿈은 안에 쌓인 것을 비우라는 뜻 — 필요 없는 물건 하나를 버리면 기운이 트인다.',
      power: '힘을 내는 꿈은 네 승부처의 배짱이 살아 있다는 신호다 — 오늘 해야 할 일 하나를 끝까지 해내라.'
    };
    return map[d.cat] || '꿈은 네 안에 있는 힘을 비추는 거울이다.';
  }

  function dream(ch, query) {
    const q = String(query || '').replace(/\s+/g, ' ').trim();
    const qNoSpace = q.replace(/\s+/g, '');
    if (!q) return { ok: false, title: '', html: '' };
    const gw = R.gaewoon(ch);
    const matched = DREAMS.filter(d => d.k.some(k => qNoSpace.includes(k.replace(/\s+/g, ''))));
    if (!matched.length) {
      const layer = dreamLayer(ch, 'fear');
      const html = `<p class="fs-open">“허허, 그런 꿈은 할매 장부에 아직 없구먼.”</p><p>장부에 없어도 꿈은 다 뜻이 있다 — 꿈에서 <b>누가 나왔는지, 무엇을 했는지, 끝이 좋았는지</b>를 한두 마디만 더 적어 봐라. 예를 들어 “뱀에게 물렸다”, “돈을 줍다가 도망갔다”처럼.</p><p class="hl-good"><b>좋은 조짐 —</b> 꿈을 기억하고 있다는 건 그만큼 네 촉이 살아 있다는 뜻이다. 꿈을 적어 두는 습관만으로도 밤의 불안이 반으로 줄어든다.</p><p>${layer}</p>${R.easyBoxFor(layer, { max: 3, lead: '꿈 이야기' })}<p class="gaewoon-line"><b>오늘의 개운 한 줄 —</b> ${gw.line}</p><p class="muted">할매의 꿈 장부는 날마다 늘어난다. 더 자세한 꿈 풀이도 곧 채워 넣을 것이다.</p>`;
      return { ok: false, title: q.slice(0, 20), html };
    }
    let html = '';
    matched.slice(0, 2).forEach((d, i) => {
      const layer = dreamLayer(ch, d.cat);
      html += `<div class="dream-res ${i === 0 ? '' : 'sub'}">
        <div class="dream-name">${i === 0 ? '꿈에 나온 것 — ' : '겹쳐 나온 것 — '}<b>${d.name}</b> <em>${CAT_LABEL[d.cat] || ''}</em></div>
        <p><b>전통 해몽 —</b> ${d.trad}</p>
        <p class="hl-good"><b>좋은 조짐 —</b> ${dreamGood(d, ch)}</p>
        <p class="hit">${layer}</p>
        <p class="warn-t">⚠ ${d.warn} 그래도 이것만 알아 두면 꿈이 겁이 아니라 안내가 된다.</p>
        ${R.easyBoxFor(d.trad + ' ' + layer, { max: 4, lead: '꿈 이야기' })}
        <p class="gaewoon-line"><b>오늘의 개운 한 줄 —</b> ${gw.line}</p>
      </div>`;
    });
    html += `<div class="dream-how"><b>꿈을 복으로 살려 쓰는 법 —</b> 꿈은 밤에 네가 참아 온 것을 뒤집어 보여 주는 거울이여. 꿈이 나쁘다고 겁먹지 말고, 꿈이 좋다고 들뜨지도 마라 — 꿈보다 네가 낮에 하는 짓이 팔자를 바꾼다. 오늘 한 가지: <b>${R.EL_GAEWOON[gw.primary].habit.split(',')[0]}</b>.<br>※ 지금은 할매의 손때 묻은 해몽 장부로 직접 본다.</div>`;
    return { ok: true, title: matched[0].name, html };
  }

  // ============================================================
  // 3. 할매의 편지함
  // ============================================================
  const TERM_LETTERS = {
    '소한': '가장 추운 때다. 몸을 움츠리지 말고 어깨를 펴라 — 네가 펴야 숨이 들어온다.',
    '대한': '해가 아직 짧다. 서두르지 마라. 씨앗은 아직 땅속에 있다.',
    '입춘': '봄의 문이 열린다. 문만 열지 말고 한 발은 내디뎌라.',
    '우수': '얼음이 풀리고 눈이 비가 된다. 굳어 있던 것을 하나 풀어라.',
    '경칩': '벌레도 깨는 날이다. 네 안에 잠든 것을 깨워라.',
    '춘분': '낮과 밤이 반반이다. 일과 쉼도 반반으로 — 한쪽만 파고들면 병이 난다.',
    '청명': '하늘이 맑다. 마음의 먼지부터 털어라.',
    '곡우': '봄비가 곡식을 적신다. 뿌린 씨앗에 물을 줘라 — 사람과 돈에.',
    '입하': '여름의 문. 더울수록 차분해야 한다.',
    '소만': '만물이 차오른다. 네 욕심도 차오르니 한 모금 아껴라.',
    '망종': '보리 베고 밭 갈고. 끝낼 건 끝내고 새로 심어라.',
    '하지': '낮이 제일 길다. 해가 돌아서는 지점 — 기세가 꺾이기 전에 거둬라.',
    '소서': '작은 더위. 일 시작하기 전에 물 한 잔 마셔라.',
    '대서': '한여름 더위. 냉기와 분노를 조심해라 — 이 시기 감정이 병이 된다.',
    '입추': '가을의 문. 바람이 바뀐다. 판을 정리할 때가 왔다.',
    '처서': '더위가 물러난다. 잠 못 이룬 밤을 채워라.',
    '백로': '이슬이 내린다. 말보다 행동이 앞서야 하는 시각이다.',
    '추분': '다시 반반. 거둘 것은 거두고 놓을 것은 놓아라.',
    '한로': '찬이슬. 몸의 온기를 챙겨라.',
    '상강': '서리가 내린다. 마음의 잡초부터 뽑아라.',
    '입동': '겨울의 문. 식량을 비축하듯 돈을 묶어라.',
    '소설': '첫눈. 큰 결정보다 작은 확인.',
    '대설': '눈이 쌓인다. 덮을 것을 덮고, 남은 것을 지켜라.',
    '동지': '가장 긴 밤 — 이 밤을 넘기면 해가 길어지는 날.'
  };
  const TERM_EL = {};
  ['소한', '대한', '입동', '소설', '대설', '동지'].forEach(n => TERM_EL[n] = '수');
  ['입춘', '우수', '경칩', '춘분', '청명', '곡우'].forEach(n => TERM_EL[n] = '목');
  ['입하', '소만', '망종', '하지', '소서', '대서'].forEach(n => TERM_EL[n] = '화');
  ['입추', '처서', '백로', '추분', '한로', '상강'].forEach(n => TERM_EL[n] = '금');

  function currentTerm(date) {
    const y = date.getFullYear(), m = date.getMonth() + 1, d = date.getDate();
    const mins = SD.daysSince1900(y, m, d) * 1440 + 12 * 60;
    const all = [].concat(SD.getTermList24(y - 1), SD.getTermList24(y), SD.getTermList24(y + 1)).filter(t => t && t.ts);
    let cur = null;
    for (const t of all) { if (t.ts <= mins) cur = t; else break; }
    return cur || all[0];
  }

  function termChartNote(ch, termName) {
    const el = TERM_EL[termName] || '토';
    const ys = ch.yongsin;
    if (el === ys.yong) return `마침 지금 절기 기운(${el})이 네 용신이다 — 문이 열려 있는 때니 미뤄 둔 일을 지금 꺼내라.`;
    if (el === ys.gi) return `지금 절기 기운(${el})이 네 기운을 누른다 — 욕심내지 말고 몸부터 챙겨라. 이 절기가 지나면 숨이 트인다.`;
    if (el === ys.hee) return `지금 절기 기운(${el})이 네 희신이다 — 작은 도움이 들어오니 손 내민 사람을 잡아라.`;
    return `지금 절기 기운은 ${el} — 네 용신(${ys.yong})과 크게 부딪히진 않는다. 평소대로 가라.`;
  }

  function buildLetters(ch, now) {
    now = now || new Date();
    const s = ch.saju, ds = s.d.s, c = ch.prof.counts, prof = ch.prof;
    const y = now.getFullYear(), m = now.getMonth() + 1, d = now.getDate();
    const dow = ['일', '월', '화', '수', '목', '금', '토'][now.getDay()];
    const dgz = SD.getGanzhiDay(y, m, d);
    const tenS = SD.getTenGod(ds, dgz.s), tenB = SD.getTenGod(ds, BRANCH_MAIN_STEM[dgz.b]);
    const seed = hashStr(`${y}-${m}-${d}-${ds}-${s.d.b}`);
    const out = [];

    // ① 오늘의 편지
    const dLead = pick([
      `오늘 아침, 칠갑산 안개가 천천히 걷히듯 네 마음도 좀 걷혔으면 좋겠구나.`,
      `오늘도 이 산골엔 해가 늦게 든다. 늦게 드는 해도 결국 든다 — 너도 그렇다.`,
      `아침 밥은 먹었는가. 굶고 나서는 아무 일도 안 풀린다.`
    ], seed);
    const gwL = R.gaewoon(ch);
    const geL = R.EL_GAEWOON[gwL.primary];
    const todayObj = R.today(ch, now);
    const dailyBody = [
      dLead,
      `오늘은 <b>${gz({ s: dgz.s, b: dgz.b })}일</b>이여. 하늘은 ${tenS}, 땅은 ${tenB}가 들어온 날이다. ${tenS === '상관' ? '입이 먼저 나가는 날이다. 옳은 말도 오늘만큼은 반만 해라.' : tenS === '편재' || tenS === '정재' ? '돈 냄새가 나는 날이다. 굴러온 돈은 잡되, 나가는 돈은 하루 묵혀라.' : tenS === '편관' || tenS === '정관' ? '위에서 누르는 날이다. 정면으로 받아치지 말고 순서대로 하나만 해라.' : tenS === '식신' ? '배와 마음이 편한 날이다. 사람에게 잘해 준 게 그대로 돌아온다.' : tenS === '편인' || tenS === '정인' ? '생각이 깊어지는 날이다. 밤에 혼자 꼬아 생각하지 마라.' : '내 기운이 세지는 날이다. 남 눈치 보지 말고 내 일에 집중해라.'}`,
      `무슨 소린고 하니 — 하늘의 <b>${tenS}</b>는 “${R.TEN_MEAN[tenS].split('—')[1].trim()}”이라는 뜻이고, 땅의 <b>${tenB}</b>는 “${R.TEN_MEAN[tenB].split('—')[1].trim()}”이라는 뜻이여. 오늘은 이 두 기운이 너한테 같이 들어온 날이다.`,
      `오늘의 점수는 <b>${todayObj.score}점 · ${R.scoreBand(todayObj.score).label}</b>(${R.bandNote(todayObj.score)}) — 보통 55~65점대가 평균 기준선이여.`,
      `그리고 ${prof.strengthKey === '약' ? '네 일간이 신약하니 오늘은 무리하지 마라 — 점심은 따뜻한 걸로.' : prof.strengthKey === '강' ? '네 기운이 세니 오늘 한 번은 남에게 양보해 봐라 — 그게 복이다.' : '오늘은 균형이 잡힌 날이니 한 가지에 집중해라.'} ${c.상관 >= 1 ? '말은 짧게, 숨은 길게.' : ''}`,
      `오늘의 복 — ${todayObj.teaser ? '오늘은 ' + todayObj.mood + '이여. ' : ''}잘될 일은 잘된다고 믿어라. 오늘 <b>${tenS === '상관' ? '말을 반만 하는 것' : tenS === '편재' || tenS === '정재' ? '굴러온 돈을 확인하는 것' : tenS === '편관' || tenS === '정관' ? '순서대로 하나만 하는 것' : '내 일에 집중하는 것'}</b> 하나만 해내면 오늘은 이긴 날이다.`,
      `오늘의 개운 — ${gwL.line} 밥상엔 ${geL.food.split(',')[0]} 한 가지, 옷엔 ${geL.color} 하나만 곁들여라.`,
      `할매가 오늘 한 마디만 붙인다 — <b>${pick(['“서두르지 마라. 오늘 거둘 건 오늘 다 거두지 않아도 된다.”', '“남한테 잘해 줘라. 오늘 준 만큼은 반드시 돌아온다.”', '“잘 먹고 일찍 자라. 네가 편해야 자식도 편하다.”'], seed + 3)}</b>`
    ];

    out.push({
      id: `daily-${y}-${m}-${d}`, kind: 'daily', kindLabel: '오늘의 편지',
      dateLabel: `${y}년 ${m}월 ${d}일 (${dow})`, title: '오늘, 네 하루를 들여다보며',
      teaser: `${gz({ s: dgz.s, b: dgz.b })}일 · ${tenS}·${tenB} — ${dLead.slice(0, 26)}…`,
      paras: dailyBody, stamp: '오늘'
    });

    // ② 절기 편지
    const term = currentTerm(now);
    if (term) {
      const td = SD.tsToDate(term.ts);
      out.push({
        id: `term-${y}-${term.name}`, kind: 'term', kindLabel: '절기 편지',
        dateLabel: `${td.m}월 ${td.d}일 무렵 · ${term.name}`, title: `절기 — ${term.name}`,
        teaser: TERM_LETTERS[term.name] || '',
        paras: [
          `${term.name}이 지났구나. ${TERM_LETTERS[term.name] || ''}`,
          termChartNote(ch, term.name),
          `무슨 소린고 하니 — 절기는 해가 도는 길목에 세운 24개의 눈금이여. 지금은 ${term.name} 눈금을 지난 때이고, 계절의 기운(${TERM_EL[term.name] || '토'})이 네 사주 위에 얹혀 있는 것이다.`,
          `이 절기의 복 — ${termChartNote(ch, term.name).includes('용신') ? '지금 절기 기운이 네 편이니 미뤄 둔 일을 하나는 지금 꺼내라.' : '어떤 절기도 지나가고, 지나간 계절은 반드시 다음 계절을 데려온다 — 조급해할 이유가 없다.'}`,
          `개운 한 줄 — ${gwL.line}`,
          `절기는 하늘의 시계다. 사람도 제 시계가 따로 있어서 — 하늘이 아무리 바빠도 네 씨앗은 제때에만 튼다. 조급해하지 마라.`
        ], stamp: term.name
      });
    }

    // ③ 생일 편지
    const isBirthMonth = (m === s.solar.m);
    const season = { 2: '이른 봄', 3: '봄', 4: '늦봄', 5: '초여름', 6: '한여름', 7: '늦여름', 8: '초가을', 9: '가을', 10: '늦가을', 11: '초겨울', 0: '한겨울', 1: '겨울 끝자락' }[s.m.b];
    const dm = DM[ds];
    out.push({
      id: `birth-${y}`, kind: 'birth', kindLabel: '생일 편지',
      dateLabel: `${s.solar.m}월 ${s.solar.d}일`, title: `${s.solar.m}월 ${s.solar.d}일 — 네가 태어난 날`,
      teaser: `${season}에 태어난 ${dm.img} — 한 해 한 해 너는 이렇게 자라고 있다.`,
      paras: [
        `${s.solar.m}월 ${s.solar.d}일. ${season}의 ${dm.img}가 세상에 나온 날이여. 이 날 태어난 너를 만나기까지 할매가 오십칠 해를 공부했다.`,
        `네 일주는 <b>${gz(s.d)}</b>, 일지는 <b>${SD.getTenGod(ds, BRANCH_MAIN_STEM[s.d.b])}</b>. ${dm.inner}`,
        `${dm.rx} 한 살 더 먹는다고 팔자도 사람도 갑자기 바뀌지 않는다. 다만 한 해 동안 어디를 <b>${prof.strengthKey === '약' ? '덜 혹사' : '덜 고집'}했는지가 그 한 해를 바꾼다.`,
        `오늘의 복 — ${R.envyLine(ch)}`,
        `무슨 소린고 하니 — 일주는 태어난 날의 기둥이고, 일지는 그날의 땅 글자(${SD.getTenGod(ds, BRANCH_MAIN_STEM[s.d.b])})여. 이름보다 오래 따라다니는 네 성격표이자 배우자 자리다.`,
        `개운 한 줄 — ${gwL.line}`,
        `생일날엔 밥 한 공기만 남기지 말고 꼭 챙겨 먹어라. 내가 아는 사람 중에 생일날 굶는 사람은 운도 굶는다.${isBirthMonth ? ' 이달이다 — 미리 생일 축하한다.' : ''}`
      ], stamp: '생일'
    });

    // ④ 대운 전환 편지 (2년 안에 바뀌면)
    const nextDu = ch.daeunList.find(du => du.idx === ch.curDaeun.idx + 1);
    if (nextDu && nextDu.year - y <= 2 && nextDu.year - y >= -1) {
      out.push({
        id: `daeun-${nextDu.idx}`, kind: 'daeun', kindLabel: '대운 편지',
        dateLabel: `${nextDu.year}년 무렵 · ${nextDu.age}세`, title: `${nextDu.year}년 — 10년의 물줄기가 바뀐다`,
        teaser: `${gz(nextDu)} 대운(${nextDu.tenS}·${nextDu.tenB}) — ${nextDu.score}점`,
        paras: [
          `${nextDu.year}년 무렵, 네 대운이 <b>${gz(nextDu)}(${nextDu.tenS}·${nextDu.tenB})</b>로 바뀐다. 점수 ${nextDu.score}점이여.`,
          R._internal.daeunTag[nextDu.tenS] + ' — ' + R._internal.daeunBluntLine(ch, nextDu),
          `대운이 바뀌는 해엔 이사·이직·관계 정리가 따라온다. 그 전 1~2년에 미리 준비해 둬라 — 준비 없이 맞으면 휩쓸리고, 준비하고 맞으면 판을 바꾼다.`
        ], stamp: '대운'
      });
    }

    // ⑤ 경고 편지 (2027년이 눌리면)
    const y27 = ch.seun[2027];
    if (y27.score <= 48) {
      out.push({
        id: `warn-2027`, kind: 'warn', kindLabel: '경고 편지',
        dateLabel: '2027 정미년', title: '2027년 — 꺾이는 해를 미리 알린다',
        teaser: `${y27.score}점 · ${R.describeSeunHook(y27, ch).replace(/<[^>]+>/g, '').slice(0, 30)}…`,
        paras: [
          `할매가 미리 말해 둔다. <b>2027 정미년</b>은 네게 ${y27.score}점짜리 해여. ${R.describeSeunHook(y27, ch)}.`,
          `${y27.hits.chung.length ? '충이 걸린 해엔 이사·계약·관계가 흔들린다. 큰 결정은 2028년으로 넘겨라.' : ''} ${y27.gongmangHit ? '공망이 들어온 해엔 기대한 수익·회수가 반도 못 온다. 투자·대출 금지.' : ''} ${y27.samjae ? `${y27.samjae.phase} — 삼재다. 몸과 서류를 조심해라.` : ''} ${y27.nine ? '아홉수 해다. 마음이 흔들리면 큰 결정을 하지 마라.' : ''}`,
          `그래도 겁먹지 마라. 꺾이는 해는 “접으라”고 알려 주는 해다. 그 해에 지키면, 다음 해에 크게 오른다.`,
          `그래서 이것만 피하면 훨씬 크게 먹는다 — 큰 지출·보증·차용·충동 이직만 미루고, 매달 한 번 장부를 펴서 새는 돈을 확인해라.`,
          `개운 한 줄 — ${gwL.line}`
        ], stamp: '경고'
      });
    }
    return out;
  }

  // ---- 내보내기 ----
  SD.C = { chatGreeting, chatChips, chatReply, detectIntent, dream, DREAMS, CAT_LABEL, dreamLayer, buildLetters, currentTerm, TERM_LETTERS, termChartNote, askRemoteLLM, USE_REMOTE_LLM };
})(typeof window !== 'undefined' ? window : globalThis);
