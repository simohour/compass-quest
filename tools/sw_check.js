// sw.js が電波なし用に保存するファイルが、リポジトリに全部あるかを見る。使い方：node tools/sw_check.js
// まだ作っていない音（下の WAIT）は、無くても止めない。作って入れたら WAIT から消す。
const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..');
const WAIT = ['audio/se_levelup.mp3', ...['hello', 'hint', 'help', 'up0', 'up1', 'up2', 'up3', 'song1', 'more1', 'song2', 'more2', 'song3', 'end'].map(k => `audio/v/g_${k}.mp3`)];
global.self = { addEventListener() {} };
global.importScripts = f => (0, eval)(fs.readFileSync(path.join(root, f), 'utf8').replace('const VOICE', 'globalThis.VOICE'));
const src = fs.readFileSync(path.join(root, 'sw.js'), 'utf8').replace(/const (FILES|AUDIO)\b/g, 'globalThis.$1');
(0, eval)(src);
const list = [...FILES.filter(f => f !== './'), ...AUDIO];
const miss = list.filter(f => !fs.existsSync(path.join(root, f)));
const bad = miss.filter(f => !WAIT.includes(f)), done = WAIT.filter(f => !miss.includes(f));
console.log(`sw.js の一覧：${list.length} 個。無い物：${miss.length} 個（まだ作っていない音 ${miss.length - bad.length} 個）`);
bad.forEach(f => console.log('× 無い：' + f));
done.forEach(f => console.log('△ もう入っているので WAIT から消す：' + f));
if (bad.length) process.exitCode = 1;
