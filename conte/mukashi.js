'use strict';
// コンパスクエスト 第2版：昔へ 行く じゅつ（T）・6つの ゲームで 共通の 物・ゲーム「王の 門の 番人」（M2）。コンテ＝docs/第2版_ミニゲームのコンテ.md
// ほかの ゲームは mukashi2.js（M1・M3・M5）と mukashi3.js（M4・M6）。どれも MK（この 下）の 部品を 使い、MK.add で 一覧に 入る
// 試しページ（try2.html）と 遊ぶ版（play.html）が 読みこむ。遊ぶ版で 行けるのは 裏ワザの 時だけ（版45。badge.js）。iPhone で 確かめたら だれでも 行ける ように する。
// コマの しくみと 絵の 部品は conte.js、持ち方の 絵（hold・pics）は q5.js の 物。記録（cq2）には 何も 書かない
(() => {
  Object.assign(PAL, { K: '#2b2f38', B: '#378ADD', A: '#8a8f98', G: '#4d6b57' }); // 昔の 人の 色（赤は はりと 北だけ なので 使わない）
  VO.yaku = [.75, 1.1]; VO.hanO = VO.han;
  const YEL = '#F8C830', YL = { bg: YEL, z: 10 }, WH = { c: '#fcfcfc', z: 9 }, NAVY = '#243042';
  const R = (c, x, y, a, b) => { g.fillStyle = c; g.fillRect(x, y, a, b); }, P = (c, p) => { g.fillStyle = c; g.beginPath(); p.forEach(q => g.lineTo(q[0], q[1])); g.fill(); };
  // ---- 昔の 人と 服
  const robe = c => ['....' + c.repeat(3) + 'ww' + c.repeat(3) + '....', '...' + c.repeat(4) + 'ww' + c.repeat(4) + '...', '..' + c.repeat(12) + '..'];
  CH.yaku = { name: '役人', c: 'A', bg: '#D1D1D1', my: 10, rows: ['.KKKKKKKKKKKKKK.', '.K..KKKKKKKK..K.', '....KKKKKKKK....', '...KKKKKKKKKK...', '..KKKKKKKKKKKK..'].concat(F8, robe('A')) };
  CH.hanO = Object.assign({}, CH.han, { rows: CH.han.rows.slice(0, 13).concat(robe('G')) }); // 当時の 服の 班長
  const wear = (F, c) => F.slice(0, 9).concat(['..' + c.repeat(3) + 'ww' + c.repeat(3) + '..', '..' + c.repeat(8) + '..', '...oo..oo...']), ME0 = wear(MEF, 'B'), HAN0 = wear(HANF, 'G');
  const kid = (F, x, y, s) => spr(F, x - 6 * s, y - 12 * s, s); // (x,y)＝足もと
  const bits = (rows, x, y, s) => rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (PAL[r[i]]) { const a = Math.round(x + i * s), b = Math.round(y + j * s); R(PAL[r[i]], a, b, Math.round(x + (i + 1) * s) - a, Math.round(y + (j + 1) * s) - b); } }); // spr は 整数の 大きさ だけ。はんぱな 大きさでも つぎ目が 出ない 形
  const man = (id, x, y, s, ex, t) => { // 昔の 人の 全身：顔の ドット絵 ＋ 体（色は CH の c。st＝しまの 服）
    const h = CH[id], c = h.c, w = h.st ? 'w' : c; face(h, ex, 0, t); g.imageSmoothingEnabled = false; g.drawImage($('pf'), x - 8 * s, y - 23 * s, 16 * s, 16 * s);
    bits(['..' + w.repeat(12) + '..', '.' + c.repeat(14) + '.', '.f' + w.repeat(12) + 'f.', '...' + c.repeat(10) + '...', '...' + w.repeat(10) + '...', '...' + c.repeat(10) + '...', '....oo....oo....'], x - 8 * s, y - 7 * s, s);
  };
  const top = (x, y, h, r, c) => { g.save(); g.translate(x, y); g.rotate(rad(h)); g.fillStyle = c; g.beginPath(); g.ellipse(0, r * .2, r * 1.4, r * .8, 0, 0, 7); g.fill(); disc(0, 0, r, '#2b2f38'); g.fillStyle = '#FAEEDA'; g.beginPath(); g.arc(0, 0, r - .5, rad(-155), rad(-25)); g.closePath(); g.fill(); R('#412402', -r * .5, -r * .82, 2, 3); R('#412402', r * .5 - 2, -r * .82, 2, 3); g.restore(); }; // 上から 見た 昔の 人
  // ---- 昔の 場所と 道具
  const hall = () => { R('#8a6a48', 0, 22, W, 114); for (let x = 14; x < W; x += 53) { R('#4d6b57', x, 20, 12, 118); R(YEL, x, 26, 12, 3); } R('#2b2f38', 0, 0, W, 22); R(YEL, 0, 19, W, 3); R('#C9A46B', 0, 136, W, 64); for (let i = 0; i < 5; i++) R('#B89058', 0, 146 + i * 13, W, 1); };
  const house = x => { P('#4d6b57', [[x - 84, 76], [x, 38], [x + 84, 76], [x + 66, 82], [x - 66, 82]]); R('#8a6a48', x - 62, 80, 124, 54); for (let k = 0; k < 4; k++) R('#5a4326', x - 58 + k * 36, 80, 8, 54); R('#2b2f38', x - 14, 98, 28, 36); R(YEL, x - 62, 80, 124, 3); };
  const board = (x, y, r) => { R('#412402', x - r - 4, y - r - 4, 2 * r + 8, 2 * r + 8); R('#BA7517', x - r, y - r, 2 * r, 2 * r); g.strokeStyle = '#854F0B'; g.lineWidth = 2; g.strokeRect(x - r + 7, y - r + 7, 2 * r - 14, 2 * r - 14); disc(x, y, r * .7, '#EF9F27'); disc(x, y, r * .7 - 3, '#D99A3E'); };
  const spoon = (x, y, s, a) => { g.save(); g.translate(x, y); g.rotate(rad(a)); disc(0, 4 * s, 11 * s, '#2b2f38'); g.fillStyle = '#5F5E5A'; g.beginPath(); g.ellipse(-2 * s, 3 * s, 6 * s, 7 * s, 0, 0, 7); g.fill(); g.fillStyle = '#2b2f38'; rr(g, -2.5 * s, -34 * s, 5 * s, 30 * s, 2 * s); g.fill(); g.restore(); }; // a＝えの 向き
  const at = (x, y, a, d) => [x + vx(a) * d, y + vy(a) * d];

  // ---- 体の 向き。センサーが 来ない 時は ボタンで 回す（ボタンの 分は conte.js の tick が Z.h に 足す）
  const G = { h: 150, ok: 0, miss: {}, done: [], n: 0 }; // h＝今の 向き（コマが かわっても 続ける）、ok＝1回で 当てた 数、done＝できた 向き
  const turn = () => { // 向きを 新しく して、この しゅんかんに 回った 分（右が ＋）を かえす。かたむいて いる 間は 数えない
    if (Z.h == null) Z.h = G.h; let d = Z.ph == null ? 0 : Z.h - Z.ph; const on = senOn();
    if (on && SEN.tilt) Z.ls = 0; else if (on) { const e = dif(SEN.h, Z.h); Z.h += e; if (Z.ls) d += e; Z.ls = 1; }
    if (Z.so !== on && Z.ctl) { Z.so = on; held = 0; Z.ctl(); } // センサーが 来たら ボタンを 引っこめる
    Z.ph = Z.h; G.h = Z.h; return d;
  };
  const flat = () => { const f = senOn() && SEN.tilt; if (f) lab('スマホを 平らに', CX, 12, { bg: YEL, z: 13 }); return f; };
  const hold = (l, d, v = 1) => { const b = btn(l, e => { if (!e.detail && Z.h != null) { Z.h += d * 45 * v; se('turn'); } }, ''); b.onpointerdown = () => { held = d * v; se('turn'); }; b.onpointerup = b.onpointerleave = b.onpointercancel = () => { held = 0; }; b.oncontextmenu = e => e.preventDefault(); return b; };
  const ask = () => { if (!SEN.asked && window.DeviceOrientationEvent) { const b = btn('スマホの 向きを 使う', senAsk, 'nx'); b.className = 'dk'; $('ctl').append(b); } }; // とちゅうの コマから 始めた 時
  const goOn = () => { const b = btn('次へ', next); b.className = 'on'; $('ctl').append(b); tapFn = next; }; // 次の 声は おした 処理の 中で 出す（iPhone）

  // ---- じゅつ：体ごと 1周（S.dir＝-1 左で 昔へ、1 右で 今へ）
  ACT.jutu = () => {
    Z.h = G.h; Z.tot = Z.wr = 0;
    Z.ctl = () => { $('ctl').innerHTML = ''; if (Z.fin) return goOn(); if (!senOn()) { $('ctl').append(hold(S.dir < 0 ? '時を もどす（おしつづける）' : '時を すすめる（おしつづける）', S.dir)); ask(); } };
    Z.so = senOn(); Z.ctl();
  };
  const town = h => { R('#B5D4F4', 0, 0, W, 134); R('#C9A46B', 0, 130, W, 70); for (let i = -1; i < 3; i++) house(nrm(-h * 2 + i * 180 + 200) % 720 - 160); }; // 昔の 中国の 町
  const pano = (h, old) => { // 体の まわりの けしき。回ると 横へ 流れる
    if (old) GM.old(h);
    else { R('#cfe3b4', 0, 0, W, 120); R('#97C459', 0, 112, W, 88); for (let i = 0; i < 12; i++) { const x = ((-h * 2 + i * 60 + i % 3 * 14) % 720 + 720) % 720 - 40, y = 104 + i % 4 * 7; R('#633806', x - 3, y, 6, 22); disc(x, y - 12, 20, '#3B6D11'); disc(x - 4, y - 16, 15, '#639922'); } }
  };
  VIEW.jutu = (sc, Z, t) => {
    const d = turn() * S.dir, bad = flat();
    if (!Z.fin) {
      Z.tot = Math.max(0, Z.tot + d); if (d > .05) Z.wr = 0; else if (d < 0 && Z.tot < 340) Z.wr -= d; // wr＝反対へ 回った 分
      if (Z.tot >= 350) { Z.fin = 1; Z.ft = t; held = 0; se('magic'); if (S.dir < 0) G.went = 1; Z.ctl(); }
    }
    const p = Z.fin ? 1 : Math.min(1, Z.tot / 350), q = S.dir < 0 ? p : 1 - p, y = Math.round(mix(2026, GM.yr, q) / 10) * 10;
    pano(Z.h, 0); g.globalAlpha = q; pano(Z.h, 1); g.globalAlpha = .75 * Math.min(1, 4 * p * (1 - p) + (p > .02 && p < 1 ? .2 : 0)); R('#26215C', 0, 0, W, H); // 今 → 昔へ かわる 間は むらさきの うず
    for (let k = 0; k < 70 && p > .02 && p < 1; k++) { const a = k * 23 + S.dir * Z.tot * 2, r = 14 + k * 1.7; R(k % 3 ? '#7F77DD' : YEL, CX + vx(a) * r, 112 + vy(a) * r * .8, 4, 4); } g.globalAlpha = 1;
    if (p < .03) { // 班長の お手本：足を 動かして 1周
      const a = S.dir * (Math.max(0, t % 5 - .6) / 3.4 > 1 ? 360 : Math.max(0, t % 5 - .6) / 3.4 * 360); disc(CX, 112, 58, 'rgba(250,238,218,.92)'); topv(CX, 112, a, 22, S.dir > 0 && GM.lead ? 'me' : 'han', 28, 0, 0, S.dir > 0 && PAL[GM.c || 'G']);
      g.save(); if (S.dir < 0) { g.translate(W, 0); g.scale(-1, 1); } carrow(CX, 112, 48, 20, 160); carrow(CX, 112, 48, 200, 340); g.restore(); lab('お手本：体ごと ' + (S.dir < 0 ? '左' : '右') + 'へ 1周', CX, 184, YL);
    } else {
      kid(q > .5 ? GM.me || ME0 : MEF, CX, 150, 6); g.strokeStyle = 'rgba(252,252,252,.5)'; g.lineWidth = 6; g.beginPath(); g.arc(CX, 114, 62, 0, 7); g.stroke();
      g.strokeStyle = YEL; g.lineWidth = 7; g.beginPath(); g.arc(CX, 114, 62, rad(-90), rad(-90 + S.dir * p * 360), S.dir < 0); g.stroke();
      if (Z.wr > 25) lab((S.dir < 0 ? '左' : '右') + 'へ 回って みよう', CX, 188, { bg: '#fcfcfc', z: 12 });
    }
    if (!bad) lab(q >= .99 ? GM.ago : q <= .01 ? '2026年' : y + '年', CX, 22, { bg: '#10141c', c: YEL, z: 20 });
  };

  // ---- さじを 指で はじく。止まると えが 本物の 南を 指す
  const BX = 120, BY = 100;
  ACT.hajiku = () => {
    Z.h = G.h; Z.w = 0; $('stage').style.touchAction = 'none'; Z.ctl = () => { $('ctl').innerHTML = ''; if (Z.fin) return goOn(); if (Z.go) return; $('ctl').append(btn('さじを はじく', () => spin(700), 'turn')); if (!senOn()) ask(); }; Z.so = senOn(); Z.ctl();
    const spin = w => { if (Z.go) return; Z.go = 1; Z.w = w; Z.pa = null; Z.ctl(); };
    Z.drag = { move(x, y) { if (Z.go || Z.a == null) return; const a = Math.atan2(x - BX, BY - y) / Math.PI * 180, n = performance.now(); if (Z.pa != null) { const e = dif(a, Z.pa); Z.a += e; Z.v = mix(Z.v || 0, e / Math.max(8, n - Z.pn) * 1000, .5); } Z.pa = a; Z.pn = n; },
      up() { if (Z.go || Z.pa == null) return; const v = Z.v || 0; se('turn'); spin((v < 0 ? -1 : 1) * Math.max(420, Math.min(1300, Math.abs(v)))); } }; // 弱く はじいても 1周は 回る
  };
  VIEW.saji = (sc, Z, t) => {
    turn(); const S0 = 180 - Z.h, dt = Math.min(.5, t - (Z.lt || t)); Z.lt = t; if (Z.a == null) Z.a = S0 + 130; // 始めは 南では ない 所で 止まって いる（まさつ）
    if (Z.fin) Z.a += dif(S0, Z.a) * Math.min(1, dt * 10); else if (Z.go) for (let e = dt; e > 0 && !Z.fin; e -= .02) { const dt = Math.min(e, .02), d = dif(S0, Z.a); Z.w += (430 * Math.sin(rad(d)) - Z.w * (Math.abs(Z.w) > 300 ? .8 : 2)) * dt; Z.a += Z.w * dt; Z.st = Math.abs(Z.w) < 14 && Math.abs(d) < 5 ? (Z.st || 0) + dt : 0; if (Z.st > .3) { Z.fin = 1; Z.ft = t; se('good'); Z.ctl(); } } // 細かく 分けて 計算（絵の おそい 機種でも 同じ 速さで 止まる）
    hallTop(-Z.h); board(BX, BY, 78); const k = senOn() && SEN.tilt ? 12 + Math.sin(t * 9) * 3 : 0; spoon(BX + k, BY + k, 1.9, Z.a);
    if (Z.fin) { const q = at(BX, BY, Z.a, 72), l = at(BX, BY, Z.a, 90); glow(q[0], q[1], 6 + Math.sin(t * 5), YEL, .9); lab('南', Math.max(14, Math.min(W - 14, l[0])), Math.max(10, Math.min(H - 10, l[1])), { bg: YEL, z: 13 }); }
    else if (!Z.go) { const a = t % 1.6 / 1.6, q = at(BX, BY, Z.a + 20 + a * 60, 60); spr(HAND, q[0] - 4, q[1], 3); lab('指で くるっと', BX, 188, YL); } else lab('止まるまで 待とう', BX, 188, YL);
    flat();
  };
  const hallTop = r => { R('#C9A46B', 0, 0, W, H); g.save(); g.translate(CX, CY); g.rotate(rad(r)); g.fillStyle = '#B89058'; for (let y = -170; y < 170; y += 17) g.fillRect(-170, y, 340, 2); g.restore(); }; // ゆかの 板。体を 回すと ゆかが 回って 見える

  // ---- お題：体を 向けて［ここだ］。向きの わくは 出さない
  const DIR = { 180: '南', 90: '東', 270: '西', 0: '北' };
  ACT.muku = () => {
    Z.h = G.h; if (!G.t0) G.t0 = performance.now(); const miss = () => { G.miss[S.d] = 1; };
    Z.ctl = () => {
      $('ctl').innerHTML = ''; if (!senOn()) row(hold('↺ 左へ 回る', -1), hold('右へ 回る ↻', 1));
      const go1 = btn('ここだ', () => { if (senOn() && SEN.tilt) return; const hit = Math.abs(dif(Z.h, S.d)) <= (S.tol || 25); if (S.got) S.got(Z); se(hit ? 'good' : 'bad'); if (hit) { if (!G.miss[S.d]) G.ok++; G.done.push(S.d); if (G.done.length === 4) G.sec = Math.round((performance.now() - G.t0) / 1000); } else miss(); go(idx(hit ? S.hit : S.miss)); }, ''), dk1 = btn('わからない', () => { miss(); dunno(); }, 'nx');
      dk1.className = 'dk'; go1.style.flex = '2'; row(go1, dk1); // 横に ならべる（小さい 画面で はみ出さない）
      if (!senOn()) ask();
    };
    Z.so = senOn(); Z.ctl();
  };
  VIEW.mban = (sc, Z, t) => {
    if (sc.k === 'q') { // 自分の 図（上が きみの 前）。板の さじは いつも 南を 指す
      turn(); if (S.t2 && !line2(Z, t)[0]) return plan(G.done, null, t, 1);
      hallTop(-Z.h); board(CX, 66, 50); spoon(CX, 66, 1.25, 180 - Z.h); topv(CX, 156, 0, 20, 'me', 25, 0, 0, PAL.B); lab('上が きみの 前', 196, 188, { bg: '#FAEEDA', z: 9 }); flat(); return;
    }
    // お手本：北を 向くと 後ろが 南（え）。そこから お題の 向きへ 回る
    const N = 35, d = sc.d, x = 156, y = 104, u = sm((t - 2.6) / 1.4), h = N + (d === 270 ? -90 : d) * u, a = at(x, y, N + 180, 62), f = at(x, y, h, 58);
    hallTop(12); board(52, 104, 40); spoon(52, 104, 1, N + 180); disc(x, y, 50, 'rgba(250,238,218,.85)'); dots(x, y, N + 180, 50, '#BA7517'); topv(x, y, h, 20, 'han', 26, 0, 0, PAL.G);
    const e = at(52, 104, N + 180, 48); glow(e[0], e[1], 5, YEL, .8); lab('え＝南', e[0], e[1] + 14, YL); lab('南', a[0], a[1], YL);
    if (t < 2.6) lab('北を 向くと、後ろが 南', CX, 14, { bg: '#fcfcfc', z: 11 }); else if (u >= 1) { lab('前が ' + DIR[d], CX, 14, { bg: '#fcfcfc', z: 12 }); lab(DIR[d], f[0], f[1], d ? YL : { bg: '#E24B4A', c: '#fcfcfc', z: 10 }); }
  };
  // 上から 見た 広間。done＝もう いる 人、now＝今 来た 人、q＝北の 番人の 場所に「？」。N＝絵の 中の 北の 向き（画面の 上に しない）
  function plan(done, now, t, q) {
    const N = 300; hallTop(0); R('#8a6a48', 24, 14, 192, 172); R('#DBBE86', 34, 24, 172, 152); const s = at(CX, CY, N + 180, 74);
    dots(CX, CY, N + 180, 62, '#BA7517'); lab('南', s[0], s[1], { bg: YEL, z: 12 });
    g.save(); g.translate(CX, CY); g.rotate(rad(N + 180)); R(YEL, -17, -14, 34, 32); R('#BA7517', -17, 14, 34, 6); g.restore(); // いす
    [180, 90, 270, 0].forEach(d => { if (!done.includes(d) && !(q && d === 180)) return; const w = d === now ? 1 : 0, p = d === 180 ? [CX, CY] : at(CX, CY, N + d, d ? 58 : 36); if (w) glow(p[0], p[1], 17 + Math.sin(t * 5), YEL, .5); top(p[0], p[1], N + d, d === 180 ? 13 : 11, d === 180 ? '#7F77DD' : '#8a8f98'); if (w) lab(d === 180 ? '王さま' : DIR[d] + 'の 番人', p[0], p[1] - 22, { bg: '#FAEEDA', z: 10 }); });
    if (q) { const p = at(CX, CY, N, 44); glow(p[0], p[1], 13 + Math.sin(t * 4), YEL, .6); lab('？', p[0], p[1], { z: 20 }); lab('王さま', CX + 4, CY + 26, { bg: '#FAEEDA', z: 9 }); }
  }
  VIEW.hiro = (sc, Z, t) => plan(sc.all ? [180, 90, 270, 0] : G.done, sc.d, t);
  VIEW.mukashi = (sc, Z, t) => {
    const k = sc.k;
    if (k === 'top') { R(NAVY, 0, 0, W, H); lab('試しページ', CX, 14, { c: YEL, z: 12 }); lab('昔へ 行く ゲーム', CX, 34, { c: '#fcfcfc', z: 14 }); GAMES.forEach((m, i) => { const x = 44 + i % 3 * 76, y = 78 + (i / 3 | 0) * 76; R('#10141c', x - 34, y - 30, 68, 68); m.ic(x, y, t); lab(m.no + '　' + m.ago.replace('ほど', '').replace('あまり', ''), x, y + 30, { c: '#B4B2A9', z: 8 }); }); }
    if (k === 'tsuita') { pano(200, 1); R('#B5D4F4', 0, 0, W, 134); house(CX); kid(ME0, 84, 188, 6); kid(HAN0, 160, 188 - Math.abs(Math.sin(t * 5)) * 4, 6); lab(GM.ago + 'の 中国', CX, 16, YL); }
    if (k === 'isu') { hall(); R('#854F0B', 98, 62, 44, 90); R(YEL, 94, 56, 52, 8); R('#7F77DD', 104, 70, 32, 40); R('#BA7517', 92, 112, 56, 12); R('#854F0B', 92, 124, 7, 34); R('#854F0B', 141, 124, 7, 34); const x = Math.sin(t * 1.4) * 16; man('yaku', 44 + x, 188, 3, 'こまった', t); man('yaku', 200 - x, 180, 2.4, 'こまった', t + 1); lab('？', CX, 42, { bg: '#378ADD', c: '#fcfcfc', z: 15 }); }
    if (k === 'saji') { hall(); const u = sm(t / 3), a = 62 - 900 * (1 - u) ** 2; board(148, 116, 58); spoon(148, 116, 1.45, a); if (u >= 1) { const q = at(148, 116, 62, 55), l = at(148, 116, 62, 76); glow(q[0], q[1], 6 + Math.sin(t * 5), YEL, .9); lab('南', l[0], l[1] - 4, { bg: YEL, z: 13 }); } man('yaku', 38, 188, 3, 'にっこり', t); }
    if (k === 'maki') { const two = line2(Z, t)[0]; R(NAVY, 0, 0, W, H); R('#E9D9B0', 18, 26, 204, 116); R('#B89C66', 10, 20, 10, 128); R('#B89C66', 220, 20, 10, 128); R('#B89C66', 119, 34, 2, 100); lab('本当', 68, 42, YL); lab('そうぞう', 172, 42, { bg: '#B5D4F4', z: 10 });
      R('#FAEEDA', 46, 58, 44, 54); for (let i = 0; i < 5; i++) R(i === 2 ? '#412402' : '#C89B5A', 52 + i * 7, 64, 3, 42); lab('古い 本に 1行', 68, 126, { z: 9 }); if (two) { board(172, 88, 26); spoon(172, 88, .62, 62); lab('形と 使い方 ？', 172, 128, { z: 9 }); } kid(MEF, 98, 196, 3); kid(HANF, 142, 196, 3); }
    if (k === 'kekka') { R('#10141c', 0, 0, W, H); GM.res(t); }
  };

  // ---- 向きを 合わせて たもつ（ほかの ゲーム）。S.d＝向き、tol＝わく、sec＝秒。stay＝外れて いる 間は 止まるだけ（無ければ へる）。lap＝向きは 決めず、この 度だけ 回れば よい
  ACT.awase = () => { Z.h = G.h; Z.kp = Z.wb = Z.tot = 0; Z.ctl = () => { $('ctl').innerHTML = ''; if (Z.fin) return goOn(); if (!senOn()) { row(hold('↺ 左へ 回る', -1, S.v), hold('右へ 回る ↻', 1, S.v)); ask(); } }; Z.so = senOn(); Z.ctl(); };
  const keep = (Z, t) => { // 毎コマ 呼ぶ。かえすのは 今の ずれ（右が ＋）
    const d = turn(), dt = Math.min(.5, t - (Z.lt || t)), e = S.d == null ? 0 : dif(Z.h, S.d); Z.lt = t; if (flat() || Z.fin || Z.kp == null) return e;
    if (S.lap) Z.tot += Math.abs(d); else if (Math.abs(e) <= S.tol) { Z.kp += dt; Z.wb += Math.abs(e) * dt; } else if (!S.stay) Z.kp = Math.max(0, Z.kp - dt * 2);
    if (S.lap ? Z.tot >= S.lap : Z.kp >= S.sec) { Z.fin = 1; Z.ft = t; held = 0; se('good'); if (S.got) S.got(Z, t); Z.ctl(); } return e;
  };
  const ring = (x, y, r, p) => { g.lineWidth = 5; g.strokeStyle = 'rgba(16,20,28,.35)'; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); if (p > 0) { g.strokeStyle = YEL; g.beginPath(); g.arc(x, y, r, rad(-90), rad(-90 + 360 * Math.min(1, p))); g.stroke(); } }; // たもった 分だけ のびる 輪

  // ---- コマの 共通の 所。seq＝1つの ゲームの 流れ（0番は 一覧。遊ぶ版では 始まりの 画面）
  const GAMES = [], K = k => ({ v: 'mukashi', k });
  const seq = () => { const L = [], F = (who, ex, t, sc, o) => L.push(Object.assign({ n: L.length, who, ex, t, sc }, o)); if (PLAY) L.push(QUESTS[0][1][0]); else F(undefined, undefined, undefined, K('top'), { act: 'mtop', ms: null }); return [L, F]; };
  const iku = F => { // 昔へ 行く。持ち方の 2コマは 初めての 1回だけ
    F('han', 'ふつう', '立って やるよ。まわりの 物から はなれて 立とう。', { v: 'pics', k: 'stand' }, { act: 'btn', b: '立った', sen: 1 });
    if (!G.went) { F('han', 'ふつう', 'スマホは おへその 前。おぼんのように 平らに 持つよ。', { v: 'hold', k: 'how' }, { act: 'btn', b: '平らに 持った' }); F('han', 'ふつう', 'スマホの 頭は 前へ。画面は 上だよ。', { v: 'pics', k: 'top' }, { act: 'btn', b: 'できた' }); }
    F('sen', 'おどろき', 'では、時の じゅつじゃ。体ごと ゆっくり 左へ 1周 回って くれんか。', { v: 'jutu' }, { id: 'iku', act: 'jutu', dir: -1 });
  };
  const kaeru = F => F('sen', 'ふつう', 'そろそろ じゅつが とけるのじゃ。右へ 1周 回って くれんか。', { v: 'jutu' }, { id: 'kaeru', act: 'jutu', dir: 1, ms: null });

  // ---- コマ。order＝お題の 順。again＝もう 1回（順が かわり、1つごとに さじを はじき直す）
  const MS = ['ミッション：さじで 南を 知る。', 'さじを 指で はじいて、止まるまで 待とう。'];
  const TX = { 180: ['王さまは 南を 向いて すわります。同じ 向きに 立って くださいませ。'], 90: ['東の 門の 番人は、東を 向いて 立ちます。'], 270: ['西の 門の 番人は、西を 向いて 立ちます。'], 0: ['王さまの 後ろを 守る 番人。', '王さまと せなか合わせに 立ちます。'] };
  const build = (order, again) => {
    const [L, F] = seq(), flick = id => F(undefined, undefined, undefined, { v: 'saji' }, { id, ms: MS, act: 'hajiku' });
    iku(F);
    F('hanO', 'おどろき', 'わっ、ぼくたちの 服が かわってる！', K('tsuita'), { se: 'sur' });
    F('sen', 'ふつう', '向こうの 人には、その 時代の 子どもに 見えるのじゃ。話も 通じるぞ。', K('tsuita'));
    F('yaku', 'こまった', '王さまの いすを 置く 日で ございます。向きを まちがえると たいへんです。', K('isu'));
    F('yaku', 'にっこり', 'この さじを 板の 上で 回します。止まった 時、えの 先が 南で ございます。', K('saji'));
    flick('m3');
    order.forEach((d, i) => {
      if (again && i) flick('f' + i); const pre = ['1つめ。', '2つめ。', '3つめ。', '最後に、'][i], T = TX[d];
      F('yaku', 'ふつう', pre + T[0], { v: 'mban', k: 'q' }, { id: 'q' + i, ms: null, act: 'muku', d, ok: 0, hit: 'k' + i, miss: 'x' + i, t2: T[1] });
      F('hanO', 'ふつう', 'おしい。ぼくが やるよ。さじの えと、ぼくの 体を 見て みよう。', { v: 'mban', k: 'te', d }, { id: 'x' + i, act: 'btn', b: 'もう 1回 やって みる', to: 'q' + i });
      F(undefined, undefined, undefined, { v: 'hiro', d }, { id: 'k' + i, act: 'btn', b: '次へ' });
    });
    F('yaku', 'おどろき', 'みごとで ございます！ 王さまの まわりが、ぴたりと そろいました。', { v: 'hiro', all: 1 }, { se: 'clear' });
    if (!again) {
      kaeru(F);
      F('sen', 'ふつう', '南を 指す さじは、古い 本に 1行 出て くるだけじゃ。本物は 見つかって おらん。', K('maki'), { t2: '形も 使い方も、後の 人の そうぞうじゃ。さじでは ないと 言う 学者も おる。' });
    }
    F(undefined, undefined, undefined, K('kekka'), { act: 'mend' });
    return L;
  };
  const mix4 = () => { let o = [180, 90, 270, 0]; const p = o.join(); while (o.join() === p) o = o.map(d => [Math.random(), d]).sort((a, b) => a[0] - b[0]).map(q => q[1]); return o; };
  // ゲームの 一覧。ago＝いつ、yr＝じゅつの 終わりの 年、old(h)＝昔の けしき、c・me・lead＝昔の 服の 色・昔の 服の きみ・いっしょに 行くのが リーダーか、ic＝一覧の 小さい 絵、build(again)＝コマ、at＝［もう 1回］の 始まり、res＝結果の 絵、chk＝検査で ためす 作り方（無ければ 1回め・2回め）
  let GM = null; const add = m => { GAMES.push(m); GAMES.sort((a, b) => a.no - b.no); };
  const reset = n => { G.ok = 0; G.miss = {}; G.done = []; G.t0 = G.sec = 0; G.bx = 2; G.n = n; };
  const run = (m, again) => { GM = m || GAMES[0]; reset(again ? G.n + 1 : 0); ST = GM.build(again); BG0 = 0; pick = {}; go(!m ? 0 : again ? idx(GM.at) : 1); };
  add({ no: 2, name: '王の 門の 番人', ago: '1900年 あまり 前', yr: 100, old: town, at: 'm3', ic: (x, y, t) => { board(x, y - 6, 18); spoon(x, y - 6, .5, 62 + Math.sin(t) * 8); }, build: again => build(again ? mix4() : [180, 90, 270, 0], again), chk: () => [build([180, 90, 270, 0]), build([0, 270, 90, 180], 1)],
    res: t => { lab('1回で 当てた 数', CX, 34, { c: YEL, z: 13 }); lab(G.ok + '／4', CX, 78, { c: '#fcfcfc', z: 40 }); for (let i = 0; i < 4; i++) { const x = 60 + i * 40; if (i < G.ok) glow(x, 126, 9 + Math.sin(t * 4 + i), YEL, 1); else disc(x, 126, 9, '#4a5263'); } if (G.n && G.sec) lab('4つ 当てるまで ' + G.sec + '秒', CX, 164, { c: '#fcfcfc', z: 13 }); } });
  ACT.mtop = () => { for (let i = 0; i < GAMES.length; i += 2) row(...GAMES.slice(i, i + 2).map(m => { const b = btn(m.no + ' ' + m.name, () => { senAsk(); run(m); }); b.style.cssText = 'font-size:15px;padding:4px 2px'; return b; })); };
  ACT.mend = () => { const a = btn('もう 1回', () => run(GM, 1)); a.className = 'on'; row(a, PLAY ? btn('ゲームを 終える', () => MK.home()) : btn('最初へ', () => run())); if (GM.more) $('ctl').append(btn(...GM.more)); };
  const test = () => { GAMES.forEach(m => { GM = m; (m.chk ? m.chk() : [m.build(), m.build(1)]).forEach(check); }); console.log('昔へ 行く ゲームの検査 ok（' + GAMES.length + '）'); }, boot = () => { test(); run(); }; // 全部の ファイルを 読んだ 後に 呼ぶ（遊ぶ版は badge.js が test だけ 呼ぶ）
  window.MK = { G, run, add, test, boot, games: GAMES, YEL, YL, NAVY, R, P, robe, wear, bits, kid, man, top, ME0, HAN0, hall, house, town, board, at, turn, flat, hold, ask, goOn, keep, ring, K, seq, iku, kaeru };
})();
