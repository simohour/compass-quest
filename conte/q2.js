// コンパスクエスト 第2版 動くコンテ：クエスト2「四つの 方位」（コンテ＝Obsidian「第2版_関門3_クエスト2・3のコンテ.md」）
// コマを動かす仕組みと絵の部品は conte.js のものを使う。ここは クエスト2だけの場所・絵・コマ。
// コマ3：北の 道を えらんだ 時は 北の 石に 着き、セリフが「ここは 北の 石だ。…」に なる（版18で 入れた）。
(() => {
  const YEL = '#F8C830', RED = '#E24B4A', WH = { c: '#fcfcfc', z: 9 }, WH0 = { c: '#412402', z: 9 }, NL = { c: '#fcfcfc', bg: RED, z: 11 }, DL = { bg: YEL, z: 11 };

  // ---- 場所（N＝画面の上で北の向き。h＝着いた時に班長が向いている向き。来た道は札の道と重ならない）
  Object.assign(PL, {
    D: { N: 135, roads: [180, 90, 225, 135], tags: { 90: 'ア', 225: 'イ', 135: 'ウ' }, h: 0, seed: 5 },    // 東への分かれ道（下から着く）
    E: { N: 180, roads: [270, 0, 180, 90], tags: { 0: 'ア', 180: 'イ', 90: 'ウ' }, h: 90, seed: 6 },       // 南への分かれ道（左から着く）
    F: { N: 45, roads: [0, 135, 315, 225], tags: { 135: 'ア', 315: 'イ', 225: 'ウ' }, h: 180, seed: 7 },   // 西への分かれ道（上から着く）
    G: { N: 315, roads: [315, 45, 135, 225], tags: { 225: 'ア', 45: 'イ', 315: 'ウ', 135: 'エ' }, h: 90, seed: 8 }, // おさらい
  });
  const at = (p, o) => (PL[p].N + o) % 360; // その場所で、北から o 度の向き（画面の上での角度）

  // ---- 鳥瞰図の右がわ：班長を後ろから見た絵（おくが北。右手・左手・後ろが、きみと同じ側に見える）
  RV.back = (sc, Z, t, o) => {
    const cx = 181, ay = 143, al = o.al, s = sc.arm === 'L' ? -1 : 1, has = v => o.dirs[v] && o.shown(v);
    const bar = (x0, x1, y) => { g.fillStyle = '#633806'; g.fillRect(Math.min(x0, x1) - 1, y - 5, Math.abs(x1 - x0) + 2, 10); g.fillStyle = '#E8D5B0'; g.fillRect(Math.min(x0, x1), y - 4, Math.abs(x1 - x0), 8); disc(x1, y, 6, '#633806'); disc(x1, y, 5, '#FAEEDA'); };
    g.save(); g.beginPath(); g.rect(124, 0, 116, 176); g.clip();
    g.fillStyle = '#C0DD97'; g.fillRect(124, 0, 116, 176);
    g.fillStyle = '#FAEEDA'; g.beginPath(); g.moveTo(cx - 7, 30); g.lineTo(cx + 7, 30); g.lineTo(cx + 36, 176); g.lineTo(cx - 36, 176); g.fill(); // おくへ のびる道
    [[142, 52], [220, 56], [134, 92], [230, 96], [150, 30], [212, 32]].forEach(q => tree(q[0], q[1]));
    glow(cx, 28, 6 + Math.sin(t * 4), RED, 1);                                                    // 道の先に 北の赤い光
    let hand = null;
    if (sc.arm === 'B' && al > 0) { hand = [cx + 27, ay + 4 + 8 * al]; }                            // 後ろ（手前）を おや指で指す
    spr(HANB, cx - 30, 96, 5);
    if (sc.arm && sc.arm !== 'B' && al > 0) { hand = [cx + s * (20 + 26 * al), ay]; bar(cx + s * 18, hand[0], ay); }
    if (hand && sc.arm === 'B') { bar(cx + 20, hand[0], hand[1] - 4); g.fillStyle = '#633806'; g.fillRect(hand[0] - 3, hand[1] + 3, 6, 9); g.fillStyle = '#FAEEDA'; g.fillRect(hand[0] - 2, hand[1] + 3, 4, 8); }
    if (hand && sc.armg && al >= 1) { g.strokeStyle = YEL; g.lineWidth = 2; g.beginPath(); g.arc(hand[0], hand[1], 10 + Math.sin(t * 6), 0, 7); g.stroke(); if (Z.got == null) Z.hit = [hand[0], hand[1], 10]; }
    g.restore();
    lab('北', cx, 12, NL);
    if (has(90)) lab('東', cx + 46, ay - 20, DL); if (has(270)) lab('西', cx - 46, ay - 20, DL); if (has(180)) lab('南', cx, 168, DL);
    lab('アカネを 後ろから', cx, 188, WH);
  };
  // 時計（回り方の見本）
  RV.clock = (sc, Z, t) => {
    const cx = 181, cy = 88, a = t * 70;
    disc(cx, cy, 40, '#412402'); disc(cx, cy, 37, '#F1EFE8');
    g.fillStyle = '#412402'; for (let i = 0; i < 12; i++) g.fillRect(Math.round(cx + vx(i * 30) * 31) - 1, Math.round(cy + vy(i * 30) * 31) - 1, 3, 3);
    g.strokeStyle = '#412402'; g.lineWidth = 3; g.lineCap = 'round'; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + vx(a) * 27, cy + vy(a) * 27); g.stroke(); disc(cx, cy, 3, '#412402');
    carrow(cx, cy, 50, 25, 25 + 290 * sm(t / 2.2)); lab('時計', cx, 188, WH);
  };

  Object.assign(VIEW, {
    // 北向きと南向きの班長をならべる（32番）。右手は どちらも体の右。指す方位だけが変わる
    two(sc, Z, t) {
      g.fillStyle = '#243042'; g.fillRect(0, 0, W, H);
      [62, 178].forEach((x, k) => {
        g.fillStyle = '#C0DD97'; rr(g, x - 54, 42, 108, 118, 6); g.fill(); lab('アイ'[k], x, 28, { bg: '#fcfcfc', z: 12 });
        glow(x - 46, 102, 4, RED, 1); lab('北', x - 42, 86, { c: '#fcfcfc', bg: RED, z: 9 });
        topv(x + 8, 102, k ? 270 : 90, 14, 'han', 0, 'R', 1);
        const m = sc.res ? '×○'[k] : Z.ans === k ? (k === S.ok ? '○' : '×') : '';
        if (m) lab(m, x + 8, 102, { z: 50, c: m === '○' ? RED : '#378ADD' });
        if (sc.res && k) lab('東', x + 8, 56, DL);
      });
      Z.zones = [62, 178].map(x => [x, 101, 52]);
    },
    // k=1・2：けさの 思い出し（上から見た小さな絵。今は きりの中）。北を向いた班長の右手の先（黄色い点線）が東。夏の朝の太陽は、それより北よりから のぼる（版13）
    //   2は ずれの印つき。k=3：朝の太陽が のぼる 所（夏・春と秋・冬の3つ。東を向いて見た空、左が北）
    sun(sc, Z, t) {
      if (sc.k === 3) {
        const ex = 120, hy = 138, sx = [74, ex, 166], y = 98;
        g.fillStyle = '#F5C4B3'; g.fillRect(0, 0, W, H);
        [['夏', 0], ['春と 秋', 1], ['冬', 2]].forEach(q => { const u = sm((t - q[1] * .5) / .6); if (u <= 0) return; glow(sx[q[1]], y, 13, YEL, .9 * u); lab(q[0], sx[q[1]], y - 26, { bg: '#fcfcfc', z: 10 }); });
        g.fillStyle = '#3B6D11'; g.fillRect(0, hy, W, 62); for (let i = 0; i < 9; i++) disc(14 + i * 27, hy, 13, '#3B6D11');
        g.fillStyle = '#633806'; g.fillRect(ex - 1, hy - 18, 3, 22); lab('東', ex, hy - 26, DL);
        lab('北より', 34, 60, WH0); lab('南より', 206, 60, WH0); lab('朝の 太陽が のぼる 所', 72, 12, WH0);
        return;
      }
      if (sc.k === 5) { // 版37：リーダーの 夏の 朝の しっぱい。上が 東・左が 北（けさの 思い出しと 同じ 向き）。太陽を 東と 決めて 歩くと、道から 外れる
        g.fillStyle = '#C0DD97'; g.fillRect(0, 0, W, H); g.fillStyle = '#F5C4B3'; g.fillRect(0, 0, W, 26);
        g.fillStyle = '#FAEEDA'; g.fillRect(CX - 10, 26, 20, H - 26); lab('道', CX + 22, 150, WH0); [[40, 70], [200, 80], [36, 150], [206, 160], [170, 40]].forEach(q => tree(q[0], q[1]));
        glow(54, 16, 10, YEL, .9); lab('夏の 朝の 太陽', 54, 40, { bg: '#fcfcfc', z: 9 }); lab('東', CX, 12, DL); glow(12, 150, 4, RED, 1); lab('北', 18, 134, NL);
        const u = sm((t - .4) / 2.4), sx = CX, sy = 186, ex = mix(sx, 84, u), ey = mix(sy, 66, u);
        g.fillStyle = 'rgba(133,79,11,.7)'; for (let d = 0; d < u; d += .06) { const x = mix(sx, 84, d), y = mix(sy, 66, d), s = Math.round(d / .06) % 2 ? 3 : -3; g.fillRect(Math.round(x + s) - 1, Math.round(y) - 1, 3, 3); }
        who('lead', ex, ey + 12, 1, t, u > 0 && u < 1); if (u >= 1) lab('道を 外れた', 50, 100, { bg: YEL, z: 9 });
        lab('リーダーの 思い出', 190, 190, WH0); return;
      }
      g.fillStyle = '#9fb89a'; g.fillRect(0, 0, W, H); mist(0, 0, W, H, .5, t); // 今の きりの森
      const x0 = 26, y0 = 26, w = W - 52, h = H - 40, cx = CX, cy = 132, sx = cx - 46, sy = 44;
      g.fillStyle = '#C0DD97'; rr(g, x0, y0, w, h, 8); g.fill(); g.strokeStyle = '#fcfcfc'; g.lineWidth = 3; rr(g, x0, y0, w, h, 8); g.stroke();
      g.fillStyle = '#F5C4B3'; g.fillRect(x0 + 2, y0 + 2, w - 4, 26); // 東の空の はし（朝やけ）
      glow(sx, sy, 11, YEL, sc.k === 1 ? sm(t / 1.5) * .9 : .9); lab('太陽', sx - 22, sy + 4, WH0);
      glow(x0 + 14, cy, 4, RED, 1); lab('北', x0 + 18, cy - 16, NL);
      dots(cx - 24, cy, 270, 44, '#fcfcfc');                       // 前（北）を向いている
      topv(cx, cy, 270, 18, 'han', 0, 'R', 1);                      // 北を向いて、右手を横へ
      dots(cx, cy - 26, 0, cy - 26 - sy, '#EF9F27'); lab('東', cx + 16, sy + 2, DL); // 右手の先が東
      lab('班長', cx + 30, cy + 12, { bg: '#fcfcfc', z: 9 });
      lab('けさの 思い出し', CX, 12, { bg: '#fcfcfc', z: 10 });
      if (sc.mark && t > .4) { g.strokeStyle = '#378ADD'; g.lineWidth = 2; g.beginPath(); g.moveTo(sx + 12, sy + 16); g.lineTo(cx - 2, sy + 16); g.stroke(); lab('ずれ', (sx + cx) / 2 + 4, sy + 30, { bg: '#fcfcfc', z: 10 }); }
    },
    // 版37：地球ぜんたいが じしゃく（17番）。絵は「星の北と はりの北」の 地球（conte2.js。後から 読みこむので、かく 時に よぶ）
    erth2(sc, Z, t) { VIEW.earth(sc, Z, t); },
    // 版37：きりの 中、班長と きみの 後ろから リーダーが 来る（20番）
    ldbk(sc, Z, t) {
      g.fillStyle = '#9fb89a'; g.fillRect(0, 0, W, H); [[30, 40], [210, 36], [16, 120], [224, 116], [60, 82], [182, 80]].forEach(q => tree(q[0], q[1]));
      g.fillStyle = '#C0DD97'; g.beginPath(); g.moveTo(104, 0); g.lineTo(136, 0); g.lineTo(170, H); g.lineTo(70, H); g.fill();
      const u = sm((t - .2) / 1.2); who('lead', CX, mix(70, 104, u), 0, t, u < 1); mist(0, 0, W, 120, .55 * (1 - u * .6), t);
      who('han', 96, 176, 1, t); who('me', 146, 176, 1, t); lab('班長', 96, 190, { bg: '#fcfcfc', z: 8 }); lab('きみ', 146, 190, { bg: '#fcfcfc', z: 8 });
      if (u >= 1) { lab('リーダー', CX, 120, { bg: '#fcfcfc', z: 9 }); lab('！', 108, 140, { c: '#412402', z: 16 }); }
    },
    // 質問の答えの絵（17番）
    pic2(sc, Z, t) {
      if (sc.k === 0) { // 太陽が のぼる方が 東
        const y = mix(150, 92, sm(t / 3));
        g.fillStyle = '#F5C4B3'; g.fillRect(0, 0, W, H); glow(CX, y, 20, YEL, .9);
        g.fillStyle = '#3B6D11'; g.fillRect(0, 138, W, 62); for (let i = 0; i < 9; i++) disc(14 + i * 27, 138, 13, '#3B6D11');
        spr(MEB, 44, 150, 2); spr(HANB, 172, 150, 2);
        if (t > 3) lab('東', CX, y - 34, DL);
      }
      if (sc.k === 1) { // 北を向いていれば、きみの右手も東
        const al = sm((t - .5) / .8);
        g.fillStyle = '#C0DD97'; g.fillRect(0, 0, W, H); disc(CX, 104, 60, '#FAEEDA'); glow(18, 104, 5, RED, 1); lab('北', 22, 88, NL);
        dots(CX - 30, 104, 270, 62); topv(CX, 104, 270, 20, 'me', 0, 'R', al);
        if (al >= 1) { dots(CX, 58, 0, 24, '#EF9F27'); lab('東', CX, 24, DL); } lab('きみ', CX + 44, 130, { bg: '#fcfcfc', z: 9 });
      }
      if (sc.k === 2) { // 北が分かれば、ぜんぶ分かる
        g.fillStyle = '#243042'; g.fillRect(0, 0, W, H); comp(CX, 100, 26, 0, 270, Math.sin(t * 9) * Math.exp(-t * 1.6) * .6, { noStr: 1 });
        [['北', 270, NL], ['東', 0, DL], ['南', 90, DL], ['西', 180, DL]].forEach((q, i) => { const u = sm((t - .6 - i * .7) / .6), far = i % 2 ? 46 : 78; if (u <= 0) return; dots(CX + vx(q[1]) * 30, 100 + vy(q[1]) * 30, q[1], u * (far - 30), i ? '#EF9F27' : RED); if (u >= 1) lab(q[0], CX + vx(q[1]) * (far + 12), 100 + vy(q[1]) * (far + 12), q[2]); });
      }
    },
  });
  ACT.walk1 = () => pad(a => { if (!Z.walk && !Z.fin) { Z.walk = { a, t: performance.now() }; if (S.key) pick[S.key] = a; if (a !== S.sc.d && !(S.sc.nok && a === PL[S.sc.p].N)) later(() => se('fog'), 700); } }); // 道を1つえらんで歩く。nok＝北の 道は 北の 石に 着く

  // ---- コマ（n＝コンテの番号）
  const B = (ex, t, sc, o) => Object.assign({ who: 'han', ex, t, sc }, o), bd = (p, o) => Object.assign({ v: 'bird', p, side: p === 'A' }, o);
  const Ld = (ex, t, sc, o) => Object.assign({ who: 'lead', ex, t, sc }, o), SUN2 = { v: 'sun', k: 2, mark: 1 }, SUN3 = { v: 'sun', k: 3 };
  const MS = (a, b) => ['ミッション：' + a, b], stn = (n, name) => [ // しるべ石に着く → さわると小さな明かり
    { n, ms: ['ミッション クリア：', name + 'の しるべ石に ついた！'], clear: 1, sc: { v: 'map', p: 'S', k: 'arrive', lc: YEL }, act: 'follow', dir: 180 },
    { n, sc: { v: 'map', p: 'S', k: 'touch', lc: YEL }, act: 'tap', then: 'next', after: 1900, hs: 'lit' }];
  const RND = t => { const u = Math.min(7.999, Math.max(0, t - .7) / 1.1); return 90 * (Math.floor(u) + sm((u % 1) * 2.2)); }; // 北から時計と同じ向きに、4分の1ずつ2周
  const RDIR = t => { const u = Math.min(7.999, Math.max(0, t - .7) / 1.1) % 4, d = { 0: '北' }; if (u >= .45) d[90] = '東'; if (u >= 1.45) d[180] = '南'; if (u >= 2.45) d[270] = '西'; return d; };
  const NE = { 0: '北', 90: '東' };
  const R29 = bd('A', { hf: RND, dirs: RDIR }), T29 = '北、東、南、西。', T31 = '気を つけよう。右手が いつも 東とは かぎらないよ。', S31 = bd('A', { hf: t => 180 * sm((t - 1.8) / 1.6), arm: 'R', dirs: t => t > 3.6 ? { 0: '北', 90: '東', 270: '西' } : NE }); // 南を向くと、右手の先は西になる
  const NES = { 0: '北', 90: '東', 180: '南' }, ALL = { 0: '北', 90: '東', 180: '南', 270: '西' }, OP3 = ['東', '南', '西'];
  const N33 = f => Object.assign(f, { n: 33 }); // 版42：クエスト1 から 動かした 仙人の 話の コマを、33番に そろえる
  const K2 = [
    Q1[0],
    { n: 0, who: 'na', t: 'きみの 名前を 教えて ください。', sc: { v: 'name' }, act: 'name' },
    // 場面1：のこり3つの石
    { n: 1, who: 'sen', ex: 'ふつう', t: '北の 石は ともった。次は 東、南、西の 石じゃ。', sc: { v: 'forest', k: 'next' } },
    { n: 2, ms: MS('東の しるべ石へ 行く。', '東は どっちかな？'), sc: { v: 'map', p: 'A', k: 'self', nok: 1 }, act: 'walk1', key: 'w2' },
    { n: 3, f: () => pick.w2 === PL.A.N // 北の 道を えらんだ 時は、北の 石に 着いて いる（版18）
      ? { who: 'me', ex: 'こまった', t: 'ここは 北の 石だ。東って どっちだ…？', sc: { v: 'map', p: 'A', k: 'meet', atN: 1 }, act: 'btn', b: 'コンパス' }
      : { who: 'me', ex: 'こまった', t: 'きりで 先が 見えない。東って どっちだ…？', sc: { v: 'map', p: 'A', k: 'meet' }, act: 'btn', b: 'コンパス' } },
    // 場面2：東（北を向いて、右手）
    B('ふつう', '東だね。まず コンパスで 北を さがそう。', bd('A', { zoom: 1 }), { n: 4, se: 'item' }),
    B('ふつう', '体ごと 北を 向くよ。赤いはりの 指す 方だね。', bd('A', { face: 1, dot: 1 }), { n: 5, se: 'turn', sd: 400 }),
    B('にっこり', '北を 向いたまま、右手を 横へ のばす。指の 先が 東だよ。', bd('A', { face: 2, arm: 'R', armin: 1, armg: 1, rv: 'back', dirs: NE, gd: 1 }), { n: 6, act: 'tap', hs: 'pop', tip: '指の 先を タップして' }),
    { n: 7, ms: MS('東の しるべ石へ 行く。', '北を 向くと 右手の 道だ。そこを 行こう。'), sc: { v: 'map', p: 'A', k: 'lead', d: 0 }, act: 'follow', dir: 0 },
    { n: 7, sc: { v: 'walk', d: 0, N0: 270, N1: 135, T: 3.5 }, act: 'auto', T: 3.9 },
    B('ふつう', '分かれ道だね。北を 向いて、右手を のばすよ。', bd('D', { face: 1, arm: 'R' }), { n: 8, se: 'turn', sd: 400 }),
    B('にっこり', '◯◯、東は どっちかな？ 道を えらんで みよう。', bd('D', { face: 2, arm: 'R', tags: 1 }), { n: 9, act: 'road', key: 'b9' }),
    { n: 10, f: () => pick.b9 == null || pick.b9 === at('D', 90)
        ? B('にっこり', 'そうだね。北を 向いて 右手の 方だよ。', bd('D', { face: 2, arm: 'R', tags: 1, dirs: { 90: '東' }, hlo: 90 }), { se: 'good' })
        : B('ふつう', pick.b9 === PL.D.N ? 'おしい。そっちは 北だよ。ぼくの 右手を 見て みよう。' : pick.b9 < 0 ? 'おしい。ぼくの 右手を 見て みよう。' : 'おしい。画面の 右では ないよ。ぼくの 右手を 見て みよう。', bd('D', { face: 2, arm: 'R', armg: 1, tags: 1 }), { t2: pick.b9 < 0 || pick.b9 === PL.D.N ? '' : 'ぼくも 初めは、いつも 右が 東だと 思って いたんだ。', act: 'road', key: 'b9', stay: 1, se: 'bad' }) },
    ...stn(11, '東'),
    // 場面3：南（北を向いて、後ろ）
    { n: 12, ms: MS('南の しるべ石へ 行く。', '南は どっちかな？'), sc: { v: 'map', p: 'A', k: 'meet' }, act: 'btn', b: 'コンパス' },
    B('ふつう', 'まず 北を 向くよ。南は ぼくの 後ろだね。', bd('A', { face: 1, arm: 'B', armg: 1, rv: 'back', dirs: { 0: '北', 180: '南' } }), { n: 13, se: 'turn', sd: 400 }),
    B('にっこり', '北と 南は 反対どうしなんだ。', bd('A', { face: 2, axis: 1, dirs: { 0: '北', 180: '南' } }), { n: 14, se: 'pop', sd: 500 }),
    { n: 15, ms: MS('南の しるべ石へ 行く。', '北の 反対、後ろの 道を 行こう。'), sc: { v: 'map', p: 'A', k: 'lead', d: 90 }, act: 'follow', dir: 90 },
    { n: 16, id: 'ask16', who: 'me', ex: 'ふつう', t: '', sc: { v: 'walk', d: 90, N0: 270, N1: 270 }, act: 'ask', ico: ['rise', 'hand', 'comp'], done: 'aft18', opts: ['東は だれが 決めたの？', '右手は、ぼくの 右手でも いいの？', '北が 分からない 時は？'] },
    { n: 17, f: () => B('にっこり', ['大昔の 人だよ。太陽が のぼる 方を 東と よんだんだ。', 'いいよ。ただし ◯◯が 北を 向いている 時だけだよ。', 'だから コンパスを 出すんだ。北が 分かれば、ぜんぶ 分かるよ。'][pick.q || 0], { v: 'pic2', k: pick.q || 0 }, pick.q === 2 ? {} : { to: 'ask16' }) }, // 2（北が 分からない 時は？）は 下の 3コマへ 続く
    // 版29：はりと 地球の じしゃく（2026-12-17 持ち主の 案3）。後の「星の北と はりの北」22番で リーダーが くわしく する
    { n: 17, who: 'me', ex: 'ふつう', t: 'この 小さな はりが、どうして 北が 分かるの？', sc: { v: 'pic2', k: 2 } },
    B('ふつう', '地球ぜんたいが、大きな じしゃくなんだって。', { v: 'erth2', fl: true }, { n: 17 }),
    B('にっこり', 'つまり この はりは、今 地球と 手を つないでる。そう 思うと、ちょっと すごくない？', { v: 'erth2', fl: true, hold: 1 }, { n: 17, to: 'ask16' }),
    { n: 18, id: 'aft18', sc: { v: 'walk', d: 90, N0: 270, N1: 180, T: 3.5 }, act: 'auto', T: 3.9 },
    B('ふつう', '分かれ道だね。北を 向くよ。南は どっちかな？', bd('E', { face: 1, tags: 1 }), { n: 18, act: 'road', key: 'b18', se: 'turn', sd: 400 }),
    { n: 19, f: () => pick.b18 == null || pick.b18 === at('E', 180)
        ? B('にっこり', 'そうだね。北の 反対、ぼくの 後ろだよ。', bd('E', { face: 2, tags: 1, dirs: { 180: '南' }, hlo: 180 }), { se: 'good' })
        : B('ふつう', 'おしい。ぼくの せなかを 見て みよう。', bd('E', { face: 2, tags: 1, arm: 'B', armg: 1 }), { t2: pick.b18 === PL.E.N ? 'ぼくは 前に、北と 南を 取りちがえて、反対へ 歩いたんだ。' : '', act: 'road', key: 'b18', stay: 1, se: 'bad' }) },
    ...stn(20, '南'),
    // 班長のまちがい「朝は 太陽を 見れば コンパスは いらない」→ リーダーが後ろから声をかける（リーダーの顔は ここが初めて）。版13で 17の後から 20の後へ動かした（質問の答えとぶつかるため）
    B('にっこり', 'いい 事を 教えるよ。朝だけは 特別。太陽の 出る 方が ちょうど 東なんだ。', { v: 'sun', k: 1 }, { n: 20 }),
    B('にっこり', 'だから 朝は、太陽を 見れば コンパスは いらないよ。', { v: 'sun', k: 2 }, { n: 20, act: 'are', hit: 'a20' }),
    // 版30：まちがいを 言われたら、ほめずに あわてる（2026-12-17 持ち主）。pick.s20 は「きみが 先に 気づいた」の 印で、あやまりの 言葉を かえる
    { n: 20, f: () => (pick.s20 = 0, B('おどろき', '…あれ？ 右手の 先と 少し ずれてる。', SUN2)) },
    B('こまった', 'え、え？ たしかに…', SUN2, { n: 20, to: 'c20' }),
    { n: 20, id: 'a20', who: 'me', ex: 'おどろき', t: 'あれ？ 太陽と 右手の 先が ずれてるよ？', sc: SUN2 },
    { n: 20, f: () => (pick.s20 = 1, B('おどろき', 'えっ!? …ほ、ほんとだ。 なんで？', SUN2)) },
    B('こまった', 'ぼく、じしん まんまんで 言っちゃった…。', SUN2, { n: 20 }),
    Ld('にっこり', 'ははは。◯◯の 言う とおりだ。太陽の 出る 所は 動くんだ。', SUN2, { n: 20, se: 'sur', to: 'r20' }),
    Ld('ふつう', 'アカネ、そこは 少し ちがう。太陽の 出る 所は 動くんだ。', SUN2, { n: 20, id: 'c20', se: 'sur' }),
    B('おどろき', 'リーダー！ 後ろに いたんですか。', { v: 'ldbk' }, { n: 20, id: 'r20' }),
    Ld('にっこり', 'ずっと 後ろを 歩いて いた。<ruby>班<rt>はん</rt></ruby>長に まかせる つもりでな。', { v: 'ldbk' }, { n: 20 }),
    Ld('ふつう', '季節で ずれるんだ。夏は 東より 北、冬は 東より 南だ。', SUN3, { n: 20, se: 'pop', sd: 900 }),
    Ld('ふつう', 'ほぼ 真東から のぼるのは、春分と 秋分の ころだけだ。', SUN3, { n: 20 }),
    { n: 20, f: () => B('こまった', 'ごめん、◯◯。たしかめずに 言い切ったよ。' + (pick.s20 ? '気づいて くれて ありがとう。' : '次は 先に たしかめるね。'), SUN3) },
    Ld('にっこり', 'おれも 夏の 朝、太陽を 東と 決めて 歩いて、道を 外れた。', { v: 'sun', k: 5 }, { n: 20 }),
    Ld('ふつう', 'では ◯◯。いつでも 東が 分かるのは どっちだ？', SUN3, { n: 20, id: 'q20', act: 'quiz', opts: ['太陽', 'コンパス'], ok: 1, hit: 'o20', miss: 'x20' }),
    Ld('ふつう', 'おしい。太陽は 季節で 動く。コンパスは 動かない。', SUN3, { n: 20, id: 'x20', to: 'q20' }),
    Ld('にっこり', 'そうだ。太陽で だいたいの 向きは 分かる。だが ぴったりの 東は、コンパスで たしかめよう。', { v: 'pic2', k: 2 }, { n: 20, id: 'o20' }),
    B('にっこり', 'もう 太陽には だまされないぞ。', { v: 'pic2', k: 2 }, { n: 20 }),
    Ld('にっこり', '太陽は だまして ないぞ。', { v: 'pic2', k: 2 }, { n: 20, t2: 'アカネ、続きを たのむ。' }),
    // 場面4：西（先に予想する）
    { n: 21, ms: MS('西の しるべ石へ 行く。', '西は どっちかな？'), sc: { v: 'map', p: 'A', k: 'meet' }, act: 'btn', b: 'コンパス' },
    B('にっこり', '右手が 東、後ろが 南だったね。西は どっちだと 思う？', bd('A', { face: 1, rv: 'back', dirs: NES }), { n: 22, act: 'quiz', key: 'p22', opts: ['左手の 方', '前', '右手の 方'] }),
    { n: 23, f: () => B(pick.p22 ? 'ふつう' : 'にっこり', (pick.p22 < 0 ? '' : pick.p22 ? 'おしい。' : 'そうだね。') + '北を 向いて、左手の 方が 西だよ。', bd('A', { face: 2, arm: 'L', armin: 1, armg: 1, rv: 'back', dirs: ALL }), { se: 'pop', sd: 700 }) },
    { n: 24, id: 'q24', ms: MS('西の しるべ石へ 行く。', '北を 向くと 左手の 道だ。◯◯が 先に 歩こう。'), sc: { v: 'map', p: 'A', k: 'self', d: 180 }, act: 'walk1', miss: 'h24', to: 'k25' },
    { n: 24, id: 'h24', sc: bd('A', { face: 2, arm: 'L', armin: 1, armg: 1, dirs: { 0: '北', 270: '西' } }), act: 'auto', T: 2.8, to: 'q24' }, // 外れたら、班長が左手をのばして見せる
    { n: 25, id: 'k25', sc: { v: 'walk', d: 180, N0: 270, N1: 45, T: 3.5 }, act: 'auto', T: 3.9 },
    B('ふつう', '分かれ道だね。こんどは コンパスだけ。西は どっちかな？', bd('F', { tags: 1, wob: 1 }), { n: 25, act: 'road', key: 'b25' }),
    { n: 26, f: () => {
        if (pick.b25 != null && pick.b25 !== at('F', 270)) { pick.w25 = 1; return B('ふつう', 'おしい。ぼくが 北を 向くよ。左手を 見て みよう。', bd('F', { face: 1, arm: 'L', armg: 1, tags: 1 }), { act: 'road', key: 'b25', stay: 1, se: 'bad' }); }
        return pick.w25 ? B('にっこり', 'そうだね。北を 向いて、左手の 方が 西だよ。', bd('F', { face: 2, arm: 'L', tags: 1, dirs: { 270: '西' }, hlo: 270 }), { se: 'good' })
          : B('おどろき', 'すごいね。頭の 中で 北を 向いたんだね。', bd('F', { tags: 1, dirs: { 270: '西' }, hlo: 270, gold: 1 }), { se: 'good' });
      } },
    ...stn(27, '西'),
    // 場面5：4つをまとめる
    B('ふつう', '4つ そろったね。時計と 同じ 回り方で 言うよ。', bd('A', { face: 2, cw: 1, rv: 'clock' }), { n: 28, ms: null }),
    B('にっこり', T29, R29, { n: 29, se: 'turn', sd: 700 }),
    B('ふつう', 'この 4つを まとめて、方位と よぶんだ。', bd('A', { face: 2, dirs: ALL, ring: 1 }), { n: 29, se: 'pop', sd: 900 }),
    B('ふつう', '◯◯も 言って みよう。北の 次は？', bd('A', { face: 2, dirs: { 0: '北' } }), { n: 30, id: 'q30a', act: 'quiz', opts: OP3, ok: 0, hit: 'q30b', miss: 'r30a' }),
    B('にっこり', T29, R29, { n: 30, id: 'r30a', to: 'q30a', se: 'turn', sd: 700 }),
    B('ふつう', '東の 次は？', bd('A', { face: 2, dirs: NE }), { n: 30, id: 'q30b', act: 'quiz', opts: OP3, ok: 1, hit: 'q30c', miss: 'r30b' }),
    B('にっこり', T29, R29, { n: 30, id: 'r30b', to: 'q30b', se: 'turn', sd: 700 }),
    B('ふつう', '南の 次は？', bd('A', { face: 2, dirs: NES }), { n: 30, id: 'q30c', act: 'quiz', opts: OP3, ok: 2, hit: 'k31', miss: 'r30c' }),
    B('にっこり', T29, R29, { n: 30, id: 'r30c', to: 'q30c', se: 'turn', sd: 700 }),
    B('こまった', T31, S31, { n: 31, id: 'k31', se: 'turn', sd: 1800 }),
    B('ふつう', '右手が 東に なるのは、どっちの ぼくかな？', { v: 'two' }, { n: 32, id: 'q32', act: 'quiz', opts: ['ア', 'イ'], ok: 1, hit: 'k32', miss: 'r32' }),
    B('こまった', T31, S31, { n: 32, id: 'r32', to: 'q32', se: 'turn', sd: 1800 }),
    B('にっこり', '北を 向いた 時だけ、右手が 東だよ。', { v: 'two', res: 1 }, { n: 32, id: 'k32', se: 'good' }),
    B('ふつう', '最後だよ。南の 道は どれかな？', bd('G', { solo: 1, tags: 1, wob: 1 }), { n: 33, act: 'road', key: 'b33a' }),
    { n: 33, f: () => pick.b33a == null || pick.b33a === at('G', 180)
        ? B('ふつう', '東の 道は？', bd('G', { solo: 1, tags: 1, dirs: { 180: '南' } }), { act: 'road', key: 'b33b' })
        : B('ふつう', 'おしい。ぼくが 北を 向くよ。せなかを 見て みよう。', bd('G', { face: 1, arm: 'B', armg: 1, tags: 1 }), { act: 'road', key: 'b33a', stay: 1, se: 'bad' }) },
    { n: 33, f: () => pick.b33b == null || pick.b33b === at('G', 90)
        ? B('にっこり', 'よく おぼえたね、◯◯。次は 方位の 数字だよ。', { v: 'forest', k: 'four' }, { act: 'tale', b: 'クエストを 終える', skip: 'bdg', se: 'good' })
        : B('ふつう', 'おしい。ぼくが 北を 向くよ。右手を 見て みよう。', bd('G', { face: 1, arm: 'R', armg: 1, tags: 1 }), { act: 'road', key: 'b33b', stay: 1, se: 'bad' }) },
    { n: 33, who: 'sen', ex: 'ふつう', t: '北と 南の 取りちがえは、なれた 者にも いちばん 多い まちがいじゃ。', ts: '北と 南の 取りちがえ', sc: bd('A', { face: 2, axis: 1, dirs: { 0: '北', 180: '南' } }) }, // 仙人の昔話
    { n: 33, who: 'sen', ex: 'にっこり', t: 'わしも わかい ころ、反対へ 半日 歩いたのじゃ。', sc: bd('A', { face: 2, axis: 1, dirs: { 0: '北', 180: '南' } }), te: 1, act: 'tale', b1: 'ほかの 話も 聞く', b: 'クエストを 終える', skip: 'bdg' },
    // 版42（持ち主「1後のエピソードを2後に半分ほど持って行って調整して」）：クエスト1 の 鉄の 魚の 続き（なぜ 南か・指南・さじ・北の 字・ほくそ笑む・西も 東も）
    N33(SNT('ふつう', '北と 南と 言えば、鉄の 魚を おぼえて おるか？ 頭が 南を 指す、指南魚じゃ。', { v: 'tale', k: 'fish', nm: 1 }, { ts: '指南と 南を 指す さじ', t2: 'なぜ 北で なく 南なのか。今日は その 話じゃ。' })),
    N33(HNT('こまった', 'あっ…ぼくが「頭は 北」って、じしん まんまんで 言った 魚だ…。', { v: 'tale', k: 'fish', nm: 1 })),
    N33(SNT('ふつう', '昔の 中国では、南が いちばん 大事な 向きじゃった。', { v: 'tale', k: 'king' }, { t2: '王は 北を せなかに して、南を 向いて すわったのじゃ。' })),
    N33(SNT('ふつう', 'では ◯◯。今も 使う「<ruby>指南<rt>しなん</rt></ruby>」と いう 言葉は、どんな 意味じゃろう？', { v: 'tale', k: 'word' }, { act: 'quiz', key: 't3', opts: ['南へ 行く 道', '人に 教える こと', '南の 国の おかし'] })),
    N33(TQ('t3', 1, ['ほっほっ、そう 思うのう。じゃが ちがう。「教える こと」じゃ。', 'ほう、見事じゃ！「指南」は 人に 教える 事じゃ。', 'ほっほっ、おなかが すいたかの。答えは「教える こと」じゃ。', '答えは「人に 教える こと」じゃ。'], '進む 向きを 指し示すから、教える 事も「指南」と 言うのじゃ。', { v: 'tale', k: 'word', ans: 1 })),
    N33(HNT('にっこり', 'じゃあ せんにんは、ぼくたちの 指南役だね！', { v: 'tale', k: 'word', ans: 1 })),
    N33(SNT('こまった', 'ほっほっ。くすぐったいのう。', { v: 'tale', k: 'word', ans: 1 })),
    N33(SNT('ふつう', 'もっと 古い 本には「南を 指す さじ」も 出て くるのじゃ。', { v: 'tale', k: 'spoon' }, { t2: 'じゃが 本物は 見つかって おらん。どんな 物かは、今も なぞじゃ。', te: 1, sb: 1, act: 'tale', b1: 'つづきを 聞く', b: 'クエストを 終える', skip: 'bdg' })),
    N33(SNT('にっこり', 'おまけじゃ。「北」と いう 字は、もとは 2人が せなかを 向け合う 形じゃ。', { v: 'tale', k: 'bei' }, { ts: '「北」の 字の ひみつ', t2: 'いくさに 負けて、せなかを 見せて にげる。じゃから「敗北」と 書くのじゃ。' })),
    N33(HNT('こまった', 'え、え？ 北へ 進む ぼくたちって、負けて にげてるの…？', { v: 'tale', k: 'bei' })),
    N33(SNT('にっこり', 'もう 1つ。こっそり にやりと 笑う 事を、何と 言うかのう？', { v: 'tale', k: 'hoku', q: 1 }, { act: 'quiz', key: 't4', opts: ['ほくそ笑む', 'なんそ笑む', 'にしそ笑む'] })),
    N33(TQ('t4', 0, ['ほう、あたりじゃ！「ほくそ笑む」と 言うのじゃ。', 'ほっほっ、南では 笑わんのう。答えは「ほくそ笑む」じゃ。', 'ほっほっ、西でも 笑わんのう。答えは「ほくそ笑む」じゃ。', '答えは「ほくそ笑む」じゃ。'], '北の はての 老人が、にやりと 笑う 様子から、と いう 説が あるのじゃ。', { v: 'tale', k: 'hoku' })),
    N33(HNT('ふつう', '「西も 東も 分からない」って 言葉も あるよね。何も 分からない って 意味。', { v: 'tale', k: 'west' })),
    N33(SNT('にっこり', 'うむ。じゃが 今の ◯◯は、北が 分かる。北が 分かれば、西も 東も 分かるのじゃ。', { v: 'tale', k: 'west', all: 1 })),
    N33(SNT('ふつう', '千年 前の 人も、今の ◯◯と 同じ ように、方角を さがして おったのじゃ。', { v: 'tale', k: 'end' }, { t2: 'じゃが 北には、まだ ひみつが ある。それは また 次の 話じゃ。', te: 1, act: 'btn', b: 'クエストを 終える' })),
    { n: 33, id: 'bdg', sc: { v: 'badge', t1: 'クエスト2 クリア！', t2: '四つの 方位の バッジ' }, act: 'fin', se: 'badge' },
  ];
  QUESTS.push(['クエスト2「四つの 方位」', K2, 2]);

  // ---- 自分で確かめる：正解の札がコンテの通りか、来た道が札の道と重ならないか、北が上の場所は無いか、まちがいの枝のセリフも長さに入るか
  ok(PL.D.tags[at('D', 90)] === 'イ', '9番（東）の正解はイ'); ok(PL.E.tags[at('E', 180)] === 'ア', '18番（南）の正解はア'); ok(PL.F.tags[at('F', 270)] === 'イ', '25番（西）の正解はイ');
  ok(PL.G.tags[at('G', 180)] === 'エ' && PL.G.tags[at('G', 90)] === 'イ', '33番の正解はエとイ');
  'DEFG'.split('').forEach(p => { const P = PL[p]; ok(P.N !== 0, '北が上：' + p); Object.keys(P.tags).forEach(a => ok(P.roads.includes(+a), '札の道が無い：' + p)); if (p !== 'G') ok(P.roads.includes((P.h + 180) % 360) && !P.tags[(P.h + 180) % 360], '来た道が札の道と重なる：' + p); });
  ok(K2[K2.length - 1].n === 33, 'クエスト2は33番まで'); check(K2);
  K2.filter(s => s.f).forEach(s => [0, 45, 90, 135, 180, 225, 270, 315].forEach(v => { // まちがいの枝も、字数と絵と行き先を見る
    pick = { b9: v, b18: v, b25: v, b33a: v, b33b: v, p22: v % 3, q: v % 3 }; const q = s.f(), t = (q.t || '').replace(/<[^>]+>/g, ''); yk(q);
    ok(t.length <= 48, '長い：' + t); ok(VIEW[q.sc.v] && (!q.sc.rv || RV[q.sc.rv]), '絵が無い'); ok(!q.act || ACT[q.act], 'することが無い'); ok(!/矢印/.test(t), '「矢印」は使わない');
  })); pick = {};
  console.log('クエスト2の検査 ok');
})();
