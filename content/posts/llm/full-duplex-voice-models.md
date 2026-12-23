---
title: "Full Duplex音声対話モデルのアーキテクチャまとめ"
date: "2026-12-24T00:00:00+09:00"
draft: false
readAloud: true
tags: [LLM, 音声対話, Full Duplex, アーキテクチャ]
description: "Speech-to-Speechの音声AIのうち、話しながら同時に聞けるFull Duplex（全二重）のモデルについて、Moshiなどの論文とGemini・GPT-Liveの公式ドキュメントをもとにアーキテクチャをまとめました。"
---

KJR020です。最近は音声AIエージェントを業務で開発しています。

自認はWebエンジニアのつもりでしたが、プロジェクトの体制上はデータサイエンティストと書かれていて、自分が何エンジニアなのか分からなくなってきました。

今回は音声AIの中でも、音声を受け取って音声で返すSpeech-to-Speechのモデル、特にLiveモデルやFull Duplex（全二重）と呼ばれるモデルについてまとめてみました。

この記事は、AIを使って調査した内容をもとに構成しています。

## TL;DR

- Full Duplexのモデルは、自分が話している間も相手の音声を入力として受け取り続ける
- アーキテクチャは大きく2つの観点で分類できる
  - **ターンテイキング**（いつ話し、いつ聞くか）をどこで判断するか
  - 二人分の**音声をどう並べるか**

## 今回取り上げるモデル

Full Duplexのモデルは、AIプロバイダーなどが開発する非公開のモデルと、論文やOSSで構造が公開されているものに分けられます。

### AIプロバイダーのモデル

