# tools/iikae.txt を検査して、docs/第2版_言い回しの決まり.md の一覧の部分を書き直す。
# 使い方：python3 tools/iikae_check.py        （検査だけ）
#         python3 tools/iikae_check.py --write （検査して、一覧を書き直す）
import re, sys, os
HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, 'iikae.txt')
DOC = os.path.join(HERE, '..', 'docs', '第2版_言い回しの決まり.md')
MARK = '## 全セリフの「今 → 直した後」'
NAME = {'na': '語り', 'sen': '仙人', 'han': '班長', 'lead': 'リーダー', 'me': 'きみ', 'ms': 'ミッション', 'opt': 'きみの質問', 'lab': '絵の上の言葉',
        'yaku': '役人', 'bakin': 'ばきん', 'kaji': 'かじ取り', 'suna': '子ども', 'shin': 'しんかつ', 'ino': 'いのう'}  # 下は 昔の 人（版46）

rows, sec = [], None   # (章, 番, 今の人, 後の人, 今, 後)  今='＋'は新しいコマ、後='✕'は取る、後=None はそのまま
for l in open(SRC, encoding='utf-8'):
    l = l.rstrip('\n')
    if l.startswith('## '): sec = l[3:]; continue
    if not l or l.startswith('#'): continue
    n, w, t = l.split(' | ', 2)
    w0, w1 = (w.split('>') + [w])[:2]
    assert w0 in NAME and w1 in NAME, l
    old, new = (t.split(' => ') + [None])[:2]
    rows.append((sec, n, w0, w1, old, new))

bad = []
IMP = re.compile(r'(しろ|みろ|見ろ|てろ|行け|言え|止まれ|[くぐすつぬぶむる]な|なさい|[けせめれえ])[。！、]')
for sec, n, w0, w1, old, new in rows:
    s = old if new is None else new          # 画面に出る文
    if s == '✕': continue
    tag = f'{sec} {n} {NAME[w1]}：{s}'
    if len(s) > 48: bad.append('48字ごえ ' + tag)
    if w1 in ('han', 'lead', 'sen', 'na', 'ms', 'lab') and IMP.search(s): bad.append('命令形かも ' + tag)
    if re.search(r'だめ|おまえ|おっと|やるな', s): bad.append('使わない言い方 ' + tag)
    if w1 == 'han':
        if re.search(r'だぞ|るぞ|だな[。、]|おれ|じゃ ない', s): bad.append('班長に合わない ' + tag)
        if re.search(r'(です|ます)[。か？]', s) and 'リーダー' not in s and 'さん、' not in s: bad.append('班長の です・ます ' + tag)
    if w1 == 'lead' and re.search(r'(です|ます|でしょう|ません|ました)[。か？、]|わたし', s): bad.append('リーダーの です・ます ' + tag)
    if w1 == 'sen' and not re.search(r'じゃ|のう|おる|くれんか|見せよう|思う？', s): bad.append('仙人の語尾 ' + tag)

cnt = {'そのまま': 0, '直す': 0, '足す': 0, '取る': 0}
for r in rows:
    cnt['足す' if r[4] == '＋' else '取る' if r[5] == '✕' else 'そのまま' if r[5] is None else '直す'] += 1
print(f'全{len(rows)}行：', '、'.join(f'{k} {v}' for k, v in cnt.items()))
print('画面に出る文の最長：', max(len(r[4] if r[5] is None else r[5]) for r in rows), '字')
print('ひっかかった行：', len(bad)); print('\n'.join(bad))

if '--write' in sys.argv:
    out = [f'{MARK}（全{len(rows)}行：直す {cnt["直す"]}、新しく足す {cnt["足す"]}、取る {cnt["取る"]}、そのまま {cnt["そのまま"]}）',
           '太字が直した後。「（そのまま）」は変えない行。「（新しく足す）」は新しいコマ。番号の後ろの言葉（外れ、おした時 など）は、そのセリフが出る時。',
           '「人」が「きみの質問」の行は、きみがえらぶ質問のボタン。「おした時」「おさない時」は「あれ？」のボタンの事。']
    cur = None
    for sec, n, w0, w1, old, new in rows:
        if sec != cur:
            cur = sec; out += ['', f'### {sec}', '', '| 番 | 人 | 今 | 直した後 |', '|---|---|---|---|']
        who = NAME[w0] if w0 == w1 else f'{NAME[w0]} → {NAME[w1]}'
        a = '（新しく足す）' if old == '＋' else old
        b = '（そのまま）' if new is None else '（取る）' if new == '✕' else f'**{new}**'
        out.append(f'| {n} | {who} | {a} | {b} |')
    t = open(DOC, encoding='utf-8').read()
    assert t.count(MARK) == 1
    open(DOC, 'w', encoding='utf-8').write(t.split(MARK)[0] + '\n'.join(out) + '\n')
    print('一覧を書き直した')
