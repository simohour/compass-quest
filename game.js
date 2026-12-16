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
const LVNAME = ['', '初級', '中級', '上級'];
const O = { x: 0, y: 0 }; // 本陣
const QUIT = Symbol('quit');
const r10 = a => norm(Math.round(a / 10) * 10);

// ---------- 記録（スマホの中に保存） ----------
const save = { pace: 0, zukan: {}, xp: 0, done: {}, prac: {}, tries: {}, voice: true }; // done=ステージごとの、クリアした一番上の級（バッジの数でもある）
try { Object.assign(save, JSON.parse(localStorage.getItem('cq') || '{}')); } catch {}
for (const id in save.clear || {}) save.done[id] = save.done[id] || 1; // 第1弾の記録を引きつぐ
delete save.clear; delete save.best; delete save.lv; delete save.streak; // 次の級は「1回クリア」で開くので、done だけで足りる
const store = () => { try { localStorage.setItem('cq', JSON.stringify(save)); } catch {} };
const heroLv = () => 1 + Math.floor(Math.sqrt(save.xp / 20));
if (!save.hl) save.hl = heroLv(); // hl=知らせずみのレベル。ステージをクリアした時にだけ上がる（前の版の記録は、今の経験値から決める）
const allDone = () => Math.min(...QUESTS.map(q => save.done[q.id] || 0)); // 全ステージでクリアずみの級（0〜3）
const TWICE = { happo: 1 }; // 同じ級を2回クリアで合格にするステージ（1回目＝練習、2回目＝本番）。prac=練習クリアの印
const isReal = (id, lv) => !TWICE[id] || !!save.prac[id + lv] || (save.done[id] || 0) >= lv; // 今回の挑戦は本番か
const badges = () => QUESTS.reduce((n, q) => n + (save.done[q.id] || 0), 0);

// ---------- 状態 ----------
const S = { sim: true, on: false, live: false, watch: null, heading: null, acc: null, tilt: false, raw: null, origin: null, pos: { x: 0, y: 0 }, err: '' };
let size = 0, word = 0, seed = 1, LV = 1;
let t = 0, nd = 0, nv = 0, bez = 0, wasAligned = false; // nd=針が示している向き bez=回転盤の読み
let view = () => {}, hl = '', bar = 0, outside = false, mon = null, scr = null, tap = null;
let mapRot = 0, mapAuto = false, land = [];
let trail = [], recording = false, collect = null;
let pend = null, poll = null;

