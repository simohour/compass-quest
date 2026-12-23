'use strict';
// コンパスクエスト 第2版：昔へ 行く ゲーム 4「しんかつの 天文台」・6「鉄を さがす 地図の 隊」と「うちの はんにん さがし」。コンテ＝docs/第2版_ミニゲームのコンテ.md
// 試しページ（try2.html）と 遊ぶ版（play.html）が 読みこむ。部品は mukashi.js と mukashi2.js の MK
(() => {
  const { G, YEL, YL, NAVY, R, P, robe, wear, kid, man, top, HAN0, ME0, turn, flat, hold, ask, goOn, keep, ring, seq, iku, kaeru, WH, CR, BL, ex, pt, V, wearP, beard, side, maki, night, OS, DJ } = MK;
  Object.assign(PAL, { T: '#a0682e' }); const WT = { c: '#fcfcfc', z: 11 }, RED = '#E24B4A';
  Object.assign(CH, {
    shin: { name: 'しんかつ', bg: '#FAC775', my: 10, c: 'T', rows: ['....KKKKKKKK....', '....KKKKKKKK....', '....KKKKKKKK....', '...KKKKKKKKKK...', '..KKKKKKKKKKKK..'].concat(beard(F8, 'K'), robe('T')) },
    ino: { name: 'いのう', bg: '#C0DD97', my: 10, c: 'G', rows: ['.......tt.......', '.....tututt.....', '...ttututututt..', '.ttututututututt', 'tutututututututu', '.oeffffffffffeo.', '.oeffffffffffeo.'].concat(F8.slice(2), robe('G')) }, // 顔は クエスト6の 話（q5.js）と 同じ
    leadT: wearP('lead', 'T'), meT: wearP('me', 'T'), meG: wearP('me', 'G'),
  });
  CH.tai = { my: 10, c: 'm', rows: CH.ino.rows.slice(0, 5).concat(F8, robe('m')) };
  Object.assign(VO, { shin: [.85, .95], ino: [.6, .95], leadT: VO.lead, meT: VO.me, meG: VO.me });
  const MET = wear(MEF, 'T'), MEG = wear(MEF, 'G');

  // ======== 4 しんかつの 天文台。スマホの 北＝はりの 北。星の 北は そこから 右へ 8度（東京の ずれ）。昔の 画面に 度は 出さない
  const HN = 8, C0 = [CX, 84], LO = [CX + 18, 106], LR = Math.hypot(18, 22), LA = Math.atan2(-18, 22) / Math.PI * 180; // つつの まん中、星の 輪の まん中・大きさ・始めの 向き
  const tube = (x, y, r) => { g.save(); R('#10141c', 0, 0, W, H); disc(x, y, r + 8, '#854F0B'); disc(x, y, r + 5, '#BA7517'); disc(x, y, r, '#1b2740'); g.beginPath(); g.arc(x, y, r, 0, 7); g.clip(); }; // 使ったら g.restore()
  const bg = dx => { for (let i = 0; i < 40; i++) R('#B4B2A9', nrm(hsh(i, 6) * 360 + dx) % 360 - 20, hsh(i, 7) * 170, 1, 1); };
  const dai = () => { night(H, 70); R('#5a4326', 0, 158, W, 42); R('#8a6a48', 0, 158, W, 4); }; // 天文台の 上
  const kiso = (x, y, r, t) => { g.lineWidth = 4; [['#BA7517', 1], ['#EF9F27', .38], ['#854F0B', .75]].forEach((q, i) => { g.strokeStyle = q[0]; g.beginPath(); g.ellipse(x, y, r, r * q[1], i * .9, 0, 7); g.stroke(); }); g.save(); g.translate(x, y); g.rotate(rad(-32)); R('#854F0B', -r - 8, -4, r * 2 + 16, 8); R(YEL, r + 4, -5, 5, 10); g.restore(); R('#633806', x - 3, y + r, 6, 20); R('#633806', x - 18, y + r + 16, 36, 5); };
  const loop = (x, y, r, a) => { g.strokeStyle = '#85B7EB'; g.lineWidth = 2; g.setLineDash([4, 4]); g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); g.setLineDash([]); const s = pt(x, y, a, r); star5(s[0], s[1], 7, 1); };
  const hari = (x, y, L, a, dip) => { g.save(); g.translate(x, y); g.rotate(rad(a)); if (dip) g.scale(1, 1); P(RED, [[0, -L], [4, 0], [-4, 0]]); P('#B4B2A9', [[0, L], [4, 0], [-4, 0]]); g.restore(); };
  const waku = () => { R('#2c2417', 0, 0, W, H); R('#4a3a28', 0, 160, W, 40); R('#8a6a48', 34, 12, 172, 6); R('#8a6a48', 34, 12, 6, 150); R('#8a6a48', 200, 12, 6, 150); }; // はりを つるす わく
  const D7 = [[206, 150], [180, 138], [158, 132], [134, 134], [126, 156], [98, 160], [94, 136]], PO = [D7[6][0] + (D7[6][0] - D7[5][0]) * 5, D7[6][1] + (D7[6][1] - D7[5][1]) * 5]; // 7つ星（「北の ずれ」18番と 同じ 場所）と 北極星
  const TEN = V('ten', {
    tsuita: (sc, Z, t) => { dai(); kiso(CX, 74, 40, t); kid(MET, 70, 192, 6); man('leadT', 172, 192 - Math.abs(Math.sin(t * 5)) * 3, 3, 'おどろき', t); lab('900年 あまり 前の 中国', CX, 14, YL); },
    yoi: (sc, Z, t) => { dai(); kiso(160, 80, 42, t); man('shin', 56, 190, 3.4, 'にっこり', t); for (let i = 0; i < 9; i++) { R('#E9D9B0', 178 + i % 3 * 2, 186 - i * 5, 44, 4); R('#B89C66', 178 + i % 3 * 2, 189 - i * 5, 44, 1); } lab('図の 山', 200, 134, CR); lab('つつ', 206, 52, CR); },
    mado: (sc, Z, t) => { const e = keep(Z, t), x = CX - e * 3; tube(CX, 78, 36); bg(-Z.h * 3); star5(x, 78, 9 + Math.sin(t * 4), 1); g.restore(); if (Math.abs(x - CX) > 36) lab(x < CX ? '← 星' : '星 →', x < CX ? 40 : W - 40, 78, { c: YEL, z: 14 }); lab('つつの 中', CX, 24, CR); ring(CX, 78, 50, Z.fin ? 1 : Z.kp / S.sec); topv(CX, 172, 0, 15, 'me', 0, 0, 0, PAL.T); R('#BA7517', CX - 4, 128, 8, 26); lab('上から 見た きみ', 52, 180, CR); flat(); },
    fukeru: (sc, Z, t) => { // Z.yo＝夜の 進み 0〜1、Z.tr＝つつの 太さ。広げた 後は 星が ひと回り
      const dt = Math.min(.2, t - (Z.lt || t)); Z.lt = t; if (Z.st === 0 && held) Z.yo = Math.min(1, Z.yo + dt * .5); if (Z.st === 0 && Z.yo >= 1) { Z.st = 1; held = 0; se('fade'); Z.ctl(); } if (Z.st === 2) { Z.ro = Math.min(1, Z.ro + dt * .5); if (Z.ro >= 1 && !Z.fin) { Z.fin = 1; se('good'); Z.ctl(); } }
      const r = Z.tr || 36, k = (Z.yo || 0) * 130 + (Z.ro || 0) * 360, s = pt(LO[0], LO[1], LA + k, LR); tube(C0[0], C0[1], r); bg(0); g.strokeStyle = '#85B7EB'; g.lineWidth = 2; g.beginPath(); g.arc(LO[0], LO[1], LR, rad(LA - 90), rad(LA - 90 + Math.min(360, k))); g.stroke(); star5(s[0], s[1], 8, 1); g.restore();
      if (Z.st === 1) { if (Math.hypot(s[0] - C0[0], s[1] - C0[1]) > r) { g.globalAlpha = .5; star5(s[0], s[1], 5, 1); g.globalAlpha = 1; } const q = pt(C0[0], C0[1], 60, r + 6), d = drg ? 0 : t * 10 % 12; glow(q[0], q[1], 6, YEL, .8); spr(HAND, q[0] - 4 + d, q[1] - 4 - d * .5, 3); } lab(Z.fin ? '広い つつなら 入る' : Z.st === 1 ? 'ふちを 外へ 引っぱる' : Z.st === 2 ? '星が まわるよ' : '夜を 進めよう', CX, 188, Z.fin ? YL : CR); },
    doko: (sc, Z, t) => { tube(C0[0], C0[1], 74); bg(0); loop(LO[0], LO[1], LR, LA + t * 40); if (sc.ok) { glow(LO[0], LO[1], 6 + Math.sin(t * 5), YEL, 1); } g.restore(); if (sc.x) { arrowIn(t); } if (Z.ng && t < Z.ng) lab('そこも 動いて いるよ', CX, 190, WH); else lab(sc.ok ? 'ここだけ 動かない' : '動かない 所は どこ？', CX, 190, YL); },
    hoshi: (sc, Z, t) => { night(H, 60); R('#4a3a28', 0, 150, W, 50); loop(148, 54, 26, t * 40); const a = Math.atan2(148 - 112, -(54 - 168)) / Math.PI * 180, u = sm(t / 1.5); dots(112, 168, a, 118 * u, YEL); glow(148, 54, 5, YEL, 1); topv(112, 168, a, 18, 'me', 0, 0, 0, PAL.T); lab('星の 北', 196, 54, YL); man('leadT', 40, 194, 2.6, 'にっこり', t); },
    rou: (sc, Z, t) => { // ろうを はりへ。まん中で ないと かたむく
      waku(); const x = Z.wx, k = x == null ? 0 : Math.max(-26, Math.min(26, (x - CX) * .6)); Z.tl = (Z.tl || 0) + (k - (Z.tl || 0)) * .12; R('#F1EFE8', x == null ? CX : x, 18, 1, 62); g.save(); g.translate(x == null ? CX : x, 84); g.rotate(rad(-Z.tl)); g.translate(CX - (x == null ? CX : x), 0); hari(0, 0, 56, -90); g.restore(); if (x == null && Z.wg !== 1) { glow(CX, 84, 8 + Math.sin(t * 4) * 2, YEL, .5); }
      const w = Z.pg || (x == null ? [66, 140] : [x, 84]); disc(w[0], w[1], 7, '#FAEEDA'); disc(w[0] - 2, w[1] - 2, 2, '#fcfcfc'); if (x == null && !Z.pg) { spr(HAND, 66, 144 - Math.abs(Math.sin(t * 3)) * 6, 3); lab('ろう', 46, 132, CR); } lab('まゆの 糸', 156, 40, CR); lab(Z.fin ? 'まん中なら 平ら' : x != null ? 'かたむいた。まん中に 付けよう' : 'ろうを はりの まん中へ', CX, 188, Z.fin ? YL : WH); },
    sizuka: (sc, Z, t) => { // Z.A＝ゆれの 大きさ（度）。手が 動くと 大きく、静かだと 小さく なる
      const d = turn(), dt = Math.min(.2, t - (Z.lt || t)); Z.lt = t; const bad = flat(); if (Z.A != null && !Z.fin && dt > 0) { const v = Math.abs(d) / dt; Z.A = Math.min(40, Z.A * Math.exp(-dt * .45) + Math.max(0, v - 5) * dt * .7 + (bad ? 30 * dt : 0) + (sc.w && Math.sin(t * .9) > .6 && t < 12 ? 14 * dt : 0)); if (Z.A < 3) { Z.fin = 1; G.sec = Math.round(t); se('good'); Z.ctl(); } }
      const A = Z.fin ? 0 : Z.A || 0; waku(); R('#F1EFE8', CX, 18, 1, 76); hari(CX, 94, 52, -Z.h + A * Math.sin(t * 3.4)); disc(CX, 94, 5, '#FAEEDA'); if (sc.w && Math.sin(t * .9) > .6 && t < 12) for (let i = 0; i < 3; i++) R('#B5D4F4', 46 + (t * 90 + i * 50) % 130, 50 + i * 26, 22, 2); lab(Z.fin ? '止まった！' : 'そっと、動かさない', CX, 176, Z.fin ? YL : WH); R('#10141c', 60, 188, 120, 7); R(Z.fin ? YEL : '#85B7EB', 61, 189, 118 * (1 - A / 40), 5); if (bad) flat(); },
    dochi: (sc, Z, t) => { // 絵の 中の 星の 北＝20（上に しない）。はりは 少し 左
      const N = 20, x = 112, y = 158; R('#2c2417', 0, 0, W, H); const a = pt(x, y, N, 130), b = pt(x, y, N - 10, 112); dots(x, y, N, 122, YEL); star5(a[0], a[1], 8, 1); lab('星の 北', a[0] + 34, a[1] + 2, YL); g.save(); g.translate(x, y); g.rotate(rad(N - 10)); P(RED, [[0, -104], [6, -40], [-6, -40]]); P('#B4B2A9', [[0, 26], [6, -40], [-6, -40]]); g.restore(); disc(b[0] + 9, b[1] + 72, 0, YEL); lab('はりの 北', b[0] - 36, b[1] + 4, { bg: RED, c: '#fcfcfc', z: 10 }); man('leadT', 206, 194, 2.6, 'ふつう', t); if (sc.s) { const s = pt(x, y, N + 170, 34); lab('南の はし', s[0] - 34, s[1], CR); } },
    kaku: (sc, Z, t) => { R('#2c2417', 0, 0, W, H); R('#633806', 0, 128, W, 72); man('shin', 60, 176, 4, 'にっこり', t); R('#E9D9B0', 124, 74, 96, 104); const n = Math.min(24, t * 6); for (let i = 0; i < n; i++) R(i > n - 3 ? '#EF9F27' : '#412402', 206 - (i / 8 | 0) * 28, 84 + i % 8 * 11, 9, 7); const i = Math.floor(Math.min(23, n)), x = 210 - (i / 8 | 0) * 28, y = 88 + i % 8 * 11; g.save(); g.translate(x, y); g.rotate(.5); R('#BA7517', -2, -34, 4, 28); R('#2b2f38', -3, -8, 6, 10); g.restore(); lab('本に のこる', 172, 60, YL); },
    kyou: (sc, Z, t) => { night(H, 50); g.strokeStyle = 'rgba(252,252,252,.4)'; g.lineWidth = 1; g.beginPath(); D7.concat([D7[3]]).forEach(p => g.lineTo(p[0], p[1])); g.stroke(); D7.forEach((p, i) => disc(p[0], p[1], i > 4 ? 3.5 : 2, i > 4 ? YEL : '#fcfcfc')); const a = D7[5], b = D7[6], u = Z.fin ? 5 : Z.u7 || 0, e = [b[0] + (b[0] - a[0]) * u, b[1] + (b[1] - a[1]) * u]; g.strokeStyle = YEL; g.lineWidth = 2; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(e[0], e[1]); g.stroke(); for (let i = 1; i <= u + .01; i++) disc(b[0] + (b[0] - a[0]) * i, b[1] + (b[1] - a[1]) * i, 2.5, YEL);
      if (Z.fin) { star5(PO[0], PO[1], 9 + Math.sin(t * 4), 1); lab('北極星', PO[0] + 40, PO[1], YL); } else { glow(e[0], e[1], 6 + Math.sin(t * 5), YEL, .8); if (!drg) spr(HAND, e[0] - 2, e[1] - (t * 14 % 20), 3); lab('のばした 数 ' + Math.floor(u) + '／5', 172, 40, WT); } lab('先の 2つ', 58, 152, CR); },
    maki: (sc, Z, t) => { maki(); const two = line2(Z, t)[0]; for (let i = 0; i < 6; i++) { R('#FAEEDA', 42 + i * 3, 92 - i * 4, 40, 24); R('#C89B5A', 42 + i * 3, 115 - i * 4, 40, 1); } loop(77, 84, 8, t * 40); lab(two ? 'べつの 星' : '図 200まい', 68, 128, { z: 9 }); hari(172, 86, 28, 60); R('#8a6a48', 172, 52, 1, 32); lab('左右の くらべ方 ？', 172, 128, { z: 9 }); },
  });
  const arrowIn = t => { [0, 90, 180, 270].forEach(a => { const q = pt(LO[0], LO[1], a, 18 - t * 8 % 10); disc(q[0], q[1], 2.5, YEL); }); };
  ACT.fukeru = () => { // 夜を 進める → つつの ふちを 引っぱる → 星が ひと回り
    $('stage').style.touchAction = 'none'; Z.st = Z.yo = Z.ro = 0; Z.tr = 36; const wide = () => { if (Z.st === 1) { Z.tr = 74; Z.st = 2; Z.drag = Z.tt = null; se('lit'); Z.ctl(); } };
    Z.ctl = () => { $('ctl').innerHTML = ''; if (Z.fin) return goOn(); if (Z.st === 0) { const b = btn('夜を 進める（おしつづける）', e => { if (!e.detail) Z.yo += .34; }, ''); b.onpointerdown = () => { held = 1; se('turn'); }; b.onpointerup = b.onpointerleave = b.onpointercancel = () => { held = 0; }; b.oncontextmenu = e => e.preventDefault(); $('ctl').append(b); }
      if (Z.st === 1) { Z.drag = { move(x, y) { Z.tr = Math.max(36, Math.min(76, Math.hypot(x - C0[0], y - C0[1]) - 4)); if (Z.tr >= 70) wide(); }, up() {} }; $('ctl').append(btn('つつを 広げる', wide)); } }; Z.ctl();
  };
  ACT.doko = () => { const no = () => { se('bad'); G.miss.doko = 1; go(idx(S.miss)); }; Z.tt = (x, y) => { const d = Math.hypot(x - LO[0], y - LO[1]); if (d <= 15) { se('good'); go(idx(S.hit)); } else if (Math.hypot(x - C0[0], y - C0[1]) < 76) no(); }; dkBtn(() => { dk = 1; go(idx(S.miss)); }); };
  ACT.rou = () => { $('stage').style.touchAction = 'none'; const put = x => { Z.pg = null; Z.wx = x; if (Math.abs(x - CX) <= 9) { Z.wx = CX; Z.fin = 1; se('good'); $('ctl').innerHTML = ''; goOn(); } else se('bad'); };
    Z.drag = { move(x, y) { if (!Z.fin) { Z.wx = null; Z.wg = 1; Z.pg = [x, y]; } }, up(x, y) { if (Z.fin) return; if (Math.abs(y - 84) < 22 && x > 60 && x < 180) put(x); else Z.pg = null; Z.wg = 0; } }; Z.tt = (x, y) => { if (!Z.fin && Math.abs(y - 84) < 22 && x > 60 && x < 180) put(x); }; };
  ACT.sizuka = () => { Z.h = G.h; Z.A = 26; Z.ctl = () => { $('ctl').innerHTML = ''; if (Z.fin) goOn(); else if (!senOn()) ask(); }; Z.so = senOn(); Z.ctl(); };
  ACT.kyou = () => { $('stage').style.touchAction = 'none'; const a = D7[5], b = D7[6], v = [b[0] - a[0], b[1] - a[1]], L = v[0] * v[0] + v[1] * v[1], fin = () => { if (Z.fin) return; Z.fin = 1; se('lit'); $('ctl').innerHTML = ''; goOn(); };
    Z.drag = { move(x, y) { if (Z.fin) return; const u = Math.max(0, Math.min(5, ((x - b[0]) * v[0] + (y - b[1]) * v[1]) / L)); if (Math.floor(u) > Math.floor(Z.u7 || 0)) se('turn'); Z.u7 = u; if (u > 4.8) fin(); }, up() {} }; Z.tt = (x, y) => { if (Math.hypot(x - PO[0], y - PO[1]) < 16) fin(); }; };
  const ten = again => {
    const [L, F] = seq();
    if (!again) {
      iku(F); F('leadT', 'おどろき', 'おお、おれの 服まで かわったぞ。', TEN('tsuita'), { se: 'sur' });
      F('shin', 'にっこり', 'よい 夜ですな。空の 動かない 所を、3か月も さがして おるのですな。', TEN('yoi'));
      F('shin', 'ふつう', '北の 目印の 星を、この つつに 入れて くださらんか。', TEN('mado'), { id: 't2', act: 'awase', d: HN, tol: 8, sec: 1.5, v: .5 });
      F('shin', 'こまった', '夜が ふけると、星が つつから 出て しまう。つつを 太くして くださらんか。', TEN('fukeru'), { act: 'fukeru' });
      F('shin', 'おどろき', 'おお、星が 小さな 輪を かきましたな！ 動かない 所は どこですかな？', TEN('doko'), { id: 't4', act: 'doko', ok: 0, hit: 't5', miss: 't4x' });
      F('leadT', 'ふつう', 'おしい。もう 1回 見て みよう。', TEN({ k: 'doko', x: 1 }), { id: 't4x', act: 'btn', b: 'もう 1回 やって みる', to: 't4', dk: { t: 'だいじょうぶだ。もう 1回 見て みよう。' } });
      F('leadT', 'にっこり', 'そうだ。その まん中が 星の 北だ。◯◯の 体も 今、星の 北を 向いて いる。', TEN('hoshi'), { id: 't5' });
      F('shin', 'ふつう', '次は はりですな。ろうを 小さく 丸めて、はりの まん中に 付けて くださらんか。', TEN('rou'), { act: 'rou' });
    }
    F('shin', 'ふつう', again ? '風が 出て きましたな。その 板を、そっと 平らに 持って いて くださらんか。' : '風は 大てきですな。スマ…その 板を、そっと 平らに 持って いて くださらんか。', TEN({ k: 'sizuka', w: again }), { id: 't7', act: 'sizuka' });
    if (!again) {
      F('leadT', 'ふつう', 'はりの 北は、星の 北の どっちがわだ？', TEN('dochi'), { id: 't8', act: 'quiz', opts: ['左', '右', 'ぴったり 同じ'], ok: 0, hit: 't8h', miss: 't8x' });
      F('leadT', 'ふつう', OS, TEN('dochi'), { id: 't8x', act: 'btn', b: 'もう 1回 やって みる', to: 't8', dk: DJ });
      F('leadT', 'にっこり', 'そうだ。少し 左だ。今の 日本と 同じ がわだ。', TEN('dochi'), { id: 't8h' });
      F('shin', 'にっこり', 'はりの 南の はしは、少し 東ですな。よし、これも 本に 書きましょう。', TEN('kaku'));
      kaeru(F);
      F('lead', 'にっこり', '今の 北極星は、7つ星から さがせる。先の 2つを 5つ分 のばして みよう。', TEN('kyou'), { act: 'kyou' });
      F('sen', 'ふつう', '3か月 星を 見て 200まいも かいた 事も、糸の はりも、本に ある 本当の 話じゃ。', TEN('maki'), { t2: 'その ころの 目印の 星は、今の 北極星とは べつの 星じゃった。' });
    }
    F(undefined, undefined, undefined, { v: 'mukashi', k: 'kekka' }, { act: 'mend' }); return L;
  };
  MK.add({ no: 4, name: 'しんかつの 天文台', ago: '900年 あまり 前', yr: 1080, c: 'T', me: MET, lead: 1, old: h => { night(158, 60); R('#5a4326', 0, 158, W, 42); for (let i = 0; i < 4; i++) kiso(nrm(-h * 2 + i * 180) % 720 - 100, 96, 34); }, at: 't7', ic: (x, y, t) => { R('#F1EFE8', x, y - 28, 1, 22); hari(x, y - 6, 20, 20 + Math.sin(t * 2) * 12); disc(x, y - 6, 3, '#FAEEDA'); }, build: ten,
    res: t => { lab('はりが 止まるまで', CX, 36, { c: YEL, z: 13 }); lab(G.sec + '秒', CX, 82, { c: '#fcfcfc', z: 38 }); lab('短いほど、静かに 持てた', CX, 126, { c: '#B4B2A9', z: 12 }); hari(CX, 166, 24, 60); } });

  // ======== 6 鉄を さがす 地図の 隊。A5＝5人の いる 向き（鉄は 南北の 人には 持たせない。はりが 引かれても 動きが 見えない ため）
  const A5 = [40, 110, 180, 250, 320], CL = ['#7F77DD', '#1D9E75', '#378ADD', '#BA7517', '#534AB7'], MONO = ['鉄の なべ', '鉄の はさみ', '竹の ざる', 'わらじ', '紙'];
  const pull = h => { const n = dif(-h, 0), w = (G.fe || []).reduce((m, i) => Math.max(m, G.fd.includes(i) ? 0 : Math.exp(-((dif(h, A5[i]) / 17) ** 2))), 0); return [n - n * .55 * w, w]; }; // はりの 向き（前から）と、引かれて いる 強さ
  const rashin = (x, y, r, n) => { disc(x, y, r + 5, '#854F0B'); disc(x, y, r + 1, '#BA7517'); disc(x, y, r - 2, '#F1EFE8'); for (let i = 0; i < 12; i++) { const p = pt(x, y, i * 30, r - 7); R('#412402', p[0] - 1, p[1] - 1, 2, 2); } hari(x, y, r - 10, n); disc(x, y, 3, '#412402'); };
  const umi = () => { R('#B5D4F4', 0, 0, W, 60); R('#378ADD', 0, 52, W, 50); for (let i = 0; i < 9; i++) R('#85B7EB', i * 47 % W, 60 + i % 4 * 10, 14, 2); R('#E9D9B0', 0, 96, W, 104); };
  const furo = (x, y, s, c) => { disc(x, y, 10 * s, c); P(c, [[x - 9 * s, y - 14 * s], [x, y - 5 * s], [x + 9 * s, y - 14 * s], [x + 3 * s, y - 6 * s], [x - 3 * s, y - 6 * s]]); };
  const mono = (i, x, y, s) => { const q = (c, a, b, w, h) => R(c, x + a * s, y + b * s, w * s, h * s); // ふろしきの 中身
    if (i === 0) { q('#2b2f38', -12, -4, 24, 14); q('#5F5E5A', -14, -7, 28, 4); q('#2b2f38', -8, 10, 4, 3); q('#2b2f38', 4, 10, 4, 3); q('#5F5E5A', -2, -11, 4, 4); }
    if (i === 1) { g.lineWidth = 3 * s; g.lineCap = 'round'; g.strokeStyle = '#8a8f98'; [[-1], [1]].forEach(k => { g.beginPath(); g.moveTo(x - k[0] * 9 * s, y - 12 * s); g.lineTo(x + k[0] * 6 * s, y + 5 * s); g.stroke(); g.strokeStyle = '#2b2f38'; g.beginPath(); g.arc(x + k[0] * 8 * s, y + 9 * s, 4 * s, 0, 7); g.stroke(); g.strokeStyle = '#8a8f98'; }); }
    if (i === 2) { g.fillStyle = '#C89B5A'; g.beginPath(); g.ellipse(x, y, 14 * s, 9 * s, 0, 0, 7); g.fill(); for (let k = -10; k <= 10; k += 5) { q('#854F0B', k, -5, 1, 10); } for (let k = -4; k <= 4; k += 4) q('#854F0B', -11, k, 22, 1); }
    if (i === 3) [-7, 7].forEach(k => { g.fillStyle = '#D9A441'; g.beginPath(); g.ellipse(x + k * s, y, 5 * s, 11 * s, 0, 0, 7); g.fill(); for (let j = -8; j < 9; j += 4) q('#854F0B', k - 4, j, 8, 1); q('#412402', k - 3, -5, 6, 1.5); });
    if (i === 4) { q('#fcfcfc', -10, -10, 20, 20); for (let k = -6; k < 8; k += 4) q('#B4B2A9', -7, k, 14, 1); } };
  const LAND = [[62, 'みさきの 松', '松'], [200, '海の 岩', '岩'], [300, '向こうの 島', '島'], [130, 'お寺の 屋根', 'お寺']];
  const land = (i, x, y) => { if (i === 0) { P('#639922', [[x - 60, y + 26], [x - 20, y + 4], [x + 30, y], [x + 70, y + 26]]); R('#633806', x - 2, y - 26, 5, 30); [[0, -30, 13], [-11, -20, 9], [13, -20, 9]].forEach(q => disc(x + q[0], y + q[1], q[2], '#27500A')); } if (i === 1) P('#5F5E5A', [[x - 26, y + 24], [x - 14, y - 8], [x - 2, y - 20], [x + 14, y - 2], [x + 24, y + 24]]); if (i === 2) P('#3B6D11', [[x - 50, y + 24], [x - 20, y + 2], [x + 2, y - 8], [x + 30, y + 6], [x + 52, y + 24]]); if (i === 3) { R('#8a6a48', x - 20, y + 2, 40, 22); P('#2b2f38', [[x - 34, y + 4], [x - 14, y - 16], [x + 14, y - 16], [x + 34, y + 4]]); R(YEL, x - 1, y - 24, 3, 8); } };
  const katana = (x, y, bam) => { g.save(); g.translate(x, y); g.rotate(rad(-24)); R('#412402', -20, -3, 18, 6); R(YEL, -3, -5, 3, 10); R(bam ? '#97C459' : '#5F5E5A', 0, -3, 48, 6); if (bam) [12, 26, 40].forEach(q => R('#3B6D11', q, -3, 2, 6)); g.restore(); };
  const TAI = V('tai6', {
    tsuita: (sc, Z, t) => { umi(); kid(MEG, 84, 188, 6); kid(HAN0, 158, 188 - Math.abs(Math.sin(t * 5)) * 4, 6); lab('200年 あまり 前の 日本', CX, 14, YL); },
    tsue: (sc, Z, t) => { umi(); R('#633806', 22, 60, 3, 100); P('#fcfcfc', [[25, 62], [52, 70], [25, 80]]); man('tai', 40, 160, 2, 'ふつう', t); man('tai', 206, 160, 2, 'ふつう', t + 1); g.strokeStyle = '#BA7517'; g.lineWidth = 2; g.beginPath(); g.moveTo(54, 150); g.quadraticCurveTo(CX, 170, 192, 150); g.stroke(); man('ino', 88, 192, 3.4, 'にっこり', t); R('#633806', 132, 92, 4, 100); rashin(134, 88, 20, -50 + Math.sin(t * 2) * 3); kid(MEG, 182, 192, 5); lab('つえの らしん', 150, 54, YL); },
    are: (sc, Z, t) => { keep(Z, t); const [n, w] = pull(Z.h); R('#E9D9B0', 0, 0, W, H); g.save(); g.translate(CX, 92); g.rotate(rad(-Z.h)); g.fillStyle = '#D8C496'; for (let i = 0; i < 50; i++) g.fillRect(hsh(i, 1) * 340 - 170, hsh(i, 2) * 340 - 170, 6, 3); g.restore(); rashin(CX, 84, 54, n + (w > .3 ? Math.sin(t * 14) * 6 * w : 0)); topv(CX, 176, 0, 15, 'me', 0, 0, 0, PAL.G); if (w > .45) lab('ぐらっ！', 200, 40, ex({ z: 15 })); ring(212, 176, 13, Z.fin ? 1 : Z.tot / S.lap); lab('1周', 212, 176, { z: 10 }); lab('上が きみの 前', 42, 188, CR); flat(); },
    narabu: (sc, Z, t) => { umi(); [[28, 150, 2.2], [76, 138, 2], [CX + 4, 132, 2], [168, 138, 2], [214, 150, 2.2]].forEach((q, i) => { man('tai', q[0], q[1], q[2], i % 2 ? 'ふつう' : 'にっこり', t + i); furo(q[0], q[1] - 8, q[2] * .5, CL[i]); }); kid(MEG, CX, 198, 4); lab('鉄を 持つ 人は だれ？', CX, 20, YL); },
    sagasu: (sc, Z, t) => { // 体を 回すと 人が 横へ 流れる。前の 人が 大きい。下＝手もとの らしん（上が きみの 前）
      turn(); umi(); const [n, w] = pull(Z.h); A5.map((a, i) => [i, dif(a, Z.h)]).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])).forEach(([i, e]) => { if (Math.abs(e) > 80) return; const s = 1.7 + 1.7 * sm(1 - Math.abs(e) / 45), x = CX + e * 2.1; man('tai', x, 116 + s * 3, s, i % 2 ? 'ふつう' : 'にっこり', t + i); if (G.fd.includes(i)) { R('#FAEEDA', x - 11 * s * .6, 112 - 14, 22 * s * .6, 18 * s * .6); mono(G.fd.indexOf(i), x, 116 - 8, s * .4); } else furo(x, 116 - 5 * s, s * .55, CL[i]); });
      R('#D8C496', 0, 130, W, 70); rashin(CX, 164, 28, n + (w > .3 ? Math.sin(t * 14) * 5 * w : 0)); lab('見つけた ' + G.fd.length + '／2', 200, 192, CR); if (Z.ng && t < Z.ng) lab('人を まん中に しよう', CX, 14, WH); flat(); },
    aketa: (sc, Z, t) => { umi(); const u = sm(t / .8), i = sc.i != null ? sc.i : G.bx; man('tai', 52, 186, 4, sc.i != null ? 'こまった' : 'にっこり', t); P('#7F77DD', [[156 - 58 * u, 130], [156, 130 - 44 * u], [156 + 58 * u, 130], [156, 130 + 44 * u]]); if (u > .5) mono(i, 156, 130, 2.2); lab(MONO[i], 156, 186, sc.i != null ? ex({ z: 14 }) : { bg: '#fcfcfc', z: 14 }); if (sc.i == null) lab('はりは 動かない', 156, 66, CR); else lab('はりが 引かれた！', 156, 66, CR); },
    hint: (sc, Z, t) => { R('#E9D9B0', 0, 0, W, H); [[62, 0], [178, 1]].forEach(([x, k]) => { man('tai', x, 78, 2.4, 'ふつう', t + k); furo(x, 66, 1.2, CL[k * 3]); rashin(x, 134, 34, k ? 14 + Math.sin(t * 14) * 7 : 40); lab(k ? '鉄：ぐらっ' : '鉄 なし：北の まま', x, 186, k ? YL : WH); }); R('#B89058', CX - 1, 10, 2, 180); },
    koshi: (sc, Z, t) => { umi(); const b = sc.bam, u = b ? sm(t / 1) : 0; man('ino', 92, 192, 5, b ? 'おどろき' : 'ふつう', t); if (b) { katana(130 + 8 * u, 150 - 22 * u, 1); rashin(204, 150, 24, -50); lab('はりは しずか', 196, 190, CR); lab('中は 竹！', 172, 90, ex({ z: 14 })); } else { katana(120, 168); kid(MEG, 204, 192, 5); lab('かたなは 鉄？', 178, 110, WH); } },
    matsu: (sc, Z, t) => { turn(); umi(); LAND.forEach((q, i) => { const e = dif(q[0], Z.h); if (Math.abs(e) < 75) { land(i, CX + e * 2.6, 66); if (i === G.mk) lab(q[2], CX + e * 2.6, 18, YL); } }); const e = dif(LAND[G.mk][0], Z.h); if (Math.abs(e) >= 45) lab(e < 0 ? '← ' + LAND[G.mk][2] : LAND[G.mk][2] + ' →', e < 0 ? 40 : W - 40, 40, { c: '#412402', bg: YEL, z: 13 }); R('#D8C496', 0, 110, W, 90); rashin(CX, 154, 38, -Z.h); flat(); },
    sen: (sc, Z, t) => { const u = sm((t - 2.4) / 1.2), k = Math.min(1, t / 2); if (u < 1) { R('#E9D9B0', 0, 0, W, H); g.strokeStyle = '#85B7EB'; g.lineWidth = 5; const C = [[20, 150], [62, 132], [88, 146], [124, 110], [150, 122], [204, 62]]; g.beginPath(); C.slice(0, 4).forEach(p => g.lineTo(p[0], p[1])); g.stroke(); g.strokeStyle = '#BA7517'; g.lineWidth = 6; g.beginPath(); g.moveTo(124, 110); g.lineTo(mix(124, 204, k), mix(110, 62, k)); g.stroke(); disc(124, 110, 6, '#412402'); disc(mix(124, 204, k), mix(110, 62, k), 6, YEL); lab(LAND[G.mk][2], 204, 42, YL); lab((G.mh || 0) + '度', 150, 72, { z: 18 }); lab('きみが 引いた 線', CX, 184, CR); }
      if (u > 0) { g.globalAlpha = u; jmap(); g.globalAlpha = 1; if (u >= 1) { disc(140, 104, 3, YEL); lab('日本の 地図に', 176, 168, YL); } } },
    maki: (sc, Z, t) => { maki(); const two = line2(Z, t)[0]; R('#633806', 66, 76, 4, 42); rashin(68, 74, 16, -50); lab('つえと 17年', 68, 130, { z: 9 }); if (two) { [[146, 0], [172, 2], [198, 3]].forEach(q => furo(q[0], 92, .9, CL[q[1]])); lab('ふろしきの 5人', 172, 130, { z: 9 }); } },
  });
  ACT.sagasu = () => { Z.h = G.h; Z.ctl = () => { $('ctl').innerHTML = ''; if (!senOn()) row(hold('↺ 左へ 回る', -1), hold('右へ 回る ↻', 1)); const a = btn('この 人だ！', () => { if (senOn() && SEN.tilt) return; const i = A5.findIndex(x => Math.abs(dif(x, Z.h)) <= 25); if (i < 0 || G.fd.includes(i)) { se('bad'); Z.ng = (performance.now() - t0) / 1000 + 1.6; return; } G.tr++; if (G.fe.includes(i)) { G.fd.push(i); se('good'); go(idx('g5' + G.fd.length)); } else { G.bx = 2 + i % 3; se('bad'); go(idx('g5x')); } }, ''), b = btn('わからない', dunno, 'nx'); b.className = 'dk'; a.style.flex = '2'; row(a, b); if (!senOn()) ask(); }; Z.so = senOn(); Z.ctl(); };
  const deg0 = h => Math.round(nrm(h)) % 360;
  const tai = again => {
    const [L, F] = seq(), k = again ? 1 + (G.n - 1) % 3 : 0; G.mk = k; G.fd = []; G.tr = 0; G.fe = again ? [[0, 3], [1, 4], [0, 4], [1, 3]][Math.random() * 4 | 0] : [1, 4];
    if (!again) {
      iku(F); F('hanO', 'おどろき', 'わっ、ぼくたちの 服が かわってる！', TAI('tsuita'), { se: 'sur' });
      F('ino', 'にっこり', 'よく 来て くれましたな。この つえを 持って もらえますかな。', TAI('tsue'), { act: 'btn', b: '受け取る' });
      F('hanO', 'おどろき', 'あれ？ 向きを かえると、はりが ぐらっと 動く 所が あるよ。', TAI('are'), { act: 'awase', lap: 330 });
      F('ino', 'ふつう', 'だれかが 鉄を 持って おりますな。見つけて もらえますかな。', TAI('narabu'));
    }
    F(undefined, undefined, undefined, TAI('sagasu'), { id: 'g4', act: 'sagasu', ok: 0, miss: 'g5d', ms: ['ミッション：鉄を 持つ 2人を さがす。', '1人ずつ 体を 向けて、はりを よく 見よう。'] });
    F('ino', 'にっこり', 'あたりですぞ。中は 鉄の なべでしたな。', TAI({ k: 'aketa', i: 0 }), { id: 'g51', act: 'btn', b: 'もう 1人を さがす', to: 'g4' });
    F('hanO', 'ふつう', 'おしい。もう 1回 はりを 見て みよう。', TAI('aketa'), { id: 'g5x', act: 'btn', b: 'もう 1回 やって みる', to: 'g4' });
    F('hanO', 'ふつう', 'だいじょうぶ。もう 1回 はりを 見て みよう。鉄の 前では、ぐらっと 動くよ。', TAI('hint'), { id: 'g5d', act: 'btn', b: 'もう 1回 やって みる', to: 'g4' });
    F('ino', 'にっこり', 'あたりですぞ。中は 鉄の はさみでしたな。', TAI({ k: 'aketa', i: 1 }), { id: 'g52', ms: again ? undefined : null });
    if (!again) { F('meG', 'ふつう', 'いのうさんの かたなは だいじょうぶなんですか？', TAI('koshi')); F('ino', 'おどろき', 'ほっほう、よい 目ですな。ほら、中は 竹ですぞ。', TAI({ k: 'koshi', bam: 1 })); }
    F('ino', 'ふつう', 'では ' + LAND[k][1] + 'を はかりますぞ。体を 向けて、「ここだ」と 言うて もらえますかな。', TAI('matsu'), { id: 'g8', ms: null, act: 'muku', d: LAND[k][0], tol: 15, ok: 0, hit: 'g9', miss: 'g8x', got: Z => { G.mz = Math.round(Math.abs(dif(Z.h, LAND[k][0]))); G.mh = deg0(Z.h); } });
    F('hanO', 'ふつう', 'おしい。' + LAND[k][2] + 'が まん中に 来るまで、体を 回して みよう。', TAI('matsu'), { id: 'g8x', act: 'btn', b: 'もう 1回 やって みる', to: 'g8' });
    L.push({ n: L.length, id: 'g9', f: () => ({ who: 'ino', ex: 'にっこり', t: 'ずれは ' + (G.mz || 0) + '度。よい うでですな。', t2: 'この 1本の 線が、日本の 地図に なるのですぞ。', sc: TAI('sen'), se: 'clear' }) });
    if (!again) { kaeru(F); F('sen', 'ふつう', 'つえの らしんも、17年 歩いた 事も 本当じゃ。', TAI('maki'), { t2: '竹の かたなは、そう 伝わって おる 話じゃ。ふろしきの 5人は、わしの 作り話じゃ。' }); }
    F(undefined, undefined, undefined, { v: 'mukashi', k: 'kekka' }, { act: 'mend' }); return L;
  };
  MK.add({ no: 6, name: '鉄を さがす 隊', ago: '200年 あまり 前', yr: 1810, me: MEG, old: h => { umi(); LAND.forEach((q, i) => { const e = dif(q[0], h); if (Math.abs(e) < 90) land(i, CX + e * 2.6, 66); }); }, at: 'g4', ic: (x, y, t) => { R('#633806', x - 2, y - 4, 4, 26); rashin(x, y - 8, 14, -50 + Math.sin(t * 2) * 8); }, build: tai, more: ['うちでも さがす', () => uchi()],
    res: t => { lab('鉄を 見つけるまで', CX, 28, { c: YEL, z: 13 }); lab(G.tr + '人 しらべた', CX, 58, { c: '#fcfcfc', z: 22 }); lab(LAND[G.mk][2] + 'の 向きの ずれ', CX, 104, { c: YEL, z: 13 }); lab((G.mz || 0) + '度', CX, 142, { c: '#fcfcfc', z: 34 }); } });

  // ======== うちの はんにん さがし（ほうこく式。正しいか どうかは 決めない）
  const UM = ['れいぞうこ', 'スピーカー', 'はさみ', 'いす', '本', 'ドア', 'なべ', 'ほか'];
  const room = () => { R('#FAEEDA', 0, 0, W, 140); R('#C89B5A', 0, 140, W, 60); for (let i = 0; i < 5; i++) R('#B89058', 0, 150 + i * 11, W, 1); R('#8fb8e8', 96, 24, 48, 40); R('#fcfcfc', 118, 24, 3, 40); R('#e8ecf2', 178, 40, 44, 112); R('#8a8f98', 178, 88, 44, 2); R('#8a8f98', 184, 66, 3, 16); R('#8a8f98', 184, 96, 3, 22); };
  const phone = (x, y, a) => { g.save(); g.translate(x, y); g.rotate(rad(a)); R('#10141c', -12, -20, 24, 40); R('#85B7EB', -10, -17, 20, 34); g.restore(); };
  const UCHI = V('uchi', {
    ie: (sc, Z, t) => { room(); spr(HANF, 40, 82, 8); g.strokeStyle = '#412402'; g.lineWidth = 5; g.beginPath(); g.arc(154 + Math.sin(t) * 8, 120, 18, 0, 7); g.stroke(); g.beginPath(); g.moveTo(166 + Math.sin(t) * 8, 134); g.lineTo(180 + Math.sin(t) * 8, 152); g.stroke(); lab(line2(Z, t)[0] ? '聞いてから さわろう' : 'はんにんは どこ？', CX, 14, YL); },
    kyori: (sc, Z, t) => { R('#FAEEDA', 0, 0, W, H); R('#B89058', CX - 1, 10, 2, 180); [[60, 0], [180, 1]].forEach(([x, ok]) => { const d = ok ? 66 : 24; g.strokeStyle = '#8a8f98'; g.lineWidth = 9; g.beginPath(); g.arc(x, 58, 16, Math.PI, 0); g.stroke(); [-16, 16].forEach(k => R('#8a8f98', x + k - 4.5, 58, 9, 14)); [-16, 16].forEach(k => R('#c9ced6', x + k - 4.5, 72, 9, 6)); phone(x, 80 + d, 0); if (ok) { spr(HAND, x - 12, 90, 3, { w: '#EF9F27' }); lab('手の ひら 1つ分', x, 24, YL); } else lab('くっつける', x, 24, WH); lab(ok ? '○' : '×', x + 40, 150, { z: 30, c: ok ? '#185FA5' : '#5F5E5A' }); }); },
    ima: (sc, Z, t) => { turn(); room(); if (t < 4.5) { const u = sm((t % 2.2 - .4) / 1.2); spr(HANF, 60, 88, 7); phone(158 + 8 * u - 10, 116, 90); lab('体は そのまま、スマホだけ', CX, 14, YL); } else { R('rgba(16,20,28,.75)', 0, 0, W, H); if (senOn()) { comp(CX, 100, 62, 0, -Z.h, 0, { noStr: 1 }); lab('今の はり', CX, 14, YL); } else lab('センサーが 来て いない', CX, 100, WT); } },
    dore: (sc, Z, t) => { R(NAVY, 0, 0, W, H); lab(Z.mv ? '動いた 物は どれ？' : '動かなかった 物は どれ？', CX, 40, { c: YEL, z: 14 }); lab('見つけた ' + G.uc.filter(q => q[1]).length + 'こ', CX, 80, WT); spr(HANF, 96, 110, 4); },
    fuda: (sc, Z, t) => { R(NAVY, 0, 0, W, H); lab('ほうこく', CX, 14, { c: YEL, z: 13 }); (G.uc || []).slice(-6).forEach((q, i) => { const x = 62 + i % 2 * 116, y = 40 + (i / 2 | 0) * 26; R('#FAEEDA', x - 52, y - 10, 104, 21); lab(UM[q[0]] + (q[1] ? '：動いた' : '：しずか'), x, y, { z: 10 }); }); R('#412402', 84, 122, 72, 66); disc(CX, 155, 26, '#5F5E5A'); disc(CX, 155, 9, '#10141c'); const u = (Math.sin(t * 2) + 1) / 2; g.globalAlpha = u; disc(CX, 155, 14, '#c9ced6'); g.globalAlpha = 1; if (u > .5) lab('中に じしゃく', 192, 155, YL); lab('スピーカー', 44, 155, WT); },
    hachi: (sc, Z, t) => { R(NAVY, 0, 0, W, H); g.strokeStyle = 'rgba(248,200,48,.5)'; g.lineWidth = 3; g.beginPath(); for (let a = 0; a <= 6.3; a += .1) g.lineTo(CX + Math.sin(a) * 70, 96 + Math.sin(a * 2) * 34); g.stroke(); const a = t * 1.8; phone(CX + Math.sin(a) * 70, 96 + Math.sin(a * 2) * 34, Math.sin(a) * 40); lab('8の字に、くるくる', CX, 176, YL); },
  });
  ACT.kago = () => { // 近づける → 動いた／動かなかった → 何に 近づけたか
    Z.h = G.h; const end = () => { const b = btn('ここまでに する', () => go(idx(G.uc.some(q => q[1]) ? 'u4' : 'u5')), 'nx'); b.className = 'dk'; $('ctl').append(b); };
    const pickU = mv => { $('ctl').innerHTML = ''; const bs = UM.map((x, i) => { const b = btn(x, () => { G.uc.push([i, mv]); go(cur); }); b.style.cssText = 'font-size:13px;padding:2px;min-height:44px'; return b; }); row(...bs.slice(0, 4)); row(...bs.slice(4)); };
    row(btn('動いた！', () => pickU(1), 'good'), btn('動かなかった', () => pickU(0))); if (!senOn()) ask(); end();
  };
  const uchi = () => { const [L, F] = seq(); G.uc = [];
    F('han', 'にっこり', '◯◯の 家にも、はりを くるわせる 物が あるかな？ さがして みよう。', UCHI('ie'), { t2: '家の 人の 物は、聞いてから さわろうね。' });
    F('lead', 'ふつう', 'じしゃくは スマホに くっつけないで くれるか。近づけるだけで 分かる。', UCHI('kyori'));
    F('han', 'ふつう', '体は 動かさないで、スマホだけ そっと 近づけるよ。動いたら 教えてね。', UCHI('ima'), { id: 'u3', act: 'kago' });
    F('lead', 'にっこり', 'よく しらべた。中に 鉄や じしゃくが かくれて いる 事も あるんだ。', UCHI('fuda'), { id: 'u4' });
    F('han', 'ふつう', '最後に、スマホを 空中で、8の字に 何回か 動かして みよう。', UCHI('hachi'), { id: 'u5', act: 'btn', b: 'できた' });
    F(undefined, undefined, undefined, UCHI('fuda'), { act: 'mend' }); if (G.chk) return L; ST = L; pick = {}; go(1); };
  MK.uchi = uchi; const c0 = MK.games.find(m => m.no === 6); c0.chk = () => { G.chk = 1; const u = uchi(); G.chk = 0; const A = [tai()]; [1, 2, 3].forEach(n => { G.n = n; A.push(tai(1)); }); G.n = 0; return A.concat([u]); };
})();
