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
    voiceOn = false; SV.sb = {}; SV.tl = {}; SV.done = {}; delete SV.at; go(0); if (B().some(b => /バッジ/.test(b.textContent))) out.push('クエストの 前に バッジの ボタンが 出る');
    QUESTS.forEach((Q, q) => { SV.done[q] = 1; }); let had = 0;
    QUESTS.forEach((Q, q) => {
      go(0); B().find(b => /せんにんの バッジ/.test(b.textContent)).click(); see('一覧'); B()[q].click(); see('バッジ' + q); B()[0].click(); see('話の 一覧' + q);
      for (let j = 0, N = B().length - 1; j < N; j++) {
        B()[j].click(); let k = 0; for (; S.act !== 'pickq' && k < 80; k++) { see('q' + q + ' 話' + j + ' ' + (S.t || S.sc.k)); const b = $('ctl').style.visibility === 'hidden' ? [] : B(); if (!b.length) { tapFn(); continue; } b[S.act === 'quiz' ? k % b.length : b.length - 1].click(); }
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
