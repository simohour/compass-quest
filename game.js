'use strict';
(() => {
const { norm, diff, vec, add, sub, dist, bearing } = Core;
const $ = id => document.getElementById(id);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const cv = $('cv'), g = cv.getContext('2d');
const W = 240, CX = 120, CY = 160, R = 96;
const PAL = { k: '#000', w: '#fcfcfc', r: '#e4382c', b: '#3c78f0', g: '#38b048', y: '#f8c830', s: '#9098a0', d: '#505860', p: '#9858d0', n: '#905020', f: '#f8c8a0', h: '#b08040', u: '#c8b070', l: '#304878' };
const SIZES = [{ L: 25, R: 40 }, { L: 40, R: 65 }, { L: 60, R: 100 }]; // L=1区間の長さ R=本陣からの範囲（m）
const DIR8 = ['北', '北東', '東', '南東', '南', '南西', '西', '北西'];
const DIR16 = ['北', '北北東', '北東', '東北東', '東', '東南東', '南東', '南南東', '南', '南南西', '南西', '西南西', '西', '西北西', '北西', '北北西'];
const LVNAME = ['', '見習い', '一人前', '達人'];
const O = { x: 0, y: 0 }; // 本陣
const QUIT = Symbol('quit');
const r10 = a => norm(Math.round(a / 10) * 10);

// ---------- 記録（スマホの中に保存） ----------
const save = { pace: 0, zukan: {}, xp: 0, done: {}, lv: {}, streak: {}, tries: {}, voice: true };
try { Object.assign(save, JSON.parse(localStorage.getItem('cq') || '{}')); } catch {}
for (const id in save.clear || {}) save.done[id] = save.done[id] || 1; // 第1弾の記録を引きつぐ
delete save.clear; delete save.best;
const store = () => { try { localStorage.setItem('cq', JSON.stringify(save)); } catch {} };
const heroLv = () => 1 + Math.floor(Math.sqrt(save.xp / 20));
const rank = () => ['かけだし', '見習い', '一人前', '達人'][Math.min(...QUESTS.map(q => save.done[q.id] || 0))]; // 全クエストで合格したレベルの名前

// ---------- 状態 ----------
const S = { sim: true, on: false, watch: null, heading: null, acc: null, tilt: false, raw: null, origin: null, pos: { x: 0, y: 0 }, err: '' };
let size = 0, word = 0, seed = 1, LV = 1;
let t = 0, nd = 0, nv = 0, bez = 0, wasAligned = false; // nd=針が示している向き bez=回転盤の読み
let view = () => {}, hl = '', bar = 0, outside = false, mon = null, scr = null, tap = null;
let mapRot = 0, mapAuto = false, land = [];
let trail = [], recording = false, collect = null;
let pend = null, poll = null;

// ---------- 音（Suno の曲・効果音、声、電子音） ----------
let ac = null, out = null, bgmNow = null, bgmSrc = null, dim = false; // out=すべての音の出口 dim=画面が隠れて全体をしぼった
const FADE = 0.5; // 音の出入りは半秒かけて なめらかに
const BGM_VOL = 0.12; // 曲は 効果音(0.5)・声(1.7) より ひかえめ。聞こえる大きさで およそ10dB下
function fade(gn, v) { const n = ac.currentTime; gn.gain.cancelScheduledValues(n); gn.gain.setValueAtTime(gn.gain.value, n); gn.gain.linearRampToValueAtTime(v, n + FADE); }
const buf = {}, req = {}; // buf: 名前 → 読みこんだ音。null は「ファイルなし」。req: 読みこみの約束（読みこみ中に また頼まれても、終わるまで待たせる）
const grab = name => fetch(`audio/${name}.mp3`).then(r => (r.ok ? r.arrayBuffer() : null)).catch(() => null);
// 曲と効果音は、扉を開いた時点でファイルだけ取りよせておく（ボタンを押してから取りにいくと、鳴るまで待たされる）
const PRE = ['bgm_title_loop', 'bgm_scroll_loop', 'jingle_clear', 'se_drum', 'se_chest', 'se_monster'], raw = {};
PRE.forEach(n => { raw[n] = grab(n); });
const load = name => req[name] || (req[name] = (async () => {
  buf[name] = null;
  try { const b = await (raw[name] || grab(name)); if (b) buf[name] = await ac.decodeAudioData(b); } catch {}
  return buf[name];
})());
function play(name, vol = 0.5, loop = false) { // ファイルが無ければ null を返す（呼んだ側が電子音で代わりをする）
  if (!ac || !buf[name]) return null;
  const s = ac.createBufferSource(), gn = ac.createGain();
  s.buffer = buf[name]; s.loop = loop; gn.gain.value = vol; s.gn = gn;
  s.connect(gn).connect(out); s.start();
  return s;
}
function bgm(name) {
  if (name === bgmNow) return;
  bgmNow = name;
  if (bgmSrc) { fade(bgmSrc.gn, 0); bgmSrc.stop(ac.currentTime + FADE); bgmSrc = null; }
  if (name && ac) load(name).then(() => { if (bgmNow === name && !bgmSrc && (bgmSrc = play(name, 0, true))) fade(bgmSrc.gn, BGM_VOL); });
}
// 音の装置は、扉のボタンを押した時（make=true）に作る。スマホは「押した時」にしか音を始めさせてくれず、
// 押す前に作っておく方式は実機で音が消えた。そのあとのタッチでは、止められた音を起こすだけ
function audio(make) {
  if (!ac && make === true) {
    const A = window.AudioContext || window.webkitAudioContext;
    if (!A) return;
    ac = new A();
    out = ac.createGain(); out.connect(ac.destination);
    if (navigator.audioSession) navigator.audioSession.type = 'playback'; // iPhoneの消音スイッチでも鳴らす
    PRE.forEach(load);
    const w = bgmNow; bgmNow = null; bgm(w);
  }
  if (!ac) return;
  if (ac.state !== 'running') ac.resume();
  if (dim && !document.hidden) { dim = false; fade(out, 1); } // 全体の音量がしぼられたままにならない保険（さわるたびに確かめる）
}
for (const e of ['pointerdown', 'pointerup', 'keydown']) addEventListener(e, () => audio(), true);
function beep(f, d = 0.08, at = 0, type = 'square', v = 0.07) {
  if (!ac) return;
  const o = ac.createOscillator(), gn = ac.createGain(), s = ac.currentTime + at;
  o.type = type; o.frequency.value = f; gn.gain.value = v;
  o.connect(gn).connect(out); o.start(s); o.stop(s + d);
}
const tune = (fs, d = 0.12) => fs.forEach((f, i) => beep(f, d, i * d));
const sfx = {
  blip: () => beep(880, 0.02, 0, 'square', 0.03),
  click: () => beep(1500, 0.04),
  ok: () => tune([523, 659, 784]),
  fan: () => play('jingle_clear') || tune([523, 523, 523, 659, 784, 1047], 0.13),
  chest: () => play('se_chest') || tune([523, 659, 784, 1047], 0.1),
  bad: () => tune([220, 165], 0.2),
  mon: () => play('se_monster') || tune([196, 185, 175, 165, 156], 0.09),
  alarm: () => tune([988, 740, 988, 740], 0.1),
  drum: () => { if (!play('se_drum')) for (let i = 0; i < 12; i++) beep(90, 0.06, i * 0.25, 'triangle', 0.25); },
  chime: () => { tune([1047, 1319, 1568, 2093], 0.15); navigator.vibrate && navigator.vibrate(400); },
};
// 声。key のファイル（audio/v/key.mp3）があればそれを、無ければスマホの読み上げ機能で読む。読みおわると解決する
// shortcut: iPhoneの読み上げは事前の準備をしていないので、最初の一声が出ないことがある（準備の処理は実機で曲と効果音を止めた疑いがあり外した）。
// 声のファイルを欠かす運用にするなら、扉のボタンで起こす処理を足し、実機で音が止まらないか確かめること
function tts(s) {
  return new Promise(res => {
    const sy = window.speechSynthesis;
    if (!sy) return res();
    const u = new SpeechSynthesisUtterance(s.replace(/[「」（）\n]/g, ' '));
    u.lang = 'ja-JP'; u.rate = 0.9; u.onend = u.onerror = res;
    sy.cancel(); sy.speak(u);
    setTimeout(res, 1500 + s.length * 250); // 読みおわりの知らせが来ない機種への保険
  });
}
async function speak(s, key) {
  if (!save.voice) return;
  const b = key && ac ? await load('v/' + key) : null;
  if (!b) return tts(s);
  return new Promise(res => { play('v/' + key, 1.7).onended = res; // 声は小さく録れているので持ち上げる（1.7倍までは音が割れない）
    setTimeout(res, b.duration * 1000 + 300); });
}

// ---------- ドット絵の描画 ----------
const px = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
function disc(cx, cy, r, c) { g.fillStyle = c; for (let y = -r; y <= r; y++) { const w = Math.floor(Math.sqrt(r * r - y * y)); g.fillRect(cx - w, cy + y, 2 * w + 1, 1); } }
function line(x0, y0, x1, y1, c, w = 1) {
  g.fillStyle = c;
  const n = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))) || 1, o = (w - 1) / 2;
  for (let i = 0; i <= n; i++) g.fillRect(Math.round(x0 + (x1 - x0) * i / n - o), Math.round(y0 + (y1 - y0) * i / n - o), w, w);
}
// 画面の上を0度として時計回りの角度 → 画面の点
const pol = (ang, r, cx = CX, cy = CY) => [cx + r * Math.sin(ang * Math.PI / 180), cy - r * Math.cos(ang * Math.PI / 180)];
// 角度 s の向きに u、その右手に v 進んだ点（回転盤といっしょに回る部品用）
const loc = (u, v, s, cx = CX, cy = CY) => { const a = s * Math.PI / 180; return [cx + u * Math.sin(a) + v * Math.cos(a), cy - u * Math.cos(a) + v * Math.sin(a)]; };
function spr(rows, x, y, s) { rows.forEach((row, j) => [...row].forEach((ch, i) => ch !== '.' && px(x + i * s, y + j * s, s, s, PAL[ch]))); }
const GL = {
  0: ['111', '101', '101', '101', '111'], 1: ['010', '110', '010', '010', '111'], 2: ['111', '001', '111', '100', '111'], 3: ['111', '001', '111', '001', '111'], 4: ['101', '101', '111', '001', '001'],
  5: ['111', '100', '111', '001', '111'], 6: ['111', '100', '111', '101', '111'], 7: ['111', '001', '001', '001', '001'], 8: ['111', '101', '111', '101', '111'], 9: ['111', '101', '111', '001', '111'],
  N: ['10001', '11001', '10101', '10011', '10001'], E: ['1111', '1000', '1110', '1000', '1111'], S: ['0111', '1000', '0110', '0001', '1110'], W: ['10001', '10001', '10101', '10101', '01010'],
};
function text(str, cx, cy, c, k = 1) { // k=文字の倍率
  const gs = [...String(str)].map(ch => GL[ch]);
  let x = Math.round(cx - k * gs.reduce((s, q) => s + q[0].length + 1, -1) / 2);
  const y = Math.round(cy - 2.5 * k);
  g.fillStyle = c;
  for (const q of gs) { q.forEach((row, j) => [...row].forEach((b, i) => b === '1' && g.fillRect(x + i * k, y + j * k, k, k))); x += (q[0].length + 1) * k; }
}

