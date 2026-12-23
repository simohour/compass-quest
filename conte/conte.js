'use strict';
// コンパスクエスト 第2版 関門4：動くコンテ（クエスト1「北へ 行け」。クエスト「二つの 北」は conte2.js が足す）
// 絵はその場でかいて動かす。セリフは画面の字と同じ文を、スマホの読み上げ機能で読む。
// 画面上の向きは「0＝上、時計回り」の度で書く。
const $ = id => document.getElementById(id);
const W = 240, H = 200, CX = 120, CY = 100;
const cv = $('cv'), g = cv.getContext('2d'), tg = $('tx').getContext('2d'), pg = $('pf').getContext('2d');
tg.scale(3, 3); // 字は3倍の細かさで重ねる（ドット絵の上でも読めるように）
const rad = a => a * Math.PI / 180, vx = a => Math.sin(rad(a)), vy = a => -Math.cos(rad(a));
const sm = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
const mix = (a, b, k) => a + (b - a) * k;
const hsh = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };

// 場所ごとの向き。N＝北、roads＝道、tags＝道の札、h＝着いた時の班長の向き（北は上にしない）
const PL = {
  A: { N: 270, roads: [270, 0, 90, 180], h: 0, seed: 1 },                                               // 広場
  B: { N: 135, roads: [0, 135, 270, 90], tags: { 0: 'ア', 135: 'イ', 270: 'ウ' }, h: 270, seed: 2 },      // 右から着く
  C: { N: 180, roads: [180, 90, 0, 270, 315], tags: { 180: 'ア', 90: 'イ', 0: 'ウ', 270: 'エ' }, h: 135, seed: 3 }, // 左上から着く
  S: { N: 180, roads: [0, 180], h: 180, seed: 4 },                                                       // 北の石の前
};

// ---- ドット絵
const PAL = { o: '#633806', f: '#FAEEDA', c: '#BA7517', C: '#854F0B', n: '#E24B4A', k: '#F4C0D1', p: '#7F77DD', y: '#EF9F27', w: '#F1EFE8', g: '#3B6D11', l: '#97C459', D: '#412402', s: '#5f646c', h: '#c9ced6', S: '#8a8f98', r: '#5f646c', t: '#E0C27A', u: '#B89650', e: '#D8D6CC', G: '#4d6b57' };
const MEF = ['...gg..gg...', '....gggg....', '.....gg.....', '...llllll...', '..llllllll..', '.offffffffo.', '.ofDffffDfo.', '.offffffffo.', '..oooooooo..', '...yyyyyy...', '....yyyy....', '...oo..oo...'];
const MEB = ['...gg..gg...', '....gggg....', '.....gg.....', '...llllll...', '..llllllll..', '.ollllllllo.', '.ollllllllo.', '.ollllllllo.', '..oooooooo..', '..yyyyyyyy..', '....yyyy....', '...oo..oo...'];
const HANF = ['.....cc.....', '...cccccc...', '..cCcCcCcc..', '.cCcCcCcCcc.', '.cccccccccc.', '.offffffffo.', '.ofDffffDfo.', '.offffffffo.', '..oooooooo..', '...nnnnnn...', '....nnnn....', '...oo..oo...'];
const HANB = ['.....cc.....', '...cccccc...', '..cCcCcCcc..', '.cCcCcCcCcc.', '.cccccccccc.', '.occcccccco.','.occcccccco.', '.occcccccco.', '..oooooooo..', '..nnnnnnnn..', '....nnnn....', '...oo..oo...'];
const STONE = ['...ssss...', '..shhhhs..', '.shhhhhhs.', '.shhrrhhs.', '.shrrrrhs.', '.shhrrhhs.', '.shhhhhhs.', '.shhhhhhs.', '.sShhhhSs.', 'ssSSSSSSss'];
const HAND = ['..w....', '..w....', '..w.w..', '..wwww.', 'w.wwwww', 'wwwwwww', '.wwwww.', '..www..'];
function spr(rows, x, y, s, pal) {
  x = Math.round(x); y = Math.round(y);
  rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) { const c = (pal && pal[r[i]]) || PAL[r[i]]; if (c) { g.fillStyle = c; g.fillRect(x + i * s, y + j * s, s, s); } } });
}
function line2(Z, t) { const two = !!(S && S.t2 && !Z.p2 && !Z.q); return [two, two ? t - (Z.t2s == null ? (Z.t2s = t) : Z.t2s) : 0]; } // 版38：2まいめの セリフを 見せて いる 時か（絵を かえる）と、その 時からの 秒
function disc(x, y, r, c) { g.fillStyle = c; g.beginPath(); g.arc(x, y, Math.max(0, r), 0, 7); g.fill(); }
function glow(x, y, r, c, a) { if (a <= 0) return; g.globalAlpha = a * .3; disc(x, y, r * 1.9, c); g.globalAlpha = a * .55; disc(x, y, r * 1.35, c); g.globalAlpha = a; disc(x, y, r, c); g.globalAlpha = 1; }
function dots(x, y, a, L, c) { g.fillStyle = c || '#E24B4A'; for (let d = 0; d < L; d += 6) g.fillRect(Math.round(x + vx(a) * d) - 1, Math.round(y + vy(a) * d) - 1, 3, 3); } // 点線
function rr(c, x, y, w, h, r) { c.beginPath(); c.roundRect ? c.roundRect(x, y, w, h, r) : c.rect(x, y, w, h); }
function lab(s, x, y, o) { // 字（上の層にかく）
  o = o || {}; const z = o.z || 9;
  tg.font = 'bold ' + z + 'px "Hiragino Kaku Gothic ProN","Noto Sans JP",sans-serif'; tg.textAlign = 'center'; tg.textBaseline = 'middle';
  if (o.bg) { const w = tg.measureText(s).width + 6; tg.fillStyle = o.bg; rr(tg, x - w / 2, y - z / 2 - 2, w, z + 4, 3); tg.fill(); }
  tg.fillStyle = o.c || '#412402'; tg.fillText(s, x, y + .5);
}
function thing(i, x, y) { // 右手の 先の 物の 小さな絵（家・木・山・道・店・学校・川・公園）。(x,y)＝まん中
  const R = (c, a, b, w, h) => { g.fillStyle = c; g.fillRect(x + a, y + b, w, h); }, T = (c, p) => { g.fillStyle = c; g.beginPath(); p.forEach((q, k) => g[k ? 'lineTo' : 'moveTo'](x + q[0], y + q[1])); g.fill(); };
  if (i === 0) { R('#FAEEDA', -14, -4, 28, 20); T('#854F0B', [[-18, -4], [0, -20], [18, -4]]); R('#633806', -4, 6, 8, 10); R('#85B7EB', 6, 0, 6, 6); }
  else if (i === 1) { R('#633806', -2, 6, 4, 12); disc(x, y - 4, 13, '#3B6D11'); disc(x - 2, y - 7, 10, '#639922'); disc(x - 5, y - 10, 4, '#97C459'); }
  else if (i === 2) { T('#5F5E5A', [[-22, 16], [-4, -20], [14, 16]]); T('#888780', [[-6, 16], [10, -8], [24, 16]]); T('#fcfcfc', [[-9, -14], [-4, -20], [1, -14]]); }
  else if (i === 3) { T('#B4B2A9', [[-6, -20], [6, -20], [16, 16], [-16, 16]]); for (let k = 0; k < 4; k++) R('#fcfcfc', -1, -16 + k * 9, 2, 5); }
  else if (i === 4) { R('#FAEEDA', -16, -8, 32, 24); for (let k = 0; k < 4; k++) R(k % 2 ? '#fcfcfc' : '#378ADD', -18 + k * 9, -14, 9, 7); R('#85B7EB', -12, 0, 12, 10); R('#633806', 4, 2, 8, 14); }
  else if (i === 5) { R('#F1EFE8', -20, -8, 40, 24); R('#D3D1C7', -6, -18, 12, 10); disc(x, y - 13, 4, '#fcfcfc'); for (let k = 0; k < 4; k++) R('#85B7EB', -17 + k * 9 + (k > 1 ? 4 : 0), -3, 6, 6); R('#633806', -3, 7, 6, 9); }
  else if (i === 6) { R('#85B7EB', -24, -10, 48, 22); g.strokeStyle = '#E6F1FB'; g.lineWidth = 2; for (let k = 0; k < 2; k++) { g.beginPath(); for (let u = -20; u <= 20; u += 4) g.lineTo(x + u, y - 3 + k * 8 + (u / 4 % 2 ? 2 : -2)); g.stroke(); } }
  else { R('#97C459', -24, 4, 48, 12); R('#854F0B', -14, -14, 3, 18); R('#854F0B', 2, -14, 3, 18); R('#854F0B', -14, -16, 19, 3); R('#5F5E5A', -9, -14, 1, 12); R('#BA7517', -11, -3, 6, 2); tree(x + 16, y - 2); }
}
function tree(x, y) { disc(x, y + 2, 7, '#3B6D11'); disc(x - 1, y, 6, '#639922'); disc(x - 2, y - 2, 2.5, '#97C459'); }
function roads(cx, cy, list, len, wd) { g.strokeStyle = '#FAEEDA'; g.lineWidth = wd; g.lineCap = 'round'; list.forEach(a => { g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + vx(a) * len, cy + vy(a) * len); g.stroke(); }); }
function trees(cx, cy, list, seed, R, r0) { // 道の上には木を置かない。r0＝まん中から この長さより近くにも置かない
  for (let k = 0; k < 26; k++) { const a = (k * 137.5 + seed * 31) % 360, r = R * (.36 + (k * 37 % 64) / 100); if (r < (r0 || 0) || list.some(q => Math.abs((a - q + 540) % 360 - 180) < 1100 / r)) continue; tree(cx + vx(a) * r, cy + vy(a) * r); }
}
function mist(x, y, w, h, a, t) { // ふちの きり
  if (a <= 0) return; const c = 'rgba(255,255,255,' + a * .8 + ')';
  for (let k = 0; k < 28; k++) disc(x + w / 2 + vx(k * 12.86) * w * (.53 + k % 3 * .03) + Math.sin(t * .6 + k) * 3, y + h / 2 + vy(k * 12.86) * h * (.53 + k % 3 * .03) + Math.cos(t * .5 + k * 2) * 2, Math.min(w, h) * (.1 + k % 2 * .04), c);
}
function veil(a) { if (a > 0) { g.fillStyle = 'rgba(255,255,255,' + Math.min(1, a) + ')'; g.fillRect(0, 0, W, H); } }
function edge(cx, cy, hw, hh, a) { const dx = vx(a), dy = vy(a), s = Math.min(hw / Math.abs(dx || 1e-9), hh / Math.abs(dy || 1e-9)); return [cx + dx * s, cy + dy * s]; } // 画面のふちの、その向きの点
function star5(x, y, r, a) { if (r <= 0) return; glow(x, y, r * .7, '#F8C830', .35 * a); g.fillStyle = '#F8C830'; g.beginPath(); for (let i = 0; i < 10; i++) { const d = i % 2 ? r * .45 : r; g.lineTo(x + vx(i * 36) * d, y + vy(i * 36) * d); } g.fill(); } // 金の星（赤は使わない）
const SP = { han: [HANF, HANB], me: [MEF, MEB] };
function who(kind, x, y, back, t, walk) { if (walk) step(); spr(SP[kind][back ? 1 : 0], x - 12, y - 22 - (walk && Math.floor(t * 6) % 2 ? 1 : 0), 2); } // (x,y)＝足もと
function stone(x, y, lit, t, c) { if (lit) glow(x, y - 10, 11 + Math.sin(t * 4), '#F8C830', .55); spr(STONE, x - 10, y - 20, 2, lit ? { r: c || '#E24B4A' } : null); } // c＝明かりの色（北は赤）
function fpr(a) { g.fillStyle = 'rgba(133,79,11,.6)'; for (let d = 36; d < 80; d += 7) { const s = (d / 7 | 0) % 2 ? 3 : -3; g.fillRect(Math.round(CX + vx(a) * d + vy(a) * s) - 1, Math.round(CY + vy(a) * d - vx(a) * s) - 1, 2, 2); } } // 足あと
// 上から見た人。前の印＝顔・足の先・前に出したうで。赤は使わない（赤は はりと北だけの色）
function topv(x, y, h, r, kind, cd, arm, al, robe) { // cd＝体のまん中から手のコンパスまでの長さ（持っている時だけ）。arm＝横へのばす手（R・L）か後ろを指す手（B）、al＝のばし具合 0〜1。robe＝昔の 服の 色（広い そでと 白い えり。今の 服の 時は 渡さない）
  const han = kind === 'han', O = '#633806', sh = robe || (han ? '#E8D5B0' : '#EF9F27'), e = r > 12 ? 3 : 2, el = (cx, cy, a, b, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(cx, cy, a, b, 0, 0, 7); g.fill(); };
  const limb = (x0, y0, x1, y1) => { g.lineCap = 'round'; if (robe) sleeve(x0, y0, x1, y1); else [[O, r * .5], [sh, r * .5 - 2]].forEach(q => { g.strokeStyle = q[0]; g.lineWidth = q[1]; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); }); disc(x1, y1, r * .24 + 1, O); disc(x1, y1, r * .24, '#FAEEDA'); }; // うでと手
  const sleeve = (x0, y0, x1, y1) => { // 昔の 服の そで。手の 方へ 広がり、口に 白い ふち
    const D = Math.hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / D, uy = (y1 - y0) / D, L = D - r * .12, q = (d, w) => g.lineTo(x0 + ux * d - uy * w, y0 + uy * d + ux * w), band = (c, a, b, wa, wb) => { g.fillStyle = c; g.beginPath(); q(a, wa); q(b, wb); q(b, -wb); q(a, -wa); g.closePath(); g.fill(); };
    band(O, 0, L + 1, r * .28 + 1, r * .42 + 1); band(sh, -r * .3, L, r * .26, r * .42); band('#fcfcfc', L - r * .16, L, r * .4, r * .42);
  };
  g.save(); g.translate(x, y); g.rotate(rad(h));
  [-1, 1].forEach(s => el(s * r * .45, -r * .95, r * .24, r * .34, O));                    // 足の先
  const sy = robe ? .95 : .72; el(0, r * .2, r * 1.3 + 1, r * sy + 1, O); el(0, r * .2, r * 1.3, r * sy, sh); // かた（昔の 服は せなかの 方へ ふくらむ）
  if (robe) disc(0, r * .08, r + 1, '#fcfcfc');                                            // 白い えり（首の 後ろ）
  [-1, 1].forEach(s => {
    const out = arm && al > 0 && (arm === 'L' ? s < 0 : s > 0);
    if (out && arm === 'B') limb(s * r * 1.05, r * .3, s * r * .55, r * (.3 + .95 * al));  // 後ろを指す
    else if (out) limb(s * r * 1.05, r * .15, s * (r * 1.05 + (r * .2 + 14) * al), r * .1); // 横へのばす
    else if (cd) limb(s * r * 1.05, r * .1, s * r * .66, -cd);                             // 前でコンパスを持つ
  });
  disc(0, 0, r + 1, O); disc(0, 0, r, han ? '#BA7517' : '#97C459');
  g.fillStyle = '#FAEEDA'; g.beginPath(); g.arc(0, 0, r - .5, rad(-155), rad(-25)); g.closePath(); g.fill();
  g.fillStyle = '#412402'; [-1, 1].forEach(s => g.fillRect(s * r * .42 - e / 2, -r * .8, e, e));
  if (r > 12) { g.fillStyle = '#F4C0D1'; [-1, 1].forEach(s => g.fillRect(s * r * .7 - 1, -r * .58, 2, 2)); }
  if (han) { g.fillStyle = '#854F0B'; for (let i = -1; i <= 1; i++) for (let j = 0; j <= 1; j++) g.fillRect(i * r * .45 - e / 2, j * r * .45 + r * .02 - e / 2, e, e); disc(0, r * .25, r * .13, O); } // どんぐりのぼうしの もようと へた
  else { [-1, 1].forEach(s => el(s * r * .42, r * .3, r * .4, r * .22, '#3B6D11')); g.fillStyle = '#27500A'; g.fillRect(-1, r * .3 - 1, 2, 2); }
  g.restore();
}
function carrow(x, y, r, a0, a1) { // 丸い矢印。a0 から a1 へ時計と同じ向きに
  if (a1 - a0 < 8) return; g.strokeStyle = g.fillStyle = '#F8C830'; g.lineWidth = 3; g.lineCap = 'round'; g.beginPath(); g.arc(x, y, r, rad(a0 - 90), rad(a1 - 90)); g.stroke();
  g.save(); g.translate(x + vx(a1) * r, y + vy(a1) * r); g.rotate(rad(a1 + 90)); g.beginPath(); g.moveTo(0, -8); g.lineTo(6, 2); g.lineTo(-6, 2); g.fill(); g.restore();
}
// コンパス。h＝入れ物の向き（ひもは体の方）、N＝赤いはりの向き、w＝はりのゆれ
function comp(cx, cy, R, h, N, w, o) {
  o = o || {}; if (R < 2) return;
  g.save(); g.translate(cx, cy); g.rotate(rad(h));
  if (!o.noStr) { g.strokeStyle = '#7F77DD'; g.lineWidth = Math.max(1.5, R * .06); g.beginPath(); g.moveTo(0, R); g.bezierCurveTo(R * .3, R * 1.2, -R * .3, R * 1.25, 0, R * 1.38); g.stroke(); }
  disc(0, 0, R, '#412402'); disc(0, 0, R - Math.max(1.5, R * .07), '#F1EFE8');
  g.fillStyle = '#412402'; g.beginPath(); g.moveTo(-R * .13, -R + 1); g.lineTo(R * .13, -R + 1); g.lineTo(0, -R * 1.2); g.fill();
  g.restore();
  g.save(); g.translate(cx, cy); g.rotate(rad(N) + w);
  if (o.glow) { g.strokeStyle = '#F8C830'; g.lineWidth = 3; g.beginPath(); g.ellipse(0, -R * .4, R * .26, R * .52, 0, 0, 7); g.stroke(); }
  g.fillStyle = '#E24B4A'; g.beginPath(); g.moveTo(0, -R * .8); g.lineTo(R * .14, 0); g.lineTo(-R * .14, 0); g.fill();
  g.fillStyle = '#B4B2A9'; g.beginPath(); g.moveTo(0, R * .8); g.lineTo(R * .14, 0); g.lineTo(-R * .14, 0); g.fill();
  g.restore(); disc(cx, cy, Math.max(1.5, R * .07), '#412402');
}

// ---- 顔のドット絵（関門2で OK の出た絵）。表情は目・まゆ・口だけ差しかえる
const F8 = ['.offffffffffffo.', '.offffffffffffo.', '.offffffffffffo.', '.offffffffffffo.', '.okkffffffffkko.', '.offffffffffffo.', '..offffffffffo..', '...oooooooooo...'];
const CH = {
  me: { bg: '#F5C4B3', my: 10, rows: ['.....gg..gg.....', '......gggg......', '.......gg.......', '....llllllll....', '..llllllllllll..'].concat(F8, ['....yyyyyyyy....', '...yyyyyyyyyy...', '.....yyyyyy.....']) },
  han: { name: '<ruby>班<rt>はん</rt></ruby>長 アカネ', bg: '#C0DD97', my: 10, rows: ['.......cc.......', '....cccccccc....', '...cCcCcCcCcc...', '..cCcCcCcCcCcc..', '.cccccccccccccc.'].concat(F8, ['....nnnnnnnn....', '...nnnnnnnnnn...', '.....nnnnnn.....']) },
  sen: { name: 'ラシンせんにん', bg: '#CECBF6', my: 11, slit: 1, rows: ['......pppp......', '....pppppppp....', '...ppppyypppp...', '..pppppppppppp..', '.ppffffffffffpp.', '.pffffffffffffp.', '.pwwwwffffwwwwp.', '.pfwwwffffwwwfp.', '.pffffffffffffp.', '.pkkffffffffkkp.', '.pwwwwwwwwwwwwp.', '..wwwwwwwwwwww..', '..wwwwwwwwwwww..', '...wwwwwwwwww...', '....wwwwwwww....', '......wwww......'] },
};
function face(ch, ex, open, t) {
  const px = (x, y, c) => { pg.fillStyle = c || '#412402'; pg.fillRect(x, y, 1, 1); }, d = (a, c) => a.forEach(p => px(p[0], p[1], c));
  pg.clearRect(0, 0, 16, 16); ch.rows.forEach((r, y) => { for (let x = 0; x < 16; x++) if (PAL[r[x]]) px(x, y, PAL[r[x]]); });
  const L = 4, R = 10, e = 7, m = ch.my, sad = ex === 'こまった', eye = f => { f(L); f(R); };
  if (ex === 'にっこり') eye(x => d([[x, e], [x + 1, e], [x - 1, e + 1], [x + 2, e + 1]]));
  else if (ex === 'おどろき') eye(x => d([[x, e - 1], [x + 1, e - 1], [x, e], [x + 1, e], [x, e + 1], [x + 1, e + 1]]));
  else if (t % 3.2 < .12 || ch.slit) eye(x => d([[x, e + 1], [x + 1, e + 1]]));
  else eye(x => d([[x, e], [x + 1, e], [x, e + 1], [x + 1, e + 1]]));
  if (ch.brow) d(ch.brow); if (ch.ext) d(ch.ext); // 太いまゆと口ひげ（リーダー）
  if (sad) { d([[L, e - 1], [L + 1, e - 2], [R + 1, e - 1], [R, e - 2]]); d([[13, e - 1], [13, e]], '#378ADD'); }
  if (open) { d([[7, m], [8, m]]); d([[7, m + 1], [8, m + 1]], '#E24B4A'); }
  else if (ex === 'おどろき') d([[7, m], [8, m], [7, m + 1], [8, m + 1]]);
  else if (ex === 'にっこり') d([[6, m], [7, m + 1], [8, m + 1], [9, m]]);
  else if (sad) d([[6, m + 1], [7, m], [8, m], [9, m + 1]]);
  else d([[7, m], [8, m]]);
}

function bust(ch, ex, x, y, s, t) { face(ch, ex, 0, t); g.imageSmoothingEnabled = false; g.drawImage($('pf'), x, y, 16 * s, 16 * s); } // 顔の ドット絵を 絵の 中に かく（セリフの 横の 顔は、この 後 tick が かき直す）

