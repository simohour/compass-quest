// コンパスクエスト 第2版 動くコンテ：クエスト2「四つの 方位」（コンテ＝Obsidian「第2版_関門3_クエスト2・3のコンテ.md」）
// コマを動かす仕組みと絵の部品は conte.js のものを使う。ここは クエスト2だけの場所・絵・コマ。
// shortcut: コマ3の「北の道をえらんだ時だけ別のセリフ」は入れていない（どの道でも きりでもどる）。本番（関門6）で入れる。
(() => {
  const YEL = '#F8C830', RED = '#E24B4A', WH = { c: '#fcfcfc', z: 9 }, NL = { c: '#fcfcfc', bg: RED, z: 11 }, DL = { bg: YEL, z: 11 };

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
  ACT.walk1 = () => pad(a => { if (!Z.walk && !Z.fin) { Z.walk = { a, t: performance.now() }; if (a !== S.sc.d) later(() => se('fog'), 700); } }); // 道を1つえらんで歩く

  // ---- コマ（n＝コンテの番号）
  const B = (ex, t, sc, o) => Object.assign({ who: 'han', ex, t, sc }, o), bd = (p, o) => Object.assign({ v: 'bird', p, side: p === 'A' }, o);
  const MS = (a, b) => ['ミッション：' + a, b], stn = (n, name) => [ // しるべ石に着く → さわると小さな明かり
    { n, ms: ['ミッション クリア：', name + 'の しるべ石に ついた！'], clear: 1, sc: { v: 'map', p: 'S', k: 'arrive', lc: YEL }, act: 'follow', dir: 180 },
    { n, sc: { v: 'map', p: 'S', k: 'touch', lc: YEL }, act: 'tap', then: 'next', after: 1900, hs: 'lit' }];
  const RND = t => { const u = Math.min(7.999, Math.max(0, t - .7) / 1.1); return 90 * (Math.floor(u) + sm((u % 1) * 2.2)); }; // 北から時計と同じ向きに、4分の1ずつ2周
  const RDIR = t => { const u = Math.min(7.999, Math.max(0, t - .7) / 1.1) % 4, d = { 0: '北' }; if (u >= .45) d[90] = '東'; if (u >= 1.45) d[180] = '南'; if (u >= 2.45) d[270] = '西'; return d; };
  const NE = { 0: '北', 90: '東' };
  const R29 = bd('A', { hf: RND, dirs: RDIR }), T29 = '北、東、南、西。', T31 = '気を つけろ。右手が いつも 東とは かぎらない。', S31 = bd('A', { hf: t => 180 * sm((t - 1.8) / 1.6), arm: 'R', dirs: t => t > 3.6 ? { 0: '北', 90: '東', 270: '西' } : NE }); // 南を向くと、右手の先は西になる
  const NES = { 0: '北', 90: '東', 180: '南' }, ALL = { 0: '北', 90: '東', 180: '南', 270: '西' }, OP3 = ['東', '南', '西'];
  const K2 = [
    Q1[0],
    { n: 0, who: 'na', t: 'きみの 名前を 教えて。', sc: { v: 'name' }, act: 'name' },
    // 場面1：のこり3つの石
    { n: 1, who: 'sen', ex: 'ふつう', t: '北の 石は ともった。次は 東、南、西の 石じゃ。', sc: { v: 'forest', k: 'next' } },
    { n: 2, ms: MS('東の しるべ石へ 行く。', '東は どっちかな？'), sc: { v: 'map', p: 'A', k: 'self' }, act: 'walk1' },
    { n: 3, who: 'me', ex: 'こまった', t: 'きりで 先が 見えない。東って どっちだ…？', sc: { v: 'map', p: 'A', k: 'meet' }, act: 'btn', b: 'コンパス' },
    // 場面2：東（北を向いて、右手）
    B('ふつう', '東か。まず コンパスで 北を さがす。', bd('A', { zoom: 1 }), { n: 4, se: 'item' }),
    B('ふつう', '体ごと 北を 向く。赤いはりの 指す 方だ。', bd('A', { face: 1, dot: 1 }), { n: 5, se: 'turn', sd: 400 }),
    B('にっこり', '北を 向いたまま、右手を 横へ のばす。指の 先が 東だ。', bd('A', { face: 2, arm: 'R', armin: 1, armg: 1, rv: 'back', dirs: NE, gd: 1 }), { n: 6, act: 'tap', hs: 'pop' }),
    { n: 7, ms: MS('東の しるべ石へ 行く。', '北を 向くと 右手の 道だ。そこを 行こう。'), sc: { v: 'map', p: 'A', k: 'lead', d: 0 }, act: 'follow', dir: 0 },
    { n: 7, sc: { v: 'walk', d: 0, N0: 270, N1: 135, T: 3.5 }, act: 'auto', T: 3.9 },
    B('ふつう', '分かれ道だ。北を 向いて、右手を のばすぞ。', bd('D', { face: 1, arm: 'R' }), { n: 8, se: 'turn', sd: 400 }),
    B('にっこり', '◯◯、東は どっちだ？ 道を えらべ。', bd('D', { face: 2, arm: 'R', tags: 1 }), { n: 9, act: 'road', key: 'b9' }),
    { n: 10, f: () => pick.b9 == null || pick.b9 === at('D', 90)
        ? B('にっこり', 'そうだ。北を 向いて 右手の 方だ。', bd('D', { face: 2, arm: 'R', tags: 1, dirs: { 90: '東' }, hlo: 90 }), { se: 'good' })
        : B('ふつう', pick.b9 === PL.D.N ? 'そっちは 北だ。ぼくの 右手を 見ろ。' : '画面の 右じゃ ない。ぼくの 右手を 見ろ。', bd('D', { face: 2, arm: 'R', armg: 1, tags: 1 }), { act: 'road', key: 'b9', stay: 1, se: 'bad' }) },
    ...stn(11, '東'),
    // 場面3：南（北を向いて、後ろ）
    { n: 12, ms: MS('南の しるべ石へ 行く。', '南は どっちかな？'), sc: { v: 'map', p: 'A', k: 'meet' }, act: 'btn', b: 'コンパス' },
    B('ふつう', 'まず 北を 向く。南は ぼくの 後ろだ。', bd('A', { face: 1, arm: 'B', armg: 1, rv: 'back', dirs: { 0: '北', 180: '南' } }), { n: 13, se: 'turn', sd: 400 }),
    B('にっこり', '北と 南は 反対どうしだ。', bd('A', { face: 2, axis: 1, dirs: { 0: '北', 180: '南' } }), { n: 14, se: 'pop', sd: 500 }),
    { n: 15, ms: MS('南の しるべ石へ 行く。', '北の 反対、後ろの 道を 行こう。'), sc: { v: 'map', p: 'A', k: 'lead', d: 90 }, act: 'follow', dir: 90 },
    { n: 16, who: 'me', ex: 'ふつう', t: '', sc: { v: 'walk', d: 90, N0: 270, N1: 270 }, act: 'ask', opts: ['東は だれが 決めたの？', '右手は、ぼくの 右手でも いいの？', '北が 分からない 時は？'] },
    { n: 17, f: () => B('にっこり', ['大昔の 人だ。太陽が のぼる 方を 東と よんだ。', 'いいぞ。ただし ◯◯が 北を 向いている 時だけだ。', 'だから コンパスを 出す。北が 分かれば、ぜんぶ 分かる。'][pick.q || 0], { v: 'pic2', k: pick.q || 0 }) },
    { n: 18, sc: { v: 'walk', d: 90, N0: 270, N1: 180, T: 3.5 }, act: 'auto', T: 3.9 },
    B('ふつう', '分かれ道だ。北を 向くぞ。南は どっちだ？', bd('E', { face: 1, tags: 1 }), { n: 18, act: 'road', key: 'b18', se: 'turn', sd: 400 }),
    { n: 19, f: () => pick.b18 == null || pick.b18 === at('E', 180)
        ? B('にっこり', 'そうだ。北の 反対、ぼくの 後ろだ。', bd('E', { face: 2, tags: 1, dirs: { 180: '南' }, hlo: 180 }), { se: 'good' })
        : B('ふつう', 'ぼくの せなかを 見ろ。', bd('E', { face: 2, tags: 1, arm: 'B', armg: 1 }), { act: 'road', key: 'b18', stay: 1, se: 'bad' }) },
    ...stn(20, '南'),
    // 場面4：西（先に予想する）
    { n: 21, ms: MS('西の しるべ石へ 行く。', '西は どっちかな？'), sc: { v: 'map', p: 'A', k: 'meet' }, act: 'btn', b: 'コンパス' },
    B('にっこり', '右手が 東、後ろが 南だった。西は どっちだと 思う？', bd('A', { face: 1, rv: 'back', dirs: NES }), { n: 22, act: 'quiz', key: 'p22', opts: ['左手の 方', '前', '右手の 方'] }),
    { n: 23, f: () => B(pick.p22 ? 'ふつう' : 'にっこり', (pick.p22 ? 'おしい。' : 'そうだ。') + '北を 向いて、左手の 方が 西だ。', bd('A', { face: 2, arm: 'L', armin: 1, armg: 1, rv: 'back', dirs: ALL }), { se: 'pop', sd: 700 }) },
    { n: 24, id: 'q24', ms: MS('西の しるべ石へ 行く。', '北を 向くと 左手の 道だ。◯◯が 先に 歩け。'), sc: { v: 'map', p: 'A', k: 'self', d: 180 }, act: 'walk1', miss: 'h24', to: 'k25' },
    { n: 24, id: 'h24', sc: bd('A', { face: 2, arm: 'L', armin: 1, armg: 1, dirs: { 0: '北', 270: '西' } }), act: 'auto', T: 2.8, to: 'q24' }, // 外れたら、班長が左手をのばして見せる
    { n: 25, id: 'k25', sc: { v: 'walk', d: 180, N0: 270, N1: 45, T: 3.5 }, act: 'auto', T: 3.9 },
    B('ふつう', '分かれ道だ。こんどは コンパスだけ。西は どっちだ？', bd('F', { tags: 1, wob: 1 }), { n: 25, act: 'road', key: 'b25' }),
    { n: 26, f: () => {
        if (pick.b25 != null && pick.b25 !== at('F', 270)) { pick.w25 = 1; return B('ふつう', 'ぼくが 北を 向く。左手を 見ろ。', bd('F', { face: 1, arm: 'L', armg: 1, tags: 1 }), { act: 'road', key: 'b25', stay: 1, se: 'bad' }); }
        return pick.w25 ? B('にっこり', 'そうだ。北を 向いて、左手の 方が 西だ。', bd('F', { face: 2, arm: 'L', tags: 1, dirs: { 270: '西' }, hlo: 270 }), { se: 'good' })
          : B('おどろき', 'やるな。頭の 中で 北を 向いたな。', bd('F', { tags: 1, dirs: { 270: '西' }, hlo: 270, gold: 1 }), { se: 'good' });
      } },
    ...stn(27, '西'),
    // 場面5：4つをまとめる
    B('ふつう', '4つ そろった。時計と 同じ 回り方で 言うぞ。', bd('A', { face: 2, cw: 1, rv: 'clock' }), { n: 28, ms: null }),
    B('にっこり', T29, R29, { n: 29, se: 'turn', sd: 700 }),
    B('ふつう', 'この 4つを まとめて、方位と よぶ。', bd('A', { face: 2, dirs: ALL, ring: 1 }), { n: 29, se: 'pop', sd: 900 }),
    B('ふつう', '◯◯も 言え。北の 次は？', bd('A', { face: 2, dirs: { 0: '北' } }), { n: 30, id: 'q30a', act: 'quiz', opts: OP3, ok: 0, hit: 'q30b', miss: 'r30a' }),
    B('にっこり', T29, R29, { n: 30, id: 'r30a', to: 'q30a', se: 'turn', sd: 700 }),
    B('ふつう', '東の 次は？', bd('A', { face: 2, dirs: NE }), { n: 30, id: 'q30b', act: 'quiz', opts: OP3, ok: 1, hit: 'q30c', miss: 'r30b' }),
    B('にっこり', T29, R29, { n: 30, id: 'r30b', to: 'q30b', se: 'turn', sd: 700 }),
    B('ふつう', '南の 次は？', bd('A', { face: 2, dirs: NES }), { n: 30, id: 'q30c', act: 'quiz', opts: OP3, ok: 2, hit: 'k31', miss: 'r30c' }),
    B('にっこり', T29, R29, { n: 30, id: 'r30c', to: 'q30c', se: 'turn', sd: 700 }),
    B('こまった', T31, S31, { n: 31, id: 'k31', se: 'turn', sd: 1800 }),
    B('ふつう', '右手が 東に なるのは、どっちの ぼくだ？', { v: 'two' }, { n: 32, id: 'q32', act: 'quiz', opts: ['ア', 'イ'], ok: 1, hit: 'k32', miss: 'r32' }),
    B('こまった', T31, S31, { n: 32, id: 'r32', to: 'q32', se: 'turn', sd: 1800 }),
    B('にっこり', '北を 向いた 時だけ、右手が 東だ。', { v: 'two', res: 1 }, { n: 32, id: 'k32', se: 'good' }),
    B('ふつう', '最後だ。南の 道は どれだ？', bd('G', { solo: 1, tags: 1, wob: 1 }), { n: 33, act: 'road', key: 'b33a' }),
    { n: 33, f: () => pick.b33a == null || pick.b33a === at('G', 180)
        ? B('ふつう', '東の 道は？', bd('G', { solo: 1, tags: 1, dirs: { 180: '南' } }), { act: 'road', key: 'b33b' })
        : B('ふつう', 'ぼくが 北を 向く。せなかを 見ろ。', bd('G', { face: 1, arm: 'B', armg: 1, tags: 1 }), { act: 'road', key: 'b33a', stay: 1, se: 'bad' }) },
    { n: 33, f: () => pick.b33b == null || pick.b33b === at('G', 90)
        ? B('にっこり', 'よく おぼえたな、◯◯。次は 方位の 数字だ。', { v: 'forest', k: 'four' }, { act: 'btn', b: 'バッジを 受け取る', se: 'good' })
        : B('ふつう', 'ぼくが 北を 向く。右手を 見ろ。', bd('G', { face: 1, arm: 'R', armg: 1, tags: 1 }), { act: 'road', key: 'b33b', stay: 1, se: 'bad' }) },
    { n: 33, sc: { v: 'badge', t1: 'クエスト2 クリア！', t2: '四つの 方位の バッジ' }, act: 'btn', b: '最初から 見る', to: 0, se: 'badge' },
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