const HERO = ['..hhhhhh..', '.hhhhhhhh.', 'hhhhhhhhhh', '..ffffff..', '..fkffkf..', '..ffffff..', '..rrrrrr..', '.uuurruuu.', '.uuuuuuuu.', '.uuuuuuuu.', '..ll..ll..', '..ll..ll..'];
const HERO2 = [...HERO.slice(0, 10), '.ll....ll.', '.ll....ll.'];
const CHEST = ['.nnnnnnnn.', 'nnyyyyyynn', 'nyyyyyyyyn', 'nnnnkknnnn', 'nyyykkyyyn', 'nyyyyyyyyn', 'nyyyyyyyyn', 'nnnnnnnnnn'];
const LAND = {
  tower: ['..rrr..', '.rrrrr.', '..sss..', '..sks..', '..sss..', '..sks..', '.sssss.'],
  pond: ['.......', '..bbb..', '.bbbbb.', 'bbbwbbb', '.bbbbb.', '..bbb..', '.......'],
  forest: ['...g...', '..ggg..', '.ggggg.', '...g.g.', '..ggggg', '.gggggg', '...n.n.'],
};
const MON = { // 倒し方の文は voice.js の m_○○
  shirobari: { name: 'しろばり', what: '白い はりを 北だと おもわせる おばけ。',
    art: ['....ww....', '...wwww...', '..wwwwww..', '..wkwwkw..', '..wwwwww..', '..wwrrww..', '..wwwwww..', '..wwwwww..', '..w.ww.w..', '..........'] },
  abekobe: { name: 'あべこべ', what: '180度 ぎゃくへ 歩かせる まもの。',
    art: ['pppppppppp', 'pppppppppp', 'pwkppppwkp', 'pppppppppp', '.pprrrrpp.', '.pppppppp.', '..pppppp..', '...pppp...', '....pp....', '....p.....'] },
  furafura: { name: 'ふらふら', what: 'まっすぐ 歩けなく する へび。',
    art: ['..ggg.....', '.gkgkg....', '.ggggg....', '..ggg.....', '...ggg....', '....ggg...', '...ggg....', '..ggg.....', '...ggggg..', '.....gggg.'] },
  hosuu: { name: 'ほすうどろぼう', what: 'かぞえた 歩数を ぬすむ どろぼう。',
    art: ['...dddd...', '..dddddd..', '..kkkkkk..', '..kwkkwk..', '..dddddd..', '.ddddddyy.', '.dddddyyyy', '.dddddyyyy', '..dd.dd...', '..dd.dd...'] },
  sakasa: { name: 'さかさちず', what: '地図を 180度 さかさに する いたずらもの。',
    art: ['yyyyyyyyy.', 'yyyyyyyyy.', 'ykkyyykky.', 'yyyyyyyyy.', 'yyykkkyyy.', 'yyyyyyyyy.', 'ybyyybyyy.', 'ybbyybyyy.', 'ybybybyyy.', 'ybyybbyyy.'] },
};

const aligned = () => Math.abs(diff(nd, bez)) < 4;
function drawNeedle(cx, cy, len, hd = nd, red = PAL.r) {
  const [rx, ry] = pol(-hd, len, cx, cy), [mx, my] = pol(-hd, len * 0.75, cx, cy);
  const [wx, wy] = pol(180 - hd, len, cx, cy), [nx, ny] = pol(180 - hd, len * 0.75, cx, cy);
  line(cx, cy, nx, ny, PAL.w, 5); line(nx, ny, wx, wy, PAL.w, 3);
  line(cx, cy, mx, my, red, 5); line(mx, my, rx, ry, red, 3);
  disc(cx, cy, 3, PAL.s);
}
function arrowUp(y0, y1, c) { line(CX, y0, CX, y1, c, 3); line(CX, y1 - 2, CX - 10, y1 + 10, c, 3); line(CX, y1 - 2, CX + 10, y1 + 10, c, 3); }
function drawCompass() {
  const blink = t % 0.6 < 0.3, col = (part, c) => (hl === part && blink ? (c === PAL.y ? PAL.w : PAL.y) : c);
  px(12, 2, 216, 256, '#0c3830'); px(14, 4, 212, 252, '#082820');
  arrowUp(CY - R - 2, 8, col('arrow', PAL.y)); // 進行線
  disc(CX, CY, R, col('bezel', PAL.w)); disc(CX, CY, R - 32, '#06141c'); // 回転盤。輪のはばは、2倍の数字がどの向きでも はみ出さない広さ
  for (let a = 0; a < 360; a += 5) { const [x0, y0] = pol(a - bez, R - 1), [x1, y1] = pol(a - bez, R - (a % 10 ? 4 : 7)); line(x0, y0, x1, y1, PAL.k); }
  for (let a = 0; a < 360; a += 30) { const [x, y] = pol(a - bez, R - 20), d = { 0: 'N', 90: 'E', 180: 'S', 270: 'W' }[a]; text(d || a, x, y, a ? PAL.k : PAL.r, d ? 3 : 2); }
  const s = -bez, sc = col('shed', aligned() ? PAL.g : PAL.r); // 盤の中の矢印（わく）と補助線
  for (const v of [-40, -24, 24, 40]) { const L = Math.sqrt(62 * 62 - v * v) - 3; line(...loc(-L, v, s), ...loc(L, v, s), '#5c2018'); }
  for (const v of [-8, 8]) { line(...loc(-44, v, s), ...loc(34, v, s), sc); line(...loc(34, v, s), ...loc(34, v * 1.9, s), sc); line(...loc(34, v * 1.9, s), ...loc(56, 0, s), sc); }
  line(...loc(-44, -8, s), ...loc(-44, 8, s), sc);
  drawNeedle(CX, CY, 52, nd, col('needle', PAL.r));
}

