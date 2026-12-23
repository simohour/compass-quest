'use strict';
// コンパスクエスト 第2版：仙人の バッジ（版44。コンテ＝docs/第2版_ミニゲームのコンテ.md の「1. 仙人の バッジ」）
// 話を 聞き終えると、話に 出た 道具の 形の バッジを もらう（クエストの バッジとは べつ）。始まりの 画面の 一覧から、いつでも 話を 聞き直せる。
// 話の 区切りは、クエストの コマに 付けた 印で 決まる：ts＝始まり（題）、te＝終わり、sb＝クエストの 中で バッジを もらう コマ。
// 記録（cq2）：sb＝もらった バッジ { クエストの 番号: 1 }、tl＝聞いた 話 { '番号:何番めの 話': 1 }
(() => {
  const SB = [ // クエストの 順。[道具の 名前, いつ, どこ, 一覧で 聞いた 時に バッジを もらえる 話（何番め。0から）]
    ['南を 指す 車', '1800年ほど 前', '中国', 1], ['南を 指す さじ', '1900年 あまり 前', '中国', 1], ['太陽の 石', '1000年ほど 前', '北の 海', 2],
    ['糸の はり', '900年 あまり 前', '中国', 0], ['らしんばん', '500年ほど 前', '海の 上', 0], ['つえの らしん', '200年 あまり 前', '日本', 0],
  ];
  const TL = QUESTS.map(Q => { const r = []; Q[1].forEach((s, k) => { if (s.ts) r.push({ t: s.ts, a: k }); if (s.te) r[r.length - 1].b = k; }); return r; }); // クエストごとの 話 { t＝題, a〜b＝コマの 場所 }
  const END = new Map(); TL.forEach((L, q) => L.forEach((x, j) => END.set(QUESTS[q][1][x.b], [q, j]))); // 話の 終わりの コマ → どの 話か
  const st = i => SV.sb[i] || ura ? 2 : SV.done[i] ? 1 : 0; // 2＝もらった（裏ワザの 間は 全部 見せる。記録は 変えない）、1＝話が 聞ける、0＝まだ
  let run = null; // 一覧から 聞いて いる 話の コマの ならび

  // ---- 話の 終わり
  sbHook = raw => {
    const e = END.get(raw), lone = run && ST === run; if (e) { SV.tl[e.join(':')] = 1; save(); }
    const give = (q, cont, end) => { S = Object.assign({}, S, { act: undefined }); if (!S.t2) $('say').className = 'tap'; tapFn = () => award(q, cont, end); return true; }; // act を 消すのは、セリフに「おすと 次へ」の ▼ を 出す ため
    if (lone) { // 一覧から 聞いた 時
      if (!e) return false; const back = () => tales(e[0]);
      if (e[1] === SB[e[0]][3] && !SV.sb[e[0]]) return give(e[0], null, back);
      $('ctl').append(btn('話の 一覧へ', back)); return true;
    }
    const q = qi(); if (!raw.sb || SV.sb[q]) return false; run = null;
    const Q = QUESTS[q], k = cur, p = pick, to = j => { ST = Q[1]; BG0 = Q[2]; pick = p; go(j); };
    return give(q, S.act === 'tale' ? () => to(k + 1) : null, () => to(Q[1].findIndex(s => s.id === 'bdg')));
  };
  const listen = (q, j) => { const x = TL[q][j]; run = [QUESTS[q][1][0], ...QUESTS[q][1].slice(x.a, x.b + 1)]; ST = run; BG0 = 0; pick = {}; go(1); };
  const tales = q => { run = null; go(0); menu('sbt', q); };

  // ---- バッジを もらう 会話。初めての 1つは B1〜B7、2つめからは B8（6つ そろったら B9）。終わったら cont（話の つづき。無ければ null）か end へ
  const award = (q, cont, end) => { AW = { q, cont, end }; ST = talk(q, cnt(SV.sb)); BG0 = 0; go(1); };
  let AW = null;
  const talk = (q, had) => {
    const n = had + 1, F = (who, ex, t, k, o) => Object.assign({ who, ex, t, sc: { v: 'sb', k, q, n } }, o), L = had ? [
      F('sen', 'にっこり', 'よく 聞いて くれたのう。' + n + 'つめの バッジじゃ。', 'get', n < SB.length ? { act: 'sbend', se: 'badge' } : { se: 'badge' }),
      ...(n < SB.length ? [] : [F('sen', 'おどろき', 'おお…！ 6つ そろったのじゃ！ 時の 旅人じゃのう、◯◯。', 'ring', { act: 'sbend', se: 'clear' })]),
    ] : [
      F('sen', 'にっこり', 'よく 聞いて くれたのう、◯◯。ほうびに、この バッジを さずけよう。', 'up', { se: 'magic' }),
      F(undefined, undefined, undefined, 'get', { act: 'btn', b: '次へ', se: 'badge' }),
      F('han', 'おどろき', 'わあ、せんにんの バッジだ！ 話に 出て きた 道具の 形だね。', 'two'),
      F('han', 'にっこり', '次からは、最初の 画面の［せんにんの バッジ］を おしてね。', 'how', { t2: 'いつでも 今の 話を 思い出せるし、ゲームでも 遊べるんだ。' }),
      F('sen', 'ふつう', 'うむ。ゲームは、わしの じゅつで その 時代へ 行って 遊ぶのじゃ。', 'slots', { t2: 'まだ 聞いて いない 話も、そこで 聞ける。あわてなくて よいぞ。' }),
      F('han', 'おどろき', 'えっ、昔に 行けるの!?', 'hop', { act: 'sbgo' }),
      F('sen', 'にっこり', 'バッジは にげん。行きたく なったら、いつでも 言うて くれんか。', 'me', { act: 'sbend' }),
    ];
    return [QUESTS[0][1][0], ...L.map((s, i) => Object.assign({ n: i + 1, ms: null }, s))];
  };
  // 昔へ 行く（版46：バッジを もらった 人は だれでも）。note＝おせない わけ。back＝クエストの とちゅうから 行った 時の もどり先。ゲームは 遊ぶ版だけが 読みこむ
  const old = (q, note, back) => { const no = window.MK ? note : '遊ぶ版で 行けるよ', b = btn('昔へ 行く' + (no ? '<br><span class="sbn">' + no + '</span>' : ''), () => { senAsk(); MK.back = back; MK.run(MK.games[q]); }); b.disabled = !!no; return b; }; // ゲームの 順は バッジの 順と 同じ
  const again = L => () => { ST = L; BG0 = 0; go(L.length - 1); }; // ゲームの 後は、会話の 最後（つづきを 聞く・クエストを 終える）へ
  ACT.sbgo = () => { SV.sb[AW.q] = 1; save(); row(old(AW.q, '', again(ST)), btn('あとで', next)); }; // ここから ゲームへ 行っても、バッジは 残る
  ACT.sbend = () => {
    SV.sb[AW.q] = 1; save(); const e = btn(qi2() ? 'クエストを 終える' : '話の 一覧へ', AW.end), c = AW.cont && btn('つづきを 聞く', AW.cont);
    if (c) row(c, e); else $('ctl').append(e);
    if (S.n === 1 || cnt(SV.sb) === SB.length) $('ctl').append(old(AW.q, '', again(ST)));
  };
  const qi2 = () => !run; // クエストの 中で もらったか（一覧から なら run が ある）

  // ---- 絵：道具
  const R = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); }, P = (c, p) => { g.fillStyle = c; g.beginPath(); p.forEach(q => g.lineTo(q[0], q[1])); g.fill(); };
  const TOOL = [ // (x,y)＝まん中、r＝バッジの 半径
    (x, y, r) => { const s = r / 40, b = y + 22 * s, w = q => { disc(q, b - 10 * s, 10 * s, '#412402'); disc(q, b - 10 * s, 6.6 * s, '#BA7517'); disc(q, b - 10 * s, 2 * s, '#412402'); }; R('#854F0B', x - 26 * s, b - 24 * s, 52 * s, 14 * s); R('#633806', x - 29 * s, b - 27 * s, 58 * s, 4 * s); w(x - 15 * s); w(x + 15 * s);
      R('#378ADD', x - 4 * s, b - 40 * s, 8 * s, 13 * s); disc(x, b - 44 * s, 5 * s, '#412402'); disc(x, b - 43 * s, 3.6 * s, '#E8B98A'); R('#378ADD', x + 3 * s, b - 38 * s, 13 * s, 3 * s); },
    (x, y, r) => { const s = r / 34; g.save(); g.translate(x - 6 * s, y + 4 * s); g.rotate(rad(60)); disc(0, 4 * s, 11 * s, '#2b2f38'); g.fillStyle = '#5F5E5A'; g.beginPath(); g.ellipse(-2 * s, 3 * s, 6 * s, 7 * s, 0, 0, 7); g.fill(); R('#2b2f38', -2.5 * s, -32 * s, 5 * s, 28 * s); g.restore(); },
    (x, y, r) => { const s = r / 27, q = L => L.map(p => [x + p[0] * s, y + p[1] * s]); P('#378ADD', q([[-14, -12], [8, -15], [18, 0], [6, 14], [-15, 11]])); P('#B5D4F4', q([[-14, -12], [8, -15], [3, -6], [-9, -4]])); P('#85B7EB', q([[3, -6], [8, -15], [18, 0], [6, 14]])); [[-7, 3], [-1, 6]].forEach(p => disc(x + p[0] * s, y + p[1] * s, 2.4 * s, '#F8C830')); },
    (x, y, r) => { R('#5F5E5A', x - .5, y - r * .85, 1.5, r * .85); g.save(); g.translate(x, y + r * .1); g.rotate(rad(-14)); P('#E24B4A', [[0, -r * .11], [-r * .72, 0], [0, r * .11]]); P('#8a8f98', [[0, -r * .11], [r * .72, 0], [0, r * .11]]); g.restore(); disc(x, y + r * .1, r * .12, '#BA7517'); },
    (x, y, r) => { const a = 40, d = r * .72; disc(x, y, d, '#633806'); disc(x, y, d * .88, '#fcfcfc'); for (let i = 0; i < 8; i++) { const b = a + i * 45, l = d * (i % 2 ? .5 : .8), w = i ? '#378ADD' : '#E24B4A'; P(i % 2 ? '#C89B5A' : w, [[x + vx(b) * l, y + vy(b) * l], [x + vx(b + 90) * d * .12, y + vy(b + 90) * d * .12], [x - vx(b + 90) * d * .12, y - vy(b + 90) * d * .12]]); } disc(x, y, d * .12, '#412402'); },
    (x, y, r) => { R('#633806', x - r * .05, y - r * .3, r * .1, r * 1.05); const e = (a, b, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y - r * .3, a * r, b * r, 0, 0, 7); g.fill(); }; e(.6, .34, '#BA7517'); e(.5, .27, '#F1EFE8'); g.lineWidth = Math.max(1.5, r * .08); g.lineCap = 'round'; [[-50, '#E24B4A'], [130, '#8a8f98']].forEach(q => { g.strokeStyle = q[1]; g.beginPath(); g.moveTo(x, y - r * .3); g.lineTo(x + vx(q[0]) * r * .4, y - r * .3 + vy(q[0]) * r * .2); g.stroke(); }); },
  ];
  const medal = (i, x, y, r, s, sh) => { // s＝2 もらった、1 うすい かげ、0「？」。sh＝光り方 0〜1
    if (s < 2) { disc(x, y, r, '#4a5263'); disc(x, y, r * .9, '#2f3645'); if (!s) return lab('？', x, y, { c: '#8a8f98', z: r * .9 }); disc(x, y, r * .9, '#FAEEDA'); TOOL[i](x, y, r); g.globalAlpha = .6; disc(x, y, r * .9, '#2f3645'); g.globalAlpha = 1; return; }
    if (sh) { g.globalAlpha = .35 * sh; disc(x, y, r * 1.18, '#F8C830'); g.globalAlpha = 1; } disc(x, y, r, '#EF9F27'); disc(x, y, r * .9, '#FAEEDA'); TOOL[i](x, y, r);
  };
  const GOLD = { bg: '#F8C830', z: 10 }, WH = { c: '#fcfcfc', z: 9 };
  const night = () => { R('#243042', 0, 0, W, H); R('#27500A', 0, 158, W, 42); for (let i = 0; i < 7; i++) tree(8 + i * 38, 150 + i % 2 * 5); };
  const sage = (x, y, s, ex, t) => { R('#7F77DD', x + 2 * s, y + 14 * s, 12 * s, 6 * s); bust(CH.sen, ex, x, y, s, t); }; // (x,y)＝左上
  const hut = (x, y, s) => { R('#B5D4F4', x - 40 * s, y - 40 * s, 80 * s, 50 * s); R('#C9A46B', x - 40 * s, y + 8 * s, 80 * s, 30 * s); P('#4d6b57', [[x - 34 * s, y - 14 * s], [x, y - 32 * s], [x + 34 * s, y - 14 * s]]); R('#8a6a48', x - 26 * s, y - 14 * s, 52 * s, 24 * s); R('#2b2f38', x - 6 * s, y - 6 * s, 12 * s, 16 * s); }; // 昔の 町
  const slots = (q, n, y, r, t) => SB.forEach((b, i) => { const me = i === q, on = SV.sb[i] || me; medal(i, 26 + i * 37.5, y, r, on ? 2 : 0, me ? .6 + .4 * Math.sin(t * 5) : 0); }); // 6つの わく
  VIEW.sb = (sc, Z, t) => {
    const k = sc.k, q = sc.q, two = line2(Z, t)[0], u = sm(t / .7);
    if (k === 'up') { // 仙人の つえの 先に 光の つぶが 集まる
      night(); sage(20, 72, 6, 'にっこり', t); R('#854F0B', 132, 66, 5, 122); const p = Math.min(1, t / 3); glow(134, 60, 5 + 9 * p + Math.sin(t * 5), '#F8C830', .9);
      for (let i = 0; i < 16; i++) { const v = (t * .5 + i / 16) % 1, a = i * 67 + v * 80; R(i % 3 ? '#F8C830' : '#CECBF6', 134 + vx(a) * 70 * (1 - v), 60 + vy(a) * 56 * (1 - v), 3, 3); } spr(MEF, 164, 150, 3); spr(HANF, 202, 150, 3); }
    else if (k === 'get') { // バッジが わくに はまる
      R('#10141c', 0, 0, W, H); for (let i = 0; i < 12; i++) { g.globalAlpha = .16; P('#F8C830', [[CX, 76], [CX + vx(i * 30 + t * 10) * 150, 76 + vy(i * 30 + t * 10) * 150], [CX + vx(i * 30 + 9 + t * 10) * 150, 76 + vy(i * 30 + 9 + t * 10) * 150]]); } g.globalAlpha = 1;
      medal(q, CX, 76, 44 * u, 2, 1); lab('せんにんの バッジ', CX, 14, { c: '#F8C830', z: 12 }); lab(SB[q][0], CX, 138, { c: '#fcfcfc', z: 13 }); if (t > .9) slots(q, sc.n, 174, 15, t); }
    else if (k === 'two') { night(); disc(68, 80, 36, '#BA7517'); disc(68, 80, 31, '#F8C830'); comp(68, 80, 20, 0, 270, 0, { noStr: 1 }); lab('クエストの バッジ', 68, 132, WH); medal(q, 172, 80, 38, 2, .6 + .4 * Math.sin(t * 4)); lab('せんにんの バッジ', 172, 132, GOLD); spr(MEF, 66, 158, 3); spr(HANF, 138, 158 - Math.abs(Math.sin(t * 6)) * 5, 3); }
    else if (k === 'how' && !two) { // 始まりの 画面の どこを おすか
      R('#C0DD97', 0, 0, W, H); trees(CX, CY, [90], 8, 150, 92); R('#10141c', 100, 6, 124, 188); R('#243042', 106, 14, 112, 172); lab('コンパスクエスト', 162, 28, { c: '#fcfcfc', z: 11 }); spr(MEF, 126, 42, 2); spr(HANF, 172, 42, 2);
      [['つづきから', 76], ['はじめから', 98]].forEach(b => { R('#FAEEDA', 112, b[1], 100, 17); lab(b[0], 162, b[1] + 8, { z: 9 }); }); R('#FAEEDA', 112, 122, 30, 28); lab('設定', 127, 136, { z: 9 }); glow(180, 136, 20 + Math.sin(t * 5) * 2, '#F8C830', .5); R('#F8C830', 146, 122, 66, 28); lab('せんにんの', 179, 130, { z: 9 }); lab('バッジ', 179, 142, { z: 9 }); const h = Math.abs(Math.sin(t * 3)) * 6; spr(HAND, 184, 146 + h, 4); spr(HANF, 16, 100, 6); }
    else if (k === 'how') { night(); [[62, '話を 思い出す'], [178, 'ゲームで 遊ぶ']].forEach((b, i) => { R('#F8C830', b[0] - 52, 26, 104, 104); if (i) { hut(b[0], 78, 1.24); spr(MEF, b[0] - 18, 90, 3, { y: '#378ADD' }); } else { R('#10141c', 13, 29, 98, 98); sage(b[0] - 24, 44, 3, 'にっこり', t); lab('…', 96, 50, { z: 14, bg: '#FAEEDA' }); } lab(b[1], b[0], 144, GOLD); }); }
    else if (k === 'slots') { R('#10141c', 0, 0, W, H); if (two) { slots(q, sc.n, 120, 16, t); lab('まだの 話も、後から 聞ける', CX, 60, GOLD); } else { const r = 20 + 52 * sm((t - .5) / 1.6); g.save(); g.beginPath(); g.arc(CX, 92, r, 0, 7); g.clip(); hut(CX, 96, 2); g.restore(); g.strokeStyle = '#F8C830'; g.lineWidth = 4; g.beginPath(); g.arc(CX, 92, r, 0, 7); g.stroke(); lab('昔の 時代', CX, 184, GOLD); } }
    else if (k === 'hop') { night(); hut(196, 70, .8); g.strokeStyle = '#F8C830'; g.lineWidth = 3; g.strokeRect(164, 38, 64, 62); const y = Math.abs(Math.sin(t * 5)) * 16; spr(HANF, 60, 84 - y, 8); lab('!?', 40, 70 - y, { z: 18, c: '#fcfcfc', bg: '#378ADD' }); }
    else if (k === 'me') { night(); spr(MEF, 72, 66, 8); medal(q, 150, 150, 20 * u, 2, .6 + .4 * Math.sin(t * 4)); }
    else if (k === 'ring') { R('#10141c', 0, 0, W, H); SB.forEach((b, i) => { const a = i * 60 + t * 14; medal(i, CX + vx(a) * 68, 100 + vy(a) * 68, 24, 2, .6 + .4 * Math.sin(t * 4 + i)); }); spr(MEF, CX - 24, 76, 4); }
  };

  // ---- 始まりの 画面の 中：一覧（sb）→ えらんだ バッジ（sb1）→ 話の 一覧（sbt）
  const dim = c => ({ c: c || '#9098a0', z: 7.5 });
  MENU.sb = {
    ui(back) {
      const gr = document.createElement('div'); gr.id = 'sbgrid'; const pickB = i => menu('sb1', i);
      SB.forEach((b, i) => { const x = btn(st(i) ? b[0] : '？', () => pickB(i)); x.disabled = !st(i); gr.append(x); }); $('ctl').append(gr); back('top');
      Z.tt = (x, y) => { const i = (x > 120 ? 1 : 0) + 2 * Math.floor((y - 21) / 59); if (y > 21 && st(i)) { se('ok'); pickB(i); } }; // 絵の バッジを おしても えらべる
    },
    pic(Z, t) {
      R('#10141c', 0, 0, W, H); lab(ura ? '全部の 話と ゲーム' : 'せんにんの バッジ　' + cnt(SV.sb) + '／' + SB.length, CX, 11, { c: '#F8C830', z: 11 });
      SB.forEach((b, i) => { const s = st(i), x = 28 + i % 2 * 120, y = 50 + (i >> 1) * 59; medal(i, x, y, 23, s, .5); lab(s ? b[0] : '？', x + 58, y - 8, { c: s > 1 ? '#fcfcfc' : '#9098a0', z: 9.5 }); lab(s > 1 ? b[1] : s ? '話が 聞けるよ' : 'クエスト' + (i + 1) + 'の 後で', x + 58, y + 7, dim(s === 1 && '#F8C830')); });
    },
  };
  const big = (Z, t, ti) => { const q = Z.mq, s = st(q); R('#10141c', 0, 0, W, H); medal(q, CX, 84, 52, s, .6 + .4 * Math.sin(t * 3)); lab(ti || SB[q][0], CX, 14, { c: '#F8C830', z: 13 }); lab(SB[q][1] + 'の ' + SB[q][2], CX, 156, { c: '#fcfcfc', z: 11 }); return s; };
  MENU.sb1 = {
    ui(back) { const q = Z.mq, b = btn('話を 聞く', () => menu('sbt', q)); b.className = 'on'; $('ctl').append(b, old(q, st(q) < 2 && '話を 聞くと 行けるよ')); back('sb'); },
    pic(Z, t) { if (big(Z, t) < 2) lab('話を 聞くと、バッジが もらえるよ', CX, 180, { c: '#F8C830', z: 9 }); },
  };
  MENU.sbt = {
    ui(back) { const q = Z.mq; TL[q].forEach((x, j) => $('ctl').append(btn((SV.tl[q + ':' + j] ? '✓ ' : '') + x.t, () => listen(q, j)))); back('sb1'); },
    pic(Z, t) { if (big(Z, t, 'どの 話を 聞く？') < 2 && TL[Z.mq].length > 1) lab('バッジの 話：' + TL[Z.mq][SB[Z.mq][3]].t, CX, 180, { c: '#F8C830', z: 9 }); },
  };

  // ---- 自分で 確かめる：どの クエストにも 話と バッジが あり、会話の 読み・長さ・絵が そろうか
  ok(SB.length === QUESTS.length, 'バッジの 数'); TL.forEach((L, q) => { ok(L.length && L.every(x => x.b >= x.a), '話の 始まりと 終わり：' + q); ok(L[SB[q][3]], 'バッジの 話：' + q); ok(QUESTS[q][1].filter(s => s.sb).length === 1 && QUESTS[q][1].some(s => s.id === 'bdg'), 'バッジを もらう 所：' + q); });
  SB.forEach((b, q) => { for (let had = 0; had < SB.length; had++) check(talk(q, had)); });
  console.log('仙人の バッジの検査 ok');
  if (window.MK) { MK.test(); ok(MK.games.length === SB.length && MK.games.every((m, i) => m.no === i + 1), 'バッジと ゲームの 順'); MK.home = () => { if (MK.back) return MK.back(); go(0); menu('sb'); }; } // 遊ぶ版だけ（動くコンテは ゲームを 読みこまない）
  go(0);
})();