// ---------- 音（Suno の曲・効果音、声、電子音） ----------
let ac = null, out = null, bgmNow = null, bgmSrc = null, dim = false, stale = false; // out=すべての音の出口 dim=画面が隠れて全体をしぼった stale=画面が隠れた後（もどって押した時に装置を作り直す）
const FADE = 0.5; // 音の出入りは半秒かけて なめらかに
const BGM_VOL = 0.12; // 曲は 効果音(0.5)・声(1.7) より ひかえめ。聞こえる大きさで およそ10dB下
function fade(gn, v) { const n = ac.currentTime; gn.gain.cancelScheduledValues(n); gn.gain.setValueAtTime(gn.gain.value, n); gn.gain.linearRampToValueAtTime(v, n + FADE); }
const buf = {}, req = {}; // buf: 名前 → 読みこんだ音。null は「ファイルなし」。req: 読みこみの約束（読みこみ中に また頼まれても、終わるまで待たせる）
const grab = name => fetch(`audio/${name}.mp3`).then(r => (r.ok ? r.arrayBuffer() : null)).catch(() => null);
// 曲と効果音は、扉を開いた時点でファイルだけ取りよせておく（ボタンを押してから取りにいくと、鳴るまで待たされる）
const PRE = ['bgm_title_loop', 'bgm_scroll_loop', 'jingle_clear', 'se_drum', 'se_chest', 'se_monster', 'se_levelup'], raw = {};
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
  if (ac && make === true && (stale || ac.state === 'interrupted')) { // iPhoneは ほかのアプリの後、装置を起こしても曲と効果音が鳴らない事がある（声は別のしくみ）。押した時に作り直す
    const old = ac; stale = false; ac = null; bgmSrc = null; dim = false; try { old.close(); } catch {} // 読みこんだ音（buf）は そのまま使える
  }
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
addEventListener('click', () => { if (ac && stale) audio(true); }, true); // もどって最初に押した時（ボタンの処理より先に通る）
addEventListener('pageshow', e => { if (e.persisted && ac) stale = true; });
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
  fan: () => play('jingle_clear', 0.13) || // 合格の音は曲と同じくらいの大きさに（依頼者の指示）
     tune([523, 523, 523, 659, 784, 1047], 0.13),
  lvup: () => play('se_levelup') || tune([523, 659, 784, 1047, 1319, 1568], 0.09), // ファイルが届くまでは電子音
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
const GOD = ['...yyyy...', '..y....y..', '..wwwwww..', '.wwffffww.', '.wfkffkfw.', '.wwffffww.', '.wwwwwwww.', '..wwwwww..', '.ppwwwwpp.', 'pppwwwwppp', 'ppppwwpppp', 'pppppppppp', '.pppppppp.', '.pp....pp.']; // コンパスの神さま
const CHEST = ['.nnnnnnnn.', 'nnyyyyyynn', 'nyyyyyyyyn', 'nnnnkknnnn', 'nyyykkyyyn', 'nyyyyyyyyn', 'nyyyyyyyyn', 'nnnnnnnnnn'];
const LAND = {
  tower: ['..rrr..', '.rrrrr.', '..sss..', '..sks..', '..sss..', '..sks..', '.sssss.'],
  pond: ['.......', '..bbb..', '.bbbbb.', 'bbbwbbb', '.bbbbb.', '..bbb..', '.......'],
  forest: ['...g...', '..ggg..', '.ggggg.', '...g.g.', '..ggggg', '.gggggg', '...n.n.'],
};
const MON = { // 倒し方の文は voice.js の m_○○
  shirobari: { name: 'しろばり', what: '白い はりを 北だと 思わせる おばけ。',
    art: ['....ww....', '...wwww...', '..wwwwww..', '..wkwwkw..', '..wwwwww..', '..wwrrww..', '..wwwwww..', '..wwwwww..', '..w.ww.w..', '..........'] },
  abekobe: { name: 'あべこべ', what: '180度 ぎゃくへ 歩かせる まもの。',
    art: ['pppppppppp', 'pppppppppp', 'pwkppppwkp', 'pppppppppp', '.pprrrrpp.', '.pppppppp.', '..pppppp..', '...pppp...', '....pp....', '....p.....'] },
  furafura: { name: 'ふらふら', what: 'まっすぐ 歩けなく する へび。',
    art: ['..ggg.....', '.gkgkg....', '.ggggg....', '..ggg.....', '...ggg....', '....ggg...', '...ggg....', '..ggg.....', '...ggggg..', '.....gggg.'] },
  hosuu: { name: '歩数どろぼう', what: '数えた 歩数を ぬすむ どろぼう。',
    art: ['...dddd...', '..dddddd..', '..kkkkkk..', '..kwkkwk..', '..dddddd..', '.ddddddyy.', '.dddddyyyy', '.dddddyyyy', '..dd.dd...', '..dd.dd...'] },
  sakasa: { name: 'さかさ地図', what: '地図を 180度 さかさに する いたずらもの。',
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
function doorView() {
  fog();
  g.font = 'bold 27px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; // 題字だけは大きな字で（上から拡大されて ドット絵の見た目になる）
  for (const [dx, dy, c] of [[2, 2, PAL.n], [0, 0, PAL.y]]) { g.fillStyle = c; g.fillText('コンパスクエスト', CX + dx, 30 + dy); }
  const cy = 154, r = 78;
  disc(CX, cy, r, PAL.w); disc(CX, cy, r - 24, '#06141c');
  for (let a = 0; a < 360; a += 10) line(...pol(a, r - 1, CX, cy), ...pol(a, r - (a % 30 ? 4 : 7), CX, cy), PAL.k);
  ['N', 'E', 'S', 'W'].forEach((d, i) => text(d, ...pol(i * 90, r - 15, CX, cy), i ? PAL.k : PAL.r, 2));
  drawNeedle(CX, cy, 46, S.live ? S.heading : Math.sin(t) * 70 + t * 12); // 本物の向きが読めるまでは自動でゆれる。傾けて持っていても動かす
}
function blindView() { fog(); px(0, 210, W, 50, '#0c3010'); spr(HERO, 95, 152, 5); } // ステージ1上級：コンパスを見せない
function godView() { fog(); disc(CX, 122, 72 + Math.round(Math.sin(t * 2) * 3), '#182838'); spr(GOD, 70, 52 + Math.round(Math.sin(t * 1.5) * 3), 10); }
const BADGE = ['#c87838', '#d0d8e0', PAL.y]; // 初級＝銅 中級＝銀 上級＝金
function badge(cx, cy, r, lv, n, on = true) { // lv=級（1〜3） n=ステージ番号 on=false は まだ持っていない
  const k = r / 10;
  px(cx - 6 * k, cy - 19 * k, 5 * k, 12 * k, on ? PAL.r : PAL.d); px(cx + k, cy - 19 * k, 5 * k, 12 * k, on ? PAL.b : PAL.d); // リボン
  disc(cx, cy, r, on ? PAL.w : PAL.d); disc(cx, cy, Math.round(r * 0.8), on ? BADGE[lv - 1] : '#283038');
  text(n, cx, cy, on ? PAL.k : PAL.d, Math.max(1, Math.round(k * 0.8)));
}
let got = null; // いま手に入れたバッジ { lv, n }
function badgeView() { fog(); if (got) badge(CX, 140, 50, got.lv, got.n); for (let i = 0; i < 5; i++) if ((Math.floor(t * 6) + i) % 3 === 0) px(40 + i * 38, 50 + (i * 23) % 30, 4, 4, PAL.y); }
function bookView() { QUESTS.forEach((q, i) => { for (let lv = 1; lv <= 3; lv++) badge(28 + lv * 46, 38 + i * 40, 13, lv, i + 1, (save.done[q.id] || 0) >= lv); }); }
function songView() {
  fog(); px(0, 200, W, 60, '#0c3010'); spr(GOD, 24, 100, 7); spr(Math.floor(t * 2) % 2 ? HERO2 : HERO, 152, 128, 6);
  for (let i = 0; i < 6; i++) { const x = 112 + Math.sin(t + i * 2) * 26, y = 170 - ((t * 22 + i * 31) % 150); px(x, y, 4, 3, PAL.y); px(x + 3, y - 7, 1, 8, PAL.y); } // のぼっていく音符
}
function endView() { walkView(); QUESTS.forEach((q, i) => { for (let lv = 1; lv <= 3; lv++) { const j = i * 3 + lv - 1; badge(24 + j % 9 * 24, 32 + Math.floor(j / 9) * 34, 9, lv, i + 1, (save.done[q.id] || 0) >= lv); } }); }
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
// 場面を切りかえる。曲はタイトル・準備の場面（prep）・巻物。扉とクエスト本番は無音（声の出題と歩数のじゃまをしない）。
// 神さまとバッジの場面は、その前の曲のまま（お祝いの間に曲が出たり消えたりしないように）
let prep = false;
function setView(v) { view = v; bar = 0; $('bz').hidden = v !== compassView; if (v !== godView && v !== badgeView) bgm(v === scrollView ? 'bgm_scroll_loop' : v === titleView || prep ? 'bgm_title_loop' : null); }

// ---------- 文字の窓とボタン ----------
let typer = null;
function showText(s, type) {
  clearInterval(typer); typer = null;
  $('msg').hidden = !s; $('msg').classList.toggle('plain', type === 'plain'); // 文が無ければ枠ごと消す。plain＝枠なしの小さな字
  $('sr').textContent = s;
  if (type !== true) { $('txt').textContent = s; return; }
  let i = 0; $('txt').textContent = '';
  typer = setInterval(() => { $('txt').textContent = s.slice(0, ++i); if (i % 3 === 0) sfx.blip(); if (i >= s.length) { clearInterval(typer); typer = null; } }, 28);
}
function finishTyping() { if (!typer) return false; clearInterval(typer); typer = null; $('txt').textContent = $('sr').textContent; return true; }
function mkBtn(label) { const b = document.createElement('button'); b.textContent = label; return b; }
// 文字を出し、ボタン（または pollFn が値を返す）を待つ。
// buttons の要素は「文字」か「[文字, 押した瞬間に走らせる関数, true なら押しても先へ進まない]」
function ui(s, buttons = ['▼ 次へ'], pollFn, type) {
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
const note = (s, sec) => { const t0 = performance.now(); return ui(s, ['▼ 次へ'], () => performance.now() - t0 > sec * 1000 && 'auto'); }; // 少し見せて自動で進む。おせば すぐ進む
async function say(...lines) { for (const s of lines) if (s) await ui(s, ['▼ 次へ'], null, true); }
// 大事な一文：声で読み、読みおわるまで先へ送れない
async function vsay(key, s = VOICE[key]) { $('btns').replaceChildren(); showText(s); await speak(s, key); await ui(s, ['▼ 次へ']); }
function askNumber(s, min, max) {
  return new Promise((res, rej) => {
    pend = { rej }; poll = null; showText(s);
    const inp = document.createElement('input'), ok = mkBtn('決定');
    inp.type = 'number'; inp.inputMode = 'numeric'; inp.min = min; inp.max = max; inp.setAttribute('aria-label', '数字を 入れる');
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
function onOri(e) {
  let h;
  if (e.webkitCompassHeading != null) { // iPhone：磁北からの度数がそのまま来る
    if (e.webkitCompassAccuracy < 0) return;
    h = e.webkitCompassHeading; S.acc = e.webkitCompassAccuracy;
  } else if (e.absolute && e.alpha != null) h = 360 - e.alpha; // Android：水平に持っている前提の式
  else return;
  if (!S.live) { S.live = true; $('sl').hidden = $('sr2').hidden = true; } // 本物の向きが来た。練習モードの「左・右」ボタンは要らない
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
    if (ac) { dim = true; stale = true; fade(out, 0); const a = ac; setTimeout(() => document.hidden && a.suspend(), FADE * 1000); }
    if (window.speechSynthesis) speechSynthesis.cancel();
  } else { audio(); if (S.on) wake(); }
});
// 方位センサーを始める（扉・外・練習で共用）。iPhoneの許可は「押した瞬間」にしか出せないので、必ずボタンの処理から直接呼ぶ
let oriAsk = null; // 許可の返事を待つ約束
function listenOri() {
  const D = window.DeviceOrientationEvent;
  if (!D || S.on) return;
  S.on = true;
  oriAsk = (D.requestPermission ? D.requestPermission() : Promise.resolve('granted')).then(r => {
    if (r !== 'granted') throw 0;
    addEventListener(ORI, onOri);
  }).catch(() => { S.on = false; if (!S.sim) S.err = '方位センサーが 許可されなかった。\nページを 開き直し、「許可」を おすこと。'; }); // 練習モードは、許可が無ければボタンで向きを変える
}
function startSensors() {
  S.sim = false; S.err = ''; S.heading = null; S.tilt = false; $('sim').hidden = true;
  if (!isSecureContext || !navigator.geolocation || !window.DeviceOrientationEvent) { S.err = 'この 開き方では センサーが 使えない。\nスマホで、https の 置き場から 開くこと。'; return; }
  listenOri();
  if (S.watch == null) S.watch = navigator.geolocation.watchPosition(onPos, e => {
    if (e.code !== 1) return;
    navigator.geolocation.clearWatch(S.watch); S.watch = null; // 次に押したとき、もう一度たずねられるように
    S.err = '位置の 利用が 許可されなかった。\nスマホの 設定で 位置情報を 許可すること。';
  }, { enableHighAccuracy: true, maximumAge: 1000, timeout: 20000 });
  wake();
}
// 練習モード：向きは本物のセンサー（無ければボタン）、歩くのはボタン
function startSim() { S.sim = true; S.err = ''; if (!S.live) S.heading = 0; S.tilt = false; S.pos = { x: 0, y: 0 }; $('sim').hidden = false; listenOri(); }
const turn = d => { if (S.sim && !S.live) S.heading = norm(S.heading + d); };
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
  if (!a.length) { await say('位置が つかめない。\n空の 開けた 場所で やり直せ。'); throw QUIT; }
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
  const st = !$('qn').textContent ? '' : S.tilt ? '水平に 持て！' : outside ? 'はんいの 外！ もどれ' : S.sim ? '練習' : S.raw ? `GPS ±${Math.round(S.raw.acc)}m` : S.on ? 'GPS 待ち' : '';
  if ($('st').textContent !== st) $('st').textContent = st;
  requestAnimationFrame(frame);
}

// ---------- 共通の手順 ----------
const far = d => (save.pace ? `複歩 ${Math.max(1, Math.round(d / save.pace))}歩` : `${Math.round(d)}m`);
const holdFor = (fn, sec) => { let h = 0; return dt => (h = fn() ? h + dt : 0) >= sec && 'ok'; }; // fn が sec 秒続けて成り立つまで待つ
async function monster(id) {
  const m = MON[id], first = !save.zukan[id], pv = view;
  save.zukan[id] = 1; store();
  mon = id; setView(monView); sfx.mon();
  await say(`${m.name}が あらわれた！`, first && m.what);
  await vsay('m_' + id);
  setView(pv);
}
// クエストの終わり。経験値、やり直しの回数と声かけ、レベルの解放をまとめて行う
let cleared = false; // 直前の挑戦でクリアしたか（クリア後の行き先えらび用）
// 神さまの言葉。声のファイル（audio/v/g_○○.mp3）が届くまでは文字だけ（読み上げ機能の声は神さまに合わないので使わない）
async function god(key) {
  const pv = view; setView(godView);
  if (save.voice && ac && await load('v/' + key)) await vsay(key); else await say(VOICE[key]);
  setView(pv);
}
// 長い曲を1回流す。聞きおわるか「とじる」で もどる。メモリを食うので、終わったら手放す
const SONGS = ['song_miku_20', 'song_miku_72', 'song_miku'], SONG_TITLE = '♪ 連盟歌（うた：初音ミク）';
async function withSong(name, body) {
  $('btns').replaceChildren(); showText('歌の 用意を している…');
  const b = ac && await load(name), src = b && play(name, 0.5), st = { end: !src, len: b ? b.duration : 1, t0: ac ? ac.currentTime : 0 };
  if (src) src.onended = () => { st.end = true; };
  try { await body(st); } finally { // 「やめる」で抜けても曲は止める
    if (src) { fade(src.gn, 0); src.stop(ac.currentTime + FADE); }
    delete buf[name]; delete req[name];
  }
}
async function song(name) {
  const pv = view; setView(songView);
  try {
    await withSong(name, st => (st.end ? say('歌の 用意が できなかった。\nまた 今度 聞かせよう。') : ui(SONG_TITLE, ['とじる'], () => { bar = (ac.currentTime - st.t0) / st.len; return st.end && 'end'; })));
  } finally { setView(pv); }
}
const ROLL = () => [
  'コンパスクエスト',
  `勇者の 記録\nレベル ${save.hl}　経験値 ${save.xp}\nバッジ ${badges()}こ　しくじり図鑑 ${Object.keys(save.zukan).length}/${Object.keys(MON).length}`,
  '歌\n連盟歌（うた：初音ミク）\n連盟歌 ロックバージョン',
  '曲と 効果音：Suno\n声：Fish Audio',
  'ゲーム開発：Claude',
  '作者\nmagichour-studio',
  '制作年：2026　栄火',
  'ここまで 遊んでくれて、ありがとう。',
];
// エンドロール。ロック版を流しながら、文を1枚ずつ送る（7秒たつか、おすと次へ）
async function endroll() {
  const pv = view; setView(endView);
  try {
    await withSong('song_rock', async st => {
      for (const page of ROLL()) await note(page, 7);
      await god('g_end');
      if (!st.end) await ui('おわり', ['とじる'], () => st.end && 'end');
    });
  } finally { setView(pv); }
}
async function finish(id, pass, msg) {
  const k = id + LV, had = save.done[id] || 0, all0 = allDone(), nb0 = badges(), lv0 = save.hl, pv = view, real = isReal(id, LV);
  const xp = 10 + (pass ? 20 * LV : 0); save.xp += xp; cleared = pass && real;
  if (!pass) {
    const n = save.tries[k] = (save.tries[k] || 0) + 1, key = n === 1 ? 'enc' + (seed & 1) : `f_${id}_${n === 2 ? 0 : 1}`; // 1回目＝はげまし 2回目＝コツ 3回目〜＝いっしょに確かめる
    store(); sfx.bad();
    if (n === 3) { await say(`${msg}\n経験値 +${xp}（${n}回目）`); await god('g_help'); await vsay(key); } // 3回つづけて しくじったら、神さまが出てきて はげます
    else await vsay(key, `${msg}　経験値 +${xp}（${n}回目）\n${VOICE[key]}`);
    return;
  }
  save.tries[k] = 0; save.hl = heroLv(); // レベルは、クリアした時に、たまった経験値（しくじりの分もふくむ）で上がる
  if (real) save.done[id] = Math.max(had, LV); else save.prac[k] = 1;
  store(); sfx.fan();
  if (real) await vsay('pass', `${msg}　経験値 +${xp}\n${VOICE.pass}`);
  else await say(`${msg}　経験値 +${xp}\n練習 クリア！ 次は 本番だ。もう一度 クリアすると 合格に なる。`);
  const qi = QUESTS.findIndex(q => q.id === id), skill = SKILL[id][LV - 1];
  if (LV > had && real) { // この級に はじめて合格：バッジと、できるようになったこと
    got = { lv: LV, n: qi + 1 }; setView(badgeView); sfx.chest();
    await say(`「${QUESTS[qi].name} ${LVNAME[LV]}」の バッジを 手に入れた！\nできるように なった こと：${skill}${LV < 3 ? `\n${LVNAME[LV + 1]}が 開いた！` : ''}`);
    setView(pv);
  }
  if (!had && real) await say(NAZO[id]);
  if (!nb0 && real) await god('g_hello'); // 最初の1つに合格した時に、神さまが はじめて出てくる
  if (save.hl > lv0) { // レベルアップ：音と、神さまの ほめ言葉
    setView(godView); sfx.lvup();
    await say(`レベル${save.hl}に 上がった！`);
    await god('g_up' + (save.hl - 2) % 4);
  }
  if (!nb0 && real) await god('g_hint'); // ごほうびのことを さりげなく
  const all = allDone();
  if (all > all0) { // 全ステージで この級をクリア：ごほうびの歌。上級なら、そのあと だまってエンドロールへ
    await god('g_song' + all);
    await song(SONGS[all - 1]);
    if (all < 3) await god('g_more' + all); else await endroll();
  }
  setView(pv);
}
const SKILL = { // バッジといっしょに知らせる「できるようになったこと」。初級・中級・上級の順
  happo: ['方位の 名前を 聞いて、体ごと その 方位を 向ける。', '角度を 聞いて、10秒で その 向きを 向ける。', 'コンパスを 見なくても、方位と 角度の 向きが 体で 分かる。'],
  mura: ['地図を 整置して、地図の とおりに 物を 見つけられる。', '目印の 方位を、コンパスで はかれるように なった。', '体を 回すたびに、自分で 整置し直せる。'],
  hohaba: ['自分の 歩はばを 知った。歩数で きょりが 分かる。', '歩数だけで、決まった きょりを 歩ける。', '行きも 帰りも、歩数だけで 同じ きょりを 歩ける。'],
  shira: ['お告げの 方位と 歩数で、目的地へ 行ける。', '2つの 区間を つないで、目的地へ 行ける。', '覚えた お告げだけで、3つの 区間を 歩き通せる。'],
  kaeri: ['逆方位を 使って、来た 道を 帰れる。', '曲がった 道も、ぎゃくに たどって 帰れる。', '図から 近道の 方位と きょりを 見積もって 帰れる。'],
  sankaku: ['方位と 歩数で、三角形を 歩いて 元の 場所へ もどれる。', '最初の 方位から、残りの 方位を 計算できる。', '四角や 五角の 形も、自分で 方位を 決めて 歩ける。'],
};
const NAZO = { // はじめて合格したときに1つだけ出す問い。答えは書かない
  happo: 'なぞの巻物：ま反対を 向くと、はりと 盤の 矢印は どう 見える？\n「不思議の実験」が 開いた。',
  mura: 'なぞの巻物：地図の 北と、はりの 指す 北は、実は 少し ずれている。\nなぜだろう？',
  hohaba: 'なぞの巻物：坂を 登るとき、歩数は ふえる？ へる？\n今度 坂で 数えてみよ。',
  shira: 'なぞの巻物：5度 ずれて 100歩 歩くと、どれだけ 外れる？\n「不思議の実験」に 新しい 実験が 開いた。',
  kaeri: 'なぞの巻物：2回 曲がって 歩いた 道を、一直線で 帰るには？\n上級で 待っている。',
  sankaku: 'なぞの巻物：なぜ 120度ずつで 三角に なる？ 四角なら 何度ずつ？\n上級で たしかめよ。',
};
// 門番：前のクエストの問題を1問だけ。[問い, 正解, はずれ, はずれ]
const GATE = {
  mura: ['門番の 問い。\n赤い はりが 指すのは？', '北', '南', '自分の 進む 方'],
  hohaba: ['門番の 問い。\n整置で、地図の 北に 合わせるのは？', '赤い はり', '白い はり', '黄色い 進行線'],
  shira: ['門番の 問い。\n複歩で 数えるのは？', '右足が 着いたとき だけ', '両足とも 全部', '大またの 時だけ'],
  kaeri: ['門番の 問い。\n盤を 度数に 合わせた 後、次に やる ことは？', '体ごと 回って 赤を わくに 入れる', '目印へ 向かって 歩き出す', 'もう一度 盤を 回す'],
  sankaku: ['門番の 問い。\n70度の 逆方位は？', '250度', '110度', '290度'],
};
async function gatekeeper(id) {
  const q = GATE[id];
  if (!q || !save.done[QUESTS[QUESTS.findIndex(x => x.id === id) - 1].id]) return;
  const opts = Core.shuffle(q.slice(1), Math.random);
  setView(titleView);
  if (opts[await ui(q[0], opts)] === q[1]) { sfx.ok(); save.xp += 5; store(); await say('せいかい。通って よし！\n経験値 +5'); }
  else { sfx.bad(); await say(`ちがう。答えは「${q[1]}」だ。\n覚えて 通れ。`); }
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
  if (!save.pace) { await say('まず「歩はばの儀」で 自分の 歩はばを はかれ。'); return false; }
  await gather(); return true;
}
// 範囲の外に出たら警報を鳴らしつづける
function rangeAlarm() { let a = 0; return dt => { outside = dist(S.pos, O) > SIZES[size].R; if (outside && (a -= dt) <= 0) { sfx.alarm(); a = 1.5; } }; }
// コンパスで向きを決める → しまって歩く → 止まって調べる。調べた場所を返す
// o.end=最後のボタンの文字 o.drum=太鼓 o.predict=先に予想させる方位 o.mark=目印をたずねる
// o.hide=歩行中はお告げを見せない o.vanish=お告げが10秒で消える o.sp=声で読む文
async function goAndDig(s, o = {}) {
  const end = o.end || 'ここを 調べる', drum = o.drum !== false, go = '出発（コンパスを しまう）';
  setView(compassView);
  if (o.predict != null) { // 盤を回す前に、だいたいの方向を体で予想する
    await ui(`${s}\nまず 予想。${o.predict}度は どっちだ？\nスマホを その 方へ 向けて おせ。`, ['こっちだ！']);
    const e = Math.round(Math.abs(diff(S.heading, o.predict)));
    if (e <= 30) { sfx.ok(); save.xp += 3; }
    await say(e <= 30 ? `いい かんだ！ ずれは ${e}度。経験値 +3\n次は 盤で 正しく 合わせよ。` : `${e}度 ずれている。\n盤を 回して たしかめよ。`);
  }
  speak(o.sp || s);
  for (let seen = false, marked = !o.mark, cue = false; ;) {
    setView(compassView); recording = false;
    if (o.vanish && seen) await ui('お告げは 消えた。\n覚えた とおりに 進め。', [go]);
    else if (o.vanish) { let w = 0; seen = true; if (await ui(s + '\n（10秒で 消える）', [go], dt => (w += dt) > 10 && 'gone') === 'gone') continue; }
    else await ui(s, [go]);
    if (!marked) { // 顔を上げて目印を決めたかを一拍おいて確かめる
      marked = true;
      if (await ui('進行線の 先に、目印は 何が 見える？', ['木や 草', '建物や 人が 作った もの', '地面の もの', '何も ない']) === 3) await say('目印が なければ、相棒に 先に 立ってもらえ。\nそれも 無理なら、短く 区切って 何度も はかり直す。');
    }
    setView(walkView); recording = true;
    if (!cue) { cue = true; speak(VOICE.walk, 'walk'); }
    if (await ui((o.hide ? 'お告げは コンパスを 見るときだけ。\n' : s + '\n') + '目印を 決め、顔を 上げて 歩け。', ['止まって コンパスを 見る', end], rangeAlarm()) === 1) break;
  }
  recording = false; setView(digView);
  if (drum) sfx.drum();
  $('btns').replaceChildren(); showText(drum ? 'ザッ… ザッ… ザッ…' : '印を つけている…');
  return here(drum ? 3000 : 1000);
}
// 声で出題し、言われた方位へ体を向けて止まる。o: tol=向きの幅 lim=制限時間 hold=止まる秒数 key=声のキー also=追加の条件
async function faceQuest(s, sp, target, o) {
  $('btns').replaceChildren(); showText(s); bar = 0;
  await speak(sp, o.key); // 時間は声が言いおわってから数える
  let holdT = 0, opp = 0, time = 0;
  return ui(s, [['もう一度 聞く', () => speak(sp, o.key), true]], dt => {
    time += dt;
    const e = S.heading == null || S.tilt ? 999 : Math.abs(diff(S.heading, target));
    holdT = e <= o.tol && (!o.also || o.also()) ? holdT + dt : 0;
    opp = time > 2 && Math.abs(e - 180) <= 20 ? opp + dt : 0;
    bar = o.blind ? 0 : holdT / o.hold; // コンパスなしの時は、棒も出さない（当たりの向きが分かってしまう）
    return holdT >= o.hold ? 'ok' : opp >= 3 ? 'opp' : time > o.lim ? 'time' : null;
  }).finally(() => { bar = 0; });
}
// 調べた結果。結果を見る前に、自分でずれ方を予想させる
async function digResult(S0, T, P, noHint) {
  const guess = await ui('調べる 前に 予想せよ。\nどう ずれたと 思う？', ['ぴったりだ', '右に ずれた', '左に ずれた', '歩数が ちがう']);
  const e = dist(P, T), tr = Core.tier(e), m = Math.round(e), hit = guess === Core.category(S0, T, P);
  if (hit) { save.xp += 5; store(); }
  const eye = hit ? '\n予想が 当たった。目利きだ！ 経験値 +5' : '';
  if (tr) { setView(chestView); tr === 2 ? sfx.chest() : sfx.ok(); await say(`${tr === 2 ? 'なんと 宝箱を 見つけた！' : '小さな メダルを 見つけた。'}\n（ごさ ${m}m）${eye}`); return tr; }
  sfx.bad(); await say(`何も 見つからなかった…\n（ごさ ${m}m）${eye}`);
  const d = Core.diagnose(sub(T, S0), sub(P, S0));
  if (d) await monster(d);
  if (!noHint) await say(`宝は ここから ${DIR8[Core.dir8(bearing(P, T))]}へ ${far(e)}の 所だった。`);
  return 0;
}
async function showScroll(data, ...lines) { scr = data; setView(scrollView); await say('足あとの 巻物だ。上が 北。\n旗＝出発 ✕＝目的地 ○＝印を つけた 場所', ...lines); }

// ---------- クエスト ----------
// はじめてのときだけ：説明を読ませず、3つの操作を実際にやらせて通す
async function touchIntro() {
  const nearRed = () => { if (!tap) return false; const [x, y] = pol(-nd, 30); return Math.hypot(tap.x - x, tap.y - y) < 34; };
  let w = 0; tap = null; hl = 'needle';
  await ui('これが プレートコンパス。\nまず、赤い はりに 指で さわってみよう。', [], dt => (nearRed() || (w += dt) > 20) && 'ok'); // 20秒で先へ（さわれない人のため）
  sfx.ok(); await note('そう。赤い はりは いつも 北を 指す。\n白い 方は 南だ。', 5);
  hl = 'bezel'; await ui('周りの 輪は「回転盤」。指で 回せる。\nE（90度）を 黄色い 矢印の 根元に 合わせよう。', [], holdFor(() => Math.abs(diff(bez, 90)) < 4, 0.6));
  sfx.ok(); hl = 'shed'; await ui('今度は スマホを 持ったまま 体ごと 回って、\n赤い はりを 盤の 矢印の わくに 入れよう。', [], holdFor(aligned, 1));
  sfx.ok(); hl = '';
  await say('できた！ 今 きみは 東（90度）を 向いている。\n盤を 合わせ、体ごと 回って はりを わくに 入れる。これが 方位の 向き方だ。', '覚えよう。\nN＝北 0度、E＝東 90度、S＝南 180度、W＝西 270度。\nコツ：スマホは 水平に。はりが 止まるまで 待つ。');
}

async function qHappo() {
  setView(compassView);
  if (!save.done.happo && !save.prac.happo1) await touchIntro();
  const c = [{ lim: 30, tol: 20, hold: 3, need: 6 }, { lim: 10, tol: 15, hold: 2, need: 7 }, { lim: 10, tol: 25, hold: 2, need: 7, blind: true }][LV - 1];
  const turn = isReal('happo', LV) ? '今回は 本番。クリアすれば 合格だ。' : 'まずは 練習。クリアしたら、次が 本番だ。';
  await say(...[
    ['方位を 向く ステージだ。\n声が「東」のように 方位を 言う。きみは コンパスを 見ながら、体ごと その 方位を 向こう。', `向けたら、そのまま ${c.hold}秒 止まる。緑の 棒が いっぱいに なれば 正解だ。\n全部で 10問。${c.need}問 正解で クリア。\n${turn}`],
    ['角度を 向く ステージだ。\n声が「90度」のように 角度を 言う。きみは 盤の 数字を 見ながら、体ごと その 角度を 向こう。', `向けたら ${c.hold}秒 止まる。1問 ${c.lim}秒まで。\n全部で 10問。${c.need}問 正解で クリア。\n${turn}`],
    ['コンパスを 見ないで、体の 感覚だけで 向く ステージだ。\n最初の 北だけ コンパスで 合わせる。そのあと コンパスは 消える。', `声が 方位か 角度を 言う。体ごと 向いて ${c.hold}秒 止まろう。正解か まちがいかは 音で 知らせる。\n1問 ${c.lim}秒まで。全部で 10問。${c.need}問 正解で クリア。\n${turn}`],
  ][LV - 1]);
  // 方位は北から数える。出題の前に、まず北を向いて立たせる（問題には数えない。時間も計らない）
  while (await faceQuest('まず、北を 向いて 立とう。\n盤の N を 黄色い 矢印に 合わせ、体ごと 回って 赤い はりを わくに 入れる。', '北', 0, { ...c, blind: false, lim: Infinity, key: 'h0' }) !== 'ok') await monster('shirobari');
  sfx.ok();
  if (c.blind) setView(blindView);
  await note(c.blind ? 'よし、北だ。この 向きを 体で 覚えよう。\nここから コンパスは 見えない。' : 'よし、北だ。ここから 始めよう。', 3);
  const qs = Core.happoPlan(LV, Core.rng(seed + 1)).map(({ i, deg }) => (i != null ? { label: DIR16[i], deg, key: 'h' + i, ans: `${deg}度` } : { label: `${deg}度`, deg, key: 'd' + deg, ans: `${DIR8[Core.dir8(deg)]}の あたり` }));
  let ok = 0;
  for (let i = 0; i < 10 && ok + 10 - i >= c.need; i++) { // もうクリアにとどかなくなったら、そこで終わる
    const q = qs[i], res = await faceQuest(`${i + 1}/10　「${q.label}」を 向こう！`, q.label, q.deg, { ...c, key: q.key });
    if (res === 'ok') { ok++; sfx.ok(); await sleep(500); }
    else if (c.blind) { sfx.bad(); await sleep(700); } // 上級は音だけで知らせ、すぐ次の問いへ
    else if (res === 'opp') await monster('shirobari');
    else { sfx.bad(); await note(`時間切れ。「${q.label}」は ${q.ans}だ。`, 3); }
  }
  await finish('happo', ok >= c.need, `${ok}問 正解。${ok >= c.need ? 'ほこらの ふういんが とけた！' : `${c.need}問で クリアだ。`}`);
}

async function qMura() {
  const r = Core.rng(seed + 2), b0 = Math.floor(r() * 12) * 30, c = { tol: 25, lim: 30, hold: 3 };
  land = [{ s: 'tower', n: '塔（赤い 屋根）' }, { s: 'pond', n: '池（青）' }, { s: 'forest', n: '森（緑）' }];
  land.forEach((l, i) => { l.b = norm(b0 + i * 120 + Math.floor(r() * 5) * 10 - 20); l.d = 62 + r() * 18; });
  mapAuto = false; mapRot = norm(-(S.heading || 0) + 60 + r() * 240); setView(mapView);
  const off = () => Math.abs(diff(mapRot, -S.heading)); // 地図の北と針のずれ
  if (!save.done.mura) await say('ここは さかさまの村。霧で 何も 見えない。\nたよりは 地図と コンパスだけ。', '地図の 青い 線は「磁北線」。矢の 先が 北だ。', '指で 地図を 回し、磁北線と はりを 重ねよ。\n地図の 北に 赤い はりを 向ける。これが「整置」だ。');
  let miss = 0;
  for (;;) {
    await ui('地図を 指で 回して 整置せよ。', ['できた']);
    if (off() <= 15) break;
    miss++;
    if (off() >= 165) await monster('sakasa'); else { sfx.bad(); await say('まだ ずれている。\n磁北線と はりを ぴったり 重ねよ。'); }
  }
  sfx.ok(); mapAuto = LV < 3;
  await say('整置 できた。\n地図で 右に ある ものは、本当に 右に ある。', LV < 3 ? 'ここからは 地図が 北を 向いたまま ついてくる。\n体ごと 回り、声が 告げる ものを 黄色い 矢印の 先に とらえよ。' : '上級の 試練。地図は もう ついてこない。\n体を 回すたびに、指で 整置し直せ。');
  let ok = 0;
  for (const i of Core.shuffle([0, 1, 2], r)) {
    const l = land[i];
    setView(mapView);
    if (await faceQuest(`「${l.n}」の 方を 向け！`, l.n, l.b, { ...c, also: LV === 3 && (() => off() <= 20) }) !== 'ok') { sfx.bad(); await say('時間切れ。\n地図の 上に 来た ものが、目の 前に ある ものだ。'); continue; }
    sfx.ok();
    if (LV === 1) { ok++; await say('見えた！\n霧の 向こうに たしかに ある。'); continue; }
    // レベル2〜：その方位を、盤を使って度数で測る
    setView(compassView);
    await ui(`向きは その まま。「${l.n}」の 方位を はかれ。\n盤を 回して 赤い はりを わくに 入れ、進行線の 度数を 読む。`, ['読んだ']);
    const h = S.heading, a = await askNumber('何度だった？', 0, 360);
    if (Math.abs(diff(a, h)) <= 15) { ok++; sfx.ok(); await say(`よし。${Math.round(h)}度の あたりだ。`); } else { sfx.bad(); await say(`ちがう。今の 向きは ${r10(h)}度の あたりだった。\n読むのは、黄色い 進行線の 根元の 度数だ。`); }
  }
  mapAuto = false;
  await finish('mura', miss <= 2 && ok >= 2, ok >= 2 ? '村人たちが 霧の 中から あらわれた。' : `3つの うち ${ok}つ。2つで 合格だ。`);
}

async function qHohaba() {
  await gather(); setView(walkView);
  if (LV > 1) { // レベル2〜：音は鳴らない。自分の歩数だけで決まった距離を歩く
    if (!save.pace) { await say('まず 初級で 自分の 歩はばを はかれ。'); return; }
    const D = [25, 35, 45][size] + (LV === 3 ? 3 : 0), n = LV === 3 ? 2 : 1;
    await say(`歩数だけを たよりに、決まった きょりを 歩く。\n音は 鳴らない。${LV === 3 ? '行きと 帰りの 2回。' : ''}`, LV === 2 ? `きみの 複歩 1歩は ${save.pace.toFixed(2)}m。\n何歩 歩けば よいか、先に 計算せよ。` : '歩はばは 覚えているな？ 何歩 歩けば よいか、計算せよ。');
    let ok = 0;
    for (let k = 0; k < n; k++) {
      await ui(`${k ? '今度は 出発点へ もどる。同じく ' : ''}${D}m 先で 止まれ。`, ['出発']);
      const A = await here();
      await ui('右足を 数えながら 歩け…', ['ここだ！']);
      const d = dist(await here(1500), A), e = Math.abs(d - D);
      if (e <= 8) { ok++; sfx.ok(); await say(`${Math.round(d)}m 歩いていた（目当て ${D}m）。よし！`); }
      else { sfx.bad(); await say(`${Math.round(d)}m 歩いていた（目当て ${D}m）。`); if (Math.abs(d / D - 1) > 0.3) await monster('hosuu'); }
    }
    await finish('hohaba', ok === n, ok === n ? '歩数で きょりを はかれた。' : 'ずれが 8m 以内で 合格だ。');
    return;
  }
  const D = [30, 50, 50][size];
  await say('歩はばの儀。自分の 歩はばを 知る。', '右足が 地面に 着くたびに 1、2、3…と 数える。\nこれを「複歩（ふくほ）」という。', `好きな 方へ まっすぐ 歩け。\n${D}m 進むと 音が 鳴る。そこで 止まれ。行きと 帰りの 2回 はかる。`);
  let total = 0;
  for (const k of [0, 1]) {
    await ui(k ? '今度は 来た 道を もどる。\n1から 数え直しだ。' : 'じゅんびは いいか。', ['出発']);
    const A = await here();
    await ui('右足を 数えながら 歩け…', [], () => dist(S.pos, A) >= D && 'go');
    sfx.chime();
    total += await askNumber('止まれ！\n複歩で 何歩だった？', 5, 300);
  }
  const pace = 2 * D / total;
  if (pace < 0.9) return finish('hohaba', false, `複歩 1歩が ${pace.toFixed(2)}m。短すぎる。\n両足を 数えなかったか？`);
  if (pace > 2.2) return finish('hohaba', false, `複歩 1歩が ${pace.toFixed(2)}m。長すぎる。\n数えわすれが ないか？`);
  save.pace = pace;
  await finish('hohaba', true, `きみの 複歩 1歩は ${pace.toFixed(2)}m。\n100m は ${Math.round(100 / pace)}歩だ。覚えておけ。`);
}

async function qShira() {
  if (!(await ready())) return;
  setView(compassView);
  if (!save.done.shira) {
    hl = 'bezel'; await say('宝への 道は お告げが しめす。\n1. 回転盤を 回し、お告げの 度数を 黄色い 進行線に 合わせる。');
    hl = 'shed'; await say('2. 体ごと 回り、赤い はりを 盤の 矢印の わくに 入れる。');
    hl = 'arrow'; await say('3. 進行線の 先に 目印を 決め、コンパスを しまって 歩く。\n歩数は 自分で 数える。ここだと 思ったら 調べよ。');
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
    pass = found >= 2; msg = `3つの うち ${found}つ 見つけた。${pass ? '' : '2つで 合格だ。'}`;
  } else { // レベル2〜：区間がつづく。きょりはメートルで、歩数は自分で計算
    const T = Core.targets(seed + 3, LV, L * 0.7, range * 0.85), parts = [];
    let p = await here();
    for (const q of T) { const b = r10(bearing(p, q)), d = Math.max(10, Math.round(dist(p, q) / 5) * 5), nx = add(p, vec(b, d)); parts.push(`${b}度へ ${d}m`); lines.push([p, nx]); p = nx; }
    const s = `お告げ（${LV}区間。歩数は 自分で 計算）\n「${parts.join('、次に ')}」`;
    const P = await goAndDig(s, { hide: true, vanish: LV === 3, predict: LV === 2 ? r10(bearing(lines[0][0], lines[0][1])) : null, sp: parts.join('、次に ') });
    xs.push(p); os.push(P);
    pass = (await digResult(lines[LV - 1][0], p, P, LV === 3)) > 0; msg = pass ? 'お告げの 場所に たどり着いた！' : 'ごさ 15m 以内で 合格だ。';
  }
  await showScroll({ trail, lines, xs, os, flag: lines[0][0] });
  await finish('shira', pass, msg);
}

async function qKaeri() {
  if (!(await ready())) return;
  const r = Core.rng(seed + 5), { L } = SIZES[size], b = Math.floor(r() * 36) * 10, back = a => norm(a + 180);
  setView(compassView);
  await say(['霧の ほこらへ おつかいだ。\n行きは お告げどおり。帰りの 方位は 自分で 考えよ。', '霧の ほこらへ、2区間の おつかいだ。\n帰りは 来た 道を ぎゃくに たどる。方位は 自分で 考えよ。', '霧の ほこらへ、直角に 曲がる 2区間の おつかいだ。\n帰りは 一直線の 近道。方位も きょりも 自分で 決めよ。'][LV - 1]);
  const n = Math.max(1, Math.round(L / save.pace)), d2 = Math.round(L * 0.7 / 5) * 5;
  const legs = LV === 1 ? [{ b, d: n * save.pace, s: `${b}度の ほうへ 複歩 ${n}歩` }]
    : [b, norm(b + (LV === 3 ? (r() < 0.5 ? 90 : 270) : 60 + Math.floor(r() * 7) * 10))].map(a => ({ b: a, d: d2, s: `${a}度の ほうへ ${d2}m` }));
  const S0 = await here(), lines = [], os = []; let p = S0; trail = [];
  for (const [k, l] of legs.entries()) {
    const nx = add(p, vec(l.b, l.d)); lines.push([p, nx]); p = nx;
    os.push(await goAndDig(`行き ${k + 1}/${legs.length}\n「${l.s}」`, { end: k < legs.length - 1 ? '角に 着いた' : 'ここを 調べる', drum: k === legs.length - 1, sp: l.s }));
  }
  const e1 = Math.round(dist(os[os.length - 1], p));
  if (Core.tier(e1)) { setView(chestView); sfx.chest(); await say(`ほこらを 見つけた！\n（ごさ ${e1}m）`); } else { sfx.bad(); await say(`ほこらは 見つからなかった…（ごさ ${e1}m）\nだが、ここから 帰ろう。`); }
  const out = legs.map(l => l.s).join(' → ');
  if (LV === 1) os.push(await goAndDig(`帰り\n行きは ${b}度だった。ま反対は 何度？\n歩数は 同じ ${n}歩。`));
  else if (LV === 2) {
    os.push(await goAndDig(`帰り 1/2\n行きは「${out}」。\nぎゃくに たどれ。まず 最後の 区間を もどる。`, { end: '角に 着いた', drum: false }));
    os.push(await goAndDig(`帰り 2/2\n行きは「${out}」。\n残りの 区間を もどれ。`));
  } else {
    await showScroll({ trail: [], lines, xs: [p], os: [], flag: S0 }, `行きは「${out}」。\nこの 図から、一直線で 帰る 方位と きょりを 見積もれ。`);
    os.push(await goAndDig('帰り\n一直線で 出発点（旗）へ。\n方位も きょりも 自分で 決めよ。', { hide: true }));
  }
  const e2 = dist(os[os.length - 1], S0), pass = e2 <= 15;
  await showScroll({ trail, lines, xs: [p], os, flag: S0 }, `出発点との ずれは ${Math.round(e2)}m。`);
  const ans = LV === 1 ? `帰りは ${back(b)}度。180を 足すか 引く。これが「逆方位」だ。` : LV === 2 ? `帰りは ${back(legs[1].b)}度 → ${back(legs[0].b)}度だった。` : `近道は ${r10(bearing(p, S0))}度へ およそ ${Math.round(dist(p, S0))}mだった。`;
  if (!pass) { const o = os[os.length - 2], d = dist(os[os.length - 1], S0) > dist(o, S0) * 1.4 ? 'abekobe' : LV === 1 ? Core.diagnose(sub(S0, o), sub(os[os.length - 1], o)) : null; if (d) await monster(d); }
  await finish('kaeri', pass, `${pass ? '無事に 帰り着いた！' : '15m 以内で 合格だ。'}\n${ans}`);
}

async function qSankaku() {
  if (!(await ready())) return;
  const r = Core.rng(seed + 6), sides = LV === 3 ? (r() < 0.5 ? 4 : 5) : 3, shape = { 3: '正三角形', 4: '正方形', 5: '正五角形' }[sides];
  const n = Math.max(1, Math.round(SIZES[size].L * 3 / sides / save.pace)), d = n * save.pace;
  const b0 = LV === 1 ? (word ? Math.floor(r() * 36) * 10 : 0) : 10 + Math.floor(r() * 35) * 10; // レベル3では b0 を見せない
  const bs = [...Array(sides).keys()].map(k => norm(b0 + k * 360 / sides));
  setView(compassView);
  await say(...[
    ['三角の 結界を はる。\n3つの 方位へ 同じ 歩数ずつ 歩き、出発点に もどる。', `方位は ${bs.join('度 → ')}度。それぞれ 複歩 ${n}歩。\nぴたりと もどれば 結界は とじる。`],
    [`三角の 結界を はる。右回りの 正三角形、1辺は 複歩 ${n}歩。`, `最初の 方位は ${b0}度。\n後の 2つは 自分で 計算せよ。`],
    [`上級の 試練。${shape}の 結界を はれ。1辺は 複歩 ${n}歩。`, '方位は 最初から 全部 自分で 決めよ。\n角ごとに 何度 回れば、元の 場所に もどれる？'],
  ][LV - 1]);
  const S0 = await here(), os = [], lines = []; trail = [];
  if (LV < 3) for (let k = 0, p = S0; k < 3; k++) { const nx = k < 2 ? add(p, vec(bs[k], d)) : S0; lines.push([p, nx]); p = nx; }
  for (let k = 0; k < sides; k++) {
    const s = LV === 1 || (LV === 2 && !k) ? `${k + 1}本目\n「${bs[k]}度の ほうへ 複歩 ${n}歩」` : `${k + 1}本目（${sides}本中）\n複歩 ${n}歩。方位は 自分で 決めよ。`;
    os.push(await goAndDig(s, { end: k < sides - 1 ? '角に 着いた' : 'ここを 調べる', drum: k === sides - 1, predict: LV < 3 && !k ? bs[0] : null, sp: LV === 1 || !k ? s : null }));
  }
  const gap = dist(os[sides - 1], S0), pass = gap <= 15;
  await showScroll({ trail, lines, xs: [], os, flag: S0 }, `出発点との すきまは ${Math.round(gap)}m。`);
  const ans = LV === 1 ? '' : LV === 2 ? `\n方位は ${bs.join('度 → ')}度だった。120ずつ 足す。` : `\n${shape}は、角ごとに ${360 / sides}度ずつ 回る。`;
  await finish('sankaku', pass, (pass ? (gap <= 8 ? '結界は ぴたりと とじた！' : '結界は とじた。') : '結界は とじなかった。15m 以内で 合格だ。') + ans);
}

const QUESTS = [
  { id: 'happo', name: '1 八方のほこら', fn: qHappo },
  { id: 'mura', name: '2 さかさまの村', fn: qMura },
  { id: 'hohaba', name: '3 歩はばの儀', fn: qHohaba },
  { id: 'shira', name: '4 調べる勇者', fn: qShira },
  { id: 'kaeri', name: '5 帰り道', fn: qKaeri },
  { id: 'sankaku', name: '6 三角の結界', fn: qSankaku },
];

// ---------- ふしぎの実験（体験してから種明かし） ----------
async function labNeedle() {
  setView(compassView);
  await say('不思議の実験「はりを くるわせる もの」', 'スマホを 水平に 持ち、動かさずに いる。\nそこへ 鉄の 物（はさみ、水とう、自転車）や 別の スマホを、ゆっくり 近づけよ。');
  const h0 = S.heading; let mx = 0;
  await ui('はりは どうなる？\n（下の 緑の 棒が、はりの ふれた 大きさ）', ['たねあかし'], () => { mx = Math.max(mx, Math.abs(diff(S.heading, h0))); bar = mx / 90; });
  await say(`はりは 最大 ${Math.round(mx)}度 ふれた。`, 'はりは 小さな じしゃく。鉄や、電気の 流れる ものに 引っぱられる。\nだから はかる 時は、鉄や スマホから はなれる。本物の コンパスも 同じだ。');
}
async function labFive() {
  setView(compassView);
  await say('不思議の実験「5度の ずれ」', '60度へ 進む つもりが、盤が 65度に なっていた。\nたった 5度の ずれだ。');
  const a = await askNumber('複歩 100歩 進んだとき、\n正しい 場所から 何歩分 外れる？', 0, 100);
  await say(`答えは およそ 9歩分。（きみの 予想は ${a}歩）`, '20歩なら 2歩分で すむ。ずれは 歩くほど 広がる。\nだから とちゅうで 止まって、何度も はかり直すのだ。', '試してみよ。盤を 60に して 目印を 決め、次に 65に して もう一度。\n目印は どれだけ ずれた？');
}
const LABS = [{ name: 'はりを くるわせる もの', need: 'happo', fn: labNeedle }, { name: '5度の ずれ', need: 'shira', fn: labFive }];

async function zukan() {
  const ids = Object.keys(MON);
  hudQ('しくじり図鑑');
  for (let i = 0; ; i = (i + 1) % ids.length) {
    const m = MON[ids[i]], seen = save.zukan[ids[i]];
    mon = seen ? ids[i] : null; setView(monView);
    if (await ui(seen ? `${m.name}\n${m.what}\nたおし方：${VOICE['m_' + ids[i]]}` : '？？？\nまだ 出会っていない。', [`次（${i + 1}/${ids.length}）`, 'もどる'])) return;
  }
}

async function setup() {
  hudQ('目覚めの儀');
  if (S.sim) {
    size = 0; setView(compassView);
    await oriAsk; // iPhoneの許可の返事を待つ
    let w = 0; await ui('はりの 声を 聞いている…', [], dt => S.live || (w += dt) > 1.5); // 本物の向きが来るか、少しだけ待つ
    await say(S.live ? '練習モードだ。\n向きは 体ごと 回って 変える。\n歩くのは 下の ボタン。' : '練習モードだ。\n下の ボタンで 向きを 変え、歩く。（パソコンは 矢印キー）');
    return;
  }
  setView(fig8View);
  for (let k = 0; ; k++) {
    await ui(k ? 'まだ はりが ふらついている。\nもう一度、大きく 8の字に 3回 ふろう。\nふったら 下の ボタンを おす。' : '目覚めの儀。\nスマホを 鉄や じしゃくから はなす。\n大きく 8の字に 3回 ふろう。\nふったら 下の ボタンを おす。', ['ふった！']);
    let w = 0;
    const r = await ui('はりの 声を 聞いている…', [], dt => (w += dt, S.err ? 'err' : S.heading != null ? 'ok' : w > 10 ? 'none' : null));
    if (r === 'err') { await say(S.err); throw QUIT; }
    if (r === 'none') { await say('方位センサーの 知らせが とどかない。\nこの スマホでは 練習モードで 遊ぼう。'); throw QUIT; }
    if (S.acc == null || S.acc <= 25 || k) break;
  }
  setView(compassView);
  for (;;) {
    await ui('はりが 目覚めた！\n次は 本陣（出発の 場所）を 決めよう。広場の 真ん中に 立って、下の ボタンを おす。\n（右上の GPSの ごさが 小さいほど よい）', ['ここを 本陣に する']);
    if (S.err) { await say(S.err); throw QUIT; }
    if (!S.raw) { await say('まだ 位置が つかめない。\n空の 開けた 場所で 少し 待て。'); continue; }
    if (S.raw.acc > 25 && await ui(`GPSの ごさが 大きい（±${Math.round(S.raw.acc)}m）。`, ['少し 待つ', 'このまま 進む']) === 0) continue;
    break;
  }
  sfx.drum(); $('btns').replaceChildren(); showText('本陣を しるしている…');
  S.origin = await sample(3000); S.pos = { x: 0, y: 0 };
  size = await ui('広場の 広さは？', ['小（本陣から 40m まで）', '中（本陣から 65m まで）', '大（本陣から 100m まで）']);
  await note('じゅんびは 整った。\n霧の 向こうへ、いざ！', 3);
}

const status = () => `Lv${save.hl}　経験値 ${save.xp}`;
async function questMenu() {
  for (;;) {
    hudQ('ステージ', true); setView(titleView); recording = false; mapAuto = false; hl = '';
    const items = QUESTS.map(q => `${'★'.repeat(save.done[q.id] || 0)}${'☆'.repeat(3 - (save.done[q.id] || 0))} ${q.name}`);
    const labs = LABS.filter(l => save.done[l.need]);
    const all = allDone();
    const extra = [`バッジ帳（${badges()}/18）`, ...(all ? ['ごほうびの 歌'] : []), ...(all === 3 ? ['エンドロール'] : []), ...(labs.length ? [`不思議の実験（${labs.length}）`] : []), '合言葉を 入れる（班で 同じ 課題）', 'しくじり図鑑', `声：${save.voice ? 'あり' : 'なし'}（おすと 切りかえ）`];
    const r = await ui(`${status()}${save.pace ? `　1歩 ${save.pace.toFixed(2)}m` : ''}\nどの ステージに いどむ？${word ? `　合言葉 ${word}` : ''}`, [...items, ...extra]);
    const x = extra[r - QUESTS.length] || '';
    try {
      if (x.startsWith('不思議')) { hudQ('不思議の実験'); const k = await ui('どの 実験を する？', [...labs.map(l => l.name), 'もどる']); if (labs[k]) await labs[k].fn(); }
      else if (x.startsWith('合言葉')) word = await askNumber('合言葉の 数字を 入れよ（1〜9999）。\n0 で 消す。', 0, 9999);
      else if (x.startsWith('しくじり')) await zukan();
      else if (x.startsWith('バッジ')) { hudQ('バッジ帳'); setView(bookView); await ui(`バッジ ${badges()}/18\n左から 初級・中級・上級。`, ['もどる']); }
      else if (x.startsWith('ごほうび')) { hudQ('ごほうびの 歌'); await song(SONGS[all - 1]); }
      else if (x.startsWith('エンド')) { hudQ('エンドロール'); await endroll(); }
      else if (x.startsWith('声')) { save.voice = !save.voice; store(); }
      else {
        let q = QUESTS[r], gate = true;
        const top = Math.min(3, (save.done[q.id] || 0) + 1); // 1回クリアすると、次の級が開く
        LV = top > 1 ? 1 + await ui(`${q.name}\nどの 級に いどむ？`, LVNAME.slice(1, top + 1)) : 1;
        for (;;) { // 何回でもやり直せる。クリアしたら、次の級か 次のステージへも進める
          if (gate) await gatekeeper(q.id);
          gate = cleared = false;
          seed = word || (Math.random() * 1e9 | 0);
          hudQ(`${q.name} ${LVNAME[LV]}${TWICE[q.id] ? (isReal(q.id, LV) ? '・本番' : '・練習') : ''}`);
          await q.fn();
          setView(titleView);
          const nx = QUESTS[QUESTS.indexOf(q) + 1];
          const opts = [...(cleared && LV < 3 ? [`同じ ステージの ${LVNAME[LV + 1]}へ`] : []), ...(cleared && nx ? ['次の ステージの 初級へ'] : []), TWICE[q.id] && save.prac[q.id + LV] && (save.done[q.id] || 0) < LV ? '本番に いどむ' : 'もう一度（やり直すほど 経験値が たまる）', 'ステージを 選ぶ'];
          const c = opts[await ui(`${status()}\n次は どうする？`, opts)];
          if (c.startsWith('同じ')) LV++;
          else if (c.startsWith('次の')) { q = nx; LV = 1; gate = true; }
          else if (c.startsWith('ステージを')) break;
        }
      }
    } catch (e) { if (e !== QUIT) throw e; }
  }
}

// 扉。題字とコンパスと「はじめる」だけ。このボタンが「最初のタッチ」になり、音の装置を作る
async function door() {
  hudQ(''); setView(doorView);
  const D = window.DeviceOrientationEvent;
  if (D && D.requestPermission) cv.onclick = listenOri; // iPhoneは さわった時にしか 許可を求められない。コンパスにさわると本物の向きで動きだす
  else listenOri();
  await ui('', [['▶ はじめる', () => audio(true)]]);
  cv.onclick = null;
}
async function main() {
  await door();
  for (;;) {
    try {
      hudQ(''); setView(titleView);
      const r = await ui(`Lv${save.hl}　経験値 ${save.xp}`, [['外で ぼうけん（GPSで 歩く）', startSensors], ['練習モード（歩くのは ボタン）', startSim], 'しくじり図鑑'], null, 'plain');
      if (r === 2) { await zukan(); continue; }
      if (r === 0 && S.err) { await say(S.err); continue; }
      prep = true;
      try { await setup(); } finally { prep = false; }
      await questMenu();
    } catch (e) {
      if (e === QUIT) continue;
      console.error(e);
      try { await ui(`エラーが 起きた：${e.message}`, ['タイトルへ']); } catch {}
    }
  }
}

window.CQ = { S, save, QUESTS, go: (id, pass) => finish(id, pass, 'ためし'), get bez() { return bez; }, get mapRot() { return mapRot; }, get land() { return land; } }; // 動作確認でのぞくための窓
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js'); // 電波なしでも動くよう保存
requestAnimationFrame(frame);
main();
})();