function fog() { for (let i = 0; i < 6; i++) { const y = 26 + i * 38, x = ((t * (8 + i * 3) + i * 70) % (W + 120)) - 120; px(x, y, 120, 5, '#283038'); px(x + 20, y + 5, 80, 3, '#1c2228'); } }
const compassView = () => drawCompass();
function titleView() { fog(); disc(CX, 84, 46, PAL.w); disc(CX, 84, 40, '#06141c'); drawNeedle(CX, 84, 34, Math.sin(t) * 70 + t * 12); px(0, 210, W, 50, '#0c3010'); spr(HERO, 95, 152, 5); }
let doorHd = null; // 扉の針：本物の向き。まだ読めない間は null で、自動でゆれる
function doorView() {
  fog();
  g.font = 'bold 27px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; // 題字だけは大きな字で（上から拡大されて ドット絵の見た目になる）
  for (const [dx, dy, c] of [[2, 2, PAL.n], [0, 0, PAL.y]]) { g.fillStyle = c; g.fillText('コンパスクエスト', CX + dx, 30 + dy); }
  const cy = 154, r = 78;
  disc(CX, cy, r, PAL.w); disc(CX, cy, r - 24, '#06141c');
  for (let a = 0; a < 360; a += 10) line(...pol(a, r - 1, CX, cy), ...pol(a, r - (a % 30 ? 4 : 7), CX, cy), PAL.k);
  ['N', 'E', 'S', 'W'].forEach((d, i) => text(d, ...pol(i * 90, r - 15, CX, cy), i ? PAL.k : PAL.r, 2));
  drawNeedle(CX, cy, 46, doorHd == null ? Math.sin(t) * 70 + t * 12 : doorHd);
}
function walkView() { px(0, 170, W, 90, '#0c3010'); fog(); const f = Math.floor(t * 4) % 2; spr(f ? HERO2 : HERO, 90, 98 - f * 2, 6); }
function digView() { px(0, 170, W, 90, '#0c3010'); spr(HERO, 90, 98 + (Math.floor(t * 8) % 2) * 3, 6); for (let i = 0; i < 6; i++) px(70 + (i * 37 + Math.floor(t * 8) * 13) % 100, 174 + (i * 11) % 24, 3, 3, PAL.n); }
function chestView() { spr(CHEST, 70, 90, 10); for (let i = 0; i < 5; i++) if ((Math.floor(t * 6) + i) % 3 === 0) px(50 + i * 34, 60 + (i * 23) % 30, 4, 4, PAL.y); }
function monView() { if (mon) spr(MON[mon].art, 70, 70 + Math.round(Math.sin(t * 4) * 3), 10); else { px(80, 80, 80, 80, PAL.d); text('7', 120, 120, PAL.k); } }
function fig8View() { for (let a = 0; a < 6.3; a += 0.2) px(CX + 70 * Math.sin(a), 120 + 40 * Math.sin(2 * a), 2, 2, PAL.d); const a = t * 2.2, x = CX + 70 * Math.sin(a), y = 120 + 40 * Math.sin(2 * a); px(x - 9, y - 16, 18, 32, PAL.w); px(x - 7, y - 13, 14, 24, PAL.b); }
function mapView() {
  const mx = CX, my = 134;
  disc(mx, my, 102, '#a08040'); disc(mx, my, 99, '#e8d8a0');
  for (let v = -75; v <= 75; v += 30) { // 磁北線。矢の先が北
    const L = Math.sqrt(96 * 96 - v * v) - 4;
    line(...loc(-L, v, mapRot, mx, my), ...loc(L, v, mapRot, mx, my), PAL.b);
    line(...loc(L, v, mapRot, mx, my), ...loc(L - 8, v - 5, mapRot, mx, my), PAL.b); line(...loc(L, v, mapRot, mx, my), ...loc(L - 8, v + 5, mapRot, mx, my), PAL.b);
  }
  for (const l of land) { const [x, y] = pol(l.b + mapRot, l.d, mx, my); spr(LAND[l.s], x - 10, y - 10, 3); }
  drawNeedle(mx, my, 30);
  arrowUp(28, 6, PAL.y);
}
function scrollView() {
  px(10, 6, 220, 248, '#e8d8a0'); px(10, 6, 220, 3, '#a08040'); px(10, 251, 220, 3, '#a08040');
  if (!scr) return;
  const pts = [...scr.trail, ...scr.lines.flat(), ...scr.xs, ...scr.os, scr.flag];
  const xs = pts.map(p => p.x), ys = pts.map(p => p.y);
  const mx = (Math.min(...xs) + Math.max(...xs)) / 2, my = (Math.min(...ys) + Math.max(...ys)) / 2;
  const k = 180 / Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys), 20);
  const P = p => [CX + (p.x - mx) * k, 128 - (p.y - my) * k];
  for (const [a, b] of scr.lines) line(...P(a), ...P(b), PAL.s);
  for (let i = 1; i < scr.trail.length; i++) line(...P(scr.trail[i - 1]), ...P(scr.trail[i]), PAL.n);
  for (const p of scr.trail) { const [x, y] = P(p); px(x - 1, y - 1, 3, 3, PAL.n); }
  for (const p of scr.xs) { const [x, y] = P(p); line(x - 4, y - 4, x + 4, y + 4, PAL.r, 2); line(x - 4, y + 4, x + 4, y - 4, PAL.r, 2); }
  for (const p of scr.os) { const [x, y] = P(p); disc(Math.round(x), Math.round(y), 4, PAL.k); disc(Math.round(x), Math.round(y), 2, '#e8d8a0'); }
  const [fx, fy] = P(scr.flag); px(fx - 1, fy - 10, 2, 11, PAL.k); px(fx + 1, fy - 10, 7, 5, PAL.b); // 旗＝出発点
  text('N', 216, 16, PAL.r); line(216, 40, 216, 22, PAL.r); // 上が磁北
  px(18, 242, 10 * k, 2, PAL.k); text(10, 18 + 5 * k, 236, PAL.k); // 10mの目もり
}
// 場面を切りかえる。曲はタイトル・準備の場面（prep）・巻物。扉とクエスト本番は無音（声の出題と歩数のじゃまをしない）
let prep = false;
function setView(v) { view = v; bar = 0; $('bz').hidden = v !== compassView; bgm(v === scrollView ? 'bgm_scroll_loop' : v === titleView || prep ? 'bgm_title_loop' : null); }

// ---------- 文字の窓とボタン ----------
let typer = null;
function showText(s, type) {
  clearInterval(typer); typer = null;
  $('sr').textContent = s;
  if (!type) { $('txt').textContent = s; return; }
  let i = 0; $('txt').textContent = '';
  typer = setInterval(() => { $('txt').textContent = s.slice(0, ++i); if (i % 3 === 0) sfx.blip(); if (i >= s.length) { clearInterval(typer); typer = null; } }, 28);
}
function finishTyping() { if (!typer) return false; clearInterval(typer); typer = null; $('txt').textContent = $('sr').textContent; return true; }
function mkBtn(label) { const b = document.createElement('button'); b.textContent = label; return b; }
// 文字を出し、ボタン（または pollFn が値を返す）を待つ。
// buttons の要素は「文字」か「[文字, 押した瞬間に走らせる関数, true なら押しても先へ進まない]」
function ui(s, buttons = ['▼ つぎへ'], pollFn, type) {
  return new Promise((res, rej) => {
    const done = v => { pend = poll = null; res(v); };
    pend = { rej }; outside = false;
    poll = pollFn ? dt => { const v = pollFn(dt); if (v != null && v !== false) done(v); } : null;
    showText(s, type);
    $('btns').replaceChildren(...buttons.map((b, i) => {
      const [label, fn, stay] = [].concat(b), el = mkBtn(label);
      el.onclick = () => { if (finishTyping()) return; fn && fn(); if (!stay) done(i); };
      return el;
    }));
  });
}
async function say(...lines) { for (const s of lines) if (s) await ui(s, ['▼ つぎへ'], null, true); }
// 大事な一文：声で読み、読みおわるまで先へ送れない
async function vsay(key, s = VOICE[key]) { $('btns').replaceChildren(); showText(s); await speak(s, key); await ui(s, ['▼ つぎへ']); }
function askNumber(s, min, max) {
  return new Promise((res, rej) => {
    pend = { rej }; poll = null; showText(s);
    const inp = document.createElement('input'), ok = mkBtn('けってい');
    inp.type = 'number'; inp.inputMode = 'numeric'; inp.min = min; inp.max = max; inp.setAttribute('aria-label', 'すうじを いれる');
    ok.onclick = () => { const v = Number(inp.value); if (inp.value === '' || !Number.isInteger(v) || v < min || v > max) { sfx.bad(); inp.focus(); return; } pend = null; res(v); };
    inp.onkeydown = e => { if (e.key === 'Enter') ok.click(); };
    $('btns').replaceChildren(inp, ok);
  });
}
$('msg').onclick = () => { const b = $('btns').children; if (b.length === 1 && b[0].tagName === 'BUTTON') b[0].click(); };
$('quit').onclick = () => { if (pend) { const p = pend; pend = poll = null; p.rej(QUIT); } };
function hudQ(name, menu) { $('qn').textContent = name; $('quit').hidden = !name; $('app').classList.toggle('menu', !!menu); }

// 押しっぱなしでくり返すボタン
function hold(el, fn) {
  let iv; const stop = () => clearInterval(iv);
  el.onpointerdown = e => { e.preventDefault(); stop(); fn(); iv = setInterval(fn, 90); };
  el.onpointerup = el.onpointerleave = el.onpointercancel = stop;
  el.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fn(); } };
}
hold($('bzl'), () => { bez = norm(bez + 1); });
hold($('bzr'), () => { bez = norm(bez - 1); });

// 回転盤・地図を指で回す
let drag = null;
const cpos = e => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * 260 / r.height }; };
const pang = e => { const p = cpos(e); return Math.atan2(p.x - CX, -(p.y - (view === mapView ? 134 : CY))) * 180 / Math.PI; };
cv.onpointerdown = e => { tap = cpos(e); drag = pang(e); cv.setPointerCapture(e.pointerId); };
cv.onpointermove = e => {
  if (drag == null) return;
  const a = pang(e), d = diff(a, drag); drag = a;
  if (view === compassView) bez = norm(bez - d); else if (view === mapView && !mapAuto) mapRot = norm(mapRot + d);
};
cv.onpointerup = cv.onpointercancel = () => { drag = null; };

