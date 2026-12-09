'use strict';
(() => {
const { norm, diff, vec, add, sub, dist, bearing } = Core;
const $ = id => document.getElementById(id);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const cv = $('cv'), g = cv.getContext('2d');
const W = 240, CX = 120, CY = 160, R = 86;
const PAL = { k: '#000', w: '#fcfcfc', r: '#e4382c', b: '#3c78f0', g: '#38b048', y: '#f8c830', s: '#9098a0', d: '#505860', p: '#9858d0', n: '#905020', f: '#f8c8a0', h: '#b08040', u: '#c8b070', l: '#304878' };
const SIZES = [{ L: 25, R: 40 }, { L: 40, R: 65 }, { L: 60, R: 100 }]; // L=1区間の長さ R=本陣からの範囲（m）
const DIR8 = ['北', '北東', '東', '南東', '南', '南西', '西', '北西'];
const O = { x: 0, y: 0 }; // 本陣
const QUIT = Symbol('quit');

// ---------- 記録（スマホの中に保存） ----------
const save = { pace: 0, clear: {}, best: {}, zukan: {} };
try { Object.assign(save, JSON.parse(localStorage.getItem('cq') || '{}')); } catch {}
const store = () => { try { localStorage.setItem('cq', JSON.stringify(save)); } catch {} };
const record = (id, v, hi) => { const b = save.best[id]; if (b == null || (hi ? v > b : v < b)) save.best[id] = v; store(); };

// ---------- 状態 ----------
const S = { sim: true, on: false, watch: null, heading: null, acc: null, tilt: false, raw: null, origin: null, pos: { x: 0, y: 0 }, err: '' };
let size = 0, word = 0, seed = 1;
let t = 0, nd = 0, nv = 0, bez = 0, wasAligned = false; // nd=針が示している向き bez=回転盤の読み
let view = () => {}, hl = '', bar = 0, outside = false, mon = null, scr = null;
let mapRot = 0, mapAuto = false, land = [];
let trail = [], recording = false, collect = null;
let pend = null, poll = null;

// ---------- 音 ----------
let ac = null;
function audio() {
  if (!ac) {
    const A = window.AudioContext || window.webkitAudioContext;
    if (!A) return;
    ac = new A();
    if (navigator.audioSession) navigator.audioSession.type = 'playback'; // iPhoneの消音スイッチでも鳴らす
  }
  if (ac.state === 'suspended') ac.resume();
}
addEventListener('pointerdown', audio, true);
addEventListener('keydown', audio, true);
function beep(f, d = 0.08, at = 0, type = 'square', v = 0.07) {
  if (!ac) return;
  const o = ac.createOscillator(), gn = ac.createGain(), s = ac.currentTime + at;
  o.type = type; o.frequency.value = f; gn.gain.value = v;
  o.connect(gn).connect(ac.destination); o.start(s); o.stop(s + d);
}
const tune = (fs, d = 0.12) => fs.forEach((f, i) => beep(f, d, i * d));
const sfx = {
  blip: () => beep(880, 0.02, 0, 'square', 0.03),
  click: () => beep(1500, 0.04),
  ok: () => tune([523, 659, 784]),
  fan: () => tune([523, 523, 523, 659, 784, 1047], 0.13),
  bad: () => tune([220, 165], 0.2),
  mon: () => tune([196, 185, 175, 165, 156], 0.09),
  alarm: () => tune([988, 740, 988, 740], 0.1),
  drum: () => { for (let i = 0; i < 12; i++) beep(90, 0.06, i * 0.25, 'triangle', 0.25); },
  chime: () => { tune([1047, 1319, 1568, 2093], 0.15); navigator.vibrate && navigator.vibrate(400); },
};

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
function text(str, cx, cy, c) {
  const gs = [...String(str)].map(ch => GL[ch]);
  let x = Math.round(cx - gs.reduce((s, q) => s + q[0].length + 1, -1) / 2);
  const y = Math.round(cy - 2.5);
  g.fillStyle = c;
  for (const q of gs) { q.forEach((row, j) => [...row].forEach((b, i) => b === '1' && g.fillRect(x + i, y + j, 1, 1))); x += q[0].length + 1; }
}

const HERO = ['..hhhhhh..', '.hhhhhhhh.', 'hhhhhhhhhh', '..ffffff..', '..fkffkf..', '..ffffff..', '..rrrrrr..', '.uuurruuu.', '.uuuuuuuu.', '.uuuuuuuu.', '..ll..ll..', '..ll..ll..'];
const HERO2 = [...HERO.slice(0, 10), '.ll....ll.', '.ll....ll.'];
const CHEST = ['.nnnnnnnn.', 'nnyyyyyynn', 'nyyyyyyyyn', 'nnnnkknnnn', 'nyyykkyyyn', 'nyyyyyyyyn', 'nyyyyyyyyn', 'nnnnnnnnnn'];
const LAND = {
  tower: ['..rrr..', '.rrrrr.', '..sss..', '..sks..', '..sss..', '..sks..', '.sssss.'],
  pond: ['.......', '..bbb..', '.bbbbb.', 'bbbwbbb', '.bbbbb.', '..bbb..', '.......'],
  forest: ['...g...', '..ggg..', '.ggggg.', '...g.g.', '..ggggg', '.gggggg', '...n.n.'],
};
const MON = {
  shirobari: { name: 'しろばり', what: '白い はりを 北だと おもわせる おばけ。', tip: '赤い はりが 北。白い ほうは 南だ。',
    art: ['....ww....', '...wwww...', '..wwwwww..', '..wkwwkw..', '..wwwwww..', '..wwrrww..', '..wwwwww..', '..wwwwww..', '..w.ww.w..', '..........'] },
  abekobe: { name: 'あべこべ', what: '180度 ぎゃくへ 歩かせる まもの。', tip: '盤の 矢印の わくに 入れるのは 赤い はり。白を 入れると ま反対へ すすむ。',
    art: ['pppppppppp', 'pppppppppp', 'pwkppppwkp', 'pppppppppp', '.pprrrrpp.', '.pppppppp.', '..pppppp..', '...pppp...', '....pp....', '....p.....'] },
  furafura: { name: 'ふらふら', what: 'まっすぐ 歩けなく する へび。', tip: 'コンパスを 見ながら 歩かない。とおくの 目印を きめて、かおを あげて 歩く。',
    art: ['..ggg.....', '.gkgkg....', '.ggggg....', '..ggg.....', '...ggg....', '....ggg...', '...ggg....', '..ggg.....', '...ggggg..', '.....gggg.'] },
  hosuu: { name: 'ほすうどろぼう', what: 'かぞえた 歩数を ぬすむ どろぼう。', tip: '右足が つくたびに 1つ かぞえる。坂や 草むらでは 歩はばが ちぢむ。',
    art: ['...dddd...', '..dddddd..', '..kkkkkk..', '..kwkkwk..', '..dddddd..', '.ddddddyy.', '.dddddyyyy', '.dddddyyyy', '..dd.dd...', '..dd.dd...'] },
  sakasa: { name: 'さかさちず', what: '地図を 180度 さかさに する いたずらもの。', tip: '地図の 北に むけるのは 赤い はり。白と あわせると さかさまだ。',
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
  px(24, 2, 192, 256, '#0c3830'); px(26, 4, 188, 252, '#082820');
  arrowUp(CY - R - 2, 8, col('arrow', PAL.y)); // 進行線
  disc(CX, CY, R, col('bezel', PAL.w)); disc(CX, CY, R - 22, '#06141c'); // 回転盤
  for (let a = 0; a < 360; a += 5) { const [x0, y0] = pol(a - bez, R - 1), [x1, y1] = pol(a - bez, R - (a % 10 ? 4 : 7)); line(x0, y0, x1, y1, PAL.k); }
  for (let a = 0; a < 360; a += 30) { const [x, y] = pol(a - bez, R - 14); text({ 0: 'N', 90: 'E', 180: 'S', 270: 'W' }[a] || a, x, y, a ? PAL.k : PAL.r); }
  const s = -bez, sc = col('shed', aligned() ? PAL.g : PAL.r); // 盤の中の矢印（わく）と補助線
  for (const v of [-40, -24, 24, 40]) { const L = Math.sqrt(62 * 62 - v * v) - 3; line(...loc(-L, v, s), ...loc(L, v, s), '#5c2018'); }
  for (const v of [-8, 8]) { line(...loc(-44, v, s), ...loc(34, v, s), sc); line(...loc(34, v, s), ...loc(34, v * 1.9, s), sc); line(...loc(34, v * 1.9, s), ...loc(56, 0, s), sc); }
  line(...loc(-44, -8, s), ...loc(-44, 8, s), sc);
  drawNeedle(CX, CY, 52, nd, col('needle', PAL.r));
}

function fog() { for (let i = 0; i < 6; i++) { const y = 26 + i * 38, x = ((t * (8 + i * 3) + i * 70) % (W + 120)) - 120; px(x, y, 120, 5, '#283038'); px(x + 20, y + 5, 80, 3, '#1c2228'); } }
const compassView = () => drawCompass();
function titleView() { fog(); disc(CX, 84, 46, PAL.w); disc(CX, 84, 40, '#06141c'); drawNeedle(CX, 84, 34, Math.sin(t) * 70 + t * 12); px(0, 210, W, 50, '#0c3010'); spr(HERO, 95, 152, 5); }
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
function setView(v) { view = v; bar = 0; $('bz').hidden = v !== compassView; }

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
// 文字を出し、ボタン（または pollFn が値を返す）を待つ。buttons の要素は「文字」か「[文字, 押した瞬間に走らせる関数]」
function ui(s, buttons = ['▼ つぎへ'], pollFn, type) {
  return new Promise((res, rej) => {
    const done = v => { pend = poll = null; res(v); };
    pend = { rej }; outside = false;
    poll = pollFn ? dt => { const v = pollFn(dt); if (v != null && v !== false) done(v); } : null;
    showText(s, type);
    $('btns').replaceChildren(...buttons.map((b, i) => {
      const [label, fn] = [].concat(b), el = mkBtn(label);
      el.onclick = () => { if (finishTyping()) return; fn && fn(); done(i); };
      return el;
    }));
  });
}
async function say(...lines) { for (const s of lines) if (s) await ui(s, ['▼ つぎへ'], null, true); }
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
const pang = e => { const r = cv.getBoundingClientRect(), cy = view === mapView ? 134 : CY; return Math.atan2((e.clientX - r.left) * W / r.width - CX, -((e.clientY - r.top) * 260 / r.height - cy)) * 180 / Math.PI; };
cv.onpointerdown = e => { drag = pang(e); cv.setPointerCapture(e.pointerId); };
cv.onpointermove = e => {
  if (drag == null) return;
  const a = pang(e), d = diff(a, drag); drag = a;
  if (view === compassView) bez = norm(bez - d); else if (view === mapView && !mapAuto) mapRot = norm(mapRot + d);
};
cv.onpointerup = cv.onpointercancel = () => { drag = null; };

// ---------- センサー ----------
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
document.addEventListener('visibilitychange', () => { if (!document.hidden && S.on) wake(); });
// iPhoneの許可は「ボタンを押した瞬間」にしか出せないので、必ずボタンの処理から直接呼ぶ
function startSensors() {
  S.sim = false; S.err = ''; S.heading = null; S.tilt = false; $('sim').hidden = true;
  const D = window.DeviceOrientationEvent;
  if (!isSecureContext || !navigator.geolocation || !D) { S.err = 'この ひらきかたでは センサーが つかえない。\nスマホで、https の おきばから ひらくこと。'; return; }
  if (!S.on) {
    S.on = true;
    (D.requestPermission ? D.requestPermission() : Promise.resolve('granted')).then(r => {
      if (r !== 'granted') throw 0;
      addEventListener('ondeviceorientationabsolute' in window ? 'deviceorientationabsolute' : 'deviceorientation', onOri);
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
  const st = S.tilt ? 'すいへいに もて！' : outside ? 'はんいの そと！ もどれ' : !$('qn').textContent ? '' : S.sim ? 'れんしゅう' : S.raw ? `GPS ±${Math.round(S.raw.acc)}m` : S.on ? 'GPS まち' : '';
  if ($('st').textContent !== st) $('st').textContent = st;
  requestAnimationFrame(frame);
}

// ---------- 共通の手順 ----------
const far = d => (save.pace ? `複歩 ${Math.max(1, Math.round(d / save.pace))}歩` : `${Math.round(d)}m`);
async function monster(id) {
  const m = MON[id], first = !save.zukan[id], pv = view;
  save.zukan[id] = 1; store();
  mon = id; setView(monView); sfx.mon();
  await say(`${m.name}が あらわれた！`, first && m.what, m.tip);
  setView(pv);
}
function clear(id) { save.clear[id] = 1; store(); sfx.fan(); }
// 本陣から離れていたら、方位と歩数で呼び戻す（これも練習になる）
async function gather() {
  for (;;) {
    const p = await here(500), d = dist(p, O);
    if (d <= 12) return;
    setView(compassView);
    const r = await ui(`本陣から はなれている。\n本陣は ${norm(Math.round(bearing(p, O) / 10) * 10)}度の ほうへ ${far(d)}。もどれ。`, ['もどった'], () => dist(S.pos, O) <= 8 && 'near');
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
async function goAndDig(s, endLabel = 'ここを しらべる', drum = true) {
  for (;;) {
    setView(compassView); recording = false;
    await ui(s, ['しゅっぱつ（コンパスを しまう）']);
    setView(walkView); recording = true;
    if (await ui(s + '\n目印を きめ、かおを あげて 歩け。', ['とまって コンパスを 見る', endLabel], rangeAlarm()) === 1) break;
  }
  recording = false; setView(digView);
  if (drum) sfx.drum();
  $('btns').replaceChildren(); showText(drum ? 'ザッ… ザッ… ザッ…' : 'しるしを つけている…');
  return here(drum ? 3000 : 1000);
}
// 言われた方位へ体を向けて3秒止まる
function faceQuest(s, target, tol) {
  let holdT = 0, opp = 0, time = 0;
  return ui(s, [], dt => {
    time += dt;
    const e = S.heading == null || S.tilt ? 999 : Math.abs(diff(S.heading, target));
    holdT = e <= tol ? holdT + dt : 0;
    opp = time > 2 && Math.abs(e - 180) <= 20 ? opp + dt : 0;
    bar = holdT / 3;
    return holdT >= 3 ? 'ok' : opp >= 3 ? 'opp' : time > 30 ? 'time' : null;
  }).finally(() => { bar = 0; });
}
async function digResult(S0, T, P) {
  const e = dist(P, T), tr = Core.tier(e), m = Math.round(e);
  if (tr) { setView(chestView); tr === 2 ? sfx.fan() : sfx.ok(); await say(`${tr === 2 ? 'なんと たからばこを みつけた！' : '小さな メダルを みつけた。'}\n（ごさ ${m}m）`); return tr; }
  sfx.bad(); await say(`なにも みつからなかった…\n（ごさ ${m}m）`);
  const d = Core.diagnose(sub(T, S0), sub(P, S0));
  if (d) await monster(d);
  await say(`たからは ここから ${DIR8[Core.dir8(bearing(P, T))]}へ ${far(e)}の ところだった。`);
  return 0;
}
async function showScroll(data, ...lines) { scr = data; setView(scrollView); await say('足あとの 巻物だ。上が 北。\n旗＝出発 ✕＝目的地 ○＝しらべた 場所', ...lines); }

// ---------- クエスト ----------
async function qHappo() {
  setView(compassView);
  if (!save.clear.happo) {
    hl = 'needle'; await say('これが プレートコンパス。\n赤い はりは いつも 北を さす。白い ほうは 南。');
    hl = 'bezel'; await say('まわりの 輪は 回転盤。ゆびで まわせる。\nめもりは 0〜360度。N＝北 E＝東 S＝南 W＝西。');
    hl = 'arrow'; await say('黄色い 矢印は 進行線。じぶんの すすむ ほうへ むける。\nスマホは すいへいに。鉄や じしゃくから はなし、はりが とまるまで まつ。');
    hl = '';
  }
  await say('八方の ほこらが めざめる。\nいわれた 方位へ からだごと むき、3びょう とまれ。');
  const r = Core.rng(seed + 1);
  const qs = Core.shuffle(DIR8.map((n, i) => ({ label: n, deg: i * 45, ans: `${i * 45}度` })), r).slice(0, 4);
  for (let i = 0; i < 4; i++) { const d = Math.floor(r() * 36) * 10; qs.push({ label: `${d}度`, deg: d, ans: `${DIR8[Core.dir8(d)]}の あたり` }); }
  let ok = 0;
  for (let i = 0; i < 8; i++) {
    const q = qs[i], res = await faceQuest(`${i + 1}/8　「${q.label}」を むけ！`, q.deg, 20);
    if (res === 'ok') { ok++; sfx.ok(); await sleep(500); }
    else if (res === 'opp') await monster('shirobari');
    else { sfx.bad(); await say(`じかんぎれ。「${q.label}」は ${q.ans}だ。`); }
  }
  record('happo', ok, true);
  if (ok >= 6) { clear('happo'); await say(`8問中 ${ok}問 せいかい。\nほこらの ふういんが とけた！`); }
  else await say(`8問中 ${ok}問 せいかい。\n6問で ごうかくだ。もういちど いどめ。`);
}

async function qMura() {
  const r = Core.rng(seed + 2), b0 = Math.floor(r() * 12) * 30;
  land = [{ s: 'tower', n: '塔（赤い やね）' }, { s: 'pond', n: '池（青）' }, { s: 'forest', n: '森（みどり）' }];
  land.forEach((l, i) => { l.b = norm(b0 + i * 120 + Math.floor(r() * 5) * 10 - 20); l.d = 62 + r() * 18; });
  mapAuto = false; mapRot = norm(-(S.heading || 0) + 60 + r() * 240); setView(mapView);
  await say('ここは さかさまの村。霧で なにも 見えない。\nたよりは 地図と コンパスだけ。', '地図の 青い 線は「磁北線」。矢の さきが 北だ。', 'ゆびで 地図を まわし、磁北線と はりを かさねよ。\n地図の 北に 赤い はりを むける。これが「整置」だ。');
  let miss = 0;
  for (;;) {
    await ui('地図を ゆびで まわして 整置せよ。', ['できた']);
    const e = Math.abs(diff(mapRot, -S.heading));
    if (e <= 15) break;
    miss++;
    if (e >= 165) await monster('sakasa'); else { sfx.bad(); await say('まだ ずれている。\n磁北線と はりを ぴったり かさねよ。'); }
  }
  sfx.ok(); mapAuto = true;
  await say('整置 できた。\n地図で 右に ある ものは、ほんとうに 右に ある。', 'ここからは 地図が 北を むいたまま ついてくる。\nからだごと まわり、いわれた ものを 黄色い 矢印の さきに とらえよ。');
  let ok = 0;
  for (const i of Core.shuffle([0, 1, 2], r)) {
    if (await faceQuest(`「${land[i].n}」の ほうを むけ！`, land[i].b, 25) === 'ok') { ok++; sfx.ok(); await say('見えた！\n霧の むこうに たしかに ある。'); }
    else { sfx.bad(); await say('じかんぎれ。\n地図の 上に きた ものが、目の まえに ある ものだ。'); }
  }
  mapAuto = false;
  if (miss <= 2 && ok >= 2) { clear('mura'); await say('村人たちが 霧の なかから あらわれた。\n「地図を 整置すれば、分かれ道で まよわない」'); }
  else await say('村は まだ 霧の なかだ。\nもういちど いどめ。');
}

async function qHohaba() {
  await gather();
  const D = [30, 50, 50][size];
  setView(walkView);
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
  if (pace < 0.9) { sfx.bad(); await say(`複歩 1歩が ${pace.toFixed(2)}m。みじかすぎる。\n両足を かぞえなかったか？ かぞえるのは 右足だけだ。`); return; }
  if (pace > 2.2) { sfx.bad(); await say(`複歩 1歩が ${pace.toFixed(2)}m。ながすぎる。\nかぞえわすれが ないか、もういちど はかれ。`); return; }
  save.pace = pace; clear('hohaba');
  await say(`おまえの 複歩 1歩は ${pace.toFixed(2)}m。\n100m は ${Math.round(100 / pace)}歩だ。おぼえておけ。`, 'これからの お告げは、おまえの 歩数で つげられる。');
}

async function qShira() {
  if (!(await ready())) return;
  setView(compassView);
  if (!save.clear.shira) {
    hl = 'bezel'; await say('宝への 道は お告げが しめす。\n1. 回転盤を まわし、お告げの 度数を 黄色い 進行線に あわせる。');
    hl = 'shed'; await say('2. からだごと まわり、赤い はりを 盤の 矢印の わくに 入れる。');
    hl = 'arrow'; await say('3. 進行線の さきに 目印を きめ、コンパスを しまって 歩く。\n歩数は じぶんで かぞえる。ここだと おもったら しらべよ。');
    hl = '';
  }
  const { L, R: range } = SIZES[size], T = Core.targets(seed + 3, 3, L, range * 0.85);
  const marks = []; trail = []; let found = 0, best = Infinity;
  for (let i = 0; i < 3; i++) {
    const S0 = await here(), o = Core.oracle(S0, T[i], save.pace);
    const P = await goAndDig(`お告げ ${i + 1}/3\n「${o.brg}度の ほうへ 複歩 ${o.n}歩」`);
    marks.push({ S0, T: o.target, P }); best = Math.min(best, dist(P, o.target));
    if (await digResult(S0, o.target, P)) found++;
  }
  record('shira', Math.round(best));
  await showScroll({ trail, lines: marks.map(m => [m.S0, m.T]), xs: marks.map(m => m.T), os: marks.map(m => m.P), flag: marks[0].S0 }, `3つの うち ${found}つ みつけた。`);
  if (found >= 2) { clear('shira'); await say('おまえは「しらべる勇者」だ！'); } else await say('2つ みつければ ごうかくだ。もういちど いどめ。');
}

async function qKaeri() {
  if (!(await ready())) return;
  const r = Core.rng(seed + 5), b = Math.floor(r() * 36) * 10, n = Math.max(1, Math.round(SIZES[size].L / save.pace));
  setView(compassView);
  await say('霧の ほこらへ おつかいだ。\n行きは お告げどおり。帰りの 方位は じぶんで かんがえよ。');
  const S0 = await here(), T = add(S0, vec(b, n * save.pace)); trail = [];
  const P1 = await goAndDig(`行き\n「${b}度の ほうへ 複歩 ${n}歩」`), e1 = Math.round(dist(P1, T));
  if (Core.tier(e1)) { setView(chestView); sfx.ok(); await say(`ほこらを みつけた！\n（ごさ ${e1}m）`); } else { sfx.bad(); await say(`ほこらは 見つからなかった…（ごさ ${e1}m）\nだが、ここから 帰ろう。`); }
  const P2 = await goAndDig(`帰り\n行きは ${b}度だった。ま反対は 何度？\n歩数は おなじ ${n}歩。`), e2 = dist(P2, S0), back = norm(b + 180);
  await showScroll({ trail, lines: [[S0, T]], xs: [T], os: [P1, P2], flag: S0 }, `出発点との ずれは ${Math.round(e2)}m。`);
  if (e2 <= 15) { record('kaeri', Math.round(e2)); clear('kaeri'); await say(`ぶじに 帰りついた！\n帰りは ${back}度。180を たすか ひく。これが「逆方位」だ。`); return; }
  sfx.bad();
  const d = dist(P2, S0) > dist(P1, S0) * 1.4 ? 'abekobe' : Core.diagnose(sub(S0, P1), sub(P2, P1));
  if (d) await monster(d);
  await say(`帰りの 方位は ${back}度だった。\n行きの 方位に 180を たすか ひく。もういちど いどめ。`);
}

async function qSankaku() {
  if (!(await ready())) return;
  const b0 = word ? Math.floor(Core.rng(seed + 6)() * 36) * 10 : 0, n = Math.max(1, Math.round(SIZES[size].L / save.pace)), d = n * save.pace;
  const bs = [0, 120, 240].map(a => norm(b0 + a));
  setView(compassView);
  await say('三角の 結界を はる。\n3つの 方位へ おなじ 歩数ずつ 歩き、出発点に もどる。', `方位は ${bs[0]}度 → ${bs[1]}度 → ${bs[2]}度。それぞれ 複歩 ${n}歩。\nぴたりと もどれば 結界は とじる。`);
  const S0 = await here(), V1 = add(S0, vec(bs[0], d)), V2 = add(V1, vec(bs[1], d)), os = []; trail = [];
  for (let k = 0; k < 3; k++) os.push(await goAndDig(`${k + 1}本め\n「${bs[k]}度の ほうへ 複歩 ${n}歩」`, k < 2 ? 'かどに ついた' : 'ここを しらべる', k === 2));
  const gap = dist(os[2], S0), tr = Core.tier(gap);
  record('sankaku', Math.round(gap));
  await showScroll({ trail, lines: [[S0, V1], [V1, V2], [V2, S0]], xs: [], os, flag: S0 }, `出発点との すきまは ${Math.round(gap)}m。`);
  if (tr) { clear('sankaku'); await say(tr === 2 ? '結界は ぴたりと とじた！ みごとだ。' : '結界は とじた。すきまが 8m いないなら 金だ。'); }
  else { sfx.bad(); await say('結界は とじなかった。\nすきまの 大きさが、いまの おまえの うでまえだ。'); }
}

const QUESTS = [
  { id: 'happo', name: '1 八方のほこら', fn: qHappo, best: v => `${v}/8問` },
  { id: 'mura', name: '2 さかさまの村', fn: qMura },
  { id: 'hohaba', name: '3 歩はばの儀', fn: qHohaba, best: () => `1歩 ${save.pace.toFixed(2)}m` },
  { id: 'shira', name: '4 しらべる勇者', fn: qShira, best: v => `さいこう ${v}m` },
  { id: 'kaeri', name: '5 帰り道', fn: qKaeri, best: v => `さいこう ${v}m` },
  { id: 'sankaku', name: '6 三角の結界', fn: qSankaku, best: v => `さいこう ${v}m` },
];

async function zukan() {
  const ids = Object.keys(MON);
  hudQ('しくじり図鑑');
  for (let i = 0; ; i = (i + 1) % ids.length) {
    const m = MON[ids[i]], seen = save.zukan[ids[i]];
    mon = seen ? ids[i] : null; setView(monView);
    if (await ui(seen ? `${m.name}\n${m.what}\nたおしかた：${m.tip}` : '？？？\nまだ であっていない。', [`つぎ（${i + 1}/${ids.length}）`, 'もどる'])) return;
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

async function questMenu() {
  for (;;) {
    hudQ('クエスト', true); setView(titleView); recording = false; mapAuto = false; hl = '';
    const items = QUESTS.map(q => `${save.clear[q.id] ? '★' : '・'} ${q.name}${save.best[q.id] != null || (q.id === 'hohaba' && save.pace) ? `（${q.best(save.best[q.id])}）` : ''}`);
    const r = await ui(`どの クエストに いどむ？${word ? `\nあいことば ${word}` : ''}`, [...items, 'あいことばを 入れる（班で おなじ 課題）', 'しくじり図鑑']);
    if (r === QUESTS.length) { word = await askNumber('あいことばの 数字を 入れよ（1〜9999）。\n0 で けす。', 0, 9999); continue; }
    if (r > QUESTS.length) { try { await zukan(); } catch (e) { if (e !== QUIT) throw e; } continue; }
    seed = word || (Math.random() * 1e9 | 0);
    hudQ(QUESTS[r].name);
    try { await QUESTS[r].fn(); } catch (e) { if (e !== QUIT) throw e; }
  }
}

async function main() {
  for (;;) {
    try {
      hudQ(''); setView(titleView);
      const r = await ui('コンパスクエスト\n〜まよいの霧と しらべる勇者〜', [['そとで ぼうけん（センサーを つかう）', startSensors], ['れんしゅうモード（つくえの 上）', startSim], 'しくじり図鑑']);
      if (r === 2) { await zukan(); continue; }
      if (r === 0 && S.err) { await say(S.err); continue; }
      await setup();
      await questMenu();
    } catch (e) {
      if (e === QUIT) continue;
      console.error(e);
      try { await ui(`エラーが おきた：${e.message}`, ['タイトルへ']); } catch {}
    }
  }
}

window.CQ = { S, save, get bez() { return bez; }, get mapRot() { return mapRot; } }; // 動作確認でのぞくための窓
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js'); // 電波なしでも動くよう保存
requestAnimationFrame(frame);
main();
})();
