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