// ---------- センサー ----------
const ORI = 'ondeviceorientationabsolute' in window ? 'deviceorientationabsolute' : 'deviceorientation';
// 扉の針。傾けて持っていても動かす（見せるだけなので、正確さより動きを優先）
function onDoor(e) {
  const h = e.webkitCompassHeading != null ? e.webkitCompassHeading : e.absolute && e.alpha != null ? 360 - e.alpha : null;
  if (h != null) doorHd = doorHd == null ? norm(h) : norm(doorHd + diff(h, doorHd) * 0.25);
}
function onOri(e) {
  if (S.sim) return;
  let h;
  if (e.webkitCompassHeading != null) { // iPhone：磁北からの度数がそのまま来る
    if (e.webkitCompassAccuracy < 0) return;
    h = e.webkitCompassHeading; S.acc = e.webkitCompassAccuracy;
  } else if (e.absolute && e.alpha != null) h = 360 - e.alpha; // Android：水平に持っている前提の式
  else return;
  S.tilt = Math.abs(e.beta) > 30 || Math.abs(e.gamma) > 30; // 傾けると式が狂う。本物の針も引っかかる
  S.heading = S.heading == null ? norm(h) : norm(S.heading + diff(h, S.heading) * 0.25);
}
function onPos(p) {
  if (S.sim) return;
  S.raw = { lat: p.coords.latitude, lon: p.coords.longitude, acc: p.coords.accuracy };
  if (collect) collect.push(S.raw);
  if (S.origin && S.raw.acc <= 40) { S.pos = Core.toLocal(S.origin, S.raw.lat, S.raw.lon); if (recording) trail.push(S.pos); }
}
let wl = null;
async function wake() { try { wl = await navigator.wakeLock.request('screen'); } catch {} }
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { // 画面が隠れたら音を止める。戻って画面にさわると再開
    if (ac) { dim = true; fade(out, 0); setTimeout(() => document.hidden && ac.suspend(), FADE * 1000); }
    if (window.speechSynthesis) speechSynthesis.cancel();
  } else { audio(); if (S.on) wake(); }
});
// iPhoneの許可は「ボタンを押した瞬間」にしか出せないので、必ずボタンの処理から直接呼ぶ
function startSensors() {
  S.sim = false; S.err = ''; S.heading = null; S.tilt = false; $('sim').hidden = true;
  const D = window.DeviceOrientationEvent;
  if (!isSecureContext || !navigator.geolocation || !D) { S.err = 'この ひらきかたでは センサーが つかえない。\nスマホで、https の おきばから ひらくこと。'; return; }
  if (!S.on) {
    S.on = true;
    (D.requestPermission ? D.requestPermission() : Promise.resolve('granted')).then(r => {
      if (r !== 'granted') throw 0;
      addEventListener(ORI, onOri);
    }).catch(() => { S.on = false; S.err = 'ほういセンサーが きょかされなかった。\nページを ひらきなおし、「許可」を おすこと。'; });
  }
  if (S.watch == null) S.watch = navigator.geolocation.watchPosition(onPos, e => {
    if (e.code !== 1) return;
    navigator.geolocation.clearWatch(S.watch); S.watch = null; // 次に押したとき、もう一度たずねられるように
    S.err = 'いちの りようが きょかされなかった。\nスマホの せっていで いちじょうほうを 許可すること。';
  }, { enableHighAccuracy: true, maximumAge: 1000, timeout: 20000 });
  wake();
}
function startSim() { S.sim = true; S.err = ''; S.heading = 0; S.tilt = false; S.pos = { x: 0, y: 0 }; $('sim').hidden = false; }
const turn = d => { if (S.sim) S.heading = norm(S.heading + d); };
function step() { // 練習モードの1複歩。少しふらつく
  if (!S.sim) return;
  S.pos = add(S.pos, vec(S.heading + Math.random() * 8 - 4, 1.4));
  if (recording) trail.push(S.pos);
  sfx.blip();
}
hold($('sl'), () => turn(-5)); hold($('sr2'), () => turn(5)); hold($('sw'), step);
addEventListener('keydown', e => {
  if (!S.sim || e.target.tagName === 'INPUT') return;
  if (e.key === 'ArrowLeft') turn(-5); else if (e.key === 'ArrowRight') turn(5); else if (e.key === 'ArrowUp') step(); else return;
  e.preventDefault();
});

// 位置を ms のあいだ平均して誤差を減らす
async function sample(ms) {
  if (S.sim) { await sleep(ms); return { ...S.pos }; }
  collect = []; await sleep(ms);
  const a = collect.length ? collect : S.raw ? [S.raw] : []; collect = null;
  if (!a.length) { await say('いちが つかめない。\nそらの ひらけた ばしょで やりなおせ。'); throw QUIT; }
  const m = k => a.reduce((s, f) => s + f[k], 0) / a.length;
  return { lat: m('lat'), lon: m('lon') };
}
const here = async (ms = 1000) => { const p = await sample(ms); return S.sim ? p : Core.toLocal(S.origin, p.lat, p.lon); };

// ---------- 毎フレーム ----------
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000); last = now; t += dt;
  if (S.heading != null && !S.tilt) { nv += (diff(S.heading, nd) * 40 - nv * 6) * dt; nd = norm(nd + nv * dt); } // 針はばねのように揺れて止まる
  if (mapAuto) mapRot = norm(-nd);
  const al = view === compassView && aligned();
  if (al && !wasAligned) sfx.click();
  wasAligned = al;
  if (poll) poll(dt);
  px(0, 0, W, 260, PAL.k); view();
  if (bar > 0) { px(40, 250, 160, 6, PAL.d); px(40, 250, 160 * Math.min(1, bar), 6, PAL.g); }
  const st = !$('qn').textContent ? '' : S.tilt ? 'すいへいに もて！' : outside ? 'はんいの そと！ もどれ' : S.sim ? 'れんしゅう' : S.raw ? `GPS ±${Math.round(S.raw.acc)}m` : S.on ? 'GPS まち' : '';
  if ($('st').textContent !== st) $('st').textContent = st;
  requestAnimationFrame(frame);
}

