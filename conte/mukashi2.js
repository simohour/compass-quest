'use strict';
// コンパスクエスト 第2版：昔へ 行く ゲーム 1「人形の 代わり」・3「くもりの 船」・5「500年前の かじ取り」。コンテ＝docs/第2版_ミニゲームのコンテ.md
// 試しページ（try2.html）と 遊ぶ版（play.html）が 読みこむ。部品は mukashi.js の MK
(() => {
  const { G, YEL, YL, NAVY, R, P, robe, wear, kid, man, top, ME0, HAN0, hall, town, turn, flat, hold, ask, goOn, keep, ring, seq, iku, kaeru } = MK;
  Object.assign(PAL, { H: '#D9A441', M: '#8a6a48', m: '#6b4f34', N: '#85B7EB', q: '#185FA5' });
  const WH = { bg: '#fcfcfc', z: 10 }, CR = { bg: '#FAEEDA', z: 9 }, BL = { bg: '#B5D4F4', z: 10 };
  const side = (F, c) => F.map((r, i) => i > 5 ? r : c + r.slice(1, 15) + c), beard = (F, c) => F.slice(0, 5).concat(['.offf' + c.repeat(2) + 'ff' + c.repeat(2) + 'fffo.', '..offf' + c.repeat(4) + 'fffo..', '...oo' + c.repeat(6) + 'oo...']);
  const wearP = (id, c) => Object.assign({}, CH[id], { c, rows: CH[id].rows.slice(0, 13).concat(robe(c)) }); // 昔の 服の 仲間
  Object.assign(CH, {
    bakin: { name: 'ばきん', bg: '#B5D4F4', my: 10, c: 'B', rows: ['......KKKK......', '......KKKK......', '....KKKKKKKK....', '...KKKKKKKKKK...', '..KKKKKKKKKKKK..'].concat(F8, robe('B')) },
    kaji: { name: 'かじ取り', bg: '#B5D4F4', my: 10, c: 'M', rows: ['.....HHHHHH.....', '...HHHHHHHHHH...', '..HHHHHHHHHHHH..', '.HHHHHHHHHHHHHH.', '.HHHHffffffHHHH.'].concat(beard(side(F8, 'H'), 'H'), ['..MMMMwwwwMMMM..', '.MMMMMMwwMMMMMM.', '..MMMMMMMMMMMM..']) },
    suna: { name: '子ども', bg: '#9FE1CB', my: 10, c: 'q', st: 1, rows: ['...m..mm..m.....', '...mmmmmmmmmm...', '..mmmmmmmmmmmm..', '..mmmmmmmmmmmm..', '.mmmffmmmffmmmm.'].concat(F8, ['....qqqqqqqq....', '...wwwwwwwwww...', '..qqqqqqqqqqqq..']) },
    hanM: wearP('han', 'M'), leadN: wearP('lead', 'N'), meN: wearP('me', 'N'),
  });
  CH.meB = wearP('me', 'B');
  Object.assign(VO, { bakin: [.95, 1.05], kaji: [.7, 1], suna: [1.7, 1.1], hanM: VO.han, leadN: VO.lead, meN: VO.me, meB: VO.me });
  const ex = (o, t) => Object.assign({}, YL, o, t), kai = i => ['こんどは', 'つぎは', 'さいごは'][Math.min(2, i)];
  const fan = (x, y, r, a, b, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(x, y); g.arc(x, y, r, rad(Math.min(a, b) - 90), rad(Math.max(a, b) - 90)); g.fill(); };
  const pt = (x, y, a, d) => [x + vx(a) * d, y + vy(a) * d];
  const arrow = (x, y, a, L, c, w = 4) => { const q = pt(x, y, a, L); g.strokeStyle = g.fillStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.lineTo(q[0], q[1]); g.stroke(); g.beginPath(); [0, 145, -145].forEach(k => { const e = pt(q[0], q[1], a + k, w * 2.2); g.lineTo(e[0], e[1]); }); g.fill(); };
  const sun = (x, y, r, t) => { for (let i = 0; i < 8; i++) { const q = pt(x, y, i * 45 + t * 10, r + 6); disc(q[0], q[1], 2, '#EF9F27'); } glow(x, y, r, YEL, .9); };
  const V = (v, f) => { VIEW[v] = (sc, Z, t) => f[sc.k](sc, Z, t); return k => typeof k === 'string' ? { v, k } : Object.assign({ v }, k); };

  // ======== 1 人形の 代わり
  const wheel = (x, y, r, a = 0) => { disc(x, y, r, '#412402'); disc(x, y, r * .66, '#BA7517'); g.save(); g.translate(x, y); g.rotate(a); R('#412402', -r * .7, -1, r * 1.4, 2); R('#412402', -1, -r * .7, 2, r * 1.4); g.restore(); };
  const cart = (x, y, s, doll) => { R('#854F0B', x - 26 * s, y - 24 * s, 52 * s, 14 * s); R('#633806', x - 29 * s, y - 27 * s, 58 * s, 4 * s); R(YEL, x - 26 * s, y - 18 * s, 52 * s, 2 * s); wheel(x - 15 * s, y - 10 * s, 10 * s); wheel(x + 15 * s, y - 10 * s, 10 * s); if (doll) { R('#378ADD', x - 4 * s, y - 40 * s, 8 * s, 13 * s); disc(x, y - 44 * s, 5 * s, '#412402'); disc(x, y - 43 * s, 3.6 * s, '#E8B98A'); R('#378ADD', x + 3 * s, y - 38 * s, 12 * s, 3 * s); } };
  const cartTop = (x, y, a, s) => { g.save(); g.translate(x, y); g.rotate(rad(a)); g.scale(s, s); [-1, 1].forEach(k => { R('#412402', k * 30 - 4, -24, 8, 22); R('#412402', k * 30 - 4, 6, 8, 22); }); R('#633806', -27, -34, 54, 68); R('#854F0B', -24, -31, 48, 62); for (let i = 0; i < 4; i++) R('#633806', -24, -18 + i * 14, 48, 2); R('#633806', -14, -52, 4, 20); R('#633806', 10, -52, 4, 20); g.restore(); }; // 上から 見た 車（ぼうの 方が 前）
  const ground = a => { R('#C9A46B', 0, 0, W, H); g.save(); g.translate(CX, CY); g.rotate(rad(a)); g.fillStyle = '#B89058'; for (let i = 0; i < 60; i++) g.fillRect(hsh(i, 1) * 340 - 170, hsh(i, 2) * 340 - 170, 6, 3); g.restore(); }; // 地面。体を 回すと 地面が 回って 見える
  const DEG = () => Math.abs(G.e || 0) <= 15 ? 0 : Math.abs(G.e) <= 45 ? 1 : 2, ZURE = ['ぴたり', '少し', '大きく'];
  const NIN = V('nin', {
    mome: (sc, Z, t) => { hall(); man('yaku', 178, 150, 2, 'こまった', t + 1); cart(116, 180, 1.4); man('bakin', 40, 186, 3, 'こまった', t); man('yaku', 208, 188, 2.6, 'こまった', t); lab('そんな 車は 無い！', 180, 40, WH); lab('作れます', 44, 104, WH); },
    noru: (sc, Z, t) => { const [two, u] = line2(Z, t); hall(); cart(130, 180, 1.8); if (two) { const k = sm(u / .8); kid(ME0, mix(212, 130, k), 188 - Math.sin(k * 3.14) * 26 - 56 * k, 4); lab('人形の 代わり', 130, 60, YL); } else { glow(130, 122, 12 + Math.sin(t * 4) * 2, YEL, .4); lab('人形の 台', 130, 122, CR); kid(ME0, 212, 188, 4); } man('bakin', 44, 186, 3, two ? 'にっこり' : 'ふつう', t); },
    nai: (sc, Z, t) => { hall(); kid(HAN0, 92, 188, 8); const y = 120 + Math.sin(t * 5) * 3; R('#FAEEDA', 160, y, 44, 34); R('#C89B5A', 160, y, 44, 6); lab('からっぽ', 182, y + 20, { z: 10 }); lab('コンパスが ない', 182, y - 12, WH); lab('？', 92, 66, { bg: '#378ADD', c: '#fcfcfc', z: 16 }); },
    taiyo: (sc, Z, t) => { keep(Z, t); const a = 180 - Z.h, q = pt(CX, 108, a, 84); ground(-Z.h); cartTop(CX, 112, 0, 1.1); dots(CX, 108, a, 74, '#BA7517'); sun(q[0], q[1], 11, t); const l = pt(CX, 108, a, 62); lab('昼の 太陽', Math.max(30, Math.min(W - 30, l[0])), l[1], YL); topv(CX, 108, 0, 20, 'me', 0, 0, 0, PAL.B); ring(CX, 108, 34, Z.fin ? 1 : Z.kp / S.sec); lab(Z.fin ? '前が 南' : '太陽を 前に', CX, 190, Z.fin ? YL : CR); flat(); },
    toji: (sc, Z, t) => { R('#10141c', 0, 0, W, H); const p = sm((t - 1) / 1.2); bust(p > .5 ? Object.assign({}, CH.meB, { slit: 1 }) : CH.meB, 'ふつう', 72, 34, 6, 1); lab('南を おぼえる', CX, 16, YL); lab('画面を おすと 車が 動く', CX, 184, { c: '#fcfcfc', z: 13 }); spr(HAND, 196, 140 + Math.abs(Math.sin(t * 3)) * 8, 4); },
    kura: (sc, Z, t) => { turn(); if (t < 1.3) step(); R('#10141c', 0, 0, W, H); const b = Math.sin(t * 16) * (t < 1.3 ? 2 : 0); bust(Object.assign({}, CH.meB, { slit: 1 }), 'ふつう', 84, 44 + b, 4.5, 1); wheel(70, 156 + b, 16, t < 1.3 ? t * 6 : 7.8); wheel(170, 156 + b, 16, t < 1.3 ? t * 6 : 7.8); lab('目を とじて いるよ', CX, 24, { c: '#B4B2A9', z: 12 }); flat(); },
    kotae: (sc, Z, t) => { const e = -(G.e || 0), u = sm((t - .6) / 1), q = pt(CX, 112, e, 86), l = pt(CX, 112, e, Math.abs(e) > 90 ? 70 : 92); ground(20); cartTop(CX, 118, 0, 1.1); fan(CX, 112, 84, 0, e * u, 'rgba(248,200,48,.55)'); dots(CX, 112, 0, 84, '#378ADD'); if (u >= 1) { dots(CX, 112, e, 80, '#BA7517'); sun(q[0], q[1], 9, t); } topv(CX, 112, 0, 20, 'me', 0, 0, 0, PAL.B);
      lab('きみの 南', CX + (e > 0 ? -44 : 44), 14, BL); if (u >= 1) lab('本当の 南', Math.max(34, Math.min(W - 34, l[0] + (e > 0 ? 34 : -34))), Math.max(30, Math.min(168, l[1] + 12)), YL); lab('この はばが ずれ', CX, 190, CR); },
    pita: (sc, Z, t) => { hall(); const u = sm(t / .5); g.save(); g.translate(150, 178); g.rotate(rad(88 * u)); man('yaku', 0, 6, 3, 'おどろき', t); g.restore(); lab('ひえー', 196, 128, WH); cart(76, 184, 1.5); kid(ME0, 76, 146, 4); lab('ぴたり', 76, 78, ex({ z: 16 })); },
    zure: (sc, Z, t) => { ground(0); const k = t % 3 / 3, x = 40 + k * 150; R('#B89058', 0, 128, W, 14); for (let i = 0; i < 9; i++) R('#8a6a48', 8 + i * 28, 134, 14, 2); wheel(x, 98, 34, k * 5 + (k > .5 ? 1.5 : 0)); if (k > .45 && k < .7) { for (let i = 0; i < 4; i++) R('#FAEEDA', x - 46 - i * 9, 120 - i * 5, 8, 3); lab('つるっ', x, 48, WH); } lab('車輪が すべると、ずれる', CX, 180, YL); },
    hashi: (sc, Z, t) => { // くねくね 走っても、人形の 手は いつも 南（絵の 中の 南＝120）
      ground(0); const S0 = 120, X = u => 24 + u * 192, Y = u => 96 + Math.sin(u * 9) * 44; g.strokeStyle = '#B89058'; g.lineWidth = 20; g.beginPath(); for (let u = 0; u <= 1; u += .04) g.lineTo(X(u), Y(u)); g.stroke();
      const u = t % 8 / 8, x = X(u), y = Y(u), a = Math.atan2(192, -Math.cos(u * 9) * 9 * 44) / Math.PI * 180, q = pt(x, y, S0, 44); cartTop(x, y, nrm(a), .75); arrow(x, y, S0, 34, YEL, 5); top(x, y, S0, 10, '#378ADD'); lab('南', Math.min(W - 10, q[0]), q[1], YL); man('yaku', 30, 196, 1.8, 'おどろき', t); man('bakin', 206, 60, 1.8, 'にっこり', t); lab('人形の 手は いつも 南', CX, 188, CR); },
    maki: (sc, Z, t) => { const two = line2(Z, t)[0]; maki(); cart(68, 114, 1, 1); lab('車を 作った', 68, 128, { z: 9 }); if (two) { [[152, 86, 15], [180, 80, 11], [190, 104, 13]].forEach((q, j) => { for (let i = 0; i < 8; i++) { const p = pt(q[0], q[1], i * 45 + t * (j % 2 ? 30 : -30), q[2]); R('#BA7517', p[0] - 2, p[1] - 2, 5, 5); } disc(q[0], q[1], q[2], '#BA7517'); disc(q[0], q[1], q[2] * .4, '#E9D9B0'); }); lab('中の しかけ ？', 172, 130, { z: 9 }); } },
  });
  const maki = () => { R(NAVY, 0, 0, W, H); R('#E9D9B0', 18, 26, 204, 116); R('#B89C66', 10, 20, 10, 128); R('#B89C66', 220, 20, 10, 128); R('#B89C66', 119, 34, 2, 100); lab('本当', 68, 42, YL); lab('そうぞう', 172, 42, { bg: '#B5D4F4', z: 10 }); kid(MEF, 98, 196, 3); kid(HANF, 142, 196, 3); }; // 帰った 後の 巻物（左＝本当、右＝そうぞう）
  // 目を とじた まま 進める。センサーが 来て いる 間は 画面 全体が 1つの ボタン。w＝曲がる 向き（90 右・-90 左・180 後ろ。無ければ「南だと 思う 方」）
  ACT.kurai = () => {
    Z.h = G.h; const h0 = G.h, w = S.w, no = x => { se('bad'); speak(x + (S.t || ''), S.who); };
    const push = () => {
      if (senOn() && SEN.tilt) return no('スマホを 平らに 持って くださいね。'); const e = dif(Z.h, h0);
      if (w != null && !(w === 180 ? Math.abs(e) >= 125 : e * w > 0 && Math.abs(e) >= 45 && Math.abs(e) <= 135)) return no('車と 向きが ちがいます。もう 1回 言いますね。');
      if (w == null) G.e = dif(Z.h, 180); se('ok'); next();
    };
    Z.ctl = () => { $('ctl').innerHTML = ''; const on = senOn(), b = btn(on ? '目を とじた まま、<br>向いたら 画面を おす' : '向いた', push, ''); if (on) b.style.cssText = 'position:fixed;inset:0;z-index:9;border:0;border-radius:0;background:#000;color:#5f646c'; else { row(hold('↺ 左へ 回る', -1), hold('右へ 回る ↻', 1)); } $('ctl').append(b); if (!on) ask(); };
    Z.so = senOn(); Z.ctl();
  };
  const TURN = { 90: ['右へ', '、ま横まで 右を 向いて ください。'], '-90': ['左へ', '、ま横まで 左を 向いて ください。'], 180: ['後ろへ', '、ま後ろまで 回って ください。'] };
  const wild = n => { const o = [90, -90, 180]; let L; do L = Array.from({ length: n }, () => o[Math.random() * 3 | 0]); while (nrm(L.reduce((a, b) => a + b, 0)) === 0 || L.some((x, i) => i && x === L[i - 1])); return L; }; // さいごに 南へ もどって しまう 順と、同じ 曲がりが 続く 順は 出さない
  const nin = (again, list) => {
    const [L, F] = seq(); list = list || (again ? wild(G.lv) : [90, 180]); if (!again) G.lv = 2;
    if (!again) {
      iku(F); F('hanO', 'おどろき', 'わっ、ぼくたちの 服が かわってる！', { v: 'mukashi', k: 'tsuita' }, { se: 'sur' });
      F('yaku', 'ふつう', '南を 指す 車など、作り話で ございましょう。', NIN('mome'));
      F('bakin', 'ふつう', '言い合うより、ためす 方が 早いです。車に 乗って もらえますか。', NIN('noru'), { t2: '人形が まだ できて いません。きみが 代わりに 南を 指す 役です。' });
      F('hanO', 'こまった', 'ここには コンパスが ないんだ…。ばきんさん、南は どっちですか？', NIN('nai'));
    }
    F('bakin', 'にっこり', '昼の 太陽の 方が 南です。北の ちょうど 反対ですね。そちらを 向きましょう。', NIN('taiyo'), { id: 'n4', act: 'awase', d: 180, tol: 15, sec: 1.5 });
    F('bakin', 'ふつう', '目を とじて、南を おぼえて いて ください。画面を おすと 車が 動きます。', NIN('toji'), { act: 'btn', b: '目を とじた' });
    list.forEach((w, i) => F('bakin', 'ふつう', (i ? kai(i - 1) : '車が') + ' ' + TURN[w][0] + (i ? '。' : ' 曲がります。') + '体ごと' + TURN[w][1], NIN('kura'), { act: 'kurai', w }));
    F('bakin', 'ふつう', 'さあ、人形の 出番です。南だと 思う 方へ 体を 向けて ください。', NIN('kura'), { id: 'n8', act: 'kurai' });
    F('bakin', 'にっこり', '目を 開けて ください。本当の 南は、こちらです。', NIN('kotae'));
    L.push({ n: L.length, f: () => DEG() ? { who: 'bakin', ex: 'にっこり', t: '曲がる たびに、少しずつ ずれますね。車輪が すべるのと 同じです。', sc: NIN('zure') } : { who: 'yaku', ex: 'おどろき', t: 'な、なんと！ ぴたりと 南で ございます！', sc: NIN('pita'), se: 'clear' } });
    if (!again) {
      F('bakin', 'にっこり', 'わたしの 歯車は、曲がった 分を 数えて もどします。ほら、人形が 南を 指しました。', NIN('hashi'));
      kaeru(F); F('sen', 'ふつう', 'ばきんが 車を 作り、みなが おどろいたのは 本当の 話じゃ。', NIN('maki'), { t2: '中の しかけは 伝わって おらん。歯車は 後の 時代の 本から 考えた 形じゃ。' });
    }
    F(undefined, undefined, undefined, { v: 'mukashi', k: 'kekka' }, { act: 'mend' }); return L;
  };
  MK.add({ no: 1, name: '人形の 代わり', ago: '1800年ほど 前', yr: 240, old: town, at: 'n4', ic: (x, y) => cart(x, y + 16, .8, 1), build: again => { if (again && !DEG()) G.lv = Math.min(4, G.lv + 1); return nin(again); },
    chk: () => [G.e = 0, G.e = 90].flatMap(e => { G.e = e; return [nin(), nin(1, [-90, 180, 90, -90])]; }),
    res: t => { lab('南の ずれ', CX, 28, { c: YEL, z: 13 }); lab(ZURE[DEG()], CX, 62, { c: '#fcfcfc', z: 30 }); fan(CX, 170, 76, 0, -(G.e || 0), 'rgba(248,200,48,.6)'); dots(CX, 170, 0, 76, '#85B7EB'); topv(CX, 170, 0, 13, 'me', 0, 0, 0, PAL.B); lab('曲がった 数 ' + G.lv + '回', 196, 186, { c: '#B4B2A9', z: 10 }); } });

  // ======== 3 くもりの 船
  const waves = (y, a, b, dx = 0) => { R(a, 0, y, W, H - y); for (let i = 0; i < 22; i++) R(b, nrm(i * 53 + dx) % 256 - 16, y + 6 + i * 17 % Math.max(8, H - 8 - y), 16, 2); };
  const cloud = (y0, dx = 0) => { R('#8a97a6', 0, 0, W, y0); for (let i = 0; i < 14; i++) disc((hsh(i, 1) * 300 + dx % 300 + 300) % 300 - 30, 10 + hsh(i, 2) * (y0 - 34), 24, i % 2 ? '#9aa6b4' : '#7c8998'); };
  const gem = (x, y, s, L, Q) => { P('#B5D4F4', [[x - 14 * s, y - 12 * s], [x + 10 * s, y - 14 * s], [x + 18 * s, y + 2 * s], [x + 4 * s, y + 14 * s], [x - 16 * s, y + 10 * s]]); P('#E6F1FB', [[x - 14 * s, y - 12 * s], [x + 10 * s, y - 14 * s], [x + 2 * s, y - 5 * s], [x - 10 * s, y - 4 * s]]); if (L != null) [[-6, L], [7, Q]].forEach(q => { disc(x + q[0] * s, y + 2 * s, 4.6 * s, '#7f9cba'); glow(x + q[0] * s, y + 2 * s, (1.4 + 2.4 * q[1]) * s, '#F8C830', .15 + .85 * q[1]); }); }; // L・Q＝左と 右の 光の 明るさ 0〜1
  const side1 = (x, y) => { P('#633806', [[x - 90, y], [x + 60, y], [x + 86, y - 26], [x + 78, y + 22], [x + 50, y + 38], [x - 80, y + 38], [x - 104, y - 20]]); R('#854F0B', x - 88, y + 5, 150, 4); R('#854F0B', x - 86, y + 17, 144, 3); };
  const sail = (x, y, k) => { R('#633806', x - 2, y - 104, 4, 104); g.fillStyle = '#F1EFE8'; g.beginPath(); g.moveTo(x + 2, y - 100); g.quadraticCurveTo(x + 2 + 54 * k, y - 62, x + 2, y - 26); g.fill(); g.fillStyle = '#85B7EB'; g.beginPath(); g.moveTo(x + 2, y - 74); g.quadraticCurveTo(x + 2 + 40 * k, y - 62, x + 2, y - 50); g.fill(); };
  const deck = (x, y) => { P('#412402', [[x, y - 84], [x + 40, y - 36], [x + 40, y + 30], [x, y + 72], [x - 40, y + 30], [x - 40, y - 36]]); P('#854F0B', [[x, y - 76], [x + 33, y - 34], [x + 33, y + 27], [x, y + 62], [x - 33, y + 27], [x - 33, y - 34]]); for (let i = 0; i < 4; i++) R('#633806', x - 33, y - 28 + i * 18, 66, 2); }; // 上から 見た 船（上が 頭）
  const seaTop = (a, t) => { R('#3f5f7d', 0, 0, W, H); g.save(); g.translate(CX, CY); g.rotate(rad(a)); g.fillStyle = '#5d7d9b'; for (let i = 0; i < 46; i++) g.fillRect(hsh(i, 1) * 340 - 170, hsh(i, 2) * 340 - 170 + Math.sin(t + i) * 2, 18, 2); g.restore(); };
  const YUKI = { 270: ['島は 西さ。', '西', '見えた、島だ！'], 90: ['家は 東さ。', '東', '見えた、家だ！'], 0: ['魚の 海は 北さ。', '北', '見えた、魚の 海だ！'] };
  const FN = V('fune', {
    tsuita: (sc, Z, t) => { cloud(140, t * 3); waves(134, '#3f5f7d', '#5d7d9b', t * 6); side1(118, 160); kid(MK.ME0M, 84, 164, 6); kid(MK.HAN0M, 146, 164 - Math.abs(Math.sin(t * 5)) * 4, 6); lab('1000年ほど 前の 北の 海', CX, 14, YL); },
    kumori: (sc, Z, t) => { cloud(140, t * 3); waves(134, '#3f5f7d', '#5d7d9b', t * 6); side1(118, 160); man('kaji', 76, 164, 3, 'こまった', t); kid(MK.ME0M, 146, 164, 4); lab('太陽は どこ？', 170, 40, WH); },
    tsukai: (sc, Z, t) => { cloud(140, t * 3); waves(134, '#3f5f7d', '#5d7d9b', t * 6); side1(70, 172); man('kaji', 44, 176, 3, 'にっこり', t); const two = line2(Z, t)[0], k = two ? Math.sin(t * 1.3) : -.8; gem(172, 78, 3, two ? .5 - .45 * k : .6, two ? .5 + .45 * k : .6); lab(two && Math.abs(k) < .25 ? '同じ！' : '2つの 光', 176, 132, two && Math.abs(k) < .25 ? YL : CR); if (two) carrow(172, 160, 20, k > 0 ? 200 : 20, k > 0 ? 340 : 160); },
    ishi: (sc, Z, t) => { // 太陽が 右に あれば 右の 光が 明るい。太陽＝本物の 南
      const e = keep(Z, t), k = Z.fin ? 0 : Math.max(-1, Math.min(1, -e / 60)); cloud(H, -Z.h * 3); gem(CX - 6, 92, 5.6, .5 - .48 * k, .5 + .48 * k); ring(CX, 180, 13, Z.fin ? 1 : Z.kp / S.sec); lab(Z.fin ? '見つけた！' : '同じ 明るさに', CX, 12, Z.fin ? YL : CR); flat(); },
    atta: (sc, Z, t) => { cloud(140, t * 3); const u = sm(t / 1.5); glow(CX, 52, 26 * u, YEL, .7 * u); disc(CX, 52, 15 * u, '#FAEEDA'); waves(134, '#3f5f7d', '#5d7d9b', t * 6); if (u >= 1) { dots(CX, 74, 180, 50, YEL); lab('南', CX, 96, ex({ z: 16 })); } side1(118, 172); man('kaji', 58, 176, 2.6, 'おどろき', t); kid(MK.ME0M, 156, 176, 4); },
    muki: (sc, Z, t) => { turn(); const a = 180 - Z.h, q = pt(CX, 104, a, 84), l = pt(CX, 104, a, 62); seaTop(-Z.h, t); deck(CX, 108); topv(CX, 108, 0, 17, 'me', 0, 0, 0, PAL.M); dots(CX, 104, a, 72, YEL); sun(q[0], q[1], 9, t); lab('南', l[0], l[1], YL); lab('上が 船の 頭', 40, 188, CR); lab('はりは 無い', 202, 188, { bg: '#10141c', c: '#fcfcfc', z: 9 }); flat(); },
    hashiru: (sc, Z, t) => { cloud(140, -t * 14); waves(134, '#3f5f7d', '#5d7d9b', -t * 50); const y = 160 + Math.sin(t * 3) * 2; sail(112, y, sm(t / 1)); side1(110, y); man('kaji', 52, y + 4, 2.2, 'にっこり', t); kid(MK.ME0M, 160, y + 4, 3.5 | 0); lab('ぐんぐん', 196, 90, WH); },
    ita: (sc, Z, t) => { // 円ばんの かげ：昼の かげは 北へ。北を 向いた 班長から 行き先を 出す
      const N = 35, d = sc.d, a = N + (d === 270 ? -90 : d), x = 164, y = 112; seaTop(12, t); disc(62, 104, 46, '#633806'); disc(62, 104, 42, '#BA7517'); disc(62, 104, 30, '#C89B5A'); const s = pt(62, 104, N + 180, 58), n = pt(62, 104, N, 56), u = sm((t - .5) / 1); g.strokeStyle = '#412402'; g.lineWidth = 7; g.lineCap = 'round'; const e = pt(62, 104, N, 38 * u); g.beginPath(); g.moveTo(62, 104); g.lineTo(e[0], e[1]); g.stroke(); disc(62, 104, 5, '#FAEEDA'); sun(s[0], s[1], 8, t); lab('かげ', e[0] - 22, e[1] + 8, CR); lab('北', n[0], n[1] - 3, { bg: '#E24B4A', c: '#fcfcfc', z: 11 });
      topv(x, y, N, 21, 'han', 0, d === 270 ? 'L' : d === 90 ? 'R' : '', sm((t - 1.6) / .8), PAL.M); const f = pt(x, y, N, 54); lab('北', f[0], f[1], { bg: '#E24B4A', c: '#fcfcfc', z: 11 }); if (t > 2.4 && d) { const q = pt(x, y, a, 58); lab(YUKI[d][1], q[0], q[1], ex({ z: 14 })); } lab(d ? '北を 向くと、' + (d === 270 ? '左手' : '右手') + 'が ' + YUKI[d][1] : 'かげの 先が 北', CX, 188, WH); },
    shima: (sc, Z, t) => { R('#B5D4F4', 0, 0, W, 134); if (sc.d) { const h = sc.d === 90; P(h ? '#639922' : '#8a97a6', [[120, 134], [158, 70], [180, 92], [204, 52], [240, 104], [240, 134]]); if (!h) { P('#fcfcfc', [[158, 70], [148, 87], [168, 84]]); P('#fcfcfc', [[204, 52], [190, 74], [204, 70], [218, 74]]); } else { R('#854F0B', 178, 108, 26, 18); P('#412402', [[172, 110], [191, 94], [210, 110]]); } } const u = 1 - sm(t / 2.5); g.globalAlpha = u; R('#c9ced6', 0, 0, W, 134); g.globalAlpha = 1; waves(130, '#378ADD', '#85B7EB', -t * 20); if (!sc.d) for (let i = 0; i < 4; i++) { const k = (t * .5 + i * .25) % 1, x = 140 + i * 26, y = 138 - Math.sin(k * 3.14) * 26; if (k < .9) { disc(x, y, 6, '#c9ced6'); P('#c9ced6', [[x - 5, y], [x - 13, y - 5], [x - 13, y + 5]]); } } side1(84, 170); man('kaji', 40, 174, 2.6, 'にっこり', t); kid(MK.HAN0M, 84, 174 - Math.abs(Math.sin(t * 6)) * 5, 4); kid(MK.ME0M, 124, 174 - Math.abs(Math.cos(t * 6)) * 5, 4); },
    ban: (sc, Z, t) => { // 帰った 後：文字ばんの 上の 船。答えるまで 数字は 出さない。N＝絵の 中の 北（上に しない）
      const N = 40, on = sc.on || Z.ans != null, d = G.md; R(NAVY, 0, 0, W, H); disc(CX, 102, 76, '#633806'); disc(CX, 102, 71, '#F1EFE8'); for (let i = 0; i < 36; i++) { const a = pt(CX, 102, N + i * 10, 68), b = pt(CX, 102, N + i * 10, i % 9 ? 62 : 54); g.strokeStyle = '#412402'; g.lineWidth = i % 9 ? 1 : 3; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); }
      if (on) fan(CX, 102, 40, N, N + d * sm(t / 2), 'rgba(239,159,39,.5)'); ['北', '東', '南', '西'].forEach((c, i) => { const p = pt(CX, 102, N + i * 90, 46); lab(c, p[0], p[1], i ? { z: 12 } : { bg: '#E24B4A', c: '#fcfcfc', z: 12 }); if (on && (i * 90 !== d || sc.on !== 2)) { const q = pt(CX, 102, N + i * 90, 88); lab(i * 90 + '度', q[0], q[1], i * 90 === d ? YL : { c: '#fcfcfc', z: 11 }); } }); g.save(); g.translate(CX, 102); g.rotate(rad(N + d)); g.scale(.34, .34); deck(0, 0); g.restore(); },
    maki: (sc, Z, t) => { maki(); gem(68, 86, 1.8, .6, .6); lab('石で 分かる', 68, 128, { z: 9 }); if (line2(Z, t)[0]) { man('kaji', 172, 116, 2.2, 'ふつう', t); lab('使ったか ？', 172, 130, { z: 9 }); } },
  });
  MK.ME0M = wear(MEF, 'M'); MK.HAN0M = wear(HANF, 'M');
  const fune = (again, d) => {
    const [L, F] = seq(); d = d != null ? d : again ? [270, 90, 0][G.n % 3] : 270; G.md = d; const Y = YUKI[d];
    if (!again) {
      iku(F); F('hanM', 'おどろき', 'わっ、ぼくたちの 服が かわってる！', FN('tsuita'), { se: 'sur' });
      F('kaji', 'こまった', '雲で 太陽が 見えないのさ。これじゃ 西の 島へ 行けないよ。', FN('kumori'));
      F('kaji', 'にっこり', 'この 石で のぞくと、光が 2つに 見えるのさ。', FN('tsukai'), { t2: '体を 回して、2つが 同じ 明るさに なる 所を さがして くれるかい。' });
    }
    F(undefined, undefined, undefined, FN('ishi'), { id: 'f3', act: 'awase', d: 180, tol: 10, sec: 2, v: .5, got: (Z, t) => { G.sec = Math.round(t); }, ms: ['ミッション：かくれた 太陽を さがす。', '2つの 光を 同じ 明るさに しよう。'] });
    F('kaji', 'おどろき', 'そこだ、太陽だ！ 今は 昼。昼の 太陽は 南に あるのさ。', FN('atta'), { ms: null });
    F('kaji', 'ふつう', Y[0] + '◯◯、船の 頭を ' + Y[1] + 'へ 向けて くれるかい。', FN('muki'), { id: 'f5', act: 'muku', d, ok: 0, hit: 'f6', miss: 'fx' });
    F('hanM', 'ふつう', 'おしい。円ばんの ぼうの かげを 見て みよう。昼の かげは 北へ のびるよ。', FN({ k: 'ita', d }), { id: 'fx', act: 'btn', b: 'もう 1回 やって みる', to: 'f5', dk: { t: 'だいじょうぶ。もう 1回 見て みよう。昼の かげは 北へ のびるよ。' } });
    F('kaji', 'にっこり', 'いいぞ、その 向きさ！', FN('hashiru'), { id: 'f6' });
    F('kaji', 'おどろき', Y[2] + ' はりが なくても、太陽が あれば 行けるのさ。', FN({ k: 'shima', d }), { se: 'clear' });
    if (!again) {
      kaeru(F);
      F('sen', 'ふつう', 'さて ◯◯。さっきの 西を、今の 数字で 言うと 何度じゃ？', FN('ban'), { id: 'fq', act: 'quiz', opts: ['90度', '180度', '270度'], ok: 2, hit: 'fh', miss: 'fm' });
      F('han', 'ふつう', 'おしい。北から 右回りに 数えて みよう。90度ずつ ふえるよ。', FN({ k: 'ban', on: 2 }), { id: 'fm', act: 'btn', b: 'もう 1回 やって みる', to: 'fq', dk: { t: 'だいじょうぶ。北から 右回りに 数えて みよう。90度ずつ ふえるよ。' } });
      F('sen', 'にっこり', 'ほう、あたりじゃ！ 西は 270度じゃ。', FN({ k: 'ban', on: 1 }), { id: 'fh' });
      F('sen', 'ふつう', '光が 2つに 見える 石で 太陽を さがせる 事は、今の 実験で 分かったのじゃ。', FN('maki'), { t2: 'じゃが、バイキングが 本当に 使ったかは、まだ なぞじゃ。' });
    }
    F(undefined, undefined, undefined, { v: 'mukashi', k: 'kekka' }, { act: 'mend' }); return L;
  };
  MK.add({ no: 3, name: 'くもりの 船', ago: '1000年ほど 前', yr: 1000, c: 'M', me: MK.ME0M, old: h => { cloud(140, -h * 2); waves(134, '#3f5f7d', '#5d7d9b', -h * 2); side1(118, 172); }, at: 'f3', ic: (x, y) => gem(x, y - 6, 1.2, .7, .7), build: again => fune(again), chk: () => [fune(), fune(1, 90), fune(1, 0)],
    res: t => { lab('太陽を 見つけるまで', CX, 36, { c: YEL, z: 13 }); lab(G.sec + '秒', CX, 78, { c: '#fcfcfc', z: 36 }); lab(G.ok ? '船の 向きは 1回で 当たり！' : '船の 向きも 分かった！', CX, 130, { c: '#fcfcfc', z: 13 }); if (G.ok) star5(CX, 164, 12 + Math.sin(t * 4), 1); } });

  // ======== 5 500年前の かじ取り。32に 分けた 円の 1つ分＝11.25度。スマホの 北＝花の 印（はりの 北）、星の 北は そこから 右へ 1つ分
  const PT = 11.25, D5 = { 270: '西', 315: '北西', 225: '南西' };
  const rose = (x, y, r, N, hi) => { // 紙ごと 回る らしんばん。N＝花の 印の 向き、hi＝光らせる とがり（花の 印からの 度）
    disc(x, y, r + 5, '#633806'); disc(x, y, r, '#FAEEDA'); if (hi != null) fan(x, y, r, N + hi - 5.6, N + hi + 5.6, YEL);
    for (let i = 0; i < 32; i++) { const a = N + i * PT, b = i % 8 ? i % 4 ? 2 : 6 : 9, L = i % 8 ? i % 4 ? i % 2 ? .82 : .74 : .4 : .2, e = pt(x, y, a, r * .97), p = pt(x, y, a + b, r * L), q = pt(x, y, a - b, r * L); P(i % 8 ? i % 4 ? '#C89B5A' : '#85B7EB' : '#185FA5', [e, p, q]); }
    const f = pt(x, y, N, r * .7); g.save(); g.translate(f[0], f[1]); g.rotate(rad(N)); g.scale(r / 52, r / 52); P('#E24B4A', [[0, -14], [6, 0], [0, 8], [-6, 0]]); disc(-7, 1, 4, '#E24B4A'); disc(7, 1, 4, '#E24B4A'); R('#E24B4A', -7, 6, 14, 3); g.restore(); disc(x, y, 3, '#412402');
  };
  const names = (x, y, r, N) => [90, 180, 270].forEach(d => { const p = pt(x, y, N + d, r * .55); lab({ 90: '東', 180: '南', 270: '西' }[d], p[0], p[1], { bg: '#FAEEDA', z: 11 }); });
  const nose = (x, y, r) => P(YEL, [[x, y - r - 3], [x - 8, y - r - 17], [x + 8, y - r - 17]]); // 船の 前の しるし
  const glass = (x, y, s, p) => { R('#633806', x - 12 * s, y - 20 * s, 24 * s, 4 * s); R('#633806', x - 12 * s, y + 16 * s, 24 * s, 4 * s); P('#E6F1FB', [[x - 9 * s, y - 16 * s], [x + 9 * s, y - 16 * s], [x + s, y], [x + 9 * s, y + 16 * s], [x - 9 * s, y + 16 * s], [x - s, y]]); const u = 1 - p; if (u > 0) P('#EF9F27', [[x - 9 * s * u, y - 16 * s * u], [x + 9 * s * u, y - 16 * s * u], [x, y]]); if (p > 0) { P('#EF9F27', [[x - 9 * s, y + 16 * s], [x + 9 * s, y + 16 * s], [x + 9 * s * (1 - p), y + 16 * s * (1 - p * .8)], [x - 9 * s * (1 - p), y + 16 * s * (1 - p * .8)]]); if (u > 0) R('#EF9F27', x - 1, y, 2, 14 * s); } }; // すな時計。p＝落ちた 分 0〜1
  const planks = n => { R(n ? '#4a3a28' : '#8a6a48', 0, 0, W, H); for (let i = 0; i < 16; i++) R(n ? '#3a2d1f' : '#6b4f34', 0, 10 + i * 13, W, 2); };
  const night = (h, n = 60) => { R('#10141c', 0, 0, W, h); for (let i = 0; i < n; i++) R(i % 5 ? '#B4B2A9' : '#fcfcfc', hsh(i, 3) * W | 0, hsh(i, 4) * h | 0, i % 5 ? 1 : 2, i % 5 ? 1 : 2); };
  const JI = V('kaji5', {
    tsuita: (sc, Z, t) => { R('#B5D4F4', 0, 0, W, 134); waves(120, '#185FA5', '#378ADD', t * 6); sail(CX, 166, .9); side1(118, 162); kid(MK.ME0N, 74, 166, 6); const L = 166 - Math.abs(Math.sin(t * 5)) * 3; man('leadN', 174, L, 3, 'おどろき', t); lab('500年前の 海', CX, 14, YL); },
    hako: (sc, Z, t) => { if (sc.lap) keep(Z, t); else turn(); planks(); R('#412402', 24, 16, 152, 176); R('#633806', 30, 22, 140, 164); rose(100, 112, 58, -Z.h); nose(100, 110, 56); lab('船の 前', 100, 26, YL); man('suna', 208, 192, 2.6, 'にっこり', t); if (Z.fin) { const p = pt(100, 112, -Z.h, 41); glow(p[0], p[1], 14 + Math.sin(t * 5) * 2, YEL, .35); lab('花＝北', p[0], p[1] + 16, { bg: '#E24B4A', c: '#fcfcfc', z: 11 }); } else if (sc.lap) { lab('体を 回すと…', 203, 40, WH); ring(206, 66, 12, Z.tot / S.lap); } flat(); },
    name: (sc, Z, t) => { planks(); rose(CX, 112, 74, 40); const u = sm((t - .8) / 1); g.globalAlpha = u; bust(CH.sen, 'にっこり', 80, 62, 5, t); g.globalAlpha = 1; lab('らしんばん', CX, 14, WH); if (u >= 1) lab('ラシンせんにん', CX, 188, YL); },
    susumu: (sc, Z, t) => { // 印を 前に 合わせて、すなが 落ちるまで たもつ。右下＝船の あと（ふらつくと 曲がる）
      const wind = sc.w && !Z.fin ? Math.sin(t * 2.1) * 3 + Math.sin(t * 5.3) * 2 : 0, e = keep(Z, t), p = Z.fin ? 1 : Math.min(1, (Z.kp || 0) / S.sec); if (!Z.tk) Z.tk = [[0, 0]]; const q = Z.tk[Z.tk.length - 1]; if (!Z.fin && p * 30 > Z.tk.length) Z.tk.push([Math.max(-24, Math.min(24, q[0] + e * .35)), Z.tk.length]);
      planks(sc.n); R('#412402', 14, 16, 152, 176); R(sc.n ? '#5a4326' : '#633806', 20, 22, 140, 164); if (sc.n) glow(90, 112, 40, YEL, .2); rose(90, 112, 58, -Z.h + wind, sc.hi); names(90, 112, 58, -Z.h + wind); nose(90, 110, 56); lab('船の 前', 90, 26, YL);
      glass(204, 40, 1.3, p); R(sc.n ? '#0f2c4d' : '#378ADD', 174, 76, 60, 104); g.strokeStyle = '#fcfcfc'; g.lineWidth = 2; g.beginPath(); Z.tk.forEach(a => g.lineTo(204 + a[0], 172 - a[1] * 3)); g.stroke(); const z = Z.tk[Z.tk.length - 1]; P('#FAEEDA', [[204 + z[0], 160 - z[1] * 3], [199 + z[0], 172 - z[1] * 3], [209 + z[0], 172 - z[1] * 3]]); lab('船の あと', 204, 188, CR);
      if (!Z.fin && t > 1.5 && Math.abs(e) > S.tol) lab('印を 前に', 90, 192, WH); flat(); },
    kugi: (sc, Z, t) => { // 穴の 板。N＝板の 花の 向き（上に しない）
      const N = 55; planks(); disc(CX - 26, 100, 82, '#412402'); disc(CX - 26, 100, 78, '#BA7517'); const c = [CX - 26, 100]; for (let i = 0; i < 8; i++) for (let j = 1; j < 4; j++) { const p = pt(c[0], c[1], N + i * 45, j * 20); disc(p[0], p[1], j === 3 ? 6 : 3, '#412402'); }
      const f = pt(c[0], c[1], N, 92); lab('花', f[0], f[1], { bg: '#E24B4A', c: '#fcfcfc', z: 11 }); const w = pt(c[0], c[1], N + 270, 60); Z.hole = w; Z.c5 = c; Z.N5 = N; if (Z.tip || Z.fin) glow(w[0], w[1], 9 + Math.sin(t * 5) * 2, YEL, .7); const p = Z.fin ? w : Z.pg || [206, 150]; R('#c9ced6', p[0] - 2, p[1] - 20, 4, 20); R('#8a8f98', p[0] - 6, p[1] - 24, 12, 5); if (!Z.fin && !Z.pg && !drg) spr(HAND, 204, 152 - Math.abs(Math.sin(t * 3)) * 6, 3); lab('くぎ', 206, 118, CR); if (Z.ng && t < Z.ng[1]) lab('そこは ' + Z.ng[0], c[0], 190, WH); else lab(Z.fin ? '西へ 進んだ' : '西の あなは どこ？', c[0], 190, YL); },
    yoru: (sc, Z, t) => { const e = keep(Z, t), x = CX - dif(Z.h, PT) * 2.4; night(110); waves(92, '#0f2c4d', '#1d4a78', -Z.h * 2); if (x > -10 && x < W + 10) { star5(x, 26, 9 + Math.sin(t * 4), 1); lab('北の 星', x, 44, { c: '#fcfcfc', z: 11 }); } else { lab(x < 0 ? '← 北の 星' : '北の 星 →', x < 0 ? 40 : W - 40, 30, { c: YEL, z: 12 }); } P('#4a3a28', [[0, 112], [W, 112], [W, H], [0, H]]); rose(CX, 142, 48, -Z.h); nose(CX, 140, 46); if (Z.fin) { dots(CX, 142, 0, 96, YEL); const p = pt(CX, 142, -Z.h, 60); lab('1つ分 左', p[0] - 34, p[1] - 4, { bg: '#fcfcfc', z: 11 }); } man('suna', 26, 196, 2.2, 'こまった', t); man('leadN', 214, 196, 2.2, 'ふつう', t); flat(); },
    kore: (sc, Z, t) => { night(110); waves(92, '#0f2c4d', '#1d4a78', t * 4); star5(CX, 22, 9 + Math.sin(t * 4), 1); lab('北の 星', 158, 22, { c: '#fcfcfc', z: 11 }); R('#4a3a28', 0, 140, W, 60); dots(CX, 112, 0, 80, YEL); rose(CX, 112, 44, -PT); lab('1つ分 左', 62, 60, WH); man('suna', 32, 194, 2.6, sc.ok ? 'おどろき' : 'こまった', t); kid(MK.ME0N, 158, 194, 4); man('leadN', 212, 194, 2.6, 'にっこり', t); },
    minna: (sc, Z, t) => { night(120); waves(100, '#0f2c4d', '#1d4a78', t * 4); R('#4a3a28', 0, 140, W, 60); [[28, 2.4], [70, 2], [176, 2], [216, 2.4]].forEach((q, i) => man('suna', q[0], 190 - Math.abs(Math.sin(t * 4 + i)) * 3, q[1], 'おどろき', t + i)); glow(CX, 150, 34, YEL, .25); kid(MK.ME0N, CX, 190, 7); lab('おお…！', 48, 104, WH); lab('そうなのか！', 196, 104, WH); },
    naosu: (sc, Z, t) => { // 西の 印（はりの 西）と 本当の 西。船の 前＝西の 印
      const N = 90; planks(1); glow(CX, 108, 44, YEL, .2); rose(CX, 108, 66, N, sc.ok ? 270 + PT : null); names(CX, 108, 66, N); nose(CX, 106, 64); const w = pt(CX, 108, PT, 92); dots(CX, 108, PT, 86, YEL); lab('本当の 西', w[0] + 24, w[1] + 2, YL); lab('西の 印', CX - 38, 28, { bg: '#fcfcfc', z: 10 }); if (sc.ok) carrow(CX, 108, 80, 0, 24); man('leadN', 212, 196, 2.4, 'ふつう', t); },
    chizu: (sc, Z, t) => { // 海の 図。N＝330（上に しない）→ 西は 240
      const X = 204, Y = 44, w = 240, u = sm(t / 2.5), a = pt(X, Y, w - PT, 176 * u), b = pt(X, Y, w, 176 * u); R('#E9D9B0', 0, 0, W, H); for (let i = 0; i < 30; i++) R('#D8C496', hsh(i, 1) * W, hsh(i, 2) * H, 12, 2); dots(X, Y, w, 182, '#BA7517'); g.lineWidth = 4; [[a, '#8a8f98'], [b, '#185FA5']].forEach(q => { g.strokeStyle = q[1]; g.beginPath(); g.moveTo(X, Y); g.lineTo(q[0][0], q[0][1]); g.stroke(); }); disc(X, Y, 5, '#412402'); const n = pt(40, 44, 330, 26); arrow(40, 44, 330, 20, '#E24B4A'); lab('北', n[0] - 2, n[1] - 8, { bg: '#E24B4A', c: '#fcfcfc', z: 10 }); if (u >= 1) { lab('昼：左へ それた', 126, 168, { bg: '#c9ced6', z: 11 }); lab('夜：まっすぐ 西', 66, 92, { bg: '#B5D4F4', z: 11 }); } man('suna', 212, 192, 2.4, 'おどろき', t); },
    maki: (sc, Z, t) => { maki(); rose(68, 84, 26, -PT); star5(68, 62 - 6, 4, 1); lab('はりの ずれ', 68, 128, { z: 9 }); if (line2(Z, t)[0]) { rose(172, 88, 24, 90, 270 + PT); lab('直して 進んだ ？', 172, 128, { z: 9 }); } },
  });
  MK.ME0N = wear(MEF, 'N');
  ACT.kugi = () => { // くぎを 引っぱって 西の あなへ。あなを おしても よい
    $('stage').style.touchAction = 'none'; const drop = (x, y) => { if (Z.fin || !Z.c5) return; const D = Math.hypot(x - Z.c5[0], y - Z.c5[1]); Z.pg = null; if (D < 26 || D > 96) return; const a = nrm(Math.round((Math.atan2(x - Z.c5[0], Z.c5[1] - y) / Math.PI * 180 - Z.N5) / 45) * 45); if (a === 270) { Z.fin = 1; se('good'); $('ctl').innerHTML = ''; goOn(); } else { se('bad'); Z.ng = [D8[a / 45], (performance.now() - t0) / 1000 + 1.6]; } };
    Z.drag = { move(x, y) { if (!Z.fin) Z.pg = [x, y]; }, up: drop }; Z.tt = drop; const b = btn('わからない', () => { Z.tip = 1; const x = 'だいじょうぶだ。花が 北だ。花から 左へ 数えて みよう。'; Z.dkw = 'leadN'; Z.show('leadN', x); speak(x, 'leadN'); }, 'nx'); b.className = 'dk'; $('ctl').append(b);
  };
  const OS = 'おしい。もう 1回 絵を 見て みよう。', DJ = { t: 'だいじょうぶだ。もう 1回 絵を 見て みよう。' }, wob = i => (Z, t) => { G.wb[i] = Math.max(1, Math.round(Z.wb / Z.kp)); };
  const kaji5 = (again, d) => {
    const [L, F] = seq(); d = d || (again ? [315, 225, 270][(G.n - 1) % 3] : 270); G.wb = []; const c = D5[d];
    if (!again) {
      iku(F); F('leadN', 'おどろき', 'おお、おれの 服まで かわったぞ。', JI('tsuita'), { se: 'sur' });
      F('suna', 'にっこり', '新しい かじ取りだね！ これが らしんばんだい。花の 印が 北だい。', JI({ k: 'hako', lap: 1 }), { act: 'awase', lap: 60 });
      F('meN', 'おどろき', 'らしん…？ あっ、ラシンせんにんの 名前と 同じだ！', JI('name'));
      F('suna', 'ふつう', '西の 印を 船の 前に 合わせて おくれよ。すなが 落ちるまで そのままだい。', JI('susumu'), { id: 'j3', act: 'awase', d: 270, tol: 12, sec: 10, stay: 1, v: .4, got: wob(0) });
      F('suna', 'にっこり', 'すなが 落ちたよ！ 進んだ 向きの あなに、くぎを さして おくれよ。', JI('kugi'), { act: 'kugi' });
      F('suna', 'こまった', 'たいへんだい！ はりが 北の 星から ずれてる。こわれたのかな…。', JI('yoru'), { act: 'awase', d: PT, tol: 6, sec: 1, v: .4, se: 'sur' });
      F('leadN', 'にっこり', '◯◯、教えて やって くれるか。これは 何だ？', JI('kore'), { id: 'j6', act: 'quiz', opts: ['らしんばんが こわれた', '北の ずれ', '星が まちがって いる'], ok: 1, hit: 'j7', miss: 'j6x' });
      F('leadN', 'ふつう', OS, JI('kore'), { id: 'j6x', act: 'btn', b: 'もう 1回 やって みる', to: 'j6', dk: DJ });
      F('meN', 'にっこり', 'こわれて いません。星の 北と はりの 北は、少し ずれるんです！', JI('minna'), { id: 'j7' });
      F('leadN', 'ふつう', 'この 海では、はりが 左へ 1つ分 ずれて いる。なら、船は どうする？', JI('naosu'), { id: 'j8', act: 'quiz', opts: ['右へ 1つ分', '左へ 1つ分', 'そのまま'], ok: 0, hit: 'j8h', miss: 'j8x' });
      F('leadN', 'ふつう', OS, JI('naosu'), { id: 'j8x', act: 'btn', b: 'もう 1回 やって みる', to: 'j8', dk: DJ });
      F('leadN', 'にっこり', 'そうだ。左へ ずれた 分、右へ もどす。', JI({ k: 'naosu', ok: 1 }), { id: 'j8h' });
    } else F('suna', 'おどろき', '風が 出て きたよ！ こんどは ' + c + 'だい。', JI('kore'), { id: 'j8r' });
    F(undefined, undefined, undefined, JI({ k: 'susumu', n: 1, hi: d + PT, w: again }), { id: 'j9', act: 'awase', d: d + PT, tol: 8, sec: 15, stay: 1, v: .4, got: wob(1), ms: ['ミッション：本当の ' + c + 'へ 進む。', c + 'の 印より 右へ 1つ分。すなが 落ちるまで たもとう。'] });
    if (!again) {
      F('suna', 'おどろき', '朝だい！ 見て おくれよ、まっすぐ 西へ 進んで いるよ！', JI('chizu'), { ms: null, se: 'clear' });
      kaeru(F); F('sen', 'ふつう', '船の 日記に、はりが 1つ分 ずれて みなが こわがったと ある。これは 本当じゃ。', JI('maki'), { t2: '船長は「動いたのは 星の 方だ」と 言うたそうじゃ。直して 進んだのは、わしらの そうぞうじゃ。' });
    }
    F(undefined, undefined, undefined, { v: 'mukashi', k: 'kekka' }, { act: 'mend', ms: null }); return L;
  };
  MK.add({ no: 5, name: 'かじ取り', ago: '500年前', yr: 1490, c: 'N', me: MK.ME0N, lead: 1, old: h => { R('#B5D4F4', 0, 0, W, 134); waves(120, '#185FA5', '#378ADD', -h * 2); sail(CX, 172, .9); side1(118, 168); }, at: 'j8r', ic: (x, y, t) => rose(x, y - 6, 20, Math.sin(t) * 10 - 20), build: again => kaji5(again), chk: () => [kaji5(), kaji5(1, 315), kaji5(1, 225)],
    res: t => { lab('船の ふらつき（小さいほど よい）', CX, 34, { c: YEL, z: 12 }); [['昼', G.wb[0]], ['夜', G.wb[1]]].filter(q => q[1]).forEach((q, i, A) => { const x = A.length > 1 ? 72 + i * 96 : CX; lab(q[0], x, 74, { c: '#B4B2A9', z: 14 }); lab(q[1] + '度', x, 110, { c: '#fcfcfc', z: 30 }); }); lab(G.wb[1] <= 3 ? 'りっぱな かじ取りだい！' : 'また 乗って おくれよ！', CX, 160, { c: '#fcfcfc', z: 13 }); } });
  Object.assign(MK, { WH, CR, BL, ex, fan, pt, arrow, V, wearP, beard, side, maki, waves, night, planks, OS, DJ });
})();