// ---- 進行
let cur = 0, S = null, Z = {}, t0 = 0, gen = 0, nameV = 'きみ', pick = {}, tapFn = null, held = 0, lastT = 0;
let askQ = null, dk = 0; // askQ＝きみが今えらんだ質問（次のコマで先に読む）。dk＝「わからない」をえらんだ直後
// ---- 記録（この スマホの中にだけ残す。キーは cq2。第1版の cq とは別）：名前・よび方・クリア・見やぶり・予想の星・外でためした印
const SV = (() => { try { return JSON.parse(localStorage.cq2) || {}; } catch { return {}; } })();
['done', 'are', 'star', 'out', 'sb', 'tl'].forEach(k => { if (!SV[k] || typeof SV[k] !== 'object') SV[k] = {}; });
const save = () => { try { localStorage.cq2 = JSON.stringify(SV); } catch {} }; // 保存できない機種でも、遊びは止めない
if (!SV.v) { // 版19：「二つの 北」を 前半（3番）と 後半（4番）に 分けた。古い 記録の クエストの 番号を 1回だけ 直す（v＝2 の 印で 2回は 直さない）
  const mv = (o, f) => { const r = {}; Object.keys(o).forEach(k => { const [q, n] = k.split(':'), x = f(+q, n == null ? null : +n); if (x) r[x] = o[k]; }); return r; };
  const qn = (q, n, b) => q < 3 ? q + ':' + n : q > 3 ? q + 1 + ':' + n : n >= b ? '4:' + (n - 27) : '3:' + n; // 二つの 北の b番から 後ろは 後半へ（後半の 番号は 古い 番号−27）
  SV.done = mv(SV.done, q => '' + (q > 3 ? q + 1 : q)); if (SV.done[3]) SV.done[4] = 1; // 二つの 北を クリアした 人は 前半も 後半も クリア
  SV.out = mv(SV.out, q => '' + (q > 3 ? q + 1 : q)); // 北極星の カードは 前半の まま
  SV.are = mv(SV.are, (q, n) => qn(q, n, 29)); SV.star = mv(SV.star, (q, n) => qn(q, n, 29));
  SV.v = 2; save();
}
if (!SV.vol || typeof SV.vol !== 'object') SV.vol = { b: 3, s: 3, v: 5 }; // 音の 大きさ（設定）。0〜5。0＝無音。BGM と 効果音は 3、声は 5 が 今までの 大きさ
const setName = () => { nameV = SV.name || 'きみ'; }; // 仲間は 名前を よびすてで よぶ（2026-12-16 持ち主の指示）。名前が 空なら「きみ」
const VER = 46; // 版の 番号（動くコンテと 遊ぶ版の 上に 出す。変えたら 上げる）
const qi = () => QUESTS.findIndex(q => q[1] === ST);                                         // 今のクエストの番号（0〜）
const cnt = (o, q) => Object.keys(o).filter(k => q == null || k.split(':')[0] == q).length;    // 記録の数（q を省くと全クエスト）
const areN = q => QUESTS.filter((x, i) => q == null || i === q).reduce((a, x) => a + x[1].filter(s => s.act === 'are').length, 0); // 先ぱいがまちがえる場面の数
// ---- 方位センサー（体を 回す所）。式は 試しページ try.html と 同じ（第1版で 実機の 動いた 物）。iPhone で 確かめるまで、回る ボタンも 残す
const SEN = { h: null, t: 0, tilt: false, asked: 0 }, ORI = 'ondeviceorientationabsolute' in window ? 'deviceorientationabsolute' : 'deviceorientation';
const nrm = a => (a % 360 + 360) % 360, dif = (a, b) => nrm(a - b + 180) - 180;
function onOri(e) {
  let h; if (e.webkitCompassHeading != null) { if (e.webkitCompassAccuracy < 0) return; h = e.webkitCompassHeading; } // iPhone：磁北からの 度
  else if (e.absolute && e.alpha != null) h = 360 - e.alpha; else return; // Android：平らに 持っている 前提の 式
  SEN.tilt = Math.abs(e.beta) > 30 || Math.abs(e.gamma) > 30; SEN.h = SEN.h == null ? nrm(h) : nrm(SEN.h + dif(h, SEN.h) * .25); SEN.t = performance.now(); // ふるえを ならす
}
const senAsk = () => { // 許可を 聞く。iPhone は ボタンを おした 処理の 中から 呼ぶ
  if (SEN.asked) return; SEN.asked = 1; const D = window.DeviceOrientationEvent; if (!isSecureContext || !D) return;
  SEN.p = 1; (D.requestPermission ? D.requestPermission() : Promise.resolve('granted')).then(r => { if (r === 'granted') addEventListener(ORI, onOri); }).catch(() => {}).finally(() => { SEN.p = 0; }); // p＝許可の 返事を 待っている
};
const senOn = () => SEN.h != null && performance.now() - SEN.t < 1500; // 向きが 来ている
const PLAY = document.body.classList.contains('play'); // 第1章の 遊ぶ版（play.html）。コマ送りを かくし、始まりの 画面に［はじめる］
const ROLL_T = () => [['コンパスクエスト', '#F8C830', 16], ['第1章　きりの 森の しるべ石'], [''], ['とうじょう 人物', '#85B7EB'], [nameV], ['班長 アカネ'], ['リーダー イヌイ'], ['ラシンせんにん'], [''], ['効果音', '#85B7EB'], ['OtoLogic（CC BY 4.0）'], [''], ['遊んで くれて ありがとう', '#F8C830']]; // 版39：エンドロールの 字（効果音の クレジットは ここだけ）
let ROLL = null; const roll = () => { ROLL = ROLL || [QUESTS[0][1][0], { n: 1, ms: null, sc: { v: 'roll' }, act: 'roll' }]; ST = ROLL; BG0 = 99; go(1); }; // 1コマだけの 流れ。0 は 始まりの 画面（［始まりへ］で go(0)）
const start = q => { ST = q[1]; BG0 = q[2]; go(SV.name && ST[1].act === 'name' ? 2 : 1); };   // 名前を覚えていれば、名前のコマは とばす
let ren = 0, praised = 0; // ren＝始まりの画面から名前を変えている。praised＝仙人の一言を もう出した
// 予想の星：答えが分かるコマの番号 → 予想が当たっていたか（クエストの順）
const STAR = [{ 19: () => pick.a18 === PL.C.N && !pick.w18 }, { 23: () => pick.p22 === 0 }, { 16: () => pick.p14 === 2 }, { 9: () => pick.p6 === 1 }, { 11: () => pick.p35 === 1 }, { 16: () => pick.p15 === 1 }];
// 外で ためそう カード：[話す人, 文, ほうこく]（クエストの順）。夜の課題には「家の 人と いっしょに」を入れる
// ほうこく＝'win'：「やった！」の代わりに、家と コンパスの 絵で まどの 向きを ほうこくする（版14。持ち主の指示）
const OUT = [
  ['han', '自分の 部屋の まどは、どの 方位を 向いて いるかな？', 'win'],
  ['han', '家の 前で 北を 向いて、右手を のばそう。指の 先に 何が あるかな？', 'obj'],
  ['han', '飛行場の 写真で、道に 書かれた 数字を さがして みよう。', 'rwy'],
  ['lead', '家の 人と いっしょに、7つ星から <ruby>北極星<rt>ほっきょくせい</rt></ruby>を さがして みよう。', 'star'],
  ['lead', '地図帳か スマホの 地図で、自分の 町の 北の ずれを しらべて みよう。', 'dec'],
  ['han', '体で 北を 向いてから、スマホで 答え合わせを して みよう。', 'body'],
], MIYA = '◯◯よ。先ぱいの まちがいを 見やぶったのう。';
const THG = ['家', '木', '山', '道', '店', '学校', '川', '公園']; // 右手の 先に ある 物（絵から えらぶ）
const RPT = { // ほうこくの 声。[だれ, 文]。読みこみの時に 読みと 長さを 見る
  win: ['han', 'まどの 向きに 合わせて、家か コンパスを 回して みよう。'], winQ: ['han', 'スマホで まどの 向きを しらべよう。ボタンで 回しても いいよ。'],
  winS: ['han', 'まどの 前で スマホを 平らに 持って、上の はしを まどへ 向けて みよう。'], winNo: ['han', 'センサーが 使えないね。ボタンで 回して みよう。'],
  winFix: ['han', 'スマホを 空中で、8の字に 何回か 動かして みよう。'], winOk: ['han', 'ありがとう。◯◯の まどは 北東、45度 だね。'],
  obj: ['han', '指の 先に あった 物を、絵から えらんで みよう。'], objOk: ['han', 'ありがとう。◯◯の 家の 東には 公園が あるんだね。'],
  star: ['lead', '北極星は 見つかったか？'], starY: ['lead', 'よく 見つけた。あの 星の 方が 真北だ。'], starN: ['lead', '見えない 夜も ある。晴れた 夜に また さがそう。'],
  b1: ['han', '1回め。体で 北だと 思った 向きに、コンパスの 北を 合わせて みよう。'], b2: ['han', '2回め。スマホで 見た 北に、コンパスの 北を 合わせて みよう。'],
  rwy: ['han', '見つけた 数字に 合わせて みよう。数字は 1つずつ、飛行機の 読み方で 読むよ。'], rwyOk: ['han', '<ruby>09<rt>ゼロナイン</rt></ruby> なら 90度。東へ 向かう 道だね。反対の はしは <ruby>27<rt>ツーセブン</rt></ruby>だよ。'], rwyNear: ['han', '<ruby>34<rt>スリーフォー</rt></ruby> なら 340度。北の 近くへ 向かう 道だね。反対の はしは <ruby>16<rt>ワンシックス</rt></ruby>だよ。'], rwyN: ['han', 'さがすのは むずかしいね。また 見つけたら ほうこく しよう。'],
  dec: ['lead', '見つけた ずれの 度に 合わせて みよう。'], decOk: ['lead', 'ありがとう。◯◯の 町は 西へ 7度か。東京の 8度より 小さいな。'], decN: ['lead', 'さがすのは むずかしいな。また 見つけたら 教えて くれるか。'],
  bOk: ['han', 'ありがとう。ずれは 0度。ぴったりだね！'], bAlm: ['han', 'ありがとう。ずれは 15度。ほぼ ぴったりだね！'], bNear: ['han', 'ありがとう。ずれは 45度。かなり 近いよ。'], bFar: ['han', 'ありがとう。ずれは 90度。また ためして みよう。'],
};
const rw2 = n => (n < 10 ? '0' : '') + n, rwOpp = n => (n + 17) % 36 + 1; // 道の 数字（01〜36）と、反対の はしの 数字
const AIR = ['ゼロ', 'ワン', 'ツー', 'スリー', 'フォー', 'ファイブ', 'シックス', 'セブン', 'エイト', 'ナイン'], air = n => rw2(n).split('').map(c => AIR[c]).join(''), rwR = n => '<ruby>' + rw2(n) + '<rt>' + air(n) + '</rt></ruby>'; // 版37：飛行場の 番号は 1字ずつ 英語で 読む（09＝ゼロナイン、34＝スリーフォー。2026-12-18 持ち主）。ふりがなで 見せて、声も その 読み
const rwSay = n => { const d = n * 10; return rwR(n) + ' なら ' + d + '度。' + d8(d % 360) + (d % 45 ? 'の 近くへ' : 'へ') + ' 向かう 道だね。反対の はしは ' + rwR(rwOpp(n)) + 'だよ。'; };
const decSay = n => 'ありがとう。◯◯の 町は 西へ ' + n + '度か。' + (n === 8 ? '東京と 同じだな。' : '東京の 8度より ' + (n < 8 ? '小さい' : '大きい') + 'な。');
const outLab = v => v.w != null ? (v.w ? 'ずれ： 西へ ' + v.w + '度' : '見つからなかった') : v.r != null ? (v.r ? '道： ' + rw2(v.r) + '（' + d8(v.r * 10 % 360) + '）' : '見つからなかった') : v.d != null ? 'まど： ' + d8(v.d) : v.o != null ? '東： ' + THG[v.o] : v.s != null ? (v.s ? '見つけた' : '見えなかった') : v.g != null ? 'ずれ： ' + v.g + '度' : 'やった！'; // カードに出す ほうこく
const D8 = ['北', '北東', '東', '南東', '南', '南西', '西', '北西'], d8 = d => D8[Math.round(d / 45) % 8]; // 角度 → 8つの方位
const winD = R => (R.h - R.c + 720) % 360; // まどの 向き（コンパスの北から 右回りの 度）。家も コンパスも 画面の上を 0として 回す
const tipShow = () => { const e = $('say').querySelector('.tip'); if (e) e.classList.add('on'); }; // 黄色い字を 出す（点滅は CSS）
const later = (fn, ms) => { const c = gen; setTimeout(() => { if (c === gen) fn(); }, ms); }; // コマが変わったら やめる
const idx = v => ST.findIndex(s => typeof v === 'number' ? s.n === v : s.id === v);
const next = () => go(S.to != null ? idx(S.to) : Math.min(ST.length - 1, cur + 1));
const esc = s => s.replace(/[&<>"]/g, c => '&#' + c.charCodeAt(0) + ';');

// ---- 声の読み。漢字まじりの文を そのまま声に渡すと読みまちがえる（「90度」の度を「たび」）。先に読みを決め、かなに直してから声にする
// 長い言葉から先に当てる。ここに無い漢字が声の文に残ると、読みこみの時の検査（yk）で止まる
const YOMI = {
  // 昔へ 行く ゲーム（mukashi.js）の 読み。今は 試しページだけで 使う
  '王さま': 'おうさま', '番人': 'ばんにん', '子ども': 'こども', '最後に': 'さいごに', '待とう': 'まとう', '守る': 'まもる', 'たいへん': 'タイヘン', '1行': 'いちぎょう', '使い方': 'つかいかた', '後の 人': 'のちの ひと', '服': 'ふく', '3つ': 'みっつ',
  '言い合う': 'いいあう', '明るさ': 'あかるさ', '後の 時代': 'のちの じだい', '乗って': 'のって', '代わり': 'かわり', '数えて': 'かぞえて', '分を': 'ぶんを', '1つ分': 'ひとつぶん', 'ずれた 分': 'ずれた ぶん', '3か月': 'さんかげつ', '太く': 'ふとく', '輪': 'わ', '丸め': 'まるめ', '付け': 'つけ', '大てき': 'たいてき', '落ちた': 'おちた', '日記': 'にっき', '来て': 'きて', '1人': 'ひとり', '5人': 'ごにん', '松': 'まつ', 'お寺': 'おてら', '屋根': 'やね', '右回り': 'みぎまわり',
  '名前': 'なまえ', '班長': 'はんちょう', '道具': 'どうぐ', '地球': 'ちきゅう', '地図': 'ちず', '地図帳': 'ちずちょう', '町': 'まち', '重なっ': 'かさなっ', '東京': 'とうきょう', '日本': 'にほん', '画面': 'がめん', '反対': 'はんたい', '大昔': 'おおむかし', '太陽': 'たいよう', '時計': 'とけい', '最後': 'さいご', '数字': 'すうじ', '広場': 'ひろば', '夜空': 'よぞら', '今夜': 'こんや', '目印': 'めじるし', '真下': 'ました', '予想': 'よそう', '正体': 'しょうたい', '本当': 'ほんとう', '山小屋': 'やまごや', '場所': 'ばしょ', '黄色': 'きいろ', '実験': 'じっけん', '方位': 'ほうい', '半分': 'はんぶん', 'たき火': 'たきび',
  '右手': 'みぎて', '左手': 'ひだりて', '後ろ': 'うしろ', '同じ': 'おなじ', '少し': 'すこし', '回り方': 'まわりかた', '数え始め': 'かぞえハジメ', '何の': 'なんの', '何だ': 'なんだ', '自分': 'じぶん', '平ら': 'たいら', '小さ': 'ちいさ', '光る': 'ひかる', '来る': 'くる', '上げ': 'あげ', '何度': 'なんど', '何歩': 'なんぽ', '二つ': 'ふたつ',
  '0度': 'れいど', '1回': 'いっかい', '1本': 'いっぽん', '1周': 'いっしゅう', '1日': 'いちにち', '1つ': 'ひとつ', '2つ': 'ふたつ', '4つ': 'よっつ', '5つ分': 'いつつぶん', '7つ星': 'ななつぼし', '14歩': 'じゅうよんほ', '100歩': 'ひゃっぽ', '140歩': 'ひゃくよんじゅっぽ', '1000歩': 'せんぽ', '200年前': 'にひゃくねんまえ',
  '北': 'きた', '東': 'ひがし', '南': 'みなみ', '西': 'にし', '右': 'みぎ', '左': 'ひだり', '上': 'うえ', '中': 'なか', '前': 'まえ', '先': 'さき', '横': 'よこ', '外': 'そと', '間': 'あいだ', '方': 'ほう', '次': 'つぎ', '所': 'ところ', '時': 'とき', '今': 'いま', '昔': 'むかし', '日': 'ひ', '夜': 'よる', '度': 'ど', '数': 'かず',
  '森': 'もり', '道': 'みち', '石': 'いし', '山': 'やま', '空': 'そら', '星': 'ほし', '人': 'ひと', '王': 'おう', '体': 'からだ', '頭': 'あたま', '指': 'ゆび', '足': 'あし', '気': 'き', '力': 'ちから', '形': 'かたち', '札': 'ふだ', '紙': 'かみ', '絵': 'え', '線': 'せん', '鉄': 'てつ', '赤': 'あか', '赤いはり': 'あかい ハリ', '光': 'ひかり', '顔': 'かお', '物': 'もの', '者': 'もの', '話': 'はなし',
  '分か': 'わか', '分け': 'わけ', '出た': 'でた', '出る': 'でる', '出': 'だ', '指す': 'さす', '指し': 'さし', '開け': 'あけ', '開か': 'あか', '開い': 'あい', '大き': 'おおき', '正': 'ただ',
  // 版11で足した読み（人物の見直しの新しいセリフ）
  '真北': 'しんぽく', '磁北線': 'じほくせん', '磁北': 'じほく', '北極星': 'ほっきょくせい', '北極点': 'ほっきょくてん', '那覇': 'ナハ', '札幌': 'さっぽろ', '指南魚': 'しなんぎょ', '飛行場': 'ひこうじょう', '作戦': 'さくせん', '季節': 'きせつ', '学者': 'がくしゃ', '船長': 'せんちょう', '船乗り': 'ふなのり', '中国': 'ちゅうごく', '千葉': 'ちば', '最初': 'さいしょ', '昔話': 'むかしばなし', '日数': 'にっすう', '半日': 'はんにち', '真東': 'まひがし',
  '365日': 'さんびゃくろくじゅうごにち', '360日': 'さんびゃくろくじゅうにち', '1年': 'いちねん', '10人': 'じゅうにん', '3人': 'さんにん', '500年前': 'ごひゃくねんまえ', '77万年前': 'ななじゅうななまんねんまえ', '1000年': 'せんねん', 
  'わたり鳥': 'わたりどり', '先ぱい': 'せんぱい', '答え合わせ': 'こたえあわせ', '部屋': 'へや', '写真': 'しゃしん', '家': 'いえ', 'さがし方': 'さがしかた', '話す': 'はなす', '教わ': 'おそわ', '外れ': 'はずれ', '決め方': 'きめかた', '目かくし': 'めかくし', '初め': 'はじめ',
  '事': 'こと', '説': 'せつ', '海': 'うみ', '鳥': 'とり', '魚': 'さかな', '車': 'くるま', '船': 'ふね', '水': 'みず', '木': 'き', '朝': 'あさ', '昼': 'ひる', '春': 'はる', '夏': 'なつ', '秋': 'あき', '冬': 'ふゆ', '円': 'えん', '年': 'ねん', '役': 'やく', '楽': 'らく', '何': 'なに', '後': 'あと', '目': 'め',
  // 版13で足した読み（点検の直し）
  '春分': 'しゅんぶん', '秋分': 'しゅうぶん', '部品': 'ぶひん', '年下': 'としした', '子': 'こ', '門': 'もん',
  // 版28で足した読み（年代を さかのぼる 話）
  '伊能忠敬': 'いのう ただたか', '江戸時代': 'えどじだい', '時代': 'じだい', '運': 'うん', '始め': 'はじめ', '200年': 'にひゃくねん', '土器': 'どき', '岩': 'いわ', '入れ': 'いれ', '何百回': 'なんびゃっかい', '起き': 'おき', '1億年前': 'いちおくねんまえ', '大陸': 'たいりく', '福井': 'ふくい', '化石': 'かせき', '出て': 'でて', '4000万年': 'よんせんまんねん', '読め': 'よめ', '長く': 'ながく', '長い': 'ながい', '生まれ': 'うまれ', '1万2千年': 'いちまんにせんねん', 'おりひめ星': 'おりひめぼし', '旅': 'たび', '手を': 'てを', '特別': 'とくべつ', 'ははは': 'ハハハ', '一つ': 'ひとつ', '30日': 'さんじゅうにち', '5日': 'いつか', '月が': 'つきが', '数えた': 'かぞえた', '6つ': 'むっつ', '60分': 'ろくじっぷん', '60秒': 'ろくじゅうびょう', '来てる': 'きてる', '会って': 'あって', '足した': 'たした', '足す': 'たす', '足さない': 'たさない', '4年': 'よねん', '2月29日': 'にがつにじゅうくにち', '2月': 'にがつ', '4分の1': 'よんぶんのいち', '100年': 'ひゃくねん', '400年': 'よんひゃくねん', '3000年': 'さんぜんねん', '世界': 'せかい', 'うるう年': 'うるうどし', '1歩': 'いっぽ', '50歩': 'ごじゅっぽ', '北極線': 'ほっきょくせん', '速い': 'はやい', '数える': 'かぞえる', '数えると': 'かぞえると', '数えられる': 'かぞえられる', '上がる': 'あがる', '三角形': 'さんかっけい', '意見': 'いけん', '板': 'いた', '古い': 'ふるい', '3700年': 'さんぜんななひゃくねん', 'ねん土': 'ねんど', '花': 'はな', '印': 'しるし', '速さ': 'はやさ', '結び目': 'むすびめ', '落ちる': 'おちる', '1海里': 'いっかいり', '長さ': 'ながさ', '角度': 'かくど', '本の': 'ほんの', '読み': 'よみ', '物語': 'ものがたり', '雪': 'ゆき', '家来': 'けらい', '答える': 'こたえる', '光った': 'ひかった', '欠けた': 'かけた', '1000回': 'せんかい', '着いた': 'ついた', '3時間': 'さんじかん', '指さす': 'ゆびさす', '1分': 'いっぷん', '1秒': 'いちびょう', '分け方': 'わけかた', '細かく': 'こまかく', '時間': 'じかん', '1900年': 'せんきゅうひゃくねん', '親指': 'おやゆび', '手の': 'ての', '5本': 'ごほん', '5回': 'ごかい', '意味': 'いみ', '見習い': 'みならい', '練習': 'れんしゅう', '新しい': 'あたらしい', 'やり方': 'やりかた', '島': 'しま', '波': 'なみ', '1か月': 'いっかげつ', '話せない': 'はなせない', '土地': 'とち', '指せた': 'させた', '調べ': 'しらべ', '言葉': 'ことば', '考え方': 'かんがえかた', '話し合い': 'はなしあい', '雲': 'くも', '休まず': 'やすまず', '飛ぶ': 'とぶ', '1万キロ': 'いちまんキロ', '以上': 'いじょう', '11日': 'じゅういちにち', '1976年': 'せんきゅうひゃくななじゅうろくねん', '飛行機': 'ひこうき', '風': 'かぜ', '西向き': 'にしむき', '6まい': 'ろくまい', '英語': 'えいご', '無線': 'むせん', '1字': 'いちじ', '読み方': 'よみかた', '読む': 'よむ', '読んで': 'よんで', '世界では': 'せかいでわ',
  // 版41で足した読み（仙人の 中国の 話・しんかつ）
  '戦った': 'たたかった', '戦い': 'たたかい', '相手': 'あいて', '兵': 'へい', '方角': 'ほうがく', '人形': 'にんぎょう', '歯車': 'ハグルマ', '小人': 'こびと', '見事': 'みごと', '車輪': 'しゃりん', '本物': 'ほんもの', '本': 'ほん', '来なかった': 'こなかった', '来たとも': 'きたとも', '重い': 'おもい', '出番': 'でばん', '火': 'ひ', '熱する': 'ねっする', '冷やす': 'ひやす', '答え': 'こたえ', '大事': 'だいじ', '国': 'くに', '指し示す': 'さししめす', '字': 'じ', '向け合う': 'むけあう', '負け': 'まけ', '敗北': 'ハイボク', '笑む': 'えむ', '笑う': 'わらう', '笑わん': 'わらわん', '何と': 'なんと', '老人': 'ろうじん', '様子': 'ようす', '千年': 'せんねん', '2人': 'ふたり', '指南役': 'しなんやく', '指南': 'しなん', '1360年': 'せんさんびゃくろくじゅうねん', '1800年': 'せんハッピャクねん', '起こし': 'おこし', '手': 'て', '入って': 'ハイって', '分だけ': 'ぶんだけ', '作り話': 'つくりバナシ', '900年': 'きゅうひゃくねん', '学者': 'がくしゃ', '真南': 'まみなみ', '糸': 'いと', '記録': 'きろく', '細い': 'ほそい', '首': 'くび',
  // 版44で足した読み（仙人の バッジ・いのう ただたか）
  '3つ': 'みっつ', '5つ': 'いつつ', '55さい': 'ごじゅうごさい', '17年': 'じゅうななねん', '時の': 'ときの', '旅人': 'たびびと', '遊': 'あそ', '竹': 'たけ', '軽い': 'かるい', 'お金': 'おかね', '台': 'だい', '続けた': 'つづけた', '服': 'ふく',
  // 版17で足した読み（右手の 先の 物）
  '公園': 'こうえん', '川': 'かわ', '店': 'みせ', '学校': 'がっこう', '2回': 'にかい', '空中': 'くうちゅう', '8の字': 'はちのじ', '何回': 'なんかい',
  // 版14で足した読み（ほうこくの 方位）
  '合わせ': 'あわせ', '北東': 'ほくとう', '南東': 'なんとう', '南西': 'なんせい', '北西': 'ほくせい',
  '取': 'と', '切': 'き', '無': 'な', '感': 'かん', '多': 'おお', '進': 'すす', '置': 'お', '続': 'つづ', '残': 'のこ', '書': 'か', '広': 'ひろ', '伝': 'つた',
  '教': 'おし', '消': 'き', '明': 'あ', '行': 'い', '見': 'み', '回': 'まわ', '向': 'む', '歩': 'ある', '曲': 'ま', '引': 'ひ', '晴': 'は', '言': 'い', '当': 'あ', '思': 'おも', '止': 'と', '決': 'き', '近': 'ちか', '動': 'うご', '早': 'はや', '考': 'かんが', '問': 'と', '知': 'し', '使': 'つか', '作': 'つく', '通': 'とお', '聞': 'き', '変': 'か', '流': 'なが', '直': 'なお', '学': 'まな', '立': 'た', '持': 'も', '強': 'つよ',
};
const DG = ['', 'いち', 'に', 'さん', 'よん', 'ご', 'ろく', 'なな', 'ハチ', 'きゅう']; // 8 は かたかな（ひゃくはちじゅう を「ひゃく わ ちじゅう」と 切らせない）
function num(n) { // 0〜9999 の読み
  if (!n) return 'ゼロ';
  let s = '';
  for (const [u, k, x] of [[1000, 'せん', { 3: 'さんぜん', 8: 'ハッセン' }], [100, 'ひゃく', { 3: 'さんびゃく', 6: 'ろっぴゃく', 8: 'ハッピャク' }], [10, 'じゅう', {}]]) { const d = Math.floor(n / u) % 10; if (d) s += x[d] || (d > 1 ? DG[d] : '') + k; }
  return s + DG[n % 10];
}
const KJ = /[一-龥々]/, YRE = new RegExp(Object.keys(YOMI).sort((a, b) => b.length - a.length).join('|') + '|\\d+度?', 'g');
function yomi(html) { // 画面の文 → 声にする かなの文
  return html.replace(/<ruby>[^<]{2,}<rt>(.*?)<\/rt><\/ruby>/g, (m, r) => /[はへ]/.test(r) ? kata(r) : r).replace(/<rt>.*?<\/rt>|<[^>]+>/g, '') // 2字より長い ふりがなは、読みの方を使う（真北＝しんぽく）。は・へ の 入る 読み（那覇＝なは）は かたかなに
    .replace(YRE, (m, o, s) => YOMI[m] || (KJ.test(s[o + m.length] || '') ? m : num(parseInt(m)) + (m.endsWith('度') ? 'ど' : ''))) // 表に無い「数字＋漢字」は そのまま残して検査で止める
    .replace(/[「」（）…]/g, ' ').replace(/へ(?=は?(\s|[、。？！]|$))/g, 'え').replace(/は(?=\s|[、。？！]|$)/g, 'わ') // 文節の終わりの「は」「へ」は 音のとおり「わ」「え」に
    .replace(/(^|[\s、。？！])([はへ][ぁ-ゖー]+)/g, (m, a, w) => a + kata(w))
    .replace(/([ぁ-ゖ])いん(だ|です)/g, '$1い ん$2'); // 「分けやすいんだ」が「わけやすんだ」と い が 落ちて 聞こえた（2026-12-18 持ち主、iPhone）。い と ん の 間を 少し 空ける // 文節の 頭の「は」「へ」（話を・はりの・部屋）は かたかなに する。ひらがなの ままだと 声が「は（わ）＋なしを」と 切って「わなし」と 読む（2026-12-16 持ち主が 見つけた）
}
const kata = w => w.replace(/[ぁ-ゖ]/g, c => String.fromCharCode(c.charCodeAt(0) + 0x60)).replace(/ヲ$/, 'を'); // 終わりの「を」だけ ひらがなに もどす（ヲを「うぉ」と 読む 声が ある）

// ---- 読み上げ（声は、字の文を かなに直したもの）。声の高さと速さを人物ごとに変える
const VO = { sen: [.5, .85], han: [1, 1], me: [1.5, 1.05], ms: [1.15, .95] };
let talkEnd = 0, spk = 0, voiceOn = true;
function speak(html, whoKey, pre, done) { // pre＝先に きみの声で読む質問 [文, 読み終わった時にすること]。done＝セリフを 読み終わった時にすること
  const sy = window.speechSynthesis, id = ++spk;
  const fix = h => { const y = yomi(h || ''); if (KJ.test(y)) console.error('声の読みが無い：' + y); return y.replace(/◯◯/g, nameV); }; // 名前は 入れた字のまま（読みが分からない）。漢字が残るのは、読みこみの時の検査が通らない枝のセリフ
  const s = fix(html), q = pre ? fix(pre[0]) : '', all = q + s;
  talkEnd = all && voiceOn ? performance.now() + 500 + (q || s).length * 150 : 0; // 声が出ない機種では、文の長さで口を動かす
  if (!sy) return; sy.cancel(); if (!all || !voiceOn) return;
  const mk = (x, k, end) => {
    const u = new SpeechSynthesisUtterance(x), v = VO[k] || VO.ms; u.lang = 'ja-JP'; u.pitch = v[0]; u.rate = v[1]; u.volume = SV.vol.v / 5; // 声の 大きさ（設定。0 の 時は voiceOn が 切れて いて 読まない）
    u.onstart = () => { if (id === spk) talkEnd = performance.now() + 1500 + x.length * 260; };
    u.onend = u.onerror = () => { if (id === spk) { talkEnd = 0; if (end) end(); } };
    return u;
  };
  if (q) sy.speak(mk(q, 'me', pre[1])); // iPhone は、おした処理の中で予約した声しか出ない。質問と答えを ここで続けて予約する（実機の試しページ try.html の E と同じ形）
  if (s) sy.speak(mk(s, whoKey, done));
}

// ---- 音（BGMと効果音）。第1版で実機の動いた方式のまま：音の装置は、画面をおした時に作る
// 大きさは dB でそろえる。曲は平均、効果音はいちばん大きい所。声（読み上げ）より ずっと小さくする
const BGM_DB = -42, SE_DB = -20, FADE = .5;
const SND = { // 名前: [ファイル, 測った大きさ(dB), 目ひょう(dB。無ければ SE_DB)]。se/ は OtoLogic の素材の無音を切ったもの。fog は長くのびる音なので、平均が足音と同じになる所まで下げた
  title: ['../audio/bgm_title_loop', -16, BGM_DB], scroll: ['../audio/bgm_scroll_loop', -14.4, BGM_DB],
  ok: ['se/ok', -12.8], nx: ['se/nx', -14.4, -25], step: ['se/step', -11.7, -27], fog: ['se/fog', -20.5, -32], sur: ['se/sur', -12.4],
  item: ['se/item', -10.4], pop: ['se/pop', -13.1], turn: ['se/turn', -14.9], good: ['se/good', -14.8], bad: ['se/bad', -14.3],
  magic: ['se/magic', -12.5], fade: ['se/fade', -16.7], lit: ['se/lit', -18.5], clear: ['../audio/jingle_clear', -3.3], badge: ['../audio/se_chest', -.5],
};
let bgG = null, seG = null; // 曲と 効果音を 別々に 大きく・小さく する（設定）
const lvG = L => L ? 10 ** ((L - 3) * 4 / 20) : 0; // 1目もりで 4dB。3＝今までの 大きさ、0＝無音
const setVol = () => { voiceOn = SV.vol.v > 0; $('vo').textContent = voiceOn ? '声：あり' : '声：なし'; if (bgG) { bgG.gain.value = lvG(SV.vol.b); seG.gain.value = lvG(SV.vol.s); } };
let ac = null, out = null, bgmNow = null, bgmSrc = null, dim = false, soundOn = true, stepT = 0, stale = false; // stale＝画面が隠れた後（もどって おした時に 装置を作り直す）
const buf = {}, req = {}, pre = {};
Object.keys(SND).forEach(k => { pre[k] = fetch(SND[k][0] + '.mp3').then(r => (r.ok ? r.arrayBuffer() : null)).catch(() => null); }); // ファイルは先に取りよせておく
const vol = k => 10 ** (((SND[k][2] || SE_DB) - SND[k][1]) / 20);
const fade = (gn, v) => { const n = ac.currentTime; gn.gain.cancelScheduledValues(n); gn.gain.setValueAtTime(gn.gain.value, n); gn.gain.linearRampToValueAtTime(v, n + FADE); };
const load = k => req[k] || (req[k] = (async () => { try { const b = await pre[k]; if (b) buf[k] = await ac.decodeAudioData(b); } catch {} })());
function play(k, loop) {
  if (!buf[k]) return null;
  const s = ac.createBufferSource(), gn = ac.createGain();
  s.buffer = buf[k]; s.loop = !!loop; gn.gain.value = loop ? 0 : vol(k); s.gn = gn; s.connect(gn).connect(loop ? bgG : seG); s.start();
  return s;
}
const se = k => { if (ac && k) load(k).then(() => play(k)); };
const step = () => { const n = performance.now(); if (n - stepT > 330) { stepT = n; se('step'); } }; // 足音（歩いている間）
function bgm(k) {
  if (k === bgmNow) return;
  bgmNow = k;
  if (bgmSrc) { fade(bgmSrc.gn, 0); bgmSrc.stop(ac.currentTime + FADE); bgmSrc = null; }
  if (k && ac) load(k).then(() => { if (bgmNow === k && !bgmSrc && (bgmSrc = play(k, true))) fade(bgmSrc.gn, vol(k)); });
}
function audio(make) {
  if (ac && make === true && (stale || ac.state === 'interrupted')) { // iPhone は ほかのアプリの後、装置を起こしても 曲と効果音が鳴らない事がある（声は別のしくみなので鳴る）。もどって おした時に 作り直す
    const old = ac; stale = false; ac = null; bgmSrc = null; dim = false; try { old.close(); } catch {} // 読みこんだ音（buf）は そのまま使える
  }
  if (!ac && make === true) {
    const A = window.AudioContext || window.webkitAudioContext;
    if (!A) return;
    ac = new A();
    out = ac.createGain(); out.gain.value = soundOn ? 1 : 0; out.connect(ac.destination);
    bgG = ac.createGain(); seG = ac.createGain(); bgG.connect(out); seG.connect(out); setVol();
    if (navigator.audioSession) navigator.audioSession.type = 'ambient'; // 読み上げの声と まぜて鳴らす。'playback' は実機（iPhone）で、声が出ると曲も声も止まった。消音スイッチでは鳴らなくなる
    const w = bgmNow; bgmNow = null; bgm(w);
  }
  if (!ac) return;
  if (ac.state !== 'running') ac.resume();
  if (dim && !document.hidden) { dim = false; fade(out, soundOn ? 1 : 0); }
}
addEventListener('click', () => audio(true), true); // ボタンの処理より先に通る
for (const e of ['pointerdown', 'pointerup', 'keydown']) addEventListener(e, () => audio(), true);
document.addEventListener('visibilitychange', () => { // 画面が隠れたら音と声を止める。もどって画面にさわると再開
  if (!document.hidden) return audio();
  if (ac) { dim = true; stale = true; fade(out, 0); const a = ac; setTimeout(() => document.hidden && a.suspend(), FADE * 1000); }
  if (window.speechSynthesis) speechSynthesis.cancel();
});
addEventListener('pageshow', e => { if (e.persisted && ac) stale = true; }); // 戻るボタンで 前の画面が そのまま出た時も 作り直す

function go(k) {
  if (k === 0) pick = {};
  cur = k; gen++; let raw = ST[k];
  if (raw.sc && raw.sc.v === 'badge') { // 先ぱいのまちがいを全部見やぶっていたら、バッジの前に仙人の一言
    const q = qi(); praised = !praised && areN(q) && cnt(SV.are, q) >= areN(q) ? 1 : 0;
    if (praised) { cur = k - 1; raw = { n: raw.n, who: 'sen', ex: 'にっこり', t: MIYA, sc: { v: 'badge', pre: 1 }, se: 'good' }; }
  } else praised = 0;
  if (rv >= 0) rvEnd(); // 版40：読み返し中に 別の コマへ 行く 時（⚙ など）は 読み返しを 終える
  S = raw.f ? Object.assign({ n: raw.n, id: raw.id }, raw.f()) : raw; if (S.act !== 'name') ren = 0; // f の コマも id を 持てる（2つの 道が その コマで 合う 時。版36）
  rvBtn();
  if (PLAY && cur && S.act !== 'name' && qi() >= 0) { SV.at = { q: qi(), k: cur, n: S.n, p: pick }; save(); } // 遊ぶ版：コマごとに 自動で セーブ（次に 開いた 時の［つづきから］）
  if (dk && S.t2) S = Object.assign({}, S, { t2: '' }); // 「わからない」の後は、失敗の話（2まいめ）を出さない
  if (dk && S.dk) S = Object.assign({}, S, S.dk); // 「わからない」の時だけの セリフと 行き先（dk: { t, t2, to }）
  bgm(S.n >= BG0 ? 'scroll' : 'title'); // クエストの前（始まり〜）と、クエストの中（最初のミッションから）
  const q = askQ, soft = dk; askQ = null; dk = 0;
  if (S.se && !(soft && S.se === 'bad')) later(() => se(S.se), S.sd || 250); // 「わからない」の後は、外れの音を鳴らさない
  Z = {}; t0 = performance.now(); tapFn = null; held = 0; $('ctl').innerHTML = '';
  const sf = (STAR[qi()] || {})[S.n]; if (sf && idx(S.n) === k && sf()) { Z.star = 1; SV.star[qi() + ':' + S.n] = 1; save(); later(() => se('lit'), 900); } // 予想が当たった：星が光る（数えるのは1回だけ）
  $('rs').style.display = k ? 'none' : '';
  let jm = k; while (jm > 0 && ST[jm].ms === undefined) jm--; // 今のミッション（前のコマから引きつぐ）
  const m = ST[jm].ms, mc = $('ms'); mc.style.visibility = m ? 'visible' : 'hidden'; mc.className = ST[jm].clear ? 'clear' : '';
  if (m) mc.innerHTML = '<b>' + m[0] + '</b>' + m[1].replace(/◯◯/g, esc(nameV));
  if (m && jm === k) later(() => se(ST[jm].clear ? 'clear' : 'pop'), 250); // おした音と重ならないよう、少しおくらせる
  $('dlg').style.visibility = S.who ? 'visible' : 'hidden';
  $('dlg').style.display = S.act === 'pickq' || S.act === 'roll' ? 'none' : ''; // 始まりの画面は、セリフのわくを たたんで ボタンの場所を空ける（クエストが6つで3段になる）
  let tx = S.t || ''; if (soft) { const ok = S.who === 'lead' ? 'だいじょうぶだ。' : 'だいじょうぶ。'; tx = tx.replace(/^おしい。(そっちは[^。]*。)?/, ok); if (tx === ok) tx += 'もう 1回 見て みよう。'; } // 「わからない」には「おしい」と言わない
  const show = (wh, html) => { // 顔と名前とセリフを出す
    const ch = CH[wh]; $('pfw').style.visibility = ch ? 'visible' : 'hidden';
    if (ch) { $('pf').style.background = ch.bg; $('nm').innerHTML = ch.name || esc(nameV); }
    $('say').innerHTML = html.replace(/◯◯/g, esc(nameV)); if (Z.tipOn) tipShow();
    $('say').className = html && (!S.act || S.act === 'are' || Z.q || Z.p2) ? 'tap' : ''; // 「あれ？」のコマも、セリフをおせば先へ進む
    logSay(wh, html, wh === S.who ? S.ex : 'にっこり'); if (rv >= 0) rvDraw(); // 読み返しの 記録（版37）。読み返し中は、顔と 名前を 読み返しの 方に もどす
  };
  const sh = tx + (S.tip ? '<span class="tip">' + S.tip + '</span>' : ''); // tip＝何をするかの 黄色い字。次の行に、声が 言い終わってから 点滅で出す（声には しない）
  Z.q = q ? 1 : 0; Z.p2 = !q && S.t2 ? 1 : 0; Z.show = show;
  const ans = () => { if (!Z.q) return; Z.q = 0; Z.p2 = S.t2 ? 1 : 0; show(S.who, sh); }; // 質問を読み終わったら、答えの人の顔とセリフに かえる
  show(q ? 'me' : S.who, q || sh);
  const tipOn = () => { if (Z.tipOn || cur !== k) return; Z.tipOn = 1; tipShow(); };
  speak(tx || (jm === k && m ? m.join(' ') : ''), S.who, q && [q, ans], S.tip && tipOn);
  if (S.tip) later(tipOn, voiceOn && window.speechSynthesis ? 3000 + ((q || '') + tx).length * 300 : 300 + tx.length * 100); // 声が出ない時や、読み終わりの知らせが来ない機種でも 出す
  if (q) later(ans, voiceOn && window.speechSynthesis ? 1500 + q.length * 260 : 600 + q.length * 170); // 声が出ない機種でも進む
  $('no').textContent = PLAY ? (S.n ? '' : '第1章（版' + VER + '）') : S.n ? 'コマ ' + S.n + '／' + ST[ST.length - 1].n : '始まり（版' + VER + '）'; // 版39：遊ぶ版の 版の 字が 版37 で 止まって いたので、1つの 数（VER）から 出す // 版の番号：スマホが古い版を出していないか見分ける
  if (!sbHook || !sbHook(raw)) ACT[S.act || 'next'](); // 仙人の 話の 終わりの コマは、バッジを もらう 方へ（badge.js）
  if (q || S.t2) { // 質問 → 答え → （あれば）2まいめ。2まいめを読むまで、ボタンは出さない
    const f = tapFn; if (S.t2) $('ctl').style.visibility = 'hidden';
    tapFn = () => {
      if (Z.q) { ans(); return speak(tx, S.who); }
      if (Z.p2) { Z.p2 = 0; $('ctl').style.visibility = ''; show(S.who, S.t2); return speak(S.t2, S.who); }
      if (f) f();
    };
  } else $('ctl').style.visibility = '';
}
// 版38：質問の ボタンの 小さい 絵（関門3の コンテで「3つの 質問（小さい 絵つき）」と 決めて いたのに、まだ 字だけ だった）。c＝24×24 の 下書き
const ICO = {
  needle: (c, hi) => { c.lineCap = 'round'; c.lineWidth = 4; if (hi) { c.fillStyle = 'rgba(248,200,48,.5)'; c.beginPath(); c.arc(6, 18, 6, 0, 7); c.fill(); } c.strokeStyle = '#B4B2A9'; c.beginPath(); c.moveTo(12, 12); c.lineTo(5, 19); c.stroke(); c.strokeStyle = '#E24B4A'; c.beginPath(); c.moveTo(12, 12); c.lineTo(19, 5); c.stroke(); c.fillStyle = '#412402'; c.beginPath(); c.arc(12, 12, 2, 0, 7); c.fill(); },
  gray: c => ICO.needle(c, 1),
  scroll: c => { c.fillStyle = '#E9D9B0'; c.fillRect(4, 4, 16, 16); c.fillStyle = '#B89C66'; c.fillRect(3, 2, 18, 3); c.fillRect(3, 19, 18, 3); c.fillStyle = '#412402'; c.font = 'bold 13px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('?', 12, 13); },
  stone: c => { c.fillStyle = '#5f646c'; c.fillRect(6, 4, 12, 18); c.fillStyle = '#c9ced6'; c.fillRect(8, 6, 8, 14); c.fillStyle = '#F8C830'; c.fillRect(10, 9, 4, 6); },
  sun: c => { c.strokeStyle = '#EF9F27'; c.lineWidth = 2; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; c.beginPath(); c.moveTo(12 + Math.cos(a) * 8, 12 + Math.sin(a) * 8); c.lineTo(12 + Math.cos(a) * 11, 12 + Math.sin(a) * 11); c.stroke(); } c.fillStyle = '#F8C830'; c.beginPath(); c.arc(12, 12, 6, 0, 7); c.fill(); },
  comp: c => { c.fillStyle = '#854F0B'; c.beginPath(); c.arc(12, 12, 11, 0, 7); c.fill(); c.fillStyle = '#F1EFE8'; c.beginPath(); c.arc(12, 12, 9, 0, 7); c.fill(); c.lineCap = 'round'; c.lineWidth = 3; c.strokeStyle = '#B4B2A9'; c.beginPath(); c.moveTo(12, 12); c.lineTo(7, 17); c.stroke(); c.strokeStyle = '#E24B4A'; c.beginPath(); c.moveTo(12, 12); c.lineTo(17, 7); c.stroke(); },
  rise: c => { c.fillStyle = '#F8C830'; c.beginPath(); c.arc(12, 16, 7, Math.PI, 0); c.fill(); c.fillStyle = '#3B6D11'; c.fillRect(1, 16, 22, 6); c.strokeStyle = '#EF9F27'; c.lineWidth = 2; [-2.4, -1.57, -.7].forEach(a => { c.beginPath(); c.moveTo(12 + Math.cos(a) * 9, 16 + Math.sin(a) * 9); c.lineTo(12 + Math.cos(a) * 12, 16 + Math.sin(a) * 12); c.stroke(); }); },
  hand: c => { c.fillStyle = '#FAEEDA'; c.fillRect(7, 11, 11, 10); [8, 11, 14].forEach(x => c.fillRect(x, 3, 3, 9)); c.fillRect(17, 6, 3, 7); c.fillRect(3, 12, 5, 3); c.fillStyle = '#F8C830'; c.fillRect(0, 21, 24, 3); },
  ship: c => { c.fillStyle = '#378ADD'; c.fillRect(0, 18, 24, 6); c.fillStyle = '#633806'; c.beginPath(); c.moveTo(3, 16); c.lineTo(21, 16); c.lineTo(18, 20); c.lineTo(6, 20); c.fill(); c.fillRect(11, 3, 2, 13); c.fillStyle = '#F1EFE8'; c.beginPath(); c.moveTo(13, 4); c.lineTo(20, 15); c.lineTo(13, 15); c.fill(); },
  dial: c => { c.fillStyle = '#F1EFE8'; c.beginPath(); c.arc(12, 12, 10, 0, 7); c.fill(); c.fillStyle = 'rgba(239,159,39,.8)'; c.beginPath(); c.moveTo(12, 12); c.arc(12, 12, 10, -Math.PI / 2, Math.PI / 4); c.fill(); c.strokeStyle = '#412402'; c.lineWidth = 2; for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; c.beginPath(); c.moveTo(12 + Math.cos(a) * 7, 12 + Math.sin(a) * 7); c.lineTo(12 + Math.cos(a) * 10, 12 + Math.sin(a) * 10); c.stroke(); } },
  ccw: c => { c.strokeStyle = '#85B7EB'; c.lineWidth = 3; c.beginPath(); c.arc(12, 13, 8, -0.3, Math.PI * 1.35); c.stroke(); c.fillStyle = '#85B7EB'; c.beginPath(); c.moveTo(1, 7); c.lineTo(9, 7); c.lineTo(4, 14); c.fill(); },
  star: c => { c.fillStyle = '#F8C830'; c.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 4.5 : 11, a = -Math.PI / 2 + i * Math.PI / 5; c.lineTo(12 + Math.cos(a) * r, 13 + Math.sin(a) * r); } c.fill(); },
  two: c => { c.lineCap = 'round'; c.lineWidth = 3; c.strokeStyle = '#F8C830'; c.beginPath(); c.moveTo(12, 22); c.lineTo(15, 2); c.stroke(); c.strokeStyle = '#E24B4A'; c.beginPath(); c.moveTo(12, 22); c.lineTo(6, 3); c.stroke(); },
  time: c => { c.fillStyle = '#854F0B'; c.fillRect(5, 2, 14, 3); c.fillRect(5, 19, 14, 3); c.fillStyle = '#E6F1FB'; c.beginPath(); c.moveTo(7, 5); c.lineTo(17, 5); c.lineTo(12, 12); c.lineTo(17, 19); c.lineTo(7, 19); c.lineTo(12, 12); c.fill(); c.fillStyle = '#F8C830'; c.beginPath(); c.moveTo(9, 19); c.lineTo(15, 19); c.lineTo(12, 14); c.fill(); },
  core: c => { c.fillStyle = '#378ADD'; c.beginPath(); c.arc(12, 12, 11, 0, 7); c.fill(); c.fillStyle = '#BA7517'; c.beginPath(); c.arc(12, 12, 8, 0, 7); c.fill(); c.fillStyle = '#EF9F27'; c.beginPath(); c.arc(12, 12, 5, 0, 7); c.fill(); c.fillStyle = '#F8C830'; c.beginPath(); c.arc(12, 12, 2.5, 0, 7); c.fill(); },
  dipper: c => { c.fillStyle = '#fcfcfc'; [[21, 18], [17, 16], [13, 15], [9, 16], [8, 21], [3, 21], [3, 16]].forEach(p => c.fillRect(p[0] - 1, p[1] - 1, 2.5, 2.5)); c.fillStyle = '#F8C830'; c.beginPath(); c.arc(4, 4, 2.5, 0, 7); c.fill(); c.fillStyle = 'rgba(248,200,48,.7)'; [7, 10, 13].forEach(y => c.fillRect(3, y, 1.5, 1.5)); },
};
function icoOn(b, k) { // ボタンの 左に 小さい 絵（下書き 24×24 を 2ばいの こさで）
  const f = ICO[k]; if (!f) return; const v = document.createElement('canvas'); v.width = v.height = 48; v.className = 'ico'; const c = v.getContext('2d'); c.scale(2, 2); f(c);
  const sp = document.createElement('span'); sp.append(...b.childNodes); b.append(v, sp); b.classList.add('wico'); // 字は 1つの かたまりに（ふりがなの 所で 切れない ように）
}
const btn = (label, fn, snd = 'ok') => { const b = document.createElement('button'); b.innerHTML = label; b.onclick = e => { se(snd); fn(e); }; return b; };
const row = (...bs) => { const r = document.createElement('div'); r.className = 'row'; r.append(...bs); $('ctl').append(r); };
function pad(fn) { // 十字ボタン
  const d = document.createElement('div'); d.className = 'pad';
  [['▲', 0, '上へ', 2, 1], ['◀', 270, '左へ', 1, 2], ['▼', 180, '下へ', 2, 2], ['▶', 90, '右へ', 3, 2]].forEach(q => { const b = btn(q[0], () => { step(); fn(q[1]); }, ''); b.setAttribute('aria-label', q[2]); b.style.gridColumn = q[3]; b.style.gridRow = q[4]; d.append(b); });
  $('ctl').append(d);
}
const dkBtn = fn => { const b = btn('わからない', fn, 'nx'); b.className = 'dk'; $('ctl').append(b); };
function dunno() { // 「わからない」：おさらいの問いは 音なしで見直しへ。予想の問いは はげまして、次のコマで教える
  if (S.key) pick[S.key] = -1;
  if (S.ok != null) { dk = 1; return go(idx(S.miss)); }
  const w = S.who === 'lead' || S.who === 'sen' ? S.who : 'han', line = w === 'han' ? '分からなくて いいよ。いっしょに たしかめよう。' : w === 'lead' ? '分からなくて いい。いっしょに たしかめよう。' : '分からなくて よいのじゃ。いっしょに たしかめよう。';
  $('ctl').innerHTML = ''; $('dlg').style.visibility = 'visible'; Z.dkw = w; Z.show(w, line); $('say').className = 'tap'; speak(line, w); tapFn = next;
}
let sbHook = null; const MENU = {}; // 仙人の バッジ（badge.js が 入れる）。MENU＝始まりの 画面の 中の 画面 { 名前: { ui, pic } }
// コマごとの「きみがすること」
const ACT = {
  next() { tapFn = next; },                                        // おして次へ
  btn() { $('ctl').append(btn(S.b, () => { if (S.sen) senAsk(); next(); })); }, // sen＝この ボタンで センサーの 許可を 聞く
  pickq() {
    if (PLAY) return menu(mnNext || 'top'); // 遊ぶ版の 始まりの 画面
    const gd = (on, m) => on ? '<span style="color:#f8c830">' + m + '</span>' : ''; // 金の印：●＝クリア、◆＝外で やった
    for (let i = 0; i < QUESTS.length; i += 2) row(...QUESTS.slice(i, i + 2).map((q, j) => { const b = btn(gd(SV.done[i + j], '●') + q[0].replace('「', gd(SV.out[i + j], '◆') + '<br>「'), () => start(q)); b.style.cssText = 'font-size:15px;padding:4px 2px'; return b; })); // 6つ（3だん）と 名前の ボタンが 小さい 画面に 入る 高さ
    if (SV.name) { const b = btn('名前を 変える（' + esc(nameV) + '）', () => { ST = Q1; BG0 = 4; ren = 1; go(1); }, 'nx'); b.className = 'dk'; $('ctl').append(b); }
  }, // 見たいクエストをえらぶ（2つずつ横にならべる。4つをたてに積むと画面からはみ出す）
  hold() { // おしている間だけ進む（早回し・回す・歩く）。S.need 秒ぶんで終わり
    Z.acc = 0; const b = btn(S.b, e => { if (!e.detail) Z.acc += .5; }, '');
    b.onpointerdown = () => { held = 1; }; b.onpointerup = b.onpointerleave = b.onpointercancel = () => { held = 0; }; b.oncontextmenu = e => e.preventDefault(); $('ctl').append(b);
  },
  auto() { Z.timer = S.T; },                                       // 時間で次へ
  tap() { Z.want = 1; },                                           // 絵の中の光る所をおす（当たりの場所は絵をかく所が Z.hit に入れる）
  name() { // 名前（よび方は 決めない。仲間は よびすてで よぶ）
    const i = document.createElement('input'); i.maxLength = 6; i.value = SV.name || ''; i.placeholder = '名前（6字まで）'; i.setAttribute('aria-label', 'きみの 名前');
    const ok = () => { SV.name = i.value.trim(); delete SV.sfx; save(); setName(); if (ren) { ren = 0; go(0); } else next(); }; i.onkeydown = e => { if (e.key === 'Enter' && !e.isComposing) { se('ok'); ok(); } };
    $('ctl').append(i, btn('決めた', ok));
  },
  walk2() { pad(a => { if (!Z.walk) { Z.walk = { a, t: performance.now() }; later(() => se('fog'), 700); } }); $('ctl').append(btn('わからない', () => go(idx(6)))); }, // 好きな方へ2回歩く。「わからない」なら すぐ班長が来る
  follow() { pad(a => { if (!Z.go && a === S.dir) Z.go = performance.now(); }); },   // 決まった方へ歩く
  turn() { // おしている間、班長が回る
    Z.h = PL[S.sc.p].h; Z.sum = 0;
    const mk = (l, d) => { const b = btn(l, e => { if (!e.detail) { Z.h += d * 45; Z.sum += 45; se('turn'); } }, ''); b.onpointerdown = () => { held = d; se('turn'); }; b.onpointerup = b.onpointerleave = b.onpointercancel = () => { held = 0; }; b.oncontextmenu = e => e.preventDefault(); return b; };
    row(mk('↺ 左へ 回す', -1), mk('右へ 回す ↻', 1));
  },
  road() { // 道の札をえらぶ。絵の中の道をおしても えらべる（Z.zones）。初めの問いには「わからない」
    row(...Object.entries(PL[S.sc.p].tags).sort((a, b) => a[1] < b[1] ? -1 : 1).map(q => btn(q[1], () => { pick[S.key] = +q[0]; S.stay ? go(cur) : next(); })));
    if (!S.stay) dkBtn(() => { pick[S.key] = -1; dk = 1; next(); });
  },
  ask() { // 質問をえらぶ。次のコマで、きみの声 → 答えの声。答えの後は このコマへ もどる（to）。何回でも 聞ける。聞いた質問には ✓。1つ聞いたら［あるく］など（nb）で 先へ（done）。全部に ✓ が ついたら 自動で 先へ（版21）
    const sn = pick['as' + cur] = pick['as' + cur] || {}, NP = Math.ceil(S.opts.length / 3), pg = (pick['ap' + cur] || 0) % NP; // 質問が 4つより 多い 時は 3つずつ 見せて［ほかの 質問 ▶］で めくる（版37。小さい 画面に 入れる ため）
    if (S.opts.every((o, k) => sn[k])) return later(() => go(idx(S.done)), 300);
    S.opts.forEach((o, k) => { if (NP > 1 && Math.floor(k / 3) !== pg) return; const b = btn((sn[k] ? '✓ ' : '') + o, () => { pick.q = k; sn[k] = 1; askQ = o; next(); }); if (S.ico) icoOn(b, S.ico[k]); $('ctl').append(b); });
    const tail = [];
    if (NP > 1) { const mo = btn('ほかの 質問 ▶', () => { pick['ap' + cur] = pg + 1; $('ctl').innerHTML = ''; ACT.ask(); }, 'nx'); mo.className = 'dk'; mo.id = 'askmore'; tail.push(mo); }
    if (Object.keys(sn).length) { const no = btn(S.nb || 'あるく', () => go(idx(S.done))); no.className = 'dk'; tail.push(no); } // nb＝先へ 進む ボタンの 字（無ければ「あるく」。2026-12-16 持ち主の 指示で「質問は ない」から 変えた）。「わからない」と 同じ 小さめの ボタン
    if (!tail.length) return;
    tail.length > 1 ? row(...tail) : $('ctl').append(tail[0]);
    $('ctl').querySelectorAll('button').forEach(b => b.style.cssText = 'min-height:34px;padding:2px 8px;font-size:15px'); // ボタンが 4だんに なるので 少し 小さくして、小さい画面（高さ667）でも 全部 見えるように（版37で 40→34。前は 22px はみ出して いた）
  },
  quiz() { // 3択。ok が無い問いは、どれをえらんでも次で教える
    S.opts.forEach((o, k) => $('ctl').append(btn(o, () => {
      if (S.key) pick[S.key] = k; // 予想をおぼえておく
      if (S.ok == null) return next();
      Z.ans = k; $('ctl').querySelectorAll('button').forEach(b => { b.disabled = true; }); later(() => go(idx(k === S.ok ? S.hit : S.miss)), 1100);
    }, S.ok == null ? 'ok' : k === S.ok ? 'good' : 'bad')));
    dkBtn(dunno);
    if (S.opts.length > 2) $('ctl').querySelectorAll('button').forEach(b => { b.style.minHeight = b.className === 'dk' ? '36px' : '40px'; b.style.padding = '3px 8px'; }); // 答え3つ＋「わからない」が 小さい画面（高さ667）に おさまる高さ
  },
  are() { $('ctl').append(btn('あれ？', () => { SV.are[qi() + ':' + S.n] = 1; save(); go(idx(S.hit)); }, 'sur')); tapFn = next; if (S.T) Z.timer = S.T; },                         // 先ぱいのまちがいに気づいたら おす。おさずに進むと、先ぱいが自分で気づく
  fin() { // バッジ → 外で ためそう カード（やった！／あとで）→ 次の クエストへ／始まりへ
    const q = qi(), nx = QUESTS[q + 1], o = OUT[q]; SV.done[q] = 1; if (PLAY) { if (nx) SV.at = { q: q + 1, k: 0 }; else delete SV.at; } save(); // つづきは 次の クエストの 始めから
    const end = () => { $('ctl').innerHTML = ''; const home = btn('始まりへ', () => go(0)); nx ? row(btn('次の クエストへ', () => start(nx)), home) : PLAY ? $('ctl').append(btn('エンドロールへ', roll)) : $('ctl').append(home); }; // 版39：遊ぶ版は 最後の クエストの 後に エンドロール
    $('ctl').append(btn('次へ', () => {
      $('ctl').innerHTML = ''; Z.card = 1; Z.did = SV.out[q]; Z.dkw = o[0]; $('dlg').style.visibility = 'visible'; Z.show(o[0], o[1]); $('say').className = ''; speak(o[1], o[0]);
      if (o[2]) row(btn('ほうこく する', () => report(q, end, o[2])), btn('あとで', end));
      else row(btn('やった！', () => { SV.out[q] = Z.did = 1; save(); end(); }, 'good'), btn('あとで', end));
    }));
  },
  roll() { const b = btn('始まりへ', () => go(0), 'nx'); $('ctl').append(b); }, // 版39：エンドロール（いつでも 始まりへ）
  tale() { row(btn(S.b1 || '昔話を 聞く', next), btn(S.b, () => go(idx(S.skip)))); },                                    // クエストの終わり：仙人の昔話（聞かなくても進める）
};
// ---- 遊ぶ版の 始まりの 画面（2026-12-16 持ち主の 指示）：［つづきから］［はじめから］［クリアした クエストから］＋［設定］
let mnNext = null, setFrom = null; // mnNext＝名前を 変えた 後に もどる 画面。setFrom＝ゲームの 中から 設定を 開いた 時の もどり先（クエストと コマ）
if (PLAY) { // ゲームの 中でも 上に 小さく 設定の アイコン（2026-12-16 持ち主の 指示）。おすと 設定、［もどる］で 同じ コマへ
  const b = document.createElement('button'); b.id = 'gear'; b.innerHTML = '⚙\uFE0E'; b.setAttribute('aria-label', '設定'); $('vo').before(b);
  b.onclick = () => { se('nx'); if (S.act === 'pickq') return menu('set'); if (S.act === 'roll') return; if (ren) return; // エンドロールの 間は 何も しない（版39）。 // 名前を 変えて いる 間は 何も しない
    if (!setFrom) setFrom = { q: qi(), k: cur, n: S.n, p: pick, st: ST }; mnNext = 'set'; go(0); };
}
const qName = i => QUESTS[i][0].replace(/^クエスト\d?/, '');
function resume(a) { // セーブした コマから 続ける
  const Q = QUESTS[a.q]; if (!Q) return start(QUESTS[0]); if (!a.k) return start(Q);
  ST = Q[1]; BG0 = Q[2]; const k = ST[a.k] && ST[a.k].n === a.n ? a.k : idx(a.n); if (k < 1) return start(Q);
  pick = a.p || {}; go(k); // えらんだ 答え（予想 など）も もどす
}
function scenes(Q) { // クエストの 中の 始められる 所：最初と、ミッションの 始まり（同じ ミッションは 最初の 1つ）
  const seen = {}, r = [];
  Q[1].forEach((s, k) => { const m = s.ms && s.ms[0]; if (!m || /クリア/.test(m) || seen[m]) return; seen[m] = 1; r.push([m.replace(/^ミッション：/, '').replace(/。$/, ''), k]); });
  return r;
}
let ura = 0; // 版39：裏ワザで 全部の クエストを えらべる（ページを 開いて いる 間だけ）。版45：せんにんの 話と 昔へ 行く ゲームも 全部
function menu(m, a) {
  Z.mn = m; if (a != null) Z.mq = a; mnNext = null; $('ctl').innerHTML = ''; Z.tt = null; Z.jt = Z.jt || [0, 0];
  const on = b => { b.className = 'on'; return b; }, back = to => { const b = btn('もどる', () => menu(to), 'nx'); b.className = 'dk'; $('ctl').append(b); };
  const gd = (x, c) => x ? '<span style="color:#f8c830">' + c + '</span>' : '';
  if (m === 'top') {
    const at = SV.at && QUESTS[SV.at.q] ? SV.at : null, any = QUESTS.some((q, i) => SV.done[i]), nq = QUESTS.findIndex((q, i) => !SV.done[i]);
    const go1 = at ? () => resume(at) : any && nq >= 0 ? () => start(QUESTS[nq]) : null;
    if (go1) $('ctl').append(on(btn('つづきから（' + qName(at ? at.q : nq) + '）', go1)));
    const b = btn('はじめから', () => { if (go1 && !confirm('つづきの 場所は 消えて、第1章の 最初から 始まります。よいですか？')) return; delete SV.at; save(); start(QUESTS[0]); }); $('ctl').append(go1 ? b : on(b));
    const setB = btn('設定', () => menu('set'), 'nx');
    if (any || ura || cnt(SV.sb)) { const b = btn(ura ? '全部の 話と ゲーム' : 'せんにんの バッジ ' + cnt(SV.sb) + '／' + QUESTS.length, () => menu('sb'), 'nx'); [setB, b].forEach(x => { x.style.cssText = 'font-size:16px;padding:4px'; }); b.style.flex = '2'; row(setB, b); } else $('ctl').append(setB); // 版44：聞いた 話と バッジの 一覧
    // 版39（持ち主の 指示）：設定の 下に 全部の クエストを 3列で。クリアして いない 物は うすく、えらべない。裏ワザ（2人を 2回ずつ おす）で 全部 えらべる
    const gr = document.createElement('div'); gr.id = 'qgrid';
    QUESTS.forEach((q, j) => { const ok = SV.done[j] || ura, b = btn(gd(SV.done[j], '●') + gd(SV.out[j], '◆') + (j + 1) + '<br>' + qName(j).replace(/[「」]/g, ''), () => menu('scene', j)); b.disabled = !ok; gr.append(b); });
    $('ctl').append(gr);
    Z.tt = (x, y) => { const k = [[96, 130], [144, 130]].findIndex(c => Math.abs(x - c[0]) < 22 && Math.abs(y - c[1]) < 24); if (k < 0) return; // 2人の 絵を おした：はねて 笑う
      const tc = Z.tc = Z.tc || [0, 0]; tc[k]++; Z.jt[k] = performance.now(); se(tc[k] % 2 ? 'ok' : 'pop');
      if (!ura && tc[0] >= 2 && tc[1] >= 2) { ura = 1; Z.ul = performance.now(); Z.jt = [Z.ul, Z.ul]; se('magic'); menu('top'); } };
    return;
  }
  if (MENU[m]) return MENU[m].ui(back);
  if (m === 'done') { // クリアした クエスト（2つずつ）
    const L = QUESTS.map((q, i) => i).filter(i => SV.done[i]);
    for (let i = 0; i < L.length; i += 2) row(...L.slice(i, i + 2).map(j => { const b = btn(gd(1, '●') + QUESTS[j][0].replace('「', gd(SV.out[j], '◆') + '<br>「'), () => menu('scene', j)); b.style.cssText = 'font-size:15px;padding:4px 2px'; return b; }));
    return back('top');
  }
  if (m === 'scene') { // えらんだ クエストの どこから 始めるか
    const Q = QUESTS[Z.mq], sc = scenes(Q), gr = document.createElement('div'); gr.className = ura ? 'g2' : ''; // 裏ワザの 間は つまみが 入る ように 2列
    $('ctl').append(on(btn('最初から', () => start(Q))));
    sc.forEach(([t, k]) => { const b = btn(t, () => { ST = Q[1]; BG0 = Q[2]; pick = {}; go(k); }); b.style.cssText = 'min-height:42px;' + (ura ? 'padding:3px 2px;font-size:14px' : 'padding:3px 6px;font-size:16px'); (ura ? gr : $('ctl')).append(b); });
    if (ura) { // 版45：裏ワザの 間は、つまみで どの コマからでも
      const r = document.createElement('input'), b = btn('', () => { ST = Q[1]; BG0 = Q[2]; pick = {}; go(+r.value); }); r.id = 'koma'; r.type = 'range'; r.min = 1; r.max = Q[1].length - 2; r.value = 1; /* 最後の バッジの コマは、出すと クリアに なるので えらべない */ r.setAttribute('aria-label', '始める コマ');
      (r.oninput = () => { const s = Q[1][r.value]; b.innerHTML = r.value + '／' + r.max + 'コマめから<br><span class="kml">' + (s.t || (s.ms || [])[0] || '（絵や ボタンの コマ）').replace(/<rt>.*?<\/rt>|<[^>]+>/g, '').replace(/◯◯/g, esc(nameV)) + '</span>'; })();
      b.style.cssText = 'flex:none;padding:3px 6px;font-size:16px'; $('ctl').append(gr, r, b);
    }
    return back('top');
  }
  if (m === 'set') { // 設定：BGM・効果音・声の 大きさ（0＝無音）と 名前
    const lv = (lab, k, test) => {
      const v = document.createElement('div'); v.style.cssText = 'flex:2.2;display:flex;align-items:center;justify-content:center;font-size:16px;white-space:nowrap';
      const show = () => { const L = SV.vol[k]; v.innerHTML = lab + '　' + (L ? '<span style="color:#f8c830">' + '■'.repeat(L) + '</span>' + '□'.repeat(5 - L) : '無音'); };
      const ch = d => { SV.vol[k] = Math.max(0, Math.min(5, SV.vol[k] + d)); save(); setVol(); show(); test(); };
      const r = document.createElement('div'); r.className = 'row'; r.append(btn('−', () => ch(-1), ''), v, btn('＋', () => ch(1), '')); $('ctl').append(r); show();
    };
    lv('BGM', 'b', () => {}); lv('効果音', 's', () => se('ok')); lv('声', 'v', () => speak('この 大きさで 話すよ。', 'han'));
    const nmB = btn('名前を 変える（' + esc(nameV) + '）', () => { mnNext = 'set'; ST = Q1; BG0 = 4; ren = 1; go(1); }, 'nx');
    if (setFrom) $('ctl').append(nmB); else { const rl = btn('エンドロール', roll, 'nx'); [nmB, rl].forEach(b => b.style.cssText = 'font-size:15px;padding:4px'); nmB.style.flex = '1.6'; row(nmB, rl); } // 版39：効果音の クレジットは エンドロールだけに 出す（持ち主の 指示）。いつでも 見られる ように 設定に 入口
    if (setFrom) { const b = btn('ゲームに もどる', () => { const a = setFrom; setFrom = null; if (a.q >= 0) return resume(a); ST = a.st; pick = a.p; go(a.k); }, 'nx'); b.className = 'on'; return ura || setFrom.q < 0 ? row(b, btn('最初の 画面へ', () => { setFrom = null; menu('top'); }, 'nx')) : $('ctl').append(b); } // ゲームの 中から 開いた 時は、同じ コマへ もどる。裏ワザの 間（版45）と、せんにんの 話・昔へ 行く ゲームの 中（版46。q＝-1）は、とちゅうで やめられる
    return back('top');
  }
}
function report(q, end, k) { // 外で ためそう：ほうこくする。k＝win（まど：家か コンパスを 回す）／obj（右手の 先の 物：絵から えらぶ）／star（北極星：見つけた・見えなかった）／body（体の 北と スマホの 北：2回 合わせて ずれを 出す）
  const say = (x, t) => { const L = RPT[x]; t = t || L[1]; Z.dkw = L[0]; Z.show(L[0], t); speak(t, L[0]); };
  const done = (v, x, t) => { SV.out[q] = Z.did = v; save(); Z.rep = Z.oz = null; say(x, t); end(); };
  $('ctl').innerHTML = '';
  if (k === 'star') { say('star'); row(btn('見つけた', () => done({ s: 1 }, 'starY'), 'good'), btn('見えなかった', () => done({ s: 0 }, 'starN'))); return; }
  if (k === 'rwy') { // 飛行場の 道の 数字（01〜36）を ◀▶ で えらぶ。班長が 度と 方位に なおす
    const R = Z.rep = { k, r: 9 };
    const draw = () => { $('ctl').innerHTML = ''; row(btn('◀', () => { R.r = (R.r + 34) % 36 + 1; }, 'nx'), btn('▶', () => { R.r = R.r % 36 + 1; }, 'nx'));
      row(btn('これで ほうこく', () => done({ r: R.r }, 'rwyOk', rwSay(R.r)), 'good'), btn('見つからなかった', () => done({ r: 0 }, 'rwyN'))); };
    say('rwy'); draw(); return;
  }
  if (k === 'dec') { // 自分の 町の 北の ずれ（西へ 4〜10度）を ◀▶ で えらぶ。リーダーが 東京と くらべる
    const R = Z.rep = { k, w: 8 };
    row(btn('◀ 小さく', () => { R.w = Math.max(4, R.w - 1); }, 'nx'), btn('大きく ▶', () => { R.w = Math.min(10, R.w + 1); }, 'nx'));
    row(btn('これで ほうこく', () => done({ w: R.w }, 'decOk', decSay(R.w)), 'good'), btn('見つからなかった', () => done({ w: 0 }, 'decN')));
    say('dec'); return;
  }
  if (k === 'obj') { // 8つの 絵（2だん）。絵か ボタンを おして えらび、［これで ほうこく］
    const R = Z.rep = { k, o: -1 };
    const draw = () => {
      $('ctl').innerHTML = ''; const bs = THG.map((x, i) => { const b = btn(x, () => { R.o = i; draw(); }, 'nx'); b.style.cssText = 'min-height:40px;padding:3px;font-size:16px'; if (R.o === i) b.className = 'on'; return b; });
      row(...bs.slice(0, 4)); row(...bs.slice(4)); const ok = btn('これで ほうこく', () => done({ o: R.o }, 'objOk', 'ありがとう。◯◯の 家の 東には ' + THG[R.o] + 'が あるんだね。'), 'good'); ok.disabled = R.o < 0; $('ctl').append(ok);
    };
    Z.oz = i => { R.o = i; se('nx'); draw(); }; say('obj'); draw(); return;
  }
  const R = Z.rep = { k, h: 0, c: 0, m: 'h', n: 1 }; // h＝家、c＝コンパスの 向き。m＝今 回す物。n＝何回め（body）。sen＝まどを 方位センサーで しらべる 間
  const turn = d => { R[R.m] = (R[R.m] + d + 360) % 360; };
  const winOk = d => done({ d }, 'winOk', 'ありがとう。◯◯の まどは ' + d8(d) + '、' + d + '度 だね。');
  const sensor = () => { // まど：スマホの 頭を まどへ 向けて、方位センサーの 向きで しらべる（2026-12-16 持ち主の 指示）。センサーが 来ない・合わない 時は ボタンで 回す
    $('ctl').innerHTML = ''; R.sen = 1; R.c = 0;
    const ok = btn('これで ほうこく', () => { if (senOn() && !SEN.tilt) winOk(winD(R)); }, 'good');
    row(ok, btn('ボタンで 回す', () => { R.sen = 0; say('win'); draw(); }, 'nx'));
    const fx = btn('北が 合わない', () => say('winFix'), 'nx'); fx.className = 'dk'; $('ctl').append(fx);
    Z.okb = ok; say('winS');
    const chk = () => { if (!R.sen || senOn()) return; if (SEN.p) return later(chk, 1000); R.sen = 0; say('winNo'); draw(); }; // 許可の 返事の 後、3秒 待っても 向きが 来ない（パソコン・許可なし）時は ボタンへ
    later(chk, 3000);
  };
  const draw = () => {
    $('ctl').innerHTML = ''; const mb = (m, b) => btn((R.m === m ? '● ' : '') + b, () => { R.m = m; draw(); });
    row(mb('h', '家を 回す'), mb('c', 'コンパスを 回す'));
    row(btn('◀ 左へ', () => turn(-15), 'nx'), btn('右へ ▶', () => turn(15), 'nx'));
    row(btn('これで ほうこく', () => {
      const d = winD(R);
      if (k === 'win') return winOk(d);
      if (R.n === 1) { R.a1 = d; R.n = 2; se('ok'); say('b2'); return draw(); } // 1回めを おぼえて、2回めへ（家と コンパスは そのまま）
      const g = Math.min((d - R.a1 + 360) % 360, (R.a1 - d + 360) % 360);
      done({ g }, 'bOk', 'ありがとう。ずれは ' + g + '度。' + (!g ? 'ぴったりだね！' : g <= 15 ? 'ほぼ ぴったりだね！' : g <= 45 ? 'かなり 近いよ。' : 'また ためして みよう。'));
    }, 'good'));
  };
  if (k === 'win') { say('winQ'); return row(btn('スマホで しらべる', () => { senAsk(); sensor(); }, 'good'), btn('ボタンで 回す', () => { say('win'); draw(); })); } // 許可は ボタンを おした 処理の 中で 聞く（iPhone）
  say('b1'); draw();
}
function tap() { if (rv >= 0) { se('nx'); return rvGo(1); } if (tapFn && performance.now() - t0 > 350) { se('nx'); tapFn(); } } // 読み返し中は、おすと 次の セリフ
$('dlg').onclick = tap;
// ---- 版37：セリフの 読み返し（2026-12-18 持ち主「コメントを読み返したい時に、前の会話に戻ったり進んだりできるようにしたい」）
// 見るだけ。コマも、えらんだ 答え（pick）も、セーブ（SV）も 動かさない。上の 列の 小さい ◀ ▶ で 読み返す（版40）。下の［◀ 前］［次 ▶］［今の 話へ］は 版41で 消した（持ち主「消します」）
const LOG = []; let rv = -1; // LOG＝出た セリフ（だれ・文・顔）。rv＝読み返して いる 番号（-1＝読み返して いない）
function logSay(w, h, ex) { // 版42：その時の コマ（S）と、1行め／2行め／質問の どれだったか（zs）も 残す。読み返しで 絵も その時に もどす
  h = (h || '').replace(/<span class="tip">[\s\S]*?<\/span>/g, ''); if (!CH[w] || !h.trim()) return;
  const L = LOG[LOG.length - 1]; if (L && L.w === w && L.h === h) return; // 同じ セリフを 2回 記録しない（声の 読み直しなど）
  LOG.push({ w, h, ex, S, zs: { p2: Z.p2 || 0, q: Z.q || 0 } }); if (LOG.length > 300) { LOG.shift(); if (rv > 0) rv--; } rvBtn();
}
function rvDraw() {
  const L = LOG[rv], ch = CH[L.w]; $('pfw').style.visibility = 'visible'; $('pf').style.background = ch.bg; $('nm').innerHTML = ch.name || esc(nameV);
  const o = $('rvo'); o.innerHTML = '<span class="rvn">読み返し ' + (rv + 1) + '／' + LOG.length + '</span>' + L.h.replace(/◯◯/g, esc(nameV));
  o.style.fontSize = ''; for (let z = 18; o.scrollHeight > o.clientHeight + 1 && z > 11; z--) o.style.fontSize = (z - 1) + 'px'; // 版42：わくから 切れない ように、入るまで 字を 小さく
  rvBtn();
}
function rvGo(d) { // d＝-1 前、+1 次。いちばん 新しい セリフの 次は、今の 話に もどる
  if (rv + d > LOG.length - 1) return rvEnd();
  rv = Math.max(0, rv + d); rvDraw(); const L = LOG[rv]; speak(L.h, L.w);
}
function rvEnd() {
  rv = -1; document.body.classList.remove('rvw'); if (window.speechSynthesis) speechSynthesis.cancel(); talkEnd = 0;
  const w = Z.q ? 'me' : Z.dkw || S.who, ch = CH[w]; $('pfw').style.visibility = ch ? 'visible' : 'hidden'; if (ch) { $('pf').style.background = ch.bg; $('nm').innerHTML = ch.name || esc(nameV); }
  rvBtn();
}
function rvBtn() { // 版40：上の 列の 小さい ◀ ▶。始まりの 画面と エンドロールでは かくす。おせない 時は うすく
  const l = $('rvl'), r = $('rvr'); if (!l) return; const on = S && S.act !== 'pickq' && S.act !== 'roll' && LOG.length > 1;
  l.style.visibility = r.style.visibility = on ? 'visible' : 'hidden'; l.disabled = rv === 0 || (rv < 0 && LOG.length < 2); r.disabled = rv < 0;
}
let rvL = null, rvZ = null, rvT = 0;
function rvPic(now) { // 版42（持ち主「会話を戻したり進めたりするときにコンテもその会話のコンテに戻るように」）：読み返し中は、その セリフの 時の コマの 絵を かく。コマも 答えも セーブも 動かさない
  const L = rv >= 0 && LOG[rv]; if (!L || !L.S || !L.S.sc || !VIEW[L.S.sc.v]) { rvL = null; return false; }
  if (L !== rvL) { rvL = L; rvZ = Object.assign({}, L.zs); rvT = now; }
  const s0 = S, z0 = Z; S = L.S; Z = rvZ;
  try { VIEW[S.sc.v](S.sc, Z, (now - rvT) / 1000); return true; } catch (e) { tg.clearRect(0, 0, W, H); return false; } finally { S = s0; Z = z0; }
}
function rvBack() { if (rv >= 0) return rvGo(-1); if (LOG.length < 2) return; rv = LOG.length - 2; document.body.classList.add('rvw'); rvDraw(); speak(LOG[rv].h, LOG[rv].w); } // ◀：読み返しを 始める／もっと 前へ
if (PLAY) {
  const o = document.createElement('div'); o.id = 'rvo'; $('dlg').append(o);
  // 版40（持ち主の 指示）：わくの［◀ 前の 話］は 目立つので やめ、上の 列（⚙・声・音 の 横）に 小さい ◀ ▶ だけ。◀＝前の 話、▶＝次の 話（今の 話まで）
  const l = btn('◀', e => { e.stopPropagation(); rvBack(); }, 'nx'), r = btn('▶', e => { e.stopPropagation(); if (rv >= 0) rvGo(1); }, 'nx');
  l.id = 'rvl'; r.id = 'rvr'; l.setAttribute('aria-label', '前の 話を 読み返す'); r.setAttribute('aria-label', '次の 話へ'); $('gear').before(l, r);
}
// ---- 指で 引っぱる（Z.drag＝{ move(x, y), up(x, y) }。絵の 中の 位置で 呼ぶ）。引っぱった 後の「おした」は 数えない
const cvXY = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H]; };
let drg = null;
$('stage').onpointerdown = e => { if (!Z.drag) return; drg = { d: Z.drag, x: e.clientX, y: e.clientY, on: 0 }; $('stage').setPointerCapture(e.pointerId); };
$('stage').onpointermove = e => { if (!drg) return; if (!drg.on && Math.hypot(e.clientX - drg.x, e.clientY - drg.y) > 6) drg.on = 1; if (drg.on && drg.d.move) drg.d.move(...cvXY(e)); };
$('stage').onpointerup = $('stage').onpointercancel = e => { if (!drg) return; const d = drg; drg = null; if (d.on) { Z.nodrag = performance.now(); if (d.d.up && d.d === Z.drag) d.d.up(...cvXY(e)); } };
$('stage').onclick = e => {
  if (Z.nodrag && performance.now() - Z.nodrag < 400) return; // 引っぱり 終わりの「おした」
  if (Z.tt) return Z.tt(...cvXY(e)); // 版39：始まりの 画面の 2人を おした
  if (Z.oz) { // ほうこく：右手の 先の 物の 絵を おした
    const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * W, y = (e.clientY - r.top) / r.height * H, i = Math.floor((x - 4) / 58) + (y > 104 ? 4 : 0);
    if (y > 28 && y < 184 && x > 4 && x < 236) Z.oz(Math.min(7, i)); return;
  }
  if (!Z.want && Z.zones && /^(road|rq|quiz)$/.test(S.act)) { // 絵の中の答えをおした：同じならびのボタンをおしたのと同じ。答えでない所は何も起きない
    const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * W, y = (e.clientY - r.top) / r.height * H;
    const b = $('ctl').querySelectorAll('button')[Z.zones.findIndex(q => Math.hypot(x - q[0], y - q[1]) <= q[2])];
    if (b && !b.disabled && $('ctl').style.visibility !== 'hidden') b.click(); return;
  }
  if (!Z.want) return tap();
  const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * W, y = (e.clientY - r.top) / r.height * H;
  const near = q => q && Math.hypot(x - q[0], y - q[1]) <= q[2] + 10;
  if (near(Z.alt)) { se('bad'); return go(idx(S.alt)); }                                  // 別の当たり（まちがいの見本）
  if (!near(Z.hit)) { if (S.quiet) { Z.miss = performance.now(); se('bad'); } return; }   // quiet＝当たりの場所を光らせない（さがさせる）
  if (S.taps && (Z.cnt = (Z.cnt || 0) + 1) < S.taps) return se(S.hs || 'ok');             // 2か所を順におす
  gotIt();
};
function gotIt() { // 絵の 中の 当たりを おした（指で 引っぱって とどいた 時も ここ）。ta＝できた 後に 言う セリフ
  if (Z.got != null) return; Z.want = 0; Z.got = (performance.now() - t0) / 1000; se(S.hs || 'ok');
  if (S.ta) return later(taSay, 600);
  if (S.after === 0) next(); else later(S.then === 'next' ? next : () => { tapFn = next; $('say').className = 'tap'; }, S.after || 1500); // then:'next'＝セリフの無いコマは、少し見せてから自動で次へ
}
function taSay() { $('ctl').innerHTML = ''; Z.show(S.who, S.ta); speak(S.ta, S.who); $('say').className = 'tap'; tapFn = next; } // できた 後の セリフ。おすと 次へ
$('pv').onclick = () => { se('nx'); go(idx(Math.max(0, ST[cur].n - 1))); };
$('nx').onclick = () => { se('nx'); go(idx(Math.min(ST[ST.length - 1].n, ST[cur].n + 1))); };
$('vo').onclick = () => { se('nx'); voiceOn = !voiceOn; if (voiceOn && !SV.vol.v) { SV.vol.v = 5; save(); } $('vo').textContent = voiceOn ? '声：あり' : '声：なし'; if (!voiceOn) speak(''); }; // 設定で 無音に した 声は、ここで あり に すると もどる
$('so').onclick = () => { soundOn = !soundOn; $('so').textContent = soundOn ? '音：あり' : '音：なし'; if (out) out.gain.value = soundOn ? 1 : 0; se('nx'); };

