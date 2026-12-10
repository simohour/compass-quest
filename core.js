'use strict';
// 計算だけの部分（画面なし）。ブラウザと node のテストの両方から使う。
// 座標は「本陣からのメートル」。x=磁北に対する東、y=磁北。方位は磁北から時計回りの度。
const Core = (() => {
  const rad = d => d * Math.PI / 180;
  const norm = a => ((a % 360) + 360) % 360;
  const diff = (a, b) => ((a - b + 540) % 360 + 360) % 360 - 180; // a-b を -180〜180 で
  const vec = (brg, d) => ({ x: d * Math.sin(rad(brg)), y: d * Math.cos(rad(brg)) });
  const add = (a, b) => ({ x: a.x + b.x, y: a.y + b.y });
  const sub = (a, b) => ({ x: a.x - b.x, y: a.y - b.y });
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const bearing = (a, b) => norm(Math.atan2(b.x - a.x, b.y - a.y) * 180 / Math.PI);

  // 西偏の度数。国土地理院 磁気図2020.0年値の近似式（東京で約7.6度）。
  // shortcut: 日本国内だけ正しい。国外で遊ぶなら世界の磁気モデルに替える。
  const declination = (lat, lon) => {
    const p = lat - 37, l = lon - 138;
    return (495.822 + 18.462 * p - 7.726 * l + 0.007 * p * p - 0.007 * p * l - 0.655 * l * l) / 60;
  };

  // 緯度経度 → 本陣からのメートル（磁北が上になるよう偏角ぶん回す）
  const toLocal = (o, lat, lon) => {
    const y = (lat - o.lat) * 111320, x = (lon - o.lon) * 111320 * Math.cos(rad(o.lat));
    const d = rad(declination(o.lat, o.lon));
    return { x: x * Math.cos(d) + y * Math.sin(d), y: -x * Math.sin(d) + y * Math.cos(d) };
  };

  // 合言葉から同じ乱数列を作る（mulberry32）
  const rng = s => () => {
    s = s + 0x6D2B79F5 | 0;
    let t = Math.imul(s ^ s >>> 15, 1 | s);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
  const shuffle = (a, r) => {
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  };

  // 八方のほこらの出題10問。i=16方位の番号（角度の問いには無い） deg=正解の向き。
  // 初級＝方位だけ（東西南北 → ななめ → 細かい名前）／中級＝角度だけ（90・180・270 → 盤に数字のある30度きざみ → 10度きざみ）／上級＝方位と角度をまぜて順不同。
  // 北を向いて始めるので、1問めは北にしない。前の問いと同じ向きも出さない
  const happoPlan = (lv, r) => {
    const name = i => ({ i, deg: i * 22.5 }), ang = deg => ({ deg });
    const car = shuffle([0, 4, 8, 12], r), fine = shuffle([1, 3, 5, 7, 9, 11, 13, 15], r);
    const rest = shuffle([...Array(36).keys()].map(k => k * 10).filter(d => d % 30), r); // 30で割りきれない10度きざみ
    if (lv === 1) { if (car[0] === 0) car.push(car.shift()); return [...car, ...shuffle([2, 6, 10, 14], r), ...fine.slice(0, 2)].map(name); }
    if (lv === 2) return [...shuffle([90, 180, 270], r), ...shuffle([30, 60, 120, 150, 210, 240, 300, 330], r).slice(0, 3), ...rest.slice(0, 4)].map(ang);
    const qs = shuffle([...shuffle([0, 2, 4, 6, 8, 10, 12, 14], r).slice(0, 3).map(name), ...fine.slice(0, 2).map(name), ...shuffle([30, 60, 120, 150, 210, 240, 300, 330], r).slice(0, 2).map(ang), ...rest.slice(0, 3).map(ang)], r);
    if (qs[0].deg === 0) qs.push(qs.shift());
    return qs;
  };

  // 宝の場所を n 個。となり同士は L 前後はなれ、本陣から R 以内。
  const targets = (seed, n, L, R) => {
    const r = rng(seed), out = [];
    let p = { x: 0, y: 0 };
    while (out.length < n) {
      const q = add(p, vec(r() * 360, L * (0.8 + 0.4 * r())));
      if (Math.hypot(q.x, q.y) <= R) { out.push(q); p = q; }
    }
    return out;
  };

  // いまの場所 S から宝 T へのお告げ。方位は10度きざみ、距離は歩数に丸め、宝をお告げどおりの場所に置き直す。
  const oracle = (S, T, pace) => {
    const brg = norm(Math.round(bearing(S, T) / 10) * 10);
    const n = Math.max(1, Math.round(dist(S, T) / pace));
    return { brg, n, target: add(S, vec(brg, n * pace)) };
  };

  const tier = e => (e <= 8 ? 2 : e <= 15 ? 1 : 0); // 2=金 1=銀 0=はずれ（GPSの誤差5〜10mを見こんだ幅）
  const dir8 = brg => Math.round(norm(brg) / 45) % 8;

  // はずれた理由の見立て。v=行くはずだった向きと距離、a=実際に歩いた向きと距離。
  const diagnose = (v, a) => {
    const lv = Math.hypot(v.x, v.y), la = Math.hypot(a.x, a.y);
    if (la < 5 || lv < 5) return null;
    const o = { x: 0, y: 0 }, d = Math.abs(diff(bearing(o, a), bearing(o, v)));
    if (d > 150) return 'abekobe';
    if (d > 25) return 'furafura';
    if (Math.abs(la / lv - 1) > 0.3) return 'hosuu';
    return null;
  };

  // 調べた場所 P が、ねらい T に対してどうずれたか。0=ぴったり 1=右 2=左 3=歩数（手前か行きすぎ）
  const category = (S, T, P) => {
    if (dist(P, T) <= 8) return 0;
    const v = sub(T, S), a = sub(P, S), lv = Math.hypot(v.x, v.y) || 1;
    const along = (a.x * v.x + a.y * v.y) / lv - lv, cross = (a.x * v.y - a.y * v.x) / lv;
    return Math.abs(cross) >= Math.abs(along) ? (cross > 0 ? 1 : 2) : 3;
  };

  return { norm, diff, vec, add, sub, dist, bearing, declination, toLocal, rng, shuffle, happoPlan, targets, oracle, tier, dir8, diagnose, category };
})();
if (typeof module === 'object') module.exports = Core;
