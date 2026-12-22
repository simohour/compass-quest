'use strict';
// コンパスクエスト 第2版：動くコンテ クエスト「星の北と はりの北」（前半）と「北の ずれ」（後半）。土台は conte.js
// コンテ：docs/第2版_関門3_二つの北のコンテ.md（版19で 2つに 分けた。番号の 対応は docs/第2版_改善案8_二つの北を分ける案.md）。色は 黄色＝真北（星の北）、赤＝磁北（はりの北）で通す。
// 指で 動かす所（版18・19。ボタンも 残す）：前半＝2つの ずれを おす（12番）、じくを のばす（19番）、紙の 地図の 上を おす（21番）、ずれを なぞる（25番）。
// 後半＝コンパスを 町へ（3番）、1000歩 歩く（11番）、赤い 線を かたむける（14番）、地図を 回して そろえる（16番）、おさらいで 線を かたむける（20番）。ほかの 札は 札の 絵を おして えらぶ。
const YE = '#F8C830', RE = '#E24B4A', NAVY = '#243042', NIGHT = '#0b1020';
const rb = (b, r) => '<ruby>' + b + '<rt>' + r + '</rt></ruby>';
const SHIN = rb('真北', 'しんぽく'), JI = rb('磁北', 'じほく'), JISEN = rb('磁北線', 'じほくせん'), HOKS = rb('北極星', 'ほっきょくせい'), HOKT = rb('北極点', 'ほっきょくてん'), NAHA = rb('那覇', 'なは'), SAPP = rb('札幌', 'さっぽろ'), HAN = '<ruby>班<rt>はん</rt></ruby>長';

// ---- リーダー（くり。太いまゆと口ひげ、青いネッカチーフ。関門2で OK の出た絵）
PAL.d = '#4A1B0C'; PAL.b = '#378ADD';
CH.lead = { name: 'リーダー イヌイ', bg: '#B5D4F4', my: 10, brow: [[3, 5], [4, 5], [5, 5], [6, 5], [9, 5], [10, 5], [11, 5], [12, 5]], ext: [[5, 9], [6, 9], [7, 9], [8, 9], [9, 9], [10, 9]],
  rows: ['.......dd.......', '.....dddddd.....', '...dddddddddd...', '..dddddddddddd..', '.dddddddddddddd.', 'odffffffffffffdo', 'offffffffffffffo', 'offffffffffffffo', 'offffffffffffffo', 'okkffffffffffkko', 'offffffffffffffo', '.offffffffffffo.', '..oooooooooooo..', '....bbbbbbbb....', '...bbbbbbbbbb...', '.....bbbbbb.....'] };
VO.lead = [.75, .95];
SP.lead = [['.....dd.....', '....dddd....', '..dddddddd..', '.dddddddddd.', 'dddddddddddd', 'dffffffffffd', 'dfDffffffDfd', 'dffDDDDDDffd', '.dffffffffd.', '..bbbbbbbb..', '....bbbb....', '...oo..oo...'],
  ['.....dd.....', '....dddd....', '..dddddddd..', '.dddddddddd.', 'dddddddddddd', 'dddddddddddd', 'dddddddddddd', 'dddddddddddd', '.dddddddddd.', '..bbbbbbbb..', '....bbbb....', '...oo..oo...']];

// ---- 絵の部品
const ang = (p, q) => Math.atan2(q[0] - p[0], -(q[1] - p[1])) * 180 / Math.PI; // p から q を見た向き
function line(x, y, a, L, c, w) { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + vx(a) * L, y + vy(a) * L); g.stroke(); }
function arrow(x, y, a, L, c, w) { line(x, y, a, L, c, w); const ex = x + vx(a) * L, ey = y + vy(a) * L; g.fillStyle = c; g.beginPath(); g.moveTo(ex + vx(a) * 3, ey + vy(a) * 3); g.lineTo(ex + vx(a + 130) * 3, ey + vy(a + 130) * 3); g.lineTo(ex + vx(a - 130) * 3, ey + vy(a - 130) * 3); g.fill(); }
function tag(s, read, x, y, bg, c) { lab(s, x, y, { z: 9, bg: bg || '#fcfcfc', c: c || '#412402' }); if (read) lab(read, x, y - 10, { z: 6, c: '#fcfcfc' }); } // 札（漢字の上に小さく読み）
// 2本の線の間（北の ずれ）。(x,y)＝元、a＝黄色い線の向き、d＝左へのずれ、L＝長さ
function wedge(x, y, a, d, L) {
  if (d) { g.fillStyle = 'rgba(239,159,39,.6)'; g.beginPath(); g.moveTo(x, y); g.arc(x, y, L * .82, rad(a - Math.max(d, 0) - 90), rad(a - Math.min(d, 0) - 90)); g.fill(); } // d＜0 は 東へ ずれる（江戸時代）
  line(x, y, a, L, YE, 2); line(x, y, a - d, L, RE, 2);
}
function zoomP(x, y, w, h, a, d, txt) { // 【かくだい】
  g.fillStyle = '#10141c'; rr(g, x, y, w, h, 6); g.fill(); g.strokeStyle = '#fcfcfc'; g.lineWidth = 1; g.stroke();
  wedge(x + w * (a ? .36 : .62), y + h - 8, a, d, h - 26);
  if (txt) lab(txt, x + w / 2, y + 9, { z: 9, c: '#fcfcfc' });
}

// ---- 夜空。北極星のまわりを、星が左回りに回る
const PX = 132, PY = 58, HZ = 152;
const STARS = Array.from({ length: 46 }, (_, i) => [9 + hsh(i, 3) * 150, hsh(i, 5) * 360, hsh(i, 7)]); // [北極星からのきょり, 向き, 明るさ]
function nsky(rot, trail) {
  g.fillStyle = NIGHT; g.fillRect(-80, 0, W + 160, H);
  STARS.forEach(s => {
    const a = s[1] - rot, z = s[2] > .7 ? 2 : 1;
    if (trail && rot > 1) { g.strokeStyle = 'rgba(252,252,252,.4)'; g.lineWidth = 1; g.beginPath(); g.arc(PX, PY, s[0], rad(s[1] - 90), rad(a - 90), true); g.stroke(); }
    g.fillStyle = '#fcfcfc'; g.fillRect(Math.round(PX + vx(a) * s[0]), Math.round(PY + vy(a) * s[0]), z, z);
  });
  g.fillStyle = '#fcfcfc'; g.fillRect(PX - 1, PY - 1, 2, 2); // 北極星（見た目は ほかの星と同じ。動かないだけ）
}
function nground(t) { // きり（星はその上に見える）と地面
  for (let k = -4; k < 18; k++) disc(k * 19 + Math.sin(t * .4 + k) * 4, HZ + (k % 3) * 4, 15, 'rgba(255,255,255,.14)');
  g.fillStyle = '#16300a'; g.fillRect(-80, 166, W + 160, 40);
}
function polaris(t, L) { glow(PX, PY, 3, YE, .9); dots(PX, PY + 8, 180, sm(t / 1) * L, YE); if (sm(t / 1) >= 1) disc(PX, HZ, 4, YE); } // 星の真下が北
function backs() { spr(SP.me[1], 84, 174, 2); spr(SP.han[1], 112, 174, 2); spr(SP.lead[1], 142, 174, 2); }
function fire(x, y, t) { glow(x, y - 4, 7 + Math.sin(t * 9) * 1.5, '#EF9F27', .8); disc(x, y - 4, 3, YE); g.fillStyle = '#633806'; g.fillRect(x - 8, y, 16, 3); }

// 【夜空＋アップ】黄色い点線＝北極星の真下の方。赤いはりは、その少し左
const YA = 20;
function ncmp(sc, Z, t) {
  g.fillStyle = NAVY; g.fillRect(0, 0, W, H);
  if (sc.k === 'two') { // 班長のとリーダーのを ならべる。どちらも同じだけずれる。pair＝2つの ずれを 順に おすと 重なる（版19）
    const pr = sc.pair, m = sc.merge ? sm(t / 1.2) : pr && Z.got != null ? sm((t - Z.got) / 1.2) : 0, R = 30, c = [[62, 48], [178, 48]];
    c.forEach((q, i) => { comp(q[0], q[1], R, YA, YA - DEC, i && Z.got == null && !sc.merge && !pr ? Math.sin(t * 9) * Math.exp(-t * 1.6) * .8 : 0, { noStr: 1 }); dots(q[0] + vx(YA) * R * .3, q[1] + vy(YA) * R * .3, YA, R + 6, YE); lab(i ? 'リーダーの' : 'アカネの', q[0], 8, { c: '#fcfcfc', z: 9 }); });
    zoomP(mix(14, 72, m), 92, 96, 100, YA, DEC, m ? '' : '北の ずれ 8度');
    if (sc.merge || pr || Z.got != null) zoomP(mix(130, 72, m), 92, 96, 100, YA, DEC * (sc.merge || pr ? 1 : sm((t - Z.got) / .6)), m >= 1 ? '同じ 8度' : '北の ずれ 8度');
    else Z.hit = [c[1][0] + vx(YA - DEC) * R * .8, c[1][1] + vy(YA - DEC) * R * .8, 9];
    const box = x => { g.strokeStyle = YE; g.lineWidth = 3; rr(g, x, 92, 96, 100, 6); g.stroke(); };
    if (pr && Z.got == null) { const n = Z.cnt || 0; Z.hit = [n ? 178 : 62, 142, 30]; if (n) box(14); } // おした ずれに 黄色の わく
    if (pr && m >= 1) box(72);
    return;
  }
  g.save(); g.beginPath(); g.rect(0, 0, 108, 176); g.clip(); g.translate(-78, 0); nsky(100, 0); polaris(9, HZ - PY - 12); nground(t); spr(SP.han[1], 120, 150, 2); g.restore();
  const cx = 176, cy = 86, R = 44, N = YA - DEC, tx = cx + vx(N) * R * .8, ty = cy + vy(N) * R * .8;
  comp(cx, cy, R, YA, N, sc.tip ? Math.sin(t * 9) * Math.exp(-t * 1.6) * .8 : 0, { glow: sc.tip }); dots(cx + vx(YA) * R * .25, cy + vy(YA) * R * .25, YA, R + 10, YE);
  if (sc.tip) Z.hit = [tx, ty, 9];
  if (sc.zoom) { const s = sm(t / .7); g.strokeStyle = 'rgba(252,252,252,.6)'; g.lineWidth = 1; [[104, 14], [104, 174]].forEach(q => { g.beginPath(); g.moveTo(tx, ty); g.lineTo(q[0], q[1]); g.stroke(); }); zoomP(6, 14, 98, 160, YA, DEC * s, s >= 1 ? '北の ずれ 8度' : ''); }
  if (sc.pred && pick.p6 != null) lab('きみの 予想：' + 'アイウ'[pick.p6] + (pick.p6 === 1 ? '　○' : '　！'), cx, 150, { bg: '#fcfcfc', z: 9 });
  lab(sc.zoom ? 'かくだい' : '夜空', 54, 188, { c: '#fcfcfc', z: 9 }); lab('コンパスの アップ', cx, 188, { c: '#fcfcfc', z: 9 });
}