// ---- 見せ方ごとの絵
const REPV = {}; // 外で ためそうの ほうこくの 絵（クエストごとの ファイルが 足す。北の ずれ＝dec）
const RV = {}; // 鳥瞰図の右がわを、コンパスのアップ以外にする絵（クエストごとのファイルが足す）
const VIEW = {
  title(sc, Z, t) {
    if (MENU[Z.mn]) return MENU[Z.mn].pic(Z, t);
    g.fillStyle = '#C0DD97'; g.fillRect(0, 0, W, H); trees(CX, 150, [0], 6, 120); mist(0, 0, W, H, .5, t);
    const now = performance.now(), jt = Z.jt || [0, 0]; [[MEF, 78], [HANF, 126]].forEach(([F, x], k) => { // おされたら はねて、目を 細めて 笑う（版39）
      const u = (now - jt[k]) / 450, y = 112 - (u < 1 ? Math.sin(u * Math.PI) * 12 : 0); spr(F, x, y, 3);
      if (u < 1.6) { [3, 8].forEach(i => { g.fillStyle = PAL.f; g.fillRect(x + i * 3, y + 18, 3, 3); g.fillStyle = PAL.D; g.fillRect(x + i * 3 - 1, y + 19, 5, 1); }); lab(Z.tc && Z.tc[k] % 2 === 0 ? '♪' : '！', k ? x + 44 : x - 8, y + 10, { z: 14, c: '#fcfcfc', bg: '#10141c' }); } });
    if (Z.ul && now - Z.ul < 2600) lab('クエスト・話・ゲームが 全部 ひらいた！', CX, 100, { z: 10, c: '#10141c', bg: '#F8C830' });
    lab('コンパスクエスト', CX, 52, { z: 22, c: '#fcfcfc', bg: '#10141c' }); lab(PLAY ? (Z.mn === 'set' ? '設定' : Z.mn === 'done' ? 'クリアした クエスト' : Z.mn === 'scene' ? qName(Z.mq) + '　どこから 始める？' : QUESTS.every((q, i) => SV.done[i]) ? '第1章 クリア！　また 遊べるよ' : '第1章　きりの 森の しるべ石') : '動くコンテ　見たい クエストを えらぼう', CX, 82, { z: 10, c: '#fcfcfc', bg: '#10141c' }); if (!PLAY) lab('効果音：OtoLogic（CC BY 4.0）', CX, 190, { z: 8, c: '#fcfcfc', bg: '#10141c' }); // 遊ぶ版は エンドロールだけ（版39）
    if (cnt(SV.done)) lab('●クリア　◆外で やった　予想の 星 ' + cnt(SV.star) + '　見やぶり ' + cnt(SV.are) + '／' + areN(), CX, 172, { z: 8, c: '#F8C830', bg: '#10141c' });
  },
  roll(sc, Z, t) { // 版39：エンドロール。下から 字が 上がって、最後に「おわり」
    g.fillStyle = '#10141c'; g.fillRect(0, 0, W, H); for (let i = 0; i < 40; i++) { g.fillStyle = '#fcfcfc'; g.globalAlpha = .3 + .5 * Math.abs(Math.sin(t * .7 + i)); g.fillRect(hsh(i, 5) * W | 0, hsh(i, 6) * H | 0, 1, 1); } g.globalAlpha = 1;
    const L = ROLL_T(), y0 = 210 - t * 20; L.forEach(([s, c, z], i) => { const y = y0 + i * 22; if (y > -10 && y < 212) lab(s, CX, y, { z: z || 11, c: c || '#fcfcfc' }); });
    if (y0 + L.length * 22 < 40) { const a = sm((40 - y0 - L.length * 22) / 30); if (a > .5) lab('おわり', CX, 100, { z: 22, c: '#F8C830' }); }
  },
  name(sc, Z, t) {
    g.fillStyle = '#C0DD97'; g.fillRect(0, 0, W, H); trees(CX, CY, [0, 180], 7, 125); disc(CX, 112, 46, '#FAEEDA'); spr(MEF, CX - 36, 62, 6);
    if (t % 3.2 < .14) [18, 48].forEach(x => { g.fillStyle = PAL.f; g.fillRect(CX - 36 + x, 98, 6, 6); g.fillStyle = PAL.D; g.fillRect(CX - 36 + x, 102, 6, 2); }); // まばたき
    mist(0, 0, W, H, .45, t);
  },
  // 森ぜんたい。8つの石は広場から見た8つの方位（北＝左、東＝上、南＝右、西＝下）
  forest(sc, Z, t) {
    const k = sc.k, st = i => [CX + vx(270 + i * 45) * 94, CY + vy(270 + i * 45) * 72], n = st(0);
    g.fillStyle = '#27500A'; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 70; i++) disc(hsh(i, 1) * W, hsh(i, 2) * H, 5, i % 3 ? '#3B6D11' : '#2f5c0c');
    if (k === 'fade') { g.strokeStyle = '#F8C830'; g.lineWidth = 2; for (let j = 0; j < 16; j++) { if (t > 1.5 + j * .28) continue; const a = st(j >> 1), b = j % 2 ? st((j >> 1) + 1) : [CX, CY]; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); } } // 光の線が1本ずつ消える
    disc(CX, CY, 11, '#C0DD97');
    const dark = { s: '#16300a', h: '#1d3d0c', S: '#16300a', r: '#16300a' };
    for (let i = 0; i < 8; i++) { const p = st(i); spr(STONE, p[0] - 5, p[1] - 6, 1, k === 'fade' ? { r: '#F8C830' } : dark); }
    veil(k === 'fade' ? .1 + .5 * sm((t - 1.5) / 4.5) : k === 'call' ? .6 : .28); mist(0, 0, W, H, .5, t);
    if (k === 'one' || k === 'next') { glow(n[0], n[1], 3.5 + Math.sin(t * 4) * .6, '#F8C830', 1); spr(STONE, n[0] - 5, n[1] - 6, 1, { r: '#E24B4A' }); }
    if (k === 'four') [0, 2, 4, 6].forEach(i => { const p = st(i); glow(p[0], p[1], 3.5 + Math.sin(t * 4 + i) * .6, '#F8C830', 1); spr(STONE, p[0] - 5, p[1] - 6, 1, { r: i ? '#F8C830' : '#E24B4A' }); });
    if (k === 'next') [2, 4, 6].forEach((i, j) => dots(CX, CY, 270 + i * 45, sm((t - .4 - j * .5) / 1) * ((i === 4 ? 94 : 72) - 9), '#fcfcfc'));
  },
  // 見下ろしのマップ
  map(sc, Z, t) {
    const P = PL[sc.p], k = sc.k, now = performance.now(); let fog = 0, ma = .55, hx, hy, bx, by, lit = 0;
    g.fillStyle = '#C0DD97'; g.fillRect(0, 0, W, H); roads(CX, CY, P.roads, 150, 18); if (sc.p === 'A') disc(CX, CY, 30, '#FAEEDA'); trees(CX, CY, P.roads, P.seed, 128);
    if (sc.p === 'A') {
      stone(CX, CY - 2, 0, t); hx = 98; hy = 132; bx = 142; by = 132; let walk = 0, hid = 0;
      if (k === 'ask' || k === 'lost') {
        (k === 'ask' ? Z.fp || [] : pick.fp || [0, 90]).forEach(fpr);
        if (Z.walk) { // 歩く → きりで足が止まる → 広場の石にもどる
          const u = (now - Z.walk.t) / 1000, a = Z.walk.a, q = sm(u / 1.3); walk = 1;
          if (u < 1.7) { hx = mix(98, CX + vx(a) * 84, q); hy = mix(132, CY + vy(a) * 70 + 10, q); }
          fog = u < 1.5 ? sm((u - .5) / .8) : 1 - sm((u - 1.7) / .7);
          if (u > 2.4) { Z.fp = (Z.fp || []).concat(a); pick.fp = Z.fp; Z.walk = null; if (Z.fp.length >= 2) later(next, 500); }
        }
        who('me', hx, hy, 0, t, walk); if (!walk) lab('？', hx + 1, hy - 30, { z: 12, c: '#fcfcfc', bg: '#378ADD' });
      }
      if (k === 'come') { // 班長が歩いて来る
        bx = mix(236, 140, sm(t / 1.6)); by = mix(102, 132, sm((t - .6) / 1)); who('me', hx, hy, 0, t); who('han', bx, by, 0, t, t < 1.6);
        if (t > 1.6) { lab('！', bx, by - 31, { z: 12, c: '#fcfcfc', bg: '#E24B4A' }); Z.hit = [bx, by - 10, 14]; }
      }
      if (k === 'meet') { if (sc.atN) { hx = CX + vx(P.N) * 84; hy = CY + vy(P.N) * 70 + 10; stone(CX + vx(P.N) * 106, CY + vy(P.N) * 70 + 8, 1, t); } who('me', hx, hy, 0, t); who('han', bx, by, 0, t); } // atN＝きみは 北の 石に 着いて いる
      if (k === 'self') { // 自分で道をえらぶ。sc.d の道なら進める。ほかは きりでもどる（sc.d が無ければ、どの道でも もどる）
        let walk = 0;
        if (Z.walk) {
          const u = (now - Z.walk.t) / 1000, a = Z.walk.a, q = sm(u / 1.3), good = a === sc.d || sc.nok && a === P.N; walk = 1;
          if (good || u < 1.7) { hx = mix(98, CX + vx(a) * 84, q); hy = mix(132, CY + vy(a) * 70 + 10, q); }
          if (good) { if (u > 1.4 && !Z.fin) { Z.fin = 1; next(); } }
          else { fog = u < 1.5 ? sm((u - .5) / .8) : 1 - sm((u - 1.7) / .7); if (u > 2.4) { Z.walk = null; walk = 0; if (!Z.fin) { Z.fin = 1; S.miss ? go(idx(S.miss)) : next(); } } }
        }
        who('me', hx, hy, walk && vy(Z.walk.a) < 0, t, walk); who('han', bx, by, 0, t);
      }
      if (k === 'lead') { // 班長が sc.d の道へ先に歩き、きみが後ろをついていく
        const a = sc.d, v = Z.go ? (now - Z.go) / 1000 : 0, u = sm(t / 1.2), up = vy(a) < 0;
        dots(CX, CY + 4, a, sm(t / 1) * 104, '#EF9F27');
        bx = mix(142, CX + vx(a) * 30, u) + vx(a) * v * 46; by = mix(132, CY + 10 + vy(a) * 26, u) + vy(a) * v * 46;
        if (v) { const q = sm(v / .6), w = Math.max(0, v - .6) * 46; hx = mix(98, CX + vx(a) * 6, q) + vx(a) * w; hy = mix(132, CY + 10 + vy(a) * 6, q) + vy(a) * w; }
        who('me', hx, hy, up && v, t, v); who('han', bx, by, up, t, t < 1.2 || v);
        if (v > 1.7 && !Z.fin) { Z.fin = 1; next(); }
      }
      if (k === 'north') { // 赤いはりの指す方へ。班長が先に歩き、きみが後ろをついていく
        dots(CX, CY + 4, 270, sm(t / 1) * 104);
        const u = t < .8 ? sm(t / .8) : 1, w = sm((t - .8) / .9), v = Z.go ? (now - Z.go) / 1000 : 0;
        bx = mix(mix(142, 100, u), 62, w) - v * 46; by = mix(132, 106, u);
        if (v) { const q = sm(v / .6); hx = mix(98, 100, q) - Math.max(0, v - .6) * 46; hy = mix(132, 106, q); }
        who('me', hx, hy, 0, t, v); who('han', bx, by, 0, t, t < 1.7 || v);
        if (v > 1.7 && !Z.fin) { Z.fin = 1; next(); }
      }
    }
    if (sc.p === 'C') { who('me', CX - 16, CY - 2, 0, t); who('han', CX + 5, CY + 16, 0, t); fog = 1 - sm(t / .8); }
    if (sc.p === 'S') { // 北の石の前（北＝下）
      lit = k === 'lit' || Z.got != null; hx = 100; hy = 144; bx = 142; by = 144;
      if (k === 'arrive') { const v = Z.go ? sm((now - Z.go) / 1300) : 0; hx = mix(116, 100, v); hy = mix(62, 144, v); bx = mix(124, 142, v); by = mix(94, 144, v); fog = 1 - sm(t / .8); if (v >= 1 && !Z.fin) { Z.fin = 1; later(next, 300); } }
      stone(CX, 170, lit, t, sc.lc);
      if (k === 'arrive') disc(CX, 160, 26, 'rgba(255,255,255,' + (1 - sm((t - .8) / 1.6)) * .9 + ')'); // きりの中から石が見えてくる
      who('me', hx, hy, 0, t, k === 'arrive' && Z.go); who('han', bx, by, 0, t, k === 'arrive' && Z.go);
      if (k === 'touch' && Z.got == null) Z.hit = [CX, 158, 14];
      ma = k === 'lit' ? .15 : Z.got != null ? .55 - .4 * sm((t - Z.got) / 2) : .55; // ともすと きりが少し晴れる
    }
    mist(0, 0, W, H, ma, t); veil(fog);
    if (k === 'north') { const L = sm(t / 1); if (L >= 1) { glow(10, CY + 4, 5, '#E24B4A', 1); lab('北', 12, CY - 12, { c: '#fcfcfc', bg: '#E24B4A', z: 11 }); } }
    if (k === 'fork') {
      const e = edge(CX, CY, 112, 92, P.N); glow(e[0], e[1], 5, '#E24B4A', 1 - sm(t / 1.5)); // 着くと、光は きりに消える
      Object.entries(P.tags).forEach(q => lab(q[1], CX + vx(+q[0]) * 70, CY + vy(+q[0]) * 64, { bg: '#fcfcfc', z: 12 }));
      Z.zones = Object.entries(P.tags).sort((a, b) => a[1] < b[1] ? -1 : 1).map(q => [CX + vx(+q[0]) * 62, CY + vy(+q[0]) * 58, 24]);
    }
  },
  // 鳥瞰図＋コンパスのアップ。足せるもの：face＝班長が北を向く（1＝今向く、2＝もう向いている）、hf＝北からの向きを時間で決める、arm＝のばす手（R・L・B）、
  // dirs＝方位の字（北からの角度→字。時間の関数でもよい）、gd＝字は おした後に出す、side＝きみが ななめ後ろに立つ（-1 で反対がわ）、hlo＝光らせる道（北からの角度）、axis＝北と反対を結ぶ線、cw＝回る向きの矢印、ring＝4つをかこむ輪、solo＝きみ1人、rv＝右の絵をかえる
  bird(sc, Z, t) {
    const P = PL[sc.p], k = sc.k, bx = 61, by = 88, cx = 181, cy = 88, N = P.N, z = sc.zoom ? sm(t / .7) : 1, R = 42 * z, tn = (N - P.h + 540) % 360 - 180; // tn＝北を向くまでに回る角度（近い方へ）
    g.fillStyle = '#243042'; g.fillRect(0, 0, W, H);
    g.save(); g.beginPath(); g.rect(0, 0, 122, 176); g.clip();
    g.fillStyle = '#C0DD97'; g.fillRect(0, 0, 122, 176); roads(bx, by, P.roads, 120, 16); if (sc.p === 'A') disc(bx, by, 40, '#FAEEDA');
    const hr = sc.hlo != null ? N + sc.hlo : sc.hl ? N : null;
    if (hr != null) { g.strokeStyle = 'rgba(248,200,48,' + (.6 + .3 * Math.sin(t * 6)) + ')'; g.lineWidth = 12; g.beginPath(); g.moveTo(bx, by); g.lineTo(bx + vx(hr) * 120, by + vy(hr) * 120); g.stroke(); } // 正解の道が光る
    trees(bx, by, P.roads, P.seed + 10, 80, 46);
    if (sc.axis) { g.strokeStyle = '#EF9F27'; g.lineWidth = 3; g.beginPath(); g.moveTo(bx - vx(N) * 90, by - vy(N) * 90); g.lineTo(bx + vx(N) * 90, by + vy(N) * 90); g.stroke(); } // 北と反対を結ぶ線
    const h = Z.h != null ? Z.h : sc.auto ? P.h + sm((t - .6) / 6) * 360 : sc.hf ? N + sc.hf(t) : sc.face === 1 ? P.h + tn * sm((t - .3) / 1.2) : sc.face ? N : P.h;
    const HR = 16, cd = sc.solo ? 0 : HR + 11, mx = bx + vx(h) * cd, my = by + vy(h) * cd; // 班長は大きく。コンパスは両手で むねの前に持つ
    const al = !sc.arm ? 0 : sc.face === 1 ? sm((t - 1.5) / .5) : sc.armin ? sm(t / .6) : 1, hl = sc.arm === 'B' ? [HR * .55, HR * 1.25] : [(sc.arm === 'L' ? -1 : 1) * (HR * 1.25 + 14), HR * .1]; // のばした手の場所（体から見て右・後ろ）
    const hp = [bx + vx(h + 90) * hl[0] + vx(h + 180) * hl[1], by + vy(h + 90) * hl[0] + vy(h + 180) * hl[1]], bk = sc.side ? 50 : sc.p === 'A' ? 56 : 44;
    const ma = P.h + 180 + (sc.side ? 45 * sc.side : 0), px = bx + vx(ma) * bk, py = by + vy(ma) * bk; // きみの立つ所。side＝ななめ後ろ（方位の字が きみに重ならないように）
    if (sc.solo) topv(bx, by, P.h, 13, 'me');
    else {
      if (sc.face === 1 && t < 2.4) { g.globalAlpha = .3 * (1 - sm((t - 1.6) / .8)); topv(bx, by, P.h, HR, 'han', cd); g.globalAlpha = 1; } // 向く前の姿が うすく残り、向き終わると消える
      topv(px, py, P.h, 11, 'me'); topv(bx, by, h, HR, 'han', cd, sc.arm, al); // きみは、回るコンパスに当たらない所まで下がって見ている
      if (sc.p === 'A' && Z.h == null && !sc.auto && !sc.face && !sc.hf) { lab('アカネ', sc.side ? 102 : 20, by + 6, { bg: '#fcfcfc', z: 9 }); lab('きみ', sc.side ? px + 4 : 93, sc.side ? py + 18 : by + bk + 2, { bg: '#fcfcfc', z: 9 }); } // 広場で止まっている間は名前の札（上から見た絵が だれか分かるように）
      comp(mx, my, 9, h, N, 0);                                                                  // 手のコンパス（アップと同じ形）
      if (sc.armg && al >= 1 && !Z.want) { g.strokeStyle = '#F8C830'; g.lineWidth = 2; g.beginPath(); g.arc(hp[0], hp[1], 7 + Math.sin(t * 6), 0, 7); g.stroke(); } // 見てほしい手（おす所が右の絵にある間は、右だけ光らせる）
    }
    const dirs = typeof sc.dirs === 'function' ? sc.dirs(t) : sc.dirs || {}, shown = o => (+o === 0 || !(sc.gd && Z.got == null)) && t >= (sc.face === 1 ? 1.7 : 0), cl = (v, a, b) => Math.max(a, Math.min(b, v));
    Object.keys(dirs).filter(shown).forEach(o => { const a = N + +o; dots(bx + vx(a) * 38, by + vy(a) * 38, a, sc.tags ? 90 : 14, +o ? '#EF9F27' : '#E24B4A'); }); // 方位の線（北は赤、ほかは だいだい）
    if (sc.cw) carrow(bx, by, 47, N + 15, N + 15 + 250 * sm(t / 2.2)); // 北から西まで
    if (sc.ring) { g.strokeStyle = '#F8C830'; g.lineWidth = 2; g.beginPath(); g.arc(bx, by, 55, 0, 7 * sm(t / 1)); g.stroke(); }
    const dx = vx(N), dy = vy(N), far = Math.min(dx > .01 ? (114 - mx) / dx : dx < -.01 ? (8 - mx) / dx : 1e9, dy > .01 ? (168 - my) / dy : dy < -.01 ? (8 - my) / dy : 1e9); // はりの先の線が、絵のふちに当たるまでの長さ
    const L = sc.dot ? sm((t - .7) / 1.4) * far : 0, e = [mx + dx * far, my + dy * far], e0 = edge(bx, by, 53, 80, N); if (L > 11) dots(mx + dx * 11, my + dy * 11, N, L - 11);
    mist(0, 0, 122, 176, .5, t);
    if (L > far - 6) glow(e[0], e[1], 5, '#E24B4A', 1);
    if (sc.light) glow(e0[0], e0[1], 5, '#E24B4A', 1 - sm((t - 1.2) / 2));
    g.restore();
    if (L > far - 6) lab('北', Math.max(11, Math.min(111, e[0])), Math.max(10, e[1] - 13), { c: '#fcfcfc', bg: '#E24B4A', z: 11 });
    if (!sc.tags) Object.keys(dirs).filter(shown).forEach(o => { const a = N + +o; lab(dirs[o], cl(bx + vx(a) * 62, 12, 110), cl(by + vy(a) * 62, 10, 166), +o ? { bg: '#F8C830', z: 11 } : { c: '#fcfcfc', bg: '#E24B4A', z: 11 }); });
    if (sc.ring && t > 1) lab('方位', bx + 36, by - 46, { bg: '#fcfcfc', z: 12 });
    if (sc.tags) Object.entries(P.tags).forEach(q => { const nm = dirs[((+q[0] - N) % 360 + 360) % 360], on = nm && shown(1); lab(q[1] + (on ? '＝' + nm : ''), cl(bx + vx(+q[0]) * 52, on ? 23 : 9, on ? 99 : 113), by + vy(+q[0]) * 52, { bg: on ? '#F8C830' : '#fcfcfc', z: 12 }); }); // 道の札。分かった方位は札に書き足す
    if (sc.tags) Z.zones = Object.entries(P.tags).sort((a, b) => a[1] < b[1] ? -1 : 1).map(q => [bx + vx(+q[0]) * 46, by + vy(+q[0]) * 46, 20]); // 道と札をおしても えらべる
    if (sc.rv) { RV[sc.rv](sc, Z, t, { dirs, shown, al }); lab('上から 見た 森', 61, 188, { c: '#fcfcfc', z: 9 }); return; }
    if (sc.zoom) { g.strokeStyle = 'rgba(252,252,252,.7)'; g.lineWidth = 1; [-1, 1].forEach(s => { g.beginPath(); g.moveTo(mx, my); g.lineTo(cx, cy + s * R); g.stroke(); }); } // 手元からアップへ
    let w = sc.zoom || sc.wob ? Math.sin(t * 9) * Math.exp(-t * 1.6) * .9 : 0, named = sc.ndl;
    if (k === 'name') { if (Z.got == null) { w = Math.sin(t * 4) * .1; Z.hit = [cx, cy, 38]; } else { const u = t - Z.got; w = Math.sin(u * 9) * Math.exp(-u * 2) * .8; named = 1; } }
    if (sc.gold) { g.strokeStyle = '#F8C830'; g.lineWidth = 3; g.beginPath(); g.arc(cx, cy, R + 5 + Math.sin(t * 6), 0, 7); g.stroke(); }
    comp(cx, cy, R, sc.solo ? P.h : h, N, w, { glow: named && (sc.ndl || t - Z.got < 1.6) });
    if (k === 'q') lab('？', cx + vx(N) * (R + 12), cy + vy(N) * (R + 12), { z: 14, c: '#fcfcfc', bg: '#378ADD' }); // 「二つの 北」のたね
    if (sc.line) { g.strokeStyle = '#E24B4A'; g.lineWidth = 2; g.beginPath(); g.moveTo(cx + vx(N) * R * .8, cy + vy(N) * R * .8); g.lineTo(cx + vx(N) * (R + 14), cy + vy(N) * (R + 14)); g.stroke(); } // 動かない赤い線
    if (sc.dot) dots(cx + vx(N) * R * .8, cy + vy(N) * R * .8, N, sm(t / .6) * (R * .2 + 15));
    if (named) { const u = vx(N) > 0 ? 1 : -1; lab('赤いはり', cx + vx(N) * R * .45 + vy(N) * u * 22, cy + vy(N) * R * .45 - vx(N) * u * 22, { c: '#E24B4A', bg: '#fcfcfc', z: 10 }); } // はりの横（上がわ）に名前
    lab('上から 見た 森', 61, 188, { c: '#fcfcfc', z: 9 }); lab('コンパスの アップ', cx, 188, { c: '#fcfcfc', z: 9 });
  },
  // 歩く・場所が変わる時。道は本当に曲がっていて、画面ごと回る。ふちの赤い光＝北の石
  walk(sc, Z, t) {
    const T = sc.T || 0;
    if (sc.then && t > T + .3) { const u = t - T - .3; VIEW[sc.then.v](sc.then, Z, u); veil(1 - u / .7); return; }
    const rot = ta => (sc.N1 - sc.N0) * sm(ta / (T || 1));
    if (!Z.pts) { Z.pts = []; let x = 0, y = 0; for (let i = 0; i < (T + 123) * 20; i++) { const w = sc.d - rot(i * .05 - 3); Z.pts.push([x, y]); x += vx(w) * 1.9; y += vy(w) * 1.9; } } // 道の形（1秒に38歩ぶん）
    const p = Z.pts, r = rot(t), i0 = Math.max(0, Math.min(p.length - 2, Math.floor((t + 3) * 20))), f = (t + 3) * 20 - i0, px = mix(p[i0][0], p[i0 + 1][0], f), py = mix(p[i0][1], p[i0 + 1][1], f);
    g.fillStyle = '#C0DD97'; g.fillRect(0, 0, W, H);
    g.save(); g.translate(CX, CY + 8); g.rotate(rad(r)); g.translate(-px, -py);
    g.strokeStyle = '#FAEEDA'; g.lineWidth = 18; g.lineCap = g.lineJoin = 'round'; g.beginPath(); for (let i = Math.max(0, i0 - 110); i < Math.min(p.length, i0 + 110); i += 2) g.lineTo(p[i][0], p[i][1]); g.stroke();
    const c = 34;
    for (let i = Math.floor((px - 175) / c); i <= (px + 175) / c; i++) for (let j = Math.floor((py - 175) / c); j <= (py + 175) / c; j++) {
      const x = i * c + hsh(i, j) * 18, y = j * c + hsh(j, i + 9) * 18; let near = 0;
      for (let q = Math.max(0, i0 - 90); q < Math.min(p.length, i0 + 90) && !near; q += 3) near = (x - p[q][0]) ** 2 + (y - p[q][1]) ** 2 < 324;
      if (!near) tree(x, y);
    }
    g.restore();
    const ax = vx(sc.d), ay = vy(sc.d), me = () => who('me', CX - ax * 14, CY + 8 - ay * 14 + 11, ay < 0, t, 1), han = () => who('han', CX + ax * 12, CY + 8 + ay * 12 + 11, ay < 0, t, 1);
    if (ay < 0) { han(); me(); } else { me(); han(); } // 班長が前、きみが後ろ
    mist(0, 0, W, H, .55, t);
    if (T) { const e = edge(CX, CY, 112, 92, sc.N0 + r); glow(e[0], e[1], 5, '#E24B4A', sm(t / .6)); }
    if (sc.inset) { disc(206, 36, 28, 'rgba(36,48,66,.9)'); comp(206, 36, 20, sc.d, sc.N0 + r, 0, { noStr: 1 }); }
    veil(Math.max(1 - t / .5, T ? sm((t - T + .4) / .6) : 0));
  },
  // おさらいの3択の絵
  quiz(sc, Z, t) {
    g.fillStyle = '#243042'; g.fillRect(0, 0, W, H);
    [44, 120, 196].forEach((x, k) => {
      g.fillStyle = '#C0DD97'; rr(g, x - 33, 46, 66, 104, 6); g.fill(); lab('アイウ'[k], x, 32, { bg: '#fcfcfc', z: 12 });
      if (k === 0) { glow(x, 98, 12, '#E24B4A', 1); lab('北', x, 98, { c: '#fcfcfc', z: 14 }); }
      if (k === 1) { g.strokeStyle = '#FAEEDA'; g.lineWidth = 12; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - 14, 128); g.lineTo(x + 20, 70); g.stroke(); spr(MEF, x - 24, 104, 2); g.fillStyle = '#EF9F27'; g.beginPath(); g.moveTo(x + 24, 60); g.lineTo(x + 26, 78); g.lineTo(x + 10, 68); g.fill(); g.strokeStyle = '#EF9F27'; g.lineWidth = 4; g.beginPath(); g.moveTo(x + 4, 96); g.lineTo(x + 17, 73); g.stroke(); }
      if (k === 2) { g.fillStyle = '#412402'; rr(g, x - 16, 66, 32, 62, 5); g.fill(); g.fillStyle = '#F1EFE8'; g.fillRect(x - 13, 71, 26, 50); g.fillStyle = '#EF9F27'; g.beginPath(); g.moveTo(x, 76); g.lineTo(x + 9, 92); g.lineTo(x - 9, 92); g.fill(); g.fillRect(x - 2, 92, 4, 22); }
      if (Z.ans === k) lab(k === S.ok ? '○' : '×', x, 98, { z: 56, c: k === S.ok ? '#E24B4A' : '#378ADD' });
    });
    Z.zones = [44, 120, 196].map(x => [x, 98, 36]);
  },
  // 3つの場所の図をならべ、回して重ねる（北は同じ1つ）
  three(sc, Z, t) {
    g.fillStyle = '#243042'; g.fillRect(0, 0, W, H); const k2 = sm((t - 1.6) / 2.2), k3 = sm((t - 4.2) / 1.5);
    ['A', 'B', 'C'].forEach((p, i) => {
      const P = PL[p], x = mix([44, 120, 196][i], CX, k3), y = 96, rot = (270 - P.N) * k2, a = P.N + rot;
      g.save(); g.globalAlpha = i && k3 > 0 ? 1 - k3 * .6 : 1; g.translate(x, y); g.rotate(rad(rot)); disc(0, 0, 31, '#C0DD97'); g.beginPath(); g.arc(0, 0, 31, 0, 7); g.clip(); roads(0, 0, P.roads, 34, 7); g.restore();
      glow(x + vx(a) * 31, y + vy(a) * 31, 4.5, '#E24B4A', 1);
    });
    if (k3 >= 1) lab('北', CX - 50, 96, { c: '#fcfcfc', bg: '#E24B4A', z: 12 });
  },
  // 質問の答えの絵
  pic(sc, Z, t) {
    if (sc.k === 0) { // はりは じしゃく。地球の北に引かれる（地球の北も上にはかかない）
      g.fillStyle = '#10141c'; g.fillRect(0, 0, W, H); disc(104, 96, 48, '#378ADD'); [[90, 80, 16], [122, 104, 13], [96, 122, 9], [126, 70, 8]].forEach(q => disc(q[0], q[1], q[2], '#639922'));
      const px = 104 + vx(315) * 48, py = 96 + vy(315) * 48, cx = 198, cy = 154, a = Math.atan2(px - cx, -(py - cy)) * 180 / Math.PI;
      glow(px, py, 6, '#E24B4A', 1); lab('北', px - 13, py - 11, { c: '#fcfcfc', bg: '#E24B4A', z: 11 });
      comp(cx, cy, 20, 20, a, Math.sin(t * 9) * Math.exp(-t * 1.5) * .6, { noStr: 1 }); dots(cx + vx(a) * 22, cy + vy(a) * 22, a, sm((t - 1) / 1.5) * (Math.hypot(px - cx, py - cy) - 30));
    }
    if (sc.k === 1) { g.fillStyle = '#C0DD97'; g.fillRect(0, 0, W, H); trees(CX, CY, [0, 180], 5, 125); glow(CX, 92, 27 + Math.sin(t * 3) * 2, '#F8C830', .5); spr(STONE, CX - 25, 64, 5, { r: '#E24B4A' }); mist(0, 0, W, H, .62 - .5 * sm(t / 3), t); veil(.5 - sm(t / 3)); } // ともすと きりが晴れる
    if (sc.k === 3) { g.fillStyle = '#10141c'; g.fillRect(0, 0, W, H); comp(CX, 100, 58, 0, 300, Math.sin(t * 9) * Math.exp(-t * 1.5) * .3, { noStr: 1 }); // はいいろの はしは 南（北は 上に しない）
      const [two, t2] = line2(Z, t);
      if (two) { g.fillStyle = '#10141c'; g.fillRect(0, 0, W, H); g.fillStyle = '#854F0B'; rr(g, 50, 30, 140, 140, 4); g.fill(); g.fillStyle = '#BA7517'; rr(g, 56, 36, 128, 128, 3); g.fill(); g.strokeStyle = '#854F0B'; g.lineWidth = 2; g.beginPath(); g.arc(CX, 100, 34, 0, 7); g.stroke(); // 版38：2行め「昔は、南を 指す 方を 見て いた」＝昔の 中国の 方位の 道具（板の 上の さじ。持つ 所が 南を 指す）
        const a = 120 + 40 * Math.sin(t2 * 5) * Math.exp(-t2 * 1.6); g.save(); g.translate(CX, 100); g.rotate(rad(a)); g.fillStyle = '#5F5E5A'; g.beginPath(); g.ellipse(0, 10, 13, 18, 0, 0, 7); g.fill(); g.fillStyle = '#888780'; g.beginPath(); g.ellipse(-3, 6, 6, 9, 0, 0, 7); g.fill(); g.fillStyle = '#5F5E5A'; g.fillRect(-3, -38, 6, 34); g.restore();
        if (t2 > 1.2) { lab('南', CX + vx(120) * 70, 100 + vy(120) * 70, { bg: '#fcfcfc', z: 12 }); lab('昔の 中国の 方位の 道具', CX, 186, { c: '#fcfcfc', z: 9 }); } }
      else { lab('北', CX + vx(300) * 76, 100 + vy(300) * 76, { c: '#fcfcfc', bg: '#E24B4A', z: 12 }); if (t > 1) lab('南', CX + vx(120) * 76, 100 + vy(120) * 76, { bg: '#fcfcfc', z: 12 }); } }
    if (sc.k === 4) { g.fillStyle = '#243042'; g.fillRect(0, 0, W, H); g.fillStyle = '#E9D9B0'; rr(g, 40, 40, 160, 110, 6); g.fill(); g.fillStyle = '#B89C66'; g.fillRect(34, 36, 8, 118); g.fillRect(198, 36, 8, 118); // 昔の まき物と ？
      g.strokeStyle = '#8a7a58'; g.lineWidth = 1; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(170 - i * 22, 52); g.lineTo(170 - i * 22, 138); g.stroke(); }
      const [two] = line2(Z, t); lab('昔の 中国', CX, 172, { c: '#fcfcfc', z: 11 }); // 版38：1行めは まき物だけ。2行め「名前は 分かって いない」で ？と 字を 出す（前は 1行めで 答えを 先に 出して いた）
      if (two) { glow(CX, 95, 22, '#F8C830', .25 + .1 * Math.sin(t * 3)); lab('？', CX, 95, { c: '#412402', z: 40 }); lab('考えた 人は 分からない', CX, 188, { c: '#fcfcfc', z: 9 }); }
      else { g.fillStyle = '#6b5a3a'; for (let i = 0; i < 5; i++) for (let j = 0; j < 7; j++) if (hsh(i * 7 + j, 2) > .25) g.fillRect(156 - i * 22 + 4, 58 + j * 11, 6, 6); } }
    if (sc.k === 5) { g.fillStyle = '#C0DD97'; g.fillRect(0, 0, 120, H); g.fillStyle = '#10141c'; g.fillRect(120, 0, 120, H); // 昼の 太陽と 夜の 星
      glow(60, 70, 18 + Math.sin(t * 3), '#F8C830', 1); lab('太陽', 60, 104, { bg: '#fcfcfc', z: 11 }); for (let i = 0; i < 18; i++) { g.fillStyle = '#fcfcfc'; g.globalAlpha = .4 + .5 * Math.abs(Math.sin(t + i)); g.fillRect(124 + hsh(i, 3) * 112 | 0, hsh(i, 4) * 150 | 0, 1, 1); } g.globalAlpha = 1;
      star5(180, 64, 9, 1); lab('星', 180, 90, { bg: '#fcfcfc', z: 11 }); spr(MEF, 48, 150, 2); spr(MEF, 168, 150, 2); }
    if (sc.k === 2) { g.fillStyle = '#C0DD97'; g.fillRect(0, 0, W, H); trees(CX, CY, [0, 180], 8, 125); spr(HANF, 90, 84, 5); comp(CX, 56, 19, 0, 270, 0, { noStr: 1 }); spr(MEF, 44, 150 - Math.abs(Math.sin(t * 6)) * 8, 2); mist(0, 0, W, H, .5, t); } // 班長がコンパスを高く上げる
  },
  // 仙人の昔話の絵
  tale(sc, Z, t) {
    const DL = { bg: '#F8C830', z: 11 }, NL = { c: '#fcfcfc', bg: '#E24B4A', z: 11 }, WH = { c: '#fcfcfc', z: 9 };
    g.fillStyle = '#10141c'; g.fillRect(0, 0, W, H);
    // ---- 版41：仙人の 中国の 話（きりの 戦い → 南を 指す 車 → 鉄の 魚 → 指南 → 北の 字）。南＝右、北＝左（北を 上に しない）
    const [two, t2] = line2(Z, t);
    const mix2 = (a, b, k) => { const h = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), A = h(a), B = h(b); return 'rgb(' + A.map((v, i) => Math.round(mix(v, B[i], k))).join(',') + ')'; };
    const man = (x, y, c, o) => { o = o || {}; g.fillStyle = c; rr(g, x - 5, y - 16, 10, 16, 3); g.fill(); disc(x, y - 21, 5, o.face || '#E8B98A'); if (o.hat) { g.fillStyle = o.hat; g.fillRect(x - 6, y - 28, 12, 3); g.fillRect(x - 3, y - 31, 6, 3); }
      if (o.arm != null) { g.strokeStyle = c; g.lineWidth = 3; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y - 13); g.lineTo(x + vx(o.arm) * 11, y - 13 + vy(o.arm) * 11); g.stroke(); }
      if (o.q) lab('？', x + 8, y - 34, { z: 10, c: '#fcfcfc', bg: '#378ADD' }); };
    const car = (x, y, rot, arm, s) => { s = s || 1; g.save(); g.translate(x, y); g.scale(s, s); g.rotate(rad(rot)); g.fillStyle = '#854F0B'; g.fillRect(-16, -10, 32, 20); g.fillStyle = '#633806'; g.fillRect(-19, -13, 38, 4); g.fillRect(-19, 9, 38, 4);
      g.fillStyle = '#412402'; g.fillRect(-12, -17, 24, 4); g.fillRect(-12, 13, 24, 4); g.restore(); // 上から 見た 車（車輪が 2つ）
      g.save(); g.translate(x, y); g.scale(s, s); disc(0, 0, 6, '#F1EFE8'); g.strokeStyle = '#F1EFE8'; g.lineWidth = 3; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, 0); g.lineTo(vx(arm) * 15, vy(arm) * 15); g.stroke(); disc(vx(arm) * 15, vy(arm) * 15, 2.5, '#F8C830'); g.restore(); }; // 人形と のばした 手
    const sideCar = (x, y, arm, q) => { // 横から 見た 車と 人形
      g.fillStyle = '#854F0B'; g.fillRect(x - 30, y - 16, 60, 16); g.fillStyle = '#633806'; g.fillRect(x - 34, y - 20, 68, 5); [x - 18, x + 18].forEach(wx => { disc(wx, y + 4, 11, '#412402'); disc(wx, y + 4, 7, '#854F0B'); disc(wx, y + 4, 2, '#412402'); });
      man(x, y - 20, '#BA7517', { arm, face: '#F1EFE8' }); if (q) lab('？', x, y - 8, { z: 16, c: '#fcfcfc', bg: '#378ADD' }); };
    const fogv = a => { for (let i = 0; i < 14; i++) { g.globalAlpha = a * (.35 + .2 * Math.sin(t * .6 + i)); disc((hsh(i, 7) * 300 + t * 6 * (i % 3 + 1)) % 300 - 30, 30 + hsh(i, 8) * 150, 26 + hsh(i, 9) * 20, '#d8dde3'); } g.globalAlpha = 1; };
    const glyph = (s, x, y, z, c) => lab(s, x, y, { z, c: c || '#412402', bg: '#FAEEDA' });
    if (sc.k === 'fog') { // きりの 中の 戦い。1行め：2つの 軍と 旗。2行め：きりが こく なり、兵が まよう
      g.fillStyle = '#5f6b5a'; g.fillRect(0, 0, W, H); g.fillStyle = '#7d8a6f'; g.fillRect(0, 120, W, 80);
      [[44, 1], [196, -1]].forEach(([x0, d], j) => { g.fillStyle = j ? '#5F5E5A' : '#854F0B'; g.fillRect(x0 - 2, 70, 3, 60); g.fillRect(x0 + (d > 0 ? 1 : -19), 70, 18, 12); for (let i = 0; i < 4; i++) man(x0 + d * (12 + (i % 2) * 14), 140 + Math.floor(i / 2) * 22, j ? '#444441' : '#633806', (two || sc.lost) && !j ? { q: i === 1 || i === 2 } : {}); });
      if (two && !sc.lost) lab('方角が 分からない', CX, 22, { z: 10, c: '#fcfcfc', bg: '#10141c' });
      fogv(two || sc.lost ? .95 : .55); lab('大昔の 中国', CX, 188, WH);
    }
    if (sc.k === 'car') { // 南を 指す 車。1行め：止まって 人形が 南を 指す。2行め：くねくね 走っても 手は 南の まま
      g.fillStyle = '#7d8a6f'; g.fillRect(0, 0, W, H); fogv(.4);
      if (two) { const u = (t2 * .25) % 1, px = 30 + u * 180, py = 100 + Math.sin(u * Math.PI * 3) * 40, rot = Math.atan2(Math.cos(u * Math.PI * 3) * 40 * Math.PI * 3, 180) * 180 / Math.PI; dots(30, 100, 90, 0); g.fillStyle = 'rgba(65,36,2,.4)'; for (let i = 0; i < 60; i++) { const v = i / 60; g.fillRect(30 + v * 180, 100 + Math.sin(v * Math.PI * 3) * 40, 2, 2); } car(px, py, rot, 90, 1.2); lab('曲がっても 手は 南', CX, 22, { z: 10, c: '#412402', bg: '#F8C830' }); }
      else { sideCar(110, 140, 90, sc.q); if (!sc.q && t > 1) lab('南', 186, 114, DL); }
      lab('南を 指す 車', CX, 188, WH);
    }
    if (sc.k === 'gear') { // 歯車の しかけ。左右の 車輪の 回り方の ちがいを、歯車が 人形へ つたえる
      g.fillStyle = '#243042'; g.fillRect(0, 0, W, H); const gr = (x, y, r, a, n, c) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = c; for (let i = 0; i < n; i++) { g.rotate(Math.PI * 2 / n); g.fillRect(-3, -r - 4, 6, 6); } disc(0, 0, r, c); disc(0, 0, r * .35, '#243042'); g.restore(); };
      const a = t * 1.2; gr(56, 132, 26, a, 12, '#BA7517'); gr(184, 132, 26, -a * .6, 12, '#BA7517'); gr(120, 104, 18, -a * .8, 9, '#EF9F27'); gr(88, 120, 10, -a * 2.4, 7, '#854F0B'); gr(152, 120, 10, a * 1.4, 7, '#854F0B');
      lab('左の 車輪', 56, 176, WH); lab('右の 車輪', 184, 176, WH); man(120, 74, '#BA7517', { arm: 90, face: '#F1EFE8' }); lab('南', 158, 52, DL);
      lab(two ? '回り方の ちがいで 回し返す' : '歯車の しかけ', CX, 18, { z: 10, c: '#412402', bg: '#F8C830' });
    }
    if (sc.k === 'slip') { // 1行め：車輪が すべると 手が ずれる。2行め：言い伝えの まき物と ？
      if (!two) { g.fillStyle = '#7d8a6f'; g.fillRect(0, 0, W, H); g.fillStyle = '#85B7EB'; rr(g, 70, 120, 100, 30, 10); g.fill(); lab('ぬかるみ', 120, 135, { z: 8, c: '#10141c' }); const d = Math.min(40, Math.max(0, t - 1) * 22); sideCar(120, 110, 90 - d, 0); if (t > 2.4) lab('少しずつ ずれる', CX, 22, { z: 10, c: '#412402', bg: '#F8C830' }); }
      else { g.fillStyle = '#243042'; g.fillRect(0, 0, W, H); g.fillStyle = '#E9D9B0'; rr(g, 50, 40, 140, 100, 6); g.fill(); g.fillStyle = '#B89C66'; g.fillRect(44, 36, 8, 108); g.fillRect(188, 36, 8, 108); glow(CX, 90, 18, '#F8C830', .3); lab('？', CX, 90, { c: '#412402', z: 36 }); lab('言い伝え', CX, 168, { z: 11, c: '#fcfcfc' }); }
    }
    if (sc.k === 'ma') { // 1800年ほど 前に 作った 人。2行め：「作り話だ」と 言う 人たち → 走る 車
      g.fillStyle = '#4a3a28'; g.fillRect(0, 0, W, H); g.fillStyle = '#633806'; g.fillRect(0, 150, W, 50);
      sideCar(150, 146, 90); man(76, 150, '#378ADD', { arm: 60, hat: '#10141c' }); lab('ばきん', 76, 98, { z: 9, bg: '#fcfcfc' }); lab('1800年ほど 前', CX, 20, { z: 10, c: '#fcfcfc' });
      if (two) { [[28, 64], [212, 70]].forEach(([x, y], i) => { man(x, 150, '#5F5E5A', { hat: '#10141c' }); lab(i ? '作り話だ！' : 'ほんとうに？', x + (i ? -14 : 14), y, { z: 8, bg: '#fcfcfc' }); }); }
      if (sc.done) { glow(150, 120, 10, '#F8C830', .4 + .3 * Math.sin(t * 5)); lab('できた！', 150, 70, { z: 10, c: '#412402', bg: '#F8C830' }); }
    }
    if (sc.k === 'jp') { // 日本の 古い 本。おぼうさんが 作った 車。2行め：都の 大きな たて物へ さし出す
      g.fillStyle = '#c9b48a'; g.fillRect(0, 0, W, H); g.fillStyle = '#9fb89a'; g.fillRect(0, 140, W, 60);
      g.fillStyle = '#854F0B'; g.beginPath(); g.moveTo(140, 64); g.lineTo(236, 64); g.lineTo(214, 40); g.lineTo(162, 40); g.fill(); g.fillStyle = '#B4B2A9'; g.fillRect(150, 64, 76, 76); g.fillStyle = '#633806'; for (let x = 156; x < 222; x += 16) g.fillRect(x, 64, 4, 76);
      const x = two ? 80 + Math.min(1, t2 / 2) * 40 : 80; sideCar(x, 150, 90); man(x - 44, 154, '#5F5E5A', { face: '#E8B98A' }); lab('おぼうさん', x - 44, 104, { z: 8, bg: '#fcfcfc' });
      lab('1360年ほど 前の 日本', 90, 20, { z: 10, c: '#412402', bg: '#FAEEDA' }); if (two && t2 > 1.4) lab('さし出す', 188, 30, { z: 9, bg: '#F8C830' });
    }
    if (sc.k === 'heavy') { // 歯車の 車は 重くて 船に のせにくい（船が かたむく）
      g.fillStyle = '#243042'; g.fillRect(0, 0, W, 120); g.fillStyle = '#185FA5'; g.fillRect(0, 120, W, 80); const k = Math.min(1, t / 1.5) * 12;
      g.save(); g.translate(CX, 122); g.rotate(rad(k)); g.fillStyle = '#633806'; g.beginPath(); g.moveTo(-70, 0); g.lineTo(70, 0); g.lineTo(56, 18); g.lineTo(-56, 18); g.fill(); g.restore();
      g.save(); g.translate(CX + 30, 104); g.rotate(rad(k)); g.translate(-(CX + 30), -104); sideCar(CX + 30, 104, 90); g.restore(); if (t > 1.4) lab('おもい…', 70, 60, { z: 12, c: '#fcfcfc', bg: '#378ADD' });
    }
    if (sc.k === 'fire') { // 1行め：うすい 鉄の 魚を 火で まっかに。2行め：しっぽを 北へ 向けて 水で 冷やす
      g.fillStyle = '#10141c'; g.fillRect(0, 0, W, H); const fish = (x, y, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, 30, 9, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(x - 26, y); g.lineTo(x - 44, y - 10); g.lineTo(x - 44, y + 10); g.fill(); g.fillStyle = '#10141c'; g.fillRect(x + 18, y - 3, 3, 3); }; // 頭＝右
      if (!two) { for (let i = 0; i < 9; i++) { const h = 20 + 14 * Math.abs(Math.sin(t * 5 + i)); g.fillStyle = i % 2 ? '#EF9F27' : '#F8C830'; g.beginPath(); g.moveTo(60 + i * 15, 170); g.lineTo(67 + i * 15, 170 - h); g.lineTo(74 + i * 15, 170); g.fill(); } fish(CX, 112, mix2('#8a8f98', '#EF9F27', Math.min(1, t / 2))); lab('まっかに なるまで', CX, 40, { z: 10, c: '#412402', bg: '#F8C830' }); }
      else { g.fillStyle = '#85B7EB'; rr(g, 40, 120, 160, 50, 8); g.fill(); const y = 100 + Math.min(1, t2 / 1.2) * 32; fish(CX + 10, y, mix2('#EF9F27', '#8a8f98', Math.min(1, t2 / 2))); if (t2 > 1.2) for (let i = 0; i < 6; i++) { g.globalAlpha = .5; disc(CX - 30 + i * 14, 112 - ((t2 * 20 + i * 9) % 40), 4, '#fcfcfc'); g.globalAlpha = 1; }
        lab('北', 34, y, NL); lab('しっぽ', 76, y - 22, { z: 8, bg: '#fcfcfc' }); if (t2 > 2.2) lab('じしゃくに なる', CX, 30, { z: 10, c: '#412402', bg: '#F8C830' }); }
      lab('うすい 鉄の 魚', CX, 188, WH);
    }
    if (sc.k === 'king') { // 王は 北を せなかに、南を 向いて すわる
      g.fillStyle = '#4a1b0c'; g.fillRect(0, 0, W, H); g.fillStyle = '#854F0B'; g.fillRect(0, 150, W, 50); g.fillStyle = '#BA7517'; rr(g, 86, 74, 40, 80, 6); g.fill(); g.fillStyle = '#F8C830'; g.fillRect(90, 70, 32, 6);
      man(118, 150, '#EF9F27', { hat: '#F8C830', arm: 100 }); if (two || t > 1) { dots(130, 128, 90, 80, '#F8C830'); lab('南を 向く', 196, 110, DL); lab('北は せなか', 46, 110, NL); }
      lab('昔の 中国の 王', CX, 20, { z: 10, c: '#fcfcfc' });
    }
    if (sc.k === 'word') { // 「指南」と いう 言葉。答えの 後：先生が 道を 指して 教える
      g.fillStyle = '#243042'; g.fillRect(0, 0, W, H);
      if (!sc.ans) { glyph('指南', CX, 84, 44); lab('？', CX + 70, 60, { z: 20, c: '#fcfcfc', bg: '#378ADD' }); lab('しなん', CX, 132, { z: 12, c: '#fcfcfc' }); }
      else { glyph('指南', 70, 52, 26); lab('＝ 教える こと', 160, 52, { z: 11, c: '#412402', bg: '#F8C830' }); man(80, 168, '#854F0B', { hat: '#10141c', arm: 70 }); man(150, 168, '#378ADD'); man(176, 170, '#639922'); dots(94, 154, 70, 120, '#F8C830'); }
    }
    if (sc.k === 'spoon') { // 南を 指す さじ（板の 上）。2行め：本物は 見つかって いない ？
      g.fillStyle = '#854F0B'; rr(g, 50, 30, 140, 140, 4); g.fill(); g.fillStyle = '#BA7517'; rr(g, 56, 36, 128, 128, 3); g.fill(); g.strokeStyle = '#854F0B'; g.lineWidth = 2; g.beginPath(); g.arc(CX, 100, 34, 0, 7); g.stroke();
      g.save(); g.translate(CX, 100); g.rotate(rad(90)); g.fillStyle = '#5F5E5A'; g.beginPath(); g.ellipse(0, 10, 13, 18, 0, 0, 7); g.fill(); g.fillStyle = '#888780'; g.beginPath(); g.ellipse(-3, 6, 6, 9, 0, 0, 7); g.fill(); g.fillStyle = '#5F5E5A'; g.fillRect(-3, -38, 6, 34); g.restore();
      lab('南', 206, 100, DL); lab('南を 指す さじ', CX, 188, WH); if (two) { g.fillStyle = 'rgba(16,20,28,.55)'; g.fillRect(0, 0, W, H); glow(CX, 100, 22, '#F8C830', .3); lab('？', CX, 100, { z: 40, c: '#fcfcfc' }); lab('本物は 見つかって いない', CX, 24, { z: 10, c: '#412402', bg: '#F8C830' }); }
    }
    if (sc.k === 'bei') { // 「北」は 2人が せなかを 向け合う 形。2行め：負けて せなかを 見せて にげる → 敗北
      g.fillStyle = '#243042'; g.fillRect(0, 0, W, H);
      if (!two) { const m = Math.min(1, Math.max(0, t - 1.2) / 1); man(96 - m * 10, 130, '#BA7517', { arm: 270 }); man(144 + m * 10, 130, '#BA7517', { arm: 90 }); lab('←', 70, 96, WH); lab('→', 170, 96, WH); if (t > 2) glyph('北', CX, 168, 30); lab('2人が せなかを 向け合う', CX, 20, { z: 10, c: '#fcfcfc' }); }
      else { const x = 150 + Math.min(1, t2 / 1.5) * 50; man(x, 140, '#5F5E5A', { arm: 90 }); lab('にげる', x - 10, 98, { z: 8, bg: '#fcfcfc' }); man(70, 140, '#BA7517', { arm: 90, hat: '#F8C830' }); glyph('敗北', CX, 40, 28); }
    }
    if (sc.k === 'hoku') { // 北の はての 老人と 馬。にやり
      g.fillStyle = '#c9b48a'; g.fillRect(0, 0, W, 130); g.fillStyle = '#9fb89a'; g.fillRect(0, 130, W, 70); g.fillStyle = '#B4B2A9'; g.fillRect(0, 96, W, 14); for (let x = 0; x < W; x += 20) g.fillRect(x, 88, 10, 8); // とりで
      g.fillStyle = '#633806'; rr(g, 140, 128, 52, 22, 8); g.fill(); g.fillRect(144, 146, 5, 16); g.fillRect(182, 146, 5, 16); g.fillRect(186, 112, 10, 22); rr(g, 186, 106, 20, 10, 3); g.fill(); // 馬
      man(96, 166, '#5F5E5A', { face: '#E8B98A' }); g.fillStyle = '#fcfcfc'; g.fillRect(92, 146, 8, 4); // 白い ひげ
      if (sc.q) lab('？', 96, 112, { z: 16, c: '#fcfcfc', bg: '#378ADD' }); else { g.strokeStyle = '#412402'; g.lineWidth = 1.5; g.beginPath(); g.arc(96, 144, 3, .2, Math.PI - .2); g.stroke(); lab('にやり', 96, 116, { z: 9, bg: '#F8C830' }); }
      lab('北の はての 老人', CX, 20, { z: 10, c: '#412402', bg: '#FAEEDA' });
    }
    if (sc.k === 'west') { // 西も 東も：北が 分かれば 全部 分かる
      g.fillStyle = '#C0DD97'; g.fillRect(0, 0, W, H); trees(CX, 100, [0], 3, 120); mist(0, 0, W, H, .5, t); spr(MEF, CX - 18, 82, 3);
      const L4 = [['北', 270, NL], ['東', 0, WH], ['南', 90, DL], ['西', 180, WH]]; L4.forEach(([s, a, st], i) => { if (i < (sc.all ? 4 : Math.min(4, Math.floor(t)))) lab(s, CX + vx(a) * 70, 100 + vy(a) * 62, st === WH ? { z: 12, bg: '#fcfcfc' } : st); });
    }
    if (sc.k === 'end') { // 千年 前の 人と 今の きみ。2行め：北の ひみつ（2つの 北の たね）
      g.fillStyle = '#10141c'; g.fillRect(0, 0, W, H); for (let i = 0; i < 30; i++) { g.fillStyle = '#fcfcfc'; g.globalAlpha = .3 + .5 * Math.abs(Math.sin(t + i)); g.fillRect(hsh(i, 3) * W | 0, hsh(i, 4) * 120 | 0, 1, 1); } g.globalAlpha = 1;
      fogv(.35); man(70, 170, '#854F0B', { hat: '#10141c' }); g.fillStyle = '#85B7EB'; g.beginPath(); g.ellipse(88, 160, 10, 4, 0, 0, 7); g.fill(); g.fillStyle = '#5F5E5A'; g.fillRect(84, 158, 8, 2); // 鉄の 魚を うかべた 皿 spr(MEF, 150, 140, 2.5); lab('千年 前', 70, 112, WH); lab('今', 165, 112, WH);
      if (two) { glow(120, 46, 4, '#F8C830', 1); lab('？', 140, 40, { z: 14, c: '#fcfcfc', bg: '#378ADD' }); }
    }
    if (sc.k === 'fish') { // 水に うかべた 鉄の魚。ゆれて、頭が南で止まる（南も下にはかかない）
      const a = sc.q ? 200 + 25 * Math.sin(t * 1.3) : 120 + 70 * Math.exp(-t * .9) * Math.cos(t * 2.6); // 版41：q＝問いの 間は ゆれる だけ（答えを 見せない）
      g.fillStyle = '#633806'; g.beginPath(); g.ellipse(CX, 100, 80, 56, 0, 0, 7); g.fill(); g.fillStyle = '#85B7EB'; g.beginPath(); g.ellipse(CX, 97, 72, 48, 0, 0, 7); g.fill();
      g.save(); g.translate(CX, 97); g.rotate(rad(a)); g.fillStyle = '#412402'; g.beginPath(); g.ellipse(0, -5, 10, 22, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(0, 12); g.lineTo(12, 30); g.lineTo(-12, 30); g.fill();
      g.fillStyle = '#8a8f98'; g.beginPath(); g.ellipse(0, -5, 8, 20, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(0, 14); g.lineTo(9, 28); g.lineTo(-9, 28); g.fill(); g.fillStyle = '#10141c'; g.fillRect(-5, -20, 3, 3); g.fillRect(2, -20, 3, 3); g.restore(); // 頭は目のある方
      if (sc.q) lab('頭は どっち？', CX, 22, { z: 10, c: '#fcfcfc', bg: '#378ADD' });
      else if (t > 3) { lab('南', CX + vx(120) * 60, 97 + vy(120) * 40, DL); lab('北', CX - vx(120) * 60, 97 - vy(120) * 40, NL); lab('頭', CX + vx(120) * 34 + 14, 97 + vy(120) * 24 - 12, { bg: '#fcfcfc', z: 9 }); }
      lab(sc.nm ? '指南魚（しなんぎょ）' : '水に うかべた 鉄の 魚', CX, 188, WH);
    }
    if (sc.k === 'birds') { // わたり鳥が、海の上を同じ向きへ飛ぶ
      g.fillStyle = '#243042'; g.fillRect(0, 0, W, 120); g.fillStyle = '#185FA5'; g.fillRect(0, 120, W, 80); for (let i = 0; i < 8; i++) { g.fillStyle = '#378ADD'; g.fillRect((i * 37 + t * 6) % W, 132 + i % 4 * 14, 14, 2); }
      for (let i = 0; i < 7; i++) { const x = (40 + i * 22 + t * 14) % (W + 40) - 20, y = 44 + Math.abs(i - 3) * 13 + Math.sin(t * 5 + i) * 2, u = Math.sin(t * 9 + i) > 0 ? 4 : 1; g.strokeStyle = '#fcfcfc'; g.lineWidth = 2; g.beginPath(); g.moveTo(x - 7, y - u); g.lineTo(x, y); g.lineTo(x - 7, y + u + 2); g.stroke(); }
      lab('わたり鳥', CX, 188, WH);
    }
    if (sc.k === 'ship') { // 夜の海の船。はりは 北の星の真下から少しずれる
      for (let i = 0; i < 30; i++) { g.fillStyle = '#B4B2A9'; g.fillRect(hsh(i, 3) * W | 0, hsh(i, 4) * 96 | 0, 1, 1); }
      glow(150, 26, 3 + Math.sin(t * 4) * .6, '#F8C830', 1); lab('北の 星', 190, 26, WH);
      g.fillStyle = '#185FA5'; g.fillRect(0, 128, W, 72); for (let i = 0; i < 8; i++) { g.fillStyle = '#378ADD'; g.fillRect((i * 37 + t * 5) % W, 138 + i % 4 * 14, 14, 2); }
      const y = 118 + Math.sin(t * 1.6) * 2; g.fillStyle = '#633806'; g.beginPath(); g.moveTo(26, y); g.lineTo(104, y); g.lineTo(92, y + 16); g.lineTo(38, y + 16); g.fill(); g.fillRect(63, y - 46, 3, 46); g.fillStyle = '#F1EFE8'; g.beginPath(); g.moveTo(68, y - 44); g.lineTo(98, y - 8); g.lineTo(68, y - 8); g.fill();
      g.strokeStyle = 'rgba(248,200,48,.6)'; g.lineWidth = 1; g.beginPath(); g.moveTo(150, 30); g.lineTo(150, 86); g.stroke();
      comp(150, 110, 24, 0, -9 + Math.sin(t * 9) * Math.exp(-t * 1.5) * 20, 0, { noStr: 1 }); if (t > 2) lab('ずれ', 126, 80, { bg: '#fcfcfc', z: 9 });
    }
  },
  badge(sc, Z, t) {
    const s = sm(t / .6), q = qi(), an = areN(q), a = cnt(SV.are, q); g.fillStyle = '#10141c'; g.fillRect(0, 0, W, H);
    if (sc.pre) { glow(CX, 84, 30 * s, '#F8C830', .4); disc(CX, 84, 30 * s, '#F8C830'); disc(CX, 84, 22 * s, '#10141c'); disc(CX, 84, 12 * s, '#F8C830'); // 見やぶりの印 ◎（星は予想の印なので使わない）
      if (s >= 1) lab('見やぶり ' + a + '／' + an, CX, 150, { c: '#F8C830', z: 15 }); return; } // 仙人の一言のコマ
    if (Z.card && Z.rep && REPV[Z.rep.k]) return REPV[Z.rep.k](Z.rep, t); // ほうこくの 絵を クエストの ファイルが 足した 物
    if (Z.card && Z.rep && Z.rep.k === 'rwy') { // ほうこく：飛行場の 道（はしに 数字）と、その 数字の 向き（コンパスの 上の 黄色い 矢）
      const n = Z.rep.r, d = n * 10; g.fillStyle = '#C0DD97'; g.fillRect(0, 0, W, H); lab('道に 書かれた 数字', CX, 14, { z: 12, bg: '#fcfcfc' });
      g.fillStyle = '#5F5E5A'; g.fillRect(40, 30, 52, 162); g.fillStyle = '#fcfcfc'; for (let y = 40; y < 140; y += 18) g.fillRect(64, y, 4, 10); for (let i = 0; i < 4; i++) g.fillRect(46 + i * 12, 180, 6, 8);
      lab(rw2(n), 66, 160, { z: 26, c: '#fcfcfc' }); lab('読み：' + air(n), 176, 190, { z: 10, bg: '#fcfcfc' }); lab('▲', 66, 40, { z: 12, c: '#fcfcfc' }); // 数字は この 向きへ すすむ 道
      comp(176, 100, 34, 0, 0, 0, { noStr: 1 }); lab('北', 176, 52, { c: '#fcfcfc', bg: '#E24B4A', z: 11 }); dots(176, 100, d, 40, '#F8C830'); glow(176 + vx(d) * 42, 100 + vy(d) * 42, 4, '#F8C830', 1);
      lab(d + '度（' + d8(d % 360) + (d % 45 ? 'の 近く' : '') + '）', 176, 168, { z: 12, bg: '#F8C830', c: '#412402' });
      return;
    }
    if (Z.card && Z.rep && Z.rep.k === 'obj') { // ほうこく：右手の 先の 物。8つの 絵。えらんだ物に 黄色の わく
      const R = Z.rep; g.fillStyle = '#C0DD97'; g.fillRect(0, 0, W, H); lab('指の 先（東）に ある 物', CX, 14, { z: 12, bg: '#fcfcfc' });
      THG.forEach((x, i) => { const cx = 33 + (i % 4) * 58, cy = 60 + (i >> 2) * 76; thing(i, cx, cy); lab(x, cx, cy + 32, { z: 11, bg: R.o === i ? '#F8C830' : '#fcfcfc', c: '#10141c' }); if (R.o === i) { g.strokeStyle = '#F8C830'; g.lineWidth = 3; g.strokeRect(cx - 27, cy - 30, 54, 72); } });
      return;
    }
    if (Z.card && Z.rep) { // ほうこく：上から見た 家（まどは 水色）と コンパス。今 回す物に 黄色の わく
      const R = Z.rep, bd = R.k === 'body';
      if (R.sen && senOn()) { R.h = Math.round(SEN.h / 5) * 5 % 360; R.c = 0; } // センサーの 向き（5度ごと）。コンパスの 北は 上の まま、家が 回る
      if (Z.okb) Z.okb.disabled = R.sen && (!senOn() || SEN.tilt); // 向きが 来て、平らな 時だけ ほうこく できる
      const d = winD(R), hx = 82, cx2 = 182, cy = 100;
      g.fillStyle = '#C0DD97'; g.fillRect(0, 0, W, H); lab(bd ? (R.n === 1 ? '1回め： 体で 向いた 北' : '2回め： スマホの 北') : 'まどの 向きを ほうこく', CX, 14, { z: 12, bg: '#fcfcfc' });
      g.save(); g.translate(hx, cy); g.rotate(rad(R.h));
      g.fillStyle = '#FAEEDA'; g.fillRect(-36, -36, 72, 72); g.strokeStyle = '#633806'; g.lineWidth = 4; g.strokeRect(-36, -36, 72, 72);
      g.fillStyle = '#85B7EB'; g.fillRect(-18, -40, 36, 8); g.fillStyle = '#633806'; g.fillRect(10, 32, 16, 6); // まど（上の かべ）と 戸（下の かべ）
      g.restore(); lab('まど', hx + vx(R.h) * 54, cy + vy(R.h) * 54, { z: 11, bg: '#85B7EB', c: '#10141c' }); lab('家', hx, cy, { z: 10 });
      dots(hx + vx(R.h) * 42, cy + vy(R.h) * 42, R.h, 14, '#378ADD');
      if (bd && R.n === 2) { const a = R.h - R.a1; dots(cx2 + vx(a) * 30, cy + vy(a) * 30, a, 22, '#F8C830'); lab('1回め', cx2 + vx(a) * 62, cy + vy(a) * 62, { z: 10, bg: '#F8C830', c: '#412402' }); } // 1回めの 北（家と いっしょに 回る）
      comp(cx2, cy, 28, R.c, R.c, 0, { noStr: 1 }); lab('北', cx2 + vx(R.c) * 44, cy + vy(R.c) * 44, { c: '#fcfcfc', bg: '#E24B4A', z: 11 });
      if (!R.sen) { g.strokeStyle = '#F8C830'; g.lineWidth = 3; g.beginPath(); g.arc(R.m === 'h' ? hx : cx2, cy, R.m === 'h' ? 58 : 40, 0, 7); g.stroke(); }
      if (R.sen) lab(!senOn() ? 'センサーを 待って いるよ' : SEN.tilt ? 'スマホを 平らに' : 'まど： ' + d8(d) + '（' + d + '度）', CX, 184, { z: 12, bg: '#F8C830', c: '#412402' });
      else if (!bd) lab('まど： ' + d8(d) + '（' + d + '度）', CX, 184, { z: 12, bg: '#F8C830', c: '#412402' });
      else if (R.n === 2) { const gp = Math.min((d - R.a1 + 360) % 360, (R.a1 - d + 360) % 360); lab('ずれ： ' + gp + '度', CX, 184, { z: 12, bg: '#F8C830', c: '#412402' }); }
      return;
    }
    if (Z.card) { // 外で ためそう カード（文は セリフのわくに出る）
      g.fillStyle = '#FAEEDA'; rr(g, 30, 26, 180, 140, 8); g.fill(); g.fillStyle = '#C0DD97'; g.fillRect(38, 70, 164, 88); tree(60, 96); tree(184, 104); tree(170, 140); spr(MEF, CX - 18, 96, 3);
      lab('外で ためそう', CX, 48, { z: 16 }); if (Z.did) lab(outLab(Z.did), 176, 82, { z: 11, c: '#412402', bg: '#F8C830' });
      return;
    }
    if (s >= 1) lab((an ? '見やぶり ' + a + '／' + an + (a >= an ? ' ◎' : '') + '　' : '') + '予想の 星 ' + cnt(SV.star, q) + '／' + Object.keys(STAR[q] || {}).length, CX, 186, { c: a >= an && an ? '#F8C830' : '#fcfcfc', z: 9 }); glow(CX, 84, 36 * s, '#F8C830', .5); disc(CX, 84, 38 * s, '#BA7517'); disc(CX, 84, 33 * s, '#F8C830');
    if (s >= 1) { comp(CX, 84, 22, 0, 270, 0, { noStr: 1 }); lab(sc.t1 || 'クエスト1 クリア！', CX, 144, { c: '#F8C830', z: 15 }); lab(sc.t2 || '北の バッジ', CX, 166, { c: '#fcfcfc', z: 10 }); }
  },
};

