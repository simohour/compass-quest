# 音の発注書（Suno 用）

作成日：2026-12-10

## 使い方

1. 下の「貼る文」を Suno にそのままコピーして貼り、生成する。
2. 歌なしの設定（Instrumental＝歌を入れない）があれば、入れておく。
3. 何曲か出てくるので、いちばん合うものを1つ選ぶ。**どこかで聞いたことのある旋律に聞こえたら、それは使わず作り直す。**
4. mp3 で保存し、下の表の「ファイル名」に変えて、作業フォルダの `audio/` に入れる。
   場所：`Dropbox/40_AI開発/GAME/COMPASS/audio/`
5. 入れたら教えてください。長さの切りそろえと、くり返しのつなぎ目は私が調整します。

- 効果音（4〜6番）は、Suno の効果音用の機能（Sounds）があればそちらで作る。見つからなければ飛ばしてよい。その場合は、いまの電子音のまま使う。
- 私は Suno の画面を見ていないので、ボタンの名前や場所は実際と違うかもしれません。

## 一覧

| 番号  | ファイル名              | 使う場面            | 長さの目安        |
| --- | ------------------ | --------------- | ------------ |
| 1   | `bgm_title.mp3`    | タイトルとクエスト選択     | 40〜60秒（くり返し） |
| 2   | `bgm_scroll.mp3`   | 足あとの巻物（結果を見る場面） | 30〜50秒（くり返し） |
| 3   | `jingle_clear.mp3` | 合格の決め曲          | 5〜8秒         |
| 4   | `se_drum.mp3`      | 「しらべる」の太鼓       | 3秒           |
| 5   | `se_chest.mp3`     | 宝箱を見つけた         | 2秒           |
| 6   | `se_monster.mp3`   | 魔物（しくじり）が出た     | 2秒           |
| 7   | `se_levelup.mp3`   | レベルアップ（2026-12-10 追加） | 2〜3秒        |

コンパス操作中と歩行中は、わざと無音にします（針を読む集中と、歩数を数えるじゃまをしないため）。

## 1. タイトルとクエスト選択の曲

ねらい：旅立ちのわくわく。明るく、ゆったりした行進。歌なし。くり返して流せるよう、盛り上げの前置きも終わりの余韻もなし。

貼る文：

```
Instrumental only, no vocals. Original 8-bit chiptune adventure theme for a retro pixel RPG title screen. Bright, hopeful, gentle march, 100 BPM, C major. Square-wave lead, triangle bass, light noise percussion. Simple 8-bar melody, steady energy, no intro build-up, no ending, no fade-out, loopable. About 45 seconds.
```

## 2. 足あとの巻物の曲

ねらい：歩きおえて結果をながめる、おだやかな時間。落ちついていて、少しほっとする。歌なし。くり返し用。

貼る文：

```
Instrumental only, no vocals. Original 8-bit chiptune piece for a calm results screen in a retro pixel RPG. Warm, reflective, peaceful, 76 BPM, F major. Soft triangle-wave lead, slow gentle arpeggios, very light percussion. Simple and quiet, steady energy, no intro build-up, no ending, no fade-out, loopable. About 40 seconds.
```

## 3. 合格の決め曲

ねらい：短いファンファーレ。「やった！」で終わる。くり返さない。

貼る文：

```
Instrumental only, no vocals. Original short 8-bit chiptune victory fanfare for a retro pixel RPG. Triumphant and joyful, 130 BPM, C major. Square-wave lead with a rising melody, ends on one long held major chord. About 6 seconds total, clear ending, no fade-in.
```

## 4. 「しらべる」の太鼓（効果音）

ねらい：結果が出る前の3秒のどきどき。だんだん強くなり、最後の一打ちの手前でぴたりと止まる。

貼る文：

```
Sound effect, no melody. A suspenseful drum roll on a low deep drum, starting soft and growing louder for 3 seconds, then stopping suddenly with no final hit. Dry, no reverb tail. 3 seconds.
```

## 5. 宝箱を見つけた（効果音）

ねらい：きらきらした、うれしい短い音。上へかけあがる。

貼る文：

```
Sound effect. A short sparkling 8-bit chiptune reveal jingle, fast rising arpeggio ending on a bright high note, joyful treasure-found feeling. 2 seconds, no fade-in.
```

## 6. 魔物が出た（効果音）

ねらい：「あっ、しくじった」のおどけた音。こわすぎない。下へ落ちる。

貼る文：

```
Sound effect. A short comical 8-bit chiptune sting, low descending notes with a playful wobble, mischievous not scary. 2 seconds, no fade-in.
```

## 7. レベルアップの効果音（2026-12-10 追加）

ねらい：「強くなった！」と一目で分かる、上へかけ上がる明るい音。合格の決め曲より短く、きらっとしている。

貼る文：

```
Sound effect. A short triumphant 8-bit chiptune level-up sting, fast rising arpeggio ending on a bright sparkling high note, joyful and rewarding. 2 to 3 seconds, no fade-in.
```

ファイル名 `se_levelup.mp3` で `audio/` に入れてください。届くまでは電子音が代わりに鳴ります。

## 注意

- 作品名、作曲家の名前、「〜風」という言葉は貼る文に足さないでください（既存の曲に似てしまうのを避けるため）。
- 雰囲気を変えたいときは、日本語で「もっと明るく」「もっとゆっくり」などと教えてください。貼る文を直します。