// ---- 地球。回るじくは左上へかたむける（北を画面の上に置かない）
const EX = 104, EY = 108, ER = 54, AX = 330, WOB = 6, WOBT = 4; // WOB＝じしゃくの ゆれの 大きさ（度）、WOBT＝1回 ゆれる 秒
const NP = [EX + vx(AX) * ER, EY + vy(AX) * ER], SPo = [EX - vx(AX) * ER, EY - vy(AX) * ER];
const BL = [[.38, 90, 6], [.55, 20, 9], [.2, 150, 12], [-.25, 60, 11], [.4, 220, 10], [-.5, 250, 8], [.05, 300, 12], [-.45, 120, 8]]; // 陸：[じくにそった高さ, 経度, 大きさ]。最初の1つが日本
const epos = (u, lon) => { const w = Math.sqrt(1 - u * u) * ER, c = Math.cos(rad(lon)); return [EX + vx(AX) * u * ER + vx(AX + 90) * c * w, EY + vy(AX) * u * ER + vy(AX + 90) * c * w]; };
const DEC = 8, JP = epos(.38, 90), YD = ang(JP, NP), RD = YD - DEC; // 日本、そこから見た真北の向き、じしゃくの力の向き
function globe(spin, jp) {
  disc(EX, EY, ER, '#378ADD');
  g.save(); g.beginPath(); g.arc(EX, EY, ER, 0, 7); g.clip();
  BL.forEach((b, i) => {
    const s = Math.sin(rad(b[1] + spin)); if (s <= 0) return; const p = epos(b[0], b[1] + spin);
    g.fillStyle = '#639922'; g.beginPath(); g.ellipse(p[0], p[1], b[2] * (.35 + .65 * s), b[2], rad(AX), 0, 7); g.fill();
    if (!i && jp) { disc(p[0], p[1], 3, '#fcfcfc'); disc(p[0], p[1], 1.5, RE); }
  });
  disc(NP[0], NP[1], 9, '#F1EFE8'); disc(SPo[0], SPo[1], 9, '#F1EFE8'); // 両はしの白い氷。回っても動かない
  g.restore();
}
function force(a, w = 0) { // 【力のすじ】赤い細いすじ。場所ごとに少しずつ向きがちがう。日本の上では真北より少し左。w＝じしゃくの ゆれ（度）。すじも 同じだけ 向きが かわる
  for (let x = EX - ER; x <= EX + ER; x += 17) for (let y = EY - ER; y <= EY + ER; y += 17) {
    if (Math.hypot(x - EX, y - EY) > ER * .86 || Math.hypot(x - NP[0], y - NP[1]) < 16 || Math.hypot(x - JP[0], y - JP[1]) < 9) continue;
    arrow(x, y, ang([x, y], NP) - DEC + w + 7 * Math.sin((x - JP[0]) * .07) + 6 * Math.sin((y - JP[1]) * .09), 9, 'rgba(255,120,110,' + a + ')', 2);
  }
}
const yline = () => { g.strokeStyle = YE; g.lineWidth = 2; g.beginPath(); g.moveTo(JP[0], JP[1]); g.quadraticCurveTo((JP[0] + NP[0]) / 2 + 3, (JP[1] + NP[1]) / 2 - 2, NP[0], NP[1]); g.stroke(); };

// ---- 東京の じしゃくの ずれ（度。東が＋、西が−）。出どころは docs/第2版_進め方と関門.md の 版27
// MAGH：記録と 模型が ある ころ（IGRF-14 と、gufm1 に 合わせた arch3k）。MAGO：土や 岩から 調べた だいたい（CALS10k.2）
const MAGH = [[2026, -7.9], [2000, -7.0], [1980, -6.5], [1960, -6.3], [1940, -5.8], [1920, -5.2], [1900, -4.4], [1880, -3.2], [1860, -2.2], [1840, -1.2], [1820, 0], [1800, .8], [1780, 1.6], [1760, 2.5], [1740, 3.3], [1720, 4.4], [1700, 5.2], [1680, 6], [1660, 6.1], [1640, 5.1], [1620, 3.9], [1600, 3.1]];
const MAGO = [[1600, 3.1], [1400, 5], [1200, 2.5], [1000, -5], [800, -10.2], [600, -10.1], [400, -3.1], [200, 4.6], [0, 8], [-500, -5.2], [-1000, -11], [-2000, 4.9], [-3000, 5.3], [-4000, 7.7], [-5000, -6.1], [-6000, 7.2], [-7000, 10.8], [-8000, 1.1]];
const magAt = (T, y) => { for (let i = 1; i < T.length; i++) if (y >= T[i][0]) { const a = T[i - 1], b = T[i], u = (a[0] - y) / (a[0] - b[0]); return a[1] + (b[1] - a[1]) * u; } return T[T.length - 1][1]; };
const agoS = n => n >= 10000 ? Math.round(n / 1000) / 10 + '万年前' : n + '年前';
const DINO = ['.......dddd.', '......dddddd', '......dkdddd', '......ddd...', 'd....dddd...', 'dd..ddddddd.', '.ddddddddd..', '..ddddddd...', '...dd..dd...', '...dd..dd...']; // きょうりゅう（1億年前）
function magPast(st, t) { // st＝区切り、t＝秒（99＝区切りの 終わり）→ { y＝年の 字, d＝ずれ, f＝北と 南が 入れかわる 進み（0〜1）, v＝1億年前, c＝下の 字 }
  const go = (a, b, T, w = .5) => a + (b - a) * sm(Math.max(0, t - w) / T), H = y => ({ y: Math.round(y) + '年', d: magAt(MAGH, y), c: 'はかった 記録が ある ころ' });
  if (st === 1) return H(go(2026, 1820, 3.5, .8)); // 今 → 200年前（ほぼ 0度）
  if (st === 2) return H(go(1820, 1800, 1.2)); // 伊能忠敬の ころ
  if (st === 3) return H(go(1800, 1660, 2.5)); // 江戸時代の 始め（東へ 6度）
  if (st === 4) { const y = go(1660, -8000, 4); return y >= 1600 ? H(y) : { y: agoS(Math.round((2026 - y) / 100) * 100), d: magAt(MAGO, y), c: '土や 岩から 調べた だいたい' }; } // 約1万年前まで
  if (st === 5) return { y: '77万年前', d: 1.1, f: sm(Math.max(0, t - .5) / 1.2), c: 'はりの 赤い 方が 南を 指した' };
  return { y: '1億年前', d: 0, v: 1, c: '日本は まだ 大陸の はし' };
}

