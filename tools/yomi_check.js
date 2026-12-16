// 声にする文（かな）を全部出して、読みの無い漢字を見つける。使い方：node tools/yomi_check.js [all]
// conte/conte.js の読みの表（YOMI）と yomi() をそのまま使い、tools/iikae.txt の「画面に出る文」を かなに直す
const fs = require('fs'), path = require('path'), src = fs.readFileSync(path.join(__dirname, '../conte/conte.js'), 'utf8');
const a = src.indexOf('const YOMI = {'), b = src.indexOf('// ---- 読み上げ');
const yomi = new Function(src.slice(a, b) + '; return yomi;')();
let bad = 0; const seen = new Set();
// 1字の読みに引っぱられて まちがえやすい形（出る→だる など）。見つかったら止める。直したら 読みの表に 言葉ごと足す
const NG = /だる|だて|だれる|あしし|あしす|ひかりっ/;
// 文節の 頭や 中の ひらがなの「は」「へ」（はなし・はり・へや・あかいはり）。声が 助詞の「は（わ）」「へ（え）」と 切って 読む（きいた はなしを →「きいた わなしを」）。yomi() で かたかなに して いるので、残って いたら 止める
// 助詞の「は」「へ」は yomi() で「わ」「え」に なるので、ひらがなの「は」「へ」が 残って いたら 止める（言葉の 中の 物は 読みの 表で かたかなに する。おへそ だけは そのまま）
const HA = /[はへ]/, HA_OK = /おへそ/g;
for (const l of fs.readFileSync(path.join(__dirname, 'iikae.txt'), 'utf8').split('\n')) {
  if (!l || l.startsWith('#')) continue;
  const [n, w, t] = l.split(' | '); if (!t || /^(lab)$/.test(w)) continue;
  const [old, nw] = t.split(' => '), s = nw === undefined ? old : nw; if (s === '✕' || seen.has(s)) continue; seen.add(s);
  const y = yomi(s.replace('／', ' ')), ng = /[一-龥々\d]/.test(y) || NG.test(y) || HA.test(y.replace(HA_OK, ''));
  if (ng) bad++;
  if (ng || process.argv[2] === 'all') console.log((ng ? '× ' : '  ') + y + (process.argv[2] === 'all' ? '   ← ' + s : ''));
}
console.log('読みの無い文：' + bad + ' ／ ' + seen.size);
if (bad) process.exitCode = 1; // 自動の検査（.github/workflows/check.yml）で止めるため
