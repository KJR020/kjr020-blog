---
title: "日本語の音声合成モデルを、3.1MBから2,950バイトまで軽量化してみた"
date: "2026-12-30T00:00:00+09:00"
draft: false
readAloud: true
tags: [TTS, 音声合成, 知識蒸留, 量子化]
description: "chibi-ttsやmame-ttsなどの公開モデルを参考に、3.1MBの日本語の音声合成モデルを、160KB版と、QRコードに入る2,950バイトのQR版まで軽量化しました。重みの数を減らす工夫と、減らしても聞き取れるようにする工夫を紹介します。"
---

KJR020です。2026年12月の後半、日本語の小さな音声合成（TTS）モデルが続けて公開されました。

12月19日に逆瀬川さんが紹介した[chibi-tts](https://nyosegawa.com/posts/chibi-tts-and-chibi-yomi/)は3.1MBで、ブラウザの中で動きます。約3GBの[Irodori-TTS v4.1-Small](https://huggingface.co/Aratako/Irodori-TTS-v4.1-Small)が合成した声から学習していて、大きさはその約1,000分の1です。1週間後にはchibi-ttsの出力をまねて学習した、さらに小さいモデルも出てきました。このように別のモデルの出力をまねて学習させる方法を**知識蒸留**、まねされる側のモデルを**教師モデル**と呼びます。

次の表は公開された順に並べたものです[^trend]。大きさは音声モデルだけの値で、漢字の読みを調べる辞書や、音を鳴らすプログラムは含みません。

| 公開日 | モデル | 大きさ | 特徴 |
| --- | --- | ---: | --- |
| 19日 | [chibi-tts](https://huggingface.co/simulacra-inc/chibi-tts) | 3.1MB | ブラウザの中で動く |
| 26日 | [mame-tts](https://github.com/shunmoridev/mame-tts) | 約202KB | chibi-ttsを教師モデルにした |
| 27日 | [kome-tts](https://github.com/satoru-net/kome-tts) | 15.8KBから | mame-ttsの構造を使い、chibi-ttsを教師モデルにした |
| 27日 | [Koyori-TTS Pico](https://github.com/yossy79/Koyori-TTS-Pico) | 996バイト | QRコード1枚に入る |
| 28日 | [awa-tts](https://github.com/sizumita/awa-tts) | 約2KB（推奨版） | 一番小さい版は252バイト |

私もkome-ttsを見て、公開されているコードや論文を参考に軽量化をやってみました。chibi-ttsを追加学習させた3.1MBのモデルを教師モデルにして、160KB版と、QRコード1枚に入る大きさを目標にした2,950バイトのQR版を作りました。QR版では上限まで使い、できるだけ聞き取りやすい声を目指しています。この記事では重みの数を減らすために使った工夫と、減らしても聞き取れるようにした工夫を紹介します。

この記事は、調査・実験・執筆にAIを使っています。

## TL;DR

- 3.1MBの教師モデルから、**160KB版**と、QRコード1枚に入る2,950バイトの**QR版**を作った
  - QRコードに入れたのはモデルだけで、音を鳴らすプログラムは別に要る
- QR版は大きさをほぼ変えずに構造と学習のしかたを見直し、音素誤り率を14.4%から2.6%に下げた
  - 一番大きく下がったのは、教師モデルが途中で出す予測値だけでなく、できあがった声の波形もまねさせたとき
- 一番好きな声は教師モデル。小さくしたモデルの中では160KB版が好みだった

| モデル | 大きさ<wbr>（バイト） | 教師モデル<wbr>との比 | 音素<wbr>誤り率 |
| --- | ---: | ---: | ---: |
| 教師モデル | 3,098,528 | 1 | 0.6% |
| 160KB版 | 157,888 | 約1/20 | 0.5% |
| QR版 | 2,950 | 約1/1,050 | 2.6% |

**音素誤り率**（以下、誤り率）は、正解の読みと違った音素（母音や子音）の割合です。テスト用の52文を読ませた声を、音声認識モデルにかけて計算しました[^asr]。認識側の聞き間違いも含みます。教師モデルと160KB版の差は2,067個中3個なので、どちらが聞き取りやすいとは言えません。

次の3つはそれぞれのモデルに「おかえり、今日はどんな一日だった？」と読ませた声です[^listen]。

<figure class="article-audio">
<figcaption>教師モデル（3.1MB）</figcaption>
<audio controls preload="none" src="/audio/posts/tts-size-and-quality/welcome-teacher.flac" aria-label="おかえり、教師モデル"></audio>
</figure>

<figure class="article-audio">
<figcaption>160KB版</figcaption>
<audio controls preload="none" src="/audio/posts/tts-size-and-quality/welcome-160.flac" aria-label="おかえり、160KB版"></audio>
</figure>

<figure class="article-audio">
<figcaption>QR版（2,950バイト）</figcaption>
<audio controls preload="none" src="/audio/posts/tts-size-and-quality/welcome-c.wav" aria-label="おかえり、QR版"></audio>
</figure>

## 軽量化の工夫の全体像

モデルごとの説明に入る前に、重みがどこにあり、何を減らすと小さくなるかを整理します。

今回のモデルはどれもchibi-ttsと同じ方式です。ニューラルネットワークが前後の音素を調べ、音の長さ、声の高さ、響き（音色）を予測します。その予測値を使って、信号処理で波形を作ります。

![読みから波形を作る流れの図。読みをニューラルネットワークに入れると、前後の音素を調べる4層、音の長さを予測する層、声の高さや響きを予測する7層を順に通る。その予測値から、信号処理で波形を作る。重みがあるのはニューラルネットワークだけで、信号処理にはない](/images/posts/tts-size-and-quality/flow.svg)
*重みがあるのはニューラルネットワークだけ。層の数は教師モデルの値で、音の長さを予測する小さな層は含まない*

モデルの大きさは重みの数と1個あたりのビット数でほぼ決まります。chibi-ttsの主な重みはもとから4ビットに量子化されています。**量子化**は重みを少ないビット数で表す方法で、[LLMの量子化の記事](/posts/llm/llm-quantization-methods/)で詳しく説明しました。4ビットより下げる方法も[BitTTS](https://arxiv.org/abs/2506.03515)などを参考に試しましたが、聞き取りにくくなったので、今回は主に重みの数を減らしています。

重みの数は層の数と幅で決まります。**層**は入ってきた数値を変換する計算のまとまりで、**幅**は1つの層が一度に扱う数値の個数です。層の重みの多くは、入る数値と出る数値の組み合わせごとに1個ずつあるので、幅を半分にすると約4分の1に減ります。

小さいモデルは教師モデルから重みを削ったものではなく、層の数と幅を減らして新しく用意し、最初から学習させたものです。次の表は3つのモデルを比べたものです。

| モデル | 層の数 | 幅 | 重みの数 |
| --- | ---: | ---: | ---: |
| 教師モデル | 11 | 192 | 約453万個 |
| 160KB版 | 6 | 64 | 約18万個 |
| QR版 | 2（繰り返して使う） | 20 | 5,066個 |

重みを減らすほど声は崩れやすくなります。そこで、重みの数を減らす工夫と、減らしても声を保つ工夫を組み合わせました。

| 工夫 | 役割 | 参考にしたもの |
| --- | --- | --- |
| **重み共有**（QR版だけ） | 同じ層を繰り返し使い、重みの数を減らす | mame-tts、kome-tts |
| 知識蒸留 | 教師モデルの予測値や波形をまねさせ、少ない重みでも声を保つ | mame-tts、[知識蒸留の論文](https://arxiv.org/abs/1503.02531) |
| **QAT**（量子化を考慮した学習） | 重みを丸めた状態で学習させ、丸めた後も声を保つ | kome-tts、[QATの論文](https://arxiv.org/abs/1712.05877) |

## 3.1MBの教師モデル

教師モデルはchibi-ttsに1人の声を追加学習させて作りました。手順はuezoさんが公開している[chibi-ttsの追加学習の記録](https://huggingface.co/uezo/maid-k2-3481-chibi-tts/blob/main/training/README.md)を参考にし、Irodori-TTS（v5）で合成した約101分の声を使っています。

できた教師モデルに16,134文（約19時間分）を読ませ、小さいモデルの正解にしました。まねさせるものは2つあります。

- **予測値**: ニューラルネットワークが出す、音の長さ、声の高さ、響き
- **波形**: 予測値から信号処理で作った声

重みの少ないモデルは予測値を完全にはまねできません。そこで波形でも比べ、できあがる声が近くなるように学習させます。

## 160KB版

作ったのはQR版が先ですが、手順が単純な160KB版から説明します。構造はchibi-ttsのままで、層の数を11から6に、幅を192から64に減らしました。

学習ではまず予測値を教師モデルに近づけ、次に波形も近づけました。予測値を学習している途中からはQAT（Quantization-Aware Training）に切り替え、重みを4ビットに丸めた状態で学習させています。先に作ったQR版の試作で、学習が終わってから4ビットに丸めると、息の音が目立ち、言葉が崩れたためです。

約18万個の重みの9割を4ビット、残りを16ビットか32ビットで保存し、ファイルは157,888バイトになりました。誤り率は0.5%で、教師モデルの0.6%とほぼ同じです。

大きさは100KB、160KB、250KB、500KBの4つを作りました。誤り率にはほとんど差がなく、聴き比べて一番好みだった160KBにしました。

<details>
<summary>4つの大きさの声を聴き比べる</summary>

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

</details>

## 2,950バイトのQR版

QR版ではQRコード1枚に入る[2,953バイト](https://www.qrcode.com/en/about/versionPage/versionPage31_40.html)を大きさの上限にしました。先に公開されたKoyori-TTS Picoは996バイトのモデルとデモページのURLを1枚に入れていて、スマートフォンで読み取るとブラウザで読み上げます。今回はURLを入れず、上限までモデルに使いました。そのため読み取っても音は鳴らず、鳴らすには約932KBの実行ファイルが別に要ります（公開はしていません）。

![QR版のモデル2,950バイトを入れたQRコード](/images/posts/tts-size-and-quality/qr-code.png)
*一番大きいバージョン40に、誤り訂正が一番弱いレベルLで入れた。残りは3バイト*

### 重みを使い回す

教師モデルと同じ数の11層を幅20で重ねると、重みは15,806個になります。1個4ビットでも約7.9KBあり、QRコードには入りません。

そこでmame-ttsとkome-ttsを参考に重み共有を使いました。前後の音素を調べる4層と、声の高さや響きを予測する7層を、それぞれ1つの層の繰り返しに置き換えています。QR版の層が1回に見るのは近くの音だけですが、同じ層でも繰り返し通すと見渡せる範囲が広がります。重みは5,066個に減り、ファイルは2,950バイトに収まりました。

### 同じ大きさのまま聞き取りやすくする

今の教師モデルを作る前にも、QRコードに入る2,939バイトのモデルを作っていました。これを旧QR版と呼びます。次の2つは旧QR版とQR版の声です。

<figure class="article-audio">
<figcaption>旧QR版（2,939バイト）</figcaption>
<audio controls preload="none" src="/audio/posts/tts-size-and-quality/change-b.wav" aria-label="おかえり、旧QR版"></audio>
</figure>

<figure class="article-audio">
<figcaption>QR版（2,950バイト）</figcaption>
<audio controls preload="none" src="/audio/posts/tts-size-and-quality/welcome-c.wav" aria-label="旧QR版との聴き比べ、おかえり、QR版"></audio>
</figure>

次の表は旧QR版からQR版までに変えたことを順に並べたものです。誤り率は開発中に使った52文の値で、TL;DRの14.4%と2.6%は別の52文で測りました。途中でほかの調整もしているので、差がそのまま1つの工夫の効果とは限りません。

| 変えたこと | 誤り率 |
| --- | ---: |
| 旧QR版 | 17.3% |
| 教師モデルを新しくし、幅を8から16に広げる | 13.3% |
| 波形もまねさせる | 4.2% |
| 文頭と語尾を多く学ばせる | 3.3% |
| 幅を20に広げ、母音の響きを微調整する（QR版） | 2.4% |

はじめに幅を広げました。QRコードの上限があるので、幅を広げるにはほかの部分を減らさなければなりません。教師モデルを新しくしただけでは誤り率は下がらず、構造を組み直して幅を16にすると下がりました。

次に波形もまねさせました。それまでまねさせていたのは予測値だけです。誤り率は一番大きく下がり、旧QR版で41件あった、「な行」が「ま行」に聞こえる誤りもなくなりました。

それでも文頭と語尾には誤りが残りました。学習では音声の一部をランダムに切り出して使います。調べると、文頭の子音が丸ごと入る確率は、半分の文で約4%以下でした。そこで文頭と語尾も選ばれやすくしました。

最後に音素1つを表す数値を減らし、空いた容量で幅を20に広げました。

## まとめ

160KB版は層の数と幅を減らして教師モデルをまねさせることで、誤り率をほとんど変えずに約20分の1まで小さくできました。QR版では同じ大きさでも、容量を何に使い、何をまねさせるかで、聞き取りやすさが大きく変わりました。

## 参考

- [QR版の測定記録（JSON）](/data/posts/tts-size-and-quality/results.json)
- [160KB版の測定記録（JSON）](/data/posts/tts-size-and-quality/distillation.json)
- [chibi-ttsの実装](https://github.com/simulacra-inc/chibi-tts/blob/47ea0989af8c150f4d9bbac10f695aba43556ead/src/chibi_tts/model.py)
- [BitTTS: Highly Compact Text-to-Speech Using 1.58-bit Quantization and Weight Indexing（arXiv:2506.03515）](https://arxiv.org/abs/2506.03515)
- [Distilling the Knowledge in a Neural Network（arXiv:1503.02531）](https://arxiv.org/abs/1503.02531)
- [Quantization and Training of Neural Networks for Efficient Integer-Arithmetic-Only Inference（arXiv:1712.05877）](https://arxiv.org/abs/1712.05877)

[^trend]: 公開日は、chibi-ttsが紹介記事、ほかはGitHubのリポジトリを作った日です（日本時間）
[^asr]: HuBERTをもとにした、日本語の音声認識モデルを使いました
[^listen]: 比べやすいように、音量を−21 LUFSにそろえています