// ---- 日本の図（ふだん見る向き。ここだけ上が真北）
const TOWN = [['那覇', 'なは', 26, 176, 6, 26, -8], ['東京', '', 134, 100, 8, 24, -2], ['札幌', 'さっぽろ', 150, 40, 10, -30, -2]]; // [名前, 読み, x, y, ずれ, 札の位置]
function jmap() {
  g.fillStyle = '#1c3557'; g.fillRect(0, 0, W, H); g.fillStyle = g.strokeStyle = '#639922';
  g.beginPath(); [[136, 30], [156, 26], [172, 38], [162, 50], [146, 52], [134, 46]].forEach(p => g.lineTo(p[0], p[1])); g.fill();
  g.lineWidth = 13; g.lineCap = g.lineJoin = 'round'; g.beginPath(); [[144, 62], [142, 84], [132, 104], [110, 112], [86, 116], [66, 124]].forEach(p => g.lineTo(p[0], p[1])); g.stroke();
  g.beginPath(); g.ellipse(90, 130, 10, 5, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(56, 138, 8, 11, 0, 0, 7); g.fill(); disc(26, 176, 3, '#639922'); disc(32, 170, 2, '#639922');
}

const AC = [108, 100]; // 地図を 回す 中心（磁北線の 上。コンパスを 置く 所）
// ---- 100歩の実験（上から。真北は左上）
const P0 = [196, 160], TN = 300, PXS = 1.45;
const wpos = (a, n, sc) => [P0[0] + vx(a) * n * (sc || PXS), P0[1] + vy(a) * n * (sc || PXS)];
function walker(p, c) { disc(p[0], p[1], 6, '#412402'); disc(p[0], p[1], 5, c); }

Object.assign(VIEW, {
  night(sc, Z, t) {
    const k = sc.k, now = performance.now();
    if (k === 'cmp' || k === 'two') return ncmp(sc, Z, t);
    const camp = k === 'fire' || k === 'come' || k === 'meet', rot = k === 'ff' ? Z.acc * 40 : camp ? 0 : 100;
    nsky(rot, k === 'ff' || k === 'find' || k === 'pol');
    if (k === 'pol' || k === 'marks' || k === 'dawn') polaris(k === 'pol' ? t : 9, HZ - PY - 12);
    if (k === 'pol') tag('北極星', 'ほっきょくせい', PX + 30, PY - 4);
    if (sc.vega) { // 版38：1万2千年 先の 北の 目印＝ベガ。北の 目印が 通る 大きな 輪（1行め）と、2行め「北も 長い 旅」で 黄色い 印が 輪を 回って ベガへ
      const V = [40, 100], C = [(PX + V[0]) / 2, (PY + V[1]) / 2], R = Math.hypot(PX - V[0], PY - V[1]) / 2, a0 = Math.atan2(PY - C[1], PX - C[0]), u = sm((t - .6) / 1);
      g.fillStyle = '#85B7EB'; for (let i = 0; i < 48 * u; i++) { const a = a0 - i / 48 * Math.PI * 2; g.fillRect(C[0] + Math.cos(a) * R - 1.5, C[1] + Math.sin(a) * R - 1.5, 3, 3); }
      if (u > .5) { glow(V[0], V[1], 3, '#E6F1FB', 1); tag('ベガ', 'おりひめ星', V[0] + 4, V[1] + 18); }
      const [two, t2] = line2(Z, t); if (two) { const w = sm(t2 / 3), a = a0 - w * Math.PI; glow(C[0] + Math.cos(a) * R, C[1] + Math.sin(a) * R, 4, YE, 1); if (w >= 1) lab('1万2千年 先', V[0] + 40, V[1] + 34, { bg: YE, z: 9 }); }
    }
    if (k === 'find') { Z.hit = [PX, PY, 5]; if (Z.miss && now - Z.miss < 1300) lab('その 星は 動いたぞ', CX, 130, { bg: '#fcfcfc', z: 10 }); }
    if (k === 'dawn') { g.fillStyle = 'rgba(0,0,0,' + (.75 + .2 * Math.sin(t * 5)) + ')'; g.beginPath(); g.moveTo(PX - 2, HZ); g.lineTo(PX - 18, HZ); g.lineTo(PX - 12 + Math.sin(t * 3) * 3, HZ - 40); g.lineTo(PX - 3, HZ - 60); g.fill(); } // 2つの北の間が黒くゆらぐ
    nground(t);
    if (k === 'marks' || k === 'dawn') { // 黄色い印＝星の真下、赤い印＝はりの指す先
      const c = k === 'dawn' || sc.both ? 2 : Z.got != null ? 2 : Z.cnt || 0;
      disc(PX, HZ, 4, YE); glow(PX - 20, HZ, 4, RE, 1);
      if (k === 'marks' && Z.got == null && !sc.both) Z.hit = c ? [PX - 20, HZ, 7] : [PX, HZ, 7];
      if (c >= 1) tag('星の北', '', PX + 28, HZ - 16, YE); if (c >= 2) tag('はりの北', '', PX - 52, HZ - 16, RE, '#fcfcfc');
    }
    if (camp) {
      const lx = 192, up = k === 'come' ? sm((t - 1) / .5) : 1; // 版13：たき火のそばに すわって いた リーダーが 顔を 上げる（前は 歩いて来て「！」）
      fire(146, 190, t); who('me', 84, 196, 0, t); who('han', 112, 196, 0, t);
      if (k !== 'fire') { who('lead', lx, 202 - 6 * up, 0, t); if (k === 'come' && t > 1.5) Z.hit = [lx, 186, 14]; }
    } else backs();
    if (sc.day) { g.fillStyle = 'rgba(239,159,39,' + sm(t / 3) * .45 + ')'; g.fillRect(0, 0, W, H); } // 夜が明ける
  },
  // 質問の答えの絵（14番）
  npic(sc, Z, t) {
    if (sc.k === 0) { nsky(100, 0); polaris(t, 70); g.fillStyle = '#16304f'; g.fillRect(0, 140, W, 60); for (let i = 0; i < 9; i++) { g.fillStyle = '#27507a'; g.fillRect(i * 30 + Math.sin(t + i) * 4, 150 + i % 3 * 12, 14, 2); } // 昔の船が星を見て進む
      g.fillStyle = '#633806'; g.beginPath(); g.moveTo(84, 150); g.lineTo(140, 150); g.lineTo(130, 162); g.lineTo(92, 162); g.fill(); g.fillRect(110, 112, 3, 38); g.fillStyle = '#F1EFE8'; g.beginPath(); g.moveTo(114, 114); g.lineTo(136, 144); g.lineTo(114, 144); g.fill(); }
    if (sc.k === 1) { g.fillStyle = '#85B7EB'; g.fillRect(0, 0, W, H); glow(50, 40, 12, YE, 1); g.fillStyle = '#3B6D11'; g.fillRect(0, 166, W, 34); comp(150, 96, 44, YA, YA - DEC, Math.sin(t * 9) * Math.exp(-t * 1.6) * .6, { noStr: 1 }); dots(150 + vx(YA) * 11, 96 + vy(YA) * 11, YA, 54, '#BA7517'); lab('昼', 50, 78, { z: 12, bg: '#fcfcfc' }); lab('はりの 向きは 夜と 同じ', 150, 160, { z: 9, bg: '#fcfcfc' }); }
    if (sc.k === 2) VIEW.night({ k: 'dawn' }, Z, t);
  },
  earth(sc, Z, t) {
    const k = sc.k, spin = k === 'spin' ? Math.min(Z.acc || 0, 2.5) * 144 + (Z.want ? t * 50 : 0) : sc.auto ? t * 70 : 0, d = [vx(AX), vy(AX)]; // 当てる間も回しつづける（動かない所が見えるように）
    g.fillStyle = '#10141c'; g.fillRect(0, 0, W, H); for (let i = 0; i < 24; i++) { g.fillStyle = '#9098a0'; g.fillRect(hsh(i, 11) * W, hsh(i, 13) * H, 1, 1); }
    if (sc.star) { line(NP[0], NP[1], AX, 64, 'rgba(252,252,252,.6)', 1); glow(NP[0] + d[0] * 64, NP[1] + d[1] * 64, 3, YE, 1); tag('北極星', 'ほっきょくせい', NP[0] + d[0] * 64 + 34, NP[1] + d[1] * 64 + 6); }
    globe(spin, 1);
    if (sc.ax) { line(SPo[0] - d[0] * 12, SPo[1] - d[1] * 12, AX, ER * 2 + 24, 'rgba(252,252,252,.75)', 2); tag('じく', '', SPo[0] + 14, SPo[1] + 14); }
    const wob = k === 'mag' ? WOB * Math.sin(t * Math.PI * 2 / WOBT) : 0; // 22番：じしゃくが 右・左へ 少しずつ ゆれる（2026-12-16 持ち主の「ゆれる案で」）。12±6度で、じくとは 重ならない
    if (sc.bar) { g.save(); g.translate(EX, EY); g.rotate(rad(AX + 12 + wob)); g.globalAlpha = sc.fl ? .4 : .8; g.fillStyle = '#412402'; g.fillRect(-5, -35, 10, 70); g.fillStyle = '#B4B2A9'; g.fillRect(-4, -34, 8, 68); g.restore(); } // ぼうじしゃく。色分けも字も付けない
    const fl = sc.fl || (k === 'mag' && Z.got != null ? sm((t - Z.got) / .8) : 0);
    if (fl) force(fl === true ? 1 : fl, wob);
    if (k === 'mag' && Z.got == null) { Z.hit = [EX, EY, 16]; lab('力を 見る', EX + 40, EY + 30, { bg: '#fcfcfc', z: 9 }); }
    if (sc.pole) { disc(NP[0], NP[1], 3, YE); tag('北極点', 'ほっきょくてん', NP[0] - 28, NP[1] + 2); }
    if (k === 'spin') { // 回っても動かない所は2つ。北がわが当たり、南がわは別の返事
      if (Z.want) { Z.hit = [NP[0], NP[1], 8]; Z.alt = [SPo[0], SPo[1], 8]; if (Z.miss && performance.now() - Z.miss < 1300) lab('そこは 動いたぞ', 190, 30, { bg: '#fcfcfc', z: 9 }); }
    }
    if (sc.paper) { g.save(); g.translate(JP[0], JP[1]); g.rotate(rad(YD)); g.fillStyle = '#412402'; g.fillRect(-10, -13, 20, 26); g.fillStyle = '#FAEEDA'; g.fillRect(-9, -12, 18, 24); g.fillStyle = YE; g.fillRect(-9, -12, 18, 3); g.restore(); lab('紙の 地図', JP[0] + 42, JP[1] + 8, { bg: '#fcfcfc', z: 9 }); } // 紙の上のふちが、黄色い線の方を向く
    if (sc.yl) { yline(); const m = [(JP[0] + NP[0]) / 2, (JP[1] + NP[1]) / 2], two = sc.yt === 2 || Z.got != null && k === 'true'; if (k === 'true' && Z.got == null) Z.hit = [m[0], m[1], 9]; if (sc.yt) tag(two ? '星の北＝真北' : '星の北', two ? 'しんぽく' : '', 196, 40, YE); }
    if (sc.rb) { arrow(JP[0], JP[1], RD, 24, RE, 3); const two = sc.rt === 2 || Z.got != null && k === 'magn'; if (k === 'magn' && Z.got == null) Z.hit = [JP[0] + vx(RD) * 14, JP[1] + vy(RD) * 14, 9]; if (sc.rt) tag(two ? 'はりの北＝磁北' : 'はりの北', two ? 'じほく' : '', 190, 72, RE, '#fcfcfc'); }
    if (k === 'ndl') { // コンパスを日本の上へ。はりが足元のすじと同じ向きにそろう
      const u = Z.got != null ? sm((t - Z.got) / 1) : 0; if (Z.got == null) Z.hit = [JP[0], JP[1], 9];
      comp(mix(200, JP[0], u), mix(150, JP[1], u), mix(20, 11, u), RD, u >= 1 ? RD : 40 + Math.sin(t * 2) * 25 * (1 - u) + (RD - 40) * u, 0, { noStr: 1 });
    }
    if (sc.hold) { glow(JP[0], JP[1], 13, YE, .35 + .2 * Math.sin(t * 4)); comp(JP[0], JP[1], 11, RD, RD + Math.sin(t * 9) * Math.exp(-t * 1.6) * 30, 0, { noStr: 1 }); lab('コンパス', JP[0] + 34, JP[1] + 16, { bg: '#fcfcfc', z: 9 }); } // 版37：はりが 地球の 力の すじと 手を つなぐ（クエスト2の 17番）
    if (sc.wedge) { wedge(JP[0], JP[1], YD, DEC, 30); zoomP(162, 96, 74, 96, YA, DEC, '北の ずれ'); }
    if (k === 'gap') { // 2本の 間を 指で なぞる（かくだいの 中）。なぞった あとは だいだい色
      if (Z.tr && Z.tr.length > 1) { g.strokeStyle = 'rgba(239,159,39,.9)'; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); Z.tr.forEach(p => g.lineTo(p[0], p[1])); g.stroke(); }
      if (Z.got == null) Z.hit = [200, 146, 12]; else { g.strokeStyle = YE; g.lineWidth = 3; rr(g, 162, 96, 74, 96, 6); g.stroke(); glow(200, 146, 6, '#EF9F27', 1); }
    }
    if (k === 'pull') { // じくの 先を 指で のばす。北極星に とどくと 光る
      const e = Z.got != null ? Math.max(Z.ext || 0, 64 * sm((t - Z.got) / .5)) : Z.ext || 0, sx = NP[0] + d[0] * 64, sy = NP[1] + d[1] * 64;
      line(NP[0], NP[1], AX, e, 'rgba(252,252,252,.75)', 2); glow(sx, sy, 3, YE, e >= 60 ? 1 : .35);
      if (e >= 60) tag('北極星', 'ほっきょくせい', sx + 34, sy + 6); else { lab('のばして みよう', 178, 16, { c: '#fcfcfc', z: 9 }); if (Z.got == null) Z.hit = [NP[0] + d[0] * e, NP[1] + d[1] * e, 9]; }
    }
    if (sc.inset) { disc(200, 150, 31, '#fcfcfc'); disc(200, 150, 30, NIGHT); const r = (t * 70) % 360; [7, 13, 19, 25].forEach((q, i) => { g.strokeStyle = 'rgba(252,252,252,.6)'; g.lineWidth = 1; g.beginPath(); g.arc(200, 150, q, rad(i * 80 - 90), rad(i * 80 - r - 90), true); g.stroke(); }); g.fillStyle = YE; g.fillRect(199, 149, 2, 2); lab('星空', 200, 190, { c: '#fcfcfc', z: 9 }); } // 4番の星空が、地球と同じ速さで回る
    if (sc.fade) veil(1 - sm(t / 1.2));
  },
  // 森の絵（上が北とはかぎらない）と、紙の地図（上が真北）
  pair(sc, Z, t) {
    g.fillStyle = NAVY; g.fillRect(0, 0, W, H);
    g.save(); g.beginPath(); g.rect(14, 40, 96, 110); g.clip(); g.fillStyle = '#C0DD97'; g.fillRect(14, 40, 96, 110); roads(62, 95, [270, 0, 90, 180], 80, 10); trees(62, 95, [270, 0, 90, 180], 3, 60); g.restore();
    glow(18, 95, 5, RE, 1); lab('北', 30, 82, { c: '#fcfcfc', bg: RE, z: 10 }); lab('森の 絵', 62, 164, { c: '#fcfcfc', z: 10 }); lab('北は 左', 62, 28, { c: '#fcfcfc', z: 9 });
    g.fillStyle = '#FAEEDA'; g.fillRect(134, 40, 88, 110); g.strokeStyle = 'rgba(133,79,11,.4)'; g.lineWidth = 1; [[170, 84, 26], [170, 84, 15], [196, 124, 14]].forEach(q => { g.beginPath(); g.arc(q[0], q[1], q[2], 0, 7); g.stroke(); });
    lab('紙の 地図', 178, 164, { c: '#fcfcfc', z: 10 });
    if (Z.got != null) { g.fillStyle = YE; g.fillRect(134, 40, 88, 5); lab('上＝真北', 178, 28, { bg: YE, z: 10 }); } // おすと 上の はしが 黄色く なる
    else { lab('上は どっち？', 178, 28, { c: '#fcfcfc', z: 9 }); if (S.act === 'tap') Z.hit = [178, 44, 12]; }
  },
  japan(sc, Z, t) {
    const k = sc.k;
    if (k === 'three') { // 3つの町のずれを ならべる
      g.fillStyle = NAVY; g.fillRect(0, 0, W, H);
      TOWN.forEach((q, i) => { if (t < i * .7) return; wedge(40 + i * 76, 168, 0, q[4] * sm((t - i * .7) / .6), 112); tag(q[0], q[1], 40 + i * 76, 22); lab(q[4] + '度', 40 + i * 76, 184, { c: '#fcfcfc', z: 12 }); });
      lab('南', 12, 100, { c: '#9098a0', z: 9 }); lab('北', 228, 100, { c: '#9098a0', z: 9 }); return;
    }
    jmap();
    for (let x = 20; x < 180; x += 28) for (let y = 24; y < 190; y += 28) arrow(x, y, -(6 + (176 - y) / 34), 7, 'rgba(226,75,74,.3)', 1); // うすい 力のすじ
    if (k === 'all') { [[150, 40, 10], [142, 74, 9], [134, 100, 8], [100, 114, 7], [60, 132, 7], [26, 176, 6]].forEach(q => wedge(q[0], q[1] + 8, 0, q[2], 26)); lab('どこでも 左（西）へ', 196, 150, { c: '#fcfcfc', z: 9 }); return; }
    const sel = sc.town != null ? sc.town : Z.town;
    TOWN.forEach((q, i) => { if (i !== sel) { disc(q[2], q[3], 4, '#412402'); disc(q[2], q[3], 3, '#fcfcfc'); } tag((Z.seen && Z.seen[i] ? '✓' : '') + q[0], q[1], q[2] + q[5], q[3] + q[6]); });
    if (Z.dp) comp(Z.dp[0], Z.dp[1], 12, 0, -6, 0, { noStr: 1 }); // 指で 引っぱって いる コンパス
    if (sel == null) { if (!Z.dp && S.act === 'towns') { comp(206, 140, 12, 0, -6, Math.sin(t * 3) * .3, { noStr: 1 }); lab('町へ 動かそう', 206, 112, { c: '#fcfcfc', z: 9 }); } else if (!Z.dp) lab('町を えらぼう', 208, 100, { c: '#fcfcfc', z: 9 }); return; }
    const q = TOWN[sel], u = Z.tt ? sm((performance.now() - Z.tt) / 500) : 1;
    comp(q[2], q[3], 12, 0, -q[4], (1 - u) * Math.sin(t * 20) * .5, { noStr: 1 }); line(q[2], q[3] - 13, 0, 12, YE, 2);
    g.fillStyle = '#10141c'; rr(g, 182, 14, 54, 172, 6); g.fill(); wedge(216, 168, 0, q[4] * u, 122); lab(q[0], 209, 24, { c: '#fcfcfc', z: 10 }); lab('北の ずれ', 209, 178, { c: '#fcfcfc', z: 8 }); lab(q[4] + '度', 198, 60, { c: YE, z: 14 });
  },
  w100(sc, Z, t) {
    const k = sc.k;
    if (k === 'far') { // 画面が引く。1000歩ぶん
      g.fillStyle = '#C0DD97'; g.fillRect(0, 0, W, H); const s = .2, n = sc.go ? 100 + 900 * Math.min(1, (Z.acc || 0) / S.need) : 1000, a = wpos(TN, n, s), b = wpos(TN - DEC, n, s), o = [18, 16]; // go＝おしつづけて 1000歩まで 歩く（版19）
      const P = p => [p[0] + o[0], p[1] + o[1]], y1 = P(a), r1 = P(b), st = P(P0), sn = P(wpos(TN, 1000, s));
      dots(st[0], st[1], TN, n * s, YE); dots(st[0], st[1], TN - DEC, n * s, RE); stone(sn[0], sn[1] + 6, 1, t); walker(y1, YE); walker(r1, RE); mist(0, 0, W, H, .5, t);
      lab('？', r1[0], r1[1] - 14, { z: 11, c: '#fcfcfc', bg: '#378ADD' }); lab('100歩で 14歩', 150, 96, { bg: '#fcfcfc', z: 10 }); if (n >= 1000) lab('1000歩で 140歩', 86, 150, { bg: '#fcfcfc', z: 10 });
      if (sc.go) { lab(Math.round(n) + '歩', 200, 20, { bg: '#fcfcfc', z: 13 }); if (held && n < 1000) step(); }
      if (pick.p35 != null) lab('きみの 予想：' + ['1歩', '14歩', '50歩'][pick.p35], 172, 18, { bg: '#fcfcfc', z: 9 });
      return;
    }
    const n = k === 'go' ? Math.min(100, (Z.acc || 0) * 20) : 0, st = wpos(TN, 100), y = wpos(TN, n), r = wpos(TN - DEC, n);
    g.fillStyle = '#C0DD97'; g.fillRect(0, 0, W, H); disc(P0[0], P0[1], 22, '#FAEEDA'); [[30, 30], [60, 170], [110, 184], [150, 26], [212, 60], [20, 124], [100, 22], [226, 110]].forEach(q => tree(q[0], q[1]));
    dots(P0[0], P0[1], TN, 145, YE); if (sc.red || k === 'go') dots(P0[0], P0[1], TN - DEC, k === 'go' ? n * PXS : 34, RE);
    stone(st[0], st[1] + 6, n >= 100, t); walker(r, RE); walker(y, YE);
    if (k === 'go') { if (n > 0 && n < 100 && held) step(); if (n > 8) { g.strokeStyle = '#412402'; g.lineWidth = 1; g.beginPath(); g.moveTo(y[0], y[1]); g.lineTo(r[0], r[1]); g.stroke(); } lab(Math.round(n) + '歩', 200, 20, { bg: '#fcfcfc', z: 13 }); lab('間 ' + Math.round(n * .1405) + '歩', 200, 42, { c: '#fcfcfc', bg: RE, z: 11 }); }
    else { lab('100歩 先の 石', st[0] + 8, st[1] - 26, { bg: '#fcfcfc', z: 9 }); lab('黄＝地図の 向き', 178, 186, { bg: YE, z: 8 }); if (sc.red) lab('赤＝はりの 向き', 100, 186, { bg: RE, c: '#fcfcfc', z: 8 }); }
  },
  // リーダーの失敗談：きりの中、小屋の横を通りすぎる
  hut(sc, Z, t) {
    g.fillStyle = '#9fb89a'; g.fillRect(0, 0, W, H); trees(120, 100, [90, 270], 9, 130);
    g.fillStyle = '#633806'; g.fillRect(132, 70, 40, 26); g.fillStyle = '#854F0B'; g.beginPath(); g.moveTo(126, 72); g.lineTo(152, 50); g.lineTo(178, 72); g.fill(); g.fillStyle = YE; g.fillRect(146, 80, 8, 8);
    const x = 236 - (t * 26) % 260; dots(236, 150, 270, 236 - x, RE); who('lead', x, 152, 0, t, 1); if (x < 170 && x > 90) lab('？', x, 118, { z: 12, c: '#fcfcfc', bg: '#378ADD' });
    mist(0, 0, W, H, .8, t); veil(.3);
    const [two, t2] = line2(Z, t); if (!two) return; // 版38：2行め「山の そうなんで いちばん 多いのは 道まよい。10人に 3人」＝10人の うち 3人が 光る
    g.fillStyle = NAVY; g.fillRect(0, 0, W, H); tg.clearRect(0, 0, tg.canvas.width, tg.canvas.height); lab('山の そうなん 10人', CX, 18, { c: '#fcfcfc', z: 11 });
    for (let i = 0; i < 10; i++) { const px = 32 + (i % 5) * 44, py = 64 + Math.floor(i / 5) * 64, on = i < 3 && t2 > .6 + i * .35, c = on ? '#EF9F27' : '#888780';
      disc(px, py - 14, 7, on ? '#FAEEDA' : '#B4B2A9'); g.fillStyle = c; rr(g, px - 9, py - 5, 18, 20, 4); g.fill(); g.fillRect(px - 7, py + 15, 5, 12); g.fillRect(px + 2, py + 15, 5, 12);
      if (on) lab('？', px + 13, py - 22, { z: 10, c: '#fcfcfc', bg: '#378ADD' }); }
    if (t2 > 1.8) lab('道まよい 3人', CX, 184, { bg: YE, z: 11 });
  },
  // 紙の地図に磁北線を引く
  paper(sc, Z, t) {
    const now = performance.now(), tl = sc.tilt != null ? sc.tilt : Z.tilt || 0, bad = Z.bad && now - Z.bad < 500 ? Math.sin((now - Z.bad) / 500 * Math.PI) * 6 : 0, rot = sc.al ? Z.rot || 0 : 0;
    g.fillStyle = NAVY; g.fillRect(0, 0, W, H);
    g.save(); if (rot) { g.translate(AC[0], AC[1]); g.rotate(rad(rot)); g.translate(-AC[0], -AC[1]); } // al＝地図を 回す（回す 中心は 磁北線の 上）
    g.fillStyle = '#FAEEDA'; g.fillRect(56, 10, 128, 180);
    g.strokeStyle = 'rgba(133,79,11,.35)'; g.lineWidth = 1; [[96, 66, 26], [96, 66, 15], [152, 128, 28], [152, 128, 17], [152, 128, 7]].forEach(q => { g.beginPath(); g.arc(q[0], q[1], q[2], 0, 7); g.stroke(); }); disc(88, 144, 9, '#85B7EB');
    if (tl > 0) { g.fillStyle = 'rgba(239,159,39,.5)'; g.beginPath(); g.moveTo(120, 184); g.arc(120, 184, 130, rad(-tl - 90), rad(-90)); g.fill(); }
    line(120, 184, 0, 164, YE, 2); line(120, 184, bad - tl, 164, RE, 2);
    lab('上＝真北', 152, 18, { z: 8, bg: YE }); lab(tl + '度', 84, 26, { z: 14, c: RE, bg: '#fcfcfc' });
    if (sc.tag) tag('磁北線', 'じほくせん', 84, 60, RE, '#fcfcfc');
    g.restore();
    if (Z.bad && now - Z.bad < 1300 && !sc.q) lab('日本では 西（左）へ', 120, 100, { bg: '#fcfcfc', z: 10 }); // q＝おさらいの 問い（答えは 言わない）
    if (sc.al) { comp(AC[0], AC[1], 22, -8, -8, 0, { noStr: 1, glow: Z.got != null }); if (Z.got == null) lab('地図を 回そう', 196, 186, { c: '#fcfcfc', z: 9 }); else { g.strokeStyle = YE; g.lineWidth = 2; g.beginPath(); g.arc(AC[0], AC[1], 26 + Math.sin(t * 6), 0, 7); g.stroke(); } } // はりは いつも 磁北（-8度）。地図の 磁北線を はりに そろえる
    if (sc.cmp) { comp(128, 112, 30, -tl, -tl, Math.sin(t * 9) * Math.exp(-t * 1.6) * .6, { noStr: 1, glow: 1 }); g.strokeStyle = YE; g.lineWidth = 2; g.beginPath(); g.arc(128, 112, 34 + Math.sin(t * 6), 0, 7); g.stroke(); }
  },
  // 「もっと知りたい」の答えの絵（45番）
  ans(sc, Z, t) {
    const k = sc.k;
    if (k === 0) { // 東京の じしゃくの ずれを、2026年から 昔へ さかのぼる（2026-12-16 持ち主の 指示）。数字の 出どころは docs の 版27
      const P = magPast(sc.st || 0, sc.e ? 99 : t); jmap(); if (P.v) { g.fillStyle = 'rgba(16,20,28,.6)'; g.fillRect(0, 0, 180, H); }
      if (!P.v) comp(134, 100, 14, 0, P.d + 180 * (P.f || 0), 0, { noStr: 1 }); // はり。東が＋。77万年前は 赤い 方が 南へ 回る
      g.fillStyle = '#10141c'; rr(g, 182, 14, 54, 172, 6); g.fill(); lab(P.y, 209, 24, { c: '#fcfcfc', z: P.y.length > 5 ? 9 : 11 });
      if (P.v) lab('？', 209, 96, { c: '#fcfcfc', z: 30 });
      else if (P.f != null) { lab('北と', 209, 70, { c: YE, z: 12 }); lab('南が', 209, 92, { c: YE, z: 12 }); lab('反対', 209, 114, { c: YE, z: 12 }); }
      else { wedge(209, 172, 0, -P.d, 108); const a = Math.round(Math.abs(P.d)); lab(!a ? '0度' : (P.d < 0 ? '西 ' : '東 ') + a + '度', 209, 46, { c: YE, z: 12 }); }
      if (P.v) spr(DINO, 52, 70, 5, { d: '#639922', k: '#10141c' }); // 1億年前：きょうりゅうの 時代
      lab(P.c, 90, 182, { bg: '#fcfcfc', z: 9 });
    }
    if (k === 1) { g.fillStyle = '#10141c'; g.fillRect(0, 0, W, H); disc(CX, 100, 80, '#378ADD'); disc(CX, 100, 74, '#BA7517'); disc(CX, 100, 46, RE); for (let i = 0; i < 6; i++) { g.strokeStyle = '#F8C830'; g.lineWidth = 2; g.beginPath(); g.arc(CX, 100, 26 + i % 3 * 7, t * (1 + i % 2) + i, t * (1 + i % 2) + i + 1.6); g.stroke(); } disc(CX, 100, 18, YE); lab('とけた 鉄の 流れ', CX, 186, { c: '#fcfcfc', z: 10 });
      const [two, t2] = line2(Z, t); if (two) { // 版38：2行め「77万年前は 北と 南が 反対。千葉の がけに あとが 残る」＝がけの しまもようの 1本が 光り、その 時の はりは 赤い 方が 南
        tg.clearRect(0, 0, tg.canvas.width, tg.canvas.height); g.fillStyle = '#85B7EB'; g.fillRect(0, 0, W, H); g.fillStyle = '#378ADD'; g.fillRect(0, 178, W, 22);
        ['#C9A46A', '#A9824A', '#D6B97F', '#8E6A3A', '#C9A46A', '#B08A52', '#D6B97F', '#9C7845'].forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.moveTo(0, 40 + i * 17); g.lineTo(150, 30 + i * 17); g.lineTo(150, 47 + i * 17); g.lineTo(0, 57 + i * 17); g.fill(); });
        const on = sm((t2 - .5) / .8); if (on > 0) { g.globalAlpha = on; g.fillStyle = YE; g.beginPath(); g.moveTo(0, 108); g.lineTo(150, 98); g.lineTo(150, 104); g.lineTo(0, 114); g.fill(); g.globalAlpha = 1; }
        lab('千葉の がけ', 70, 16, { bg: '#fcfcfc', z: 10 });
        if (t2 > 1.2) { dots(150, 101, 90, 18, YE); g.fillStyle = '#10141c'; rr(g, 168, 52, 66, 104, 6); g.fill(); lab('77万年前', 201, 64, { c: '#fcfcfc', z: 9 });
          const a = 150; comp(201, 104, 20, 0, a, 0, { noStr: 1 }); lab('南', 201 + vx(a) * 28, 104 + vy(a) * 28, { bg: '#fcfcfc', z: 9 }); lab('北', 201 + vx(a + 180) * 28, 104 + vy(a + 180) * 28, { c: '#fcfcfc', bg: RE, z: 9 }); }
        if (t2 > 2) lab('北と 南が 反対', 201, 146, { c: YE, z: 9 }); }
    } // 地球の切り口
    if (k === 2) { g.fillStyle = NIGHT; g.fillRect(0, 0, W, H); const D = [[206, 150], [180, 138], [158, 132], [134, 134], [126, 156], [98, 160], [94, 136]], a = D[5], b = D[6], u = sm(t / 3), e = [b[0] + (b[0] - a[0]) * 5 * u, b[1] + (b[1] - a[1]) * 5 * u]; // ひしゃくの形。先の2つを5つ分のばす
      g.strokeStyle = 'rgba(252,252,252,.4)'; g.lineWidth = 1; g.beginPath(); D.forEach(p => g.lineTo(p[0], p[1])); g.lineTo(D[3][0], D[3][1]); g.stroke(); D.forEach(p => disc(p[0], p[1], 2, '#fcfcfc'));
      g.strokeStyle = YE; g.lineWidth = 1; g.beginPath(); g.moveTo(b[0], b[1]); g.lineTo(e[0], e[1]); g.stroke(); for (let i = 1; i <= 5 * u; i++) disc(b[0] + (b[0] - a[0]) * i, b[1] + (b[1] - a[1]) * i, 1.5, YE);
      if (u >= 1) { glow(e[0], e[1], 3, YE, 1); tag('北極星', 'ほっきょくせい', e[0] + 32, e[1] + 2); } lab('先の 2つを 5つ分', 150, 186, { c: '#fcfcfc', z: 10 }); }
    if (k === 3) { g.fillStyle = NAVY; g.fillRect(0, 0, W, H); comp(64, 96, 40, 300, 300, 0, { noStr: 1 }); lab('0', 64 + vx(300) * 52, 96 + vy(300) * 52, { z: 14, c: RE, bg: '#fcfcfc' }); tag('磁北', 'じほく', 64, 166, RE, '#fcfcfc');
      g.fillStyle = '#FAEEDA'; g.fillRect(140, 46, 76, 100); line(178, 140, 0, 88, YE, 2); lab('0', 178, 36, { z: 14, c: '#412402', bg: YE }); tag('真北', 'しんぽく', 178, 166, YE);
      const [two, t2] = line2(Z, t); if (two) { // 版38：2行め「飛行場の 道の 数字も 磁北。磁北が 動くと 書き直す」＝道の はしの 数字に ×、新しい 数字を ぬる（れい）
        tg.clearRect(0, 0, tg.canvas.width, tg.canvas.height); g.fillStyle = '#9fb89a'; g.fillRect(0, 0, W, H);
        g.save(); g.translate(96, 100); g.rotate(rad(-20)); g.fillStyle = '#5F5E5A'; g.fillRect(-26, -120, 52, 240); g.fillStyle = '#fcfcfc'; for (let y = -110; y < 30; y += 22) g.fillRect(-2, y, 4, 12);
        g.restore(); const nx = 96 + vx(160) * 56, ny = 100 + vy(160) * 56; // 道の はしの 数字：34 に × → 35 に ぬりかえ
        if (t2 < 1.8) { lab('34', nx, ny, { c: '#fcfcfc', z: 22 }); if (t2 > .8) lab('×', nx, ny, { c: '#378ADD', z: 40 }); }
        else { glow(nx, ny, 16, YE, .35); lab('35', nx, ny, { c: '#fcfcfc', z: 22 }); lab('書き直す', nx + 56, ny, { bg: YE, z: 10 }); }
        lab('飛行場の 道（れい）', 186, 18, { bg: '#fcfcfc', z: 9 }); comp(186, 66, 20, 352, 352, 0, { noStr: 1 }); tag('磁北', 'じほく', 186, 98, RE, '#fcfcfc'); }
    }
  },
  // 3択の札（字だけ）。S.opts の数だけならべる
  shen(sc, Z, t) { // 版41：しんかつ（900年 あまり 前の 中国の 学者）。南＝右、北＝左。はりの 南の はしは 真南より 少し 東（上）
    const [two] = line2(Z, t), nd = (x, y, a, L) => { g.lineCap = 'round'; g.lineWidth = 3; g.strokeStyle = RE; g.beginPath(); g.moveTo(x, y); g.lineTo(x + vx(a + 180) * L, y + vy(a + 180) * L); g.stroke(); g.strokeStyle = '#B4B2A9'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + vx(a) * L, y + vy(a) * L); g.stroke(); disc(x, y, 2, '#fcfcfc'); }; // a＝南の はしの 向き（赤＝北の はし）
    const top = (x, y, r, lb) => { g.fillStyle = '#10141c'; rr(g, x - r, y - r, r * 2, r * 2, 6); g.fill(); g.strokeStyle = '#fcfcfc'; g.lineWidth = 1; g.stroke(); dots(x - r + 6, y, 90, r * 2 - 12, YE); lab('南', x + r - 10, y + 12, { z: 8, bg: YE }); lab('北', x - r + 10, y + 12, { z: 8, c: '#fcfcfc', bg: RE }); lab('東', x, y - r + 9, { z: 7, c: '#fcfcfc' }); nd(x, y, 90 - DEC, r - 8); if (lb) lab(lb, x, y + r + 10, { z: 8, c: '#fcfcfc' }); };
    g.fillStyle = '#2a1d12'; g.fillRect(0, 0, W, H); g.fillStyle = '#4a3a28'; g.fillRect(0, 150, W, 50);
    if (sc.k === 'both') { top(66, 92, 46, '900年 あまり 前'); top(174, 92, 46, '今の 日本'); lab('同じ 向きに ずれる', CX, 176, { z: 10, c: '#412402', bg: YE }); return; }
    glow(196, 60, 6 + Math.sin(t * 6), '#EF9F27', 1); g.fillStyle = '#E9D9B0'; g.fillRect(192, 66, 8, 22); // ろうそく
    g.fillStyle = '#854F0B'; g.fillRect(40, 128, 170, 8); g.fillRect(50, 136, 6, 20); g.fillRect(194, 136, 6, 20); // つくえ
    if (sc.k === 'ito') { g.fillStyle = '#633806'; g.fillRect(118, 40, 4, 88); g.fillRect(118, 40, 50, 4); g.strokeStyle = '#fcfcfc'; g.lineWidth = 1; g.beginPath(); g.moveTo(160, 44); g.lineTo(160, 96); g.stroke(); const w = Math.sin(t * 1.5) * 4 * Math.exp(-t * .3); g.save(); g.translate(160, 98); g.scale(1, .35); nd(0, 0, 90 + w, 26); g.restore(); lab('細い 糸', 186, 70, { z: 8, bg: '#fcfcfc' });
      if (two) { g.fillStyle = '#E9D9B0'; rr(g, 26, 40, 80, 56, 4); g.fill(); lab('世界で いちばん', 66, 58, { z: 8 }); lab('古い 記録', 66, 76, { z: 9 }); glow(100, 44, 4, YE, 1); } }
    else { g.fillStyle = '#378ADD'; rr(g, 56, 84, 30, 44, 6); g.fill(); disc(71, 74, 10, '#E8B98A'); g.fillStyle = '#10141c'; g.fillRect(63, 62, 16, 5); g.fillStyle = '#fcfcfc'; g.fillRect(67, 80, 8, 6); // 学者（白い ひげ）
      g.fillStyle = '#E9D9B0'; rr(g, 94, 112, 60, 16, 3); g.fill(); g.fillStyle = '#412402'; for (let i = 0; i < 5; i++) g.fillRect(100 + i * 10, 115, 2, 10); lab('しんかつ', 71, 46, { z: 9, bg: '#fcfcfc' });
      if (two) top(170, 66, 40); else if (t > 1) lab('？', 104, 66, { z: 18, c: '#fcfcfc', bg: '#378ADD' }); }
    lab('900年 あまり 前の 中国', CX, 18, { z: 9, c: '#fcfcfc' });
  },
  kq(sc, Z, t) {
    g.fillStyle = NAVY; g.fillRect(0, 0, W, H); const n = sc.lb.length, xs = n === 2 ? [66, 174] : [44, 120, 196], w = n === 2 ? 96 : 68;
    xs.forEach((x, k) => {
      g.fillStyle = '#C0DD97'; rr(g, x - w / 2, 46, w, 104, 6); g.fill(); lab('アイウ'[k], x, 32, { bg: '#fcfcfc', z: 12 });
      sc.lb[k].forEach((s, j, a) => lab(s, x, 98 + (j - (a.length - 1) / 2) * 17, { z: 11 }));
      if (Z.ans === k) lab(k === S.ok ? '○' : '×', x, 98, { z: 56, c: k === S.ok ? RE : '#378ADD' });
    });
    Z.zones = xs.map(x => [x, 98, w / 2 + 2]);
  },
});

