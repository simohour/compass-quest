// コンパスクエスト 第2版 動くコンテ：クエスト「体で 北を 向く」（コンテ＝docs/第2版_関門3_クエスト5・6のコンテ.md の クエスト5）
// コマを動かす仕組みと絵の部品は conte.js、札のボタン（rq）は q3.js、ふりがなの言葉（JI・SHIN）と地球の絵（E1）は conte2.js のものを使う。
// 体を回す所：方位センサー（版17。許可は 3番の［立った］で 聞く。平らの 見はり、「北が 合わない」で 8の字の 直し）。
// shortcut: iPhone の 実機で 確かめるまで、左右の ボタン（おしている間 回る）も 残す。センサーと ボタンの 両方で 回れる。
(() => {
  const FIX8 = 'スマホを 空中で、8の字に 何回か 動かして みよう。'; // センサーの 北が ずれた 時の 直し方
  const YEL = '#F8C830', RED = '#E24B4A', NAVY = '#243042', WH = { c: '#fcfcfc', z: 8 };
  const nm = a => (a % 360 + 360) % 360, df = (a, b) => nm(a - b + 180) - 180;   // 0〜360に直す／2つの向きの差（-180〜180）
  const kf = (p, t) => { // 時間ごとの向き [[秒, 度], …] を なめらかに つなぐ
    for (let i = 0; i < p.length - 1; i++) if (t < p[i + 1][0]) return mix(p[i][1], p[i + 1][1], sm((t - p[i][0]) / (p[i + 1][0] - p[i][0])));
    return p[p.length - 1][1];
  };

  // いのう ただたかの 顔（版44。旅の かさ と 白い びん）
  const INOF = { my: 10, rows: ['.......tt.......', '.....tututt.....', '...ttututututt..', '.ttututututututt', 'tutututututututu', '.oeffffffffffeo.', '.oeffffffffffeo.'].concat(F8.slice(2), ['....GGGwwGGG....', '...GGGGwwGGGG...', '..GGGGGGGGGGGG..']) };

  // ---- 「体を回す」：おしている間、きみが回る（Z.h＝北から時計回りに何度 向いているか。conte.js の tick が 1秒に100度 進める）
  ACT.body = () => {
    Z.h = S.sc.h0 || 0; if (S.sc.lap) Z.sum = 0; // lap＝1周したら次へ（tick が数える）
    const mk = (l, d) => { const b = btn(l, e => { if (!e.detail) { Z.h += d * 45; if (S.sc.lap) Z.sum += 45; se('turn'); } }, ''); b.onpointerdown = () => { held = d; se('turn'); }; b.onpointerup = b.onpointerleave = b.onpointercancel = () => { held = 0; }; b.oncontextmenu = e => e.preventDefault(); return b; }; // キーボードでは1回おすごとに45度
    row(mk('↺ 左へ 回る', -1), mk('右へ 回る ↻', 1));
    if (!SEN.asked && window.DeviceOrientationEvent) { const b = btn('スマホの 向きを 使う', senAsk, 'nx'); b.className = 'dk'; $('ctl').append(b); } // 許可を まだ 聞いて いない時（とちゅうから 始めた時）
    else if (senOn()) { const b = btn('北が 合わない', () => { Z.show('han', FIX8); speak(FIX8, 'han'); }, 'nx'); b.className = 'dk'; $('ctl').append(b); } // センサーの 直し（8の字）
    if (S.here) $('ctl').append(btn('ここだ', () => { const hit = Math.abs(df(Z.h, S.sc.tgt)) <= 25; se(hit ? 'good' : 'bad'); go(idx(hit ? S.hit : S.miss)); }, '')); // 自分で決める。±25度なら当たり
  };

  // ---- 北の目印にする物（0〜3）と、目印に向かない物（4〜6）
  const mark = (k, x, y) => {
    const q = (c, a, b, w, h) => { g.fillStyle = c; g.fillRect(Math.round(x + a), Math.round(y + b), w, h); };
    if (k === 0) tree(x, y);
    if (k === 1) { q('#412402', -7, -10, 14, 19); q('#B4B2A9', -6, -9, 12, 17); [[-4, -7], [1, -7], [-4, -2], [1, -2]].forEach(p => q('#F1EFE8', p[0], p[1], 3, 3)); q('#412402', -1, 4, 3, 4); }
    if (k === 2) { disc(x, y, 9, '#412402'); disc(x, y, 7.5, '#F1EFE8'); q('#412402', -1, -6, 2, 7); q('#412402', 0, -1, 5, 2); }
    if (k === 3) { q('#412402', -9, -9, 18, 18); q('#B5D4F4', -7, -7, 14, 14); q('#412402', -1, -7, 2, 14); q('#412402', -7, -1, 14, 2); }
    if (k === 4) spr(MEF, x - 6, y - 6, 1);
    if (k === 5) { g.fillStyle = '#5F5E5A'; g.beginPath(); g.ellipse(x, y + 2, 7, 5, 0, 0, 7); g.fill(); disc(x - 5, y - 3, 4, '#5F5E5A'); q('#5F5E5A', -9, -8, 2, 3); q('#5F5E5A', -4, -8, 2, 3); q('#5F5E5A', 6, -5, 2, 6); }
    if (k === 6) { q('#378ADD', -9, -2, 18, 6); q('#378ADD', -5, -6, 10, 4); q('#B5D4F4', -4, -5, 8, 3); disc(x - 5, y + 5, 2.5, '#412402'); disc(x + 5, y + 5, 2.5, '#412402'); }
  };
  const big = (k, x, y, s) => { g.save(); g.translate(x, y); g.scale(s, s); mark(k, 0, 0); g.restore(); };

  // ---- 上から見た人と北の目印。me＝自分の図（上＝自分の前。体を回すと北の目印が動く）。無ければ お手本の図（北は N の向きで動かず、班長が回る）
  // h＝北から時計回りに何度 向いているか。wedge＝北から自分の前までの おうぎ形。tgt＝光る わく。tl＝[度, 字]。ghost＝回る前の姿。armA＝うでだけの向き
  function fig(cx, cy, R, o, t) {
    const h = o.h || 0, hh = nm(h), NA = o.me ? -h : o.N, PH = o.me ? 0 : o.N + h, r = o.r || 14, kind = o.me ? 'me' : 'han';
    const pt = (A, d) => [cx + vx(A) * d, cy + vy(A) * d], arc = (a0, a1) => { g.beginPath(); g.arc(cx, cy, R + 1, rad(a0 - 90), rad(a1 - 90)); g.stroke(); };
    disc(cx, cy, R + 3, '#B4B2A9'); disc(cx, cy, R, '#FAEEDA');
    if (o.wedge && hh > .5) { g.fillStyle = 'rgba(239,159,39,.5)'; g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, R - 1, rad(NA - 90), rad(NA + hh - 90)); g.fill(); }
    if (o.ticks) for (let d = 0; d < 360; d += 30) { const a = pt(NA + d, R - (d % 90 ? 4 : 8)), b = pt(NA + d, R); g.strokeStyle = '#412402'; g.lineWidth = d % 90 ? 1 : 2; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); }
    if (o.light > 0) { g.strokeStyle = 'rgba(248,200,48,' + o.light + ')'; g.lineWidth = 3 + 6 * o.light; arc(0, 360); }               // 北に近いほど強い光
    if (o.tgt != null && !o.nofr && !o.fin) { g.strokeStyle = 'rgba(248,200,48,' + (.65 + .35 * Math.sin(t * 6)) + ')'; g.lineWidth = 6; g.lineCap = 'butt'; arc(NA + o.tgt - 25, NA + o.tgt + 25); } // 光る わく
    if (o.steps) for (let d = 0; d < Math.min(360, h); d += 24) { const p = pt(o.N + d, r * 1.95); g.fillStyle = 'rgba(133,79,11,.7)'; g.fillRect(Math.round(p[0]) - 1, Math.round(p[1]) - 1, 3, 3); } // 足あとの輪
    const man = A => {
      const ph = o.armA == null ? A : o.armA, p = pt(ph, r + 8), pw = Math.max(8, r * .58), pl = Math.max(14, r);
      topv(cx, cy, A, r, kind, o.armA == null ? r + 6 : 0);
      if (o.armA != null) [-1, 1].forEach(s => { const q = pt(A + s * 90, r); [['#633806', r * .5], [o.me ? '#EF9F27' : '#E8D5B0', r * .5 - 2]].forEach(c => { g.strokeStyle = c[0]; g.lineWidth = c[1]; g.lineCap = 'round'; g.beginPath(); g.moveTo(q[0], q[1]); g.lineTo(p[0], p[1]); g.stroke(); }); });
      g.save(); g.translate(p[0], p[1]); g.rotate(rad(ph)); g.fillStyle = '#10141c'; rr(g, -pw / 2, -pl / 2, pw, pl, 2); g.fill(); g.fillStyle = '#B5D4F4'; g.fillRect(-pw / 2 + 1, -pl / 2 + 2, pw - 2, pl - 4); // スマホ（頭が前）
      if (o.arrow) { g.fillStyle = YEL; g.fillRect(-1.5, -pl / 2 - 24, 3, 20); g.beginPath(); g.moveTo(0, -pl / 2 - 34); g.lineTo(8, -pl / 2 - 22); g.lineTo(-8, -pl / 2 - 22); g.fill(); }
      g.restore();
    };
    if (o.ghost != null) { g.globalAlpha = .3; man(o.N + o.ghost); g.globalAlpha = 1; carrow(cx, cy, r * 2.4, o.N + o.ghost, PH); }
    man(PH);
    if (!o.nomark) {
      const q = pt(NA, R), m = pt(NA, R + 14), l = pt(NA, o.lout ? R + 12 : R - 11);
      if (o.mk != null) mark(o.mk, m[0], m[1]);                                   // 本物の目印（スマホの外にある物）
      if (!o.nolab) { glow(q[0], q[1], o.pillar ? 8 + Math.sin(t * 5) * 1.5 : 4, RED, 1); lab(o.zero ? '北 0' : '北', l[0], l[1], { c: '#fcfcfc', bg: RED, z: 9 }); }
    }
    if (o.tl) { const l = pt(NA + o.tl[0], R - 11); lab(o.tl[1], l[0], l[1], { bg: YEL, z: 9 }); }
    if (o.ring) [90, 180, 270].forEach(d => { const l = pt(NA + d, R - 11); lab(d + ' ' + '東南西'[d / 90 - 1], l[0], l[1], { bg: YEL, z: 8 }); });
  }

  // 横から見た班長（右向き）。スマホを おへその前で持つ。tilt＝スマホのかたむき
  const side = (x, y, tilt) => {
    g.fillStyle = '#633806'; g.fillRect(x - 6, y + 30, 5, 13); g.fillRect(x + 1, y + 30, 5, 13);
    g.fillStyle = '#633806'; rr(g, x - 10, y + 3, 20, 30, 5); g.fill(); g.fillStyle = '#E8D5B0'; rr(g, x - 9, y + 4, 18, 28, 4); g.fill();
    disc(x, y - 9, 14, '#633806'); disc(x, y - 9, 13, '#FAEEDA');
    g.fillStyle = '#BA7517'; g.beginPath(); g.arc(x, y - 10, 14, Math.PI, 0); g.fill(); g.fillRect(x - 2, y - 28, 4, 5);
    g.fillStyle = '#412402'; g.fillRect(x + 7, y - 8, 3, 3);
    g.strokeStyle = '#633806'; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(x + 2, y + 10); g.lineTo(x + 20, y + 21); g.stroke(); disc(x + 20, y + 21, 3, '#FAEEDA');
    g.save(); g.translate(x + 30, y + 19); g.rotate(rad(tilt)); g.fillStyle = '#10141c'; g.fillRect(-13, -2, 26, 5); g.fillStyle = '#B5D4F4'; g.fillRect(-11, -2, 22, 2); g.restore();
  };
  const level = (x, y) => { g.fillStyle = YEL; for (let d = -22; d <= 22; d += 6) g.fillRect(x + d, y, 3, 2); }; // 平らな線
  const ox = (s, x, y) => lab(s, x, y, { z: 20, c: s === '○' ? YEL : '#85B7EB', bg: NAVY });                  // ○と×（赤は使わない）

  Object.assign(VIEW, {
    // 自分の図／お手本の図を1つ。右に 向きの数字と、北の目印にえらんだ物
    body(sc, Z, t) {
      const end = sc.path && t >= sc.path[sc.path.length - 1][0], wide = !sc.num && (sc.nomark || sc.seek), cx = wide ? CX : 76, cy = 94, pw = wide ? W : 152;
      let h = Z.h != null ? Z.h : sc.path ? kf(sc.path, t) : sc.h || 0;
      if (S.act === 'body' && Z.h != null && sc.tgt != null && !S.here && !Z.fin) { // わくの中で止まったら合う（数字は その数に すいつく）。センサーで かたむいて いる 間は 合わない
        if (!held && !(Z.sen && SEN.tilt) && Math.abs(df(h, sc.tgt)) <= (sc.tol || 25)) { if (Z.in == null) Z.in = t; if (t - Z.in >= (sc.dwell || .4)) { Z.fin = 1; Z.ft = t; h = Z.h = sc.tgt; se('good'); $('ctl').innerHTML = ''; later(next, sc.ringF ? 2600 : 1300); } }
        else Z.in = null;
      }
      const found = sc.seek && (Z.fin || end);
      g.fillStyle = NAVY; g.fillRect(0, 0, W, H);
      g.save(); g.beginPath(); g.rect(0, 0, pw, 176); g.clip(); g.fillStyle = '#C0DD97'; g.fillRect(0, 0, pw, 176);
      g.save(); g.translate(cx, cy); g.rotate(rad(sc.me ? -h : 0)); trees(0, 0, [], 21, 150, 84); g.restore();   // 自分の図では、まわりの木も 北の目印といっしょに動く
      fig(cx, cy, 50, Object.assign({}, sc, { h, fin: Z.fin, light: sc.seek && !found ? (1 - Math.abs(df(h, 0)) / 180) ** 2 : 0, nomark: sc.nomark && !found, pillar: found || sc.pillar, mk: sc.seek || sc.pillar ? null : pick.mk || 0, ring: sc.ring || sc.ringF && Z.fin }), t);
      mist(0, 0, pw, 176, .25, t); g.restore();
      if (Z.sen && SEN.tilt && !Z.fin) lab('スマホを 平らに', cx, 10, { bg: YEL, c: '#412402', z: 10 }); // かたむくと 向きが くるう
      else if (sc.say && !Z.fin) lab(Z.in != null && sc.dwell > 1 ? 'そのまま 止まる…' : sc.say, cx, 10, { bg: '#fcfcfc', z: 9 });
      lab(sc.me ? '上から 見た きみ（上が 前）' : '上から 見た お手本', cx, 188, { c: '#fcfcfc', z: 9 });
      if (wide) return;
      if (sc.num) { lab((Z.fin && sc.tgt === 360 && t - Z.ft < .9 ? 360 : Math.round(nm(h)) % 360) + '度', 196, 26, { c: YEL, z: 22 }); lab('体の 向き', 196, 48, WH); } // 向きの数字
      big(pick.mk || 0, 196, 122, 1.6); lab('北の 目印', 196, 148, WH);
    },
    // 図を2つ ならべる（うでだけ×／足ごと○、お手本ときみ）
    duo(sc, Z, t) {
      g.fillStyle = NAVY; g.fillRect(0, 0, W, H);
      sc.figs.forEach((o, i) => {
        const x = i ? 180 : 60;
        g.fillStyle = '#C0DD97'; rr(g, x - 56, 30, 112, 142, 6); g.fill();
        fig(x, 102, 38, Object.assign({ r: 11, lout: 1 }, o, { h: o.path ? kf(o.path, t % o.loop) : o.h || 0, armA: o.arm ? o.N + o.arm(t) : null }), t);
        lab(o.cap, x, 18, { c: '#fcfcfc', z: 10 }); if (o.x) ox(o.x, x - 42, 46);
      });
      if (sc.num != null) lab(sc.num + '度', CX, 187, { c: YEL, z: 16 });
    },
    // 持ち方：前からと横から（4番）／かたむき×・平ら○（6番）
    hold(sc, Z, t) {
      g.fillStyle = NAVY; g.fillRect(0, 0, W, H);
      [60, 180].forEach(x => { g.fillStyle = '#C0DD97'; rr(g, x - 56, 30, 112, 142, 6); g.fill(); });
      if (sc.k === 'how') {
        spr(HANF, 30, 62, 5); g.fillStyle = '#10141c'; g.fillRect(44, 118, 32, 5); g.fillStyle = '#B5D4F4'; g.fillRect(46, 118, 28, 2); disc(42, 121, 4, '#FAEEDA'); disc(78, 121, 4, '#FAEEDA');
        side(168, 96, 0); level(198, 108); lab('前から', 60, 18, { c: '#fcfcfc', z: 10 }); lab('横から', 180, 18, { c: '#fcfcfc', z: 10 }); lab('おへその 前', 60, 150, { bg: '#fcfcfc', z: 9 }); lab('平ら', 198, 98, { bg: YEL, z: 9 });
      } else {
        side(48, 96, -30 + Math.sin(t * 3) * 4); ox('×', 18, 46); lab('かたむいている', 60, 18, { c: '#fcfcfc', z: 10 });
        side(168, 96, 0); level(198, 108); ox('○', 138, 46); lab('平ら', 180, 18, { c: '#fcfcfc', z: 10 });
      }
    },
    // 版44：いのう ただたかの 話
    ino(sc, Z, t) {
      const k = sc.k, YL = { bg: YEL, z: 10 }, R = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
      const [two, t2] = line2(Z, t);
      const man = (x, y, s, ex, c) => { bust(INOF, ex || 'ふつう', x - 8 * s, y - 23 * s, s, t); spr(['..cccccccccccc..', '.cccccccccccccc.', '.fccccccccccccf.', '...cccccccccc...', '...cccccccccc...', '...cccccccccc...', '....oo....oo....'], x - 8 * s, y - 7 * s, s, { c: c || PAL.G }); }; // (x,y)＝足もと
      const staff = (x, y, h, tilt, N, s) => { // つえ。先の 台は いつも 平ら。N＝はりの 向き
        g.save(); g.translate(x, y); g.rotate(rad(tilt)); R('#633806', -2, -h, 4, h); g.restore(); const a = x + vx(tilt) * h, b = y + vy(tilt) * h, el = (r, q, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(a, b, r * s, q * s, 0, 0, 7); g.fill(); };
        el(17, 9, '#BA7517'); el(14, 7, '#F1EFE8'); g.lineWidth = 3; g.lineCap = 'round'; [[N, RED], [N + 180, '#8a8f98']].forEach(q => { g.strokeStyle = q[1]; g.beginPath(); g.moveTo(a, b); g.lineTo(a + vx(q[0]) * 11 * s, b + vy(q[0]) * 5.5 * s); g.stroke(); }); };
      if (k === 'walk' && two) { // 日本の 海べを ひと回り（この 地図は ふだん 見る 向き。上が 北）
        jmap(); const P = [[134, 30], [156, 22], [178, 38], [152, 58], [150, 84], [140, 110], [112, 122], [88, 140], [56, 152], [46, 134], [66, 114], [108, 102], [126, 92], [134, 62]], n = Math.min(P.length - 1, t2 * 4);
        g.strokeStyle = YEL; g.lineWidth = 2; g.lineJoin = 'round'; g.beginPath(); for (let i = 0; i <= n; i++) g.lineTo(P[i][0], P[i][1]); const i = Math.floor(n), u = n - i, q = P[i], r = P[Math.min(P.length - 1, i + 1)]; g.lineTo(mix(q[0], r[0], u), mix(q[1], r[1], u)); g.stroke(); disc(mix(q[0], r[0], u), mix(q[1], r[1], u), 4, YEL);
        lab('55さい から 17年', 176, 168, YL); return;
      }
      R('#B5D4F4', 0, 0, W, 70); R('#378ADD', 0, 60, W, 60); for (let i = 0; i < 8; i++) R('#85B7EB', (i * 47 + t * 5) % W, 70 + i % 4 * 10, 14, 2); R('#E9D9B0', 0, 104, W, 96); // 海べ
      if (k === 'walk') { const b = i => Math.floor(t * 3 + i) % 2 * 2; man(40, 176, 2, 0, '#6b4f34'); man(92, 182 - b(0), 4); staff(136, 182, 74, 6, -50, 1); man(196, 176, 2, 0, '#6b4f34'); lab('200年 あまり 前の 日本', CX, 16, YL); }
      if (k === 'staff') { const a = two ? Math.sin(t2 * 1.6) * 16 : 0; man(50, 190, 4, 'にっこり'); staff(150, 194, 112, a, -50, two ? 2.4 : 2); lab(two ? 'かたむいても、台は 平ら' : 'つえの 先の らしん', 156, 18, YL); }
      if (k === 'same') { staff(62, 190, 90, Math.sin(t * 1.6) * 10, -50, 1.8); spr(MEF, 142, 118, 6); R('#10141c', 162, 178, 32, 8); R('#85B7EB', 165, 178, 26, 2); lab('どっちも 平ら', CX, 18, YL); g.strokeStyle = YEL; g.lineWidth = 2; g.setLineDash([4, 4]); g.beginPath(); g.moveTo(140, 192); g.lineTo(216, 192); g.moveTo(24, 118); g.lineTo(104, 118); g.stroke(); g.setLineDash([]); }
      if (k === 'ask' || k === 'sword') { // こしの かたな。sword：鉄＝はりが かたなへ 引かれる → 竹＝しずか
        const bam = k === 'sword' && (two ? t2 : 0) > 2.6, x = k === 'ask' ? 96 : 66; man(x, 190, 5);
        g.save(); g.translate(x + 26, 168); g.rotate(rad(k === 'ask' ? -28 : -14)); R('#412402', -20, -3, 18, 6); R(YEL, -3, -5, 3, 10); R(k === 'ask' ? '#5F5E5A' : bam ? '#97C459' : '#B4B2A9', 0, -3, k === 'ask' ? 48 : 56, 6); if (bam) [14, 30, 46].forEach(q => R('#3B6D11', q, -3, 2, 6)); g.restore();
        if (k === 'ask') lab('？', 168, 124, { z: 22, c: '#fcfcfc', bg: '#378ADD' });
        else { staff(188, 196, 78, 0, bam ? -50 + Math.sin(t2 * 9) * 30 * Math.exp(-(t2 - 2.6) * 2) : -112 + Math.sin(t * 7) * 14, 2.2); lab(bam ? '竹：はりは しずか' : '鉄：はりが 引かれる', CX, 18, YL); }
      }
      if (k === 'gate') { R('#C0DD97', 0, 0, W, H); [[20, 12], [152, 12]].forEach(q => R('#5F5E5A', q[0], 70, q[1], 110)); R('#5F5E5A', 32, 88, 120, 7); R('#5F5E5A', 32, 150, 120, 6); for (let x = 42; x < 150; x += 16) R('#5F5E5A', x, 88, 4, 68); spr(HANF, 142, 100 - Math.abs(Math.sin(t * 4)) * 2, 7); [[136, 92], [230, 92]].forEach(q => { R('#378ADD', q[0], q[1] + Math.sin(t * 5) * 2, 4, 7); }); lab('鉄の 門', 92, 56, { bg: '#fcfcfc', z: 10 }); }
    },
    // そのほかの絵
    pics(sc, Z, t) {
      const k = sc.k, n = [CX + vx(270) * 94, CY + vy(270) * 72];
      if (k === 'back') { VIEW.forest({ k: 'four' }, Z, t); veil(.4 * sm(t / 4)); mist(0, 0, W, H, .5 + .4 * sm(t / 4), t); }      // 小さい明かりに、きりが もどって来る
      if (k === 'big') { VIEW.forest({ k: 'four' }, Z, t); glow(n[0], n[1], 11 + Math.sin(t * 4) * 1.5, YEL, .85); spr(STONE, n[0] - 10, n[1] - 12, 2, { r: RED }); } // 北の石だけ大きな明かり
      if (k === 'shade') { // 昔の旅人が 石の前で体を向けて止まる かげ絵
        const u = sm((t - 1.2) / 1.6), dark = Object.fromEntries('gloyfD'.split('').map(c => [c, '#39404e']));
        g.fillStyle = '#10141c'; g.fillRect(0, 0, W, H); glow(CX, 62, 30 * u, YEL, .7 * u); spr(STONE, CX - 25, 30, 5, u > .3 ? { r: YEL } : null); spr(MEB, CX - 30, 118, 5, dark);
      }
      if (k === 'stand') { // すわっている人が、スマホを持って立ち上がる
        const u = sm((t - .6) / 1.2), y = 96 - 26 * u;
        g.fillStyle = '#C0DD97'; g.fillRect(0, 0, W, H); trees(CX, CY, [0, 180], 14, 128, 70); g.fillStyle = 'rgba(65,36,2,.25)'; g.beginPath(); g.ellipse(CX, 168, 34, 7, 0, 0, 7); g.fill();
        spr(MEF, CX - 36, y, 6); g.fillStyle = '#10141c'; g.fillRect(CX - 14, y + 62, 28, 5); g.fillStyle = '#B5D4F4'; g.fillRect(CX - 12, y + 62, 24, 2);
        [0, 1, 2].forEach(i => { g.fillStyle = 'rgba(248,200,48,' + (.4 + .6 * ((t * 2 + i) % 3 < 1)) + ')'; [-58, 58].forEach(d => { g.beginPath(); g.moveTo(CX + d, 96 - i * 18); g.lineTo(CX + d + 9, 108 - i * 18); g.lineTo(CX + d - 9, 108 - i * 18); g.fill(); }); });
        mist(0, 0, W, H, .4, t);
      }
      if (k === 'top') { g.fillStyle = '#C0DD97'; g.fillRect(0, 0, W, H); fig(CX, 112, 84, { N: 0, r: 26, nomark: 1, arrow: 1 }, t); lab('前', CX, 16, { bg: YEL, z: 11 }); lab('スマホの 頭', CX + 52, 62, { bg: '#fcfcfc', z: 9 }); lab('上から 見た 手元', CX, 190, { bg: '#fcfcfc', z: 9 }); }
      if (k === 'look') { // スマホから顔を上げて、まっすぐ先の物を見る
        g.fillStyle = '#C0DD97'; g.fillRect(0, 0, W, H); spr(HANF, 14, 96 - 4 * sm((t - .5) / .6), 6); g.fillStyle = '#10141c'; g.fillRect(34, 172, 32, 5); g.fillStyle = '#B5D4F4'; g.fillRect(36, 172, 28, 2);
        dots(74, 132, Math.atan2(182 - 74, 132 - 62) * 180 / Math.PI, sm((t - 1.1) / 1) * 112, '#fcfcfc');
        big(0, 190, 58, 2.6); big(2, 196, 146, 1.7); lab('顔を 上げる', 50, 84, { bg: '#fcfcfc', z: 9 }); lab('外なら 木', 190, 92, { bg: '#fcfcfc', z: 9 }); lab('部屋なら 時計', 190, 174, { bg: '#fcfcfc', z: 9 });
      }
      if (k === 'marks') { // 北の目印に する物○／しない物×
        g.fillStyle = NAVY; g.fillRect(0, 0, W, H);
        [[0, '木', 36, 58], [1, 'たてもの', 92, 58], [2, '時計', 148, 58], [3, 'まど', 204, 58], [4, '人', 64, 142], [5, 'ねこ', 120, 142], [6, '車', 176, 142]].forEach(q => {
          g.fillStyle = '#C0DD97'; rr(g, q[2] - 24, q[3] - 26, 48, 48, 5); g.fill(); big(q[0], q[2], q[3] - 2, 2); lab(q[1], q[2], q[3] + 32, { c: '#fcfcfc', z: 9 }); ox(q[0] < 4 ? '○' : '×', q[2] - 22, q[3] - 24);
        });
        lab('動かない 物', CX, 10, { c: YEL, z: 10 }); lab('動く 物', CX, 104, { c: '#85B7EB', z: 10 });
      }
      if (k === 'rail' && sc.chip && !line2(Z, t)[0]) { // 版38：1行め「スマホの 中にも、じしゃくの 力を 感じる 部品が ある」＝スマホの 中の 絵。2行め「鉄や じしゃくが 近いと くるう」で 鉄の 門の 絵に もどる
        g.fillStyle = NAVY; g.fillRect(0, 0, W, H); g.fillStyle = '#10141c'; rr(g, 70, 14, 100, 172, 12); g.fill(); g.fillStyle = '#3B6D11'; rr(g, 78, 24, 84, 152, 6); g.fill();
        g.strokeStyle = '#97C459'; g.lineWidth = 1; [[86, 40, 150, 40], [86, 40, 86, 160], [100, 70, 150, 70], [100, 120, 150, 120], [120, 70, 120, 160]].forEach(q => { g.beginPath(); g.moveTo(q[0], q[1]); g.lineTo(q[2], q[3]); g.stroke(); });
        g.fillStyle = '#2C2C2A'; [[96, 30, 22, 14], [128, 140, 24, 20], [90, 130, 14, 26]].forEach(q => g.fillRect(...q)); g.fillStyle = '#B4B2A9'; rr(g, 124, 30, 28, 30, 3); g.fill();
        glow(116, 96, 9, YEL, .6 + .3 * Math.sin(t * 4)); g.fillStyle = '#2C2C2A'; g.fillRect(109, 89, 14, 14);
        if (t > .8) { dots(124, 96, 90, 50, YEL); lab('じしゃくの', 200, 84, { bg: YEL, z: 9 }); lab('力を 感じる', 200, 100, { bg: YEL, z: 9 }); lab('部品', 200, 116, { bg: YEL, z: 9 }); }
        lab('スマホの 中', 120, 192, { c: '#fcfcfc', z: 9 });
      } else if (k === 'rail') { // 上から見た図。スマホを鉄に近づけると、赤いはりが本当の北から それて 鉄の方へ引かれる
        const A = 300, o = sc.obj, u = sc.on ? 1 : sc.off ? 1 - sm((t - .5) / 1.2) : sm((t - 1.6) / 1.2), px = 78 + 62 * u, py = 76 + (o ? 40 : 72) * u, a = A + (o === 'case' ? 180 : -95) * sm((u - .55) / .45);
        g.fillStyle = '#C0DD97'; g.fillRect(0, 0, W, H);
        if (o === 'case') { g.fillStyle = '#412402'; rr(g, 150, 84, 44, 76, 6); g.fill(); g.fillStyle = '#854F0B'; rr(g, 153, 87, 38, 70, 5); g.fill(); disc(172, 122, 7, '#5F5E5A'); disc(172, 122, 4, '#B4B2A9'); lab('じしゃく', 172, 172, { bg: '#fcfcfc', z: 9 }); lab('スマホケース', 172, 72, { bg: '#fcfcfc', z: 9 }); }
        else if (o === 'car') { big(6, 150, 146, 4.4); lab('車（鉄）', 196, 186, { bg: '#fcfcfc', z: 9 }); }
        else { g.fillStyle = '#5F5E5A'; g.fillRect(10, 118, 12, 74); g.fillRect(W - 22, 118, 12, 74); g.fillRect(22, 142, W - 44, 7); g.fillRect(22, 172, W - 44, 5); for (let x = 32; x < W - 26; x += 14) g.fillRect(x, 142, 3, 35); if (sc.mark) lab('広場の 鉄の 門', 178, 188, { bg: '#fcfcfc', z: 9 }); } // 版13：森にある物にした（前は 鉄の さく）
        dots(px, py, A, 60, 'rgba(252,252,252,.9)'); lab('北', px + vx(A) * 70, py + vy(A) * 70, { c: '#fcfcfc', bg: RED, z: 10 });   // 本当の北は動かない
        if (o === 'case') comp(px - 40, py, 26, 0, a, 0, { noStr: 1 });
        else { g.save(); g.translate(px, py); g.fillStyle = '#10141c'; rr(g, -17, -30, 34, 60, 5); g.fill(); g.fillStyle = '#F1EFE8'; g.fillRect(-13, -23, 26, 46); g.rotate(rad(a)); g.fillStyle = RED; g.beginPath(); g.moveTo(0, -18); g.lineTo(4, 0); g.lineTo(-4, 0); g.fill(); g.fillStyle = '#B4B2A9'; g.beginPath(); g.moveTo(0, 18); g.lineTo(4, 0); g.lineTo(-4, 0); g.fill(); g.restore(); disc(px, py, 2, '#412402'); }
        if (sc.mark && u > .9) lab(o === 'case' ? 'はりが 反対を 指す' : 'はりが 鉄へ 引かれる', 84, 14, { bg: YEL, z: 9 });
        if (sc.off && u < .1) lab('はなすと もどる', 84, 14, { bg: YEL, z: 9 });
      }
      if (k === 'loop') { // 上から見た きりの森。まっすぐ歩いた つもりの足あとが、少しずつ曲がって 円をかき、もとの木へもどる
        const u = sc.end ? 1 : sm((t - .6) / 6), c = [132, 104], R = 56, a0 = 235, n = Math.floor(u * 40), P = i => [c[0] + vx(a0 + i * 9) * R, c[1] + vy(a0 + i * 9) * R], s = P(0), q = P(u * 40);
        g.fillStyle = '#9fb89a'; g.fillRect(0, 0, W, H); [[30, 40], [208, 34], [222, 150], [120, 104], [40, 110], [170, 180]].forEach(p => tree(p[0], p[1])); tree(s[0] - 14, s[1] + 4);
        dots(s[0], s[1], 325, 150, 'rgba(252,252,252,.45)'); stone(s[0] + vx(325) * 160, s[1] + vy(325) * 160 + 8, 0, t);       // 行きたかった まっすぐの道と、北の石
        for (let i = 1; i <= n; i++) { const p = P(i); disc(p[0], p[1], 2, '#412402'); }
        who('lead', q[0], q[1] + 8, 0, t, u < 1); mist(0, 0, W, H, .45, t);
        lab('歩きはじめの 木', s[0] + 8, s[1] + 26, { bg: '#fcfcfc', z: 9 }); if (u >= 1) { lab('？', q[0] + 18, q[1] - 22, { z: 12, c: '#fcfcfc', bg: '#378ADD' }); if (sc.end) lab('円を かいて もどった', CX, 12, { bg: YEL, z: 9 }); }
      }
      if (k === 'both') { // スマホもコンパスも、同じ はりの北を指す。少し右に うすい黄色の線（星の北）
        const A = 300, L = sm((t - .6) / .9) * 46;
        g.fillStyle = NAVY; g.fillRect(0, 0, W, H); g.fillStyle = '#10141c'; rr(g, 40, 52, 52, 92, 7); g.fill(); g.fillStyle = '#F1EFE8'; g.fillRect(45, 61, 42, 72);
        g.save(); g.translate(66, 98); g.rotate(rad(A)); g.fillStyle = RED; g.beginPath(); g.moveTo(0, -24); g.lineTo(5, 0); g.lineTo(-5, 0); g.fill(); g.fillStyle = '#B4B2A9'; g.beginPath(); g.moveTo(0, 24); g.lineTo(5, 0); g.lineTo(-5, 0); g.fill(); g.restore(); disc(66, 98, 2.5, '#412402');
        comp(170, 98, 30, 0, A, 0, { noStr: 1 });
        [66, 170].forEach(x => { dots(x + vx(A + 8) * 34, 98 + vy(A + 8) * 34, A + 8, sm((t - 1.8) / .9) * 46, 'rgba(248,200,48,.5)'); dots(x + vx(A) * 34, 98 + vy(A) * 34, A, L); });
        lab('スマホ', 66, 158, WH); lab('コンパス', 170, 158, WH); lab('はりの北', 30, 34, { c: '#fcfcfc', bg: RED, z: 9 }); if (t > 2.2) lab('星の北', 92, 20, { c: YEL, z: 8 });
      }
    },
  });

  // ---- コマ（n＝コンテの番号。12b・12c は 12、23a・23b は 23）
  const B = (ex, t, sc, o) => Object.assign({ who: 'han', ex, t, sc }, o), MS = (a, b) => ['ミッション：' + a, b];
  const me = o => Object.assign({ v: 'body', me: 1 }, o), mo = o => Object.assign({ v: 'body', N: 300 }, o), NUM = { num: 1, wedge: 1, zero: 1 };
  const RAIL = { v: 'pics', k: 'rail' }, RAIL1 = { v: 'pics', k: 'rail', on: 1, mark: 1 }, LOOP = { v: 'pics', k: 'loop', end: 1 };
  const turn = (n, sc) => ({ n, sc: me(sc), act: 'body' });   // お手本の次に、きみが回る番（セリフは無く、絵の上に ひとこと）
  // 26番：自分だけで向いて「ここだ」。外れたら 数字と わくを出して もう一度
  const here = (i, ex, t, h0, tgt, o, hit) => [
    B(ex, t, me(Object.assign({ h0, tgt, nofr: 1 }, o)), { n: 26, id: 'q26' + i, act: 'body', here: 1, hit, miss: 'x26' + i }),
    B('ふつう', 'おしい。わくを 見て、もう 1回 やって みよう。', me(Object.assign({ h0, tgt }, NUM)), { n: 26, id: 'x26' + i, act: 'body', to: hit, se: 'bad' })];
  const K5 = [
    Q1[0],
    { n: 0, who: 'na', t: 'きみの 名前を 教えて ください。', sc: { v: 'name' }, act: 'name' },
    // 場面1：立つ
    { n: 1, who: 'sen', ex: 'こまった', t: '◯◯よ。小さい 明かりでは、きりが もどって くるのじゃ。', sc: { v: 'pics', k: 'back' }, se: 'fog', sd: 800 },
    { n: 2, who: 'sen', ex: 'おどろき', t: '体を 北へ 向けて 止まる者の 前で、石は 大きく 光るのじゃ！', sc: { v: 'pics', k: 'shade' }, se: 'lit', sd: 1500 },
    { n: 3, ms: MS('体で 北を 向く。', '立って やって みよう。'), sc: { v: 'pics', k: 'stand' }, act: 'btn', b: '立った', sen: 1 }, // ここで スマホの 向きの 許可を 聞く
    // 場面2：持ち方
    B('ふつう', 'スマホは おへその 前。おぼんのように 平らに 持つよ。', { v: 'hold', k: 'how' }, { n: 4, act: 'btn', b: '平らに 持った' }),
    B('ふつう', 'スマホの 頭は 前へ。画面は 上だよ。', { v: 'pics', k: 'top' }, { n: 5, act: 'btn', b: 'できた' }),
    B('こまった', 'かたむけると うまく いかないよ。ぼくも むかし やったんだ。', { v: 'hold', k: 'ng' }, { n: 6 }),
    B('にっこり', '体ごと ゆっくり 回るよ。ぼくの まねを して みて。', mo({ path: [[.8, 0], [4.8, 360]], steps: 1, nomark: 1 }), { n: 7, se: 'turn', sd: 800 }),
    turn(7, { lap: 1, nomark: 1, say: 'その場で 1回転' }),
    B('こまった', 'うでだけ 回すと うまく いかないよ。足を 動かして 回ろう。', { v: 'duo', figs: [{ N: 300, nomark: 1, arm: t => 75 * Math.sin(t * 1.6), cap: 'うでだけ 回す', x: '×' }, { N: 300, nomark: 1, path: [[.3, 0], [3.3, 360]], loop: 4, steps: 1, cap: '足ごと 回る', x: '○' }] }, { n: 8 }),
    // 場面3：北の目印
    B('ふつう', '北を さがそう。ゆっくり 回って みて。光が いちばん 強い 所で 止まろう。', mo({ path: [[.8, 225], [3.6, 374], [4.6, 360]], seek: 1, nomark: 1 }), { n: 9, se: 'turn', sd: 800 }),
    turn(9, { h0: 225, tgt: 0, tol: 15, dwell: 2, seek: 1, nomark: 1, say: '光が 強い 所で 止まる' }),
    B('にっこり', 'そこだね。今 ◯◯は 北を 向いているよ。', me({ h: 0, pillar: 1 }), { n: 10, se: 'lit' }),
    // リーダーのまちがい（作戦の決め方）「まっすぐ 歩けば 着く」→ 絵では 足あとが円をかいて もどる → 仙人「目印が 無いと まっすぐ 歩けん」
    L('にっこり', '北は 分かった。きりは こいが、まっすぐ 歩けば 石に つく。行こう。', me({ h: 0, pillar: 1 }), { n: 10 }),
    { n: 10, sc: { v: 'pics', k: 'loop' }, act: 'are', hit: 'a10', T: 7.5 },
    L('おどろき', '…この 木は、さっき 見た。', LOOP, { n: 10, to: 'c10' }),
    { n: 10, id: 'a10', who: 'me', ex: 'おどろき', t: 'あれ？ さっきの 場所に もどって いませんか？', sc: LOOP },
    SN('にっこり', 'よく 気づいたのう、◯◯。', LOOP, { n: 10, se: 'good' }),
    L('こまった', 'すまない。おれの 作戦が まちがって いた。', LOOP, { n: 10, id: 'c10' }),
    SN('ふつう', 'イヌイよ。人は 目印が 無いと、まっすぐ 歩けんのじゃ。', LOOP, { n: 10 }),
    SN('ふつう', '目かくしで 歩くと、人は 円を かく。学者が たしかめた 話じゃ。', LOOP, { n: 10 }),
    SN('こまった', 'わしも 昔、きりの 中を ひとばん 回ったのじゃ。', LOOP, { n: 10 }),
    L('ふつう', 'だから 目印が いる。アカネ、目印の 決め方を たのむ。', LOOP, { n: 10 }),
    B('ふつう', 'そのまま 顔を 上げて みて。まっすぐ 先に ある 物を 見よう。', { v: 'pics', k: 'look' }, { n: 11, act: 'btn', b: '見た' }),
    B('ふつう', 'まっすぐ 先の、動かない 物。それが 北の 目印だよ。', { v: 'pics', k: 'marks' }, { n: 12, act: 'rq', opts: ['木', 'たてもの', '時計', 'まど'], key: 'mk' }),
    B('ふつう', '◯◯、その 目印は どっちの 北の 目印かな？', me({ h: 0 }), { n: 12, id: 'q12b', act: 'quiz', opts: ['ア　はりの北（' + JI + '）', 'イ　星の北（' + SHIN + '）'], ok: 0, hit: 'o12c', miss: 'x12c' }),
    B('にっこり', 'そうだね。スマホも コンパスも、じしゃくの 力で 北を さがすんだ。', { v: 'pics', k: 'both' }, { n: 12, id: 'o12c', to: 'q12d', t2: 'ゆうべ 教わった ばかりだけどね。' }),
    B('ふつう', 'おしい。リーダーの 話を 思い出そう。はりの 北、' + JI + 'だよ。', Object.assign({ rb: 1, rt: 2, wedge: 1 }, E1), { n: 12, id: 'x12c', to: 'q12b' }), // 「二つの 北」の26番の絵
    L('ふつう', 'では ◯◯。きりの 中を まっすぐ 歩くには、何が いる？', { v: 'kq', lb: [['北の', '目印'], ['速い', '足']] }, { n: 12, id: 'q12d', act: 'quiz', opts: ['ア　北の 目印', 'イ　速い 足'], ok: 0, hit: 'o12d', miss: 'x12d' }),
    L('ふつう', 'おしい。いるのは、動かない 北の 目印だ。', LOOP, { n: 12, id: 'x12d', to: 'q12d' }),
    L('にっこり', 'そうだ。動かない 目印を 決めて、そこへ 歩く。', { v: 'pics', k: 'look' }, { n: 12, id: 'o12d', to: 's13' }),
    // 場面4：北は動かない
    B('ふつう', 'ぼくを 見ていてね。体ごと 右を 向くよ。', mo({ path: [[1, 0], [2.6, 90]], ghost: 0 }), { n: 13, id: 's13', se: 'turn', sd: 1000 }),
    B('にっこり', '◯◯も 体ごと 右へ 回ろう。わくが 前に 来るまでだよ。', me({ tgt: 90 }), { n: 14, act: 'body' }),
    B('ふつう', '顔を 上げて みて。北の 目印は 今 どこに あるかな？', me({ h: 90 }), { n: 15, act: 'quiz', key: 'p15', opts: ['自分の 前', '自分の 左'], ok: 1, hit: 16, miss: 16 }),
    { n: 16, f: () => B(pick.p15 === 1 ? 'にっこり' : 'ふつう', (pick.p15 === 1 ? 'そうだね。' : 'おしい。もう 1回 見よう。') + '北は 動かないよ。回ったのは ◯◯だね。', mo({ path: [[.6, 0], [1.8, 90], [2.6, 90], [3.8, 0], [4.4, 0], [5.6, 90]] }), { se: 'turn', sd: 600 }) },
    B('ふつう', '北の 目印へ もどろう。', me({ h0: 90, tgt: 0 }), { n: 17, act: 'body' }),
    // 班長のまちがい「門の 上に 置くと ぶれない」→ 絵では はりが 門へ引かれる → リーダー「それは 鉄だ」。版13で 8の後から 17の後へ動かした（北と目印が決まってから）。鉄の さく → 広場の 鉄の 門（持ち主の答え）
    B('にっこり', 'いい 事を 教えるよ。スマホは 広場の 門の 上に 置くと、ぶれずに 北が 分かるんだ。', RAIL, { n: 17, act: 'are', hit: 'a17' }),
    // 版36：言われたら ほめずに あわてる（2026-12-17 持ち主）。pick.s17＝きみが 先に 気づいた 印で、あやまりの 言葉を かえる
    { n: 17, f: () => (pick.s17 = 0, B('おどろき', '…あれ？ 北が 動いた。', RAIL1)) },
    B('こまった', 'え、え？ たしかに…', RAIL1, { n: 17, to: 'c17' }),
    { n: 17, id: 'a17', who: 'me', ex: 'おどろき', t: 'あれ？ 北の 向きが 変わったよ？', sc: RAIL1 },
    { n: 17, f: () => (pick.s17 = 1, B('おどろき', 'えっ!? …ほ、ほんとだ。 なんで？', RAIL1)) },
    B('こまった', 'ぼく、じしん まんまんで 言っちゃった…。', RAIL1, { n: 17 }),
    L('にっこり', 'ははは。◯◯の 言う とおりだ。門から はなして みよう。それは 鉄だ。', { v: 'pics', k: 'rail', off: 1, mark: 1 }, { n: 17, se: 'sur', to: 'r17' }),
    L('ふつう', 'アカネ、門から はなして みよう。それは 鉄だ。', { v: 'pics', k: 'rail', off: 1, mark: 1 }, { n: 17, id: 'c17', se: 'sur' }),
    L('ふつう', 'スマホの 中にも、じしゃくの 力を 感じる 部品が ある。', Object.assign({ chip: 1 }, RAIL1), { n: 17, id: 'r17', t2: '鉄や じしゃくが 近いと、そっちへ 引かれて くるうんだ。' }),
    L('ふつう', 'スマホケースの じしゃくで、赤いはりが 南を 指した 人も いる。本当の 話だ。', { v: 'pics', k: 'rail', obj: 'case', on: 1, mark: 1 }, { n: 17 }),
    { n: 17, f: () => B('こまった', 'ごめん、◯◯。鉄の 事を 知らずに 言い切ったよ。' + (pick.s17 ? '気づいて くれて ありがとう。' : '次は 先に たしかめるね。'), RAIL1) },
    L('こまった', 'おれも 車の 上に 地図と コンパスを 広げて、北を まちがえた。', { v: 'pics', k: 'rail', obj: 'car', on: 1, mark: 1 }, { n: 17 }),
    L('ふつう', 'では ◯◯。北を さがす 時、はなれた 方が いい 物は？', { v: 'kq', lb: [['鉄の', '門'], ['木の', 'えだ']] }, { n: 17, id: 'q17', act: 'quiz', opts: ['ア　鉄の 門', 'イ　木の えだ'], ok: 0, hit: 'o17', miss: 'x17' }),
    L('ふつう', 'おしい。はりを 引くのは 鉄と じしゃくだ。', RAIL1, { n: 17, id: 'x17', to: 'q17' }),
    L('にっこり', 'そうだ。鉄と じしゃくからは はなれよう。', { v: 'pics', k: 'rail', off: 1, mark: 1 }, { n: 17, id: 'o17', t2: 'アカネ、続きを たのむ。' }),
    // 場面5：東・南・西を体で向く（数字つき）
    B('ふつう', '画面の 数字を 見て みよう。北を 向いている 今は 0度だよ。', { v: 'duo', figs: [{ N: 320, zero: 1, ticks: 1, cap: 'お手本' }, { me: 1, zero: 1, ticks: 1, cap: 'きみ' }], num: 0 }, { n: 18, se: 'pop', sd: 600 }),
    B('にっこり', '体ごと 右へ。時計と 同じ 向きだよ。90度まで 回ろう。', me(Object.assign({ tgt: 90 }, NUM)), { n: 19, act: 'body' }),
    B('ふつう', '90度だね。今 向いている 方位は 何かな？', me(Object.assign({ h: 90 }, NUM)), { n: 20, id: 'q20', act: 'quiz', opts: ['東', '南', '西'], ok: 0, hit: 'o20', miss: 'x20' }),
    B('にっこり', 'そうだね。90度は 東だよ。', me(Object.assign({ h: 90, tl: [90, '東'] }, NUM)), { n: 20, id: 'o20', to: 's21', se: 'pop' }),
    B('ふつう', 'おしい。ぼくが 回るよ。数字を 見ていてね。', { v: 'dial', p: 'T3', demo: 90, nums: { 0: '0 北', 90: '90 東', 180: '180 南', 270: '270 西' }, num: 1, deg: 1 }, { n: 20, id: 'x20', to: 'q20', se: 'turn', sd: 800 }), // クエスト3の文字ばん
    B('ふつう', '左へ もどろう。数字は へるよ。', mo(Object.assign({ path: [[.8, 90], [2.6, 0]], ghost: 90, ticks: 1 }, NUM)), { n: 21, id: 's21', se: 'turn', sd: 800 }),
    turn(21, Object.assign({ h0: 90, tgt: 0, say: '左へ 回って 北へ' }, NUM)),
    B('にっこり', 'もう 1回、東を 向こう。', me(Object.assign({ tgt: 90, nofr: 1 }, NUM)), { n: 22, act: 'body' }),
    B('ふつう', '東から もっと 右へ。180度まで 回ろう。', me(Object.assign({ h0: 90, tgt: 180 }, NUM)), { n: 23, act: 'body' }),
    B('にっこり', '北の 目印が まうしろ。ここが 南だよ。', me(Object.assign({ h: 180, tl: [180, '南'] }, NUM)), { n: 23, act: 'btn', b: '見た' }),
    B('ふつう', '南から もっと 右へ。270度。そこが 西だよ。', me(Object.assign({ h0: 180, tgt: 270, tl: [270, '西'] }, NUM)), { n: 24, act: 'body' }),
    B('にっこり', '最後に 北へ。360度で 1周、また 0度だよ。', me(Object.assign({ h0: 270, tgt: 360, ringF: 1 }, NUM)), { n: 25, act: 'body' }),
    ...here('a', 'にっこり', 'こんどは ◯◯だけで やって みよう。東を 向いて、「ここだ」を おしてね。', 0, 90, { num: 1 }, 'q26b'),
    ...here('b', 'ふつう', '次は 270度だよ。', 90, 270, {}, 'q26c'),
    ...here('c', 'ふつう', '最後は 南だよ。', 270, 180, {}, 'q27'),
    // 場面6：北の石を大きくともす
    B('ふつう', 'おさらいだよ。北から 右へ 90度。そこは 何かな？', me({ h: 0, zero: 1 }), { n: 27, id: 'q27', act: 'quiz', opts: ['東', '西', '南'], ok: 0, hit: 's28', miss: 'r27' }),
    { n: 27, id: 'r27', sc: me(Object.assign({ h: 0, ring: 1 }, NUM)), act: 'auto', T: 3.5, to: 'q27' },   // 25番の絵をもう一度
    { n: 28, id: 's28', sc: { v: 'walk', d: 270, N0: 270, N1: 225, T: 3.5 }, act: 'auto', T: 3.9 },
    B('ふつう', '北の しるべ石だよ。体で 北を 向こう。向いたら「ここだ」を おしてね。', me({ h0: 135, tgt: 0, nofr: 1, nolab: 1 }), { n: 28, id: 'q28', act: 'body', here: 1, hit: 'o28', miss: 'x28' }),
    B('ふつう', 'おしい。北の 目印を 見て、もう 1回 やって みよう。', me({ h0: 135, tgt: 0, zero: 1 }), { n: 28, id: 'x28', act: 'body', to: 'o28', se: 'bad' }),
    { n: 28, id: 'o28', sc: { v: 'pic', k: 1 }, act: 'auto', T: 3.2, se: 'lit' },
    { n: 29, who: 'sen', ex: 'おどろき', t: 'おお…！ 明かりが 大きく なったのじゃ！', ms: ['ミッション クリア：', '北の 石が 大きく ともった！'], clear: 1, sc: { v: 'pics', k: 'big' } },
    B('にっこり', 'よく できたね。東・南・西の 石も、体で ともそう。', { v: 'pics', k: 'big' }, { n: 30, act: 'tale', b: 'クエストを 終える', skip: 'bdg' }),
    // 版44：仙人の 話（伊能忠敬。前の クエスト「北の ずれ」18番で 班長が 名前を 出して いる）。竹の かたなは 言い伝え（「と いう」と 言う）
    SN('ふつう', '200年 あまり 前、歩いて 日本の 地図を 作った、' + INO + 'を おぼえて おるか？', { v: 'ino', k: 'walk' }, { n: 30, ts: 'いのう ただたか', t2: '55さいで 始めて、17年も 続けたのじゃ。' }),
    SN('ふつう', '大事な 道具が、つえの 先の らしんじゃ。', { v: 'ino', k: 'staff' }, { n: 30, t2: 'つえが かたむいても、はりの 台は 平らな ままじゃ。' }),
    B('にっこり', 'スマホを 平らに 持つのと 同じだね！', { v: 'ino', k: 'same' }, { n: 30 }),
    SN('にっこり', 'いのうは、こしの かたなを 竹に かえて いたと いう。', { v: 'ino', k: 'ask' }, { n: 30, t2: 'さて ◯◯。なぜじゃと 思う？', act: 'quiz', key: 't6', opts: ['軽いから', 'はりが くるうから', 'お金が ないから'] }),
    TQ('t6', 1, ['ほっほっ、たしかに 軽い。じゃが 答えは「はりが くるうから」じゃ。', 'ほう、見事じゃ！ はりが くるうからじゃ。', 'ほっほっ、お金の 話では ないのう。答えは「はりが くるうから」じゃ。', '答えは「はりが くるうから」じゃ。'], '鉄の かたなは はりを 引く。竹なら 引かんのじゃ。', { v: 'ino', k: 'sword' }, { n: 30 }),
    B('おどろき', 'ぼくが 鉄の 門で やった しっぱい、昔の 人は もう 知って いたんだ…。', { v: 'ino', k: 'gate' }, { n: 30, te: 1, sb: 1, act: 'btn', b: 'クエストを 終える' }),
    { n: 30, id: 'bdg', sc: { v: 'badge', t1: '「体で 北を 向く」クリア！', t2: '体の 北の バッジ' }, act: 'fin', se: 'badge' },
  ];
  QUESTS.push(['クエスト「体で 北を 向く」', K5, 3]);

  // ---- 自分で確かめる：向きの計算、コマが30番までそろうか、行き先・絵・音・声の読み、枝のセリフ
  ok(nm(-90) === 270 && df(350, 0) === -10 && df(10, 360) === 10 && df(180, 0) === -180, '向きの差'); ok(kf([[1, 0], [3, 90]], 2) === 45 && kf([[1, 0], [3, 90]], 9) === 90, '向きのつなぎ');
  ok(K5[K5.length - 1].n === 30, '30番まで'); ok(typeof SN === 'function' && typeof L === 'function', 'リーダーと仙人のコマの部品（conte2.js）'); check(K5); yk({ t: FIX8 });
  K5.filter(s => s.f).forEach(s => [0, 1, 2].forEach(v => { pick = { p15: v }; const q = s.f(), t = (q.t || '').replace(/<[^>]+>/g, ''); yk(q); ok(t.length <= 48, '長い：' + t); ok(VIEW[q.sc.v], '絵が無い'); })); pick = {};
  K5.forEach(s => { const sc = (s.f ? s.f() : s).sc; ok(s.act !== 'body' || sc.lap || sc.tgt != null, '回る目当てが無い：' + s.n); ok(!s.here || s.hit && s.miss, '「ここだ」の行き先が無い'); });
  console.log('体で北を向くの検査 ok');
  go(0); // クエストをえらぶ画面を作り直す
})();