// ---------- 共通の手順 ----------
const far = d => (save.pace ? `複歩 ${Math.max(1, Math.round(d / save.pace))}歩` : `${Math.round(d)}m`);
const holdFor = (fn, sec) => { let h = 0; return dt => (h = fn() ? h + dt : 0) >= sec && 'ok'; }; // fn が sec 秒つづけて成り立つまで待つ
async function monster(id) {
  const m = MON[id], first = !save.zukan[id], pv = view;
  save.zukan[id] = 1; store();
  mon = id; setView(monView); sfx.mon();
  await say(`${m.name}が あらわれた！`, first && m.what);
  await vsay('m_' + id);
  setView(pv);
}
// クエストの終わり。経験値、やり直しの回数と声かけ、レベルの解放をまとめて行う
async function finish(id, pass, msg) {
  const k = id + LV, top = save.lv[id] || 1, first = pass && !save.done[id];
  const xp = 10 + (pass ? 20 * LV : 0); save.xp += xp;
  if (!pass) {
    const n = save.tries[k] = (save.tries[k] || 0) + 1;
    if (LV === top) save.streak[id] = 0;
    store(); sfx.bad();
    await say(`${msg}\nけいけんち +${xp}（${n}回め）`);
    await vsay(n === 1 ? 'enc' + (seed & 1) : `f_${id}_${n === 2 ? 0 : 1}`); // 1回め＝はげまし 2回め＝コツ 3回め〜＝いっしょに確かめる
    return;
  }
  save.tries[k] = 0; save.done[id] = Math.max(save.done[id] || 0, LV);
  const up = LV === top && LV < 3 && (save.streak[id] = (save.streak[id] || 0) + 1) >= 2;
  if (up) { save.lv[id] = LV + 1; save.streak[id] = 0; }
  store(); sfx.fan();
  await say(`${msg}\nけいけんち +${xp}`);
  await vsay('pass');
  if (up) await vsay('up', `レベル${LV + 1}「${LVNAME[LV + 1]}」が ひらいた！`);
  else if (LV === top && LV < 3) await say(`もう1回 つづけて 合格すると、レベル${LV + 1}「${LVNAME[LV + 1]}」が ひらく。`);
  if (first) await say(NAZO[id]);
}
const NAZO = { // はじめて合格したときに1つだけ出す問い。答えは書かない
  happo: 'なぞの巻物：ま反対を むくと、はりと 盤の 矢印は どう 見える？\n「ふしぎの実験」が ひらいた。',
  mura: 'なぞの巻物：地図の 北と、はりの さす 北は、じつは すこし ずれている。\nなぜだろう？',
  hohaba: 'なぞの巻物：坂を のぼるとき、歩数は ふえる？ へる？\nこんど 坂で かぞえてみよ。',
  shira: 'なぞの巻物：5度 ずれて 100歩 歩くと、どれだけ はずれる？\n「ふしぎの実験」に あたらしい 実験が ひらいた。',
  kaeri: 'なぞの巻物：2回 まがって 歩いた 道を、一直線で 帰るには？\nレベル3で まっている。',
  sankaku: 'なぞの巻物：なぜ 120度ずつで 三角に なる？ 四角なら 何度ずつ？\nレベル3で たしかめよ。',
};
// 門番：前のクエストの問題を1問だけ。[問い, 正解, はずれ, はずれ]
const GATE = {
  mura: ['門番の 問い。\n赤い はりが さすのは？', '北', '南', 'じぶんの すすむ ほう'],
  hohaba: ['門番の 問い。\n整置で、地図の 北に あわせるのは？', '赤い はり', '白い はり', '黄色い 進行線'],
  shira: ['門番の 問い。\n複歩で かぞえるのは？', '右足が ついたとき だけ', '両足とも ぜんぶ', '大またの ときだけ'],
  kaeri: ['門番の 問い。\n盤を 度数に あわせた あと、つぎに やる ことは？', '体ごと まわって 赤を わくに 入れる', '目印へ むかって 歩きだす', 'もういちど 盤を まわす'],
  sankaku: ['門番の 問い。\n70度の 逆方位は？', '250度', '110度', '290度'],
};
async function gatekeeper(id) {
  const q = GATE[id];
  if (!q || !save.done[QUESTS[QUESTS.findIndex(x => x.id === id) - 1].id]) return;
  const opts = Core.shuffle(q.slice(1), Math.random);
  setView(titleView);
  if (opts[await ui(q[0], opts)] === q[1]) { sfx.ok(); save.xp += 5; store(); await say('せいかい。とおって よし！\nけいけんち +5'); }
  else { sfx.bad(); await say(`ちがう。こたえは「${q[1]}」だ。\nおぼえて とおれ。`); }
}
// 本陣から離れていたら、方位と歩数で呼び戻す（これも練習になる）
async function gather() {
  for (;;) {
    const p = await here(500), d = dist(p, O);
    if (d <= 12) return;
    setView(compassView);
    const r = await ui(`本陣から はなれている。\n本陣は ${r10(bearing(p, O))}度の ほうへ ${far(d)}。もどれ。`, ['もどった'], () => dist(S.pos, O) <= 8 && 'near');
    if (r === 'near') { sfx.chime(); return; }
  }
}
async function ready() {
  if (!save.pace) { await say('まず「歩はばの儀」で じぶんの 歩はばを はかれ。'); return false; }
  await gather(); return true;
}
// 範囲の外に出たら警報を鳴らしつづける
function rangeAlarm() { let a = 0; return dt => { outside = dist(S.pos, O) > SIZES[size].R; if (outside && (a -= dt) <= 0) { sfx.alarm(); a = 1.5; } }; }
// コンパスで向きを決める → しまって歩く → 止まって調べる。調べた場所を返す
// o.end=最後のボタンの文字 o.drum=太鼓 o.predict=先に予想させる方位 o.mark=目印をたずねる
// o.hide=歩行中はお告げを見せない o.vanish=お告げが10秒で消える o.sp=声で読む文
async function goAndDig(s, o = {}) {
  const end = o.end || 'ここを しらべる', drum = o.drum !== false, go = 'しゅっぱつ（コンパスを しまう）';
  setView(compassView);
  if (o.predict != null) { // 盤を回す前に、だいたいの方向を体で予想する
    await ui(`${s}\nまず 予想。${o.predict}度は どっちだ？\nスマホを その ほうへ むけて おせ。`, ['こっちだ！']);
    const e = Math.round(Math.abs(diff(S.heading, o.predict)));
    if (e <= 30) { sfx.ok(); save.xp += 3; }
    await say(e <= 30 ? `いい かんだ！ ずれは ${e}度。けいけんち +3\nつぎは 盤で 正かくに あわせよ。` : `${e}度 ずれている。\n盤を まわして たしかめよ。`);
  }
  speak(o.sp || s);
  for (let seen = false, marked = !o.mark, cue = false; ;) {
    setView(compassView); recording = false;
    if (o.vanish && seen) await ui('お告げは きえた。\nおぼえた とおりに すすめ。', [go]);
    else if (o.vanish) { let w = 0; seen = true; if (await ui(s + '\n（10びょうで きえる）', [go], dt => (w += dt) > 10 && 'gone') === 'gone') continue; }
    else await ui(s, [go]);
    if (!marked) { // 顔を上げて目印を決めたかを一拍おいて確かめる
      marked = true;
      if (await ui('進行線の さきに、目印は 何が 見える？', ['木や 草', 'たてものや 人が つくった もの', '地面の もの', 'なにも ない']) === 3) await say('目印が なければ、相棒に さきに 立ってもらえ。\nそれも むりなら、みじかく くぎって 何度も はかりなおす。');
    }
    setView(walkView); recording = true;
    if (!cue) { cue = true; speak(VOICE.walk, 'walk'); }
    if (await ui((o.hide ? 'お告げは コンパスを 見るときだけ。\n' : s + '\n') + '目印を きめ、かおを あげて 歩け。', ['とまって コンパスを 見る', end], rangeAlarm()) === 1) break;
  }
  recording = false; setView(digView);
  if (drum) sfx.drum();
  $('btns').replaceChildren(); showText(drum ? 'ザッ… ザッ… ザッ…' : 'しるしを つけている…');
  return here(drum ? 3000 : 1000);
}
// 声で出題し、言われた方位へ体を向けて止まる。o: tol=向きの幅 lim=制限時間 hold=止まる秒数 key=声のキー also=追加の条件
async function faceQuest(s, sp, target, o) {
  $('btns').replaceChildren(); showText(s); bar = 0;
  await speak(sp, o.key); // 時間は声が言いおわってから数える
  let holdT = 0, opp = 0, time = 0;
  return ui(s, [['もういちど きく', () => speak(sp, o.key), true]], dt => {
    time += dt;
    const e = S.heading == null || S.tilt ? 999 : Math.abs(diff(S.heading, target));
    holdT = e <= o.tol && (!o.also || o.also()) ? holdT + dt : 0;
    opp = time > 2 && Math.abs(e - 180) <= 20 ? opp + dt : 0;
    bar = holdT / o.hold;
    return holdT >= o.hold ? 'ok' : opp >= 3 ? 'opp' : time > o.lim ? 'time' : null;
  }).finally(() => { bar = 0; });
}
// 調べた結果。結果を見る前に、自分でずれ方を予想させる
async function digResult(S0, T, P, noHint) {
  const guess = await ui('しらべる まえに 予想せよ。\nどう ずれたと おもう？', ['ぴったりだ', '右に ずれた', '左に ずれた', '歩数が ちがう']);
  const e = dist(P, T), tr = Core.tier(e), m = Math.round(e), hit = guess === Core.category(S0, T, P);
  if (hit) { save.xp += 5; store(); }
  const eye = hit ? '\n予想が あたった。目利きだ！ けいけんち +5' : '';
  if (tr) { setView(chestView); tr === 2 ? sfx.chest() : sfx.ok(); await say(`${tr === 2 ? 'なんと たからばこを みつけた！' : '小さな メダルを みつけた。'}\n（ごさ ${m}m）${eye}`); return tr; }
  sfx.bad(); await say(`なにも みつからなかった…\n（ごさ ${m}m）${eye}`);
  const d = Core.diagnose(sub(T, S0), sub(P, S0));
  if (d) await monster(d);
  if (!noHint) await say(`たからは ここから ${DIR8[Core.dir8(bearing(P, T))]}へ ${far(e)}の ところだった。`);
  return 0;
}
async function showScroll(data, ...lines) { scr = data; setView(scrollView); await say('足あとの 巻物だ。上が 北。\n旗＝出発 ✕＝目的地 ○＝しるしを つけた 場所', ...lines); }

// ---------- クエスト ----------
// はじめてのときだけ：説明を読ませず、3つの操作を実際にやらせて通す
async function touchIntro() {
  const nearRed = () => { if (!tap) return false; const [x, y] = pol(-nd, 30); return Math.hypot(tap.x - x, tap.y - y) < 34; };
  let w = 0; tap = null; hl = 'needle';
  await ui('これが プレートコンパス。\n赤い はりに ゆびで さわれ。', [], dt => (nearRed() || (w += dt) > 20) && 'ok'); // 20秒で先へ（さわれない人のため）
  sfx.ok(); await say('そう。赤い はりは いつも 北を さす。白い ほうは 南だ。');
  hl = 'bezel'; await ui('まわりの 輪は 回転盤。ゆびで まわして、\nE（90度）を 黄色い 矢印の ねもとに あわせよ。', [], holdFor(() => Math.abs(diff(bez, 90)) < 4, 0.6));
  sfx.ok(); hl = 'shed'; await ui('こんどは スマホごと 体を まわし、\n赤い はりを 盤の 矢印の わくに 入れよ。', [], holdFor(aligned, 1));
  sfx.ok(); hl = '';
  await say('いま おまえは 90度、東を むいている。\nN＝北 0度、E＝東 90度、S＝南 180度、W＝西 270度。', 'コツ。スマホは すいへいに。鉄や じしゃくから はなす。はりが とまるまで まつ。');
}

