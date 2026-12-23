// 動くコンテの試しの道具。ブラウザで conte/ を開いた後、このファイルを読みこんで T.sweep() / T.reach() を呼ぶ。
// （ゲームからは読みこまない。試しの時だけ使う）
window.T = {
  px: v => new Proxy({}, { get: (o, k) => k === 'seen' ? {} : v, set: () => true }), // どの問いにも v 番を えらんだ事にする（-1＝わからない）
  // 全クエストの全コマを 全部の枝で開き、絵を時間を変えて5回かく。エラーと、文字・ボタンの はみ出しを集める
  sweep() {
    const out = []; let n = 0; voiceOn = false;
    QUESTS.forEach((Q, qi) => {
      ST = Q[1]; BG0 = Q[2];
      ST.forEach((s, k) => (s.f ? [0, 1, 2, -1] : [0]).forEach(v => {
        const at = 'q' + qi + ' コマ' + s.n + ' (k' + k + (s.f ? ' 枝' + v : '') + ')';
        try {
          pick = s.f ? T.px(v) : {}; if (k) go(k); else { go(0); }
          n++;
          for (const t of [.05, 1, 2.5, 5, 9]) { tg.clearRect(0, 0, W, H); Z.hit = Z.alt = Z.zones = null; VIEW[S.sc.v](S.sc, Z, t); }
          const say = $('say'), ctl = $('ctl'), r = ctl.getBoundingClientRect();
          if (say.scrollHeight > say.clientHeight + 1) out.push('セリフが はみ出す：' + at + ' ' + say.textContent);
          const low = Math.max(r.bottom, ...[...ctl.querySelectorAll('button,input')].map(e => e.getBoundingClientRect().bottom)); // ctl は はみ出しを切るので、中のボタンの下はしで見る
          if (ctl.children.length && low > innerHeight + 2) out.push('ボタンが画面の下に出る（' + Math.round(low - innerHeight) + 'px）：' + at);
          ctl.querySelectorAll('button').forEach(b => { if (b.scrollWidth > b.clientWidth + 1) out.push('ボタンの字が はみ出す：' + at + ' ' + b.textContent); });
        } catch (e) { out.push('エラー：' + at + ' ' + e.message); }
      }));
    });
    pick = {}; ST = QUESTS[0][1]; BG0 = QUESTS[0][2]; go(0);
    return out.concat('開いたコマ：' + n + '、画面 ' + innerWidth + '×' + innerHeight);
  },
  // 版44：せんにんの バッジ（play.html で 呼ぶ）。一覧から 全部の 話を 終わりまで 聞き、バッジの 会話も 通る。もらえたか・はみ出し・一覧へ もどるかを 見る
  badges() {
    const out = [], B = () => [...document.querySelectorAll('#ctl button')].filter(b => !b.disabled), low = () => Math.max(...[...document.querySelectorAll('#ctl button')].map(b => b.getBoundingClientRect().bottom));
    const see = at => { VIEW[S.sc.v](S.sc, Z, 1); const s = $('say'); if (s.scrollHeight > s.clientHeight + 1) out.push('セリフが はみ出す：' + at); if (B().length && low() > innerHeight + 2) out.push('ボタンが 下に 出る：' + at); document.querySelectorAll('#ctl button').forEach(b => { if (b.scrollWidth > b.clientWidth + 1) out.push('ボタンの字が はみ出す：' + at + ' ' + b.textContent); }); };
    voiceOn = false; ura = 0; SV.sb = {}; SV.tl = {}; SV.done = {}; delete SV.at; go(0); if (B().some(b => /バッジ/.test(b.textContent))) out.push('クエストの 前に バッジの ボタンが 出る');
    QUESTS.forEach((Q, q) => { SV.done[q] = 1; }); let had = 0;
    QUESTS.forEach((Q, q) => {
      go(0); B().find(b => /せんにんの バッジ/.test(b.textContent)).click(); see('一覧'); B()[q].click(); see('バッジ' + q); B()[0].click(); see('話の 一覧' + q);
      for (let j = 0, N = B().length - 1; j < N; j++) {
        B()[j].click(); let k = 0; for (; S.act !== 'pickq' && k < 80; k++) { see('q' + q + ' 話' + j + ' ' + (S.t || S.sc.k)); const b = $('ctl').style.visibility === 'hidden' ? [] : B(); if (!b.length) { tapFn(); continue; } (b.find(x => /一覧へ/.test(x.textContent)) || b[S.act === 'quiz' ? k % b.length : b.length - 1]).click(); }
        if (Z.mn !== 'sbt' || Z.mq !== q) return out.push('話の 一覧へ もどらない：q' + q + ' 話' + j); if (!SV.tl[q + ':' + j]) out.push('聞いた 印が 無い：q' + q + ' 話' + j);
      }
      if (cnt(SV.sb) !== ++had || !SV.sb[q]) out.push('バッジが もらえない：q' + q);
    });
    // クエストの 中：もらう 所から 会話 → 話の つづき／クエストの 終わりへ。2回めは もらわない
    QUESTS.forEach((Q, q) => [0, 1].forEach(end => { SV.sb = {}; ST = Q[1]; BG0 = Q[2]; pick = {}; const a = ST.findIndex(s => s.sb), more = ST[a].act === 'tale'; go(a);
      for (let k = 0; k < 20 && S.act !== 'sbend'; k++) { see('q' + q + ' もらう'); const b = $('ctl').style.visibility === 'hidden' ? [] : B(); if (b.length) b[b.length - 1].click(); else tapFn(); }
      see('q' + q + ' 終わり'); const b = B(); if (!SV.sb[q] || b.length !== (more ? 2 : 1)) return out.push('クエストの 中で もらえない：q' + q); b[end ? b.length - 1 : 0].click();
      if (ST !== Q[1] || cur !== (end || !more ? ST.findIndex(s => s.id === 'bdg') : a + 1)) out.push('元の 話へ もどらない：q' + q); go(a); if ($('ctl').style.visibility === 'hidden') tapFn(); if (!B().length) out.push('2回めも バッジの 会話が 出る：q' + q); }));
    pick = {}; go(0); return out;
  },
  // 版46：バッジを もらった 人は だれでも 昔へ（play.html で 呼ぶ）。クエストの とちゅう（初めて・2つめ・6つめ）と 一覧から 行って、正しい 所へ もどれるか。とちゅうで やめられるか
  iku() {
    const out = [], A = () => [...document.querySelectorAll('#ctl button')], hit = x => A().find(b => b.textContent.includes(x) && !b.disabled), low = at => { if (Math.max(...A().map(b => b.getBoundingClientRect().bottom)) > innerHeight + 2) out.push('ボタンが 下に 出る：' + at); A().forEach(b => { if (b.scrollWidth > b.clientWidth + 1) out.push('ボタンの字が はみ出す：' + at + ' ' + b.textContent); }); };
    voiceOn = false; ura = 0;
    QUESTS.forEach((Q, q) => [0, 1, 5].forEach(had => {
      const at = 'q' + q + ' もう ' + had + 'つ'; SV.sb = {}; for (let i = 0, n = 0; n < had; i++) if (i !== q) { SV.sb[i] = 1; n++; } ST = Q[1]; BG0 = Q[2]; pick = {}; const a = ST.findIndex(s => s.sb), more = ST[a].act === 'tale'; go(a); const sv = JSON.stringify(SV.at);
      for (let k = 0; k < 20 && !hit('昔へ 行く'); k++) { if ($('ctl').style.visibility !== 'hidden' && A().length) A()[A().length - 1].click(); else if (tapFn) tapFn(); } if (!hit('昔へ 行く')) return out.push('会話に ボタンが 無い：' + at); low(at); hit('昔へ 行く').click(); if (!/立って/.test($('say').textContent)) return out.push('ゲームが 始まらない：' + at);
      if (!SV.sb[q]) out.push('ゲームへ 行くと バッジが もらえない：' + at); go(ST.length - 1); low(at + ' 結果'); if (JSON.stringify(SV.at) !== sv) out.push('つづきの 場所が 変わった：' + at); if (!hit('話に もどる')) return out.push('話に もどるが 無い：' + at); hit('話に もどる').click(); if (tapFn && $('ctl').style.visibility === 'hidden') tapFn();
      const b = hit(more ? 'つづきを 聞く' : 'クエストを 終える'); if (!b) return out.push('会話へ もどらない：' + at); b.click(); if (ST !== Q[1] || cur !== (more ? a + 1 : ST.findIndex(s => s.id === 'bdg'))) out.push('話の つづきへ 行かない：' + at);
    }));
    SV.sb = { 2: 1 }; go(0); menu('sb1', 2); low('バッジ'); hit('昔へ 行く').click(); $('gear').click(); low('設定'); if (!hit('最初の 画面へ')) out.push('ゲームを とちゅうで やめられない'); else { hit('ゲームに もどる').click(); if (!/立って/.test($('say').textContent)) out.push('設定から ゲームへ もどらない'); $('gear').click(); hit('最初の 画面へ').click(); if (Z.mn !== 'top') out.push('最初の 画面に ならない'); }
    menu('sb1', 2); hit('昔へ 行く').click(); go(ST.length - 1); if (!hit('バッジの 一覧へ')) out.push('一覧へ もどる ボタンが 無い'); else { hit('バッジの 一覧へ').click(); if (Z.mn !== 'sb') out.push('一覧へ もどらない'); } return out;
  },
  // 版45：裏ワザ（play.html で 呼ぶ）。何も クリアして いない 記録から、全部の クエストの とちゅう・全部の 話・全部の ゲームへ 入れて、⚙ から 最初の 画面へ もどれるか
  ura() {
    const out = [], A = () => [...document.querySelectorAll('#ctl button')], hit = x => A().find(b => b.textContent.includes(x)), low = at => { if (Math.max(...A().map(b => b.getBoundingClientRect().bottom)) > innerHeight + 2) out.push('ボタンが 下に 出る：' + at); A().forEach(b => { if (b.scrollWidth > b.clientWidth + 1) out.push('ボタンの字が はみ出す：' + at + ' ' + b.textContent); }); };
    const home = at => { $('gear').click(); low('設定 ' + at); const b = hit('最初の 画面へ'); if (!b) return out.push('最初の 画面へ もどれない：' + at); b.click(); if (Z.mn !== 'top' || setFrom) out.push('最初の 画面に ならない：' + at); };
    voiceOn = false; SV.done = {}; SV.sb = {}; SV.tl = {}; delete SV.at; ura = 0; go(0); menu('sb1', 0); if (!hit('昔へ 行く').disabled) out.push('バッジの 前に ゲームへ 行ける'); low('バッジの 前'); QUESTS[0] && start(QUESTS[0]); $('gear').click(); if (hit('最初の 画面へ')) out.push('裏ワザの 前に 最初の 画面へが 出る'); hit('ゲームに もどる').click();
    go(0); [96, 144, 96, 144].forEach(x => Z.tt(x, 130)); low('最初の 画面'); let n = 0;
    QUESTS.forEach((Q, q) => { menu('scene', q); low('どこから ' + q); const N = A().length - 2; for (let j = 0; j < N; j++) { menu('scene', q); A()[j].click(); n++; if (ST !== Q[1] || (j && !(cur > 1))) out.push('とちゅうから 始まらない：' + q + ' ' + j); home('クエスト' + q); }
      for (let k = 1; k < Q[1].length - 1; k++) { go(0); menu('scene', q); const r = $('koma'); r.value = k; r.oninput(); if (k % 20 === 1) low('つまみ ' + q); A()[N].click(); n++; try { if (ST !== Q[1] || cur !== k) out.push('その コマから 始まらない：' + q + ' ' + k); VIEW[S.sc.v](S.sc, Z, 1); } catch (e) { out.push('コマの エラー：' + q + ' ' + k + ' ' + e.message); } } home('つまみ' + q); });
    QUESTS.forEach((Q, q) => { hit('全部の 話と ゲーム').click(); if (A().filter(b => !b.disabled).length !== 7) out.push('一覧が 全部 ひらかない'); low('一覧'); A()[q].click(); low('バッジ'); hit('話を 聞く').click(); low('話の 一覧'); const N = A().length - 1; for (let j = 0; j < N; j++) { menu('sbt', q); A()[j].click(); n++; if (cur !== 1 || qi() >= 0) out.push('話が 始まらない：' + q + ' ' + j); home('話' + q); } menu('sb1', q); hit('昔へ 行く').click(); n++; if (!/立って/.test($('say').textContent)) out.push('ゲームが 始まらない：' + q); home('ゲーム' + q); });
    if (cnt(SV.sb) || cnt(SV.done)) out.push('見ただけで 記録が ついた'); T.uraN = n; return out;
  },
  // 昔へ 行く ゲーム（try2.html と、裏ワザの 時の play.html で 呼ぶ）。向きの センサーの まねを して（sen=0 なら ボタンだけで）最初から 終わりまで 通す
  mukashi(sen) {
    const list = () => PLAY ? MK.home() : MK.run(), enter = i => { B()[i].click(); if (PLAY) hit('昔へ 行く').click(); }, out = [], B = () => $('ctl').style.visibility === 'hidden' ? [] : [...document.querySelectorAll('#ctl button')].filter(b => !b.disabled), hit = x => B().find(b => b.textContent.includes(x)), G = MK.G, keep = localStorage.getItem('cq2'), ST0 = window.setTimeout; let t = 0, h = 200, log = [];
    voiceOn = false; SEN.asked = sen ? 1 : SEN.asked; SEN.tilt = false; if (!sen) SEN.h = null;
    const draw = () => { t += .03; if (sen) { SEN.h = nrm(h); SEN.t = performance.now(); } if (held && Z.h != null) Z.h += held * 3; tg.clearRect(0, 0, W, H); VIEW[S.sc.v](S.sc, Z, t); };
    const see = at => { const s = $('say'); if (s.scrollHeight > s.clientHeight + 1) out.push('セリフが はみ出す：' + at); document.querySelectorAll('#ctl button').forEach(b => { const r = b.getBoundingClientRect(); if (r.bottom > innerHeight + 1) out.push('ボタンが 下に 出る：' + at + ' ' + b.textContent); if (b.scrollWidth > b.clientWidth + 1) out.push('ボタンの字が はみ出す：' + at + ' ' + b.textContent); }); };
    const to = a => { if (sen) { const d = dif(a, h); for (let i = 1; i <= 20; i++) { h += d / 20; draw(); } } else { Z.h = a; draw(); } }; // その 向きへ 体を 回す
    const lap = d => { for (let i = 0; i < 40; i++) { if (sen) h -= d * 2; draw(); } if (sen && Z.tot > 1) out.push('反対へ 回っても 数えた'); if (sen) { SEN.tilt = true; for (let i = 0; i < 30; i++) { h += d * 9; draw(); } if (Z.tot > 1) out.push('かたむけたまま 数えた'); SEN.tilt = false; } else B()[0].onpointerdown(); let k = 0; for (; k < 400 && !Z.fin; k++) { if (sen) h += d * 2; draw(); } if (!Z.fin) out.push('1周が 終わらない'); if (sen && Math.abs(k * 2 - 350) > 12) out.push('1周の 数え方：' + k * 2 + '度で 終わった'); };
    const wait = (n, at) => { for (let i = 0; i < n && !Z.fin; i++) draw(); if (!Z.fin) { out.push('終わらない：' + at); return 0; } draw(); see(at + ' の後'); hit('次へ').click(); return 1; };
    const miss = (at, x, wd) => { if (S.id !== x) out.push('外れに ならない：' + at + ' → ' + (S.id || S.n)); if (wd && /おしい/.test($('say').textContent)) out.push('わからないの 返し：' + at); draw(); see(at + ' 外れ'); hit('もう 1回').click(); if (Z.p2) tapFn(); if (S.id !== at) out.push('もとの 問いへ もどらない：' + at); };
    const DO = {
      jutu() { lap(S.dir); see('じゅつの 後'); hit('次へ').click(); },
      hajiku() { draw(); hit('はじく').click(); let k = 0; for (; k < 700 && !Z.fin; k++) draw(); log.push(+(k * .03).toFixed(1)); if (!Z.fin) return out.push('さじが 止まらない'); for (let i = 0; i < 40; i++) draw(); if (Math.abs(dif(Z.a, 180 - Z.h)) > 1) out.push('さじが 南を 指さない'); see('さじの 後'); hit('次へ').click(); },
      muku(w) { const d = S.d, i = S.id; if (w) { to(d + 60); hit('ここだ').click(); miss(i, S.id); hit('わからない').click(); miss(i, S.id, S.id !== 'g8x'); } to(d + (S.tol || 25) - 5); const g = S.hit; hit('ここだ').click(); if (S.id !== g) out.push('当たりに ならない：' + i + ' ' + S.id); },
      awase() { const i = S.id || S.n; if (S.lap) { if (sen) { for (let k = 0; k < 400 && !Z.fin; k++) { h += 2; draw(); } } else { B()[1].onpointerdown(); for (let k = 0; k < 900 && !Z.fin; k++) draw(); held = 0; } return wait(1, i); } to(S.d + S.tol + 3); for (let k = 0; k < 700; k++) draw(); if (Z.fin) out.push('外れた 向きで 合った：' + i); to(S.d + S.tol / 2); wait(900, i); },
      kurai() { const w = S.w, k = cur, h0 = Z.h, P = () => hit(sen ? '画面を おす' : '向いた'); if (w != null) { P().click(); if (cur !== k) out.push('回らずに 進んだ：' + k); if (Math.abs(w) === 90) { to(h0 - w); P().click(); if (cur !== k) out.push('反対へ 回って 進んだ'); } to(h0 + w * .9); } else to(180 + this.err); P().click(); if (cur !== k + 1) out.push('進めない：' + k); },
      quiz(w) { const i = S.id, m = S.miss, g = S.hit, o = S.ok; if (w) { B()[(o + 1) % S.opts.length].click(); miss(i, S.id); if (S.id === i && m) { hit('わからない').click(); miss(i, m, 1); } } B()[o].click(); if (S.id !== g) out.push('当たりに ならない：' + i); },
      kugi() { draw(); const c = Z.c5, w = Z.hole; hit('わからない').click(); Z.drag.move(c[0], c[1]); Z.drag.up(2 * c[0] - w[0], 2 * c[1] - w[1]); draw(); if (Z.fin || !Z.ng || Z.ng[0] !== '東') out.push('くぎ：東の あな'); Z.drag.move(w[0], w[1]); Z.drag.up(w[0], w[1]); wait(1, 'くぎ'); },
      fukeru() { const b = hit('夜を'); b.onpointerdown(); for (let k = 0; k < 200 && Z.st === 0; k++) draw(); see('つつ'); Z.drag.move(CX + 80, 84); if (Z.st !== 2) out.push('つつが 広がらない'); wait(300, 'つつ'); },
      doko(w) { if (w) { Z.tt(CX - 40, 84); miss('t4', 't4x'); hit('わからない').click(); miss('t4', 't4x', 1); } Z.tt(CX + 18, 106); if (S.id !== 't5') out.push('輪の まん中で 当たらない'); },
      rou() { Z.drag.move(90, 90); Z.drag.up(90, 90); draw(); if (Z.fin || Z.wx !== 90) out.push('ろう：はしでも できた'); Z.drag.move(CX, 80); Z.drag.up(CX + 5, 80); wait(1, 'ろう'); },
      sizuka() { if (sen) { for (let k = 0; k < 200; k++) { h += k % 2 ? 4 : -4; draw(); } if (Z.fin) out.push('ゆらしても 止まった'); } const wd = S.sc.w; wait(700, 'しずか'); if (!sen && !wd && Math.abs(G.sec - 5) > 1) out.push('しずかに 待つ 秒：' + G.sec); },
      kyou() { Z.drag.move(84, 76); draw(); if (Z.fin) out.push('とちゅうで とどいた'); Z.drag.move(74, 17); wait(1, '7つ星'); },
      sagasu(w) { const A = [40, 110, 180, 250, 320], n = G.fd.length, bad = A.findIndex((a, i) => !G.fe.includes(i)); to(75); hit('この 人だ').click(); if (S.id !== 'g4') out.push('人の いない 所で 進んだ'); if (w && !n) { to(A[bad]); hit('この 人だ').click(); miss('g4', 'g5x'); hit('わからない').click(); miss('g4', 'g5d', 1); } to(A[G.fe[n]] + 10); hit('この 人だ').click(); if (S.id !== 'g5' + (n + 1)) out.push('鉄の 人で 当たらない：' + S.id); },
      kago() { if (G.uc.length > 1) return hit('ここまで').click(); hit(G.uc.length ? '動かなかった' : '動いた').click(); see('何に 近づけたか'); B()[G.uc.length].click(); },
    };
    const run = (w, at) => { for (let n = 0; n < 200 && S.act !== 'mend'; n++) { t = 0; draw(); see(at + (S.id || S.n)); if (Z.p2 && tapFn) { tapFn(); draw(); see(at + (S.id || S.n) + ' 2まいめ'); } const b0 = out.length; if (DO[S.act]) DO[S.act](w); else if (B().length) B()[0].click(); else if (tapFn) tapFn(); else return out.push('進めない：' + at + (S.id || S.n)); if (out.length > b0 + 5) return; } if (S.act !== 'mend') return out.push('終わりまで 行けない：' + at); draw(); see(at + '結果'); }; // w＝わざと まちがえてから 当てる
    window.setTimeout = (f, ms) => { if (ms === 1100) f(); return 0; }; // えらぶ 問いの 答え合わせを 待たない
    try {
      if (PLAY) ura = 1; list(); draw(); see('一覧'); if (B().length !== (PLAY ? 7 : 6)) out.push('一覧の 数：' + B().length);
      for (let i = 0; i < 6; i++) { list(); if (sen) SEN.t = performance.now(); enter(i); DO.err = 60; run(1, i + 1 + '-'); if (i === 1 && (G.ok !== 0 || G.done.length !== 4)) out.push('1回で 当てた 数：' + G.ok); if (i === 0 && Math.abs(G.e - 60) > 1) out.push('南の ずれ：' + G.e); if (i === 2 && G.ok) out.push('外れたのに 1回で 当たり');
        for (let a = 0; a < 3; a++) { DO.err = 5; hit('もう 1回').click(); run(0, i + 1 + 'again' + a + '-'); if (i === 1 && (G.ok !== 4 || !(G.sec >= 0))) out.push('もう 1回の 数：' + G.ok); if (i === 0 && G.lv !== Math.min(4, 2 + a)) out.push('曲がる 数：' + G.lv); if (i === 2 && !G.ok) out.push('1回で 当てたのに 数えない'); }
        if (i === 5) { hit('うちでも').click(); run(0, 'うち-'); if (G.uc.length !== 2) out.push('うちの ほうこくの 数'); }
        if (PLAY) { hit('バッジの 一覧へ').click(); if (Z.mn !== 'sb') out.push('ゲームの 後に 一覧へ もどらない：' + (i + 1)); } }
    } finally { window.setTimeout = ST0; }
    if (localStorage.getItem('cq2') !== keep) out.push('記録が かわった'); list(); T.saji = log; return out; // T.saji＝さじが 止まるまでの 秒
  },
  // 行き先をたどって、行けないコマが無いか・最後のコマまで行けるかを見る
  reach() {
    const out = [];
    QUESTS.forEach((Q, qi) => {
      const st = Q[1], ix = v => st.findIndex(s => typeof v === 'number' ? s.n === v : s.id === v), seen = new Set(), todo = [1];
      while (todo.length) {
        const k = todo.pop(); if (k < 0) { out.push('行き先が無い：q' + qi); continue; } if (seen.has(k)) continue; seen.add(k);
        (st[k].f ? [0, 1, 2, 3, -1] : [0]).forEach(v => { // 3：4つめの 札（とびらの エ など）を えらんだ 時も たどる（版31）
          pick = T.px(v); const q = st[k].f ? st[k].f() : st[k];
          if (!(q.ok != null || q.here)) todo.push(q.to != null ? ix(q.to) : Math.min(st.length - 1, k + 1));
          ['hit', 'miss', 'skip', 'done', 'alt'].forEach(key => { if (q[key] != null) todo.push(ix(q[key])); });
        });
      }
      st.forEach((s, k) => { if (k && !seen.has(k)) out.push('行けないコマ：q' + qi + ' コマ' + s.n + ' (k' + k + ') ' + (s.id || '')); });
      out.push('q' + qi + '：' + seen.size + '／' + (st.length - 1) + ' コマに行ける。最後のコマ ' + (seen.has(st.length - 1) ? 'まで行ける' : 'に行けない'));
    });
    pick = {}; return out;
  },
};