// ---- クエスト1のコマ（n＝コンテの番号。t＝セリフ＝声。sc＝絵。act＝きみがすること）
const L10 = 'ぼくが どっちを 向いても、赤いはりは 同じ 方を 指すよ。', LOK = 'そうだね。赤いはりの 指す 方だよ。';
// 版41：仙人の 3択の 答えの 後。R＝[ア, イ, ウ, わからない] の セリフ。外れも 楽しく（音は pop）
const TQ = (key, ok, R, t2, sc, o) => { const { n = 26, ...r } = o || {}; return { n, f: () => { const p = pick[key], i = p == null || p < 0 ? 3 : p; return Object.assign({ who: 'sen', ex: p === ok ? 'おどろき' : 'にっこり', t: R[i], t2, sc, se: p === ok ? 'good' : p >= 0 ? 'pop' : undefined }, r); } }; }; // n＝コマの 番号（版42：クエスト2 でも 使う）
const SNT = (ex, t, sc, o) => Object.assign({ n: 26, who: 'sen', ex, t, sc }, o || {}), HNT = (ex, t, sc, o) => Object.assign({ n: 26, who: 'han', ex, t, sc }, o || {}), MET = (ex, t, sc, o) => Object.assign({ n: 26, who: 'me', ex, t, sc }, o || {});
// ts＝仙人の 話の 始まり（題）、te＝その 話の 終わり、sb＝ここで 仙人の バッジを もらう（版44。badge.js）
const Q1 = [
  { n: 0, ms: null, sc: { v: 'title' }, act: 'pickq' },
  { n: 1, who: 'na', t: 'きみの 名前を 教えて ください。', sc: { v: 'name' }, act: 'name' },
  { n: 2, who: 'sen', ex: 'ふつう', t: '◯◯よ。ヨモの 森に きりが 出た。道が 消えたのじゃ。', sc: { v: 'forest', k: 'fade' }, se: 'fade', sd: 1500 },
  { n: 3, who: 'sen', ex: 'おどろき', t: '北の しるべ石に 明かりを ともして くれんか。たのむのじゃ、◯◯！', sc: { v: 'forest', k: 'call' } },
  { n: 4, ms: ['ミッション：北へ 行く。', 'どこが 北か 分かるかな？'], sc: { v: 'map', p: 'A', k: 'ask' }, act: 'walk2' },
  { n: 5, who: 'me', ex: 'こまった', t: 'どっちへ 行っても 同じ 石だ。北って どっちなんだ…？', sc: { v: 'map', p: 'A', k: 'lost' } },
  { n: 6, sc: { v: 'map', p: 'A', k: 'come' }, act: 'tap', after: 0, se: 'sur', sd: 1600 },
  { n: 6, who: 'han', ex: 'ふつう', t: 'ぼくは <ruby>班<rt>はん</rt></ruby>長の アカネ。北なら 分かるよ。見ていてね。', sc: { v: 'map', p: 'A', k: 'meet' } },
  { n: 7, who: 'han', ex: 'ふつう', t: 'これは コンパス。北を さがす 道具だよ。', sc: { v: 'bird', p: 'A', zoom: 1 }, se: 'item' },
  { n: 8, who: 'han', ex: 'ふつう', t: '中の 赤いはりを おして みて。', sc: { v: 'bird', p: 'A', k: 'name' }, act: 'tap', hs: 'pop' },
  { n: 9, who: 'han', ex: 'にっこり', t: '◯◯、ぼくを 1周 回して みて。', sc: { v: 'bird', p: 'A' }, act: 'turn' },
  { n: 10, who: 'han', ex: 'にっこり', t: L10, sc: { v: 'bird', p: 'A', auto: 1, line: 1 }, se: 'turn', sd: 600 },
  { n: 11, who: 'han', ex: 'ふつう', t: '赤いはりが 指す 方。そこが 北だよ。', sc: { v: 'bird', p: 'A', dot: 1 }, se: 'pop', sd: 2000 },
  { n: 12, ms: ['ミッション：北へ 行く。', '赤いはりの 指す 方へ 歩こう。'], sc: { v: 'map', p: 'A', k: 'north' }, act: 'follow', dir: 270 },
  { n: 13, who: 'han', ex: 'ふつう', t: '道が 曲がったね。でも はりは 北を 指したままだよ。', sc: { v: 'walk', d: 270, N0: 270, N1: 135, T: 5, inset: 1, then: { v: 'bird', p: 'B', light: 1 } } },
  { n: 14, who: 'han', ex: 'にっこり', t: '分かれ道だね。◯◯、北は どっちかな？ 道を えらんで みよう。', sc: { v: 'bird', p: 'B', tags: 1 }, act: 'road', key: 'a14' },
  { n: 15, f: () => pick.a14 == null || pick.a14 === PL.B.N
      ? { who: 'han', ex: 'にっこり', t: LOK, sc: { v: 'bird', p: 'B', tags: 1, dot: 1, hl: 1 }, se: 'good' }
      : { who: 'han', ex: 'ふつう', t: 'おしい。赤いはりを もう 1回 見て みよう。', t2: pick.a14 < 0 ? '' : 'ぼくも 初めは かんで 道を えらんで、まよったんだ。', sc: { v: 'bird', p: 'B', tags: 1, dot: 1, ndl: 1 }, act: 'road', key: 'a14', stay: 1, se: 'bad' } }, // t2＝班長の失敗談（きみの外れのフォロー）
  { n: 16, id: 'ask16', who: 'me', ex: 'ふつう', t: '', sc: { v: 'walk', d: 135, N0: 135, N1: 135 }, act: 'ask', ico: ['needle', 'scroll', 'stone', 'gray', 'sun', 'comp'], done: 'aft18', opts: ['赤いはりは なぜ 北を 指すの？', 'コンパスは だれが 考えたの？', '北へ 行くと 何が あるの？', 'はいいろの 方の はしは？', 'コンパスが ない 時は どうするの？', 'ぼくにも 持たせて！'] }, // 版37：後の 話の たねに なる 質問を 足した（2026-12-18 持ち主「この後のミッションで出てくる質問や小ネタに繋がるような質問や回答を」）
  { n: 17, f: () => { const q = Math.max(0, pick.q || 0), A = [ // [答え, 2行め, 絵]。2行めは 後の 場面の たね（答えは 先に 言わない）
      ['はりは じしゃく。地球の 北に 引かれるんだ。', 'くわしい しくみは、ぼくも まだ べんきょうして いる ところなんだ。', 0], // → 四つの 方位（はりと 地球）、星の北と はりの北
      ['昔の 中国で 生まれたと 言われて いるよ。', 'でも、最初に 考えた 人の 名前は 分かって いないんだ。', 4], // → 昔話の 指南魚（仙人）
      ['しるべ石だよ。明かりを ともすと きりが 晴れるんだ。', '', 1],
      ['南を 指して いるよ。北の ちょうど 反対だね。', '昔は、南を 指す 方を 見て いた 人も いたんだって。', 3], // → 昔話の 指南魚、四つの 方位の 南
      ['太陽や 星でも、方位は 分かるんだ。', 'この 先の しれんで、少しずつ おぼえて いこうね。', 5], // → 四つの 方位の 太陽、星の北、体で 北を 向く
      ['今は 見て おぼえよう。後で ◯◯にも 持って もらうね。', '', 2]][q];
    return { who: 'han', ex: 'にっこり', t: A[0], t2: A[1], sc: { v: 'pic', k: A[2] }, to: 'ask16' }; } },
  { n: 18, id: 'aft18', sc: { v: 'walk', d: 135, N0: 135, N1: 180, T: 3.5 }, act: 'auto', T: 3.9 },
  { n: 18, who: 'han', ex: 'ふつう', t: 'また 分かれ道だね。コンパスを 出す 前に 当てて みよう。北は どっちかな？', sc: { v: 'map', p: 'C', k: 'fork' }, act: 'road', key: 'a18' },
  { n: 19, f: () => { // 予想が当たり／外れてから選び直して正解／外れ
      if (pick.a18 != null && pick.a18 !== PL.C.N) { pick.w18 = 1; return { who: 'han', ex: 'ふつう', t: 'おしい。赤いはりで たしかめよう。', sc: { v: 'bird', p: 'C', tags: 1, zoom: 1 }, act: 'road', key: 'a18', stay: 1, se: 'bad' }; }
      return pick.w18 ? { who: 'han', ex: 'にっこり', t: LOK, sc: { v: 'bird', p: 'C', tags: 1, dot: 1, hl: 1 }, se: 'good' } : { who: 'han', ex: 'おどろき', t: 'すごいね。見ないで 当てたんだ。', sc: { v: 'bird', p: 'C', tags: 1, zoom: 1, gold: 1, hl: 1 }, se: 'good' };
    } },
  { n: 20, ms: ['ミッション クリア：', '北の しるべ石に ついた！'], clear: 1, sc: { v: 'map', p: 'S', k: 'arrive' }, act: 'follow', dir: 180 },
  { n: 21, who: 'han', ex: 'にっこり', t: '石に さわって みよう。◯◯が ともすんだよ。', sc: { v: 'map', p: 'S', k: 'touch' }, act: 'tap', after: 2200, hs: 'lit' },
  { n: 22, ms: null, who: 'sen', ex: 'おどろき', t: 'おお…！ 北の 石が ともったのじゃ！', sc: { v: 'forest', k: 'one' } },
  { n: 23, id: 'q23', who: 'han', ex: 'ふつう', t: 'おさらいだよ。赤いはりは どこを 指すかな？', sc: { v: 'quiz' }, act: 'quiz', opts: ['ア　北', 'イ　行きたい 方', 'ウ　画面の 上'], ok: 0, hit: 'q24', miss: 'r23' },
  { n: 23, id: 'r23', who: 'han', ex: 'にっこり', t: L10, sc: { v: 'bird', p: 'A', auto: 1, line: 1 }, to: 'q23', se: 'turn', sd: 600 }, // まちがえたら10の絵をもう一度
  { n: 24, id: 'q24', who: 'han', ex: 'ふつう', t: '森の 絵の 上は、いつも 北かな？', sc: { v: 'map', p: 'S', k: 'lit' }, act: 'quiz', key: 'p24', opts: ['ちがう', 'そうだ'] },
  { n: 25, f: () => ({ who: 'han', ex: 'にっこり', t: '上が 北とは かぎらないよ。だから コンパスで たしかめるんだ。', t2: pick.p24 === 1 ? 'ぼくも 前は、絵の 上が 北だと 思いこんで いたんだ。' : '', sc: { v: 'three' }, se: 'pop', sd: 5700 }) },
  { n: 26, who: 'han', ex: 'にっこり', t: 'よく 見ていたね、◯◯。次は 東・南・西だよ。', sc: { v: 'forest', k: 'next' } },
  { n: 26, who: 'sen', ex: 'ふつう', t: 'じゃが ◯◯よ。北には まだ ひみつが あるのじゃ…。', sc: { v: 'bird', p: 'A', k: 'q' }, act: 'tale', b: 'クエストを 終える', skip: 'bdg' }, // 「二つの 北」のたね。班長は ひみつを知らないので、仙人が言う
  // 仙人の昔話（聞かなくても進める）
  SNT('ふつう', '昔話を 1つ。大昔の 中国で、王たちが こい きりの 中で 戦った 話じゃ。', { v: 'tale', k: 'fog' }, { ts: 'きりの 戦いと 歯車', t2: '相手の 王が きりを 起こして、兵たちは 方角が 分からなく なったのじゃ。' }),
  HNT('おどろき', 'きりで 方角が 分からない…。今の ぼくたちと 同じだ！', { v: 'tale', k: 'fog', lost: 1 }),
  SNT('ふつう', 'そこで 王は、ふしぎな 車を 出した。上の 人形が、いつも 南を 指すのじゃ。', { v: 'tale', k: 'car' }, { t2: '車が 右へ 曲がっても 左へ 曲がっても、人形の 手は 南の ままじゃ。' }),
  SNT('にっこり', 'さて ◯◯。この 人形は、どうやって 南を 指したと 思う？', { v: 'tale', k: 'car', q: 1 }, { act: 'quiz', key: 't1', opts: ['中に じしゃくが ある', '中に 歯車の しかけ', '中に 小人が 入って いる'] }),
  TQ('t1', 1, ['ほっほっ、だれでも そう 思う。じゃが じしゃくでは なかったのじゃ。', 'ほう、見事じゃ！ 歯車の しかけじゃ。じしゃくは 使って おらん。', 'ほっほっ！ ずっと 手を 上げて おったら、うでが つかれるのう。', '答えは 歯車の しかけじゃ。じしゃくは 使って おらんのじゃ。'], '車が 曲がった 分だけ、歯車が 人形を 回して もどすのじゃ。', { v: 'tale', k: 'gear' }),
  HNT('にっこり', 'じゃあ、最初に 南へ 合わせて おけば、ずっと 南を 指すんだね。', { v: 'tale', k: 'gear' }),
  SNT('ふつう', 'そのとおり。じゃが 車輪が すべると、少しずつ ずれて しまうのじゃ。', { v: 'tale', k: 'slip' }, { t2: 'それに この 戦いは、本当に あったか 分からん。言い伝えじゃ。', te: 1, act: 'tale', b1: 'つづきを 聞く', b: 'クエストを 終える', skip: 'bdg' }),
  SNT('ふつう', '本に 残る 話も ある。1800年ほど 前、ばきんと いう 人が 作ったのじゃ。', { v: 'tale', k: 'ma' }, { ts: 'ばきんと 日本の 車', t2: '「そんな 車は 作り話だ」と 言われて、本当に 作って 見せたそうじゃ。' }),
  MET('おどろき', 'かっこいい！ その 車、日本には 来なかったんですか？', { v: 'tale', k: 'ma', done: 1 }),
  SNT('にっこり', '来たとも。日本の 古い 本に、1360年ほど 前に おぼうさんが 作ったと あるのじゃ。', { v: 'tale', k: 'jp' }, { t2: 'その 車を、てんのうに さし出したそうじゃ。', te: 1, sb: 1, act: 'tale', b1: 'つづきを 聞く', b: 'クエストを 終える', skip: 'bdg' }),
  SNT('ふつう', 'じゃが 歯車の 車は 大きくて 重い。船には のせにくいのじゃ。', { v: 'tale', k: 'heavy' }, { ts: '鉄の 魚', t2: 'そこで 水に うかべる 鉄の 魚の 出番じゃ。1000年ほど 前の 本に ある。' }),
  SNT('ふつう', 'うすい 鉄を 魚の 形に 切って、まっかに なるまで 火で 熱するのじゃ。', { v: 'tale', k: 'fire' }, { t2: 'しっぽを 北へ 向けて、水で 冷やす。すると 鉄が じしゃくに なるのじゃ。' }),
  HNT('にっこり', 'その 魚、きっと 頭が 北を 向くよ。コンパスの はりと 同じだもん。', { v: 'tale', k: 'fish', q: 1 }),
  SNT('にっこり', '◯◯は どう 思う？ 水に うかべると、魚の 頭は どっちを 向く？', { v: 'tale', k: 'fish', q: 1 }, { act: 'quiz', key: 't2', opts: ['北', '南', 'くるくる 回り 続ける'] }),
  TQ('t2', 1, ['アカネと 同じ 答えじゃのう。ところが、頭は 南を 向くのじゃ。', 'ほう！ 見事じゃ ◯◯。頭は 南を 向くのじゃ。', 'ほっほっ、目が 回る 魚じゃのう。じゃが 止まる。頭は 南じゃ。', '答えは 南じゃ。頭が 南を 向くのじゃ。'], 'しっぽが 北、頭が 南。ゆれて、そこで ぴたりと 止まるのじゃ。', { v: 'tale', k: 'fish' }),
  HNT('こまった', 'え、え？ 南!? …ぼく、じしん まんまんで 言っちゃった。', { v: 'tale', k: 'fish' }),
  HNT('ふつう', 'でも なんで 北じゃ なくて、南の 方を 見たの？', { v: 'tale', k: 'fish' }),
  SNT('にっこり', 'よい 問いじゃ。南を 指す 魚じゃから、<ruby>指南魚<rt>しなんぎょ</rt></ruby>と よんだのじゃ。', { v: 'tale', k: 'fish', nm: 1 }, { t2: 'なぜ 北で なく 南なのかは、次の クエストの 後で 話すのじゃ。', te: 1, act: 'btn', b: 'クエストを 終える' }), // 版42：続きは クエスト2 の 後へ
  { n: 26, id: 'bdg', sc: { v: 'badge' }, act: 'fin', se: 'badge' },
];
let ST = Q1, BG0 = 4; // 今見ているクエストのコマと、曲が変わるコマ
const QUESTS = [['クエスト1「北へ 行け」', Q1, 4]];