Object.assign(ACT, {
  askm() { // 聞きたいだけ聞く。「もう いい」で先へ
    pick.seen = pick.seen || {}; const bs = S.opts.map((o, k) => btn((pick.seen[k] ? '✓ ' : '') + o, () => { pick.q = k; pick.seen[k] = 1; askQ = o; next(); })); bs.forEach((b, k) => { b.style.cssText = 'font-size:15px;padding:3px'; if (S.ico) icoOn(b, S.ico[k]); }); // 小さい画面でも「もう いい」まで見えるように
    if (S.opts.every((o, k) => pick.seen[k])) return later(() => go(idx(S.done)), 300); // 全部に ✓ が ついたら 自動で 先へ（版21）
    row(bs[0], bs[1]); row(bs[2], bs[3]); const nb = btn(S.nb || 'もう いい', () => go(idx(S.done))); nb.style.cssText = 'min-height:34px;padding:2px 8px;font-size:16px'; $('ctl').append(nb); // 版38：高さ 667 の 画面に 入る ように 小さく（前は 9px はみ出して いた）
  },
  towns() { // コンパスを 3つの 町へ 動かす：絵の コンパスを 指で 町へ 引っぱる（ボタンも ある）
    Z.seen = {}; const pk = k => { Z.town = k; Z.tt = performance.now(); Z.seen[k] = 1; if (Object.keys(Z.seen).length === 3 && !Z.fin) { Z.fin = 1; later(next, 1800); } };
    row(...TOWN.map((q, k) => btn(q[1] ? rb(q[0], q[1]) : q[0], () => pk(k), 'turn')));
    Z.drag = { move: (x, y) => { Z.dp = [x, y]; }, up: (x, y) => { Z.dp = null; const k = TOWN.findIndex(q => Math.hypot(x - q[2], y - q[3]) < 26); if (k >= 0) { se('turn'); pk(k); } } };
  },
  tilt() { // 赤い 線を 西へ かたむける：線の 先を 指で 左へ 引っぱる（ボタンは 2度ずつ）。8度で 止まる。miss が ある 時は おさらいの 問い（東へ 動かすと 見直しへ）
    const q = S.miss != null; Z.tilt = 0;
    const done = () => { if (Z.tilt >= 8 && !Z.fin) { Z.tilt = 8; Z.fin = 1; se('good'); later(q ? () => go(idx(S.hit)) : next, 1300); } };
    const east = () => { if (Z.fin) return; Z.bad = performance.now(); if (q) { Z.fin = 1; later(() => go(idx(S.miss)), 900); } };
    row(btn('← 西へ', () => { if (Z.fin) return; Z.tilt += 2; done(); }, 'turn'), btn('東へ →', east, 'bad'));
    if (q) dkBtn(() => { dk = 1; go(idx(S.miss)); });
    Z.drag = { move: (x, y) => { if (Z.fin) return; const a = Math.atan2(x - 120, 184 - y) * 180 / Math.PI; if (a > 2) { if (!Z.bad || performance.now() - Z.bad > 600) { se('bad'); east(); } return; } Z.tilt = Math.max(0, Math.min(8, Math.round(-a))); done(); } };
  },
  pull() { // じくの 先を 指で 引っぱって のばす（光る 先を おしても のびる）。北極星に とどいたら ta を 言う
    Z.want = 1; Z.ext = 0;
    Z.drag = { move: (x, y) => { if (Z.got != null) return; Z.ext = Math.max(Z.ext, Math.min(64, (x - NP[0]) * vx(AX) + (y - NP[1]) * vy(AX))); if (Z.ext >= 56) gotIt(); } };
  },
  trace() { // 2本の 線の 間を 指で なぞる（光る 所を おしても よい）
    Z.want = 1; Z.tr = [];
    Z.drag = { move: (x, y) => { if (Z.got != null || x < 160 || x > 238 || y < 94 || y > 194) return; Z.tr.push([x, y]); if (Z.tr.length > 8) gotIt(); } };
  },
  align() { // 地図を 回して 磁北線を 赤いはりに そろえる：地図を 指で 回す（ボタンは 10度ずつ）
    Z.rot = 40; const chk = (lim = 5) => { if (Math.abs(Z.rot) < lim && Z.got == null) { Z.rot = 0; Z.drag = null; $('ctl').innerHTML = ''; gotIt(); } };
    row(btn('↺ 左へ 回す', () => { if (Z.got == null) { Z.rot -= 10; chk(); } }, 'turn'), btn('右へ 回す ↻', () => { if (Z.got == null) { Z.rot += 10; chk(); } }, 'turn'));
    let a0 = null, r0 = 0;
    Z.drag = { move: (x, y) => { if (Z.got != null) return; const a = Math.atan2(x - AC[0], AC[1] - y) * 180 / Math.PI; if (a0 == null) { a0 = a; r0 = Z.rot; } Z.rot = r0 + dif(a, a0); chk(); }, up: () => { a0 = null; chk(10); } }; // 指を はなした 時は 10度より 近ければ そろう
  },
});

