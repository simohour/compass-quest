// ブラウザ（Chromium）で第1版と動くコンテを開き、エラーが無いかを見る。使い方：node tools/ci_pages.js
// 動くコンテは、読みこみの時の検査（「…検査 ok」7つ）と、tools/conte_test.js の全コマ・全枝の点検も走らせる。
// 手元で走らせる時は playwright が要る（npm install --no-save playwright のあと npx playwright install chromium）。
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const TYPE = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.mp3': 'audio/mpeg' };
const QUESTS = 6, CHECKS = QUESTS + 1; // 動くコンテのクエストの数。クエストを足したら直す。CHECKS＝「…検査 ok」の 数（クエストと、仙人の バッジ）
// 分かっていて、遊びでは起きない物（docs/引きつぎメモ.md の「まだの事」）。直したら消す
const KNOWN = [
  'エラー：q2 コマ21 (k64 枝-1) ', // 「方位の 数字」21番：質問をえらぶコマに「わからない」は無いので、試しの道具だけで起きる
];
const WAIT_AUDIO = /\/audio\/(se_levelup|v\/g_[a-z0-9]+)\.mp3$/; // まだ作っていない第1版の音（tools/sw_check.js の WAIT と同じ）
let fail = 0;
const A = (c, m) => { console.log((c ? 'ok  ' : 'NG  ') + m); if (!c) fail++; };

