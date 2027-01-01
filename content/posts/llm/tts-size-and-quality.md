---
title: "QRコードに入る音声合成モデルを作って、160KB版と聴き比べた"
date: "2026-12-30T00:00:00+09:00"
draft: false
readAloud: true
tags: [TTS, 音声合成, 知識蒸留, 量子化, PyTorch]
description: "chibi-ttsに続いて、豆、米、粟と日本語の音声合成モデルが小さくなりました。自分でもQRコードに入る2,950バイトのモデルと160KB版を作り、重みを丸めると読点の間が消えた原因を調べました。"
---

2026年12月、日本語の音声合成（TTS）モデルの小型化がちょっとしたブームになりました。

12月19日、逆瀬川さんがブラウザで動く[chibi-tts](https://nyosegawa.com/posts/chibi-tts-and-chibi-yomi/)を紹介しました。4ビット版は3.1MB。教師はAratakoさんの[Irodori-TTS v4.1-Small](https://huggingface.co/Aratako/Irodori-TTS-v4.1-Small)です。文章を読ませ、その声をお手本にchibi-ttsを学習させています。

1週間後、**今度はchibi-ttsが教師になりました**。別々の開発者から3日続けて小さなモデルが登場します。[^trend]

- 26日、[mame-tts](https://github.com/shunmoridev/mame-tts)（約202KB）。chibi-ttsを教師に、同じ重みを繰り返し使って小型化。
- 27日、[kome-tts](https://github.com/satoru-net/kome-tts)（最小15.8KB）。設計はmame-ttsがベースで、教師は同じくchibi-tts。
- 28日、[awa-tts](https://github.com/sizumita/awa-tts)（推奨版は約2KB）。chibi-ttsとkome-ttsから着想を得たそうです。

豆、米、粟と、名前までだんだん小粒になっています。私もkome-ttsを見て、QRコード1枚に入るモデルを作ってみました。

## QR版と160KB版を聴き比べる

最初の試作は2,939バイト。QRコードには入りましたが、何を言っているのかよく聞き取れませんでした。

そこで、Irodori-TTS v5の合成音声と元の話者の音声で[chibi-tts](https://huggingface.co/simulacra-inc/chibi-tts)を追加学習し、3.1MBの教師を作りました。

教師に16,134文、約19時間分を読ませ、小さなモデル（生徒）に話し方をまねさせました。これが知識蒸留です。

QR版を作り直し、同じ教師から100〜500KBのモデルも4つ作りました。やっぱり教師の声が一番好きで、生徒の中では**160KB版**が好みでした。

「おかえり、今日はどんな一日だった？」[^listen]

<figure class="article-audio">
<figcaption>QR版（2,950バイト）</figcaption>
<audio controls preload="none" src="/audio/posts/tts-size-and-quality/welcome-c.wav" aria-label="おかえり、QR版"></audio>
</figure>

<figure class="article-audio">
<figcaption>160KB版</figcaption>
<audio controls preload="none" src="/audio/posts/tts-size-and-quality/welcome-160.flac" aria-label="おかえり、160KB版"></audio>
</figure>

<figure class="article-audio">
<figcaption>教師（3.1MB）</figcaption>
<audio controls preload="none" src="/audio/posts/tts-size-and-quality/welcome-teacher.flac" aria-label="おかえり、3.1MB版"></audio>
</figure>

<details>
<summary>100KBから500KBまでの4つを聴き比べる</summary>

<figure class="article-audio">
<figcaption>100KB版</figcaption>
<audio controls preload="none" src="/audio/posts/tts-size-and-quality/welcome-100.flac" aria-label="4つの声の聴き比べ、おかえり、100KB版"></audio>
</figure>

<figure class="article-audio">
<figcaption>160KB版</figcaption>
<audio controls preload="none" src="/audio/posts/tts-size-and-quality/welcome-160.flac" aria-label="4つの声の聴き比べ、おかえり、160KB版"></audio>
</figure>

<figure class="article-audio">
<figcaption>250KB版</figcaption>
<audio controls preload="none" src="/audio/posts/tts-size-and-quality/welcome-250.flac" aria-label="4つの声の聴き比べ、おかえり、250KB版"></audio>
</figure>

<figure class="article-audio">
<figcaption>500KB版</figcaption>
<audio controls preload="none" src="/audio/posts/tts-size-and-quality/welcome-500.flac" aria-label="4つの声の聴き比べ、おかえり、500KB版"></audio>
</figure>

![「おかえり」の「り」の母音から「きょ」が始まるまでの長さ](/images/posts/tts-size-and-quality/welcome.svg)
*「り」の母音の始まりをそろえると、160KB版の「きょ」は教師より約53ミリ秒早く始まります。*

</details>

QR版の「おかえり」はWAVで131,116バイト。モデルは2,950バイトで、音声1本の約44分の1です。

![音声合成モデル2,950バイトを格納したQRコード](/images/posts/tts-size-and-quality/kuriko-qr.png)
*バージョン40、誤り訂正レベルL。[容量は2,953バイト](https://www.qrcode.com/en/about/versionPage/versionPage31_40.html)です。*

QRコードにモデルを入れると、残りは3バイト。読み上げる文章はあとから変えられます。[^size]

試作から増えたのは11バイトですが、教師も構造も学習方法も変えました。QR版では同じ重みを、音の並びを調べる処理で4回、声の変化を調べる処理で7回使い回します。

52文を音声認識にかけると、母音や子音の誤りは試作で298件、QR版で53件、160KB版で10件でした。認識側の聞き間違いも含みます。

<details>
<summary>52文の誤りを1文ずつ見る</summary>

<div data-tts-errors="/data/posts/tts-size-and-quality/results.json" data-example="お米を研ぐときは">

![テスト52文で音素の誤りが減った文、同数の文、増えた文の内訳](/images/posts/tts-size-and-quality/errors.svg)
*矢印の右側のモデルに替えて、音素の誤りが減った文、同じ文、増えた文を数えました。*

</div>

</details>

## 160KB版の作り方

教師の主な重みはすでに4ビットです。そこで生徒の層を減らし、入力の幅を192から64に狭めました。パラメータ数は約453万個から約18万個に減りました。

蒸留は3段階です。

1. 教師と生徒で音の長さをそろえて、声の高さと響きを比べます。長さの予測誤差は別に計算します。
2. 句をつなぎ替えた18万通りの読みで、間の取り方を学習させます。教師が休むかどうかを決める判定値が、境目の0に近いほど誤差を重く扱います。
3. 教師と生徒に同じ雑音とパルス列を与え、約1.19秒ずつ波形を比べます。息の音を作る乱数が違うだけで波形がずれるためです。

保存時には主な重みを4ビットに丸めます。これが量子化です。2段階目の途中からは学習中も重みを丸め、勾配は丸める前の重みに返しました。

保存形式は[`Q4_1`](https://huggingface.co/docs/hub/gguf)です。重みを32個ずつまとめ、最小値から最大値までを15等分します。各重みは、最も近い目盛りの番号（0〜15）で表せます。

番号は4ビットずつで計16バイト。最小値と目盛りの間隔が各2バイトなので、**32個で20バイト、1個あたり5ビット**です。

![1個目の番号10と17個目の番号12を合わせて、5バイト目のCAを作る](/images/posts/tts-size-and-quality/q4-block.svg)
*1個目の番号を下位4ビット、17個目を上位4ビットに入れます。*

一部の層は16ビットか32ビットで保存し、全体で716,768バイトから157,888バイトに縮めました。教師の約20分の1です。

## 読点で消えた0.23秒

同じ生徒を32ビットのまま保存したものと、量子化した160KB版を比べました。別に用意した検証用52文では、文中の休止記号47か所のうち1か所だけ間が消えました。

「犬も歩けば棒に当たるって、」のあと、32ビット版は約0.23秒休みます。160KB版はすぐに「散歩」と続けます。

<figure class="article-audio">
<figcaption>32ビットのまま保存</figcaption>
<audio controls preload="none" src="/audio/posts/tts-size-and-quality/walk-32.flac" aria-label="犬も歩けば、32ビットのまま保存"></audio>
</figure>

<figure class="article-audio">
<figcaption>160KB版</figcaption>
<audio controls preload="none" src="/audio/posts/tts-size-and-quality/walk-160.flac" aria-label="犬も歩けば、160KB版"></audio>
</figure>

モデルは「何フレーム休むか」と「休むかどうか」を別々に予測します。1フレームは約10.67ミリ秒です。[^gate]

| 保存形式 | 候補 | 判定値 | 休止フレーム数 |
| --- | ---: | ---: | ---: |
| 32ビット | 22.38 | ＋0.958 | 22 |
| 160KB版 | 22.60 | −0.115 | 0 |

長さの候補は四捨五入すると22フレームから23フレームに伸びました。ところが判定値が0を下回り、間そのものが消えました。

判定値を出す最後の層は32ビットのままです。手前の行列を、音の並びを処理する9個と長さを予測する2個に分けて調べました。どちらか一方だけを丸めると間は残り、両方を丸めると消えました。

<details>
<summary>丸める行列を変えた4通りの音声と教師の声</summary>

<figure class="article-audio">
<figcaption>丸めない</figcaption>
<audio controls preload="none" src="/audio/posts/tts-size-and-quality/walk-32.flac" aria-label="丸めない"></audio>
</figure>

<figure class="article-audio">
<figcaption>音の並びだけ</figcaption>
<audio controls preload="none" src="/audio/posts/tts-size-and-quality/walk-text.flac" aria-label="音の並びだけ"></audio>
</figure>

<figure class="article-audio">
<figcaption>音の長さだけ</figcaption>
<audio controls preload="none" src="/audio/posts/tts-size-and-quality/walk-duration.flac" aria-label="音の長さだけ"></audio>
</figure>

<figure class="article-audio">
<figcaption>両方（11個の行列）</figcaption>
<audio controls preload="none" src="/audio/posts/tts-size-and-quality/walk-both.flac" aria-label="両方（11個の行列）"></audio>
</figure>

<figure class="article-audio">
<figcaption>3.1MB版（教師）</figcaption>
<audio controls preload="none" src="/audio/posts/tts-size-and-quality/walk-teacher.flac" aria-label="犬も歩けば、3.1MB版の教師"></audio>
</figure>

</details>

## 112文で教師と比べる

最初のテスト52文に60文を加えました。声の高さと音の長さが教師に最も近かったのは500KB版。160KB版のずれは平均で0.89半音と3.63ミリ秒でした。音の長さに休止は含めていません。[^metrics]

文中の休止記号108か所のうち、間の有無が教師と違ったのは、量子化の前もあとも15か所でした。

ところが3か所で教師と同じになり、別の3か所で教師と違うようになりました。**合計は同じでも、6か所で読み方が変わっています。**

<figure class="article-audio">
<figcaption>うん、平気だよ。（教師、32ビット版、160KB版の順）</figcaption>
<audio controls preload="none" src="/audio/posts/tts-size-and-quality/fine.flac" aria-label="うん、平気だよ。教師、32ビット版、160KB版の順"></audio>
</figure>

印象に残ったのは「うん、」のあとの間です。教師は約0.29秒、32ビット版は約0.20秒待ちます。160KB版だけが「うん平気だよ」と一息で答えます。

<details>
<summary>間の有無が変わったほかの5か所</summary>

<figure><figcaption>かっこ内は教師、32ビット版、160KB版の順に、読点で休んだフレーム数です。</figcaption></figure>

<figure class="article-audio">
<figcaption>つま先だけ、…（26、0、22）</figcaption>
<audio controls preload="none" src="/audio/posts/tts-size-and-quality/toes.flac" aria-label="つま先だけ、まだ冷たいね。教師、32ビット版、160KB版の順"></audio>
</figure>

<figure class="article-audio">
<figcaption>駅の掲示板には、…（0、16、0）</figcaption>
<audio controls preload="none" src="/audio/posts/tts-size-and-quality/station.flac" aria-label="駅の掲示板には、の後。0、16、0フレーム"></audio>
</figure>

<figure class="article-audio">
<figcaption>時計、止まってない？（16、20、0）</figcaption>
<audio controls preload="none" src="/audio/posts/tts-size-and-quality/clock.flac" aria-label="時計、止まってない？（16、20、0）"></audio>
</figure>

<figure class="article-audio">
<figcaption>しょうゆを少し垂らすと、…（11、16、0）</figcaption>
<audio controls preload="none" src="/audio/posts/tts-size-and-quality/soy.flac" aria-label="しょうゆを少し垂らすと、の後。11、16、0フレーム"></audio>
</figure>

<figure class="article-audio">
<figcaption>半分眠ってたから、…（0、16、0）</figcaption>
<audio controls preload="none" src="/audio/posts/tts-size-and-quality/reply.flac" aria-label="半分眠ってたから、の後。0、16、0フレーム"></audio>
</figure>

</details>

<details>
<summary>モデル名を伏せて聴き比べる（5組）</summary>

<figure><figcaption>声の選択は任意で、結果の保存や送信はしません。</figcaption></figure>

<div id="welcome" data-tts-listen="welcome" data-pagefind-ignore>
<figure class="article-audio">
<figcaption>おかえり A</figcaption>
<audio controls preload="none" src="/audio/posts/tts-size-and-quality/welcome-a.wav" aria-label="おかえり A"></audio>
</figure>
<figure class="article-audio">
<figcaption>おかえり B</figcaption>
<audio controls preload="none" src="/audio/posts/tts-size-and-quality/welcome-b.wav" aria-label="おかえり B"></audio>
</figure>
<figure class="article-audio">
<figcaption>おかえり C</figcaption>
<audio controls preload="none" src="/audio/posts/tts-size-and-quality/welcome-c.wav" aria-label="おかえり C"></audio>
</figure>
<figure data-questions>
<p>好みの声</p>
<details>
<summary>声のモデルとサイズを見る</summary>
<p>A　<span>Nano版（8,913バイト）</span></p>
<p>B　<span>3.1MB版（3,098,528バイト）</span></p>
<p>C　<span>QR版（2,950バイト）</span></p>
</details>
</figure>
</div>

<div id="change" data-tts-listen="change" data-pagefind-ignore>
<figure class="article-audio">
<figcaption>今日は A</figcaption>
<audio controls preload="none" src="/audio/posts/tts-size-and-quality/welcome-c.wav" aria-label="今日は A"></audio>
</figure>
<figure class="article-audio">
<figcaption>今日は B</figcaption>
<audio controls preload="none" src="/audio/posts/tts-size-and-quality/change-b.wav" aria-label="今日は B"></audio>
</figure>
<figure data-questions>
<p>「今日は」がはっきり聞こえる声</p>
<details>
<summary>声のモデルとサイズを見る</summary>
<p>A　<span>QR版（2,950バイト）</span></p>
<p>B　<span>旧QR版（2,939バイト）</span></p>
</details>
</figure>
</div>

<div id="kome" data-tts-listen="kome" data-pagefind-ignore>
<figure class="article-audio">
<figcaption>米粒 A</figcaption>
<audio controls preload="none" src="/audio/posts/tts-size-and-quality/kome-a.wav" aria-label="米粒 A"></audio>
</figure>
<figure class="article-audio">
<figcaption>米粒 B</figcaption>
<audio controls preload="none" src="/audio/posts/tts-size-and-quality/kome-b.wav" aria-label="米粒 B"></audio>
</figure>
<figure data-questions>
<p>「ちゃんと」が聞き取りやすい声</p>
<p>「かな」の響きが好みの声</p>
<details>
<summary>声のモデルとサイズを見る</summary>
<p>A　<span>Micro版（14,812バイト）</span></p>
<p>B　<span>Nano版（8,913バイト）</span></p>
</details>
</figure>
</div>

<div id="casual" data-tts-listen="casual" data-pagefind-ignore>
<figure class="article-audio">
<figcaption>まあ、いいけど A</figcaption>
<audio controls preload="none" src="/audio/posts/tts-size-and-quality/casual-a.wav" aria-label="まあ、いいけど A"></audio>
</figure>
<figure class="article-audio">
<figcaption>まあ、いいけど B</figcaption>
<audio controls preload="none" src="/audio/posts/tts-size-and-quality/casual-b.wav" aria-label="まあ、いいけど B"></audio>
</figure>
<figure class="article-audio">
<figcaption>まあ、いいけど C</figcaption>
<audio controls preload="none" src="/audio/posts/tts-size-and-quality/casual-c.wav" aria-label="まあ、いいけど C"></audio>
</figure>
<figure data-questions>
<p>普段の会話で好みの声</p>
<details>
<summary>声のモデルとサイズを見る</summary>
<p>A　<span>3.1MB版（3,098,528バイト）</span></p>
<p>B　<span>QR版（2,950バイト）</span></p>
<p>C　<span>Nano版（8,913バイト）</span></p>
</details>
</figure>
</div>

<div id="pause" data-tts-listen="pause" data-pagefind-ignore>
<figure class="article-audio">
<figcaption>文の間 A</figcaption>
<audio controls preload="none" src="/audio/posts/tts-size-and-quality/pause-a.wav" aria-label="文の間 A"></audio>
</figure>
<figure class="article-audio">
<figcaption>文の間 B</figcaption>
<audio controls preload="none" src="/audio/posts/tts-size-and-quality/casual-a.wav" aria-label="文の間 B"></audio>
</figure>
<figure data-questions>
<p>「まあ、いいけど」の前の間が自然な声</p>
<details>
<summary>間の違いを見る</summary>
<p>A　<span>合成したまま</span></p>
<p>B　<span>文の間に無音を追加</span></p>
</details>
</figure>
</div>

</details>

調査、実装、学習、音声の生成、測定、執筆にAIを使いました。

## 参考

- [QR版と52文の測定記録（JSON）](/data/posts/tts-size-and-quality/results.json)
- [160KB版と112文の測定記録（JSON）](/data/posts/tts-size-and-quality/distillation.json)
- [PyTorchで試す6つの例](/data/posts/tts-size-and-quality/examples.py)
- [chibi-ttsの実装](https://github.com/simulacra-inc/chibi-tts/blob/47ea0989af8c150f4d9bbac10f695aba43556ead/src/chibi_tts/model.py)

[^trend]: 3件の日付はGitHubのリポジトリ作成日（日本時間）、容量は辞書や実行ファイルを除いた音声モデルの値です。
[^listen]: 「おかえり」は選定後に合成し、試聴音声は−21 LUFSにそろえました。
[^size]: QR版には別途、約932KBの実行ファイルとWindowsの読み取り機能が必要です。
[^gate]: 候補と判定値はPyTorchで再計算し、長さはWebAssemblyの合成記録から取りました。
[^metrics]: 高さはFCPEで推定し、絶対誤差は文ごとに平均してから112文で平均しました。