async function qHappo() {
  setView(compassView);
  if (!save.done.happo) await touchIntro();
  const c = [{ lim: 30, tol: 20, hold: 3, need: 4 }, { lim: 10, tol: 15, hold: 2, need: 6 }, { lim: 5, tol: 15, hold: 1, need: 8 }][LV - 1];
  await say(`八方の ほこらが めざめる。\n声が つげる 方位へ 体ごと むき、${c.hold}びょう とまれ。`, `1問 ${c.lim}びょう。8問中 ${c.need}問で 合格だ。`);
  const r = Core.rng(seed + 1), names = LV === 1 ? [0, 2, 4, 6, 8, 10, 12, 14] : [...DIR16.keys()];
  const qs = Core.shuffle(names, r).slice(0, 4).map(i => ({ label: DIR16[i], deg: i * 22.5, key: 'h' + i, ans: `${i * 22.5}度` }));
  for (let i = 0; i < 4; i++) { const d = Math.floor(r() * 36) * 10; qs.push({ label: `${d}度`, deg: d, key: 'd' + d, ans: `${DIR8[Core.dir8(d)]}の あたり` }); }
  let ok = 0;
  for (let i = 0; i < 8 && ok + 8 - i >= c.need; i++) { // もう合格にとどかなくなったら、そこで終わる
    const q = qs[i], res = await faceQuest(`${i + 1}/8　「${q.label}」を むけ！`, q.label, q.deg, { ...c, key: q.key });
    if (res === 'ok') { ok++; sfx.ok(); await sleep(500); }
    else if (res === 'opp') await monster('shirobari');
    else { sfx.bad(); await say(`じかんぎれ。「${q.label}」は ${q.ans}だ。`); }
  }
  await finish('happo', ok >= c.need, ok >= c.need ? `${ok}問 せいかい。ほこらの ふういんが とけた！` : `${ok}問 せいかい。${c.need}問で 合格だ。`);
}

async function qMura() {
  const r = Core.rng(seed + 2), b0 = Math.floor(r() * 12) * 30, c = { tol: 25, lim: 30, hold: 3 };
  land = [{ s: 'tower', n: '塔（赤い やね）' }, { s: 'pond', n: '池（青）' }, { s: 'forest', n: '森（みどり）' }];
  land.forEach((l, i) => { l.b = norm(b0 + i * 120 + Math.floor(r() * 5) * 10 - 20); l.d = 62 + r() * 18; });
  mapAuto = false; mapRot = norm(-(S.heading || 0) + 60 + r() * 240); setView(mapView);
  const off = () => Math.abs(diff(mapRot, -S.heading)); // 地図の北と針のずれ
  if (!save.done.mura) await say('ここは さかさまの村。霧で なにも 見えない。\nたよりは 地図と コンパスだけ。', '地図の 青い 線は「磁北線」。矢の さきが 北だ。', 'ゆびで 地図を まわし、磁北線と はりを かさねよ。\n地図の 北に 赤い はりを むける。これが「整置」だ。');
  let miss = 0;
  for (;;) {
    await ui('地図を ゆびで まわして 整置せよ。', ['できた']);
    if (off() <= 15) break;
    miss++;
    if (off() >= 165) await monster('sakasa'); else { sfx.bad(); await say('まだ ずれている。\n磁北線と はりを ぴったり かさねよ。'); }
  }
  sfx.ok(); mapAuto = LV < 3;
  await say('整置 できた。\n地図で 右に ある ものは、ほんとうに 右に ある。', LV < 3 ? 'ここからは 地図が 北を むいたまま ついてくる。\n体ごと まわり、声が つげる ものを 黄色い 矢印の さきに とらえよ。' : '達人の 試練。地図は もう ついてこない。\n体を まわすたびに、ゆびで 整置しなおせ。');
  let ok = 0;
  for (const i of Core.shuffle([0, 1, 2], r)) {
    const l = land[i];
    setView(mapView);
    if (await faceQuest(`「${l.n}」の ほうを むけ！`, l.n, l.b, { ...c, also: LV === 3 && (() => off() <= 20) }) !== 'ok') { sfx.bad(); await say('じかんぎれ。\n地図の 上に きた ものが、目の まえに ある ものだ。'); continue; }
    sfx.ok();
    if (LV === 1) { ok++; await say('見えた！\n霧の むこうに たしかに ある。'); continue; }
    // レベル2〜：その方位を、盤を使って度数で測る
    setView(compassView);
    await ui(`むきは その まま。「${l.n}」の 方位を はかれ。\n盤を まわして 赤い はりを わくに 入れ、進行線の 度数を よむ。`, ['よんだ']);
    const h = S.heading, a = await askNumber('何度だった？', 0, 360);
    if (Math.abs(diff(a, h)) <= 15) { ok++; sfx.ok(); await say(`よし。${Math.round(h)}度の あたりだ。`); } else { sfx.bad(); await say(`ちがう。いまの むきは ${r10(h)}度の あたりだった。\nよむのは、黄色い 進行線の ねもとの 度数だ。`); }
  }
  mapAuto = false;
  await finish('mura', miss <= 2 && ok >= 2, ok >= 2 ? '村人たちが 霧の なかから あらわれた。' : `3つの うち ${ok}つ。2つで 合格だ。`);
}

async function qHohaba() {
  await gather(); setView(walkView);
  if (LV > 1) { // レベル2〜：音は鳴らない。自分の歩数だけで決まった距離を歩く
    if (!save.pace) { await say('まず レベル1で じぶんの 歩はばを はかれ。'); return; }
    const D = [25, 35, 45][size] + (LV === 3 ? 3 : 0), n = LV === 3 ? 2 : 1;
    await say(`歩数だけを たよりに、きまった きょりを 歩く。\n音は ならない。${LV === 3 ? '行きと 帰りの 2回。' : ''}`, LV === 2 ? `おまえの 複歩 1歩は ${save.pace.toFixed(2)}m。\n何歩 歩けば よいか、先に 計算せよ。` : '歩はばは おぼえているな？ 何歩 歩けば よいか、計算せよ。');
    let ok = 0;
    for (let k = 0; k < n; k++) {
      await ui(`${k ? 'こんどは 出発点へ もどる。おなじく ' : ''}${D}m 先で とまれ。`, ['しゅっぱつ']);
      const A = await here();
      await ui('右足を かぞえながら 歩け…', ['ここだ！']);
      const d = dist(await here(1500), A), e = Math.abs(d - D);
      if (e <= 8) { ok++; sfx.ok(); await say(`${Math.round(d)}m 歩いていた（めあて ${D}m）。よし！`); }
      else { sfx.bad(); await say(`${Math.round(d)}m 歩いていた（めあて ${D}m）。`); if (Math.abs(d / D - 1) > 0.3) await monster('hosuu'); }
    }
    await finish('hohaba', ok === n, ok === n ? '歩数で きょりを はかれた。' : 'ずれが 8m いないで 合格だ。');
    return;
  }
  const D = [30, 50, 50][size];
  await say('歩はばの儀。じぶんの 歩はばを 知る。', '右足が 地面に つくたびに 1、2、3…と かぞえる。\nこれを「複歩（ふくほ）」という。', `すきな ほうへ まっすぐ 歩け。\n${D}m すすむと 音が なる。そこで とまれ。行きと 帰りの 2回 はかる。`);
  let total = 0;
  for (const k of [0, 1]) {
    await ui(k ? 'こんどは きた 道を もどる。\n1から かぞえなおしだ。' : 'じゅんびは いいか。', ['しゅっぱつ']);
    const A = await here();
    await ui('右足を かぞえながら 歩け…', [], () => dist(S.pos, A) >= D && 'go');
    sfx.chime();
    total += await askNumber('とまれ！\n複歩で 何歩だった？', 5, 300);
  }
  const pace = 2 * D / total;
  if (pace < 0.9) return finish('hohaba', false, `複歩 1歩が ${pace.toFixed(2)}m。みじかすぎる。\n両足を かぞえなかったか？`);
  if (pace > 2.2) return finish('hohaba', false, `複歩 1歩が ${pace.toFixed(2)}m。ながすぎる。\nかぞえわすれが ないか？`);
  save.pace = pace;
  await finish('hohaba', true, `おまえの 複歩 1歩は ${pace.toFixed(2)}m。\n100m は ${Math.round(100 / pace)}歩だ。おぼえておけ。`);
}