const srv = http.createServer((q, r) => {
  let f = path.join(root, decodeURIComponent(q.url.split('?')[0]));
  if (!f.startsWith(root)) { r.writeHead(403); return r.end(); }
  if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
  if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': TYPE[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});

(async () => {
  await new Promise(ok => srv.listen(0, ok));
  const base = `http://localhost:${srv.address().port}/`;
  const br = await chromium.launch();
  const open = async (url, w, h) => {
    const cx = await br.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'block' });
    const p = await cx.newPage(), logs = [], errs = [];
    p.on('console', m => { if (m.type() !== 'error') logs.push(m.text()); else if (!/Failed to load resource/.test(m.text())) errs.push(m.text()); });
    p.on('response', r => { if (r.status() >= 400 && !WAIT_AUDIO.test(r.url())) errs.push(r.status() + '：' + r.url().replace(base, '')); });
    p.on('pageerror', e => errs.push(e.message));
    await p.goto(base + url); await p.waitForTimeout(800);
    return { p, cx, logs, errs };
  };

  // 第1版
  { const { cx, errs } = await open('index.html', 375, 667);
    A(!errs.length, '第1版：エラーなし' + (errs.length ? '：' + errs.join(' / ') : '')); await cx.close(); }

  // 動くコンテ（小さいスマホと、ふつうのスマホ）
  for (const [w, h] of [[375, 667], [390, 844]]) {
    const { p, cx, logs, errs } = await open('conte/', w, h);
    const oks = logs.filter(l => /検査 ok/.test(l));
    A(oks.length === CHECKS, `動くコンテ ${w}×${h}：読みこみの検査 ${oks.length}／${CHECKS} ok`);
    await p.addScriptTag({ content: fs.readFileSync(path.join(__dirname, 'conte_test.js'), 'utf8') });
    const sw = await p.evaluate(() => T.sweep()), rc = await p.evaluate(() => T.reach());
    const known = sw.filter(l => KNOWN.some(k => l.startsWith(k))), probs = sw.slice(0, -1).filter(l => !known.includes(l));
    known.forEach(l => console.log('    （分かっている物）' + l));
    KNOWN.filter(k => !sw.some(l => l.startsWith(k))).forEach(k => console.log('    △ もう起きないので KNOWN から消す：' + k));
    probs.forEach(l => console.log('    ' + l));
    A(!probs.length, `動くコンテ ${w}×${h}：全コマ・全枝でエラーとはみ出しなし（${sw[sw.length - 1]}）`);
    rc.filter(l => !/まで行ける$/.test(l)).forEach(l => console.log('    ' + l));
    A(rc.every(l => /まで行ける$/.test(l)), `動くコンテ ${w}×${h}：どのクエストも最後のコマまで行ける`);
    A(!errs.length, `動くコンテ ${w}×${h}：ページのエラーなし` + (errs.length ? '：' + [...new Set(errs)].slice(0, 5).join(' / ') : ''));
    await cx.close();
  }
  // 昔へ 行く ゲームの 試しページ（try2.html）：ボタンだけ・センサーの まね の 両方で 最後まで
  for (const [w, h] of [[375, 667], [390, 844]]) {
    const { p, cx, errs } = await open('conte/try2.html', w, h); await p.addScriptTag({ content: fs.readFileSync(path.join(__dirname, 'conte_test.js'), 'utf8') });
    const bad = await p.evaluate(() => T.mukashi(0).concat(T.mukashi(1))).catch(e => [e.message]); bad.push(...errs);
    A(!bad.length, `試しページ try2 ${w}×${h}：昔へ 行く 6つの ゲームを ボタンだけ・センサーの まね で 最後まで` + (bad.length ? '：' + [...new Set(bad)].slice(0, 6).join(' / ') : '')); await cx.close();
  }
  // 第1章の 遊ぶ版（play.html）：同じ しくみを 読みこみ、コマ送りが かくれ、始まりの ボタンが 画面に 入る
  for (const [w, h] of [[375, 667], [390, 844]]) {
    const { p, cx, logs, errs } = await open('conte/play.html', w, h);
    const NC = CHECKS + 1, oks = logs.filter(l => /検査 ok/.test(l)), st = await p.evaluate(() => ({ bar: getComputedStyle(document.getElementById('pv')).display, low: Math.max(...[...document.querySelectorAll('#ctl button')].map(b => b.getBoundingClientRect().bottom)), n: document.querySelectorAll('#ctl button:not(#qgrid button)').length, qg: [...document.querySelectorAll('#qgrid button')].filter(b => b.disabled).length }));
    A(oks.length === NC && st.bar === 'none' && st.n === 2 && st.qg === 6 && st.low <= h + 2 && !errs.length, `第1章の 遊ぶ版 ${w}×${h}：検査 ${oks.length}／${NC} ok（昔へ 行く ゲームも）、コマ送りを かくす、始めての 時の ボタン ${st.n}個（はじめから・設定）と、えらべない クエスト ${st.qg}個（版39）が 画面に 入る、エラーなし` + (errs.length ? '：' + errs.slice(0, 3).join(' / ') : ''));
    // 版20：始まりの 画面の どの 画面も、ボタンが 画面に 入るか（つづき あり・クリアした クエスト・どこから 始める・設定）
    const scr = await p.evaluate(() => { const low = () => Math.max(...[...document.querySelectorAll('#ctl button')].map(b => b.getBoundingClientRect().bottom)); SV.done = { 0: 1, 1: 1, 2: 1, 3: 1, 4: 1, 5: 1 }; SV.at = { q: 2, k: 0 }; go(0); const r = { top: low() };
      menu('done'); r.done = low(); QUESTS.forEach((q, i) => { menu('scene', i); r['scene' + i] = low(); }); menu('set'); r.set = low(); return r; });
    const over = Object.keys(scr).filter(k => scr[k] > h + 2);
    // 版44：せんにんの バッジ。一覧から 全部の 話を 聞いて 6つ もらう・クエストの 中で もらう
    await p.addScriptTag({ content: fs.readFileSync(path.join(__dirname, 'conte_test.js'), 'utf8') });
    const bad = await p.evaluate(() => T.badges()); A(!bad.length, `第1章の 遊ぶ版 ${w}×${h}：せんにんの バッジ（一覧から 全部の 話・6つ もらう・クエストの 中で もらう。版44）` + (bad.length ? '：' + bad.slice(0, 6).join(' / ') : ''));
    // 版39：裏ワザ（2人を 2回ずつ おす）で 全部の クエストが えらべる。エンドロールは 始まりへ もどれて、つづきの 場所を こわさない
    const ura2 = await p.evaluate(() => { SV.done = {}; SV.at = { q: 2, k: 5, n: 3 }; ura = 0; go(0); const dis = () => [...document.querySelectorAll('#qgrid button')].filter(b => b.disabled).length;
      if (dis() !== 6) return 'はじめは えらべない はずが ' + dis(); Z.tt(96, 130); Z.tt(144, 130); Z.tt(96, 130); if (dis() !== 6) return '3回で ひらいた'; Z.tt(144, 130); if (dis() !== 0) return '4回で ひらかない';
      const b = document.querySelector('#qgrid button:nth-child(4)'); b.click(); if (Z.mn !== 'scene' || Z.mq !== 3) return 'えらんだ クエストへ 行かない';
      roll(); if (S.act !== 'roll' || $('dlg').style.display !== 'none') return 'エンドロールが 出ない'; if (JSON.stringify(SV.at) !== JSON.stringify({ q: 2, k: 5, n: 3 })) return 'エンドロールで つづきの 場所が 変わった';
      [...document.querySelectorAll('#ctl button')].find(x => x.textContent === '始まりへ').click(); return S.act === 'pickq' ? '' : '始まりへ もどれない'; });
    A(!ura2, `第1章の 遊ぶ版 ${w}×${h}：裏ワザで 全部の クエスト・エンドロールから 始まりへ（版39）` + (ura2 ? '：' + ura2 : ''));
    await cx.grantPermissions(['accelerometer', 'gyroscope', 'magnetometer']); // 新しい Chromium は 許可を 聞くので、ゲームや まどが 聞く 前に 許す（1回しか 聞かない）
    // 版45：裏ワザで 全部の クエストの とちゅう・話・ゲームへ。ゲームは 最後まで 遊んで 一覧へ もどる
    const u45 = await p.evaluate(() => T.iku().concat(T.ura(), T.mukashi(0), T.mukashi(1))).catch(e => [e.message]); await p.evaluate(() => { ura = 0; SEN.h = null; go(0); });
    A(!u45.length, `第1章の 遊ぶ版 ${w}×${h}：裏ワザで 全部の クエストの とちゅう・全部の 話・昔へ 行く ゲーム 6つ（版45）・バッジを もらった 後に 昔へ（版46）` + (u45.length ? '：' + [...new Set(u45)].slice(0, 6).join(' / ') : ''));
    const gear = await p.evaluate(() => { const g = document.getElementById('gear'); if (!g) return 'アイコンが 無い'; ST = QUESTS[1][1]; BG0 = QUESTS[1][2]; go(5); const n = S.n; g.click(); if (Z.mn !== 'set') return '設定が 開かない'; [...document.querySelectorAll('#ctl button')].find(b => /ゲームに もどる/.test(b.textContent)).click(); return S.n === n && ST === QUESTS[1][1] ? '' : 'もどらない'; });
    A(!gear, `第1章の 遊ぶ版 ${w}×${h}：ゲームの 中の 設定の アイコン → 設定 →［ゲームに もどる］で 同じ コマ` + (gear ? '：' + gear : ''));
    // 版37：セリフの 読み返し。前の セリフへ もどって 次へ 進み、今の 話へ もどる。コマ・えらんだ 答え・セーブは そのまま
    const rvw = await p.evaluate(async () => { const W = ms => new Promise(r => setTimeout(r, ms)); ST = QUESTS[2][1]; BG0 = QUESTS[2][2]; pick = { t: 1 }; go(ST.findIndex(x => x.id === 'r19')); await W(500); tap(); await W(500); tap(); await W(500);
      const k = cur, s = $('say').textContent, at = JSON.stringify(SV.at), pk = JSON.stringify(pick), n = LOG.length, b = $('rvl');
      if (n < 2 || b.style.visibility !== 'visible' || b.disabled || !$('rvr').disabled) return '上の ◀ が 出ない（' + n + '）'; b.click(); if (rv !== n - 2 || !$('rvo').textContent.includes(LOG[n - 2].h.replace(/<[^>]+>/g, '').slice(0, 4))) return '前の セリフが 出ない';
      if (!LOG[n - 2].S || !rvPic(performance.now())) return 'その セリフの 時の 絵に もどらない（版42）'; const o = $('rvo'); if (o.scrollHeight > o.clientHeight + 1) return '読み返しの 文が わくから 切れる（版42）';
      if (document.querySelector('#rvc')) return '下の［◀ 前］［次 ▶］［今の 話へ］が 残って いる'; $('rvl').click(); if (rv !== n - 3) return '上の ◀ で もっと 前へ 行けない'; $('rvr').click(); tap();
      if (rv !== n - 1) return '次へ 進めない'; $('rvr').click(); if (rv !== -1) return '上の ▶ で 今の 話へ もどれない';
      $('rvl').click(); $('rvr').click(); $('rvr').click(); if (rv !== -1) return '上の ▶ で 今の 話へ もどれない'; return rv !== -1 || document.body.classList.contains('rvw') ? 'もどれない' : cur !== k || $('say').textContent !== s || JSON.stringify(SV.at) !== at || JSON.stringify(pick) !== pk ? 'コマか 答えか セーブが 変わった' : ''; });
    A(!rvw, `第1章の 遊ぶ版 ${w}×${h}：セリフの 読み返し（上の ◀ ▶ だけ・その時の 絵・文が 切れない。版40〜42）で、コマ・答え・セーブは そのまま` + (rvw ? '：' + rvw : ''));
    // 版22：まどの 向きの ほうこく。スマホで しらべる（センサーの 向きを まねて 送る）→ 120度。向きが 来ない 時は ボタンで 回す 形へ もどる
    const win = await p.evaluate(async () => { const w = ms => new Promise(r => setTimeout(r, ms)), B = t => [...document.querySelectorAll('#ctl button')].find(b => b.textContent.includes(t)), low = () => Math.max(...[...document.querySelectorAll('#ctl button')].map(b => b.getBoundingClientRect().bottom));
      const card = async () => { voiceOn = false; delete SV.out[0]; ST = QUESTS[0][1]; BG0 = QUESTS[0][2]; go(ST.findIndex(s => s.act === 'fin')); await w(300); B('次へ').click(); await w(200); B('ほうこく する').click(); await w(200); B('スマホで しらべる').click(); await w(200); };
      const ori = h => { const e = new Event(ORI); e.webkitCompassHeading = h; e.webkitCompassAccuracy = 10; e.beta = 0; e.gamma = 0; dispatchEvent(e); };
      await card(); const r = { low: low() }; for (let i = 0; i < 25; i++) { ori(122); await w(40); } B('これで ほうこく').click(); r.d = SV.out[0] && SV.out[0].d;
      await card(); await w(3400); r.back = !!B('家を 回す'); return r; });
    A(win.d === 120 && win.back && win.low <= h + 2, `第1章の 遊ぶ版 ${w}×${h}：まどの 向きを スマホで しらべる（120度）・向きが 来ない 時は ボタンへ・ボタンが 画面に 入る` + ` ${JSON.stringify(win)}`);
    A(!over.length, `第1章の 遊ぶ版 ${w}×${h}：始まりの 画面（つづき・クリアした クエスト・どこから・設定）の ボタンが 画面に 入る` + (over.length ? '：' + over.join(' ') : ''));
    await cx.close();
  }
  // 版19：古い 記録（「二つの 北」が 1つだった ころ）を 入れて 開くと、クエストの 番号が 正しく 直るか
  { const cx = await br.newContext({ viewport: { width: 375, height: 667 }, serviceWorkers: 'block' });
    await cx.addInitScript(() => { if (!sessionStorage.once) { sessionStorage.once = 1; localStorage.cq2 = JSON.stringify({ name: 'テスト', done: { 0: 1, 3: 1, 4: 1 }, out: { 3: { s: 1 }, 4: { g: 15 } }, are: { '3:8': 1, '3:35': 1, '4:10': 1 }, star: { '2:16': 1, '3:9': 1, '3:38': 1 } }); } });
    const p = await cx.newPage(); await p.goto(base + 'conte/'); await p.waitForTimeout(600); await p.reload(); await p.waitForTimeout(600); // 2回 開いても 2回は 直さない
    const v = JSON.parse(await p.evaluate(() => localStorage.cq2)), J = o => JSON.stringify(o);
    const want = { done: { 0: 1, 3: 1, 4: 1, 5: 1 }, out: { 3: { s: 1 }, 5: { g: 15 } }, are: { '3:8': 1, '4:8': 1, '5:10': 1 }, star: { '2:16': 1, '3:9': 1, '4:11': 1 } };
    A(v.v === 2 && Object.keys(want).every(k => J(v[k]) === J(want[k])), '古い 記録の 直し（二つの 北を 2つに 分けた）' + (v.v === 2 ? '' : '：v が ない') + Object.keys(want).filter(k => J(v[k]) !== J(want[k])).map(k => ' ' + k + '=' + J(v[k])).join(''));
    await cx.close(); }
  await br.close(); srv.close();
  console.log(fail ? `\n${fail} 個の検査が通らなかった` : '\nすべて通った');
  process.exitCode = fail ? 1 : 0;
})().catch(e => { console.error(e); process.exit(1); });