| モデル | 提供元 | 使えるAPI |
| --- | --- | --- |
| [Gemini Live Duplex 1](https://aistudio.google.com/docs/live-api/duplex) | Google | Gemini API |
| [GPT-Live](https://openai.com/index/introducing-gpt-live-1-in-the-api/) | OpenAI | OpenAI API、[AzureのVoice Live API](https://learn.microsoft.com/en-us/azure/ai-services/speech-service/how-to-voice-live-gpt-live)（プレビュー版） |

日本では、Shizuku AIが2026年11月に発表した「Shizuku-Duplex」が話題になりました。日本語で会話できるFull Duplexのモデルです。[技術ブログ](https://shizuku.ai/blog/1/)とデモが公開されていますが、APIや重みの公開は案内されていません[^shizuku]。

### 論文・OSSのモデル

2022年にMetaなどが発表した[dGSLM](https://arxiv.org/abs/2203.16502)が先駆けです[^dgslm]。2024年の後半からは、LLMを使ったモデルが続けて発表されました。

| 発表 | モデル | 公開されているもの |
| --- | --- | --- |
| 2024年9月 | [Moshi](https://arxiv.org/abs/2410.00037) | 論文、コード、重み |
| 2024年9月 | [SyncLLM](https://arxiv.org/abs/2409.15594) | 論文 |
| 2024年10月 | [OmniFlatten](https://arxiv.org/abs/2410.17799) | 論文 |
| 2024年11月 | [Freeze-Omni](https://arxiv.org/abs/2411.00774) | 論文、コード、重み |
| 2025年5月 | [SALM-Duplex](https://arxiv.org/abs/2505.15670) | 論文、コード |

## 半二重と全二重

よくある音声ボットは、相手が話し終わるのを待ってから話し始めます。トランシーバーのように一度に片方しか話せない方式で、半二重（Half Duplex）と呼ばれます。

全二重（Full Duplex）は電話に近い方式です。話している間も相手の声が届くので、割り込みや相づちにその場で反応できます。次の図は同じ会話での両者の違いを示しています。

![半二重では、ユーザーが話し終わってからボットが話し始める。全二重では、ボットが話している間もユーザーの音声を聞き続ける](/images/posts/full-duplex-voice-models/half-and-full.svg)
*半二重は聞く時間と話す時間が分かれ、全二重は聞く時間が途切れない*

では、「話しながら聞く」ことをモデルの中でどう実現しているのでしょうか。

## ターンテイキングをどこで判断するか

会話の中で、いつ話し始め、いつ相手に譲るかを調整することを**ターンテイキング**（turn-taking、話者交替）と呼びます。音声対話では関連する次の用語もよく使われます[^turn-taking]。

- エンドポインティング（endpointing）：相手の発話が終わったことを検出する
- バージイン（barge-in）：相手が話している途中で割り込む
- バックチャネル（backchannel）：「うん」「はい」のような相づちを打つ。話す番を取るつもりはない

半二重のボットはエンドポインティングで発話の終わりを見つけてから話し始めます。全二重では自分が話している間も相手の声が届くので、それが割り込みなのか相づちなのかを判断し、話し続けるか譲るかを決める必要があります。

取り上げたモデルはこの判断をどこで下すかによって分類できます。2026年の[サーベイ論文](https://arxiv.org/abs/2606.19453)は、判断の位置で設計をL0からL3に分けています[^survey]。次の図でL0からL3を選ぶと、判断の位置が変わります。

<div data-duplex-figure="decision">

![音声が前処理、LLM、生成するトークンへと流れる図。L0はLLMの手前、L1はLLMの隠れ状態、L2は生成するトークン、L3は連続的な潜在表現で判断する](/images/posts/full-duplex-voice-models/decision.svg)
*ターンテイキングを判断する位置*

</div>

L0はLLMの外で判断します。音声区間の検出（VAD）や発話終了の判定器が、LLMに渡すタイミングを決めます。

L1では、小さな判定器がLLMの隠れ状態を読み取ります。LLMの理解を判断に使える一方、判定器は別の部品として残ります。

L2には独立した判定器がありません。次に生成するトークン自体に、話すか黙るかが含まれます。

L3は連続的な潜在表現を共有する案です。サーベイの時点で、公開されたシステムはないとされています。

ここからは、L2とL1の代表的なモデルを見ていきます。

## 音声をトークンにするコーデック

24kHzの音声は1秒あたり24,000個の数値の列です。そのままLLMに入れるには長すぎるので、短いトークンの列に圧縮します。そのために使うのが**コーデック**（codec）です。

コーデックはcoderとdecoderを合わせた言葉で、データを圧縮するエンコーダーと、元に戻すデコーダーの組を指します。MP3やOpusもコーデックの一種です。音声対話モデルでは、これをニューラルネットワークで作ったニューラル音声コーデックを使い、次の3つの部品で処理します[^codec]。

1. エンコーダーが波形をフレームごとのベクトルに変換する
2. 量子化器がベクトルを決まった候補の番号に置き換える。この番号がトークンになる
3. デコーダーがトークンから波形を復元する

エンコードは波形を圧縮する片道の処理で、コーデックは復元まで含めた仕組み全体の名前です。モデルが聞くときは1と2で音声をトークンにし、話すときは生成したトークンを3で音声に戻します。

Moshiが使うコーデック「Mimi」を例にします。次の図は波形がトークンになるまでの流れです。

![24kHzの波形を80ミリ秒のフレームに区切り、1フレームを8個のトークンに変換する流れ](/images/posts/full-duplex-voice-models/codec.svg)
*Mimiは80ミリ秒の音声を8個のトークンで表す*

Mimiは24kHzの波形を80ミリ秒ごとのフレームに区切ります。1秒あたり12.5フレームです。トークンは2048種類しかなく、1個では1フレームの音を表しきれないため、8個を組み合わせて表します。1個目が主に意味を、残りの7個が音の細部を担当します[^moshi]。

2048種類のトークンは1個で11ビットなので、11ビット × 8個 × 12.5フレームで、1秒あたり約1.1キロビットになります。

## Moshi：17本のストリームを並べる

MoshiはKyutaiが公開したFull Duplexのモデルです。これを追加学習した派生モデルに、声と人物像を指定できるNVIDIAの「[PersonaPlex](https://github.com/NVIDIA/personaplex)」があります[^personaplex]。Moshiのコードと重みは次のリポジトリにあります。

<https://github.com/kyutai-labs/moshi>

Moshiはユーザーの音声とMoshi自身の音声を混ぜず、別々のストリームとして扱います。

ここでのストリームは、80ミリ秒ごとに1個ずつトークンが増えていく列のことです。1フレームの音声は8個のトークンになるので、1個目だけを時間順に並べた列、2個目だけを並べた列と分けていくと、一人分の音声が8本の列になります。マイクが8つあるわけではなく、1つの音声を8本のトークン列で表しています。

- ユーザーの音声：8本
- Moshi自身の音声：8本
- Moshiが話す内容のテキスト：1本

合計17本が80ミリ秒ごとに1列ずつ進みます。テキストのストリームはMoshiの発話だけのもので、ユーザーの発話を文字にしたストリームはありません。次の図は横1行が1本のストリーム、縦1列が1フレームです。「流す」を押すとストリームが進み、「押している間、話す」を押すと、その間だけユーザーの音声が入ります。

<div data-duplex-figure="streams">

![ユーザーの音声8本、Moshiのテキスト1本、Moshiの音声8本が、時間とともに並んで進む図。Moshiが黙っている間も、テキストのPADと無音のトークンが生成される](/images/posts/full-duplex-voice-models/streams.svg)
*Moshiの17本のストリーム。Moshiの返事や譲るタイミングは説明のために決めた動きで、実際のモデルの出力ではない*

</div>

### 話していても入力が途切れない

Moshiは学習時に両方のストリームを予測しますが、推論時にはユーザー側の予測を使わず、マイクから届いた実際の音声に置き換えます。そのため、Moshiが話している間もすべてのフレームに相手の音声が入ります。

### 黙っていても生成が止まらない

黙っている間もモデルは止まりません。テキストにはパディング（PAD）、音声には無音にあたるトークンを生成し続けます。「黙る」ことも毎フレームの生成結果の1つです。L2に独立した判定器がいらないのはこのためです。

### 音声より先にテキストを予測する

Moshiのテキストは「Inner Monologue」と呼ばれます。自分がこれから話す内容を音声より先にテキストとして予測することで、話す内容の質を上げる仕組みです。

### 2つのTransformerで分担する

17本を80ミリ秒ごとに処理するために、Moshiは2つのTransformerを使います。次の図はその分担を示しています。

![Temporal Transformerがフレームごとに1回動いてテキストのトークンを予測し、Depth Transformerがそれを受けて1フレームの中の音声のトークンを順に生成する図](/images/posts/full-duplex-voice-models/transformers.svg)
*時間方向は大きなモデル、1フレームの中は小さなモデルが担当する*

- **Temporal Transformer**は時間方向を担当する。70億パラメータの言語モデル「Helium」が本体で、17本の埋め込みの和を1フレームに1回受け取り、その出力からテキストのトークンを予測する
- **Depth Transformer**は1フレームの中を担当する。6層の小さなモデルで、Temporal Transformerの出力とテキストのトークンを受け取り、音声のトークンを1個ずつ順に生成する

大きいモデルを動かす回数は1秒に12.5回で済みます。理論上の遅延は160ミリ秒です。内訳は、フレームの長さの80ミリ秒と、音の細部を遅らせる80ミリ秒です。論文では、実際の遅延は約200ミリ秒と報告されています。

## 二人の音声をどう並べるか

17本を並列に持つ以外にも、二人分の音声をLLMに渡す方法はあります。次の図で方式を選ぶと、同じ会話がどう並ぶかを見比べられます。

<div data-duplex-figure="layouts">

![二人の音声の並べ方。Moshiは並列、OmniFlattenはチャンクごとに1本の列、SyncLLMは交互、SALM-Duplexは埋め込みの足し算](/images/posts/full-duplex-voice-models/layouts.svg)
*同じ長さの会話を4つの方式で並べたもの*

</div>

### OmniFlatten：1本の列に平らに並べる

OmniFlattenは短いチャンクごとに、入力音声、出力テキスト、出力音声の順で1本の列に並べます。論文の本文では、テキスト2個と音声10個を1チャンクとしています[^omniflatten]。GPT型のモデルを、構造を変えずに使えるのが利点です。学習の最後の段階ではテキストも列から外します。

### SyncLLM：交互に並べて先を予測する

SyncLLMは160〜240ミリ秒のチャンクで、自分と相手の音声を交互に並べます。相手のチャンクがまだ届いていないときは、モデルが予測して先へ進み、本物が届いたら置き換えます[^syncllm]。

### SALM-Duplex：時刻を揃えて足し算する

SALM-Duplexはユーザー側とエージェント側の埋め込みを、時刻を揃えて足し算し、LLMに入れます[^salm]。同じ時刻のものを足すので、二人分の音声があっても列は長くなりません。

## Freeze-Omni：隠れ状態から判断する

ここまでは、トークンで判断するL2のモデルでした。L1の例として、Freeze-Omniを取り上げます。

[Freeze-Omni](https://github.com/VITA-MLLM/Freeze-Omni)は名前のとおりLLMを凍結し、重みを変えずに使います。最終層の後ろに小さな分類層を付け、音声のチャンクごとに次の3つから選びます[^freeze]。

- 聞き続ける
- 割り込んで応答する
- 割り込まずに終える

ユーザーが話し始めたことは外部のVADが検出します。そのため、L0とL1を組み合わせた構成とも言えます。

既存のLLMをそのまま使えるのは大きな利点です。一方でサーベイは、二人が同時に話す状態について、L1の対応を部分的と整理しています。

## AIプロバイダーのモデルの公開情報

ここからは、公式ドキュメントや技術ブログで公開されている情報に限られます。

### Gemini Live Duplex 1

GoogleのLiveモデルには、ターン制のGemini Liveと、Full Duplexの[Gemini Live Duplex 1](https://aistudio.google.com/docs/live-api/duplex)があります。

| | Gemini Live | Gemini Live Duplex 1 |
| --- | --- | --- |
| 方式 | 割り込みのできるターン制 | Full Duplex |
| 発話の区切り | VADで検出する | モデルが決める |
| 割り込まれたとき | 生成を取り消し、`interrupted`で知らせる | `interrupted`は届かない |

Gemini Live Duplex 1は、音声と毎秒1枚の映像を、自分の発話と同じ時間軸で処理します。裏では推論モデルが並行して動き、ツールの呼び出しと検索を担当します。その間も音声モデルは会話を続けます[^gemini]。

### GPT-Live

OpenAIのGPT-Liveは、聞きながら同時に話せるモデルです。OpenAIは、ターンを基本にしたモデルではなく、入ってくる音声と出ていく音声を1つのモデルがまとめて扱うと説明しています。話し始めるタイミングはモデルが決め、開発者は`speech_eagerness`で積極さを調整できます[^gpt-live]。

GPT-Liveは会話を担当し、推論やツールの呼び出しは裏のモデルに任せます。この仕組みは[委任（delegation）](https://developers.openai.com/api/docs/guides/live-delegation)と呼ばれます。[GPT-Live-1.2](https://developers.openai.com/api/docs/models/gpt-live-1.2)では映像の入力にも対応しました。詳しくはOpenAIの発表を参照してください。

<https://openai.com/index/introducing-gpt-live-1-in-the-api/>

### Shizuku-Duplex

次の動画は、Shizuku AIが公開しているデモです。

<figure class="article-video">
<iframe src="https://www.youtube-nocookie.com/embed/qlQWHgy8weI" title="Shizuku-Duplex: Japanese Full-Duplex Model for Natural Conversation" loading="lazy" referrerpolicy="strict-origin-when-cross-origin" allow="encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>
<figcaption>出典：<a href="https://www.youtube.com/watch?v=qlQWHgy8weI">Shizuku-Duplex: Japanese Full-Duplex Model for Natural Conversation</a>（AIしずく | Shizuku）</figcaption>
</figure>

Shizuku AIは、[技術ブログ](https://shizuku.ai/blog/1/)で仕組みの一部を公開しています。

<https://shizuku.ai/blog/1/>

モデルは80ミリ秒ごとに、ユーザーの音声と、直前に自分が出したテキストと音声のトークンを受け取り、次の音声とテキスト、アクションを出力します。話し始めるタイミングも話し終えるタイミングも、モデル自身が決めます[^shizuku]。

音声より少し先にテキストを書く「Inner Monologue」は、Moshiにもある仕組みです。Web検索などは裏のモデルに任せ、その間も会話を続けます。

Gemini Live Duplex 1、GPT-Live、Shizuku-Duplexは、会話を続けるモデルと裏で考えるモデルを分けている点が共通しています。

### 公開されていないこと

Gemini Live Duplex 1とGPT-Liveについては、次の点が公式ドキュメントに見つかりませんでした。

- 音声コーデックの種類
- 二人の音声の並べ方
- モデルの層の構成

そのため、論文・OSSのモデルのどれに近い方式なのかは分かりません。Shizuku-Duplexも、使っているコーデックとLLMの名前は公開していません。

## まとめ

ここまでのモデルを2つの観点で並べると、次のようになります。

| モデル | ターンテイキングの判断 | 二人の音声の並べ方 |
| --- | --- | --- |
| Moshi | L2：トークン | 17本の並列ストリーム |
| OmniFlatten | L2：トークン | チャンクごとに1本の列 |
| SyncLLM | L2：トークン | チャンクごとに交互 |
| SALM-Duplex | L2：トークン[^salm-level] | 時刻を揃えて足し算 |
| Freeze-Omni | L1：隠れ状態 | 相手の音声だけを順に入力 |
| Gemini Live Duplex 1 | モデルが決める。仕組みは非公開 | 非公開 |
| GPT-Live | モデルが決める。仕組みは非公開 | 非公開 |
| Shizuku-Duplex | モデルが80ミリ秒ごとに決める | 相手の音声と自分のトークンを80ミリ秒ごとに入力 |

[^dgslm]: [arXiv:2203.16502](https://arxiv.org/abs/2203.16502)。[Moshiの論文](https://arxiv.org/abs/2410.00037)の2節は、それまで唯一のFull Duplexの対話システムとして挙げています（2026年12月確認）
[^shizuku]: [Shizuku-Duplexの技術ブログ](https://shizuku.ai/blog/1/)（2026年12月確認）
[^turn-taking]: 用語は[ターンテイキングのサーベイ（IWSDS 2025）](https://aclanthology.org/2025.iwsds-1.27/)と[WavChat（arXiv:2411.13577）](https://arxiv.org/abs/2411.13577)を参考にしました（2026年12月確認）
[^survey]: L0〜L3の分類と、同時発話への対応の整理は、このサーベイの第4節に基づきます。サーベイは、この判断を「duplex decision」と呼んでいます。[arXiv:2606.19453](https://arxiv.org/abs/2606.19453)（2026年12月確認）
[^codec]: この3つの構成は、[SoundStream（arXiv:2107.03312）](https://arxiv.org/abs/2107.03312)などのニューラル音声コーデックに共通します（2026年12月確認）
[^moshi]: Mimiの構成は論文の3.3節、17本のストリームは3.4.4節にあります。[Moshi: a speech-text foundation model for real-time dialogue](https://arxiv.org/abs/2410.00037)（2026年12月確認）
[^personaplex]: [arXiv:2602.06053](https://arxiv.org/abs/2602.06053)（2026年12月確認）
[^omniflatten]: 3.3.2節の値です。同じ論文の図1(c)の説明では、音声が5個となっています。[arXiv:2410.17799](https://arxiv.org/abs/2410.17799)（2026年12月確認）
[^syncllm]: [arXiv:2409.15594](https://arxiv.org/abs/2409.15594)（2026年12月確認）
[^salm]: [arXiv:2505.15670](https://arxiv.org/abs/2505.15670)（2026年12月確認）
[^salm-level]: SALM-Duplexはサーベイの分類に含まれていません。論文の説明をもとに、筆者がL2に当てはめました。
[^freeze]: 2.4節で説明されています。[arXiv:2411.00774](https://arxiv.org/abs/2411.00774)（2026年12月確認）
[^gemini]: [Gemini Live API の Duplex のドキュメント](https://aistudio.google.com/docs/live-api/duplex)と、[機能の一覧](https://aistudio.google.com/docs/live-api/capabilities)に基づきます（2026年12月確認）
[^gpt-live]: [GPT-Live-1の発表](https://openai.com/index/introducing-gpt-live-1-in-the-api/)、[会話のガイド](https://developers.openai.com/api/docs/guides/live-conversations)、[委任のガイド](https://developers.openai.com/api/docs/guides/live-delegation)、[GPT-Live-1.2のモデルページ](https://developers.openai.com/api/docs/models/gpt-live-1.2)に基づきます（2026年12月確認）

## 参考

- [A Survey of Full-Duplex Spoken Dialogue Systems（arXiv:2606.19453）](https://arxiv.org/abs/2606.19453)
- [Moshi: a speech-text foundation model for real-time dialogue（arXiv:2410.00037）](https://arxiv.org/abs/2410.00037)
- [Gemini Live API の Duplex のドキュメント](https://aistudio.google.com/docs/live-api/duplex)
- [GPT-Live-1の発表](https://openai.com/index/introducing-gpt-live-1-in-the-api/)
