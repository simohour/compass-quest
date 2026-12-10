// 計算部分の自動テスト。実行： node test.js
const assert = require('assert');
const C = require('./core.js');
const near = (a, b, tol, msg) => assert(Math.abs(a - b) <= tol, `${msg}: ${a} は ${b}±${tol} の外`);

// 角度
assert.strictEqual(C.norm(-10), 350);
assert.strictEqual(C.norm(370), 10);
assert.strictEqual(C.diff(10, 350), 20);
assert.strictEqual(C.diff(350, 10), -20);
assert.strictEqual(Math.abs(C.diff(0, 180)), 180);

// 方位と距離の行き帰り
const o = { x: 0, y: 0 };
for (const b of [0, 45, 90, 200, 350]) {
  const p = C.vec(b, 50);
  near(C.bearing(o, p), b, 1e-6, '方位');
  near(C.dist(o, p), 50, 1e-6, '距離');
}
near(C.vec(90, 10).x, 10, 1e-9, '東は x');
near(C.vec(0, 10).y, 10, 1e-9, '北は y');

// 偏角（国土地理院の公表値のあたり）
near(C.declination(35.68, 139.77), 7.6, 0.4, '東京の偏角');
near(C.declination(43.06, 141.35), 9.6, 0.6, '札幌の偏角');
near(C.declination(26.21, 127.68), 5.1, 0.6, '那覇の偏角');

// 真北へ100mの地点は、磁北から見ると偏角ぶん東寄りに見える
const tokyo = { lat: 35.68, lon: 139.77 };
const n100 = C.toLocal(tokyo, 35.68 + 100 / 111320, 139.77);
near(C.dist(o, n100), 100, 0.01, '真北100mの距離');
near(C.bearing(o, n100), C.declination(35.68, 139.77), 0.01, '真北は磁方位で偏角ぶん');

// 合言葉が同じなら同じ課題
assert.deepStrictEqual(C.targets(1234, 3, 40, 55), C.targets(1234, 3, 40, 55));
assert.notDeepStrictEqual(C.targets(1234, 3, 40, 55), C.targets(1235, 3, 40, 55));
for (const seed of [1, 42, 9999]) for (const [L, R] of [[25, 34], [40, 55], [60, 85]]) {
  let p = o;
  for (const q of C.targets(seed, 3, L, R)) {
    assert(C.dist(o, q) <= R, '宝は範囲の中');
    const d = C.dist(p, q);
    assert(d >= L * 0.8 - 1e-9 && d <= L * 1.2 + 1e-9, '宝どうしの間隔');
    p = q;
  }
}

// お告げ：10度きざみで、お告げどおりに歩けば宝の真上
const or = C.oracle({ x: 3, y: -2 }, { x: 30, y: 25 }, 1.4);
assert.strictEqual(or.brg % 10, 0);
near(C.dist(C.add({ x: 3, y: -2 }, C.vec(or.brg, or.n * 1.4)), or.target), 0, 1e-9, 'お告げと宝');
near(C.dist(or.target, { x: 30, y: 25 }), 0, 4, '丸めによるずれは小さい');
assert.strictEqual(C.oracle(o, { x: 0, y: 0.1 }, 1.4).n, 1, '歩数は最低1');

// 当たり判定
assert.deepStrictEqual([0, 8, 8.1, 15, 15.1].map(C.tier), [2, 2, 1, 1, 0]);

// 8方位
assert.deepStrictEqual([0, 44, 90, 135, 180, 225, 270, 315, 350].map(C.dir8), [0, 1, 2, 3, 4, 5, 6, 7, 0]);

// しくじりの見立て
const v = C.vec(60, 50);
assert.strictEqual(C.diagnose(v, C.vec(240, 50)), 'abekobe', '正反対');
assert.strictEqual(C.diagnose(v, C.vec(100, 50)), 'furafura', '向きがずれた');
assert.strictEqual(C.diagnose(v, C.vec(62, 25)), 'hosuu', '歩数が足りない');
assert.strictEqual(C.diagnose(v, C.vec(62, 80)), 'hosuu', '歩きすぎ');
assert.strictEqual(C.diagnose(v, C.vec(65, 48)), null, 'ほぼ合っている');
assert.strictEqual(C.diagnose(v, C.vec(240, 2)), null, 'ほとんど歩いていない');

// ずれ方の見立て（北へ50m歩くつもり）
const S0 = { x: 0, y: 0 }, T0 = { x: 0, y: 50 };
assert.strictEqual(C.category(S0, T0, { x: 3, y: 48 }), 0, 'ぴったり');
assert.strictEqual(C.category(S0, T0, { x: 20, y: 50 }), 1, '右（東）にずれた');
assert.strictEqual(C.category(S0, T0, { x: -20, y: 50 }), 2, '左（西）にずれた');
assert.strictEqual(C.category(S0, T0, { x: 2, y: 25 }), 3, '歩数が足りない');
assert.strictEqual(C.category(S0, T0, { x: 2, y: 75 }), 3, '歩きすぎ');
assert.strictEqual(C.category(S0, { x: 50, y: 0 }, { x: 50, y: -20 }), 1, '東へ進むとき、南は右');

// 八方のほこらの出題10問（合言葉を変えて200通り）
for (let s = 1; s <= 200; s++) for (const lv of [1, 2, 3]) {
  const q = C.happoPlan(lv, C.rng(s)), isName = x => x.i != null, at = (a, b) => q.slice(a, b);
  assert.strictEqual(q.length, 10, '10問');
  assert.notStrictEqual(q[0].deg, 0, '1問めは北にしない');
  assert.strictEqual(new Set(q.map(x => x.deg)).size, 10, '同じ向きを2回出さない');
  assert.ok(q.every(x => x.deg >= 0 && x.deg < 360 && (isName(x) ? x.deg === x.i * 22.5 : x.deg % 10 === 0)), '向きは方位の名前か10度きざみ');
  if (lv === 1) assert.ok(q.every(isName) && at(0, 4).every(x => x.i % 4 === 0) && at(4, 8).every(x => x.i % 4 === 2) && at(8, 10).every(x => x.i % 2 === 1), '初級：方位だけ。東西南北 → ななめ → 細かい名前');
  if (lv === 2) assert.ok(!q.some(isName) && at(0, 3).every(x => x.deg % 90 === 0 && x.deg) && at(3, 6).every(x => x.deg % 30 === 0 && x.deg % 90) && at(6, 10).every(x => x.deg % 30), '中級：角度だけ。90・180・270 → 30度きざみ → 10度きざみ');
  if (lv === 3) assert.ok(q.filter(isName).length === 5, '上級：方位5問と角度5問をまぜる');
}

console.log('テスト合格：すべての計算が期待どおり');
