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
  // 昔へ 行く ゲーム（try2.html で 呼ぶ）。向きの センサーの まねを して（sen=0 なら ボタンだけで）最初から 終わりまで 通す
  mukashi(sen) {
    const out = [], B = () => $('ctl').style.visibility === 'hidden' ? [] : [...document.querySelectorAll('#ctl button')].filter(b => !b.disabled), hit = x => B().find(b => b.textContent.includes(x)), G = MK.G, keep = localStorage.getItem('cq2'); let t = 0, h = 200, log = [];
    voiceOn = false; SEN.asked = sen ? 1 : SEN.asked; SEN.tilt = false; if (!sen) SEN.h = null;
    const draw = () => { t += .03; if (sen) { SEN.h = nrm(h); SEN.t = performance.now(); } if (held && Z.h != null) Z.h += held * 3; tg.clearRect(0, 0, W, H); VIEW[S.sc.v](S.sc, Z, t); };
    const see = at => { const s = $('say'); if (s.scrollHeight > s.clientHeight + 1) out.push('セリフが はみ出す：' + at); document.querySelectorAll('#ctl button').forEach(b => { const r = b.getBoundingClientRect(); if (r.bottom > innerHeight + 1) out.push('ボタンが 下に 出る：' + at + ' ' + b.textContent); if (b.scrollWidth > b.clientWidth + 1) out.push('ボタンの字が はみ出す：' + at + ' ' + b.textContent); }); };
    const to = a => { if (sen) { const d = dif(a, h); for (let i = 1; i <= 20; i++) { h += d / 20; draw(); } } else { Z.h = a; draw(); } }; // その 向きへ 体を 回す
    const lap = d => { for (let i = 0; i < 40; i++) { if (sen) h -= d * 2; draw(); } if (sen && Z.tot > 1) out.push('反対へ 回っても 数えた'); if (sen) { SEN.tilt = true; for (let i = 0; i < 30; i++) { h += d * 9; draw(); } if (Z.tot > 1) out.push('かたむけたまま 数えた'); SEN.tilt = false; } else B()[0].onpointerdown(); let k = 0; for (; k < 400 && !Z.fin; k++) { if (sen) h += d * 2; draw(); } if (!Z.fin) out.push('1周が 終わらない'); if (sen && Math.abs(k * 2 - 350) > 12) out.push('1周の 数え方：' + k * 2 + '度で 終わった'); };
    const play = (wrong, from) => { // wrong＝わざと まちがえる 回数
      let g0 = 0; for (; g0 < 200 && S.act !== 'mend'; g0++) {
        t = 0; draw(); see(S.id || S.n); const A = S.act;
        if (Z.p2 && tapFn) { tapFn(); see(S.id + ' 2まいめ'); }
        if (A === 'jutu') { lap(S.dir); see('じゅつの 後'); hit('次へ').click(); }
        else if (A === 'hajiku') { draw(); hit('はじく').click(); let k = 0; for (; k < 700 && !Z.fin; k++) draw(); log.push(+(k * .03).toFixed(1)); if (!Z.fin) return out.push('さじが 止まらない'); for (let i = 0; i < 40; i++) draw(); if (Math.abs(dif(Z.a, 180 - Z.h)) > 1) out.push('さじが 南を 指さない'); see('さじの 後'); hit('次へ').click(); }
        else if (A === 'muku') { const d = S.d, i = S.id; if (wrong > 0) { wrong--; to(d + 60); hit('ここだ').click(); if (S.id !== i.replace('q', 'x')) out.push('外れに ならない：' + i); see(S.id); hit('もう 1回').click(); if (Z.p2) tapFn(); hit('わからない').click(); if (S.id !== i.replace('q', 'x') || /おしい/.test($('say').textContent)) out.push('わからないの 返し：' + i); hit('もう 1回').click(); if (Z.p2) tapFn(); } to(d + 20); hit('ここだ').click(); if (S.id !== i.replace('q', 'k')) out.push('当たりに ならない：' + i + ' ' + S.id); }
        else if (B().length) B()[0].click(); else if (tapFn) tapFn(); else return out.push('進めない：' + (S.id || S.n));
      }
      if (S.act !== 'mend') return out.push('終わりまで 行けない'); draw(); see('結果');
    };
    MK.run(); if (sen) SEN.t = performance.now(); play(2); if (G.ok !== 2 || G.done.length !== 4) out.push('1回で 当てた 数：' + G.ok); hit('もう 1回').click(); play(0); if (G.ok !== 4 || !(G.sec >= 0)) out.push('もう 1回の 数：' + G.ok);
    if (localStorage.getItem('cq2') !== keep) out.push('記録が かわった'); MK.run(); T.saji = log; return out; // T.saji＝さじが 止まるまでの 秒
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