// ---- 自分で確かめる：正解の札がコンテの通りか、北が上の場所は無いか、コマが1〜26そろうか、セリフが24字×2行に入るか
const ok = (c, m) => { if (!c) throw new Error('コンテの検査：' + m); };
const yk = q => [q.t, q.t2, q.ta, q.tw, q.ms && q.ms.join(' ')].concat(q.opts || []).forEach(h => { if (!h) return; ok(!/[一-龥々\d]/.test(yomi(h)), '声の読みが無い：' + yomi(h)); ok(!/[はへ]/.test(yomi(h).replace(/おへそ/g, '')), '声の読み（ひらがなの は・へ が 残ると「わ」「え」と 読まれる）：' + yomi(h)); ok(h.replace(/<rt>.*?<\/rt>|<[^>]+>/g, '').length <= 48 || h === (q.ms && q.ms.join(' ')), '長い：' + h); }); // 声の文に 漢字や数字が残っていないか。長さは24字×2行まで
function check(L) { // コマのならびの検査（クエストごと）
  ST = L;
  for (let n = 0; n <= L[L.length - 1].n; n++) ok(idx(n) >= 0, 'コマ' + n + 'が無い');
  L.forEach(s => { const q = s.f ? s.f() : s, t = (q.t || '').replace(/<rt>.*?<\/rt>|<[^>]+>/g, ''); ok(t.length <= 48, '長い：' + t); yk(q); ok(VIEW[q.sc.v], '絵が無い：' + q.sc.v); ok(!q.act || ACT[q.act], 'することが無い：' + q.act); [q.se, q.hs].forEach(k => ok(!k || SND[k], '音が無い：' + k)); });
  L.forEach(s => { const q = s.f ? s.f() : s; ok(!s.f || Object.keys(s).every(k => k === 'n' || k === 'f' || k === 'id'), 'f のコマは n と f と id だけ（ほかは使われない）：' + s.n); [q.to, q.hit, q.miss, q.alt, q.done, q.skip, q.dk && q.dk.to].forEach(v => ok(v == null || idx(v) >= 0, '行き先が無い：' + v)); if (q.dk) yk(q.dk); });
  L.forEach(s => ok(s.act !== 'ask' || s.done, '質問のコマには、先へ進む 行き先（done）が いる：' + s.n));
  ST = Q1; pick = {};
}
(function () {
  ok(PL.B.tags[PL.B.N] === 'イ', '14番の正解はイ'); ok(PL.C.tags[PL.C.N] === 'ア', '18番の正解はア'); ok(PL.A.roads.includes(PL.A.N), '広場に北の道');
  Object.values(PL).forEach(P => ok(P.N !== 0, '北が上'));
  ok(num(360) + num(1000) + num(14) + num(0) === 'さんびゃくろくじゅうせんじゅうよんゼロ', '数字の読み'); ok(yomi('この 数字を「度」と よぶ。東は 90度だ。西へは 100歩。') === 'この すうじを ど と よぶ。ひがしわ きゅうじゅうどだ。にしえわ ひゃっぽ。', '声の読み'); ok(yomi('聞いた 話を そのまま。はりは 部屋の 中。') === 'きいた ハナシを そのまま。ハリワ ヘヤノ なか。', '声の読み（文節の 頭の は・へ）');
  ok(Q1[Q1.length - 1].n === 26, 'クエスト1は26コマ'); check(Q1); OUT.concat([[0, MIYA]], Object.values(RPT), Array.from({ length: 36 }, (x, i) => [0, rwSay(i + 1)]), [4, 5, 6, 7, 8, 9, 10].map(n => [0, decSay(n)]), [[0, 'この 大きさで 話すよ。']], THG.map(x => [0, 'ありがとう。◯◯の 家の 東には ' + x + 'が あるんだね。'])).forEach(o => yk({ t: o[1] })); // 足した文（カードと仙人の一言）も、読みと長さを見る
  ['title', 'scroll', 'ok', 'nx', 'step', 'fog', 'turn', 'good', 'bad', 'pop', 'clear'].forEach(k => ok(SND[k], '音が無い：' + k));
  console.log('コンテの検査 ok');
})();