async function qShira() {
  if (!(await ready())) return;
  setView(compassView);
  if (!save.done.shira) {
    hl = 'bezel'; await say('宝への 道は お告げが しめす。\n1. 回転盤を まわし、お告げの 度数を 黄色い 進行線に あわせる。');
    hl = 'shed'; await say('2. 体ごと まわり、赤い はりを 盤の 矢印の わくに 入れる。');
    hl = 'arrow'; await say('3. 進行線の さきに 目印を きめ、コンパスを しまって 歩く。\n歩数は じぶんで かぞえる。ここだと おもったら しらべよ。');
    hl = '';
  }
  const { L, R: range } = SIZES[size], lines = [], xs = [], os = [];
  let pass, msg; trail = [];
  if (LV === 1) {
    const T = Core.targets(seed + 3, 3, L, range * 0.85); let found = 0;
    for (let i = 0; i < 3; i++) {
      const S0 = await here(), o = Core.oracle(S0, T[i], save.pace);
      const P = await goAndDig(`お告げ ${i + 1}/3\n「${o.brg}度の ほうへ 複歩 ${o.n}歩」`, { predict: i ? null : o.brg, mark: !i, sp: `${o.brg}度の ほうへ、ふくほ ${o.n}歩` });
      lines.push([S0, o.target]); xs.push(o.target); os.push(P);
      if (await digResult(S0, o.target, P)) found++;
    }
    pass = found >= 2; msg = `3つの うち ${found}つ みつけた。${pass ? '' : '2つで 合格だ。'}`;
  } else { // レベル2〜：区間がつづく。きょりはメートルで、歩数は自分で計算
    const T = Core.targets(seed + 3, LV, L * 0.7, range * 0.85), parts = [];
    let p = await here();
    for (const q of T) { const b = r10(bearing(p, q)), d = Math.max(10, Math.round(dist(p, q) / 5) * 5), nx = add(p, vec(b, d)); parts.push(`${b}度へ ${d}m`); lines.push([p, nx]); p = nx; }
    const s = `お告げ（${LV}区間。歩数は 自分で 計算）\n「${parts.join('、つぎに ')}」`;
    const P = await goAndDig(s, { hide: true, vanish: LV === 3, predict: LV === 2 ? r10(bearing(lines[0][0], lines[0][1])) : null, sp: parts.join('、つぎに ') });
    xs.push(p); os.push(P);
    pass = (await digResult(lines[LV - 1][0], p, P, LV === 3)) > 0; msg = pass ? 'お告げの 場所に たどりついた！' : 'ごさ 15m いないで 合格だ。';
  }
  await showScroll({ trail, lines, xs, os, flag: lines[0][0] });
  await finish('shira', pass, msg);
}

async function qKaeri() {
  if (!(await ready())) return;
  const r = Core.rng(seed + 5), { L } = SIZES[size], b = Math.floor(r() * 36) * 10, back = a => norm(a + 180);
  setView(compassView);
  await say(['霧の ほこらへ おつかいだ。\n行きは お告げどおり。帰りの 方位は じぶんで かんがえよ。', '霧の ほこらへ、2区間の おつかいだ。\n帰りは きた 道を ぎゃくに たどる。方位は じぶんで かんがえよ。', '霧の ほこらへ、直角に まがる 2区間の おつかいだ。\n帰りは 一直線の 近道。方位も きょりも じぶんで きめよ。'][LV - 1]);
  const n = Math.max(1, Math.round(L / save.pace)), d2 = Math.round(L * 0.7 / 5) * 5;
  const legs = LV === 1 ? [{ b, d: n * save.pace, s: `${b}度の ほうへ 複歩 ${n}歩` }]
    : [b, norm(b + (LV === 3 ? (r() < 0.5 ? 90 : 270) : 60 + Math.floor(r() * 7) * 10))].map(a => ({ b: a, d: d2, s: `${a}度の ほうへ ${d2}m` }));
  const S0 = await here(), lines = [], os = []; let p = S0; trail = [];
  for (const [k, l] of legs.entries()) {
    const nx = add(p, vec(l.b, l.d)); lines.push([p, nx]); p = nx;
    os.push(await goAndDig(`行き ${k + 1}/${legs.length}\n「${l.s}」`, { end: k < legs.length - 1 ? 'かどに ついた' : 'ここを しらべる', drum: k === legs.length - 1, sp: l.s }));
  }
  const e1 = Math.round(dist(os[os.length - 1], p));
  if (Core.tier(e1)) { setView(chestView); sfx.chest(); await say(`ほこらを みつけた！\n（ごさ ${e1}m）`); } else { sfx.bad(); await say(`ほこらは 見つからなかった…（ごさ ${e1}m）\nだが、ここから 帰ろう。`); }
  const out = legs.map(l => l.s).join(' → ');
  if (LV === 1) os.push(await goAndDig(`帰り\n行きは ${b}度だった。ま反対は 何度？\n歩数は おなじ ${n}歩。`));
  else if (LV === 2) {
    os.push(await goAndDig(`帰り 1/2\n行きは「${out}」。\nぎゃくに たどれ。まず さいごの 区間を もどる。`, { end: 'かどに ついた', drum: false }));
    os.push(await goAndDig(`帰り 2/2\n行きは「${out}」。\nのこりの 区間を もどれ。`));
  } else {
    await showScroll({ trail: [], lines, xs: [p], os: [], flag: S0 }, `行きは「${out}」。\nこの 図から、一直線で 帰る 方位と きょりを 見つもれ。`);
    os.push(await goAndDig('帰り\n一直線で 出発点（旗）へ。\n方位も きょりも じぶんで きめよ。', { hide: true }));
  }
  const e2 = dist(os[os.length - 1], S0), pass = e2 <= 15;
  await showScroll({ trail, lines, xs: [p], os, flag: S0 }, `出発点との ずれは ${Math.round(e2)}m。`);
  const ans = LV === 1 ? `帰りは ${back(b)}度。180を たすか ひく。これが「逆方位」だ。` : LV === 2 ? `帰りは ${back(legs[1].b)}度 → ${back(legs[0].b)}度だった。` : `近道は ${r10(bearing(p, S0))}度へ およそ ${Math.round(dist(p, S0))}mだった。`;
  if (!pass) { const o = os[os.length - 2], d = dist(os[os.length - 1], S0) > dist(o, S0) * 1.4 ? 'abekobe' : LV === 1 ? Core.diagnose(sub(S0, o), sub(os[os.length - 1], o)) : null; if (d) await monster(d); }
  await finish('kaeri', pass, `${pass ? 'ぶじに 帰りついた！' : '15m いないで 合格だ。'}\n${ans}`);
}

async function qSankaku() {
  if (!(await ready())) return;
  const r = Core.rng(seed + 6), sides = LV === 3 ? (r() < 0.5 ? 4 : 5) : 3, shape = { 3: '正三角形', 4: '正方形', 5: '正五角形' }[sides];
  const n = Math.max(1, Math.round(SIZES[size].L * 3 / sides / save.pace)), d = n * save.pace;
  const b0 = LV === 1 ? (word ? Math.floor(r() * 36) * 10 : 0) : 10 + Math.floor(r() * 35) * 10; // レベル3では b0 を見せない
  const bs = [...Array(sides).keys()].map(k => norm(b0 + k * 360 / sides));
  setView(compassView);
  await say(...[
    ['三角の 結界を はる。\n3つの 方位へ おなじ 歩数ずつ 歩き、出発点に もどる。', `方位は ${bs.join('度 → ')}度。それぞれ 複歩 ${n}歩。\nぴたりと もどれば 結界は とじる。`],
    [`三角の 結界を はる。右まわりの 正三角形、1辺は 複歩 ${n}歩。`, `さいしょの 方位は ${b0}度。\nあとの 2つは じぶんで 計算せよ。`],
    [`達人の 試練。${shape}の 結界を はれ。1辺は 複歩 ${n}歩。`, '方位は さいしょから ぜんぶ じぶんで きめよ。\nかどごとに 何度 まわれば、もとの 場所に もどれる？'],
  ][LV - 1]);
  const S0 = await here(), os = [], lines = []; trail = [];
  if (LV < 3) for (let k = 0, p = S0; k < 3; k++) { const nx = k < 2 ? add(p, vec(bs[k], d)) : S0; lines.push([p, nx]); p = nx; }
  for (let k = 0; k < sides; k++) {
    const s = LV === 1 || (LV === 2 && !k) ? `${k + 1}本め\n「${bs[k]}度の ほうへ 複歩 ${n}歩」` : `${k + 1}本め（${sides}本中）\n複歩 ${n}歩。方位は じぶんで きめよ。`;
    os.push(await goAndDig(s, { end: k < sides - 1 ? 'かどに ついた' : 'ここを しらべる', drum: k === sides - 1, predict: LV < 3 && !k ? bs[0] : null, sp: LV === 1 || !k ? s : null }));
  }
  const gap = dist(os[sides - 1], S0), pass = gap <= 15;
  await showScroll({ trail, lines, xs: [], os, flag: S0 }, `出発点との すきまは ${Math.round(gap)}m。`);
  const ans = LV === 1 ? '' : LV === 2 ? `\n方位は ${bs.join('度 → ')}度だった。120ずつ たす。` : `\n${shape}は、かどごとに ${360 / sides}度ずつ まわる。`;
  await finish('sankaku', pass, (pass ? (gap <= 8 ? '結界は ぴたりと とじた！' : '結界は とじた。') : '結界は とじなかった。15m いないで 合格だ。') + ans);
}

const QUESTS = [
  { id: 'happo', name: '1 八方のほこら', fn: qHappo },
  { id: 'mura', name: '2 さかさまの村', fn: qMura },
  { id: 'hohaba', name: '3 歩はばの儀', fn: qHohaba },
  { id: 'shira', name: '4 しらべる勇者', fn: qShira },
  { id: 'kaeri', name: '5 帰り道', fn: qKaeri },
  { id: 'sankaku', name: '6 三角の結界', fn: qSankaku },
];

