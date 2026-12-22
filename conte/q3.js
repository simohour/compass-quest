// コンパスクエスト 第2版 動くコンテ：クエスト3「方位の 数字」（コンテ＝Obsidian「第2版_関門3_クエスト2・3のコンテ.md」）
// コマを動かす仕組みと絵の部品は conte.js のものを使う。ここは クエスト3だけの場所・絵・コマ。
// とびらや 道は、札の ボタンの ほかに 絵を おしても えらべる。文字ばんの まん中へ 歩く所（10・13番）は、絵の まん中を おしても 行ける（版18）。
(() => {
  const YEL = '#F8C830', RED = '#E24B4A', WH = { c: '#fcfcfc', z: 8 };

  // ---- 場所（N＝画面の上で北の向き。roads＝とびら／道の向き。tags＝札）
  Object.assign(PL, {
    T1: { N: 225, roads: [45, 135, 225, 315], tags: { 45: 'ア', 135: 'イ', 225: 'ウ', 315: 'エ' }, h: 0, seed: 11 }, // とびら1（90＝東＝左上）
    T2: { N: 90, roads: [0, 90, 180, 270], tags: { 180: 'ア', 270: 'イ', 0: 'ウ', 90: 'エ' }, h: 0, seed: 12 },      // とびら2（180＝南＝左）
    T3: { N: 180, roads: [0, 90, 180, 270], tags: { 270: 'ア', 0: 'イ', 90: 'ウ', 180: 'エ' }, h: 0, seed: 13 },     // とびら3（270＝西＝右）
    R1: { N: 45, roads: [45, 135, 225, 315], tags: { 225: 'ア', 315: 'イ', 45: 'ウ', 135: 'エ' }, h: 0, seed: 14 },  // しれん1（180度＝左下）
    R2: { N: 315, roads: [], tags: {}, h: 0, seed: 15 },                                                           // しれん2と、数字の札の広場
    R3: { N: 270, roads: [90, 180, 0, 270], tags: { 90: 'ア', 180: 'イ', 0: 'ウ' }, h: 90, seed: 16 },             // しれん3（90度＝上）
    R4: { N: 135, roads: [0, 135, 270, 180], tags: { 0: 'ア', 135: 'イ', 270: 'ウ' }, h: 0, seed: 17 },            // しれん4・5（0度＝右下）
    R6: { N: 135, roads: [45, 225, 315, 135], tags: { 45: 'ア', 225: 'イ', 315: 'ウ' }, h: 315, seed: 18 },        // しれん6（270度＝右上）
  });
  const at = (p, o) => (PL[p].N + o) % 360;                                                    // その場所で、北から o 度の向き
  const tg4 = p => Object.entries(PL[p].tags).sort((a, b) => a[1] < b[1] ? -1 : 1);            // 札の順に [向き, 札]
  const opt = p => tg4(p).map(q => q[1]), oki = (p, o) => tg4(p).findIndex(q => +q[0] === at(p, o));

  // ---- 「回す」ボタン：おしている間、班長が時計と同じ向きに回る。目当ての±10度で指をはなすと合う。行きすぎたら0からやり直し
  const SPD = 36; // 1秒に回る角度
  const spinA = sp => Z.snap != null ? Z.snap : Math.min(360, sp[0] + (Z.acc || 0) * SPD);
  const done = v => { Z.fin = 1; Z.snap = v; held = 0; se('good'); $('ctl').innerHTML = ''; later(next, 1400); };
  ACT.spin = () => {
    Z.acc = 0; const sp = S.sc.spin;
    const rel = () => { held = 0; if (Z.fin) return; const a = spinA(sp); if (Math.abs(a - sp[1]) <= 10) done(sp[1]); else if (a > sp[1]) { Z.acc = 0; Z.over = (performance.now() - t0) / 1000; se('bad'); } };
    const b = btn('回す ↻', e => { if (!e.detail) { Z.acc += .5; rel(); } }, ''); // キーボードでは1回おすごとに18度
    b.onpointerdown = () => { held = 1; se('turn'); }; b.onpointerup = b.onpointerleave = b.onpointercancel = rel; b.oncontextmenu = e => e.preventDefault(); $('ctl').append(b);
  };
  // 横1列の札からえらぶ。ok が無ければ どれでも次へ。当たり＝hit、外れ＝miss のコマへ
  ACT.mid = () => { Z.want = 1; $('ctl').append(btn(S.b, next)); }; // 文字ばんの まん中へ 歩く：絵の まん中を おす か ボタン
  ACT.rq = () => { row(...S.opts.map((o, k) => btn(o, () => {
    if (S.key) pick[S.key] = k; if (S.ok == null) return next();
    $('ctl').querySelectorAll('button').forEach(b => { b.disabled = true; }); later(() => go(idx(k === S.ok ? S.hit : S.miss)), 600);
  }, S.ok == null ? 'ok' : k === S.ok ? 'good' : 'bad'))); dkBtn(dunno); };

  Object.assign(VIEW, {
    // 文字ばんの広場を上から見た図。a＝班長が北から回った角度。右に 大きな数字・コンパスのアップ・時計
    dial(sc, Z, t) {
      const P = PL[sc.p], N = P.N, bx = 76, by = 88, R = 56, sp = sc.spin, cx = 196, man = sc.han !== 0 && sc.han !== 'e';
      const OPN = sc.open != null ? sc.open : sc.kp && pick.g2 ? 90 : null; // 版31：はじめの「90」を 当てたら、kp の コマでは とびらが 開いた まま
      let a = sc.a || 0;
      if (sp) {
        a = spinA(sp);
        if (!Z.fin && sp[2] && a >= sp[1]) done(sp[1]);                                   // 決まった数字で ひとりでに止まる
        else if (!Z.fin && a >= 360) { Z.acc = 0; Z.over = t; held = 0; se('bad'); }      // 1周してしまった
        if (Z.snap != null && Z.st == null) Z.st = t;
      }
      if (sc.demo != null) a = sc.demo * sm((t - .8) / (sc.demo / 70 + .3));              // 班長が0から回って見せる
      if (sc.ccw) a = 360 - 90 * sm((t - .8) / 2.5);                                      // 左回り：360から へっていく
      const tn = (N - sc.h + 540) % 360 - 180, h = sc.h == null ? N + a : sc.faceN ? sc.h + tn * sm((t - .3) / 1.2) : sc.h;
      const fl = sc.flip && t < 4.8 && t % 2.4 < 1.2 ? '360' : '0', dp = A => [bx + vx(A) * (R + 12), by + vy(A) * (R + 12)];
      const wedge = (a0, a1, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(bx, by); g.arc(bx, by, R - 1, rad(a0 - 90), rad(a1 - 90)); g.fill(); };
      g.fillStyle = '#243042'; g.fillRect(0, 0, W, H);
      g.save(); g.beginPath(); g.rect(0, 0, 152, 176); g.clip();
      g.fillStyle = '#C0DD97'; g.fillRect(0, 0, 152, 176); trees(bx, by, P.roads, P.seed, 112, R + 22);
      disc(bx, by, R + 4, '#B4B2A9'); disc(bx, by, R + 1, '#FAEEDA');
      if (sc.ccw) wedge(N + a, N + 360, 'rgba(55,138,221,.4)');
      else if (sc.flip) disc(bx, by, R - 1, 'rgba(239,159,39,' + .5 * (1 - sm(t / 2.5)) + ')');
      else if (a >= 360) disc(bx, by, R - 1, 'rgba(239,159,39,.5)');
      else if (a > 0 && sc.st == null) wedge(N, N + a, 'rgba(239,159,39,.5)');                             // 北から回った分の おうぎ形
      if (sc.axis) { g.strokeStyle = '#EF9F27'; g.lineWidth = 3; g.beginPath(); g.moveTo(bx - vx(N) * (R - 2), by - vy(N) * (R - 2)); g.lineTo(bx + vx(N) * (R - 2), by + vy(N) * (R - 2)); g.stroke(); }
      for (let d = 0; d < 360; d += 10) { const big = d % 90 === 0, r0 = R - (big ? 8 : 4), A = N + d; g.strokeStyle = '#412402'; g.lineWidth = big ? 2 : 1; g.beginPath(); g.moveTo(bx + vx(A) * r0, by + vy(A) * r0); g.lineTo(bx + vx(A) * R, by + vy(A) * R); g.stroke(); } // 目もり
      if (sc.tglow) { g.strokeStyle = 'rgba(248,200,48,' + (.5 + .4 * Math.sin(t * 5)) + ')'; g.lineWidth = 5; g.beginPath(); g.arc(bx, by, R - 3, 0, 7); g.stroke(); }
      if (sc.gold && Z.fin && pick[sc.gold] === 2) { g.strokeStyle = YEL; g.lineWidth = 3; g.beginPath(); g.arc(bx, by, R + 3 + Math.sin(t * 6), 0, 7); g.stroke(); } // 予想が当たっていた
      if (sc.doors) P.roads.forEach(A => { // とびら
        const p = dp(A), op = OPN != null && A === at(sc.p, OPN), sh = sc.shake === A && t < 1.4 ? Math.sin(t * 40) * 1.5 : 0;
        g.save(); g.translate(p[0] + sh, p[1]); g.rotate(rad(A)); if (op) glow(0, 0, 8 + Math.sin(t * 5), YEL, .8);
        g.fillStyle = '#412402'; g.fillRect(-12, -5, 24, 10); g.fillStyle = op ? YEL : '#854F0B'; g.fillRect(-11, -4, 22, 8); if (!op) { g.fillStyle = '#412402'; g.fillRect(-1, -4, 2, 8); } g.restore();
      });
      if (sc.st != null) [0, 1, 2, 3].forEach(i => { const p = dp(N + i * 90), on = i === sc.st; if (on) glow(p[0], p[1], 7 + Math.sin(t * 5), YEL, .9); spr(STONE, p[0] - 10, p[1] - 12, 2, i <= sc.st ? { r: i ? YEL : RED } : null); }); // 4つの石（光っているのが今の石）
      if (sc.stone) { disc(bx, by, 13, '#5F5E5A'); disc(bx, by, 11, '#B4B2A9'); }           // まん中の石
      const pa = N + 135, px = bx + vx(pa) * 40, py = by + vy(pa) * 40, HR = 12, cd = HR + 8, mx = bx + vx(h) * cd, my = by + vy(h) * cd;
      topv(px, py, pa + 180, 9, 'me'); if (sc.cmp) comp(px + vx(pa + 180) * 13, py + vy(pa + 180) * 13, 5, pa + 180, N, 0, { noStr: 1 }); // cmp＝きみが コンパスを 持つ                                                    // きみは、字の無い ななめの所から見ている
      if (S.act === 'mid' && S.sc === sc) { glow(bx, by, 7 + Math.sin(t * 4), YEL, .8); Z.hit = [bx, by, 18]; } // まん中を おすと 歩いて 行く（ボタンも ある）
      if (sc.han === 'e') topv(bx + vx(pa + 42) * 40, by + vy(pa + 42) * 40, pa + 222, 10, 'han');
      if (man) { topv(bx, by, h, HR, 'han', cd); comp(mx, my, 7, h, N, 0); }
      const far = R - cd - 8, L = sc.dot ? sm((t - 1.5) / 1) * far : 0; if (L > 0) dots(mx + vx(N) * 8, my + vy(N) * 8, N, L);
      if (sc.zero && L >= far) { glow(bx + vx(N) * R, by + vy(N) * R, 5, RED, 1); if (Z.got == null) Z.hit = [bx + vx(N) * R, by + vy(N) * R, 8]; }
      mist(0, 0, 152, 176, .3, t); g.restore();
      const nums = Object.assign({}, sc.nums, sc.zero && Z.got != null ? { 0: '0' } : null, Z.fin ? sc.fnum : null);
      Object.keys(nums).forEach(o => { // 地面の数字と方位の字。通る時と、止まった所は光る
        const A = N + +o, hi = sp && (Z.fin ? +o === sp[1] % 360 : Math.abs(a - o) < 12);
        const s = sc.flip && +o === 0 ? fl : nums[o], x = bx + vx(A) * (R - 11), y = by + vy(A) * (R - 11), st = +o === 0 ? { c: '#fcfcfc', bg: RED, z: 9 } : { bg: hi ? YEL : '#fcfcfc', z: 9 };
        if (Math.abs(vx(A)) > .9 && s.includes(' ')) s.split(' ').forEach((w, i) => lab(w, x, y - 6 + i * 12, st)); else lab(s, x, y, st); // 左右の字は2行に（札やコンパスに重なるため）
      });
      if (sc.tags) { tg4(sc.p).forEach(q => { const p = dp(+q[0]); lab(q[1], p[0], p[1], { bg: OPN != null && +q[0] === at(sc.p, OPN) ? YEL : '#fcfcfc', z: 11 }); }); Z.zones = tg4(sc.p).map(q => dp(+q[0]).concat(17)); }
      if (sc.stone) lab(sc.stone, bx, by, { z: 9 });
      if (sc.q) lab('？', px, py - 16, { z: 12, c: '#fcfcfc', bg: '#378ADD' });
      if (Z.over != null && t - Z.over < 1.8) lab('行きすぎた。0から もう一度', bx, 12, { bg: '#fcfcfc', z: 9 });
      lab('上から 見た 広場', bx, 188, { c: '#fcfcfc', z: 9 });
      if (sc.stone && sc.cmp) { spr(STONE, cx - 15, 14, 3); lab(sc.stone, cx, 31, { z: 10, bg: '#F1EFE8' }); lab('まん中の 石', cx, 56, WH); comp(cx, 108, 24, pa + 180, N, Math.sin(t * 3) * Math.exp(-t) * .5); lab('コンパスの アップ', cx, 156, WH); return; }
      if (sc.stone) { spr(STONE, cx - 25, 44, 5); lab(sc.stone, cx, 70, { z: 15, bg: '#F1EFE8' }); lab('まん中の 石', cx, 118, WH); return; }
      if (sc.num) { const v = Z.snap === 360 ? (t - Z.st < .6 ? 360 : 0) : sc.flip ? fl : sp || sc.demo != null || sc.ccw ? Math.floor(a / 10 + .001) * 10 : Math.round(a); lab(v + (sc.deg ? '度' : ''), cx, 20, { c: YEL, z: 22 }); } // 大きな数字
      if (man) {
        const z = sc.zoom ? sm(t / .7) : 1, w = sc.zoom ? Math.sin(t * 9) * Math.exp(-t * 1.6) * .9 : 0;
        if (sc.zoom) { g.strokeStyle = 'rgba(252,252,252,.7)'; g.lineWidth = 1; [-1, 1].forEach(s => { g.beginPath(); g.moveTo(mx, my); g.lineTo(cx, 76 + s * 24 * z); g.stroke(); }); }
        comp(cx, 76, 24 * z, h, N, w); lab('コンパスの アップ', cx, 111, WH);
      }
      if (sc.clock) { // 時計（はりが班長と同じ向きに回る）
        disc(cx, 146, 15, '#412402'); disc(cx, 146, 13, '#F1EFE8'); g.fillStyle = '#412402'; for (let i = 0; i < 12; i++) g.fillRect(Math.round(cx + vx(i * 30) * 10.5) - 1, Math.round(146 + vy(i * 30) * 10.5) - 1, 2, 2);
        g.strokeStyle = '#412402'; g.lineWidth = 2; g.lineCap = 'round'; g.beginPath(); g.moveTo(cx, 146); g.lineTo(cx + vx(a) * 9, 146 + vy(a) * 9); g.stroke(); lab('時計', cx, 169, WH);
      }
      if (sc.inset) { // 北を向いて右手をのばした班長（クエスト2の6番）
        topv(cx, 148, N, 8, 'han', 0, 'R', 1); glow(cx + vx(N) * 20, 148 + vy(N) * 20, 3, RED, 1);
        lab('北', cx + vx(N) * 31, 148 + vy(N) * 31, { c: '#fcfcfc', bg: RED, z: 8 }); lab('東', cx + vx(N + 90) * 33, 148 + vy(N + 90) * 33, { bg: YEL, z: 8 });
      }
    },
    // 森の地図：広場から光の道が1本のび、先に とびらの広場（1番）
    f3(sc, Z, t) {
      VIEW.forest({ k: 'four' }, Z, t); const a = 22, L = sm((t - .5) / 1.5) * 50, x = CX + vx(a) * 68, y = CY + vy(a) * 68;
      dots(CX + vx(a) * 13, CY + vy(a) * 13, a, L, YEL);
      if (L >= 50) { glow(x, y, 6 + Math.sin(t * 4), YEL, .8); disc(x, y, 8, '#FAEEDA'); g.fillStyle = '#412402'; g.fillRect(x - 6, y - 12, 12, 5); g.fillStyle = '#854F0B'; g.fillRect(x - 5, y - 11, 10, 3); }
    },
    // 丸を2つと4つに切る（21番の答え）
    cake(sc, Z, t) {
      g.fillStyle = '#243042'; g.fillRect(0, 0, W, H); const u = sm((t - .5) / 1.2) * 38;
      [[66, [0]], [174, [0, 90]]].forEach((q, i) => {
        disc(q[0], 96, 40, '#412402'); disc(q[0], 96, 38, '#FAEEDA'); g.strokeStyle = '#EF9F27'; g.lineWidth = 3;
        q[1].forEach(A => { g.beginPath(); g.moveTo(q[0] - vx(A) * u, 96 - vy(A) * u); g.lineTo(q[0] + vx(A) * u, 96 + vy(A) * u); g.stroke(); });
        if (u >= 38) (i ? [[18, -18], [18, 18], [-18, 18], [-18, -18]] : [[19, 0], [-19, 0]]).forEach(d => lab(i ? '90' : '180', q[0] + d[0], 96 + d[1], { z: 11 }));
        lab('360', q[0], 44, { c: YEL, z: 13 }); lab(i ? '4つに 分ける' : '半分に 分ける', q[0], 152, { c: '#fcfcfc', z: 9 });
      });
    },
    // こよみ：1年は 365日（班長の「360日」は言葉だけ。絵は本当の数）
    cal(sc, Z, t) {
      g.fillStyle = '#243042'; g.fillRect(0, 0, W, H); g.fillStyle = '#412402'; rr(g, 62, 30, 116, 126, 6); g.fill(); g.fillStyle = '#F1EFE8'; g.fillRect(66, 52, 108, 100); g.fillStyle = '#378ADD'; g.fillRect(66, 34, 108, 18); // 赤は はりと北だけに使うので、青
      lab('こよみ', CX, 43, { c: '#fcfcfc', z: 11 }); lab('1年', CX, 80, { z: 18 }); lab('365日', CX, 116, { z: 26 });
      if (sc.mark) { g.strokeStyle = YEL; g.lineWidth = 2; g.beginPath(); g.ellipse(CX, 116, 46 + Math.sin(t * 6), 20, 0, 0, 7); g.stroke(); }
    },
    // ---- 版37：360の わけの 場面の 絵（2026-12-18 持ち主「エピソードが 増えている 所に コンテを」）。話に 合わせて 絵を かえる
    // エジプトの こよみ：30日の 月が 12で 360日、おまけの 5日（add＝「後から 足した」を 光らせる）
    egy(sc, Z, t) {
      g.fillStyle = '#243042'; g.fillRect(0, 0, W, H); lab('大昔の エジプトの こよみ', CX, 14, { c: '#fcfcfc', z: 10 });
      for (let i = 0; i < 12; i++) {
        const u = sm((t - .2 - i * .12) / .25); if (u <= 0) continue; const x = 18 + (i % 6) * 35, y = 32 + Math.floor(i / 6) * 38;
        g.globalAlpha = u; g.fillStyle = '#412402'; g.fillRect(x, y, 31, 34); g.fillStyle = '#F1EFE8'; g.fillRect(x + 1, y + 8, 29, 25); g.fillStyle = '#378ADD'; g.fillRect(x + 1, y + 1, 29, 7); g.globalAlpha = 1;
        lab('30日', x + 15.5, y + 21, { z: 9 });
      }
      const v = sm((t - 1.8) / .5);
      if (v > 0) { g.globalAlpha = v; g.strokeStyle = '#fcfcfc'; g.lineWidth = 1; g.beginPath(); g.moveTo(18, 112); g.lineTo(18, 117); g.lineTo(226, 117); g.lineTo(226, 112); g.stroke(); g.globalAlpha = 1; lab('30日 × 12 ＝ 360日', CX, 128, { c: '#fcfcfc', z: 11 }); }
      const w = sm((t - 2.6) / .5), on = sc.add && t > 3.2;
      for (let i = 0; i < 5; i++) { if (w <= 0) break; const x = 66 + i * 23, y = 146; if (on) glow(x + 9, y + 9, 12, YEL, .35 + .25 * Math.sin(t * 5)); g.globalAlpha = w; g.fillStyle = '#412402'; g.fillRect(x, y, 19, 19); g.fillStyle = YEL; g.fillRect(x + 1, y + 1, 17, 17); g.globalAlpha = 1; lab('1', x + 9.5, y + 10, { z: 9 }); }
      if (w > 0) lab(on ? '後から 足す ＋5日' : 'おまけの 5日', CX, 182, { c: on ? '#412402' : '#fcfcfc', bg: on ? YEL : null, z: 10 });
    },
    // うるう年。k＝0：4年に 1度 2月29日／1：365日と 4分の1。4年で 1日／2：100年・400年の 決まり／3：3000年 あまりで 1日 ずれる
    leap(sc, Z, t) {
      g.fillStyle = '#243042'; g.fillRect(0, 0, W, H); const k = sc.k || 0, BL = '#378ADD';
      const cal1 = (x, y, top, big, hi, u) => { // 小さな こよみ
        g.globalAlpha = u; g.fillStyle = '#412402'; g.fillRect(x - 25, y - 34, 50, 68); g.fillStyle = '#F1EFE8'; g.fillRect(x - 24, y - 22, 48, 55); g.fillStyle = BL; g.fillRect(x - 24, y - 33, 48, 11); g.globalAlpha = 1;
        if (u >= 1) { lab(top, x, y - 27, { c: '#fcfcfc', z: 8 }); lab(big, x, y + 18, { z: 10 }); if (hi) { glow(x, y - 4, 13, YEL, .45 + .25 * Math.sin(t * 5)); lab('2月29日', x, y - 4, { bg: YEL, z: 9 }); } }
      };
      if (k === 0) {
        lab('うるう年', CX, 16, { c: YEL, z: 14 });
        ['1年め', '2年め', '3年め', '4年め'].forEach((s, i) => cal1(33 + i * 58, 92, s, i < 3 ? '365日' : '366日', i === 3 && t > 2.4, sm((t - .2 - i * .45) / .3)));
        if (t > 2.6) lab('4年に 1度、1日 ふえる', CX, 160, { c: '#fcfcfc', z: 11 });
      }
      if (k === 1) { // 4分の1 が 4つ あつまって 1日
        lab('本当の 1年 ＝ 365日と 4分の1', CX, 16, { c: '#fcfcfc', z: 11 }); const m = sm((t - 2.4) / 1.2);
        ['1年め', '2年め', '3年め', '4年め'].forEach((s, i) => {
          const u = sm((t - .3 - i * .4) / .3); if (u <= 0) return; const x = mix(33 + i * 58, CX, m), y = mix(84, 104, m);
          g.globalAlpha = u; g.fillStyle = i % 2 ? '#EF9F27' : YEL; g.beginPath(); g.moveTo(x, y); g.arc(x, y, 22, rad(i * 90 - 90), rad(i * 90)); g.fill(); g.globalAlpha = 1;
          if (m <= 0) lab(s, 33 + i * 58, 124, { c: '#fcfcfc', z: 9 });
        });
        if (m > 0) { g.globalAlpha = m; g.strokeStyle = '#fcfcfc'; g.lineWidth = 1; g.beginPath(); g.arc(CX, 104, 23, 0, 7); g.stroke(); g.globalAlpha = 1; }
        if (m >= 1) { lab('4年で 1日', CX, 146, { c: '#fcfcfc', z: 12 }); lab('2月29日', CX, 168, { bg: YEL, z: 11 }); }
      }
      if (k === 2) { // 決まり。○は 黄、×は 青（赤は はりと 北だけ）
        lab('うるう年の 決まり', CX, 16, { c: '#fcfcfc', z: 11 });
        [['4年に 1度', '1日 足す', '○', '2024年'], ['100年に 1度', '足さない', '×', '2100年'], ['400年に 1度', '足す', '○', '2000年']].forEach((q, i) => {
          const r0 = sc.r0 || 0, u = i >= (sc.r || 3) ? 0 : i < r0 ? 1 : sm((t - .3 - (i - r0) * 1.1) / .4); if (u <= 0) return; const y = 52 + i * 50;
          g.globalAlpha = u; g.fillStyle = '#F1EFE8'; rr(g, 12, y - 20, 216, 40, 6); g.fill(); g.globalAlpha = 1;
          lab(q[0], 62, y - 6, { z: 11 }); lab('れい：' + q[3], 62, y + 10, { z: 8 }); lab(q[1], 152, y, { z: 11 }); lab(q[2], 206, y, { z: 22, c: q[2] === '○' ? '#BA7517' : BL });
        });
      }
      if (k === 3) { // こよみ（青）と 本当の 1年（黄）が、3000年 あまりで 1日 ずれる
        lab('3000年 あまりで 1日 ずれる', CX, 16, { c: '#fcfcfc', z: 11 }); const u = sm((t - .4) / 2.4), x1 = mix(20, 220, u), d = 10 * u;
        g.fillStyle = YEL; g.fillRect(20, 70, x1 - 20, 10); g.fillStyle = BL; g.fillRect(20, 92, Math.max(0, x1 - 20 - d), 10);
        lab('本当の 1年', 48, 60, { c: '#fcfcfc', z: 8 }); lab('こよみ', 38, 112, { c: '#fcfcfc', z: 8 });
        [['今', 20], ['1000年', 87], ['2000年', 153], ['3000年', 220]].forEach(q => { g.fillStyle = '#9098a0'; g.fillRect(q[1], 122, 1, 6); lab(q[0], Math.min(214, Math.max(14, q[1])), 136, { c: '#9098a0', z: 8 }); });
        if (u >= 1) { g.strokeStyle = '#fcfcfc'; g.lineWidth = 1; g.beginPath(); g.moveTo(210, 104); g.lineTo(210, 110); g.moveTo(220, 104); g.lineTo(220, 110); g.stroke(); lab('1日', 206, 150, { bg: YEL, z: 10 });
          lab('だから 今も、こよみを 合わせて いる', CX, 176, { c: YEL, z: 10 }); }
      }
    },
    // 太陽は 星空の 中を 1日に ほぼ 1度 進み、1年で 1周
    sky(sc, Z, t) {
      g.fillStyle = '#10141c'; g.fillRect(0, 0, W, H); const cx = CX, cy = 106, R = 66;
      for (let i = 0; i < 36; i++) { const a = i * 10, b = .4 + .4 * hsh(i, 3); g.globalAlpha = b; disc(cx + vx(a) * R, cy + vy(a) * R, 1.2, '#fcfcfc'); g.globalAlpha = 1; }
      const p = Math.min(360, Math.max(0, (t - .6) * 45)); g.strokeStyle = 'rgba(248,200,48,.55)'; g.lineWidth = 3; g.beginPath(); g.arc(cx, cy, R, rad(-90), rad(p - 90)); g.stroke();
      glow(cx + vx(p) * R, cy + vy(p) * R, 7, YEL, 1); disc(cx, cy, 9, '#378ADD'); disc(cx - 2, cy - 2, 4, '#639922'); lab('地球', cx, cy + 18, { c: '#fcfcfc', z: 8 });
      lab(p < 360 ? Math.floor(p) + '日め' : '1年で 1周', cx, cy - 30, { c: YEL, z: 12 }); lab('太陽は 1日に ほぼ 1度', CX, 14, { c: '#fcfcfc', z: 10 });
    },
    // バビロニア：60が 6つで 360
    b60(sc, Z, t) {
      g.fillStyle = '#243042'; g.fillRect(0, 0, W, H); const cx = CX, cy = 104, R = 60;
      for (let i = 0; i < 6; i++) { const u = sm((t - .3 - i * .35) / .3); if (u <= 0) continue; g.globalAlpha = u; g.fillStyle = i % 2 ? '#EF9F27' : YEL; g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, R, rad(i * 60 - 90), rad(i * 60 - 30)); g.fill(); g.globalAlpha = 1; lab('60', cx + vx(i * 60 + 30) * 38, cy + vy(i * 60 + 30) * 38, { z: 13 }); }
      lab('バビロニア', CX, 14, { c: '#fcfcfc', z: 10 }); if (t > 2.6) lab('60が 6つで 360', CX, 184, { c: YEL, z: 13 });
    },
    // 時計の 60分・60秒
    c60(sc, Z, t) {
      g.fillStyle = '#243042'; g.fillRect(0, 0, W, H); const cx = CX, cy = 96, R = 56;
      disc(cx, cy, R + 3, '#412402'); disc(cx, cy, R, '#F1EFE8'); g.fillStyle = '#412402';
      for (let i = 0; i < 60; i++) { const a = i * 6, r0 = i % 5 ? R - 4 : R - 9; g.save(); g.translate(cx + vx(a) * (r0 + (R - r0) / 2), cy + vy(a) * (r0 + (R - r0) / 2)); g.rotate(rad(a)); g.fillRect(-.5, -(R - r0) / 2, i % 5 ? 1 : 2, R - r0); g.restore(); }
      g.strokeStyle = '#412402'; g.lineCap = 'round'; g.lineWidth = 3; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + vx(t * 12) * 40, cy + vy(t * 12) * 40); g.stroke();
      g.strokeStyle = '#378ADD'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + vx(t * 72) * 48, cy + vy(t * 72) * 48); g.stroke(); disc(cx, cy, 3, '#412402');
      lab('1時間 ＝ 60分', 64, 176, { c: '#fcfcfc', z: 10 }); lab('1分 ＝ 60秒', 176, 176, { c: '#fcfcfc', z: 10 });
    },
    // 360は 2・3・4・5・6で われる
    div(sc, Z, t) {
      g.fillStyle = '#243042'; g.fillRect(0, 0, W, H); lab('360は 分けやすい', CX, 13, { c: '#fcfcfc', z: 10 });
      [[2, 44, 58], [3, 120, 58], [4, 196, 58], [5, 82, 138], [6, 158, 138]].forEach((q, i) => {
        const [n, x, y] = q, u = sm((t - .3 - i * .45) / .3); disc(x, y, 25, '#412402'); disc(x, y, 24, '#FAEEDA'); if (u <= 0) return;
        g.strokeStyle = '#EF9F27'; g.lineWidth = 2; for (let j = 0; j < n; j++) { const a = j * 360 / n; g.beginPath(); g.moveTo(x, y); g.lineTo(x + vx(a) * 24 * u, y + vy(a) * 24 * u); g.stroke(); }
        if (u >= 1) lab(n + 'つ → ' + 360 / n, x, y + 36, { c: YEL, z: 10 });
      });
    },
    // 同じ 空：大昔（ピラミッド）と 今（3人）。k＝1：3人だけ、流れ星（いつか 見つけたら）
    sky2(sc, Z, t) {
      g.fillStyle = '#10141c'; g.fillRect(0, 0, W, H);
      for (let i = 0; i < 40; i++) { g.globalAlpha = .4 + .5 * Math.abs(Math.sin(t * (.6 + hsh(i, 5)) + i)); g.fillStyle = '#fcfcfc'; g.fillRect(Math.floor(hsh(i, 7) * W), Math.floor(hsh(i, 9) * 130), hsh(i, 2) > .8 ? 2 : 1, hsh(i, 2) > .8 ? 2 : 1); } g.globalAlpha = 1;
      g.fillStyle = '#1d2a1d'; g.fillRect(0, 168, W, 32);
      if (!sc.k) { g.fillStyle = '#7a6440'; g.beginPath(); g.moveTo(14, 168); g.lineTo(58, 120); g.lineTo(102, 168); g.fill(); lab('大昔', 58, 184, { c: '#fcfcfc', z: 9 }); lab('今', 176, 192, { c: '#fcfcfc', z: 9 }); }
      const x0 = sc.k ? 90 : 150; spr(SP.me[1], x0, 146, 2); spr(SP.han[1], x0 + 26, 146, 2); spr(SP.lead[1], x0 + 52, 146, 2);
      if (sc.k) { const u = ((t - .8) % 4) / 1.1; if (u > 0 && u < 1) { const x = mix(200, 110, u), y = mix(20, 66, u); g.strokeStyle = 'rgba(252,252,252,' + (1 - u) + ')'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 26, y - 13); g.stroke(); glow(x, y, 2, YEL, 1 - u * .5); } }
    },
    // 説の 一覧。k＝0：大きな ？だけ（わけは 分かって いない）
    setsu(sc, Z, t) {
      g.fillStyle = '#243042'; g.fillRect(0, 0, W, H); lab('360の わけ', CX, 14, { c: '#fcfcfc', z: 11 });
      if (sc.k !== 0) [['こよみ', '360日', 62, 56], ['太陽', '1日 1度', 178, 56], ['バビロニア', '60が 6つ', 62, 148], ['分けやすい', '2・3・4・5・6', 178, 148]].forEach((q, i) => {
        const u = sm((t - .2 - i * .3) / .3); if (u <= 0) return; g.globalAlpha = u; g.fillStyle = '#F1EFE8'; rr(g, q[2] - 52, q[3] - 26, 104, 52, 6); g.fill(); g.globalAlpha = 1;
        lab('説', q[2] - 38, q[3] - 14, { bg: '#378ADD', c: '#fcfcfc', z: 8 }); lab(q[0], q[2] + 6, q[3] - 10, { z: 10 }); lab(q[1], q[2], q[3] + 10, { z: 10 });
      });
      const s = sc.k === 0 ? 34 : 22; glow(CX, 102, s * .9, YEL, .3 + .15 * Math.sin(t * 3)); lab('？', CX, 102, { c: YEL, z: s * 1.6 });
    },
    // 飛行場：東（90度）へ とび立つ道には「09」と書いてある（道は上にも右にも向けない）
    rwy(sc, Z, t) {
      const a = 300, u = sm((t - 1) / 2.2);
      g.fillStyle = '#639922'; g.fillRect(0, 0, W, H);
      g.save(); g.translate(CX + 6, 112); g.rotate(rad(a)); g.fillStyle = '#5f646c'; g.fillRect(-20, -100, 40, 200); g.fillStyle = '#fcfcfc'; for (let y = -84; y < 40; y += 22) g.fillRect(-1, y, 3, 12); for (let i = -3; i <= 3; i++) g.fillRect(i * 5 - 1, 70, 3, 16);
      g.fillStyle = '#F1EFE8'; const py = 44 - u * 150; g.fillRect(-3, py - 14, 6, 28); g.fillRect(-16, py - 2, 32, 6); g.fillRect(-7, py + 10, 14, 4); g.restore(); // 飛行機
      lab('09', CX + 6 - vx(a) * 46, 112 - vy(a) * 46, { c: '#fcfcfc', bg: '#5f646c', z: 20 });
      comp(40, 44, 22, 0, a - 90, 0, { noStr: 1 }); lab('北', 40 + vx(a - 90) * 32, 44 + vy(a - 90) * 32, { c: '#fcfcfc', bg: RED, z: 9 });
      if (u > .3) lab('90度（東）へ', 150, 16, { bg: YEL, z: 10 });
      lab('飛行場', 204, 188, WH);
      if (sc.k === 'both' && t > 1.6) { lab('27', CX + 6 + vx(a) * 58, 112 + vy(a) * 58, { c: '#fcfcfc', bg: '#5f646c', z: 20 }); lab('反対から とぶと 27（270度）', 82, 188, { bg: '#fcfcfc', z: 9 }); } // 版37：同じ 道の 反対の はし
      if (sc.k === 'wind') { // 版37：風見の ふくろ。風は 東から。飛行機は 風に 向かって とぶ
        const x = 196, y = 132, b = a + 180 + Math.sin(t * 3) * 6; g.fillStyle = '#412402'; g.fillRect(x - 1, y - 30, 2, 30);
        for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? '#fcfcfc' : '#EF9F27'; const d0 = 2 + i * 6, w0 = 5 - i; g.beginPath(); g.moveTo(x + vx(b) * d0 - vy(b) * w0, y - 30 + vy(b) * d0 + vx(b) * w0); g.lineTo(x + vx(b) * (d0 + 6) - vy(b) * (w0 - 1), y - 30 + vy(b) * (d0 + 6) + vx(b) * (w0 - 1)); g.lineTo(x + vx(b) * (d0 + 6) + vy(b) * (w0 - 1), y - 30 + vy(b) * (d0 + 6) - vx(b) * (w0 - 1)); g.lineTo(x + vx(b) * d0 + vy(b) * w0, y - 30 + vy(b) * d0 - vx(b) * w0); g.fill(); }
        for (let i = 0; i < 3; i++) { const k = (t * .8 + i / 3) % 1, sx = 186 + vx(a) * 60 - vx(a) * 110 * k + i * 6, sy = 60 + i * 26 + vy(a) * 60 - vy(a) * 110 * k; g.strokeStyle = 'rgba(252,252,252,.7)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx - vx(a) * 12, sy - vy(a) * 12); g.stroke(); }
        lab('風は 東から', 196, 150, { bg: '#fcfcfc', z: 9 }); lab('風に 向かって とぶ', 70, 188, { bg: '#fcfcfc', z: 9 });
      }
    },
    // 版37：飛行場の 数字の 読み方（2026-12-18 持ち主「事前にそういう言い方だと教えた方が驚かないで済む」）。k＝0：0〜9 の 読み／1：「09」を 1字ずつ
    airno(sc, Z, t) {
      g.fillStyle = '#243042'; g.fillRect(0, 0, W, H); const A = ['ゼロ', 'ワン', 'ツー', 'スリー', 'フォー', 'ファイブ', 'シックス', 'セブン', 'エイト', 'ナイン'];
      if (!sc.k) {
        lab('飛行場の 数字の 読み方', CX, 16, { c: '#fcfcfc', z: 11 });
        A.forEach((s, i) => { const u = sm((t - .2 - i * .15) / .25); if (u <= 0) return; const x = 25 + (i % 5) * 47.5, y = 72 + Math.floor(i / 5) * 72; g.globalAlpha = u; g.fillStyle = '#F1EFE8'; rr(g, x - 20, y - 30, 40, 60, 5); g.fill(); g.globalAlpha = 1;
          lab(String(i), x, y - 8, { z: 22 }); lab(s, x, y + 18, { bg: YEL, z: s.length > 3 ? 8 : 9 }); });
        lab('1字ずつ、英語で 読む', CX, 186, { c: YEL, z: 11 });
      } else {
        lab('飛行機の 世界の 読み方', CX, 16, { c: '#fcfcfc', z: 11 }); const u = sm((t - .4) / .4), v = sm((t - 1.2) / .4);
        g.fillStyle = '#5f646c'; rr(g, 50, 34, 140, 66, 6); g.fill(); lab('0', 92, 66, { c: '#fcfcfc', z: 40 }); lab('9', 148, 66, { c: '#fcfcfc', z: 40 });
        if (u > 0) { g.globalAlpha = u; lab('ゼロ', 92, 114, { bg: YEL, z: 13 }); g.globalAlpha = 1; } if (v > 0) { g.globalAlpha = v; lab('ナイン', 148, 114, { bg: YEL, z: 13 }); g.globalAlpha = 1; }
        if (t > 2) { lab('27 → ツーセブン', CX, 146, { c: '#fcfcfc', z: 12 }); lab('34 → スリーフォー', CX, 168, { c: '#fcfcfc', z: 12 }); }
        for (let i = 0; i < 3; i++) { const r = 6 + ((t * 14 + i * 7) % 21); g.strokeStyle = 'rgba(248,200,48,' + (1 - r / 27) + ')'; g.lineWidth = 1.5; g.beginPath(); g.arc(214, 186, r, rad(-60), rad(-30) + 0); g.stroke(); } lab('無線', 222, 168, { c: '#fcfcfc', z: 8 });
      }
    },
    // 版37：度を 使う 所。k＝0：船と 飛行機（進む 向きを 度で 言う）／1：山で 地図と コンパス
    uses(sc, Z, t) {
      const dial = (x, y, d, s) => { disc(x, y, 15, '#412402'); disc(x, y, 13, '#F1EFE8'); g.fillStyle = '#412402'; for (let i = 0; i < 4; i++) g.fillRect(Math.round(x + vx(i * 90) * 10) - 1, Math.round(y + vy(i * 90) * 10) - 1, 2, 2);
        g.strokeStyle = '#BA7517'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + vx(d) * 11, y + vy(d) * 11); g.stroke(); lab('北', x, y - 21, { c: '#fcfcfc', bg: RED, z: 8 }); lab(s, x, y + 23, { bg: YEL, z: 9 }); };
      if (!sc.k) {
        g.fillStyle = '#85B7EB'; g.fillRect(0, 0, W, H); g.fillStyle = '#378ADD'; g.fillRect(0, 120, CX, 80); g.fillStyle = '#fcfcfc'; g.fillRect(CX, 0, 2, H);
        const sx = 30 + (t * 8) % 40, sy = 150 - (t * 8) % 40; g.fillStyle = '#633806'; g.beginPath(); g.moveTo(sx - 16, sy); g.lineTo(sx + 16, sy); g.lineTo(sx + 11, sy + 8); g.lineTo(sx - 11, sy + 8); g.fill(); g.fillStyle = '#F1EFE8'; g.fillRect(sx - 1, sy - 18, 2, 18); g.beginPath(); g.moveTo(sx + 1, sy - 17); g.lineTo(sx + 12, sy - 3); g.lineTo(sx + 1, sy - 3); g.fill();
        dots(sx + 14, sy - 6, 45, 30, '#fcfcfc'); dial(80, 50, 45, '45度'); lab('船', 30, 108, { bg: '#fcfcfc', z: 10 });
        const px = 150 + ((t * 14) % 70), py = 150; g.fillStyle = '#F1EFE8'; g.fillRect(px - 14, py - 3, 28, 6); g.fillRect(px - 4, py - 14, 6, 28); g.fillRect(px - 13, py - 8, 3, 16); // 東へ とぶ 飛行機（右が 東の 向き）
        dial(196, 50, 90, '90度'); lab('飛行機', 150, 108, { bg: '#fcfcfc', z: 10 }); lab('進む 向きを 度で 言う', CX, 188, { bg: '#fcfcfc', z: 10 });
      } else {
        g.fillStyle = '#85B7EB'; g.fillRect(0, 0, W, H); g.fillStyle = '#5F5E5A'; g.beginPath(); g.moveTo(110, 170); g.lineTo(178, 40); g.lineTo(246, 170); g.fill(); g.fillStyle = '#fcfcfc'; g.beginPath(); g.moveTo(166, 63); g.lineTo(178, 40); g.lineTo(190, 63); g.fill();
        g.fillStyle = '#639922'; g.fillRect(0, 160, W, 40); const u = sm((t - .6) / 1.4); dots(52, 160, 50, u * 150, '#EF9F27');
        who('me', 46, 186, 0, t); g.fillStyle = '#FAEEDA'; g.fillRect(14, 120, 30, 22); g.fillStyle = '#412402'; g.fillRect(14, 120, 30, 2); g.fillStyle = '#97C459'; g.fillRect(17, 125, 10, 6); g.fillStyle = '#888780'; g.beginPath(); g.moveTo(30, 138); g.lineTo(36, 126); g.lineTo(42, 138); g.fill(); g.fillStyle = '#85B7EB'; g.fillRect(16, 134, 12, 2); lab('地図', 29, 112, { bg: '#fcfcfc', z: 8 });
        dial(84, 120, 50, '50度'); lab('山で 地図と コンパス', CX, 16, { bg: '#fcfcfc', z: 10 });
      }
    },
    // とびらが6まい ならぶ道（22番）
    // 版37：しれんの 道（2026-12-18 持ち主「分かりづらい」）。道の 上に とびらが 6まい。とびらの 札は 聞かれる 事（数字か 方位）。おくに 4つの 石
    gates(sc, Z, t) {
      g.fillStyle = '#C0DD97'; g.fillRect(0, 0, W, H); [[144, 150], [144, 98], [20, 112], [226, 128], [22, 60], [224, 30]].forEach(q => tree(q[0], q[1]));
      const P = [[36, 186], [92, 170], [196, 170], [196, 120], [92, 120], [92, 70], [196, 70], [144, 16]], SG = ['180度', '西', '90度', '0度', '南', '270度'];
      g.strokeStyle = '#FAEEDA'; g.lineWidth = 14; g.lineCap = g.lineJoin = 'round'; g.beginPath(); P.forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](q[0], q[1] - 6)); g.stroke(); // すごろくの ような 道
      [-12, -4, 4, 12].forEach((d, i) => { const x = 144 + d, y = 12; glow(x, y, 4, '#F8C830', .5 + .3 * Math.sin(t * 3 + i)); g.fillStyle = '#888780'; g.fillRect(x - 3, y - 4, 6, 8); }); lab('4つの 石', 84, 12, { bg: '#fcfcfc', z: 9 });
      for (let i = 0; i < 6; i++) {
        const [x, y] = P[i + 1], hw = 15, h = 26, u = sm((t - .3 - i * .25) / .3); if (u <= 0) continue; g.globalAlpha = u;
        g.fillStyle = '#5F5E5A'; g.fillRect(x - hw - 4, y - h, 4, h); g.fillRect(x + hw, y - h, 4, h); g.fillRect(x - hw - 5, y - h - 4, 2 * hw + 10, 4); // 石の わく
        g.fillStyle = '#854F0B'; g.fillRect(x - hw, y - h, 2 * hw, h); g.fillStyle = '#633806'; g.fillRect(x - 1, y - h, 2, h); disc(x - 4, y - h / 2, 1.5, '#F8C830'); disc(x + 4, y - h / 2, 1.5, '#F8C830'); g.globalAlpha = 1; // 2まい とびら
        lab(SG[i], x, y - h - 11, { bg: YEL, z: 11 }); lab(String(i + 1), x - hw - 13, y - 10, { bg: '#fcfcfc', z: 10 });
      }
      who('me', 24, 196, 1, t); who('han', 48, 196, 1, t); mist(0, 0, W, H, .25, t);
      lab('とびら 6まい', 196, 190, { bg: '#fcfcfc', z: 10 });
    },
    // ---- 版37：仙人の 昔話の 絵（k で 話を えらぶ）。赤は 北と じしゃくの 力の 線だけ
    tl3(sc, Z, t) {
      const k = sc.k, NL = { c: '#fcfcfc', bg: RED, z: 10 }, T = (s, y) => lab(s, CX, y || 14, { c: '#fcfcfc', z: 10 });
      const sea = (y, c) => { g.fillStyle = c || '#185FA5'; g.fillRect(0, y, W, H - y); for (let i = 0; i < 8; i++) { g.fillStyle = '#378ADD'; g.fillRect((i * 37 + t * 6) % W, y + 8 + i % 4 * 12, 14, 2); } };
      const sky = (n, h) => { for (let i = 0; i < n; i++) { g.globalAlpha = .4 + .5 * Math.abs(Math.sin(t * (.6 + hsh(i, 5)) + i)); g.fillStyle = '#fcfcfc'; g.fillRect(Math.floor(hsh(i, 7) * W), Math.floor(hsh(i, 9) * h), 1, 1); } g.globalAlpha = 1; };
      const bird = (x, y, s, c) => { const u = Math.sin(t * 9 + x) > 0 ? 4 * s : s; g.strokeStyle = c || '#fcfcfc'; g.lineWidth = 2; g.beginPath(); g.moveTo(x - 7 * s, y - u); g.lineTo(x, y); g.lineTo(x - 7 * s, y + u + 2 * s); g.stroke(); };
      const boat = (x, y, s) => { g.fillStyle = '#633806'; g.beginPath(); g.moveTo(x - 30 * s, y); g.lineTo(x + 30 * s, y); g.lineTo(x + 22 * s, y + 10 * s); g.lineTo(x - 22 * s, y + 10 * s); g.fill(); g.fillRect(x - 1, y - 34 * s, 2, 34 * s); g.fillStyle = '#F1EFE8'; g.beginPath(); g.moveTo(x + 2, y - 32 * s); g.lineTo(x + 22 * s, y - 4 * s); g.lineTo(x + 2, y - 4 * s); g.fill(); };
      const Q = (x, y, z) => { glow(x, y, z * .55, YEL, .3 + .15 * Math.sin(t * 3)); lab('？', x, y, { c: YEL, z }); };
      const two = !!(S && S.t2 && !Z.p2 && !Z.q), t2 = two ? t - (Z.t2s == null ? (Z.t2s = t) : Z.t2s) : 0; // two＝2まいめの セリフを 見せて いる 時（絵を かえる）。t2＝その 時からの 秒
      const vik = (x, y) => { g.fillStyle = '#633806'; g.beginPath(); g.moveTo(x - 50, y - 14); g.quadraticCurveTo(x - 46, y + 8, x - 30, y + 10); g.lineTo(x + 30, y + 10); g.quadraticCurveTo(x + 46, y + 8, x + 50, y - 14); g.lineTo(x + 40, y); g.lineTo(x - 40, y); g.fill(); // バイキングの 船（へさきが 丸く 上がる）
        g.strokeStyle = '#633806'; g.lineWidth = 3; g.beginPath(); g.arc(x - 52, y - 18, 5, rad(90), rad(400)); g.stroke(); for (let i = 0; i < 6; i++) disc(x - 30 + i * 12, y + 2, 4, i % 2 ? YEL : '#B4B2A9');
        g.fillRect(x - 1, y - 52, 3, 52); for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? '#F1EFE8' : '#378ADD'; g.fillRect(x - 22 + i * 11, y - 48, 11, 34); } };
      const man = (x, y, up) => { g.fillStyle = '#412402'; g.fillRect(x - 4, y - 18, 8, 18); disc(x, y - 23, 5, '#E8B98A'); if (up) { g.save(); g.translate(x + 3, y - 16); g.rotate(-.5); g.fillRect(0, -2, 14, 4); g.restore(); } }; // 船の 上の 人（up＝うでを 上げる）
      g.fillStyle = '#10141c'; g.fillRect(0, 0, W, H);
      if (k === 'deg' && sc.star && !two) { sky(40, 160); g.fillStyle = '#1d2a1d'; g.fillRect(0, 160, W, 40); // 星の 学者が 星を 見て、場所を 度と 分で 書く
        g.fillStyle = '#5B4A8A'; g.beginPath(); g.moveTo(40, 160); g.lineTo(52, 124); g.lineTo(64, 160); g.fill(); disc(52, 118, 7, '#E8B98A'); g.fillStyle = '#5B4A8A'; g.fillRect(45, 108, 14, 5); g.fillStyle = '#E9D9B0'; g.fillRect(62, 132, 18, 14); // 学者と 書き物
        star5(150, 52, 9, 1); g.strokeStyle = 'rgba(248,200,48,.5)'; g.setLineDash([3, 3]); g.beginPath(); g.moveTo(56, 114); g.lineTo(144, 58); g.stroke(); g.setLineDash([]);
        if (t > .8) lab('25度 40分', 170, 84, { bg: YEL, z: 13 }); lab('星の 場所を 書く', 170, 104, { c: '#fcfcfc', z: 9 }); T('1900年ほど 前の 星の 学者'); }
      else if (k === 'deg' && sc.star) { g.fillStyle = '#243042'; g.fillRect(0, 0, W, H); // 年の 線：星の 学者（度を 60ずつ）→ もっと 後に 時計
        const u = sm(t2 / 1.2); g.strokeStyle = '#fcfcfc'; g.lineWidth = 3; g.beginPath(); g.moveTo(24, 110); g.lineTo(24 + 192 * u, 110); g.stroke(); g.fillStyle = '#fcfcfc'; g.beginPath(); g.moveTo(222, 110); g.lineTo(212, 104); g.lineTo(212, 116); if (u >= 1) g.fill();
        star5(52, 80, 12, 1); lab('星の 学者', 52, 132, { bg: '#fcfcfc', z: 9 }); lab('度を 60ずつ', 52, 150, { c: YEL, z: 9 });
        if (u >= 1) { disc(186, 76, 18, '#F1EFE8'); g.strokeStyle = '#412402'; g.lineWidth = 2; g.beginPath(); g.arc(186, 76, 18, 0, 7); g.moveTo(186, 76); g.lineTo(186, 64); g.moveTo(186, 76); g.lineTo(196, 80); g.stroke(); lab('時計', 186, 132, { bg: '#fcfcfc', z: 9 }); lab('60分・60秒', 186, 150, { c: YEL, z: 9 }); }
        lab('昔', 24, 92, { c: '#B4B2A9', z: 9 }); lab('後', 216, 92, { c: '#B4B2A9', z: 9 }); T('どっちが 先？'); }
      else if (k === 'deg' && !two) { // 時計の 1分・1秒 は、もとは 方位の 1度を 分ける もの（時計 ← 方位の 円）
        g.fillStyle = '#243042'; g.fillRect(0, 0, W, H); const P = [[58, 96, '時計の 1分・1秒'], [182, 96, '方位の 1度']];
        disc(58, 96, 44, '#F1EFE8'); g.strokeStyle = '#412402'; g.lineWidth = 3; g.beginPath(); g.arc(58, 96, 44, 0, 7); g.stroke();
        for (let i = 0; i < 60; i++) { const a = i * 6, r0 = i % 5 ? 40 : 36; g.lineWidth = i % 5 ? 1 : 2; g.beginPath(); g.moveTo(58 + vx(a) * r0, 96 + vy(a) * r0); g.lineTo(58 + vx(a) * 43, 96 + vy(a) * 43); g.stroke(); }
        const sa = Math.floor(t) * 6; g.strokeStyle = '#412402'; g.lineWidth = 3; g.beginPath(); g.moveTo(58, 96); g.lineTo(58 + vx(60) * 24, 96 + vy(60) * 24); g.stroke(); g.strokeStyle = '#378ADD'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(58, 96); g.lineTo(58 + vx(sa) * 38, 96 + vy(sa) * 38); g.stroke(); disc(58, 96, 3, '#412402');
        g.strokeStyle = '#fcfcfc'; g.lineWidth = 2; g.beginPath(); g.arc(182, 96, 44, 0, 7); g.stroke(); for (let d = 0; d < 360; d += 10) { g.lineWidth = d % 90 ? 1 : 2; g.beginPath(); g.moveTo(182 + vx(d) * (d % 90 ? 40 : 36), 96 + vy(d) * (d % 90 ? 40 : 36)); g.lineTo(182 + vx(d) * 44, 96 + vy(d) * 44); g.stroke(); }
        g.fillStyle = YEL; g.beginPath(); g.moveTo(182, 96); g.arc(182, 96, 44, rad(-90 + 40), rad(-90 + 48)); g.fill(); lab('1度', 182 + vx(44) * 56, 96 + vy(44) * 56, { c: YEL, z: 10 });
        const u = sm((t - 1) / 1); if (u > 0) { g.globalAlpha = u; g.fillStyle = YEL; g.beginPath(); g.moveTo(108, 96); g.lineTo(132, 86); g.lineTo(132, 106); g.fill(); g.globalAlpha = 1; lab('もとは こっち', CX + 4, 130, { c: YEL, z: 9 }); }
        P.forEach(q => lab(q[2], q[0], 160, { bg: '#fcfcfc', z: 9 })); T('「分」と「秒」の ふるさと');
      }
      else if (k === 'deg') { // 1度 → 60分 → 60秒（虫めがねで 大きく する）。star＝星の 場所の 書き方
        g.fillStyle = '#243042'; g.fillRect(0, 0, W, H); const cx = 52, cy = 104, R = 40;
        g.strokeStyle = '#fcfcfc'; g.lineWidth = 2; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.stroke();
        for (let d = 0; d < 360; d += 10) { g.lineWidth = d % 90 ? 1 : 2; g.beginPath(); g.moveTo(cx + vx(d) * (R - (d % 90 ? 4 : 8)), cy + vy(d) * (R - (d % 90 ? 4 : 8))); g.lineTo(cx + vx(d) * R, cy + vy(d) * R); g.stroke(); }
        g.fillStyle = YEL; g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, R, rad(-90 + 30), rad(-90 + 38)); g.fill(); lab('1度', cx + 30, cy - 44, { c: YEL, z: 9 });
        const bar = (y, a, l1, l2, d) => { const u = sm((t - d) / 1.2); if (u <= 0) return; g.fillStyle = '#F1EFE8'; g.fillRect(112, y, 116, 16); g.fillStyle = '#412402'; for (let i = 0; i <= 60 * u; i++) g.fillRect(112 + i * 116 / 60 | 0, y + (i % 10 ? 9 : 4), 1, i % 10 ? 7 : 12); lab(l1, 170, y - 9, { c: a, z: 10 }); if (u >= 1) lab(l2, 170, y + 26, { c: '#fcfcfc', z: 10 }); };
        g.strokeStyle = 'rgba(248,200,48,.5)'; g.lineWidth = 1; g.beginPath(); g.moveTo(cx + 26, cy - 34); g.lineTo(112, 52); g.moveTo(cx + 30, cy - 30); g.lineTo(112, 68); g.stroke();
        bar(52, YEL, '1度', '60に 分けて 1つが 1分', .4); bar(128, '#fcfcfc', '1分', '60に 分けて 1つが 1秒', 2);
        T('度を 細かく 分ける');
      }
      if (k === 'q60') { g.fillStyle = '#243042'; g.fillRect(0, 0, W, H); g.fillStyle = '#1d2738'; g.fillRect(124, 24, 112, 150); // 今は 10ずつ（指 10本）、昔は 60ずつ。なぜ？
        for (let i = 0; i < 10; i++) { const x = 14 + i * 10 + (i > 4 ? 6 : 0), on = i < Math.floor(t * 4); g.fillStyle = on ? YEL : '#E8B98A'; rr(g, x, 70 - (i % 5 === 2 || i % 5 === 7 ? 6 : 0), 8, 34, 4); g.fill(); }
        lab('今は 10ずつ', 60, 40, { c: '#fcfcfc', z: 11 }); lab('10・20・30…', 60, 128, { c: YEL, z: 10 });
        lab('昔は 60ずつ', 180, 40, { c: '#fcfcfc', z: 11 }); lab('60', 180, 86, { c: '#fcfcfc', z: 34 }); Q(180, 140, 30); T('なぜ 60？'); }
      if (k === 'hand') { // 親指で 指の ふし 12 を 数え、もう かた方の 指 5本で 何回めかを おぼえる → 12 × 5 ＝ 60（説の 1つ）
        g.fillStyle = '#243042'; g.fillRect(0, 0, W, H); const SK = '#E8B98A', DK = '#A8774E', n = sc.fin ? 12 : Math.min(12, Math.floor((t - .4) * 3)), m = sc.fin ? 5 : Math.max(0, Math.min(5, Math.floor((t - 4.6) * 1.6) + 1));
        g.fillStyle = SK; rr(g, 22, 120, 84, 52, 10); g.fill(); rr(g, 96, 118, 14, 34, 7); g.fill(); // 手のひらと 親指
        for (let f = 0; f < 4; f++) for (let j = 0; j < 3; j++) { const x = 26 + f * 20, y = 108 - j * 22, i = f * 3 + j; g.fillStyle = i < n ? YEL : SK; rr(g, x, y - 20, 16, 20, 4); g.fill(); g.strokeStyle = DK; g.lineWidth = 1; g.stroke(); if (i < n) lab(String(i + 1), x + 8, y - 10, { z: 8 }); }
        for (let f = 0; f < 5; f++) { const x = 138 + f * 18, y = f === 4 ? 130 : 108 - (f === 2 ? 8 : f % 2 ? 4 : 0); g.fillStyle = f < m ? YEL : SK; rr(g, x, y - 40, 14, 44, 6); g.fill(); g.strokeStyle = DK; g.stroke(); if (f < m) lab(String((f + 1) * 12), x + 7, y - 30, { z: 7 }); }
        g.fillStyle = SK; rr(g, 134, 112, 90, 60, 10); g.fill();
        lab(n + (n >= 12 ? '' : ''), 64, 184, { c: YEL, z: 12 }); lab(m ? '12 × ' + m + ' ＝ ' + 12 * m : '12 ×', 180, 184, { c: YEL, z: 12 });
        T('指で 数える'); lab('説の 1つ', 208, 30, { bg: '#378ADD', c: '#fcfcfc', z: 8 });
      }
      if (k === 'rose' && sc.fl && (two || sc.q)) { // 花の 印の もとの 説 2つ：「T」が 花に なった？／王の 家の 印？
        g.fillStyle = '#243042'; g.fillRect(0, 0, W, H); g.fillStyle = '#1d2738'; g.fillRect(8, 30, 108, 136); g.fillRect(124, 30, 108, 136);
        const lily = (x, y, s, c) => { g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = c; g.strokeStyle = '#633806'; g.lineWidth = 1 / s; g.beginPath(); g.ellipse(0, -10, 5, 13, 0, 0, 7); g.fill(); g.stroke(); [-1, 1].forEach(sd => { g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(sd * 16, -4, sd * 13, -16); g.quadraticCurveTo(sd * 8, -6, 0, 0); g.fill(); g.stroke(); }); g.fillRect(-7, 1, 14, 4); g.restore(); };
        const m = sm(((sc.q ? 9 : t2) - .4) / 1.6); if (m < .5) lab('T', 62, 100, { c: '#fcfcfc', z: 54 }); else { g.globalAlpha = (m - .5) * 2; lily(62, 110, 1.4 + m, YEL); g.globalAlpha = 1; } // T → 花（字の 層は うすく できないので 切りかえる）
        g.fillStyle = '#378ADD'; g.beginPath(); g.moveTo(152, 60); g.lineTo(204, 60); g.lineTo(204, 104); g.quadraticCurveTo(204, 132, 178, 142); g.quadraticCurveTo(152, 132, 152, 104); g.fill(); lily(178, 112, 1.6, YEL); // 王の 家の たて
        g.fillStyle = YEL; g.fillRect(164, 46, 28, 6); for (let i = 0; i < 3; i++) g.fillRect(164 + i * 11, 38, 6, 8); // かんむり
        lab('「T」が 花に？', 62, 154, { c: '#fcfcfc', z: 10 }); lab('王の 家の 印？', 178, 154, { c: '#fcfcfc', z: 10 }); lab('北＝トラモンターナ', 62, 44, { c: '#B4B2A9', z: 8 });
        if (sc.q) Q(CX, 98, 36); T('花の 印の もと');
      }
      else if (k === 'rose') { // 32の 方位の 円。北だけ 赤。box＝じゅんに 名前を 言う、deg＝今の 度の 数字
        g.fillStyle = '#243042'; g.fillRect(0, 0, W, H); const cx = CX, cy = 104, N = 300; // 北は 画面の 上に しない
        for (let i = 31; i >= 0; i--) { const a = N + i * 11.25, L = i % 8 === 0 ? 70 : i % 4 === 0 ? 56 : i % 2 === 0 ? 42 : 32, w = i % 4 === 0 ? 9 : 5; g.fillStyle = i === 0 ? RED : i % 8 === 0 ? '#F1EFE8' : i % 4 === 0 ? '#B4B2A9' : i % 2 === 0 ? '#378ADD' : '#85B7EB';
          g.beginPath(); g.moveTo(cx + vx(a) * L, cy + vy(a) * L); g.lineTo(cx + vx(a + 90) * w, cy + vy(a + 90) * w); g.lineTo(cx, cy); g.lineTo(cx + vx(a - 90) * w, cy + vy(a - 90) * w); g.fill(); }
        disc(cx, cy, 5, '#F8C830'); lab('北', cx + vx(N) * 84, cy + vy(N) * 84, NL);
        if (two && !sc.fl) for (let i = 0; i < 8; i++) { const a = N + i * 45 + 20, r = 92 - ((t2 * 30 + i * 9) % 26); g.strokeStyle = 'rgba(241,239,232,.6)'; g.lineWidth = 2; g.beginPath(); g.arc(cx, cy, r, rad(a - 90), rad(a - 70)); g.stroke(); } // 風が ふきこむ
        if (sc.fl) { const fx = cx + vx(N) * 60, fy = cy + vy(N) * 60; g.save(); g.translate(fx, fy); g.rotate(rad(N)); g.fillStyle = YEL; g.strokeStyle = '#633806'; g.lineWidth = 1; // 北の 花の 印（百合の 形）
          g.beginPath(); g.ellipse(0, -10, 5, 13, 0, 0, 7); g.fill(); g.stroke(); [-1, 1].forEach(sd => { g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(sd * 16, -4, sd * 13, -16); g.quadraticCurveTo(sd * 8, -6, 0, 0); g.fill(); g.stroke(); }); g.fillRect(-7, 1, 14, 4); g.strokeRect(-7, 1, 14, 4); g.restore();
          g.fillStyle = 'rgba(16,20,28,.0)'; }
        if (sc.fl) { g.strokeStyle = 'rgba(248,200,48,.6)'; g.lineWidth = 1; g.beginPath(); g.moveTo(cx + vx(N) * 60, cy + vy(N) * 60); g.lineTo(178, 142); g.stroke(); g.fillStyle = '#1d2738'; rr(g, 166, 124, 62, 62, 8); g.fill(); g.save(); g.translate(197, 162); g.scale(1.7, 1.7); g.fillStyle = YEL; g.strokeStyle = '#633806'; g.lineWidth = .6; g.beginPath(); g.ellipse(0, -10, 5, 13, 0, 0, 7); g.fill(); g.stroke(); [-1, 1].forEach(sd => { g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(sd * 16, -4, sd * 13, -16); g.quadraticCurveTo(sd * 8, -6, 0, 0); g.fill(); g.stroke(); }); g.fillRect(-7, 1, 14, 4); g.restore(); }
        T(sc.fl ? '北に だけ 花の 印' : '32の 方位');
      }
      if (k === 'sun') { // くもりの 海。すき通った 石を 空に かざすと、雲の 向こうの 太陽の 向きが 分かる
        g.fillStyle = '#5F6B78'; g.fillRect(0, 0, W, 130); sea(130, '#2b4a66'); const sx = 186, sy = 40;
        if (sc.fd) { g.strokeStyle = YEL; g.setLineDash([3, 3]); g.lineWidth = 1.5; g.beginPath(); g.arc(sx, sy, 12, 0, 7); g.stroke(); g.setLineDash([]); dots(116, 99, Math.atan2(sx - 116, -(sy - 99)) * 180 / Math.PI, sm((t - .6) / 1.2) * 80, YEL); }
        for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? '#8a939c' : '#9ba4ad'; g.beginPath(); g.ellipse((i * 47 + t * 4) % (W + 60) - 30, 30 + i % 3 * 16, 36, 12, 0, 0, 7); g.fill(); }
        const by = 136 + Math.sin(t * 1.6) * 2; vik(70, by); man(100, by, 1);
        g.fillStyle = '#E8F4FF'; g.beginPath(); g.moveTo(116, 92); g.lineTo(122, 99); g.lineTo(116, 106); g.lineTo(110, 99); g.fill(); glow(116, 99, 3, '#fcfcfc', .5 + .5 * Math.sin(t * 5)); lab('石', 132, 110, { bg: '#fcfcfc', z: 9 });
        if (two && !sc.fd && !sc.q) { g.strokeStyle = YEL; g.setLineDash([3, 3]); g.lineWidth = 1.5; g.beginPath(); g.arc(sx, sy, 12, 0, 7); g.stroke(); g.setLineDash([]); lab('太陽は どこ？', sx - 10, sy + 26, { bg: YEL, z: 9 }); }
        if (sc.fd && t > 1.8) lab('太陽は ここ', sx, sy + 24, { bg: YEL, z: 9 }); if (sc.q) Q(196, 86, 34);
        if (sc.fd && two) { tg.clearRect(0, 0, W, H); g.fillStyle = '#123a60'; g.fillRect(0, 0, W, H); g.fillStyle = '#C9B48A'; g.fillRect(0, 160, W, 40); for (let i = 0; i < 12; i++) { g.fillStyle = 'rgba(133,183,235,.4)'; disc((i * 41 + t * 8) % W, (200 - (t * 14 + i * 37) % 200), 2, 'rgba(133,183,235,.4)'); } // 海の 底の しずんだ 船
          g.save(); g.translate(110, 156); g.rotate(-.18); g.fillStyle = '#4a3010'; g.beginPath(); g.moveTo(-70, -16); g.lineTo(70, -16); g.lineTo(54, 10); g.lineTo(-54, 10); g.fill(); g.fillRect(-4, -70, 5, 54); g.restore();
          g.fillStyle = '#E8F4FF'; g.beginPath(); g.moveTo(168, 140); g.lineTo(175, 148); g.lineTo(168, 156); g.lineTo(161, 148); g.fill(); glow(168, 148, 5, '#fcfcfc', .5 + .5 * Math.sin(t * 4)); lab('同じ 石', 196, 132, { bg: '#fcfcfc', z: 9 }); lab('400年ほど 前に しずんだ 船', CX, 18, { c: '#fcfcfc', z: 10 }); }
        if (!(sc.fd && two)) T('太陽の 石');
      }
      if (k === 'wind') { // トラモンターナ：北の 山の 向こうから ふく 風（北は 左上。上には しない）
        g.fillStyle = '#85B7EB'; g.fillRect(0, 0, W, 110); sea(110, '#185FA5'); g.fillStyle = '#7a8a6a'; g.beginPath(); g.moveTo(0, 96); g.lineTo(26, 40); g.lineTo(52, 74); g.lineTo(78, 30); g.lineTo(110, 80); g.lineTo(124, 110); g.lineTo(0, 110); g.fill(); g.fillStyle = '#F1EFE8'; g.beginPath(); g.moveTo(70, 42); g.lineTo(78, 30); g.lineTo(86, 42); g.fill(); g.beginPath(); g.moveTo(20, 52); g.lineTo(26, 40); g.lineTo(32, 52); g.fill();
        for (let i = 0; i < 4; i++) { const u = (t * .35 + i / 4) % 1, x = mix(60, 210, u), y = mix(20, 120, u) + Math.sin(u * 9 + i) * 6; g.globalAlpha = Math.sin(Math.PI * u); g.strokeStyle = '#fcfcfc'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(x - 22, y - 12); g.quadraticCurveTo(x - 8, y - 2, x, y); g.stroke(); g.beginPath(); g.moveTo(x, y); g.lineTo(x - 7, y - 1); g.moveTo(x, y); g.lineTo(x - 3, y - 6); g.stroke(); g.globalAlpha = 1; }
        boat(176, 136 + Math.sin(t * 1.6) * 2, .9); lab('北', 30, 18, NL); lab('山の 向こうから', 74, 122, { c: '#fcfcfc', z: 9 }); lab('トラモンターナ', CX, 186, { bg: '#fcfcfc', z: 12 }); T('北の 風の 名前');
      }
      if (k === 'clay') { // 3700年ほど 前の ねん土の 板。くさびの 形の 字が ならぶ。tri＝三角形と ？
        g.fillStyle = '#243042'; g.fillRect(0, 0, W, H); g.fillStyle = '#B8875A'; rr(g, 34, 34, 172, 120, 10); g.fill(); g.fillStyle = '#A57548'; rr(g, 34, 140, 172, 14, 6); g.fill();
        const wd = (x, y, r) => { g.save(); g.translate(x, y); g.rotate(r); g.fillStyle = '#6E4A2A'; g.beginPath(); g.moveTo(-3, -4); g.lineTo(3, -4); g.lineTo(0, 5); g.fill(); g.restore(); }; // くさびの 字
        for (let j = 0; j < 6; j++) for (let i = 0; i < 9; i++) { if (sm((t - .2 - (j * 9 + i) * .03) / .2) <= 0 || hsh(i, j) < .25) continue; const x = 48 + i * 18, y = 50 + j * 16; wd(x, y, 0); if (hsh(j, i) > .5) wd(x + 6, y, 0); if (hsh(i + 3, j) > .7) wd(x + 3, y + 1, -1.57); }
        if (sc.tri) { g.fillStyle = 'rgba(16,20,28,.55)'; g.fillRect(0, 0, W, H); g.strokeStyle = YEL; g.lineWidth = 3; g.beginPath(); g.moveTo(60, 150); g.lineTo(150, 150); g.lineTo(150, 80); g.closePath(); g.stroke(); g.lineWidth = 1.5; g.strokeRect(140, 140, 10, 10); if (two) Q(190, 96, 36); }
        T(sc.tri ? (two ? '何の ための 板？' : '三角形の 数？') : '3700年ほど 前の ねん土の 板'); if (!sc.tri) lab('60ずつ 上がる 数', CX, 176, { c: '#fcfcfc', z: 10 });
      }
      if (k === 'knot') { // 船の 後ろから、結び目の ついた ひもを 流す。すな時計。nt＝ノット
        sea(110, '#2b4a66'); g.fillStyle = '#243042'; g.fillRect(0, 0, W, 110); const u = sm((t - .4) / 4), n = Math.floor(u * 6);
        g.fillStyle = '#633806'; g.beginPath(); g.moveTo(150, 96); g.lineTo(240, 96); g.lineTo(240, 124); g.lineTo(162, 124); g.fill(); g.fillRect(232, 40, 3, 56); // 船の 後ろ
        g.strokeStyle = '#F1EFE8'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(156, 100); g.quadraticCurveTo(140, 116, 152 - u * 130, 132); g.stroke(); g.fillStyle = '#C9A36A'; g.fillRect(146 - u * 130, 128, 10, 8); // ひもと 木の 板
        for (let i = 0; i < n; i++) { const x = 150 - (i + 1) * 20; disc(x, 120 + i * 1.5, 3, YEL); } lab(String(n), 70, 156, { c: YEL, z: 18 }); lab('結び目', 70, 176, { c: '#fcfcfc', z: 9 });
        const sx = 196, sy = 50, f = Math.min(1, t / 5); g.fillStyle = '#B89C66'; g.fillRect(sx - 14, sy - 26, 28, 4); g.fillRect(sx - 14, sy + 22, 28, 4); g.fillStyle = 'rgba(220,235,250,.5)'; g.beginPath(); g.moveTo(sx - 11, sy - 22); g.lineTo(sx + 11, sy - 22); g.lineTo(sx + 1, sy); g.lineTo(sx + 11, sy + 22); g.lineTo(sx - 11, sy + 22); g.lineTo(sx - 1, sy); g.fill(); // すな時計
        g.fillStyle = '#EF9F27'; g.beginPath(); g.moveTo(sx - 9 * (1 - f), sy - 20 + 18 * f); g.lineTo(sx + 9 * (1 - f), sy - 20 + 18 * f); g.lineTo(sx, sy - 1); g.fill(); g.beginPath(); g.moveTo(sx - 10 * f, sy + 22); g.lineTo(sx + 10 * f, sy + 22); g.lineTo(sx, sy + 22 - 14 * f); g.fill(); lab('すな時計', sx, sy + 38, { c: '#fcfcfc', z: 9 });
        T(sc.nt ? 'ノット ＝ 結び目' : '船の 速さを はかる');
        if (sc.nt) { tg.clearRect(0, 0, W, H); g.fillStyle = 'rgba(16,20,28,.75)'; g.fillRect(0, 0, W, H); g.strokeStyle = '#C9A36A'; g.lineWidth = 7; g.beginPath(); g.moveTo(10, 120); g.lineTo(98, 120); g.bezierCurveTo(140, 120, 140, 70, 116, 70); g.bezierCurveTo(92, 70, 100, 120, 140, 120); g.lineTo(230, 120); g.stroke(); // 大きな 結び目
          g.strokeStyle = YEL; g.lineWidth = 2; g.beginPath(); g.ellipse(120, 98, 34, 34, 0, 0, 7); g.stroke(); lab('ノット', 120, 160, { c: YEL, z: 18 }); lab('＝ 結び目（英語）', 120, 182, { c: '#fcfcfc', z: 10 }); lab('ノット ＝ 結び目', CX, 14, { c: '#fcfcfc', z: 10 }); }
      }
      if (k === 'nm') { // 地球の 北へ「1分」 → およそ 1852メートル（地球の 北は 上に しない）
        g.fillStyle = '#10141c'; g.fillRect(0, 0, W, H); sky(30, 200); const cx = 70, cy = 110, R = 64, A0 = 40, A1 = 70; disc(cx, cy, R, '#185FA5'); [[60, 96, 18], [86, 124, 14], [52, 132, 9]].forEach(q => disc(q[0], q[1], q[2], '#639922'));
        g.strokeStyle = YEL; g.lineWidth = 4; g.beginPath(); g.arc(cx, cy, R + 3, rad(A0 - 90), rad(A1 - 90)); g.stroke(); dots(cx, cy, A0, R, '#fcfcfc'); dots(cx, cy, A1, R, '#fcfcfc');
        lab('北へ', cx + vx(55) * (R + 18), cy + vy(55) * (R + 18), { c: '#fcfcfc', z: 9 }); g.strokeStyle = 'rgba(248,200,48,.6)'; g.lineWidth = 1; g.beginPath(); g.moveTo(cx + vx(56) * (R + 4), cy + vy(56) * (R + 4)); g.lineTo(156, 70); g.stroke();
        g.fillStyle = '#F1EFE8'; rr(g, 150, 52, 82, 74, 6); g.fill(); lab('1分', 191, 72, { z: 14 }); lab('およそ', 191, 92, { z: 9 }); lab('1852メートル', 191, 110, { bg: YEL, z: 11 });
        T('1海里 ＝ 北へ 1分'); lab('（大きく かいた 絵）', 70, 188, { c: '#B4B2A9', z: 8 });
      }
      if (k === 'statue') { // 海の 町の ぞう。名前は 読みまちがいから？
        g.fillStyle = '#85B7EB'; g.fillRect(0, 0, W, 120); sea(120); g.fillStyle = '#E9D9B0'; g.fillRect(0, 150, W, 50); [[20, 60, 30, 70], [196, 44, 40, 86]].forEach(b => { g.fillStyle = '#F1EFE8'; g.fillRect(b[0], b[1], b[2], b[3]); g.fillStyle = '#C97B4A'; g.fillRect(b[0] - 2, b[1] - 6, b[2] + 4, 6); });
        g.fillStyle = '#8a8f98'; g.fillRect(96, 132, 48, 30); g.fillRect(90, 160, 60, 8); g.fillStyle = '#A9AEB6'; g.fillRect(110, 76, 20, 56); disc(120, 66, 11, '#A9AEB6'); g.fillRect(128, 88, 18, 6); // 台と ぞう（手に コンパス）
        disc(150, 90, 6, '#A9AEB6'); disc(150, 90, 4, '#F1EFE8'); lab('コンパスを 考えた 人？', CX, 186, { bg: '#fcfcfc', z: 10 }); if (sc.q) Q(190, 110, 34);
        if (two) { tg.clearRect(0, 0, W, H); g.fillStyle = 'rgba(16,20,28,.7)'; g.fillRect(0, 0, W, H); g.fillStyle = '#E9D9B0'; rr(g, 30, 34, 88, 118, 4); g.fill(); rr(g, 122, 34, 88, 118, 4); g.fill(); g.fillStyle = '#8a7a58'; g.fillRect(118, 34, 4, 118); // 古い 本と、大きな 点「、」
          g.fillStyle = '#8a7a58'; for (let j = 0; j < 8; j++) { g.fillRect(40, 48 + j * 12, 68 - (j % 3) * 8, 3); g.fillRect(132, 48 + j * 12, 68 - (j % 2) * 10, 3); }
          const p = .5 + .5 * Math.sin(t2 * 4); glow(160, 96, 12, YEL, .4 + .3 * p); g.fillStyle = '#B03A2E'; disc(160, 94, 4, '#412402'); g.beginPath(); g.moveTo(158, 96); g.quadraticCurveTo(161, 104, 156, 108); g.lineTo(162, 96); g.fill();
          lab('点 1つの 場所の まちがいで', CX, 168, { c: '#fcfcfc', z: 10 }); lab('人の 名前が 生まれた？', CX, 186, { c: YEL, z: 10 }); }
        T('イタリアの 海の 町');
      }
      if (k === 'king') { // 雪の くもりの 日、王が 石を 空に かざす。光った 方に 太陽
        g.fillStyle = '#6B7682'; g.fillRect(0, 0, W, H); for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? '#8a939c' : '#9ba4ad'; g.beginPath(); g.ellipse((i * 47 + t * 4) % (W + 60) - 30, 26 + i % 3 * 16, 36, 12, 0, 0, 7); g.fill(); }
        g.fillStyle = '#3d4a3d'; g.fillRect(0, 160, W, 40); g.fillStyle = '#F1EFE8'; g.fillRect(0, 158, W, 4);
        const kx = 90; g.fillStyle = '#5B2C83'; g.fillRect(kx - 14, 110, 28, 50); disc(kx, 98, 11, '#E8B98A'); g.fillStyle = YEL; g.fillRect(kx - 10, 82, 20, 6); for (let i = 0; i < 3; i++) g.fillRect(kx - 10 + i * 8, 76, 4, 6); // 王
        g.fillStyle = '#5B2C83'; g.save(); g.translate(kx + 10, 116); g.rotate(-.9); g.fillRect(0, -4, 32, 8); g.restore(); const sx = kx + 30, sy = 88; g.fillStyle = '#E8F4FF'; g.beginPath(); g.moveTo(sx, sy - 8); g.lineTo(sx + 7, sy); g.lineTo(sx, sy + 8); g.lineTo(sx - 7, sy); g.fill();
        const u = sm((t - 1.2) / 1); if (u > 0) { glow(sx, sy, 4, '#fcfcfc', u); dots(sx + 6, sy - 6, 50, u * 70, YEL); g.strokeStyle = YEL; g.setLineDash([3, 3]); g.beginPath(); g.arc(196, 30, 12, 0, 7); g.stroke(); g.setLineDash([]); if (t > 2.4) lab('太陽', 196, 52, { bg: YEL, z: 9 }); }
        for (let i = 0; i < 24; i++) { g.fillStyle = '#fcfcfc'; g.fillRect((hsh(i, 1) * W + t * 6) % W, (hsh(i, 2) * 160 + t * 18) % 160, 2, 2); } // 雪
        g.fillStyle = '#2b4a66'; g.fillRect(kx + 40, 128, 16, 32); disc(kx + 48, 120, 7, '#E8B98A'); lab('家来', kx + 48, 172, { bg: '#fcfcfc', z: 8 }); lab('王', kx, 172, { bg: '#fcfcfc', z: 8 }); T('古い 物語');
      }
      if (k === 'disc') { // グリーンランドで 見つかった、半分 欠けた 木の 円ばん。ギザギザの ふちと 線
        g.fillStyle = '#243042'; g.fillRect(0, 0, W, H); const cx = 130, cy = 104, R = 66;
        g.fillStyle = '#9C6B3A'; g.beginPath(); g.moveTo(cx + vx(200) * R, cy + vy(200) * R); for (let a = 200; a <= 340; a += 2) { const r = R + (Math.floor(a / 4) % 2 ? 4 : 0); g.lineTo(cx + vx(a) * r, cy + vy(a) * r); } g.lineTo(cx + vx(340) * 20, cy + vy(340) * 20); g.lineTo(cx + vx(200) * 20, cy + vy(200) * 20); g.fill(); // 欠けた 円ばん
        disc(cx, cy, 5, '#243042'); g.strokeStyle = '#5A3A1C'; g.lineWidth = 1.5; g.beginPath(); for (let i = 0; i < 6; i++) { const a = 215 + i * 22; g.moveTo(cx + vx(a) * 24, cy + vy(a) * 24); g.lineTo(cx + vx(a) * (R - 6), cy + vy(a) * (R - 6)); } g.stroke(); g.beginPath(); g.moveTo(cx + vx(225) * 50, cy + vy(225) * 50); g.quadraticCurveTo(cx + vx(270) * 30, cy + vy(270) * 30, cx + vx(320) * 50, cy + vy(320) * 50); g.stroke();
        g.strokeStyle = 'rgba(241,239,232,.35)'; g.setLineDash([4, 4]); g.beginPath(); g.arc(cx, cy, R, rad(340 - 90), rad(200 - 90)); g.stroke(); g.setLineDash([]); lab('ここは 欠けて いる', cx + 20, cy + 52, { c: '#B4B2A9', z: 8 });
        if (two) { const a = 230 + 80 * ((t2 * .15) % 1); g.strokeStyle = 'rgba(16,20,28,.6)'; g.lineWidth = 4; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + vx(a) * 54, cy + vy(a) * 54); g.stroke(); g.fillStyle = '#E8D9B0'; g.fillRect(cx - 2, cy - 24, 4, 24); disc(cx, cy, 3, '#E8D9B0'); glow(222, 54, 9, YEL, 1); lab('ぼうの かげ？', cx - 4, cy + 26, { bg: '#fcfcfc', z: 9 }); }
        else Q(206, 40, 30); T('グリーンランドで 見つかった 木の 板');
      }
      if (k === 'sim') { // 計算で 船の 旅を 何回も ためす（左が グリーンランド、右が ノルウェー。地図の 北は かかない）
        sea(0, '#2b4a66'); g.fillStyle = '#F1EFE8'; g.beginPath(); g.ellipse(18, 100, 34, 70, 0, 0, 7); g.fill(); g.fillStyle = '#639922'; g.beginPath(); g.ellipse(236, 92, 26, 60, 0, 0, 7); g.fill();
        lab('グリーンランド', 46, 182, { bg: '#fcfcfc', z: 9 }); lab('ノルウェー', 206, 172, { bg: '#fcfcfc', z: 9 }); const m = Math.min(24, Math.floor(t * 6));
        for (let i = 0; i < m; i++) { const y0 = 92 + (hsh(i, 1) - .5) * 30, y1 = 100 + (hsh(i, 2) - .5) * 70, ok = i % 12 !== 5; g.strokeStyle = ok ? 'rgba(248,200,48,.7)' : 'rgba(180,178,169,.7)'; g.lineWidth = 1; g.beginPath(); g.moveTo(212, y0); g.quadraticCurveTo(120, y0 + (hsh(i, 3) - .5) * 60, ok ? 52 : 70, ok ? y1 : y1 - 70); g.stroke(); }
        lab('3時間ごとに 北を たしかめる', CX, 20, { c: '#fcfcfc', z: 10 }); if (t > 4) lab('ほとんど 着いた', 130, 150, { bg: YEL, z: 11 });
      }
      if (k === 'end') { // たき火と 星空。なぞは のこって いる
        sky(60, 140); g.fillStyle = '#1d2a1d'; g.fillRect(0, 150, W, 50);
        for (let i = 0; i < 5; i++) { const f = Math.sin(t * 8 + i) * 2; g.fillStyle = i % 2 ? '#EF9F27' : YEL; g.beginPath(); g.moveTo(CX - 14 + i * 7, 160); g.lineTo(CX - 10 + i * 6 + f, 128 - (i === 2 ? 14 : 4 * (i % 2))); g.lineTo(CX - 6 + i * 6, 160); g.fill(); }
        g.fillStyle = '#633806'; g.fillRect(CX - 20, 158, 40, 5); spr(SP.me[1], 54, 140, 2); spr(SP.han[1], 156, 140, 2);
        [[40, 40], [120, 24], [200, 52]].forEach((p, i) => { const a = .5 + .5 * Math.sin(t * 2 + i * 2); g.globalAlpha = a; lab('？', p[0], p[1], { c: YEL, z: 16 }); g.globalAlpha = 1; });
      }
    },
  });

  // ---- コマ（n＝コンテの番号）
  const SN3 = (ex, t, sc, o) => Object.assign({ n: 29, who: 'sen', ex, t, sc }, o); // 仙人（昔話）
  const B = (ex, t, sc, o) => Object.assign({ who: 'han', ex, t, sc }, o), dl = (p, o) => Object.assign({ v: 'dial', p }, o), b3 = (p, o) => Object.assign({ v: 'bird', p, tags: 1 }, o);
  const MS = (a, b) => ['ミッション：' + a, b], Ld = (ex, t, sc, o) => Object.assign({ who: 'lead', ex, t, sc }, o), CAL = { v: 'cal', mark: 1 };
  const N0 = { 0: '0' }, N1 = { 0: '0', 90: '90 東' }, N2 = { 0: '0', 90: '90 東', 180: '180 南' }, N3 = { 0: '0 北', 90: '90 東', 180: '180 南', 270: '270 西' };
  const ND = { 0: '0度', 90: '90度', 180: '180度', 270: '270度' }, NM = { 0: '北', 90: '東', 180: '南', 270: '西' }, EW = ['東', '南', '西'], D3 = ['90度', '180度', '270度'], TG = ['180度', '0度', '270度', '90度'];
  // とびらをえらぶ。xt があれば外れたその場で言い直し、無ければ 27番（班長が回って見せる）へ
  const door = (n, id, p, off, base, head, xt) => {
    const sc = dl(p, Object.assign({ doors: 1, tags: 1 }, base)), q = { n, sc, act: 'rq', opts: opt(p), ok: oki(p, off), hit: 'o' + id, miss: (xt ? 'x' : 'h') + id };
    return [Object.assign({ id: 'q' + id }, q, head)].concat(xt ? [Object.assign({ id: 'x' + id, who: 'han', ex: 'ふつう', t: xt }, q)] : [], [{ n, id: 'o' + id, sc: Object.assign({}, sc, { open: off }), act: 'auto', T: 2, se: 'lit' }]);
  };
  // 道をえらぶ（鳥瞰図）。当たると道が光り、札に数字が書き足される
  const road = (n, id, p, off, base, ex, t) => [
    B(ex, t, b3(p, base), { n, id: 'q' + id, act: 'rq', opts: opt(p), ok: oki(p, off), hit: 'o' + id, miss: 'h' + id }),
    { n, id: 'o' + id, sc: b3(p, Object.assign({}, base, { wob: 0, dirs: { [off]: off + '度' }, hlo: off })), act: 'auto', T: 2 }];
  const hint = (id, p, d, o) => B('ふつう', 'おしい。ぼくが 回るよ。数字を 見ていてね。', dl(p, Object.assign({ demo: d, nums: N3, num: 1, deg: 1 }, o)), { n: 27, id: 'h' + id, to: 'q' + id, se: 'turn', sd: 800 });
  const st28 = (i, t, ok, hit) => B(i ? 'ふつう' : 'にっこり', t, dl('R2', { a: i * 90, st: i, nums: Object.fromEntries([0, 90, 180, 270].slice(0, i).map(o => [o, ND[o]])) }), { n: 28, id: 'q28' + 'abcd'[i], act: 'rq', opts: TG, ok, hit, miss: 'q28' + 'abcd'[i] });
  const last = road(26, '26b', 'R6', 270, { solo: 1, wob: 1 }, 'ふつう', 'さいごの 1まい。「270度」の 道は どれかな？'); last[1].to = 'q28a'; // 27番（外れた時のコマ）を とばす
  const K3 = [
    Q1[0],
    { n: 0, who: 'na', t: 'きみの 名前を 教えて ください。', sc: { v: 'name' }, act: 'name' },
    // 場面1：数字のとびら
    { n: 1, who: 'sen', ex: 'ふつう', t: '4つの 明かりで 道が 1本 見えた。先に とびらが あるのじゃ。', sc: { v: 'f3' } },
    // 版31：はじめから コンパスを 出して おく（2026-12-17 持ち主）。当たったら とびらが 開いて ほめる。外れ・わからないは 今までの 話。pick.g2＝当たった 印
    { n: 2, ms: MS('数字の とびらを 開ける。', '「90」は どっちかな？'), sc: dl('T1', { stone: '90', doors: 1, tags: 1, han: 0, cmp: 1 }), act: 'rq', opts: opt('T1'), key: 'd2' },
    { n: 3, f: () => (pick.g2 = pick.d2 === oki('T1', 90) ? 1 : 0) ? { sc: dl('T1', { stone: '90', doors: 1, tags: 1, han: 0, cmp: 1, open: 90 }), act: 'auto', T: 2, se: 'lit' }
        : { who: 'me', ex: 'こまった', t: (pick.d2 < 0 ? '' : '開かない。') + '90って 何の 数字だ…？', sc: dl('T1', { stone: '90', doors: 1, tags: 1, han: 0, cmp: 1, q: 1, shake: pick.d2 < 0 ? null : +tg4('T1')[pick.d2 || 0][0] }), se: pick.d2 < 0 ? 'pop' : 'bad', to: 'k4' } }, // d2 が -1＝「わからない」をえらんだ
    { n: 3, who: 'me', ex: 'にっこり', t: '開いた！', sc: dl('T1', { stone: '90', doors: 1, tags: 1, han: 0, cmp: 1, open: 90 }) },
    B('おどろき', 'すごいね、◯◯。1回で 当てたね。', dl('T1', { stone: '90', doors: 1, tags: 1, han: 'e', cmp: 1, open: 90 }), { n: 3, se: 'good' }),
    B('にっこり', 'どうして 90が 東なのか、いっしょに たしかめよう。', dl('T1', { stone: '90', doors: 1, tags: 1, han: 'e', cmp: 1, open: 90 }), { n: 3 }),
    // 場面2：北が0。回ると数字がふえる
    B('ふつう', '方位には 数字の 名前も あるんだ。足もとを 見て みよう。', dl('T1', { h: 0, zoom: 1, tglow: 1, doors: 1, kp: 1 }), { n: 4, id: 'k4', se: 'item' }),
    B('ふつう', '数え始めは 北。北が 0だよ。', dl('T1', { h: 0, faceN: 1, dot: 1, zero: 1, doors: 1, kp: 1 }), { n: 5, act: 'tap', hs: 'pop', se: 'turn', sd: 400 }),
    B('にっこり', '◯◯、「回す」を おして ぼくを 回して みて。数字を 見ていてね。', dl('T1', { spin: [0, 90, 1], nums: N0, num: 1, clock: 1, doors: 1, kp: 1 }), { n: 6, act: 'spin' }),
    B('ふつう', 'ここで 止まろう。ここが 90。ぼくは 今 どっちを 向いているかな？', dl('T1', { a: 90, nums: { 0: '0', 90: '90' }, num: 1, clock: 1, doors: 1, kp: 1 }), { n: 7, act: 'quiz', key: 'p7', opts: EW }),
    { n: 8, f: () => B(pick.p7 ? 'ふつう' : 'にっこり', (pick.p7 ? '北を 向いて 右手の 方だったね。' : 'そうだね。') + '東は 90だよ。', dl('T1', { a: 90, nums: N1, num: 1, inset: 1, doors: 1, kp: 1 }), { se: 'pop', sd: 600, to: pick.g2 ? 'k10' : null }) }, // 当たった 時は 9番（東の とびら）を とばす
    ...door(9, '9', 'T1', 90, { a: 90, nums: N1 }, { ms: MS('数字の とびらを 開ける。', '90は 東。東の とびらを 開けよう。') }, 'おしい。そっちは 90では ないよ。'),
    // 場面3：180 と 270
    { n: 10, id: 'k10', ms: MS('次の とびらは「180」。', 'どっちかな？'), sc: dl('T2', { stone: '180', doors: 1, tags: 1, han: 'e' }), act: 'mid', b: 'まん中へ 行く', after: 0 },
    B('ふつう', '北の 0から 回そう。180で 止めて みて。', dl('T2', { spin: [0, 180], nums: N1, fnum: { 180: '180' }, num: 1, clock: 1, doors: 1 }), { n: 11, act: 'spin' }),
    ...door(12, '12', 'T2', 180, { a: 180, nums: N2, num: 1, axis: 1 }, { who: 'han', ex: 'にっこり', t: '180は 南だよ。', se: 'pop' }, 'おしい。そっちは 180では ないよ。'),
    { n: 13, ms: MS('次の とびらは「270」。', '回す 前に 当てて みよう。'), sc: dl('T3', { stone: '270', doors: 1, tags: 1, han: 'e' }), act: 'mid', b: 'まん中へ 行く', after: 0 },
    B('にっこり', '270は 東・南・西の どれかな？ 先に 当てて みよう。', dl('T3', { a: 0, nums: N2, doors: 1 }), { n: 14, act: 'quiz', key: 'p14', opts: EW }),
    B('ふつう', '回して たしかめよう。270で 止めて みて。', dl('T3', { spin: [0, 270], nums: N2, fnum: { 270: '270 西' }, num: 1, clock: 1, doors: 1, gold: 'p14' }), { n: 15, act: 'spin' }),
    ...door(16, '16', 'T3', 270, { a: 270, nums: N3, num: 1 }, { who: 'han', ex: 'にっこり', t: '270は 西だよ。' }, 'おしい。そっちは 270では ないよ。'),
    // 場面4：1周は360。名前は「度」
    B('ふつう', 'そのまま 北まで 回そう。数字は いくつに なるかな？', dl('T3', { spin: [270, 360, 1], nums: N3, num: 1, clock: 1, doors: 1, open: 270 }), { n: 17, act: 'spin' }),
    B('にっこり', '1周で 360。北に もどると、また 0だよ。', dl('T3', { a: 0, flip: 1, nums: N3, num: 1, doors: 1, open: 270 }), { n: 18, se: 'pop', sd: 600 }),
    B('ふつう', 'この 数字を「度」と よぶんだ。東は 90度だよ。', dl('T3', { a: 90, nums: ND, num: 1, deg: 1, doors: 1, open: 270 }), { n: 19, se: 'pop', sd: 500 }),
    // 班長のまちがい「1年が 360日だから」→ リーダー「わけは はっきり 分かって いない。おれも 知らない」
    B('にっこり', 'なぜ 360か、知ってる？ 1年が 360日だからだよ。', { v: 'cal' }, { n: 19, act: 'are', hit: 'a19' }),
    // 版33：言われたら ほめずに あわてる。「分からない」の 前に 説の 話、最後は「分かったら 教えて」（2026-12-17 持ち主）。pick.s19＝きみが 先に 気づいた 印
    { n: 19, f: () => (pick.s19 = 0, B('おどろき', '…あれ、1年は 365日か。', CAL)) },
    B('こまった', 'え、え？ たしかに…', CAL, { n: 19, to: 'c19' }),
    { n: 19, id: 'a19', who: 'me', ex: 'おどろき', t: 'あれ？ 1年は 365日だよ？', sc: CAL },
    { n: 19, f: () => (pick.s19 = 1, B('おどろき', 'えっ!? …ほ、ほんとだ。こよみに 365って 書いてある…', CAL)) },
    B('こまった', 'ぼく、ずっと 360日だと 思ってた…。', CAL, { n: 19 }),
    Ld('にっこり', 'ははは。◯◯の 言う とおり、1年は 365日だ。', CAL, { n: 19, se: 'sur', to: 'r19' }),
    Ld('ふつう', 'アカネ、1年は 365日だ。', CAL, { n: 19, id: 'c19', se: 'sur' }),
    Ld('ふつう', 'それに、360の わけは はっきり 分かって いないんだ。', { v: 'setsu', k: 0 }, { n: 19, id: 'r19' }),
    Ld('にっこり', 'ただ、アカネの 話も まるで ちがう わけじゃない。説の 一つなんだ。', { v: 'cal' }, { n: 19 }),
    Ld('ふつう', '大昔の エジプトでは、30日の 月が 12で 360日。のこりの 5日は おまけの 日だった。', { v: 'egy' }, { n: 19 }),
    // 版35：365 と 360 の 差は「ずれ」の 話かも、と いう 説と、うるう年（2026-12-17 持ち主）
    Ld('ふつう', '1年を 360日と 見て、たりない 5日は 後から 足した。そう 考える 人も いる。', { v: 'egy', add: 1 }, { n: 19 }),
    B('おどろき', 'あ、それ うるう年に にてる！ 4年に 1回、2月が 1日 ふえるんですよね。', { v: 'leap', k: 0 }, { n: 19 }),
    Ld('にっこり', 'よく 知って いたな。', { v: 'leap', k: 1 }, { n: 19, t2: '1年は 365日 ぴったりでは ない。本当は 365日と 4分の1 ほどだ。' }),
    Ld('ふつう', 'だから 4年に 1度、2月29日を 足す。それでも まだ 少し ずれる。', { v: 'leap', k: 2, r: 1 }, { n: 19 }),
    Ld('ふつう', 'それで、100年に 1度は 足さない。でも 400年に 1度は 足す。', { v: 'leap', k: 2, r0: 1 }, { n: 19 }),
    Ld('ふつう', 'それでも 3000年 あまりで 1日 ずれる。', { v: 'leap', k: 3 }, { n: 19, t2: '世界は 今も、ずれを 合わせながら 回って いるんだ。' }),
    B('おどろき', 'ぴったりには ならないんだ…。', { v: 'leap', k: 3 }, { n: 19 }),
    Ld('ふつう', 'ほかの 説も ある。太陽は 星空の 中を、1日に ほぼ 1度ずつ 進む。', { v: 'sky' }, { n: 19, t2: '1年で ぐるっと 1周。だから 円も 360に 分けた、と いう 説だ。' }),
    Ld('ふつう', 'バビロニアの 人は、60を ひとまとまりに 数えた。60が 6つで 360だ。', { v: 'b60' }, { n: 19 }),
    B('おどろき', 'リーダー、時計の 60分や 60秒も、そこから 来てるんですか？', { v: 'c60' }, { n: 19 }),
    Ld('にっこり', 'そう 言われて いる。', { v: 'c60' }, { n: 19 }),
    Ld('にっこり', 'それに 360は、2でも 3でも 4でも 5でも 6でも われる。分けやすいんだ。', { v: 'div' }, { n: 19 }),
    Ld('にっこり', '大昔の 人も、今の おれたちと 同じ 空を 見上げて、考えたんだろうな。', { v: 'sky2' }, { n: 19 }),
    Ld('ふつう', 'どれが 本当か、今も だれにも 分からない。おれも 知らない。', { v: 'setsu' }, { n: 19 }),
    { n: 19, f: () => B('こまった', 'ごめん、◯◯。聞いた 話を、たしかめずに 言ったよ。' + (pick.s19 ? '気づいて くれて ありがとう。' : '次は 先に たしかめるね。'), { v: 'setsu' }) },
    Ld('こまった', 'おれも 前に、聞いた 話を そのまま 年下の 子に 教えて、後で 直した。', { v: 'setsu' }, { n: 19 }),
    Ld('ふつう', 'では ◯◯。360の わけは、どっちだ？', { v: 'cake' }, { n: 19, id: 'q19', act: 'quiz', opts: ['1年が 360日だから', 'はっきりとは 分かって いない'], ok: 1, hit: 'o19', miss: 'x19' }),
    Ld('ふつう', 'おしい。説は いくつも あって、まだ 決まって いない。', CAL, { n: 19, id: 'x19', to: 'q19', dk: { t: 'それで いい。分からない 事は、分からないと 言おう。', t2: 'じつは、だれにも はっきり 分かって いないんだ。', to: 'm19' } }),
    Ld('にっこり', 'そうだ。分からない 事を 分からないと 言える。それも 力だ。', { v: 'setsu' }, { n: 19, id: 'o19' }),
    Ld('にっこり', 'いつか ◯◯と アカネで 本当の わけを 見つけたら、おれにも 教えて くれるか。', { v: 'sky2', k: 1 }, { n: 19, id: 'm19' }),
    B('にっこり', 'はい！ ◯◯、いっしょに 見つけようね。', { v: 'sky2', k: 1 }, { n: 19 }),
    Ld('にっこり', 'アカネ、続きを たのむ。', { v: 'sky2', k: 1 }, { n: 19, id: 'k19' }),
    { n: 20, id: 'ask20', who: 'me', ex: 'ふつう', t: '', sc: dl('T3', { a: 0, nums: ND, doors: 1, open: 270 }), act: 'ask', done: 'aft22', ico: ['ship', 'dial', 'ccw'], nb: '先へ 進む', opts: ['度は どこで 使うの？', '数字は 何の 役に 立つの？', '左へ 回ったら どうなるの？'] },
    { n: 21, f: () => B('にっこり', ['度は いろんな 所で 使うよ。船や 飛行機は、進む 向きを 度で 言うんだ。', '東と 南の 間も、数字なら ぴたりと 言えるよ。', '360から へって いくよ。西へは 左回りの 方が 近いね。'][pick.q || 0],
        [{ v: 'uses' }, dl('T3', { a: 135, nums: N3, num: 1, deg: 1 }), dl('T3', { ccw: 1, nums: N3, num: 1, deg: 1 })][pick.q || 0], { to: pick.q ? 'ask20' : null }) },
    // 版37：「度は どこで 使うの？」は 飛行場だけに 聞こえた（2026-12-18 持ち主）。いろいろな 所を 短く 言ってから、飛行場を くわしく
    B('ふつう', '山で 地図と コンパスを 使う 時も、行く 向きを 度で はかるよ。', { v: 'uses', k: 1 }, { n: 21 }),
    B('にっこり', '中でも おもしろいのが 飛行場。とび立つ 道に、大きな 数字が 書いて あるんだ。', { v: 'rwy' }, { n: 21 }),
    // 版37：班長が いきなり 飛行機の 読み方で 言い、きみが おどろいて から わけを 聞く（2026-12-18 持ち主「いきなり業界の言い方を言って驚かせて説明の流れが良いかも」）
    B('にっこり', '東へ とび立つ 道は「<ruby>09<rt>ゼロナイン</rt></ruby>」だよ。', { v: 'rwy' }, { n: 21 }),
    { n: 21, who: 'me', ex: 'おどろき', t: 'え、ゼロナイン？ ゼロきゅう じゃ ないの？', sc: { v: 'rwy' } },
    B('にっこり', 'おどろいた？ 飛行場の 数字は、1字ずつ 英語で 読むんだ。', { v: 'airno' }, { n: 21 }),
    B('ふつう', '0を ゼロ、9を ナインと 読んで、ゼロナイン。', { v: 'airno', k: 1 }, { n: 21 }),
    B('ふつう', '無線で 聞きまちがえない ように、飛行機の 世界では そう 決めて いるんだ。', { v: 'airno', k: 1 }, { n: 21 }),
    B('ふつう', '「<ruby>09<rt>ゼロナイン</rt></ruby>」は 90度の 事だよ。おしまいの 0を とって 書くんだ。', { v: 'rwy' }, { n: 21 }),
    B('ふつう', '同じ 道を 反対から とぶと、西向きの 270度。だから 反対の はしは「<ruby>27<rt>ツーセブン</rt></ruby>」だよ。', { v: 'rwy', k: 'both' }, { n: 21 }),
    B('にっこり', '飛行機は 風に 向かって とび立つ。だから 飛行場では、風の 向きも 度で 知らせるんだ。', { v: 'rwy', k: 'wind' }, { n: 21, to: 'ask20' }),
    // 場面5：数字のしれん（数字 ⇄ 方位）
    { n: 22, id: 'aft22', ms: MS('数字の しれんを こえる。', '4つの 数字を おぼえたかな？'), who: 'han', ex: 'にっこり', t: 'この 先に とびらが 6まい。数字か 方位を 聞かれるよ。', t2: 'おぼえた 4つの 数字で、ぜんぶ 開けよう。', sc: { v: 'gates' }, act: 'btn', b: '最初の とびらへ' },
    ...door(23, '23', 'R1', 180, { a: 0 }, { who: 'han', ex: 'ふつう', t: '1まいめ。「180度」の とびらは どれかな？' }),
    B('ふつう', '2まいめ。西は 何度かな？', dl('R2', { a: 0, nums: NM }), { n: 24, id: 'q24', act: 'quiz', opts: D3, ok: 2, hit: 'q25', miss: 'h24' }),
    ...road(25, '25', 'R3', 90, { face: 2, side: -1 }, 'ふつう', '3まいめ。「90度」の 道は どれかな？'),
    ...road(26, '26', 'R4', 0, { wob: 1 }, 'にっこり', '4まいめ。「0度」は どっちかな？'),
    B('ふつう', '5まいめ。南は 何度かな？', dl('R4', { a: 0, nums: NM }), { n: 26, id: 'q26e', act: 'quiz', opts: D3, ok: 1, hit: 'q26b', miss: 'h26e' }),
    ...last,
    // 27番：23〜26bで外れた時。班長が0から回って見せる → 同じ問いをもう一度
    hint('23', 'R1', 180, { doors: 1, tags: 1 }), hint('24', 'R2', 270), hint('25', 'R3', 90),
    B('ふつう', 'おしい。0度は 北だよ。赤いはりの 指す 方を 見て みよう。', b3('R4', { face: 1, dot: 1 }), { n: 27, id: 'h26', to: 'q26', se: 'turn', sd: 400 }),
    hint('26e', 'R4', 180), hint('26b', 'R6', 270),
    st28(0, '北、東、南、西。数字の 札を 石に はめて みよう。', 1, 'q28b'), st28(1, '次は となりの 石だよ。', 3, 'q28c'), st28(2, 'その 次の 石。', 0, 'q28d'), st28(3, '最後の 石だよ。', 2, 'k29'),
    { n: 29, id: 'k29', who: 'sen', ex: 'おどろき', t: '数字の とびらが 開いたのじゃ！ じゃが、きりは まだ こい…。', ms: ['ミッション クリア：', '数字の しれんを こえた！'], clear: 1, sc: { v: 'forest', k: 'four' } },
    B('にっこり', '日が くれるね。今夜は 広場で たき火だよ、◯◯。', { v: 'forest', k: 'four' }, { n: 29, act: 'tale', b: 'クエストを 終える', skip: 'bdg' }),
    // 仙人の昔話（版37：持ち主「エピソードが 弱い。分かって いる 所と 分からない 所が まざる、ロマンの ある 話を」2026-12-18）。
    // 話は 3つ（版37 つづき8：持ち主「3と4と6は削除します。残ったエピソードをもう少し膨らませたい」）。1つ 終わるごとに［ほかの 話も 聞く］［クエストを 終える］。出典は docs/第2版_進め方と関門.md の 版37（つづき8）
    // 1 分と 秒（度を 60ずつ 分ける。60の なぞ）
    SN3('ふつう', '時計の 1分と 1秒。この 分け方は、もとは「1度」を 細かく 分ける ための もの じゃった。', { v: 'tl3', k: 'deg' }, { ts: '60の なぞ', t2: '1度を 60に 分けて 1分。1分を また 60に 分けて 1秒じゃ。' }),
    SN3('ふつう', '1900年ほど 前の 星の 学者も、星の 場所を そうして 書いたのじゃ。', { v: 'tl3', k: 'deg', star: 1 }, { t2: '時計の 時間を 60ずつ 分けるのは、もっと 後の 事じゃ。' }),
    SN3('ふつう', '60ずつ 数える やり方は、もっと 古いのじゃ。', { v: 'tl3', k: 'clay' }, { t2: '3700年ほど 前の ねん土の 板に、60ずつ 上がる 数が ならんで おるのじゃ。' }),
    SN3('ふつう', 'どうやら 三角形の 形に かかわる 数らしいのじゃ。', { v: 'tl3', k: 'clay', tri: 1 }, { t2: 'じゃが、何の ための 板なのか。学者の 間でも まだ 意見が 分かれて おるのじゃ。' }),
    SN3('ふつう', 'では、なぜ 60なのか。それも 今も はっきり 分かって おらんのじゃ。', { v: 'tl3', k: 'q60' }),
    SN3('にっこり', 'おもしろい 説が ある。親指で、ほかの 指の ふしを 数えると 12じゃ。', { v: 'tl3', k: 'hand' }, { t2: 'もう かた方の 手の 指 5本で 5回 数えると、60に なるのじゃ。' }),
    B('おどろき', 'ほんとだ。指だけで 60まで 数えられるね。', { v: 'tl3', k: 'hand', fin: 1 }, { n: 29, te: 1, act: 'tale', b1: 'ほかの 話も 聞く', b: 'クエストを 終える', skip: 'bdg' }),
    // 2 船乗りの 方位の 円（32の 風・北の 花の 印・ノット・1海里・コンパスを 考えた 人の ぞう）
    SN3('ふつう', '昔の 海の 船乗りは、方位を 32に 分けた 円を 使ったのじゃ。', { v: 'tl3', k: 'rose' }, { ts: '船乗りの 方位の 円', t2: '1つは 11度と 少し。名前は 風から とったのじゃ。' }),
    SN3('ふつう', '北は「トラモンターナ」。山の 向こうから ふく 風と いう 意味じゃ。', { v: 'tl3', k: 'wind' }),
    SN3('ふつう', '古い 海の 地図の 方位の 円には、北に だけ 花の 形の 印が ついて おるのじゃ。', { v: 'tl3', k: 'rose', fl: 1 }, { t2: 'トラモンターナの「T」が 花に かわった とも、王の 家の 印 とも いうのじゃ。' }),
    SN3('ふつう', 'どちらが 本当なのか。それは 今も 分かって おらんのじゃ。', { v: 'tl3', k: 'rose', fl: 1, q: 1 }),
    SN3('ふつう', '船の 速さは、結び目の ついた ひもで はかった。ひもを 船の 後ろから 海へ 流すのじゃ。', { v: 'tl3', k: 'knot' }, { t2: 'すな時計が 落ちる 間に、出て いった 結び目を 数えたのじゃ。' }),
    SN3('にっこり', '今も 船の 速さを「ノット」と いう。ノットは 英語で 結び目の 事じゃ。', { v: 'tl3', k: 'knot', nt: 1 }),
    SN3('ふつう', 'ノットの もとの「1海里」は、地球の 上を 北へ「1分」 進む 長さ じゃった。', { v: 'tl3', k: 'nm' }, { t2: 'およそ 1852メートル。角度の「1分」が、海の 長さにも なったのじゃ。' }),
    SN3('ふつう', 'イタリアの 海の 町には、「コンパスを 考えた 人」の ぞうが 立って おるのじゃ。', { v: 'tl3', k: 'statue' }, { t2: 'じゃが その 名前は、古い 本の 読みまちがいから 生まれた らしいのじゃ。' }),
    B('おどろき', 'じゃあ、コンパスを 考えた 人は、やっぱり なぞ なんだね。', { v: 'tl3', k: 'statue', q: 1 }, { n: 29, te: 1, act: 'tale', b1: 'ほかの 話も 聞く', b: 'クエストを 終える', skip: 'bdg' }),
    // 3 バイキングの 太陽の 石
    SN3('ふつう', '北の 海の バイキングには、「太陽の 石」の 言い伝えが あるのじゃ。', { v: 'tl3', k: 'sun' }, { ts: '太陽の 石', t2: 'くもりの 日でも、太陽の 場所が 分かる 石じゃ。' }),
    SN3('ふつう', '古い 物語では、雪の ふる くもりの 日に、王が「太陽は どこか」と たずねたのじゃ。', { v: 'tl3', k: 'king' }, { t2: '家来が 答えると、王は 石を 空に かざした。光った 所に、太陽が あったのじゃ。' }),
    SN3('ふつう', 'すき通った 石で 実験すると、本当に 雲の 向こうの 太陽の 向きが 分かったのじゃ。', { v: 'tl3', k: 'sun', fd: 1 }, { t2: '400年ほど 前に しずんだ 船からも、同じ 石が 見つかったのじゃ。' }),
    SN3('ふつう', 'グリーンランドでは、半分 欠けた 木の 円ばんも 見つかった。ふちに ギザギザが あるのじゃ。', { v: 'tl3', k: 'disc' }, { t2: '太陽の かげで 方位を 知る 道具だと いう 学者も、ちがうと いう 学者も おるのじゃ。' }),
    SN3('ふつう', 'コンピューターで、船の 旅を 1000回 ためした 学者も おるのじゃ。', { v: 'tl3', k: 'sim' }, { t2: '3時間ごとに 石で 北を たしかめれば、ほとんどの 船が 着いたそうじゃ。' }),
    SN3('ふつう', 'じゃが、バイキングの 船からは、まだ その 石は 見つかって おらん。', { v: 'tl3', k: 'sun', q: 1 }, { t2: '本当に 使って いたのかは、なぞの ままじゃ。' }),
    SN3('にっこり', '分かった 事と、まだ 分からん 事。方位の なぞは、まだ たくさん のこって おる。', { v: 'tl3', k: 'end' }, { t2: 'いつか ◯◯が とき明かすかも しれんのう。', te: 1, sb: 1, act: 'btn', b: 'クエストを 終える' }),
    { n: 29, id: 'bdg', sc: { v: 'badge', t1: 'クエスト3 クリア！', t2: '方位の 数字の バッジ' }, act: 'fin', se: 'badge' },
  ];
  K3.find(s => s.id === 'x16').t2 = 'ぼくも 初めは、270が どっちか まよったんだ。'; // 16番で外れた時の、班長の失敗談
  QUESTS.push(['クエスト3「方位の 数字」', K3, 2]);

  // ---- 自分で確かめる：正解の札がコンテの通りか、北が上の場所は無いか、札の向きに とびら／道があるか、枝のセリフの長さ
  [['T1', 90, 'エ'], ['T2', 180, 'イ'], ['T3', 270, 'ウ'], ['R1', 180, 'ア'], ['R3', 90, 'ウ'], ['R4', 0, 'イ'], ['R6', 270, 'ア']].forEach(q => ok(PL[q[0]].tags[at(q[0], q[1])] === q[2] && oki(q[0], q[1]) >= 0, q[0] + ' の ' + q[1] + '度の正解は ' + q[2]));
  ['T1', 'T2', 'T3', 'R1', 'R2', 'R3', 'R4', 'R6'].forEach(p => { const P = PL[p]; ok(P.N !== 0, '北が上：' + p); Object.keys(P.tags).forEach(a => ok(P.roads.includes(+a), '札の向きに道が無い：' + p)); });
  ok(TG[1] === '0度' && TG[3] === '90度' && TG[0] === '180度' && TG[2] === '270度', '28番の札のならび');
  ok(K3[K3.length - 1].n === 29, 'クエスト3は29番まで'); check(K3);
  K3.filter(s => s.f).forEach(s => [0, 1, 2, 3].forEach(v => { pick = { d2: v, p7: v % 3, q: v % 3 }; const q = s.f(), t = (q.t || '').replace(/<[^>]+>/g, ''); yk(q); ok(t.length <= 48, '長い：' + t); ok(VIEW[q.sc.v], '絵が無い'); ok(!q.act || ACT[q.act], 'することが無い'); })); pick = {};
  console.log('クエスト3の検査 ok');
})();