// 外で ためそう「北の ずれ」の ほうこくの 絵：日本の 図と、えらんだ 度の ずれ
REPV.dec = R => { jmap(); lab('東京は 8度', 134, 124, { bg: '#fcfcfc', z: 9 }); g.fillStyle = '#10141c'; rr(g, 182, 14, 54, 172, 6); g.fill(); wedge(216, 168, 0, R.w, 122); lab('自分の 町', 209, 24, { c: '#fcfcfc', z: 9 }); lab('西へ', 198, 44, { c: '#fcfcfc', z: 10 }); lab(R.w + '度', 198, 66, { c: YE, z: 14 }); };

// ---- コマ（n＝コンテの番号）
const CZ = { v: 'night', k: 'cmp', zoom: 1 }, FAR = { v: 'w100', k: 'far' }, SN = (ex, t, sc, o) => Object.assign({ who: 'sen', ex, t, sc }, o);
const HN = (ex, t, sc, o) => Object.assign({ who: 'han', ex, t, sc }, o), ME = (ex, t, sc, o) => Object.assign({ who: 'me', ex, t, sc }, o), AG = (st, e) => ({ v: 'ans', k: 0, st, e }); // AG＝年代の 絵（北の ずれ18）
const INO = rb('伊能忠敬', 'いのう ただたか'), EDO = rb('江戸', 'えど');
const E0 = { v: 'earth', ax: 1, pole: 1 }, E1 = Object.assign({ yl: 1, yt: 2 }, E0), AGAIN = 'おしい。もう 1回 絵を 見て みよう。', L = (ex, t, sc, o) => Object.assign({ who: 'lead', ex, t, sc }, o);
const KA = [ // 前半「星の北と はりの北」（1〜28番）
  Q1[0],
  { n: 0, who: 'na', t: 'きみの 名前を 教えて ください。', sc: { v: 'name' }, act: 'name' },
  // 場面1：夜の広場と、動かない星
  { n: 1, who: 'sen', ex: 'ふつう', t: '夜に なった。きりの 上に、星が 出たのじゃ。', sc: { v: 'night', k: 'fire' } },
  { n: 2, sc: { v: 'night', k: 'come' }, act: 'tap', after: 0, se: 'sur', sd: 1200 },
  L('にっこり', 'おう、◯◯。ちゃんと 話すのは 初めてだな。おれは リーダーの イヌイだ。', { v: 'night', k: 'meet' }, { n: 2 }),
  { n: 3, ms: ['ミッション：動かない 星を さがす。', '夜空を 早回しして みよう。'], sc: { v: 'night', k: 'ff' }, act: 'hold', b: '早回し（おしつづける）', need: 2.5 },
  L('ふつう', '星は 1日 かけて 空を ひと回り する。だが 1つだけ 動かない。', { v: 'night', k: 'find' }, { n: 4, act: 'tap', quiet: 1, after: 0, hs: 'lit', tip: HOKS + 'を さがして タップして' }), // tip：声の 後に 黄色い 字で 点滅（2026-12-16 持ち主の 指示）
  L('にっこり', 'それが ' + HOKS + 'だ。いつも 北の 空に ある 目印だ。', { v: 'night', k: 'pol' }, { n: 5 }),
  // 場面2：予想して、たしかめて、おどろく
  L('ふつう', 'さて ◯◯。赤いはりは、' + HOKS + 'の 真下を 指すと 思うか？', { v: 'night', k: 'pol' }, { n: 6, ms: null, act: 'quiz', key: 'p6', opts: ['ア　ぴったり 指す', 'イ　少し ずれる', 'ウ　ぜんぜん ちがう'] }),
  { n: 7, who: 'han', ex: 'ふつう', t: '指すよ。北は 1つだもの。ぼくが 見せるね。', sc: { v: 'night', k: 'cmp', tip: 1 }, act: 'tap', after: 0, se: 'item', hs: 'pop' },
  // 班長のまちがい「北は 1つだもの」→ 絵では はりが星の真下から ずれている（きみが「あれ？」をおせる。おさなければ 5秒で班長が気づく）
  { n: 8, sc: CZ, act: 'are', hit: 'a8', T: 5 },
  // 版36：言われたら ほめずに あわてる（2026-12-17 持ち主）。pick.s8＝きみが 先に 気づいた 印で、あやまりの 言葉を かえる
  { n: 8, f: () => (pick.s8 = 0, { who: 'han', ex: 'おどろき', t: '…あれ？ 少し 左を 指してる。', sc: CZ }) },
  { n: 8, who: 'han', ex: 'こまった', t: 'え、え？ たしかに…', sc: CZ, to: 'c8' },
  { n: 8, id: 'a8', who: 'me', ex: 'おどろき', t: 'あれ？ はりが 星の 真下より 少し 左を 指してる！', sc: CZ },
  { n: 8, f: () => (pick.s8 = 1, { who: 'han', ex: 'おどろき', t: 'えっ!? …ほ、ほんとだ。 なんで？', sc: CZ }) },
  { n: 8, who: 'han', ex: 'こまった', t: 'ぼく、じしん まんまんで 言っちゃった…。', sc: CZ },
  { n: 8, id: 'c8', f: () => ({ who: 'han', ex: 'こまった', t: 'ごめん、◯◯。見ずに 言い切ったよ。' + (pick.s8 ? '気づいて くれて ありがとう。' : '次は 先に たしかめるね。'), sc: CZ }) },
  { n: 9, f: () => L('にっこり', pick.p6 === 1 ? '予想どおりだな。よく 考えた。' : 'おどろいたか。アカネ、おれも 昔、同じ 事を 言い切って おどろいた。', { v: 'night', k: 'cmp', zoom: 1, pred: 1 }, pick.p6 === 1 ? { t2: 'アカネ、おれも 昔、同じ 事を 言い切った。' } : {}) },
  { n: 10, who: 'me', ex: 'こまった', t: HAN + 'の コンパスが こわれて いるんですか？', sc: CZ },
  L('にっこり', 'こわれて いない。おれのも 出すぞ。くらべて みよう。', { v: 'night', k: 'two' }, { n: 11, act: 'tap', se: 'item', hs: 'pop' }),
  L('ふつう', 'ここでは どの コンパスも 同じだけ ずれる。2つの ずれを おして みよう。', { v: 'night', k: 'two', pair: 1 }, { n: 12, act: 'tap', taps: 2, hs: 'pop', ta: 'ぴったり 重なった。どれも 同じ 8度だ。' }),
  { n: 13, id: 'ask13', who: 'me', ex: 'ふつう', t: '', sc: { v: 'night', k: 'pol' }, act: 'ask', ico: ['star', 'sun', 'two'], done: 'aft15', nb: 'つづきを 聞く', opts: ['星が まちがって いるんですか？', '昼でも ずれるんですか？', 'どっちが 本当の 北なんですか？'] },
  { n: 14, f: () => L('にっこり', ['星も 正しい。' + HOKS + 'は 昔からの 北の 目印だ。', 'ずれる。星が 見えなくても、はりの 向きは 同じだ。', 'いい 問いだ。じつは どっちも 本当だ。'][pick.q || 0], { v: 'npic', k: pick.q || 0 }, { to: 'ask13' }) },
  L('ふつう', 'いいか ◯◯。北は 2つ ある。星の 北と、はりの 北だ。', { v: 'night', k: 'marks' }, { n: 15, id: 'aft15', act: 'tap', taps: 2, hs: 'pop' }),
  // 場面3：地球を外から見る
  { n: 16, ms: ['ミッション：2つの 北の 正体を 知る。', '地球を 外から 見て みよう。'], sc: { v: 'earth', fade: 1 } },
  L('ふつう', 'これが 地球だ。コマの ように 回って いる。', { v: 'earth', k: 'spin' }, { n: 17, act: 'hold', b: '回す（おしつづける）', need: 2.5, then: 'tap', tw: '動かない 所は どこか、おして みよう。', quiet: 1, alt: 's17', after: 0, hs: 'lit', to: 'k18' }),
  L('ふつう', 'おしい。そっちは 南の はしだ。日本に 近い 方を さがして みよう。', { v: 'earth', k: 'spin' }, { n: 17, id: 's17', act: 'tap', quiet: 1, alt: 's17', after: 0, hs: 'lit', to: 'k18' }),
  L('にっこり', '地球が 回るから、星が 回って 見えたんだ。', { v: 'earth', ax: 1, auto: 1, inset: 1 }, { n: 18, id: 'k18', se: 'turn' }),
  L('ふつう', 'じくの 先が ' + HOKT + 'だ。じくを のばすと、どこに とどくと 思う？', Object.assign({ k: 'pull' }, E0), { n: 19, act: 'pull', hs: 'lit', ta: 'そうだ。まっすぐ のばすと ' + HOKS + 'に とどく。' }),
  L('にっこり', 'だから 星の 北は、' + HOKT + 'へ 向かう 北だ。これが ' + SHIN + 'だ。', Object.assign({ star: 1, k: 'true', yl: 1, yt: 1 }, E0), { n: 20, act: 'tap', hs: 'pop' }),
  L('ふつう', '森の 絵は 上が 北とは かぎらない。紙の 地図の 上の はしを おして みよう。', { v: 'pair' }, { n: 21, act: 'tap', hs: 'pop', ta: '山で 使う 紙の 地図は、上が ' + SHIN + 'に なるよう 作って ある。' }),
  L('ふつう', 'はりは 地球の 北に 引かれる。そう 聞いた 事が あるか？ もう 少し くわしく 言うぞ。', Object.assign({ paper: 1 }, E1), { n: 22 }), // クエスト1の班長の大まかな説明を、リーダーが くわしくする（その質問を えらばなかった子もいるので「聞いた 事が あるか？」）
  L('ふつう', '地球は 大きな じしゃくだ。その はしは、' + HOKT + 'と 少し ちがう 所に ある。', Object.assign({ k: 'mag', bar: 1 }, E0), { n: 22, act: 'tap', hs: 'magic' }),
  L('にっこり', '赤いはりも じしゃくだ。地球の じしゃくの 力に そって ならぶ。', Object.assign({ k: 'ndl', bar: 1, fl: true }, E0), { n: 23, act: 'tap', hs: 'turn' }),
  L('にっこり', 'その 向きが はりの 北だ。じしゃくの 北だから、' + JI + 'と いう。', Object.assign({ k: 'magn', fl: .4, rb: 1, rt: 1 }, E0), { n: 24, act: 'tap', hs: 'pop' }),
  L('にっこり', '黄色い 線と 赤い すじの 間を、指で なぞって みよう。', Object.assign({ rb: 1, rt: 2, wedge: 1, k: 'gap' }, E1), { n: 25, act: 'trace', hs: 'pop', ta: 'そこが 北の ずれだ。' }),
  SN('ふつう', 'この ずれに、900年 あまり 前に 気づいた 人が おる。中国の 学者、しんかつじゃ。', { v: 'shen' }, { n: 25, ts: 'しんかつの はり', t2: 'はりの 南の はしが、真南より 少し 東へ ずれると 書き残したのじゃ。' }), // 版41：しんかつ（夢渓筆談）
  SN('にっこり', 'はりを 1本の 細い 糸で つるして、しらべたそうじゃ。', { v: 'shen', k: 'ito' }, { n: 25, t2: 'はりの ずれを 書いた、世界で いちばん 古い 記録と 言われて おるのじゃ。' }),
  ME('おどろき', 'え、900年も 前に？ 北の はしなら、少し 西…今の 日本と 同じだ！', { v: 'shen', k: 'both' }, { n: 25 }),
  L('にっこり', '昔の 人も、同じ はりを 見て、首を かしげて いたんだな。', { v: 'shen', k: 'both' }, { n: 25, te: 1 }),
  L('ふつう', 'では ◯◯。山の 紙の 地図の 上は どっちの 北だ？', { v: 'kq', lb: [['星の北', '（しんぽく）'], ['はりの北', '（じほく）'], ['どっちでも', 'ない']] }, { n: 26, id: 'q27', act: 'quiz', opts: ['ア　星の北（' + SHIN + '）', 'イ　はりの北（' + JI + '）', 'ウ　どっちでも ない'], ok: 0, hit: 'h27', miss: 'm27' }),
  L('にっこり', 'そうだ。地図は ' + SHIN + '、コンパスは ' + JI + 'だ。どっちも 本当の 北だ。', Object.assign({ paper: 1, rb: 1, rt: 2 }, E1), { n: 27, id: 'h27', to: 'e28' }),
  L('ふつう', 'おしい。地図の 紙を もう 1回 見て みよう。', Object.assign({ paper: 1 }, E1), { n: 27, id: 'm27', to: 'q27' }),
  SN('にっこり', '◯◯よ。北は 2つ あると 分かったのう。この 先は、その ずれを しらべるのじゃ。', { v: 'night', k: 'marks', both: 1 }, { n: 28, id: 'e28', ms: null, sb: 1, act: 'btn', b: 'クエストを 終える' }),
  { n: 28, id: 'bdg', sc: { v: 'badge', t1: '「星の北と はりの北」クリア！', t2: '星の 北の バッジ' }, act: 'fin', se: 'badge' },
];
const KB = [ // 後半「北の ずれ」（1〜24番。古い 番号−27）
  Q1[0],
  { n: 0, who: 'na', t: 'きみの 名前を 教えて ください。', sc: { v: 'name' }, act: 'name' },
  SN('にっこり', '◯◯よ。北は 2つ あると 知ったのう。今夜は その ずれを しらべるのじゃ。', { v: 'night', k: 'meet' }, { n: 1 }),
  // 場面4：ずれは場所で変わる
  { n: 2, id: 'k29', ms: ['ミッション：ずれの 大きさを しらべる。', '日本の 上で コンパスを 動かそう。'], sc: { v: 'japan' } },
  L('ふつう', '力の 向きは 場所で 少し ちがう。動かして たしかめて みよう。', { v: 'japan' }, { n: 3, act: 'towns' }),
  L('にっこり', '南の ' + NAHA + 'で 6度。東京で 8度。北の ' + SAPP + 'で 10度だ。', { v: 'japan', k: 'three' }, { n: 4 }),
  L('ふつう', '日本では、' + JI + 'は ' + SHIN + 'の どっちがわへ ずれる？', { v: 'kq', lb: [['左', '（西）'], ['右', '（東）'], ['ずれない']] }, { n: 5, id: 'q32', act: 'quiz', opts: ['ア　左（西）', 'イ　右（東）', 'ウ　ずれない'], ok: 0, hit: 'h32', miss: 'm32' }),
  L('にっこり', 'そうだ。日本では 西へ 6度から 10度だ。', { v: 'japan', k: 'all' }, { n: 6, id: 'h32', to: 'k34' }),
  L('ふつう', 'おしい。コンパスを 東京へ 動かして みよう。', { v: 'japan', town: 1 }, { n: 6, id: 'm32', to: 'q32' }),
  // 場面5：小さなずれが、大きなまちがいになる
  L('ふつう', 'あしたの 作戦だ。石は ' + SHIN + 'へ 100歩 先。地図で そう 分かった。', { v: 'w100' }, { n: 7, id: 'k34', ms: null }),
  // リーダーのまちがい（作戦の決め方）「8度の ずれは 気に しなくて いい」→ 仙人が、歩くと どうなるかを きりにうつして見せる
  L('にっこり', 'たった 100歩だ。8度の ずれは 気に しなくて いい。はりの 北へ 歩こう。', { v: 'w100', red: 1 }, { n: 8, act: 'are', hit: 'a35', to: 'c35' }),
  { n: 8, id: 'a35', who: 'me', ex: 'おどろき', t: 'あれ？ ずれた まま 歩いて いいんですか？', sc: { v: 'w100', red: 1 } },
  SN('にっこり', 'よく 気づいたのう、◯◯。', { v: 'w100', red: 1 }, { n: 8, se: 'good' }),
  SN('ふつう', 'イヌイよ。その 作戦で 歩くと どう なるか、きりに うつして 見せよう。', { v: 'w100', red: 1 }, { n: 9, id: 'c35', se: 'magic' }),
  SN('ふつう', '◯◯よ。100歩 歩くと、石から 何歩 ずれると 思う？', { v: 'w100', red: 1 }, { n: 9, act: 'quiz', key: 'p35', opts: ['ア　1歩', 'イ　14歩', 'ウ　50歩'] }),
  { n: 9, ms: ['ミッション：100歩の 実験。', '「歩く」を おして たしかめよう。'], sc: { v: 'w100', red: 1 } },
  SN('ふつう', '黄色が ' + SHIN + '、赤が はりの 北じゃ。間を よく 見て くれんか。', { v: 'w100', k: 'go' }, { n: 10, act: 'hold', b: '歩く（おしつづける）', need: 5 }),
  SN('ふつう', '100歩で 14歩の ずれじゃ。きりの 中では 石を 通りすぎるのじゃ。', { v: 'w100', k: 'far', go: 1 }, { n: 11, act: 'hold', b: '1000歩 歩く（おしつづける）', need: 3, tip: '「1000歩 歩く」を おしつづけて みよう', ta: '小さな ずれも、歩くほど 広がる。1000歩なら 140歩じゃ。' }),
  L('こまった', 'すまない、◯◯。おれの 作戦が あまかった。歩く 前で よかった。', FAR, { n: 12, ms: null }),
  L('こまった', 'じつは わかい ころも、これで 山小屋を 通りすぎた。また 同じ 事を した。', { v: 'hut' }, { n: 12, t2: '山の そうなんで いちばん 多いのは 道まよいだ。10人に 3人が そうだ。' }),
  { n: 13, who: 'me', ex: 'こまった', t: 'じゃあ、どうすれば いいんですか？', sc: { v: 'hut' } },
  L('ふつう', '地図に はりの 北の 線を 引くぞ。赤い 線を 西へ 8度 かたむけて くれるか。', { v: 'paper' }, { n: 14, act: 'tilt' }),
  L('にっこり', 'それが ' + JISEN + 'だ。はりの 北を 地図に うつした 線だ。', { v: 'paper', tilt: 8, tag: 1 }, { n: 15, se: 'pop' }),
  L('ふつう', '地図を 回して、' + JISEN + 'を 赤いはりに そろえて みよう。', { v: 'paper', tilt: 8, tag: 1, al: 1 }, { n: 16, act: 'align', hs: 'item', ta: 'この 線と 赤いはりを そろえれば、地図は 正しく 使える。' }),
  // 場面6：もっと知りたい（選べる）
  { n: 17, id: 'q44', who: 'lead', ex: 'にっこり', t: 'ほかに 聞きたい ことは あるか、◯◯。', sc: { v: 'night', k: 'meet' }, act: 'askm', done: 'q46', ico: ['time', 'core', 'dipper', 'two'], nb: 'おさらいへ', opts: ['ずれは ずっと 同じですか？', '地球は なぜ じしゃくなんですか？', HOKS + 'の さがし方は？', '0度は どっちの 北ですか？'] },
  { n: 18, f: () => !(pick.q || 0) ? L('ふつう', '変わる。年を さかのぼるぞ。今の 東京は 西へ 8度。200年 ほど 前は ほぼ 0だ。', { v: 'ans', k: 0, st: 1 }, {}) : L('にっこり', ['', '地球の おくで、とけた 鉄が 流れて いるからだ。', 'ひしゃくの 形の 7つ星を さがす。先の 2つを 5つ分 のばした 所だ。', 'コンパスの 0度は ' + JI + 'だ。地図の 0度は ' + SHIN + 'だ。'][pick.q || 0], { v: 'ans', k: pick.q || 0 }, { to: 'q44', t2: ['', '77万年前は 北と 南が 反対だった。千葉の がけに、その あとが 残って いる。', '', '飛行場の 道の 数字も ' + JI + 'だ。' + JI + 'が 動くと、数字を 書き直す。'][pick.q || 0] }) }, // t2＝答えの続き（豆知識）。 // to は f の中に書く（外に書いても S に入らない）
  // 版28：「ずれは ずっと 同じですか？」の 答え。年代を さかのぼり、変わる たびに 話が 入る（2026-12-16 持ち主の 指示）。st＝絵の 区切り、e＝その 区切りの 終わりで 止める。事実の 出どころは docs の 版27・版28
  HN('おどろき', '知ってる！ その ころ ' + INO + 'が、歩いて 日本の 地図を 作ったんだよ。', AG(2), { n: 18 }),
  L('にっこり', 'そうだ。はりの 北が ほぼ ' + SHIN + 'の ころで、運が よかったんだ。', AG(2, 1), { n: 18 }),
  ME('おどろき', 'あれ？ 赤い 線が 東へ 行きました！', AG(3), { n: 18 }),
  L('ふつう', EDO + '時代の 始めごろは、東へ 6度も ずれて いた。', AG(3, 1), { n: 18 }),
  HN('こまった', 'えっ、北って 右へ 行ったり 左へ 行ったり するの？', AG(3, 1), { n: 18 }),
  L('ふつう', '地球の おくで 鉄の 流れが 変わるからだ。土器や 岩に、その あとが 残る。', AG(4), { n: 18 }),
  SN('おどろき', 'もっと 前へ 行くぞい。77万年前じゃ！', AG(5), { n: 18 }),
  ME('おどろき', 'えっ、はりの 赤い 方が 南を 指して います！', AG(5, 1), { n: 18 }),
  L('ふつう', 'じしゃくの 北と 南が 入れかわった。これまでに 何百回も 起きて いる。', AG(5, 1), { n: 18 }),
  HN('おどろき', '1億年前！ それって、きょうりゅうが いた ころ？', AG(6), { n: 18, se: 'sur' }),
  L('にっこり', 'そうだ。日本は まだ 大陸の はしだ。福井では きょうりゅうの 化石が 出て いる。', AG(6, 1), { n: 18 }),
  SN('ふつう', 'その ころは 4000万年 ちかく、北と 南が 入れかわらなかったのじゃ。', AG(6, 1), { n: 18 }),
  HN('にっこり', 'じゃあ きょうりゅうも、コンパスが あれば 北へ 歩けたね！', { v: 'night', k: 'meet' }, { n: 18 }),
  L('こまった', 'きょうりゅうが コンパスを 読めたかは…おれも 知らない。', { v: 'night', k: 'meet' }, { n: 18 }),
  SN('にっこり', 'ほっほっ。はりは この 森の 木ほど 長く ないと いかんのう。', { v: 'night', k: 'meet' }, { n: 18 }),
  HN('ふつう', 'あっ、1億年前の 空にも、' + HOKS + 'は あったの？', { v: 'night', k: 'meet' }, { n: 18 }),
  SN('ふつう', 'その ころ ' + HOKS + 'は、まだ 生まれて いなかったらしいのう。', { v: 'night', k: 'meet' }, { n: 18 }),
  L('ふつう', '話を 今に もどすぞ。今、北の 目印に なって いるのは この ' + HOKS + 'だ。', { v: 'night', k: 'pol' }, { n: 18 }), // 1億年前から 今へ もどった 事を はっきり 言う（2026-12-16 持ち主の 直し）
  L('にっこり', '今から 1万2千年 先には、おりひめ星の ベガが 北の 目印に なる。', { v: 'night', k: 'pol', vega: 1 }, { n: 18, to: 'q44', t2: '北も、長い 長い 旅を して いるんだな。' }),
  // 場面7：おさらいと、次へ
  L('ふつう', 'おさらいだ。「' + SHIN + '」と「' + JI + '」の 札を はめて みよう。', { v: 'kq', lb: [['地図は', 'しんぽく', 'コンパスは', 'じほく'], ['地図は', 'じほく', 'コンパスは', 'しんぽく']] }, { n: 19, id: 'q46', act: 'quiz', opts: ['ア　地図＝' + SHIN + '、コンパス＝' + JI, 'イ　地図＝' + JI + '、コンパス＝' + SHIN], ok: 0, hit: 'q47', miss: 'm46' }),
  L('ふつう', '日本では、' + JI + 'は ' + SHIN + 'から どっちへ ずれる？ 赤い 線を 動かして みよう。', { v: 'paper', q: 1 }, { n: 20, id: 'q47', act: 'tilt', hit: 'q48', miss: 'm47' }),
  L('ふつう', '8度の ずれで 100歩 歩くと、何歩 ずれる？', { v: 'kq', lb: [['1歩'], ['14歩'], ['50歩']] }, { n: 21, id: 'q48', act: 'quiz', opts: ['ア　1歩', 'イ　14歩', 'ウ　50歩'], ok: 1, hit: 'q49', miss: 'm48' }),
  L('ふつう', 'ずれを 直すために、地図に 引く 線の 名前は？', { v: 'kq', lb: [['じほく線'], ['北極線'], ['東西線']] }, { n: 22, id: 'q49', act: 'quiz', opts: ['ア　' + JISEN, 'イ　北極線', 'ウ　東西線'], ok: 0, hit: 'k51', miss: 'm49' }),
  L('にっこり', AGAIN, Object.assign({ paper: 1, rb: 1, rt: 2 }, E1), { n: 23, id: 'm46', to: 'q46' }),
  L('にっこり', AGAIN, { v: 'japan', k: 'three' }, { n: 23, id: 'm47', to: 'q47' }),
  L('にっこり', AGAIN, { v: 'w100', k: 'far' }, { n: 23, id: 'm48', to: 'q48' }),
  L('にっこり', AGAIN, { v: 'paper', tilt: 8, tag: 1 }, { n: 23, id: 'm49', to: 'q49' }),
  { n: 24, id: 'k51', who: 'sen', ex: 'おどろき', t: '二つの 北を 知ったか！ きりの 王は、その ずれに ひそむのじゃ…。', sc: { v: 'night', k: 'dawn' } },
  L('にっこり', 'よく 学んだな、◯◯。次は 立って、体で やるぞ。', { v: 'night', k: 'dawn', day: 1 }, { n: 24, act: 'tale', b: 'クエストを 終える', skip: 'bdg' }),
  SN('ふつう', '500年前、海を わたる 船で、はりが 北の 星から ずれたのじゃ。', { v: 'tale', k: 'ship' }, { n: 24, ts: '星から ずれた はり' }), // 仙人の昔話
  SN('にっこり', '船乗りは あわてた。じゃが 船長は 進むと 決めた。そう 伝わって おるのじゃ。', { v: 'tale', k: 'ship' }, { n: 24, te: 1, sb: 1, act: 'btn', b: 'クエストを 終える' }),
  { n: 24, id: 'bdg', sc: { v: 'badge', t1: '「二つの 北」クリア！', t2: '二つの 北の バッジ' }, act: 'fin', se: 'badge' },
];
QUESTS.push(['クエスト「星の北と はりの北」', KA, 3], ['クエスト「北の ずれ」', KB, 2]);

// ---- 自分で確かめる：コマが そろうか（前半 1〜28、後半 1〜24）、行き先・絵・音があるか、セリフが48字に入るか。セリフで「矢印」を使っていないか
ok(KA[KA.length - 1].n === 28, '星の北は28コマ'); check(KA); ok(KB[KB.length - 1].n === 24, '北のずれは24コマ'); check(KB);
KA.concat(KB).forEach(s => ok(!/矢印/.test((s.f ? s.f() : s).t || ''), 'セリフに矢印'));
ok(Math.abs(Math.tan(rad(DEC)) * 100 - 14) < .2, '8度で100歩は14歩'); ok(Math.abs(YD - RD - DEC) < 1e-6, '日本では はりの北が 8度 左');
console.log('星の北の検査 ok'); console.log('北のずれの検査 ok');
go(0); // クエストをえらぶ画面を作り直す