function tick(now) {
  const t = (now - t0) / 1000, dt = Math.min(.25, (now - lastT) / 1000); lastT = now;
  if (held && Z.h != null) { Z.h += held * 100 * dt; Z.sum += 100 * dt; }
  if (S.act === 'body' && Z.h != null && senOn()) { // センサーの 向きで きみが 回る（ボタンで 回した 分は 上に 足される）
    if (!Z.sen) { Z.sen = 1; Z.h = SEN.h; } else { const d = dif(SEN.h, Z.ls); Z.h += d; if (S.sc.lap) Z.sum += Math.abs(d); }
    Z.ls = SEN.h;
  }
  if (Z.sum >= 360 && !Z.fin) { Z.fin = 1; held = 0; se('good'); later(next, 700); } // 1周ぶん回したら次へ
  if (held && Z.acc != null) Z.acc += dt;
  if (S.need && Z.acc >= S.need && !Z.fin) { Z.fin = 1; held = 0; se('good'); $('ctl').innerHTML = ''; if (S.then === 'tap') { Z.want = 1; if (S.tw) { Z.show(S.who, (S.t || '') + '<span class="tip on">' + S.tw + '</span>'); speak(S.tw, S.who); } } else if (S.ta) later(taSay, 700); else later(next, 700); } // おしつづけて、決まった分だけ進んだ
  if (Z.timer && t > Z.timer) { Z.timer = 0; next(); }
  tg.clearRect(0, 0, W, H); Z.hit = Z.alt = Z.zones = null;
  if (!rvPic(now)) VIEW[S.sc.v](S.sc, Z, t);
  if (Z.want && Z.hit && !S.quiet) { const b = Math.floor(now / 300) % 2 * 2; g.strokeStyle = '#F8C830'; g.lineWidth = 2; g.beginPath(); g.arc(Z.hit[0], Z.hit[1], Z.hit[2] + b, 0, 7); g.stroke(); const hx = Z.hit[0] + Z.hit[2] * .5, hy = Z.hit[1] + Z.hit[2] * .4 + b; [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach(q => spr(HAND, hx + q[0], hy + q[1], 2, { w: '#412402' })); spr(HAND, hx, hy, 2); } // ここをおす
  if (Z.star && t > .9 && rv < 0) { const k = sm((t - .9) / .4); star5(222, 18, 11 * k + Math.sin(t * 5), 1); if (k >= 1) lab('予想の 星', 214, 36, { z: 8, c: '#F8C830', bg: '#10141c' }); } // 予想が当たった しるし（絵の右上）
  const RL = rv >= 0 && LOG[rv], fw = RL ? RL.w : Z.q ? 'me' : Z.dkw || S.who; if (CH[fw]) face(CH[fw], RL ? RL.ex : Z.q || Z.dkw ? 'にっこり' : S.ex, now < talkEnd && Math.floor(now / 120) % 2 === 0, now / 1000);
  requestAnimationFrame(tick);
}
$('rs').onclick = () => { if (confirm('この スマホに 残した 記録（名前・クリア・星・しるし）を 全部 消します。よいですか？')) { try { localStorage.removeItem('cq2'); } catch {} location.reload(); } };
setName(); setVol(); go(0); requestAnimationFrame(tick);