// ---------- ふしぎの実験（体験してから種明かし） ----------
async function labNeedle() {
  setView(compassView);
  await say('ふしぎの実験「はりを くるわせる もの」', 'スマホを すいへいに もち、うごかさずに いる。\nそこへ 鉄の もの（はさみ、水とう、じてんしゃ）や べつの スマホを、ゆっくり 近づけよ。');
  const h0 = S.heading; let mx = 0;
  await ui('はりは どうなる？\n（下の みどりの 棒が、はりの ふれた 大きさ）', ['たねあかし'], () => { mx = Math.max(mx, Math.abs(diff(S.heading, h0))); bar = mx / 90; });
  await say(`はりは さいだい ${Math.round(mx)}度 ふれた。`, 'はりは 小さな じしゃく。鉄や、電気の ながれる ものに ひっぱられる。\nだから はかる ときは、鉄や スマホから はなれる。本物の コンパスも おなじだ。');
}
async function labFive() {
  setView(compassView);
  await say('ふしぎの実験「5度の ずれ」', '60度へ すすむ つもりが、盤が 65度に なっていた。\nたった 5度の ずれだ。');
  const a = await askNumber('複歩 100歩 すすんだとき、\n正しい 場所から 何歩ぶん はずれる？', 0, 100);
  await say(`こたえは およそ 9歩ぶん。（おまえの 予想は ${a}歩）`, '20歩なら 2歩ぶんで すむ。ずれは 歩くほど ひろがる。\nだから とちゅうで とまって、何度も はかりなおすのだ。', 'ためしてみよ。盤を 60に して 目印を きめ、つぎに 65に して もういちど。\n目印は どれだけ ずれた？');
}
const LABS = [{ name: 'はりを くるわせる もの', need: 'happo', fn: labNeedle }, { name: '5度の ずれ', need: 'shira', fn: labFive }];

async function zukan() {
  const ids = Object.keys(MON);
  hudQ('しくじり図鑑');
  for (let i = 0; ; i = (i + 1) % ids.length) {
    const m = MON[ids[i]], seen = save.zukan[ids[i]];
    mon = seen ? ids[i] : null; setView(monView);
    if (await ui(seen ? `${m.name}\n${m.what}\nたおしかた：${VOICE['m_' + ids[i]]}` : '？？？\nまだ であっていない。', [`つぎ（${i + 1}/${ids.length}）`, 'もどる'])) return;
  }
}

async function setup() {
  hudQ('めざめの儀');
  if (S.sim) { size = 0; setView(compassView); await say('れんしゅうモードだ。\n下の ボタンで むきを かえ、歩く。（パソコンは 矢印キー）'); return; }
  setView(fig8View);
  await say('やくそく。\nとまって 見る。しまって 歩く。\n2人ぐみで、ひとりは まわりを 見はる。', 'めざめの儀を はじめる。\nスマホを 鉄や じしゃくから はなし、大きく 8の字に 3回 ふれ。はりが 北を おもいだす。');
  for (let k = 0; ; k++) {
    await ui('8の字に ふったら おせ。', ['ふった！']);
    let w = 0;
    const r = await ui('はりの こえを きいている…', [], dt => (w += dt, S.err ? 'err' : S.heading != null ? 'ok' : w > 10 ? 'none' : null));
    if (r === 'err') { await say(S.err); throw QUIT; }
    if (r === 'none') { await say('ほういセンサーの しらせが とどかない。\nこの スマホでは れんしゅうモードで あそぼう。'); throw QUIT; }
    if (S.acc == null || S.acc <= 25 || k) break;
    await say('まだ はりが ふらついている。\nもういちど 8の字に ふれ。');
  }
  setView(compassView);
  await say('はりが めざめた。\nつぎは 本陣（ほんじん）を きめる。ひろばの まんなかに 立て。');
  for (;;) {
    await ui('ひろばの まんなかに ついたら おせ。\n（右上の GPSの ごさが 小さいほど よい）', ['ここを 本陣に する']);
    if (S.err) { await say(S.err); throw QUIT; }
    if (!S.raw) { await say('まだ いちが つかめない。\nそらの ひらけた ばしょで すこし まて。'); continue; }
    if (S.raw.acc > 25 && await ui(`GPSの ごさが 大きい（±${Math.round(S.raw.acc)}m）。`, ['すこし まつ', 'このまま すすむ']) === 0) continue;
    break;
  }
  sfx.drum(); $('btns').replaceChildren(); showText('本陣を しるしている…');
  S.origin = await sample(3000); S.pos = { x: 0, y: 0 };
  size = await ui('ひろばの 広さは？', ['小（本陣から 40m まで）', '中（本陣から 65m まで）', '大（本陣から 100m まで）']);
  await say('じゅんびは ととのった。\n霧の むこうへ、いざ！');
}

const status = () => `${rank()}の 勇者 Lv${heroLv()}　けいけんち ${save.xp}`;
async function questMenu() {
  for (;;) {
    hudQ('クエスト', true); setView(titleView); recording = false; mapAuto = false; hl = '';
    const items = QUESTS.map(q => `${'★'.repeat(save.done[q.id] || 0)}${'☆'.repeat(3 - (save.done[q.id] || 0))} ${q.name}`);
    const labs = LABS.filter(l => save.done[l.need]);
    const extra = [...(labs.length ? [`ふしぎの実験（${labs.length}）`] : []), 'あいことばを 入れる（班で おなじ 課題）', 'しくじり図鑑', `声：${save.voice ? 'あり' : 'なし'}（おすと きりかえ）`];
    const r = await ui(`${status()}${save.pace ? `　1歩 ${save.pace.toFixed(2)}m` : ''}\nどの クエストに いどむ？${word ? `　あいことば ${word}` : ''}`, [...items, ...extra]);
    const x = extra[r - QUESTS.length] || '';
    try {
      if (x.startsWith('ふしぎ')) { hudQ('ふしぎの実験'); const k = await ui('どの 実験を する？', [...labs.map(l => l.name), 'もどる']); if (labs[k]) await labs[k].fn(); }
      else if (x.startsWith('あいことば')) word = await askNumber('あいことばの 数字を 入れよ（1〜9999）。\n0 で けす。', 0, 9999);
      else if (x.startsWith('しくじり')) await zukan();
      else if (x.startsWith('声')) { save.voice = !save.voice; store(); }
      else {
        const q = QUESTS[r], top = save.lv[q.id] || 1;
        LV = top > 1 ? 1 + await ui(`${q.name}\nどの レベルで いどむ？`, [1, 2, 3].slice(0, top).map(n => `レベル${n}　${LVNAME[n]}`)) : 1;
        await gatekeeper(q.id);
        for (let again = true; again;) { // 何回でもやり直せる
          seed = word || (Math.random() * 1e9 | 0);
          hudQ(`${q.name} Lv${LV}`);
          await q.fn();
          setView(titleView);
          again = await ui(`${status()}\nもういちど いどむ？ やりなおすほど けいけんちが たまる。`, ['もういちど', 'クエストを えらぶ']) === 0;
        }
      }
    } catch (e) { if (e !== QUIT) throw e; }
  }
}

// 扉。ここのボタンが「最初のタッチ」になり、音の装置を作る
async function door() {
  hudQ(''); setView(doorView);
  const D = window.DeviceOrientationEvent, ask = D && D.requestPermission, go = () => audio(true);
  if (ask) cv.onclick = () => D.requestPermission().then(r => { if (r === 'granted') addEventListener(ORI, onDoor); }).catch(() => {}); // iPhoneは さわった時にしか 許可を求められない
  else if (D) addEventListener(ORI, onDoor);
  for (;;) {
    const rec = save.xp || save.pace || Object.keys(save.done).length || Object.keys(save.zukan).length;
    const r = await ui(`まよいの霧が 村を つつんだ。\n道を しめせるのは、\nはりを 読める 勇者だけ。${rec ? `\n${rank()}の 勇者 Lv${heroLv()}` : ''}${ask ? '\n（コンパスに さわると めざめる）' : ''}`,
      rec ? [['▶ つづきから', go], ['はじめから（きろくを けす）', go]] : [['▶ はじめる', go]]);
    if (!rec || r === 0) break;
    if (await ui('これまでの きろくを すべて けして、はじめから やりなおす。\n（けいけんち・レベル・図鑑・歩はば。もとには もどせない）', ['やめておく', 'けして はじめる']) === 1) {
      Object.assign(save, { pace: 0, zukan: {}, xp: 0, done: {}, lv: {}, streak: {}, tries: {} }); store(); // 声のあり・なしは残す
      break;
    }
  }
  cv.onclick = null; removeEventListener(ORI, onDoor);
}
async function main() {
  await door();
  for (;;) {
    try {
      hudQ(''); setView(titleView);
      const r = await ui(`コンパスクエスト\n〜まよいの霧と しらべる勇者〜\n${status()}`, [['そとで ぼうけん（センサーを つかう）', startSensors], ['れんしゅうモード（つくえの 上）', startSim], 'しくじり図鑑']);
      if (r === 2) { await zukan(); continue; }
      if (r === 0 && S.err) { await say(S.err); continue; }
      prep = true;
      try { await setup(); } finally { prep = false; }
      await questMenu();
    } catch (e) {
      if (e === QUIT) continue;
      console.error(e);
      try { await ui(`エラーが おきた：${e.message}`, ['タイトルへ']); } catch {}
    }
  }
}

window.CQ = { S, save, get bez() { return bez; }, get mapRot() { return mapRot; }, get land() { return land; } }; // 動作確認でのぞくための窓
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js'); // 電波なしでも動くよう保存
requestAnimationFrame(frame);
main();
})();
